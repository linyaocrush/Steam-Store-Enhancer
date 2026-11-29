  function createRateService({ storage, getSetting, getContext, fetchRates }) {
    const log = diagnostics.scope('conversion.rates');
    const cacheKey = 'Storage:RateCache';
    class RateCaches {
      caches = new Map();
      getCache(from, to) { return this.caches.get(`${from}:${to}`); }
      setCache(cache) { this.caches.set(`${cache.from}:${cache.to}`, cache); }
    }
    class RateManager {
      memoryCache = null;
      pendingRequests = new Map();
      brokenPairs = new Map();
      refreshAfter = new Map();
      owner = Math.random().toString(36).slice(2);
      readState() {
        try {
          const value = storage.getObjValue(null, 'Storage:RateRequests', {});
          return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
        } catch (_) { return {}; }
      }
      writeState(key, value) {
        const state = this.readState();
        if (value) state[key] = value;
        else if (state[key]?.owner === this.owner) delete state[key];
        const bounded = Object.fromEntries(Object.entries(state).filter(([pair, entry]) =>
          /^[A-Z]{3}:[A-Z]{3}$/.test(pair) && Math.max(entry?.retryAt || 0, entry?.leaseUntil || 0) > Date.now()).slice(-1000));
        try { storage.setObjValue('Storage:RateRequests', bounded); }
        catch (_) { log.warn('throttle.save', '汇率请求冷却状态无法持久化'); }
      }
      quote(cache, stale = false) { return { rate: Number(cache.rate), updatedAt: cache.createdAt, stale }; }
      async getRate4Remote(from, to) {
        const task = log.begin('fetch', { from, to });
        try {
          const response = await fetchRates(from);
          const rate = response.get(to)?.[from];
          if (!Number.isFinite(Number(rate)) || Number(rate) <= 0) throw new Error(`汇率接口没有返回有效币种对：${from} -> ${to}`);
          task.end('汇率读取成功', { rate });
          return Number(rate);
        } catch (error) { task.fail(error); throw error; }
      }
      async getRate(source, target) {
        return (await this.getQuote(source, target)).rate;
      }
      async getQuote(source, target) {
        const from = source || getContext().currentCountyInfo.currencyCode;
        const to = target || getContext().targetCountyInfo.currencyCode;
        const key = `${from}:${to}`;
        if (from === to) return { rate: 1, updatedAt: Date.now(), stale: false };
        if (this.pendingRequests.has(key)) {
          log.debug('join', '复用进行中的汇率查询', { from, to });
          return this.pendingRequests.get(key);
        }
        const request = (async () => {
          if (!this.memoryCache) {
            this.memoryCache = this.loadRateCache();
            log.debug('cache.load', '汇率缓存已加载', { size: this.memoryCache.caches.size });
          }
          let cache = this.memoryCache.getCache(from, to);
          // Adopt a newer successful result from another tab before checking cooldown.
          try {
            const shared = storage.getObjValue(RateCaches, cacheKey, new RateCaches()).getCache(from, to);
            if (Number(shared?.createdAt) > Number(cache?.createdAt || 0) && Number.isFinite(Number(shared?.rate)) && Number(shared.rate) > 0) {
              cache = shared; this.memoryCache.setCache(cache);
            }
          } catch (_) {}
          const now = Date.now();
          if (!Number.isFinite(Number(cache?.rate)) || Number(cache?.rate) <= 0 || !Number.isFinite(cache?.createdAt) || cache.createdAt > now) cache = null;
          if (!cache || now >= cache.createdAt + getSetting().rateCacheExpired) {
            const state = this.readState()[key];
            const retryAt = Math.max(this.brokenPairs.get(key) || 0, this.refreshAfter.get(key) || 0, state?.retryAt || 0,
              state?.owner !== this.owner ? state?.leaseUntil || 0 : 0);
            if (retryAt > now) {
              if (cache) return this.quote(cache, true);
              throw Object.assign(new Error('该币种对的汇率请求已熔断，冷却后可重试'), { kind: 'cooldown', retryAt });
            }
            this.writeState(key, { owner: this.owner, leaseUntil: now + 30000 });
            log.debug('cache.miss', '汇率缓存缺失或过期', { from, to });
            try {
              const rate = await this.getRate4Remote(from, to);
              cache = { from, to, rate, createdAt: Date.now() };
              this.memoryCache.setCache(cache);
              this.saveRateCache();
              this.brokenPairs.delete(key);
              this.refreshAfter.delete(key);
            } catch (error) {
              if (error.kind === 'aborted') throw error;
              const retryAt = Date.now() + 60000;
              this.refreshAfter.set(key, retryAt);
              this.writeState(key, { owner: this.owner, retryAt });
              if (cache?.rate) {
                log.warn('cache.stale', '远程刷新失败，使用旧汇率缓存', { from, to, updatedAt: cache.createdAt, retryAt, error });
                return this.quote(cache, true);
              }
              this.brokenPairs.set(key, retryAt);
              log.error('breaker', '汇率不可用，停止请求该币种对', { from, to, error });
              throw error;
            } finally {
              if (this.readState()[key]?.leaseUntil) this.writeState(key, null);
            }
          } else log.debug('cache.hit', '命中汇率缓存', { from, to });
          return this.quote(cache);
        })();
        this.pendingRequests.set(key, request);
        try { return await request; }
        finally { if (this.pendingRequests.get(key) === request) this.pendingRequests.delete(key); }
      }
      loadRateCache() {
        const setting = getSetting();
        if (setting.oldVersion !== setting.currVersion) {
          log.debug('cache.invalidate', '版本变化，刷新汇率缓存');
          this.clear();
          return new RateCaches();
        }
        try {
          const cached = storage.getObjValue(RateCaches, cacheKey, new RateCaches());
          return cached?.caches instanceof Map ? cached : new RateCaches();
        } catch (_) { return new RateCaches(); }
      }
      saveRateCache() {
        if (!this.memoryCache) return;
        // Merge other tabs' pairs rather than overwriting their successful refreshes.
        try {
          const shared = storage.getObjValue(RateCaches, cacheKey, new RateCaches());
          for (const [key, cache] of shared.caches || []) {
            if ((this.memoryCache.caches.get(key)?.createdAt || 0) < cache.createdAt) this.memoryCache.caches.set(key, cache);
          }
          storage.setObjValue(cacheKey, this.memoryCache);
        } catch (_) { log.warn('cache.save-failed', '汇率已读取，但缓存无法保存'); }
        log.debug('cache.save', '汇率缓存已保存', { size: this.memoryCache.caches.size });
      }
      clear() {
        this.memoryCache = null;
        storage.deleteValue(cacheKey);
        storage.deleteValue('Storage:RateRequests');
        this.brokenPairs.clear();
        this.refreshAfter.clear();
        log.info('cache.clear', '汇率缓存已清除');
      }
      resetBreaker() { this.brokenPairs.clear(); }
    }
    return new RateManager();
  }
