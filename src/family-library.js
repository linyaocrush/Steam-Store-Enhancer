  function isValidFamilyCache(value, steamid) {
    return Boolean(value && value.steamid === steamid && /^\d{17}$/.test(steamid) &&
      Number.isFinite(value.updated) && value.updated > 0 && value.apps && typeof value.apps === 'object' && !Array.isArray(value.apps) &&
      Array.isArray(value.members) && value.members.includes(steamid) && value.members.every(id => /^\d{17}$/.test(id)) &&
      Object.entries(value.apps).every(([id, game]) => itemRef('app', id) && game && typeof game.name === 'string' &&
        Array.isArray(game.owners) && game.owners.every(owner => value.members.includes(owner))));
  }

  function createFamilyCacheStore() {
    const key = 'sse_family_cache_v2';
    const legacy = 'sse_family_cache_v1';
    const read = () => {
      const value = GM_getValue(key, null);
      return value?.version === 2 && value.accounts && typeof value.accounts === 'object' && !Array.isArray(value.accounts) ? value.accounts : {};
    };
    const save = (steamid, cache) => {
      if (!isValidFamilyCache(cache, steamid)) throw invalidResponse(t('家庭库缓存账号或结构无效'));
      const accounts = Object.fromEntries(Object.entries({ ...read(), [steamid]: cache })
        .filter(([id, value]) => isValidFamilyCache(value, id)).sort((a, b) => b[1].updated - a[1].updated).slice(0, 8));
      GM_setValue(key, { version: 2, accounts });
    };
    return {
      save,
      load(steamid) {
        if (!/^\d{17}$/.test(steamid)) return null;
        const value = read()[steamid];
        if (isValidFamilyCache(value, steamid)) return value;
        const old = GM_getValue(legacy, null);
        if (!isValidFamilyCache(old, steamid)) return null;
        save(steamid, old);
        GM_deleteValue(legacy);
        return old;
      },
      clear(steamid) {
        if (!/^\d{17}$/.test(steamid)) return;
        const accounts = { ...read() };
        delete accounts[steamid];
        GM_setValue(key, { version: 2, accounts });
        if (GM_getValue(legacy, null)?.steamid === steamid) GM_deleteValue(legacy);
      }
    };
  }

  function initializeFamilyLibrary() {
    const scope = createFeatureScope('family');
    const log = diagnostics.scope('family');
    const cacheStore = createFamilyCacheStore();
    const DAY = 86400000;
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    const onStore = location.hostname === 'store.steampowered.com';
    const enabled = GM_getValue('sse_family_enabled', true);
    log.info('initialize', enabled ? '家庭库标记已启用' : '家庭库标记已关闭');
    let cache = null;
    let scanPromise = null;
    let accountId = '';
    let root = null;
    let dialog = null;
    let releaseDialogFocus;
    let notice = '';
    let resolvedIdentity;
    let refreshTimer;
    let retryAfter = 0;
    const style = document.createElement('style');
    style.textContent = `
      .sse-family-badge{display:inline-block!important;background:#086b68;color:#c4fff4!important;padding:3px 7px;margin:4px;border-radius:3px;font-size:11px;line-height:1.4;white-space:normal;pointer-events:none;text-decoration:none}
      .sse-family-banner{box-sizing:border-box;margin:12px 0;padding:14px;color:#c4fff4;background:linear-gradient(90deg,#145b59,#1b2838);border:1px solid #287c75;border-radius:4px}
      .sse-family-banner a{color:#a4f5e6;margin-left:12px}.sse-family-banner button{margin-left:12px;cursor:pointer}
      #sse-family-dialog{position:fixed;inset:0;z-index:2147483646;background:#000b;display:grid;place-items:center;padding:12px;box-sizing:border-box;color:#c6d4df;font-family:Arial,sans-serif}
      #sse-family-dialog .sse-family-window{box-sizing:border-box;width:min(850px,100%);max-height:90vh;overflow:auto;background:linear-gradient(#1b2838,#171a21);border:1px solid #34465a;border-radius:6px;padding:18px}
      #sse-family-dialog h2{font-size:18px;color:#e5e5e5;margin:0 0 12px}#sse-family-dialog h3{font-size:14px;color:#67c1f5;margin:18px 0 10px}
      #sse-family-dialog button{background:#27465c;color:#c6e7ff;border:0;border-radius:3px;padding:8px 10px;margin:4px;cursor:pointer}#sse-family-dialog button:disabled{opacity:.5;cursor:default}
      #sse-family-dialog .sse-family-status{margin:10px 0;white-space:pre-wrap;font-size:12px;color:#acb2b8}
      #sse-family-dialog table{width:100%;border-collapse:collapse;font-size:12px}#sse-family-dialog td,#sse-family-dialog th{padding:8px;text-align:left;border-bottom:1px solid #34465a;overflow-wrap:anywhere}
      #sse-family-dialog a{color:#67c1f5}#sse-family-dialog .sse-family-recent{background:#164337}
      .sse-family-chart-row{display:grid;grid-template-columns:minmax(70px,140px) minmax(0,1fr) 60px;gap:8px;align-items:center;margin:8px 0;font-size:12px}
      .sse-family-chart-bar{display:flex;height:18px;background:#0f141b;border-radius:3px;overflow:hidden}.sse-family-chart-bar span{display:block;height:100%}
      #sse-family-nav{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;white-space:nowrap;cursor:pointer;flex-shrink:0}
      #sse-family-nav>svg,#sse-family-nav>span{align-self:center}
      #sse-family-chart-tooltip{position:fixed;z-index:2147483647;max-width:min(360px,calc(100vw - 24px));box-sizing:border-box;padding:10px 12px;border:1px solid #67c1f5;border-radius:4px;background:#101923;color:#c6d4df;box-shadow:0 4px 18px #0008;font:12px/1.6 Arial,sans-serif;white-space:pre-wrap;pointer-events:none}
      #sse-family-dialog .sse-family-scroll{overflow:auto;max-height:350px}#sse-family-dialog input{box-sizing:border-box;padding:8px;background:#0f141b;color:#c6d4df;border:1px solid #34465a;width:100%;margin:8px 0}
    `;
    document.head.appendChild(style);
    scope.own(() => {
      style.remove(); close();
      document.querySelectorAll('.sse-family-badge, .sse-family-banner, #sse-family-nav').forEach(node => node.remove());
      document.querySelectorAll('[data-sse-family-app]').forEach(node => node.removeAttribute('data-sse-family-app'));
    });

    function readIdentity() {
      const session = readStoreSession(document, page);
      return { steamid: session.steamid, token: session.token, language: session.language };
    }
    async function fetchWebApiToken() {
      const raw = await gmGet('https://store.steampowered.com/pointssummary/ajaxgetasyncconfig', { signal: scope.signal });
      let result;
      try { result = JSON.parse(raw); }
      catch (_) { throw invalidResponse(t('Steam 返回了无效的登录凭据数据。')); }
      const token = result?.data?.webapi_token;
      if (Number(result?.success) !== 1 || typeof token !== 'string' || !token) {
        throw new Error(t('无法读取登录凭据，请登录 Steam 商店后刷新页面。'));
      }
      return token;
    }
    const base64Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    function encodeBase64(bytes) {
      let result = '';
      for (let index = 0; index < bytes.length; index += 3) {
        const first = bytes[index];
        const second = index + 1 < bytes.length ? bytes[index + 1] : 0;
        const third = index + 2 < bytes.length ? bytes[index + 2] : 0;
        result += base64Chars[first >> 2] + base64Chars[((first & 3) << 4) | (second >> 4)] +
          (index + 1 < bytes.length ? base64Chars[((second & 15) << 2) | (third >> 6)] : '=') +
          (index + 2 < bytes.length ? base64Chars[third & 63] : '=');
      }
      return result;
    }
    function appendRawVarint(target, value) {
      let current = BigInt(value);
      while (current > 127n) { target.push(Number(current & 127n) | 128); current >>= 7n; }
      target.push(Number(current));
    }
    function appendVarint(target, field, value) { target.push(field * 8); appendRawVarint(target, value); }
    function appendBool(target, field, value) { if (value) appendVarint(target, field, 1); }
    function appendFixed64(target, field, value) {
      target.push(field * 8 + 1);
      let current = BigInt(value);
      for (let index = 0; index < 8; index++) { target.push(Number(current & 255n)); current >>= 8n; }
    }
    function appendString(target, field, value) {
      const bytes = new TextEncoder().encode(String(value));
      target.push(field * 8 + 2);
      appendRawVarint(target, bytes.length); target.push(...bytes);
    }
    function decodeProtobuf(data) {
      const bytes = new Uint8Array(data);
      let offset = 0;
      const readVarint = () => {
        let value = 0n, shift = 0n;
        for (;;) {
          if (offset >= bytes.length || shift > 63n) throw invalidResponse(t('Steam 返回了无效的家庭库数据。'));
          const current = bytes[offset++]; value |= BigInt(current & 127) << shift;
          if (!(current & 128)) return value;
          shift += 7n;
        }
      };
      const readFixed64 = () => {
        if (offset + 8 > bytes.length) throw invalidResponse(t('Steam 返回了无效的家庭库数据。'));
        let value = 0n;
        for (let index = 0; index < 8; index++) value |= BigInt(bytes[offset++]) << BigInt(index * 8);
        return value;
      };
      const readBytes = () => {
        const length = Number(readVarint());
        if (!Number.isSafeInteger(length) || length < 0 || offset + length > bytes.length) throw invalidResponse(t('Steam 返回了无效的家庭库数据。'));
        const value = bytes.slice(offset, offset + length); offset += length; return value;
      };
      const fields = [];
      while (offset < bytes.length) {
        const tag = Number(readVarint());
        const field = tag >>> 3, wire = tag & 7;
        if (!field) throw invalidResponse(t('Steam 返回了无效的家庭库数据。'));
        if (wire === 0) fields.push({ field, wire, value: readVarint() });
        else if (wire === 1) fields.push({ field, wire, value: readFixed64() });
        else if (wire === 2) fields.push({ field, wire, value: readBytes() });
        else if (wire === 5) {
          if (offset + 4 > bytes.length) throw invalidResponse(t('Steam 返回了无效的家庭库数据。'));
          fields.push({ field, wire, value: bytes.slice(offset, offset + 4) }); offset += 4;
        } else throw invalidResponse(t('Steam 返回了无效的家庭库数据。'));
      }
      return fields;
    }
    function protoString(value) { return new TextDecoder().decode(value); }
    function protoNumber(value) { return Number(value); }
    function parseMember(data) {
      const member = {};
      for (const entry of decodeProtobuf(data)) if (entry.wire === 1 && entry.field === 1) member.steamid = entry.value.toString();
      return member;
    }
    function parseFamilyGroup(data) {
      const group = { members: [] };
      for (const entry of decodeProtobuf(data)) {
        if (entry.wire === 2 && entry.field === 1) group.name = protoString(entry.value);
        else if (entry.wire === 2 && entry.field === 2) group.members.push(parseMember(entry.value));
      }
      return group;
    }
    function parseFamilyResponse(data) {
      const response = {};
      for (const entry of decodeProtobuf(data)) {
        if (entry.field === 1 && entry.wire === 0) response.family_groupid = entry.value.toString();
        else if (entry.field === 2 && entry.wire === 0) response.is_not_member_of_any_group = Boolean(entry.value);
        else if (entry.field === 8 && entry.wire === 2) response.family_group = parseFamilyGroup(entry.value);
      }
      return response;
    }
    function parseSharedApp(data) {
      const app = { owner_steamids: [] };
      for (const entry of decodeProtobuf(data)) {
        if (entry.field === 1 && entry.wire === 0) app.appid = protoNumber(entry.value);
        else if (entry.field === 2 && entry.wire === 1) app.owner_steamids.push(entry.value.toString());
        else if (entry.field === 6 && entry.wire === 2) app.name = protoString(entry.value);
        else if (entry.field === 10 && entry.wire === 0) app.exclude_reason = protoNumber(entry.value);
        else if (entry.field === 11 && entry.wire === 0) app.rt_time_acquired = protoNumber(entry.value);
      }
      return app;
    }
    function parseLibraryResponse(data) {
      const response = { apps: [] };
      for (const entry of decodeProtobuf(data)) if (entry.field === 1 && entry.wire === 2) response.apps.push(parseSharedApp(entry.value));
      return response;
    }
    function encodeBrowserRequest(method, params) {
      const bytes = [];
      if (method === 'GetFamilyGroupForUser') {
        if (params.steamid) appendVarint(bytes, 1, params.steamid);
        appendBool(bytes, 2, params.include_family_group_response);
      } else if (method === 'GetSharedLibraryApps') {
        appendFixed64(bytes, 1, params.family_groupid);
        appendBool(bytes, 2, params.include_own);
        appendBool(bytes, 3, params.include_excluded);
        if (params.language) appendString(bytes, 5, params.language);
        if (params.max_apps) appendVarint(bytes, 6, params.max_apps);
        appendBool(bytes, 7, params.include_non_games);
        if (params.steamid) appendFixed64(bytes, 8, params.steamid);
      } else throw new Error('Unsupported Steam browser API method');
      return new Uint8Array(bytes);
    }
    async function browserApi(method, params) {
      const request = encodeBrowserRequest(method, params);
      const url = new URL('/um/FamilyGroups/' + method + '/', location.href);
      url.searchParams.set('input_protobuf_encoded', encodeBase64(request));
      const { data, headers } = await fetchBinary(url.href, { signal: scope.signal, credentials: 'same-origin', headers: { Accept: 'application/octet-stream' } });
      const result = method === 'GetFamilyGroupForUser' ? parseFamilyResponse(data) : parseLibraryResponse(data);
      if (headers?.get('x-eresult') && Number(headers.get('x-eresult')) !== 1) throw new Error(t('Steam 家庭库接口返回了错误。'));
      return result;
    }
    async function callApi(method, token, params) {
      return token ? api(method, token, params) : browserApi(method.split('/').pop(), params);
    }
    function syncAccount() {
      let identity = {};
      try { identity = readIdentity(); } catch (_) {}
      const id = /^\d{17}$/.test(identity.steamid) ? identity.steamid :
        onStore && identity.token && identity.token === resolvedIdentity?.token ? resolvedIdentity.steamid : '';
      if (!id) notice = t('无法确认当前登录账号，未显示家庭库缓存。请登录后重试。');
      if (id === accountId) return false;
      accountId = id;
      retryAfter = 0;
      try { cache = cacheStore.load(id); }
      catch (error) { cache = null; log.warn('cache.load', '无法读取当前账号的家庭库缓存', { error }); }
      validatedCache = undefined;
      notice = id ? '' : t('无法确认当前登录账号，未显示家庭库缓存。请登录后重试。');
      document.querySelectorAll('.sse-family-banner').forEach(node => node.remove());
      return true;
    }
    let validatedCache;
    let cacheShapeValid = false;
    function validCache() {
      if (validatedCache !== cache) {
        validatedCache = cache;
        cacheShapeValid = isValidFamilyCache(cache, accountId);
      }
      return cacheShapeValid && Boolean(accountId) && cache.steamid === accountId;
    }
    function ownerName(id) { return cache?.names?.[String(id)] || String(id); }
    function gameDescription(game) {
      const owners = game.owners.map(ownerName).join(i18n.listSeparator);
      return t('家庭库贡献者：{owners}{time}', { owners,
        time: game.time ? t('\n记录的最早购入时间：{date}', { date: new Date(game.time * 1000).toLocaleString(i18n.locale) }) : '' });
    }
    async function api(method, token, params) {
      const task = log.begin('api.' + method);
      try {
      const url = new URL('https://api.steampowered.com/' + method + '/v1/');
      url.searchParams.set('access_token', token);
      Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
      const parsed = JSON.parse(await gmGet(url.href, { signal: scope.signal }));
      if (!parsed.response || typeof parsed.response !== 'object') throw invalidResponse(t('Steam 返回了无效的家庭库数据。'));
      task.end('家庭库接口请求完成');
      return parsed.response;
      } catch (error) { task.fail(error); throw error; }
    }
    function refreshNotice() {
      if (!dialog) return;
      const scanning = Boolean(scanPromise);
      const label = scanning ? t('扫描中……') : t('现在扫描家庭库');
      if (dialog.scanButton.textContent !== label) dialog.scanButton.textContent = label;
      const disabled = !onStore || scanning;
      if (dialog.scanButton.disabled !== disabled) dialog.scanButton.disabled = disabled;
      const message = notice || (!onStore ? t('请前往 Steam 商店扫描，本站使用已保存的缓存。') : '');
      if (dialog.notice.textContent !== message) dialog.notice.textContent = message;
    }
    function scan() {
      if (scanPromise) { log.debug('scan.join', '复用当前家庭库扫描'); return scanPromise; }
      const task = log.begin('scan', undefined, 'info');
      scanPromise = (async () => {
        if (!onStore) throw new Error(t('请在已登录的 Steam 商店页面中扫描家庭库。'));
        notice = t('正在读取家庭组……'); refreshNotice();
        const identity = readIdentity();
        let token = identity.token;
        let browserTransport = !token;
        const familyParams = { include_family_group_response: true };
        if (browserTransport && identity.steamid) familyParams.steamid = identity.steamid;
        let family;
        try {
          family = await callApi('IFamilyGroupsService/GetFamilyGroupForUser', token, familyParams);
        } catch (error) {
          if (!browserTransport) throw error;
          log.debug('session.token.fallback', 'Steam 浏览器接口不可用，尝试兼容的 Web API token 接口', { error });
          token = await fetchWebApiToken();
          browserTransport = false;
          family = await callApi('IFamilyGroupsService/GetFamilyGroupForUser', token, { include_family_group_response: true });
        }
        if (!family.family_groupid || !family.family_group) throw new Error(t('当前账号没有可读取的 Steam 家庭组。'));
        const members = family.family_group.members;
        if (!Array.isArray(members) || !members.length || members.some(member => !/^\d{17}$/.test(String(member?.steamid)))) throw invalidResponse(t('家庭成员列表无效，原缓存已保留。'));
        task.debug('members', '家庭成员已读取', { count: members.length });
        // The API identifies the signed-in member even when the SSR page omits its SteamID.
        const self = identity.steamid || String(family.steamid || '');
        if (!/^\d{17}$/.test(self)) throw new Error(t('无法确认当前账号 SteamID，未覆盖已保存的家庭库。'));
        if ((family.steamid && String(family.steamid) !== self) || !members.some(member => String(member.steamid) === self)) throw invalidResponse(t('家庭组账号与当前登录账号不一致，原缓存已保留。'));
        notice = t('正在扫描家庭库游戏……'); refreshNotice();
        const libraryParams = {
          family_groupid: family.family_groupid, include_own: true, include_excluded: false, include_non_games: false
        };
        if (browserTransport) {
          libraryParams.language = identity.language || 'english';
          if (identity.steamid) libraryParams.steamid = identity.steamid;
        }
        const library = await callApi('IFamilyGroupsService/GetSharedLibraryApps', token, libraryParams);
        if (!Array.isArray(library.apps) || library.apps.some(app => !itemRef('app', app?.appid) ||
            !Array.isArray(app.owner_steamids) || app.owner_steamids.some(id => !/^\d{17}$/.test(String(id))))) throw invalidResponse(t('家庭库游戏列表无效，原缓存已保留。'));
        task.debug('library', '共享游戏列表已读取', { count: library.apps.length });
        const names = Object.fromEntries(members.map(member => [String(member.steamid), String(member.steamid)]));
        if (token) try {
          const params = Object.fromEntries(members.map((member, index) => ['steamids[' + index + ']', member.steamid]));
          const players = await api('IPlayerService/GetPlayerLinkDetails', token, params);
          for (const player of players.accounts || []) {
            if (player.public_data?.steamid) names[String(player.public_data.steamid)] = player.public_data.persona_name || String(player.public_data.steamid);
          }
        } catch (error) { notice = t('游戏已读取，部分成员昵称暂时无法获取，将显示 SteamID。'); task.warn('names.fallback', notice, { error }); }
        const apps = {};
        for (const app of library.apps) {
          if (Number(app.exclude_reason || 0) !== 0 || !Number.isSafeInteger(Number(app.appid))) continue;
          apps[app.appid] = { name: app.name || String(app.appid), owners: [...new Set((app.owner_steamids || []).map(String))], time: Number(app.rt_time_acquired) || 0 };
        }
        if (!scope.active) throw new Error(t('扫描期间登录账号已变化，未保存结果。'));
        const current = readIdentity();
        const currentToken = current.token || (!current.steamid && token ? await fetchWebApiToken() : '');
        if (current.steamid ? current.steamid !== self : currentToken !== token) throw new Error(t('扫描期间登录账号已变化，未保存结果。'));
        const next = { steamid: self, familyId: String(family.family_groupid), name: family.family_group.name || '', members: members.map(member => String(member.steamid)), names, apps, updated: Date.now() };
        cacheStore.save(self, next);
        cache = next;
        validatedCache = undefined;
        accountId = self;
        resolvedIdentity = { steamid: self, token };
        retryAfter = 0;
        task.debug('cache.save', '家庭库缓存已保存', { count: Object.keys(apps).length });
        notice = t('扫描完成，已缓存 {count} 个家庭库游戏。', { count: Object.keys(apps).length });
        refreshLibrary();
        updateMarks();
        updateBanner();
        task.end(notice, { games: Object.keys(apps).length, members: members.length });
      })().catch(error => { retryAfter = Date.now() + 3600000; notice = error.message || t('家庭库扫描失败，原缓存已保留。'); task.fail(error); })
        .finally(() => { scanPromise = null; reconcileAccount(); refreshNotice(); scheduleRefresh(); });
      refreshNotice();
      return scanPromise;
    }

    function reconcileAccount() {
      if (syncAccount()) { refreshLibrary(); refreshNotice(); updateMarks(); updateBanner(); }
    }
    function scheduleRefresh() {
      if (refreshTimer) refreshTimer();
      refreshTimer = null;
      if (!scope.active || !enabled || !onStore || !GM_getValue('sse_family_auto', true) || document.hidden || scanPromise) return;
      const due = Math.max(retryAfter, validCache() ? cache.updated + DAY : 0);
      refreshTimer = scope.timeout(() => { refreshTimer = null; refreshIfDue(); }, Math.max(1000, Math.min(2147483647, due - Date.now())));
    }
    function refreshIfDue() {
      if (!scope.active) return;
      reconcileAccount();
      if (enabled && onStore && GM_getValue('sse_family_auto', true) && !document.hidden && !scanPromise && Date.now() >= retryAfter && (!validCache() || Date.now() - cache.updated >= DAY)) scan();
      else scheduleRefresh();
    }

    function action(label, handler) {
      const control = createElement('button', label);
      control.type = 'button';
      control.addEventListener('click', handler);
      return control;
    }
    function open() {
      if (!scope.active) return;
      reconcileAccount();
      log.debug('panel.open', '打开家庭库管理');
      if (root) return;
      root = createElement('div');
      root.id = 'sse-family-dialog';
      root.addEventListener('click', event => { if (event.target === root) close(); });
      document.documentElement.appendChild(root);
      mountDialog();
      releaseDialogFocus = activateModalFocus(dialog.panel, { initialFocus: dialog.scanButton, onClose: close });
    }
    function close() {
      if (root) log.debug('panel.close', '关闭家庭库管理');
      hideChartTooltip(); root?.remove(); root = null; dialog = null;
      releaseDialogFocus?.(); releaseDialogFocus = null;
    }
    let chartTooltip = null;
    let tooltipSize;
    let tooltipContent;
    let tooltipFrame;
    function hideChartTooltip() {
      if (tooltipFrame) cancelAnimationFrame(tooltipFrame);
      tooltipFrame = null; tooltipSize = null; tooltipContent = null;
      chartTooltip?.remove(); chartTooltip = null;
    }
    function showChartTooltip(content, x, y) {
      if (!chartTooltip) {
        chartTooltip = createElement('div'); chartTooltip.id = 'sse-family-chart-tooltip'; chartTooltip.setAttribute('role', 'tooltip');
        document.documentElement.appendChild(chartTooltip);
      }
      if (tooltipContent !== content || !tooltipSize) {
        chartTooltip.textContent = content;
        tooltipContent = content;
        tooltipSize = chartTooltip.getBoundingClientRect();
      }
      if (tooltipFrame) cancelAnimationFrame(tooltipFrame);
      tooltipFrame = requestAnimationFrame(() => {
        tooltipFrame = null;
        if (!chartTooltip || !scope.active) return;
        chartTooltip.style.left = Math.max(12, Math.min(x + 14, window.innerWidth - tooltipSize.width - 12)) + 'px';
        chartTooltip.style.top = Math.max(12, Math.min(y + 14, window.innerHeight - tooltipSize.height - 12)) + 'px';
      });
    }
    function ensureFamilyNav() {
      if (!onStore || !enabled) return;
      const candidates = [...document.querySelectorAll('#wishlist_link, #store_nav_wishlist_link, a[href*="/wishlist"]')].filter(link => {
        if (link.closest('dialog, [popover], #sse-family-dialog, #sapx-ui-root')) return false;
        return link.matches('#wishlist_link, #store_nav_wishlist_link, .u5g6D3cfJ40-') ||
          Boolean(link.closest('#store_nav_area, #store_header, .store_nav, .store_header, [role="navigation"], ._5LVptMyFAZw-'));
      });
      const wishlist = candidates.find(link => link.getClientRects().length > 0) || candidates[0];
      if (!wishlist) return;
      let control = document.getElementById('sse-family-nav');
      if (!control) {
        const template = wishlist.matches('a, button') ? wishlist : wishlist.querySelector('a, button');
        if (!template) return;
        control = template.cloneNode(true);
        control.id = 'sse-family-nav';
        control.removeAttribute('onclick');
        control.removeAttribute('aria-current');
        control.removeAttribute('aria-disabled');
        if (control.tagName === 'A') control.setAttribute('href', '#sse-family-library');
        else control.type = 'button';
        control.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
        const nativeCount = control.querySelector('.oWSo9BvK7oY-, .wishlist_count, .count');
        let count = nativeCount;
        if (!count) {
          count = [...control.querySelectorAll('span')].find(element => /^\s*\d+\s*$/.test(element.textContent));
        }
        if (!count) { count = createElement('span'); control.appendChild(count); }
        count.classList.add('sse-family-count');
        const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
        const labels = [];
        while (walker.nextNode()) {
          const current = walker.currentNode;
          if (current.textContent.trim() && !current.parentElement.closest('svg, .sse-family-count')) labels.push(current);
        }
        labels.forEach((label, index) => { label.textContent = index === 0 ? t('我的家庭库') : ''; });
        if (!labels.length) control.insertBefore(document.createTextNode(t('我的家庭库')), count);
        const icon = control.querySelector('svg');
        if (icon) {
          icon.setAttribute('viewBox', '0 0 24 24');
          icon.removeAttribute('aria-label');
          icon.innerHTML = '<path fill="currentColor" d="M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-1a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8 13c-4 0-7 2-7 5v3h14v-3c0-3-3-5-7-5Zm8-1c-1 0-2 .2-3 .6 2.5 1.2 4 3 4 5.4v3h6v-4c0-3-3-5-7-5Z"/>';
        }
        control.setAttribute('aria-label', t('我的家庭库'));
        control.addEventListener('click', event => { event.preventDefault(); open(); });
      }
      // Older store headers float the wishlist container; use its parent for a stable left-hand slot.
      const slot = wishlist.closest('#wishlist_link') || wishlist;
      if (slot.previousElementSibling !== control) slot.before(control);
      const count = validCache() ? String(Object.keys(cache.apps).length) : '0';
      const label = control.querySelector('.sse-family-count');
      if (label.textContent !== count) label.textContent = count;
      control.title = t('查看家庭库贡献统计、最近购入与扫描管理');
    }
    function mountDialog() {
      const panel = createElement('div', undefined, 'sse-family-window');
      panel.lang = i18n.language;
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', t('Steam 家庭库'));
      panel.append(createElement('h2', t('Steam 家庭库')));
      const scanButton = action(t('现在扫描家庭库'), scan);
      panel.append(scanButton, action(t('清空缓存'), () => {
        if (scanPromise) { notice = t('请等待扫描完成后再清空缓存。'); refreshNotice(); return; }
        if (!window.confirm(t('确定清空本脚本保存的家庭库记录？'))) return;
        cacheStore.clear(accountId); cache = null; validatedCache = undefined; notice = t('当前账号的家庭库缓存已清空。');
        retryAfter = Date.now() + 3600000; scheduleRefresh();
        refreshLibrary(); refreshNotice(); updateMarks(); updateBanner();
        log.info('cache.clear', '家庭库缓存已清空');
      }), action(t('关闭'), close));
      const status = createElement('div', undefined, 'sse-family-status');
      const summary = createElement('div');
      const message = createElement('div');
      message.setAttribute('role', 'status');
      status.append(summary, message);
      const chart = createElement('div');
      const library = createElement('div');
      library.append(createElement('h3', t('最近购入的游戏')));
      library.append(createElement('div', t('按接口记录的最早购入时间排序；绿色表示最近 30 天购入且仅一位成员拥有。'), 'sse-family-status'));
      const search = createElement('input'); search.placeholder = t('搜索游戏或贡献者'); search.setAttribute('aria-label', t('搜索家庭库游戏'));
      const scroll = createElement('div', undefined, 'sse-family-scroll');
      const table = createElement('table'); const header = createElement('tr');
      ['游戏名称', '记录的最早购入时间', '贡献者'].forEach(value => header.appendChild(createElement('th', t(value))));
      const head = createElement('thead'); head.appendChild(header); table.appendChild(head);
      const body = createElement('tbody');
      search.addEventListener('input', () => filterGames(search, body));
      table.appendChild(body); scroll.appendChild(table); library.append(search, scroll);
      panel.append(status, chart, library);
      dialog = { panel, scanButton, summary, notice: message, chart, library, search, scroll, body };
      root.appendChild(panel);
      refreshLibrary();
      refreshNotice();
    }

    function filterGames(search, body) {
      const value = search.value.toLocaleLowerCase();
      for (const row of body.rows) row.hidden = !row.textContent.toLocaleLowerCase().includes(value);
    }

    function refreshLibrary() {
      if (!dialog) return;
      const { panel, summary, chart, library, search, scroll, body } = dialog;
      const panelTop = panel.scrollTop;
      const tableTop = scroll.scrollTop;
      const tableLeft = scroll.scrollLeft;
      const cacheValid = Boolean(validCache());
      summary.textContent = cacheValid ? t('{name} · {count} 个游戏 · 上次扫描：{date}', {
        name: cache.name || t('Steam 家庭'), count: Object.keys(cache.apps).length, date: new Date(cache.updated).toLocaleString(i18n.locale)
      }) : t('暂无当前账号的家庭库缓存。');
      library.hidden = !cacheValid;
      hideChartTooltip();
      const statistics = document.createDocumentFragment();
      const gameRows = document.createDocumentFragment();
      if (cacheValid) {
        log.debug('panel.statistics', '渲染家庭库统计', { games: Object.keys(cache.apps).length, members: cache.members.length });
        statistics.append(createElement('h3', t('家庭成员贡献统计')));
        const games = Object.values(cache.apps);
        const totalsById = new Map(cache.members.map(id => [id, 0]));
        const ownershipBands = new Map(cache.members.map(id => [id, Array(cache.members.length).fill(0)]));
        for (const game of games) {
          const band = Math.min(cache.members.length, game.owners.length) - 1;
          if (band < 0) continue;
          for (const owner of game.owners) {
            if (!totalsById.has(owner)) continue;
            totalsById.set(owner, totalsById.get(owner) + 1);
            ownershipBands.get(owner)[band]++;
          }
        }
        const totals = cache.members.map(id => totalsById.get(id));
        const maximum = Math.max(1, ...totals);
        const colors = ['#67c1f5', '#06cfbe', '#a0c85a', '#d7a64c', '#bb83db', '#e18484'];
        cache.members.forEach((id, index) => {
          const row = createElement('div', undefined, 'sse-family-chart-row');
          const bar = createElement('div', undefined, 'sse-family-chart-bar');
          const counts = ownershipBands.get(id);
          counts.forEach((count, group) => {
            const segment = createElement('span'); segment.style.width = count / maximum * 100 + '%'; segment.style.background = colors[group % colors.length];
            const category = group === 0 ? t('单独贡献') : t('{count} 人共同拥有', { count: group + 1 });
            const details = t('{owner}\n{category}：{count} 个游戏\n该成员拥有总数：{total} 个\n占该成员游戏的比例：{percent}%', {
              owner: ownerName(id), category, count, total: totals[index], percent: totals[index] ? (count / totals[index] * 100).toFixed(1) : '0'
            });
            segment.setAttribute('aria-label', details);
            if (count) segment.tabIndex = 0;
            segment.addEventListener('mouseenter', event => showChartTooltip(details, event.clientX, event.clientY));
            segment.addEventListener('mousemove', event => showChartTooltip(details, event.clientX, event.clientY));
            segment.addEventListener('mouseleave', hideChartTooltip);
            segment.addEventListener('focus', () => { const bounds = segment.getBoundingClientRect(); showChartTooltip(details, bounds.left, bounds.bottom); });
            segment.addEventListener('blur', hideChartTooltip);
            bar.appendChild(segment);
          });
          row.append(createElement('span', ownerName(id)), bar, createElement('span', String(totals[index]))); statistics.appendChild(row);
        });
        statistics.append(createElement('div', t('柱条按拥有同一游戏的成员人数分段；悬停查看数量。统计包含当前账号，不代表家庭实际可用的同时游玩份数。'), 'sse-family-status'));
        Object.entries(cache.apps).sort((a, b) => b[1].time - a[1].time).forEach(([id, game]) => {
          const row = createElement('tr');
          if (game.time * 1000 >= Date.now() - 30 * DAY && game.owners.length === 1) row.className = 'sse-family-recent';
          const cell = createElement('td'); const link = createElement('a', game.name); link.href = 'https://store.steampowered.com/app/' + id; link.target = '_blank'; link.rel = 'noopener noreferrer'; cell.appendChild(link);
          row.append(cell, createElement('td', game.time ? new Date(game.time * 1000).toLocaleDateString(i18n.locale) : t('未知')), createElement('td', game.owners.map(ownerName).join(i18n.listSeparator))); gameRows.appendChild(row);
        });
      }
      chart.replaceChildren(statistics);
      body.replaceChildren(gameRows);
      filterGames(search, body);
      scroll.scrollTop = tableTop;
      scroll.scrollLeft = tableLeft;
      panel.scrollTop = panelTop;
    }

    const targets = PAGE_ADAPTERS.family.rows;
    const marked = new Set();
    function appId(element) {
      const value = element.getAttribute('data-ds-appid') || element.getAttribute('data-app-id');
      if (value && /^\d+$/.test(value)) return value;
      const wishlist = element.getAttribute('data-rfd-draggable-id')?.match(/^WishlistItem-(\d+)/);
      if (wishlist) return wishlist[1];
      const href = element.getAttribute('href') || '';
      const match = href.match(/^(?:https?:\/\/(?:store\.steampowered\.com|steamcommunity\.com))?\/app\/(\d+)/);
      return match?.[1] || null;
    }
    function updateMarks(elements) {
      if (!scope.active) return;
      const active = enabled && validCache();
      for (const element of marked) {
        const id = element.getAttribute('data-sse-family-app');
        const game = active ? cache.apps[id] : null;
        if (!element.isConnected || !game || game.owners.includes(cache.steamid) || appId(element) !== id) {
          element.querySelector(':scope > .sse-family-badge')?.remove(); element.removeAttribute('data-sse-family-app');
          marked.delete(element);
        }
      }
      if (!elements) ensureFamilyNav();
      if (!active) return;
      let added = 0;
      (elements || document.querySelectorAll(targets)).forEach(element => {
        if (element.closest('#sse-family-dialog, #sapx-ui-root, #sse-cart-tools, .sse-family-banner, .sse-family-badge')) return;
        const id = appId(element); const game = cache.apps[id];
        if (!game || game.owners.includes(cache.steamid) || element.classList.contains('ds_owned') || element.querySelector('.ds_owned_flag:not(.sse-family-badge)')) return;
        const owner = element.parentElement?.closest(targets);
        if (owner && appId(owner) === id) return;
        element.setAttribute('data-sse-family-app', id);
        marked.add(element);
        let badge = element.querySelector(':scope > .sse-family-badge');
        if (!badge) { badge = createElement('span', t('在家庭库中'), 'sse-family-badge'); element.appendChild(badge); added++; }
        const title = gameDescription(game);
        if (badge.title !== title) badge.title = title;
      });
      if (added) log.debug('marks.render', '家庭库标记已添加', { count: added });
    }
    function updateBanner() {
      if (!enabled || !validCache()) { document.querySelectorAll('.sse-family-banner').forEach(node => node.remove()); return; }
      const detailId = location.pathname.match(/^\/app\/(\d+)/)?.[1];
      const detail = cache.apps[detailId];
      if (onStore && detail) {
        const host = document.querySelector('.queue_and_playtime, #game_area_purchase, .game_area_purchase');
        if (host && !host.querySelector('.sse-family-banner')) {
          const banner = createElement('div', detail.owners.includes(cache.steamid) ? t('您和家庭成员拥有此游戏') : t('您的 Steam 家庭库中已有此游戏'), 'sse-family-banner');
          banner.title = gameDescription(detail);
          banner.appendChild(action(t('查看贡献者（{count}）', { count: detail.owners.length }), () => window.alert(gameDescription(detail))));
          const launch = createElement('a', t('马上开玩')); launch.href = 'steam://launch/' + detailId + '/Dialog'; banner.appendChild(launch);
          host.prepend(banner);
        }
      }
    }
    syncAccount();
    scope.listen(document, 'visibilitychange', refreshIfDue);
    scope.listen(window, 'focus', refreshIfDue);
    if (enabled) {
      createDomScanner({ scope, name: 'family', selector: targets + ',' + PAGE_ADAPTERS.family.anchors, process: nodes => {
        reconcileAccount();
        if (nodes.some(node => node.matches(PAGE_ADAPTERS.family.anchors))) { ensureFamilyNav(); updateBanner(); }
        updateMarks(nodes.filter(node => node.matches(targets)));
      }, attributes: ITEM_ATTRIBUTES, removalSelector: '[data-sse-family-app]',
        removed: nodes => {
          for (const removed of nodes) {
            const candidates = [removed, ...(removed.querySelectorAll?.('[data-sse-family-app]') || [])];
            for (const node of candidates) if (marked.delete(node)) node.removeAttribute('data-sse-family-app');
          }
        } });
      log.debug('observer.ready', '家庭库标记动态监听已启用');
      scope.listen(window, 'hashchange', () => updateMarks());
      ensureFamilyNav();
      updateMarks();
      updateBanner();
      refreshIfDue();
    }
    return { open, dispose: scope.dispose };
  }
