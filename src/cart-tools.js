  function findWishlistCartButton(row) {
    const nativeButton = row.querySelector('.E4PXslhR-fI- > button:not(.sse-quick-add), button.LrqeL6o22aQ-:not(.sse-quick-add), .purchase_area .btnv6_green_white_innerfade:not(.sse-quick-add), .purchase_area .btn_addtocart:not(.sse-quick-add)');
    if (nativeButton) return nativeButton;
    return Array.from(row.querySelectorAll('a, button')).find(element => {
      if (element.classList?.contains?.('sse-quick-add')) return false;
      const label = [element.getAttribute('aria-label'), element.getAttribute('title'), element.getAttribute('data-tooltip-text'), element.textContent]
        .filter(Boolean).join(' ');
      return /加入购物车|在购物车中|已在购物车|已加入购物车|购物车中|カートに追加|カート内|カートに入っています|カートを表示|add(?:ed)?\s+to\s+cart|in\s+cart|view\s+cart/i.test(label);
    }) || null;
  }

  function isInCartButton(element) {
    if (!element) return false;
    const label = [element.getAttribute('aria-label'), element.getAttribute('title'), element.getAttribute('data-tooltip-text'), element.textContent]
      .filter(Boolean).join(' ');
    return /在购物车中|已在购物车|已加入购物车|购物车中|カート内|カートに入っています|カートを表示|added\s+to\s+cart|in\s+cart|view\s+cart/i.test(label);
  }

  function placeWishlistCartButton(row, control) {
    // Keep React-owned controls in place; hide them only while our replacement is adjacent.
    const nativeButton = findWishlistCartButton(row);
    if (!nativeButton) return false;
    control.classList.add('sse-wishlist-cart');
    nativeButton.classList.add('sse-wishlist-native-cart');
    if (nativeButton.previousElementSibling !== control) nativeButton.before(control);
    return true;
  }

  async function submitCartOptions(options, account, update = () => {}) {
    const entries = options.map(option => ({ option, key: option.packageid ? 'sub/' + option.packageid : 'bundle/' + option.bundleid, state: 'unsent' }));
    let error;
    for (let offset = 0; offset < entries.length; offset += 50) {
      const batch = entries.slice(offset, offset + 50);
      batch.forEach(entry => { entry.state = 'pending'; });
      update(entries);
      try {
        const response = await account('AddItemsToCart', { items: batch.map(({ option }) => ({
          ...(option.packageid ? { packageid: option.packageid } : { bundleid: option.bundleid }), flags: { is_gift: false, is_private: false }
        })) });
        const ids = new Set(Array.isArray(response.line_item_ids) ? response.line_item_ids.map(String) : []);
        const lines = Array.isArray(response.cart?.line_items) ? response.cart.line_items : [];
        for (const entry of batch) {
          const line = lines.find(item => ids.has(String(item.line_item_id)) &&
            (entry.option.packageid ? Number(item.packageid) === Number(entry.option.packageid) : Number(item.bundleid) === Number(entry.option.bundleid)));
          entry.state = !line ? 'unconfirmed' : line.is_valid === false || Number(line.validation_details?.validation_failure || 0) !== 0 ? 'failed' : 'confirmed';
        }
      } catch (failure) {
        error = failure;
        const uncertain = ['timeout', 'network', 'aborted', 'invalid-response'].includes(failure.kind) || (failure.kind === 'http' && failure.status >= 500);
        batch.forEach(entry => { entry.state = uncertain ? 'unconfirmed' : 'failed'; });
      }
      update(entries);
      if (batch.some(entry => entry.state !== 'confirmed')) break;
    }
    return { entries, error };
  }

  async function modifyCartUsage({ items, gift, giftInfo, account, progress = () => {} }) {
    const entries = items.map(item => ({ id: item.line_item_id, private: item.flags?.is_private === true, state: 'unsent' }));
    let error;
    for (const [index, item] of items.entries()) {
      try {
        await account('ModifyLineItem', { line_item_id: item.line_item_id, gift_info: giftInfo,
          flags: { is_gift: gift, is_private: entries[index].private } });
        entries[index].state = 'confirmed';
        progress(index + 1, items.length);
      } catch (failure) {
        entries[index].state = ['timeout', 'network', 'aborted', 'invalid-response'].includes(failure.kind) ? 'unconfirmed' : 'failed';
        error = failure;
        break;
      }
    }
    let privacy = 'unchanged';
    if (entries.some(entry => entry.state !== 'unsent')) {
      try {
        const { cart } = await account('GetCart');
        const current = new Map(cart.line_items.map(item => [item.line_item_id, item]));
        privacy = entries.some(entry => !current.has(entry.id)) ? 'unconfirmed'
          : entries.some(entry => (current.get(entry.id).flags?.is_private === true) !== entry.private) ? 'changed' : 'unchanged';
      } catch (_) { privacy = 'unconfirmed'; }
    }
    return { entries, privacy, error };
  }

  function encodeCartRequest(method, country, payload) {
    const bytes = [];
    if (method === 'GetCart' || method === 'AddItemsToCart') appendString(bytes, 1, country);
    const appendFlags = (target, field, flags) => {
      const encoded = [];
      appendVarint(encoded, 1, Number(flags.is_gift));
      appendVarint(encoded, 2, Number(flags.is_private));
      appendProtoBytes(target, field, encoded);
    };
    if (method === 'AddItemsToCart') {
      for (const item of payload.items) {
        const entry = [];
        if (item.packageid) appendVarint(entry, 1, item.packageid);
        if (item.bundleid) appendVarint(entry, 2, item.bundleid);
        appendFlags(entry, 11, item.flags);
        appendProtoBytes(bytes, 2, entry);
      }
    } else if (method === 'ModifyLineItem') {
      appendVarint(bytes, 1, payload.line_item_id);
      appendString(bytes, 2, country);
      if (payload.gift_info) {
        const gift = payload.gift_info;
        const info = [], message = [];
        appendVarint(info, 1, BigInt.asIntN(32, BigInt(gift.accountid_giftee)));
        for (const [index, key] of ['gifteename', 'message', 'sentiment', 'signature'].entries()) {
          if (gift.gift_message[key]) appendString(message, index + 1, gift.gift_message[key]);
        }
        appendProtoBytes(info, 2, message);
        appendVarint(info, 3, gift.time_scheduled_send);
        appendProtoBytes(bytes, 10, info);
      }
      appendFlags(bytes, 11, payload.flags);
    }
    return Uint8Array.from(bytes);
  }

  function decodeCartResponse(method, data) {
    const message = t('接口返回了无效数据');
    const fields = bytes => decodeProtobuf(bytes, message);
    const first = (entries, field, wire) => entries.find(entry => entry.field === field && entry.wire === wire)?.value;
    const decodeLine = bytes => {
      const entries = fields(bytes);
      const readMessage = field => fields(first(entries, field, 2));
      const valid = first(entries, 8, 0);
      const flags = readMessage(13);
      const formattedAmount = first(readMessage(11), 3, 2);
      return {
        line_item_id: first(entries, 1, 0)?.toString(),
        packageid: Number(first(entries, 3, 0) ?? 0n),
        bundleid: Number(first(entries, 4, 0) ?? 0n),
        is_valid: valid === undefined ? undefined : Boolean(valid),
        validation_details: { validation_failure: Number(first(readMessage(9), 1, 0) ?? 0n) },
        flags: { is_gift: Boolean(first(flags, 1, 0)), is_private: Boolean(first(flags, 2, 0)) },
        price_when_added: formattedAmount && { formatted_amount: protoString(formattedAmount) }
      };
    };
    const entries = fields(data);
    const response = {};
    if (method === 'DeleteCart') return response;
    const adding = method === 'AddItemsToCart';
    const cart = first(entries, adding ? 2 : 1, 2);
    if (cart) response.cart = { line_items: fields(cart).filter(entry => entry.field === 1 && entry.wire === 2).map(entry => decodeLine(entry.value)) };
    if (adding) {
      response.line_item_ids = [];
      for (const entry of entries) {
        if (entry.field !== 1) continue;
        if (entry.wire === 0) response.line_item_ids.push(entry.value.toString());
        if (entry.wire === 2) {
          const packed = protoReader(entry.value, message);
          while (!packed.done) response.line_item_ids.push(packed.varint().toString());
        }
      }
    }
    return response;
  }

  async function requestBrowserCart(method, country, payload, signal) {
    const url = new URL('/um/AccountCart/' + method + '/', location.href);
    const body = encodeCartRequest(method, country, payload);
    const headers = { Accept: 'application/octet-stream' };
    const options = { signal, credentials: 'same-origin', redirect: 'error', headers };
    if (method === 'GetCart') url.searchParams.set('input_protobuf_encoded', encodeBase64(body));
    else {
      options.method = 'POST';
      options.body = body;
      headers['Content-Type'] = 'application/octet-stream';
    }
    const result = await fetchBinary(url.href, options);
    const code = result.headers?.get('x-eresult');
    if (code && code !== '1') throw new Error(t('Steam 拒绝了购物车操作。'));
    if (code !== '1') throw invalidResponse(t('Steam 未确认购物车操作成功'));
    return validateCartResponse({ response: decodeCartResponse(method, result.data) }, method);
  }

  function initializeCartTools() {
    const scope = createFeatureScope('cart');
    const initialHost = location.hostname;
    const log = diagnostics.scope('cart');
    log.info('initialize', '快速加购与购物车管理已启用');
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    const style = document.createElement('style');
    style.textContent = `
      .sse-cart-panel{box-sizing:border-box;width:100%;max-width:100%;min-width:0;flex-shrink:0;align-self:flex-start;margin:16px 0;padding:16px;background:#1b2838;border:1px solid #34465a;border-radius:6px;color:#c6d4df}
      .sse-cart-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0}
      .sse-cart-button,.sse-quick-add{cursor:pointer;border:0;border-radius:3px;padding:7px 10px;background:#27465c;color:#c6e7ff;font-size:12px}
      .sse-cart-button:hover,.sse-quick-add:hover{background:#376782}
      .sse-cart-button:disabled,.sse-quick-add:disabled{opacity:.55;cursor:default}
      .sse-cart-input{box-sizing:border-box;width:100%;min-height:160px;resize:vertical;background:#0f141b;color:#c6d4df;border:1px solid #34465a;border-radius:4px;padding:10px;line-height:1.6}
      .sse-cart-status{white-space:pre-wrap;font-size:12px;color:#67c1f5;margin-top:8px}
      .sse-cart-panel label{font-size:12px}.sse-cart-panel input{accent-color:#67c1f5}
      .sse-quick-add{position:relative;z-index:10;margin:4px;display:inline-block}
      .sse-quick-add.sse-wishlist-cart{position:static;margin:0}
      .sse-wishlist-cart + .sse-wishlist-native-cart{display:none!important}
      .game_purchase_action .sse-native-cart{position:static;margin:0;padding:0;border:0;cursor:pointer;display:inline-block}
      .sse-cart-dialog{position:fixed;inset:0;background:#000b;z-index:2147483646;display:grid;place-items:center;padding:12px}
      .sse-cart-dialog>div{width:min(500px,90vw);max-height:80vh;overflow:auto;background:#1b2838;border:1px solid #34465a;border-radius:6px;padding:18px;color:#c6d4df}
      .sse-cart-dialog h3{color:#e5e5e5;margin-top:0}.sse-cart-dialog .sse-cart-button{display:block;width:100%;margin-top:8px;text-align:left}
    `;
    document.head.appendChild(style);
    const inCartPage = () => initialHost === location.hostname && /^\/cart(?:\/|$)/i.test(location.pathname);
    const nativeReplacements = new Map();
    scope.own(() => {
      for (const [control, native] of nativeReplacements) if (control.isConnected) control.replaceWith(native);
      document.querySelectorAll('.sse-quick-add, #sse-cart-extract, #sse-cart-tools, .sse-cart-dialog, .sse-account-country').forEach(node => node.remove());
      document.querySelectorAll('.sse-wishlist-native-cart').forEach(node => node.classList.remove('sse-wishlist-native-cart'));
      style.remove();
    });
    let contextPromise;
    let busy = false;

    function readContext(doc, globals = {}) {
      const session = readStoreSession(doc, globals);
      return { country: /^[A-Z]{2}$/.test(session.country) ? session.country : '', language: session.language };
    }

    async function context() {
      if (!contextPromise) {
        contextPromise = (async () => {
          let result = readContext(document, page);
          log.debug('session.read', '读取当前页面账号信息', { country: result.country });
          if (!result.country) {
            log.debug('session.fallback', '从购物车页面补充账号信息');
            const html = await gmGet('https://store.steampowered.com/cart/', { signal: scope.signal });
            const remote = new DOMParser().parseFromString(html, 'text/html');
            result.country = readContext(remote).country;
          }
          if (!result.country) throw new Error(t('无法读取账号信息，请先登录 Steam 商店并刷新页面。'));
          return result;
        })().catch(error => { contextPromise = null; log.error('session.failed', '读取账号信息失败', { error }); throw error; });
      }
      return contextPromise;
    }

    async function account(method, payload) {
      const task = log.begin('api.' + method);
      try {
        const current = await context();
        const response = await requestBrowserCart(method, current.country, payload, scope.signal);
        task.end('购物车接口操作完成');
        return response;
      } catch (error) { task.fail(error); throw error; }
    }

    const itemCache = createAsyncCache({ load: async (key, item) => {
        log.debug('item.fetch', '读取商品购买选项', { item: key });
        const current = await context();
        const field = itemField(item);
        const payload = { ids: [{ [field]: item.id }], context: { language: current.language, country_code: current.country, steam_realm: 1 }, data_request: { include_all_purchase_options: true } };
        const signal = scope.signal;
        const response = JSON.parse(await requestQueue.enqueue(() => gmGet('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + encodeURIComponent(JSON.stringify(payload)), { signal }), { signal }));
        const result = validateStoreItems(response)[0];
        if (!result) throw new Error(t('无法读取商品：') + key);
        log.debug('item.ready', '商品购买选项已读取', { item: key });
        return result;
      } });
    scope.own(() => itemCache.clear());
    async function storeItem(item) {
      return itemCache.get(itemKey(item), item);
    }

    function parseItems(input) {
      const items = [];
      const seen = new Set();
      const invalid = [];
      for (const line of input.split(/\r?\n/)) {
        const value = line.split('#')[0].trim();
        if (!value || /^=+/.test(value)) continue;
        const match = value.match(/^(?:https?:\/\/(?:store\.steampowered\.com|steamdb\.info)\/)?(app|a|sub|s|bundle|b)\/(\d+)(?:\/[^\s]*)?\/?(?:\?[^\s]*)?$/i) || value.match(/^()(\d+)$/);
        if (!match || !Number.isSafeInteger(Number(match[2])) || Number(match[2]) <= 0) { invalid.push(value); continue; }
        const type = { '': 'app', a: 'app', app: 'app', s: 'sub', sub: 'sub', b: 'bundle', bundle: 'bundle' }[match[1].toLowerCase()];
        const key = type + '/' + match[2];
        if (!seen.has(key)) { seen.add(key); items.push({ type, id: Number(match[2]) }); }
      }
      log.debug('import.parse', '商品列表解析完成', { valid: items.length, invalid: invalid.length });
      return { items, invalid };
    }

    function optionsFor(item, data) {
      const options = data.purchase_options?.length ? data.purchase_options : data.best_purchase_option ? [data.best_purchase_option] : [];
      return options.filter(option => (option.packageid || option.bundleid) &&
        (item.type === 'app' || (item.type === 'sub' ? Number(option.packageid) === item.id : Number(option.bundleid) === item.id)));
    }

    function chooseOption(options, title = t('选择购买版本')) {
      if (!scope.active) return Promise.resolve(null);
      log.debug('option.open', '等待选择', { options: options.length });
      return new Promise(resolve => {
        const overlay = document.createElement('div');
        overlay.className = 'sse-cart-dialog';
        const panel = document.createElement('div');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-label', title);
        const heading = document.createElement('h3');
        heading.textContent = title;
        panel.appendChild(heading);
        let dispose, releaseFocus, closed = false;
        const close = value => {
          if (closed) return;
          closed = true;
          log.debug('option.close', value ? '已选择选项' : '已取消选择');
          overlay.remove(); releaseFocus?.(); if (dispose) scope.release(dispose); resolve(value);
        };
        for (const option of options) panel.appendChild(button((option.purchase_option_name || '') + ' · ' + (option.formatted_final_price || ''), () => close(option)));
        panel.appendChild(button(t('取消'), () => close(null)));
        overlay.appendChild(panel);
        overlay.addEventListener('click', event => { if (event.target === overlay) close(null); });
        dispose = scope.own(() => close(null));
        document.body.appendChild(overlay);
        releaseFocus = activateModalFocus(panel, { initialFocus: panel.querySelector('button'), onClose: () => close(null) });
      });
    }

    async function addOptions(options, update) {
      const result = await submitCartOptions(options, account, update);
      const confirmed = result.entries.filter(entry => entry.state === 'confirmed').length;
      log.info('add.complete', '加购处理结束', { selected: options.length, confirmed });
      if (!update && confirmed !== options.length) throw new Error(t('Steam 未确认全部项目已加入，请先在购物车核对，勿直接重试。'));
      return result;
    }

    function button(label, action) {
      const element = document.createElement('button');
      element.type = 'button';
      element.className = 'sse-cart-button';
      element.textContent = label;
      element.addEventListener('click', async event => {
        event.preventDefault();
        event.stopPropagation();
        if (element.disabled) return;
        element.disabled = true;
        const task = log.begin('action', { action: label });
        try { await action(); task.end('操作回调完成', { action: label }); }
        catch (error) { task.fail(error, { action: label }); window.alert(error.message || String(error)); }
        finally { element.disabled = false; }
      });
      return element;
    }

    let cartPanel = null;
    let cartPanelAnchor = null;
    function findCartPanelAnchor() {
      const desktopSummary = document.querySelector('.NKiRqw1jQHg- .i1XZFikuzME-');
      if (desktopSummary && desktopSummary.getClientRects().length > 0 && desktopSummary.getBoundingClientRect().width > 0) return desktopSummary;
      const mobileSummary = document.querySelector('.UUuDEbOJLCU- .i1XZFikuzME-');
      if (mobileSummary && mobileSummary.getClientRects().length > 0 && mobileSummary.getBoundingClientRect().width > 0) return mobileSummary;
      const candidates = new Set();
      document.querySelectorAll('a[href*="checkout.steampowered.com/checkout"]').forEach(link => {
        let container = link.parentElement;
        while (container && container !== document.body) {
          if (container.querySelector('[role="combobox"]')) {
            candidates.add(container);
            break;
          }
          container = container.parentElement;
        }
      });
      const legacy = document.querySelector('._2DjadWLFH3keW9rGWZKxSk._1G8JdfmCwhonn-pZk-tfwP');
      if (legacy) candidates.add(legacy);
      return [...candidates].find(element => element.getClientRects().length > 0 && element.getBoundingClientRect().width > 0) || [...candidates][0] || null;
    }

    function placeCartPanel(panel, anchor) {
      // Keep the Steam right column intact and place the tool immediately below its price card.
      if (anchor.nextElementSibling !== panel) anchor.after(panel);
      cartPanelAnchor = anchor;
      if (panel.style.width !== '100%') panel.style.width = '100%';
    }

    function mountPanel() {
      if (!inCartPage()) return;
      const anchor = findCartPanelAnchor();
      if (!anchor) return;
      if (cartPanel) {
        placeCartPanel(cartPanel, anchor);
        return;
      }
      const panel = document.createElement('section');
      panel.id = 'sse-cart-tools';
      panel.className = 'sse-cart-panel';
      const title = document.createElement('strong');
      title.textContent = t('购物车工具');
      const toolbar = document.createElement('div');
      toolbar.className = 'sse-cart-toolbar';
      const input = document.createElement('textarea');
      input.className = 'sse-cart-input';
      input.setAttribute('aria-label', t('购物车导入导出列表'));
      input.placeholder = t('一行一条，# 后为备注，输入自动保存。\n支持商店 / SteamDB 链接、AppID、app/730、sub/123、bundle/456。');
      input.value = GM_getValue('fac_cart', '');
      input.addEventListener('input', () => GM_setValue('fac_cart', input.value));
      const status = document.createElement('div');
      status.className = 'sse-cart-status';
      status.setAttribute('role', 'status');
      const save = value => { input.value = value; GM_setValue('fac_cart', value); };
      const checkbox = (label, key) => {
        const wrapper = document.createElement('label');
        const control = document.createElement('input');
        control.type = 'checkbox';
        control.checked = GM_getValue(key, false);
        control.addEventListener('change', () => GM_setValue(key, control.checked));
        wrapper.append(control, document.createTextNode(label));
        return { wrapper, control };
      };
      const importSale = checkbox(t('仅导入打折商品'), 'fac_discount');
      const exportSale = checkbox(t('仅导出打折商品'), 'fac_discount2');
      const run = action => async () => {
        if (busy) return;
        busy = true;
        panel.querySelectorAll('button').forEach(element => { element.disabled = true; });
        status.textContent = t('操作中……');
        try { await action(); }
        catch (error) { log.error('batch.failed', '批量操作失败', { error }); status.textContent = error.message || String(error); }
        finally { busy = false; panel.querySelectorAll('button').forEach(element => { element.disabled = false; }); }
      };
      toolbar.append(button(t('导入'), run(async () => {
        log.info('import.start', '开始导入商品列表');
        const parsed = parseItems(input.value);
        if (!parsed.items.length) throw new Error(t('请输入有效的商品链接或 ID。'));
        const selected = [];
        const results = parsed.invalid.map(value => ({ line: '# ' + value + t('：格式有误') }));
        const labels = {
          unsent: t('读取成功，选入清单；未提交'),
          pending: t('正在提交；尚未确认'),
          confirmed: t('服务端已确认加入'),
          failed: t('提交失败，请核对购物车'),
          unconfirmed: t('提交结果待确认，先核对购物车，勿直接重试')
        };
        const writeResults = entries => {
          const states = new Map((entries || selected.map(option => ({ key: option.packageid ? 'sub/' + option.packageid : 'bundle/' + option.bundleid, state: 'unsent' }))).map(entry => [entry.key, entry.state]));
          save(results.map(result => result.line + (result.key ? '；' + labels[states.get(result.key) || 'unsent'] : '')).join('\n'));
        };
        const seen = new Set();
        for (const [index, item] of parsed.items.entries()) {
          status.textContent = t('读取商品 ') + (index + 1) + '/' + parsed.items.length;
          const key = item.type + '/' + item.id;
          try {
            const data = await storeItem(item);
            const options = optionsFor(item, data);
            const option = options[0];
            if (!option) { log.debug('import.skip', '无可购买项目', { item: key }); results.push({ line: key + ' # ' + t('读取成功，无可购买项目') }); continue; }
            if (importSale.control.checked && !(Number(option.discount_pct) > 0)) { log.debug('import.skip', '跳过未打折商品', { item: key }); results.push({ line: key + ' # ' + t('读取成功，未打折，跳过') }); continue; }
            const purchaseKey = option.packageid ? 'sub/' + option.packageid : 'bundle/' + option.bundleid;
            if (!seen.has(purchaseKey)) { selected.push(option); seen.add(purchaseKey); }
            results.push({ key: purchaseKey, line: purchaseKey + ' # ' + key + ' → ' + (option.purchase_option_name || data.name || '') + ' ' + (option.formatted_final_price || '') +
              (item.type === 'app' ? t('；默认采用接口第一个可购买版本') + ' (1/' + options.length + ')' : '') });
          } catch (error) { log.warn('import.item-failed', '导入项目失败', { item: key, error }); results.push({ line: key + ' # ' + t('读取失败：') + error.message }); }
        }
        writeResults();
        if (!selected.length) { log.info('import.empty', '没有符合条件的商品'); status.textContent = t('没有符合条件的商品。'); return; }
        if (!window.confirm(t('实际购买版本和价格已列在文本框中。AppID 默认采用接口返回的第一个可购买版本；如需其他版本，请取消并改填 sub/ 或 bundle/。确认提交 {count} 项？', { count: selected.length }))) {
          status.textContent = t('已取消提交，读取结果已保留。');
          return;
        }
        const result = await addOptions(selected, writeResults);
        status.textContent = ['confirmed', 'failed', 'unconfirmed', 'unsent'].map(state => labels[state] + ': ' + result.entries.filter(entry => entry.state === state).length).join('\n') +
          '\n' + t('各项目结果已保存在文本框。请刷新购物车核对；工具不会自动重发写请求。');
        if (result.error) status.textContent += '\n' + result.error.message;
        log.info('import.complete', '导入处理结束', { selected: selected.length, confirmed: result.entries.filter(entry => entry.state === 'confirmed').length });
      })), importSale.wrapper);
      toolbar.append(button(t('导出'), run(async () => {
        log.info('export.start', '开始导出购物车');
        const { cart } = await account('GetCart');
        if (!Array.isArray(cart?.line_items)) throw invalidResponse(t('购物车列表无效，无法导出。'));
        const lines = [];
        for (const item of cart?.line_items || []) {
          const target = { type: item.packageid ? 'sub' : 'bundle', id: Number(item.packageid || item.bundleid) };
          if (!target.id) continue;
          let data;
          try { data = await storeItem(target); }
          catch (error) { log.debug('export.fallback', '商品详情不可用，使用购物车价格', { error }); if (exportSale.control.checked) throw error; }
          const option = data ? optionsFor(target, data)[0] : null;
          if (exportSale.control.checked && !(Number(option?.discount_pct) > 0)) continue;
          lines.push(target.type + '/' + target.id + ' # ' + (option?.purchase_option_name || data?.name || '') + ' ' + (item.price_when_added?.formatted_amount || option?.formatted_final_price || ''));
        }
        if (!lines.length) { log.info('export.empty', '没有符合条件的商品'); status.textContent = t('购物车为空或没有符合条件的商品。'); return; }
        const output = '# ' + new Date().toLocaleString(i18n.locale) + '\n' + lines.join('\n');
        if (input.value.trim()) {
          const choice = await chooseOption([
            { purchase_option_name: t('覆盖原有内容'), formatted_final_price: '', mode: 'replace' },
            { purchase_option_name: t('追加到末尾'), formatted_final_price: '', mode: 'append' }
          ], t('导出方式'));
          if (!choice) { log.debug('export.cancel', '已取消导出'); status.textContent = t('已取消。'); return; }
          save(choice.mode === 'append' ? input.value.trimEnd() + '\n' + output : output);
        } else save(output);
        status.textContent = t('导出完成。');
        log.info('export.complete', '导出完成', { count: lines.length });
      })), exportSale.wrapper);
      const edit = gift => run(async () => {
        log.info('modify.start', '开始修改购物车用途', { gift });
        let giftInfo = null;
        if (gift) {
          const value = window.prompt(t('输入接收人的 SteamID 或好友代码；留空暂不指定，取消则停止操作。'));
          if (value === null) { log.debug('modify.cancel', '已取消修改'); status.textContent = t('已取消。'); return; }
          if (value.trim()) {
            if (!/^\d+$/.test(value.trim())) throw new Error(t('接收人 ID 无效。'));
            let id = BigInt(value.trim());
            const base = 76561197960265728n;
            if (id > base) id -= base;
            if (id <= 0n || id > 4294967295n) throw new Error(t('接收人 ID 无效。'));
            const nickname = document.querySelector('#account_pulldown')?.textContent.trim() || '';
            giftInfo = { accountid_giftee: id.toString(), gift_message: { gifteename: id.toString(), message: '', sentiment: '', signature: nickname }, time_scheduled_send: 0 };
          }
        }
        const { cart } = await account('GetCart');
        if (!Array.isArray(cart?.line_items)) throw invalidResponse(t('购物车列表无效，未执行修改。'));
        const items = cart?.line_items || [];
        const result = await modifyCartUsage({ items, gift, giftInfo, account,
          progress: (done, total) => { status.textContent = done + '/' + total; } });
        const count = state => result.entries.filter(entry => entry.state === state).length;
        status.textContent = t('服务端已确认 {confirmed} 项；失败 {failed} 项；待确认 {unconfirmed} 项；未提交 {unsent} 项。', {
          confirmed: count('confirmed'), failed: count('failed'), unconfirmed: count('unconfirmed'), unsent: count('unsent')
        }) + '\n' + (result.privacy === 'unchanged' ? t('已复核：原有私密购买状态未变化。') :
            result.privacy === 'changed' ? t('警告：Steam 返回的私密状态发生变化，请在原生购物车核对。') :
              t('暂未确认私密状态，请在原生购物车核对。'));
        if (result.error) status.textContent += '\n' + t('操作已停止，不会取消私密标记重试：') + result.error.message;
        log.info('modify.complete', '购物车用途修改结束', { count: count('confirmed'), gift, privacy: result.privacy });
      });
      toolbar.append(button(t('转送礼'), edit(true)), button(t('转自用'), edit(false)));
      const bottom = document.createElement('div');
      bottom.className = 'sse-cart-toolbar';
      bottom.append(
        button(t('复制'), async () => { await GM_setClipboard(input.value, 'text'); status.textContent = t('已复制。'); }),
        button(t('清除文本'), () => { if (window.confirm(t('清除文本框和已保存的列表？'))) save(''); }),
        button(t('重新读取'), () => { if (window.confirm(t('重新读取保存的列表？'))) input.value = GM_getValue('fac_cart', ''); }),
        button(t('购物车历史'), () => { location.href = 'https://help.steampowered.com/accountdata/ShoppingCartHistory'; }),
        button(t('刷新购物车'), () => location.reload()),
        button(t('清空购物车'), run(async () => {
          if (!window.confirm(t('确定移除购物车中的所有商品？'))) { status.textContent = t('已取消。'); return; }
          await account('DeleteCart', {});
          log.info('clear.complete', '购物车已清空');
          location.reload();
        }))
      );
      panel.append(title, toolbar, input, bottom, status);
      cartPanel = panel;
      placeCartPanel(panel, anchor);
      log.debug('panel.mount', '购物车工具面板已挂载');
    }

    const quickSelector = PAGE_ADAPTERS.quick.rows;
    function scanQuickButtons(rows = document.querySelectorAll(quickSelector)) {
      if (initialHost === location.hostname && !inCartPage() && document.querySelector(quickSelector) && !document.getElementById('sse-cart-extract')) {
        const host = document.querySelector('.wishlist_header, #search_results, .home_tabs_content, .page_content, main');
        if (host) {
          const extract = button(t('提取当前已加载商品'), () => {
            const keys = new Set();
            document.querySelectorAll(quickSelector).forEach(row => {
              const item = inferItemFromScope(row);
              if (item) keys.add((item.type === 'package' ? 'sub' : item.type) + '/' + item.id);
            });
            if (!keys.size) return;
            if (GM_getValue('fac_cart', '').trim() && !window.confirm(t('用当前商品列表覆盖已保存的文本？'))) return;
            GM_setValue('fac_cart', [...keys].join('\n'));
            log.info('extract.complete', '已提取当前页面商品', { count: keys.size });
            window.alert(t('已保存商品列表，可前往购物车批量导入。'));
          });
          extract.id = 'sse-cart-extract';
          host.prepend(extract);
        }
      }
      let mounted = 0;
      rows.forEach(row => {
        const wishlistRow = row.matches('.wishlist_row, [data-rfd-draggable-id^="WishlistItem-"]');
        const existing = row.querySelector('.sse-quick-add');
        if (existing) {
          if (wishlistRow) {
            const native = findWishlistCartButton(row);
            if (native) {
              const alreadyInCart = isInCartButton(native);
              existing.disabled = alreadyInCart;
              const label = existing.querySelector('span') || existing;
              label.textContent = alreadyInCart ? t('✓ 已在购物车中') : t('＋ 加入购物车');
            }
            placeWishlistCartButton(row, existing);
          }
          return;
        }
        const inferred = inferItemFromScope(row);
        if (!inferred) return;
        const item = { type: inferred.type === 'package' ? 'sub' : inferred.type, id: Number(inferred.id) };
        if (!Number.isSafeInteger(item.id) || item.id <= 0) return;
        const purchaseRow = row.matches('.game_purchase_action');
        const nativeButton = purchaseRow ? row.querySelector('a[href*="addToCart"], a[onclick*="addToCart"], button[onclick*="addToCart"], a[href*="addBundleToCart"], a[onclick*="addBundleToCart"], button[onclick*="addBundleToCart"], a.btn_addtocart, button.btn_addtocart') || findWishlistCartButton(row) : null;
        if (purchaseRow && !nativeButton) return;
        const alreadyInCart = isInCartButton(nativeButton || (wishlistRow ? findWishlistCartButton(row) : null));
        const control = button(alreadyInCart ? t('✓ 已在购物车中') : t('＋ 加入购物车'), async () => {
          const currentItem = inferItemFromScope(row);
          if (!currentItem) return;
          const target = { type: currentItem.type === 'package' ? 'sub' : currentItem.type, id: Number(currentItem.id) };
          const options = optionsFor(target, await storeItem(target));
          if (!options.length) throw new Error(t('未找到可购买版本，可能尚未发行、免费或受地区限制。'));
          const chosen = options.length === 1 ? options[0] : await chooseOption(options);
          if (!chosen) { log.debug('quick-add.cancel', '已取消加购'); return; }
          await addOptions([chosen]);
          const label = control.querySelector('span') || control;
          label.textContent = t('✓ 已提交加购');
          const cartButton = document.getElementById('store_header_cart_btn');
          if (cartButton) cartButton.style.display = '';
        });
        control.classList.add('sse-quick-add');
        control.disabled = alreadyInCart;
        if (nativeButton) {
          control.className = nativeButton.className + ' sse-quick-add sse-native-cart';
          const label = document.createElement('span');
          label.textContent = alreadyInCart ? t('已在购物车中') : t('加入购物车');
          control.replaceChildren(label);
          // Keep purchase IDs available after replacing the native button.
          control.setAttribute(item.type === 'bundle' ? 'data-ds-bundleid' : item.type === 'sub' ? 'data-ds-packageid' : 'data-ds-appid', String(item.id));
          nativeButton.replaceWith(control);
          nativeReplacements.set(control, nativeButton);
        } else if (!wishlistRow || !placeWishlistCartButton(row, control)) {
          row.appendChild(control);
        }
        mounted++;
      });
      if (mounted) log.debug('quick-add.mount', '已挂载快速加购按钮', { count: mounted });
    }
    createDomScanner({ scope, selector: quickSelector + ',' + PAGE_ADAPTERS.cart.anchors, process: nodes => {
      if (nodes.some(node => node.matches(PAGE_ADAPTERS.cart.anchors))) mountPanel();
      scanQuickButtons(nodes.filter(node => node.matches(quickSelector)));
    }, name: 'cart', attributes: ITEM_ATTRIBUTES,
      characterData: '.wishlist_row :is(button, a), [data-rfd-draggable-id^="WishlistItem-"] :is(button, a)',
      removalSelector: '.sse-native-cart',
      removed: nodes => {
        for (const node of nodes) {
          const candidates = [node, ...(node.querySelectorAll?.('.sse-native-cart') || [])];
          for (const control of candidates) {
            const native = nativeReplacements.get(control);
            if (native && !control.isConnected && control.parentNode) {
              control.replaceWith(native);
              nativeReplacements.delete(control);
            } else if (native && !control.isConnected) nativeReplacements.delete(control);
          }
        }
      } });
    log.debug('observer.ready', '购物车动态节点监听已启用');
    let resizePending = false;
    scope.listen(window, 'resize', () => {
      if (resizePending) return;
      resizePending = true;
      scope.timeout(() => { resizePending = false; mountPanel(); }, 150);
    }, { passive: true });
    mountPanel();
    if (GM_getValue('sse_cart_country', false)) context().then(current => {
      const host = document.querySelector('#header_wallet_ctn');
      if (host && !host.querySelector('.sse-account-country')) {
        const label = document.createElement('span');
        label.className = 'sse-account-country';
        label.textContent = ' [' + current.country + ']';
        host.appendChild(label);
      }
    }).catch(error => log.warn('country.failed', '读取账号地区失败', { error }));
  }
