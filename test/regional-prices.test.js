import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { harness, settle } from './helpers/runtime.mjs';

function cartRow(href, attributes = {}) {
  const capsule = href == null ? null : { getAttribute: key => key === 'href' ? href : null };
  return {
    isConnected: true,
    matches: selector => selector === '.bKkQiLkI-vk-',
    getAttribute: key => attributes[key] ?? null,
    querySelector: selector => selector.includes('wuZBJ1ixmBQ') ? capsule : null,
    querySelectorAll: () => [capsule, { getAttribute: () => '/app/99/' }].filter(Boolean),
    closest: () => null
  };
}

function cartWrapper(row) {
  return { matches: () => false, querySelector: selector => selector === '.bKkQiLkI-vk-' ? row : null };
}

test('cart summary requests all items concurrently and discards obsolete results', async () => {
  const region = { id: 'USD', short: 'US', currency: 'USD' };
  const requests = [];
  const rows = [10, 20, 30].map(id => cartRow('/sub/' + id));
  let inserted = 0;
  const totalRow = { isConnected: true, after() { inserted++; } };
  const total = { getClientRects: () => [1], closest: () => totalRow };
  const box = { isConnected: true, innerHTML: '' };
  const { context, document } = await harness(['bundle-prices.js', 'regional-prices.js'], {
    isCartPage: () => true, getTargetRegion: () => region, getShowRegionCode: () => true,
    CART_SUMMARY_ID: 'summary', EXTRA_CLASS: 'sapx-extra-price',
    conversion: { setting: { regionalDisplayCurrency: 'CNY' }, getRate: async () => 0.125 }
  });
  document.querySelectorAll = selector => selector.includes('role="button"') ? rows : selector.includes('n9HLAj') ? [total] : [];
  document.querySelector = () => total;
  document.getElementById = () => box;
  context.requestPrice = () => new Promise(resolve => requests.push(resolve));
  vm.runInContext('getPriceForItem = requestPrice;', context);
  const first = context.updateCartSummary();
  assert.equal(requests.length, 3);
  const second = context.updateCartSummary();
  assert.equal(requests.length, 6);
  requests.slice(3).forEach(resolve => resolve({ ok: true, final: 200 }));
  await second;
  assert.match(box.innerHTML, /≈ CNY\s+48\.00/);
  requests.slice(0, 3).forEach(resolve => resolve({ ok: true, final: 999 }));
  await first;
  assert.match(box.innerHTML, /≈ CNY\s+48\.00/);
  assert.equal(inserted, 0);
  const third = context.updateCartSummary();
  rows[0] = cartRow('/sub/40');
  requests.slice(6).forEach(resolve => resolve({ ok: true, final: 500 }));
  await third;
  assert.match(box.innerHTML, /≈ CNY\s+48\.00/);
});

test('cart summary and displayed prices use the cart capsule instead of unrelated links', async () => {
  const region = { id: 'CNY', short: 'CN', currency: 'CNY' };
  const bundle = cartRow('/bundle/42/?snr=1');
  const edition = cartRow('/app/10/', { 'data-ds-packageid': '123' });
  const rows = [cartWrapper(bundle), bundle, cartWrapper(edition), edition, cartWrapper(null)];
  const totalRow = { isConnected: true };
  const total = { getClientRects: () => [1], closest: () => totalRow };
  const box = { isConnected: true, innerHTML: '' };
  const { context, document } = await harness(['bundle-prices.js', 'regional-prices.js'], {
    isCartPage: () => true, getTargetRegion: () => region, getShowRegionCode: () => true,
    CART_SUMMARY_ID: 'summary'
  });
  document.querySelectorAll = selector => selector.includes('role="button"') ? rows : selector.includes('n9HLAj') ? [total] : [];
  document.getElementById = () => box;
  const calls = [];
  context.requestPrice = async item => { calls.push(context.itemKey(item)); return { ok: true, final: 250 }; };
  vm.runInContext('getPriceForItem = requestPrice;', context);

  // Generic lookup cannot distinguish the bundle from its included game link.
  assert.equal(context.inferItemFromScope(bundle), null);
  const priceEl = { closest: selector => bundle.matches(selector) ? bundle : null };
  assert.equal(context.itemKey(context.inferRegionalPriceItem(priceEl)), 'bundle:42');
  await context.updateCartSummary();
  assert.deepEqual(calls, ['bundle:42', 'package:123']);
  assert.match(box.innerHTML, /5\.00/);
  assert.doesNotMatch(box.innerHTML, /sapx-warn/);
});

test('cart summary distinguishes unidentified rows, failed queries, and actual zero prices', async () => {
  const rows = [cartRow('#'), cartRow('/sub/12/'), cartRow('/sub/13/')];
  const totalRow = { isConnected: true };
  const total = { getClientRects: () => [1], closest: () => totalRow };
  let removed = false;
  const box = { isConnected: true, innerHTML: '', remove() { removed = true; } };
  const { context, document } = await harness(['bundle-prices.js', 'regional-prices.js'], {
    isCartPage: () => true, getTargetRegion: () => ({ id: 'CNY', short: 'CN', currency: 'CNY' }),
    getShowRegionCode: () => false, CART_SUMMARY_ID: 'summary'
  });
  document.querySelectorAll = selector => selector.includes('role="button"') ? rows : [total];
  document.getElementById = () => box;
  context.requestPrice = async item => {
    if (item.id === '12') throw Error('offline');
    return { ok: true, final: 0 };
  };
  vm.runInContext('getPriceForItem = requestPrice;', context);

  await context.updateCartSummary();
  assert.match(box.innerHTML, /已确认小计.*0\.00/);
  assert.match(box.innerHTML, /有 2 项价格暂时无法确认/);
  assert.doesNotMatch(box.innerHTML, /锁区/);

  rows.pop();
  await context.updateCartSummary();
  assert.match(box.innerHTML, /sapx-value">—/);
  assert.doesNotMatch(box.innerHTML, /0\.00/);

  rows.splice(0, rows.length, cartWrapper(null));
  await context.updateCartSummary();
  assert.equal(removed, true);
});

test('regional app prices recognize free games without a price overview', async () => {
  const { context } = await harness(['network.js', 'regional-prices.js'], {
    GM_xmlhttpRequest({ url, onload }) {
      const params = new URL(url).searchParams;
      if (params.has('input_json')) {
        const payload = JSON.parse(params.get('input_json'));
        assert.deepEqual(payload.ids, [{ appid: 1599340 }]);
        assert.equal(payload.context.country_code, 'CN');
        onload({ status: 200, responseText: JSON.stringify({ response: { store_items: [
          { id: 1599340, success: 15, unvailable_for_country_restriction: true }
        ] } }) });
        return;
      }
      const hasBasic = params.get('filters')?.split(',').includes('basic');
      const block = params.get('cc') === 'CN' ? { success: false } : {
        success: true, data: hasBasic ? { is_free: true } : []
      };
      onload({ status: 200, responseText: JSON.stringify({ [params.get('appids')]: block }) });
    }
  });
  const item = { type: 'app', id: '1599340' };
  const us = { id: 'USD', currency: 'USD', ccCandidates: ['US'] };
  const cn = { id: 'CNY', currency: 'CNY', ccCandidates: ['CN'] };

  const price = await context.getPriceForItem(item, us);
  assert.equal(price?.ok, true);
  assert.equal(price.free, true);
  assert.deepEqual([price.initial, price.final, price.finalFormatted], [0, 0, 'Free']);
  assert.equal((await context.getPriceForItem(item, cn)).status, 'region-locked');
});

test('apps without a quote use explicit country restrictions and free flags from StoreBrowse', async () => {
  let block = { success: false };
  let storeItem;
  const { context } = await harness(['network.js', 'regional-prices.js'], {
    GM_xmlhttpRequest({ url, onload }) {
      const data = url.includes('/appdetails') ? { 10: block } : {
        response: { store_items: storeItem ? [storeItem] : [] }
      };
      onload({ status: 200, responseText: JSON.stringify(data) });
    }
  });
  for (const appBlock of [{ success: false }, { success: true, data: { is_free: false } }]) {
    block = appBlock;
    for (const missing of [undefined, { id: 10, success: 15 }, { id: 10, success: 1, is_free: false }]) {
      storeItem = missing;
      assert.equal(await context.getAppPrice('10', 'CN', 'CNY'), null);
    }
    storeItem = { id: 10, success: 1, is_free: true };
    const free = await context.getAppPrice('10', 'CN', 'CNY');
    assert.equal(free.status, 'free');
    assert.deepEqual([free.initial, free.final, free.finalFormatted], [0, 0, 'Free']);
    storeItem = { id: 10, success: 15, is_free: true, unvailable_for_country_restriction: true };
    const locked = await context.getAppPrice('10', 'CN', 'CNY');
    assert.equal(locked.ok, false);
    assert.equal(locked.status, 'region-locked');
    for (const invalid of [{ id: 10, is_free: 'true' }, { id: 10, unvailable_for_country_restriction: 'true' }]) {
      storeItem = invalid;
      await assert.rejects(context.getAppPrice('10', 'CN', 'CNY'), error => error.kind === 'invalid-response');
    }
  }
});

test('packages and bundles distinguish region locks, free items, and ordinary missing quotes', async () => {
  let storeItem;
  let fallbackCalls = 0;
  const { context } = await harness(['network.js', 'regional-prices.js'], {
    GM_xmlhttpRequest({ url, onload }) {
      if (url.includes('/packagedetails')) {
        fallbackCalls++;
        onload({ status: 200, responseText: JSON.stringify({ 10: { success: false } }) });
        return;
      }
      const payload = JSON.parse(new URL(url).searchParams.get('input_json'));
      assert.equal(payload.context.country_code, 'CN');
      assert.ok(payload.ids[0].packageid === 10 || payload.ids[0].bundleid === 10);
      onload({ status: 200, responseText: JSON.stringify({ response: { store_items: [storeItem] } }) });
    }
  });
  for (const getPrice of [context.getPackagePrice, context.getBundlePrice]) {
    storeItem = { id: 10, is_free: true, unvailable_for_country_restriction: true };
    const locked = await getPrice('10', 'CN', 'CNY');
    assert.equal(locked.ok, false);
    assert.equal(locked.status, 'region-locked');
    storeItem = { id: 10, is_free: true };
    const free = await getPrice('10', 'CN', 'CNY');
    assert.equal(free.status, 'free');
    assert.equal(free.final, 0);
    assert.equal(fallbackCalls, 0);
  }
  storeItem = { id: 10, success: 15 };
  assert.equal(await context.getPackagePrice('10', 'CN', 'CNY'), null);
  assert.equal(await context.getBundlePrice('10', 'CN', 'CNY'), null);
  assert.equal(fallbackCalls, 1);
});

test('regional candidates prefer valid prices, cache confirmed locks, and preserve request failures', async () => {
  const calls = [];
  const { context } = await harness(['network.js', 'regional-prices.js']);
  context.requestPrice = async (id, cc) => {
    calls.push(cc);
    if (cc === 'offline') throw Error('offline');
    if (cc === 'empty') return null;
    if (cc === 'locked') return { ok: false, status: 'region-locked' };
    return { ok: true, currency: 'EUR', final: 100, initial: 100 };
  };
  vm.runInContext('getAppPrice = requestPrice;', context);
  const region = ccCandidates => ({ id: 'EUR', currency: 'EUR', ccCandidates });
  const item = id => ({ type: 'app', id: String(id) });
  assert.equal((await context.getPriceForItem(item(10), region(['locked', 'priced']))).ok, true);
  assert.equal((await context.getPriceForItem(item(20), region(['empty', 'locked']))).status, 'region-locked');
  const callCount = calls.length;
  assert.equal((await context.getPriceForItem(item(20), region(['empty', 'locked']))).status, 'region-locked');
  assert.equal(calls.length, callCount);
  await assert.rejects(context.getPriceForItem(item(30), region(['locked', 'offline'])), /offline/);
  assert.equal(vm.runInContext("priceCache.has('app:30:EUR')", context), false);
});

test('temporary regional network failure is not cached or labeled as confirmed unavailability', async () => {
  let calls = 0;
  const { context } = await harness(['network.js', 'bundle-prices.js', 'regional-prices.js']);
  context.requestPrice = async () => { calls++; throw Error('offline'); };
  vm.runInContext('getAppPrice = requestPrice;', context);
  const item = { type: 'app', id: '10' }, region = { id: 'USD', currency: 'USD', ccCandidates: ['US'] };
  await assert.rejects(context.getPriceForItem(item, region), /offline/);
  await assert.rejects(context.getPriceForItem(item, region), /offline/);
  assert.equal(calls, 2);
  assert.equal(vm.runInContext('priceCache.size', context), 0);
  await settle();
});

test('business empty results, malformed responses, free apps and priced zero remain distinct', async () => {
  let block;
  const { context } = await harness(['network.js', 'regional-prices.js'], {
    GM_xmlhttpRequest({ url, onload }) {
      onload({ status: 200, responseText: JSON.stringify(url.includes('/appdetails')
        ? { 10: block } : { response: { store_items: [] } }) });
    }
  });
  for (const empty of [{ success: false }, { success: true, data: {} }]) {
    block = empty;
    assert.equal(await context.getAppPrice('10', 'US', 'USD'), null);
  }
  for (const invalid of [undefined, {}, { success: 'false' }, { success: true, data: [] },
    { success: true, data: { is_free: 'true' } }, { success: true, data: { price_overview: { final: -1 } } }]) {
    block = invalid;
    await assert.rejects(context.getAppPrice('10', 'US', 'USD'), error => error.kind === 'invalid-response');
  }
  block = { success: true, data: { is_free: true } };
  assert.equal((await context.getAppPrice('10', 'US', 'USD')).status, 'free');
  block = { success: true, data: { price_overview: { final: 0, initial: 0, currency: 'USD' } } };
  assert.equal((await context.getAppPrice('10', 'US', 'USD')).status, 'priced');
});

test('only confirmed region locks use the red lock badge and status changes clear its styling', async () => {
  const { context, document } = await harness(['styles.js', 'regional-prices.js'], {
    MARK_ATTR: 'data-region', STYLE_ID: 'prices', UI_STYLE_ID: 'settings', UI_ROOT_ID: 'ui'
  });
  let badge;
  const styles = [];
  document.getElementById = () => null;
  document.head = { appendChild: node => styles.push(node) };
  document.createElement = () => ({ setAttribute() {} });
  const price = { querySelector: () => badge, appendChild(node) { badge = node; } };
  context.addStyle();
  assert.match(styles[0].textContent, /\.sapx-region-locked\{[^}]*color:#e46767!important/);
  assert.ok(styles[0].textContent.indexOf('.sapx-region-locked{') > styles[0].textContent.indexOf('.sapx-region-status{'));
  context.markRegionalQuoteStatus(price, { id: 'USD' }, 'region-locked');
  assert.equal(badge.textContent, '锁区');
  assert.equal(badge.className, 'sapx-region-status sapx-region-locked');
  context.markRegionalQuoteStatus(price, { id: 'USD' }, 'no-quote');
  assert.equal(badge.textContent, '未取得报价');
  assert.doesNotMatch(badge.className, /locked/);
  context.markRegionalQuoteStatus(price, { id: 'USD' }, 'request-failed');
  assert.equal(badge.textContent, '价格暂时无法确认');
  assert.doesNotMatch(badge.className, /locked/);
});

test('displayed prices distinguish locks, free games and missing quotes when a card is reused', async () => {
  let appId = '10';
  let requests = 0;
  const children = [];
  const { context, document } = await harness(['network.js', 'regional-prices.js'], {
    isCartPage: () => false, getShowRegionCode: () => true,
    getTargetRegion: () => ({ id: 'CNY', short: 'CN', currency: 'CNY', ccCandidates: ['CN'] }),
    EXTRA_CLASS: 'sapx-extra-price', MARK_ATTR: 'data-region',
    GM_xmlhttpRequest({ url, onload }) {
      requests++;
      const params = new URL(url).searchParams;
      let data;
      if (params.has('appids')) {
        const id = params.get('appids');
        data = { [id]: id === '20' ? { success: true, data: { is_free: true } } : { success: false } };
      } else {
        const id = JSON.parse(params.get('input_json')).ids[0].appid;
        data = id === 40 ? {} : { response: { store_items: [
          { id, success: 15, unvailable_for_country_restriction: id === 10 }
        ] } };
      }
      onload({ status: 200, responseText: JSON.stringify(data) });
    }
  });
  document.createElement = () => {
    const attributes = new Map();
    return {
      style: {}, className: '', setAttribute: (key, value) => attributes.set(key, value),
      getAttribute: key => attributes.get(key), remove() { children.splice(children.indexOf(this), 1); }
    };
  };
  const priceEl = {
    nodeType: 1, isConnected: true, textContent: '$10.00', classList: { contains: () => false },
    closest: selector => selector === 'a[href]' ? { getAttribute: () => '/app/' + appId + '/' } : null,
    querySelector: selector => children.find(node => node.className.split(' ').includes(selector.slice(1))),
    querySelectorAll: () => [...children], appendChild: node => children.push(node)
  };
  for (const [id, text, locked] of [
    ['10', '锁区', true], ['20', '(CN Free)', false],
    ['30', '未取得报价', false], ['40', '价格暂时无法确认', false]
  ]) {
    appId = id;
    await context.enhancePriceElement(priceEl, 'final');
    assert.equal(children.length, 1);
    assert.equal(children[0].textContent, text);
    assert.equal(children[0].className.includes('sapx-region-locked'), locked);
    const requestCount = requests;
    await context.enhancePriceElement(priceEl, 'final');
    assert.equal(requests, requestCount);
  }
});

test('cart summary counts region locks separately from free, missing and failed prices', async () => {
  const rows = [10, 20, 30, 40].map(id => cartRow('/app/' + id + '/'));
  const totalRow = { isConnected: true };
  const total = { getClientRects: () => [1], closest: () => totalRow };
  const box = { isConnected: true, innerHTML: '' };
  const { context, document } = await harness(['regional-prices.js'], {
    isCartPage: () => true, CART_SUMMARY_ID: 'summary', getShowRegionCode: () => true,
    getTargetRegion: () => ({ id: 'CNY', short: 'CN', currency: 'CNY' })
  });
  document.querySelectorAll = selector => selector.includes('role="button"') ? rows : [total];
  document.getElementById = () => box;
  context.requestPrice = async item => {
    if (item.id === '10') return { ok: false, status: 'region-locked' };
    if (item.id === '20') return { ok: true, status: 'free', free: true, final: 0 };
    if (item.id === '30') return { ok: false, status: 'no-quote' };
    throw Error('offline');
  };
  vm.runInContext('getPriceForItem = requestPrice;', context);
  await context.updateCartSummary();
  assert.match(box.innerHTML, /已确认小计.*0\.00/);
  assert.match(box.innerHTML, /sapx-warn">目标地区有 1 项锁区，当前地区价格换算暂不可用，未计入预估/);
  assert.match(box.innerHTML, /目标地区有 1 项未取得报价，未计入小计/);
  assert.match(box.innerHTML, /有 1 项价格暂时无法确认，未计入小计/);
  rows.splice(1);
  await context.updateCartSummary();
  assert.match(box.innerHTML, /sapx-value">—/);
  assert.match(box.innerHTML, /有 1 项锁区/);
  assert.doesNotMatch(box.innerHTML, /0\.00|未取得报价|暂时无法确认/);
});

test('converted regional prices visibly identify stale rate timestamps', async () => {
  const { context } = await harness(['regional-prices.js'], {
    conversion: { setting: { regionalDisplayCurrency: 'CNY' }, getRateQuote: async () => ({ rate: 0.125, stale: true, updatedAt: 1 }) }
  });
  assert.match(await context.formatRegionalDisplayPrice(100, 'USD', '$1'), /旧汇率/);
});

test('locked cart items use account-region prices with correct exchange direction and currency precision', async () => {
  const page = { UserConfig: { steamid: '76561198000000001', country_code: 'JP' } };
  const { context } = await harness(['regional-prices.js'], {
    unsafeWindow: page,
    conversion: { getCountryInfo: () => ({ currencyCode: 'JPY' }),
      getRateQuote: async (source, target) => {
        assert.equal(source, 'JPY');
        assert.equal(target, 'CNY');
        return { rate: 20, stale: true, updatedAt: 1 };
      } }
  });
  const calls = [];
  context.getPriceForItem = async (item, region) => {
    calls.push(region);
    return region.id === 'CNY' ? { ok: false, status: 'region-locked' }
      : { ok: true, currency: 'JPY', initial: 2000, final: 1500, completion: true };
  };
  const region = { id: 'CNY', currency: 'CNY', ccCandidates: ['CN'] };
  const price = await context.getCartRegionalPrice({ type: 'bundle', id: '42' }, region);
  assert.equal(price.final, 7500);
  assert.equal(price.initial, 10000);
  assert.equal(price.currency, 'CNY');
  assert.equal(price.completion, true);
  assert.equal(price.regionalFallback.country, 'JP');
  assert.equal(price.regionalFallback.stale, true);
  assert.deepEqual(Array.from(calls[1].ccCandidates), ['JP']);

  context.conversion.getCountryInfo = () => ({ currencyCode: 'USD' });
  context.conversion.getRateQuote = async () => ({ rate: 1 / 150 });
  page.UserConfig.country_code = 'US';
  context.getPriceForItem = async (item, requested) => requested.id === 'JPY'
    ? { ok: false, status: 'region-locked' } : { ok: true, currency: 'USD', final: 1234, initial: 2000 };
  const yen = await context.getCartRegionalPrice({ type: 'app', id: '10' }, { id: 'JPY', currency: 'JPY', ccCandidates: ['JP'] });
  assert.equal(yen.final, 1851);
  assert.equal(yen.initial, 3000);
});

test('cart fallback applies only to confirmed locks and keeps failed conversions out of estimates', async () => {
  const { context } = await harness(['network.js', 'regional-prices.js'], {
    unsafeWindow: { UserConfig: { steamid: '76561198000000001', country_code: 'US' } },
    conversion: { getCountryInfo: () => ({ currencyCode: 'USD' }), getRateQuote: async () => { throw Error('offline'); } }
  });
  const region = { id: 'CNY', currency: 'CNY', ccCandidates: ['CN'] };
  const item = { type: 'app', id: '10' };
  for (const status of ['no-quote', 'priced', 'free']) {
    let calls = 0;
    const original = { ok: status !== 'no-quote', status };
    context.getPriceForItem = async () => { calls++; return original; };
    assert.equal(await context.getCartRegionalPrice(item, region), original);
    assert.equal(calls, 1);
  }
  for (const source of [{ ok: false, status: 'no-quote' }, { ok: false, status: 'region-locked' },
    { ok: true, currency: 'USD', final: 100, initial: 100 }]) {
    context.getPriceForItem = async (item, requested) => requested.id === 'CNY' ? { ok: false, status: 'region-locked' } : source;
    const failed = await context.getCartRegionalPrice(item, region);
    assert.equal(failed.ok, false);
    assert.equal(failed.status, 'region-locked');
    assert.equal(failed.fallbackFailed, true);
  }
  context.conversion.getRateQuote = async () => { throw Error('zero must not load rates'); };
  context.getPriceForItem = async (item, requested) => requested.id === 'CNY' ? { ok: false, status: 'region-locked' }
    : { ok: true, currency: 'USD', final: 0, initial: 0 };
  const zero = await context.getCartRegionalPrice(item, region);
  assert.equal(zero.final, 0);
  assert.equal(zero.free, false);
  context.getPriceForItem = async (item, requested) => {
    if (requested.id === 'CNY') return { ok: false, status: 'region-locked' };
    throw context.requestError('aborted', 'cancelled');
  };
  await assert.rejects(context.getCartRegionalPrice(item, region), error => error.kind === 'aborted');
});

test('cart annotations and totals identify converted locked prices, stale rates and incomplete estimates', async () => {
  const rows = [10, 20, 30].map(id => cartRow('/app/' + id + '/'));
  const region = { id: 'CNY', short: 'CN', currency: 'CNY', ccCandidates: ['CN'] };
  const totalRow = { isConnected: true };
  const total = { getClientRects: () => [1], closest: () => totalRow };
  const box = { isConnected: true, innerHTML: '' };
  const { context, document } = await harness(['regional-prices.js'], {
    isCartPage: () => true, getTargetRegion: () => region, getShowRegionCode: () => true,
    CART_SUMMARY_ID: 'summary', EXTRA_CLASS: 'sapx-extra-price', MARK_ATTR: 'data-region',
    unsafeWindow: { UserConfig: { country_code: 'US' } },
    conversion: { setting: { regionalDisplayCurrency: '' }, getCountryInfo: () => ({ currencyCode: 'USD' }),
      getRateQuote: async () => ({ rate: 0.125, stale: true, updatedAt: 1 }) }
  });
  document.querySelectorAll = selector => selector.includes('role="button"') ? rows : [total];
  document.getElementById = () => box;
  context.getPriceForItem = async (item, requested) => {
    if (item.id === '30') return { ok: false, status: 'no-quote' };
    if (item.id === '20') return { ok: true, currency: 'CNY', final: 2000, initial: 2000 };
    return requested.id === 'CNY' ? { ok: false, status: 'region-locked' }
      : { ok: true, currency: 'USD', final: 1000, initial: 1500 };
  };
  let extra;
  document.createElement = () => ({ style: {}, setAttribute() {} });
  const priceEl = { nodeType: 1, isConnected: true, textContent: '$10.00', classList: { contains: () => false },
    closest: () => rows[0], querySelectorAll: () => [], querySelector: () => null, appendChild: node => { extra = node; } };
  await context.enhancePriceElement(priceEl, 'final');
  assert.match(extra.textContent, /锁区 · 按当前地区 US 价格换算：≈ .*80\.00/);
  assert.match(extra.textContent, /旧汇率/);
  await context.updateCartSummary();
  assert.match(box.innerHTML, /目标地区预估小计（含锁区换算）/);
  assert.match(box.innerHTML, /≈ .*100\.00/);
  assert.match(box.innerHTML, /含 1 项目标地区锁区商品，已按当前账号地区价格换算为目标地区币种计入/);
  assert.match(box.innerHTML, /不代表目标地区可购买/);
  assert.match(box.innerHTML, /锁区商品换算使用旧汇率/);
  rows.pop();
  await context.updateCartSummary();
  assert.match(box.innerHTML, /目标地区预估总额（含锁区换算）/);
});

test('regional prices only queue near the viewport and keep shared requests while a viewer remains', async () => {
  let viewport;
  const requests = [];
  const { context, document, time, observers } = await harness(['network.js', 'bundle-prices.js', 'regional-prices.js'], {
    isCartPage: () => false, isWishlistPage: () => false,
    getTargetRegion: () => ({ id: 'USD', currency: 'USD', ccCandidates: ['US'] }),
    EXTRA_CLASS: 'sapx-extra-price', MARK_ATTR: 'data-region', getShowRegionCode: () => false,
    IntersectionObserver: class {
      targets = new Set();
      constructor(callback, options) { this.callback = callback; this.options = options; viewport = this; }
      observe(node) { this.targets.add(node); }
      unobserve(node) { this.targets.delete(node); }
      disconnect() { this.targets.clear(); }
      report(nodes, isIntersecting) { this.callback(nodes.map(target => ({ target, isIntersecting }))); }
    },
    GM_xmlhttpRequest({ url, onload }) {
      const id = new URL(url).searchParams.get('appids');
      requests.push({ id, finish: () => onload({ status: 200, responseText: JSON.stringify({
        [id]: { success: true, data: { is_free: true } }
      }) }) });
    }
  });
  context.window.getComputedStyle = () => ({});
  context.location.pathname = '/search/';
  const selector = vm.runInContext('PRICE_SELECTORS', context);
  const priceElement = id => ({
    nodeType: 1, isConnected: true, appId: String(id), textContent: '$10.00',
    classList: { contains: () => false }, matches: value => value.includes('.discount_final_price'),
    closest(value) { return value === 'a[href]' ? { getAttribute: () => '/app/' + this.appId + '/' } : null; },
    querySelector(value) { return value === '.sapx-extra-price' ? this.extra : null; },
    querySelectorAll() { return []; }, appendChild(node) { this.extra = node; }
  });
  const prices = Array.from({ length: 200 }, (_, index) => priceElement(index + 1));
  const duplicate = priceElement(5);
  document.querySelectorAll = value => value.startsWith(selector) ? [...prices, duplicate] : [];
  document.createElement = () => ({ style: {}, setAttribute() {} });
  const scope = context.startObserver();
  await time.advance(200);
  assert.equal(viewport.options.rootMargin, '200px');
  assert.equal(viewport.targets.size, 201);
  viewport.report(prices.slice(6), false);
  await settle();
  assert.equal(requests.length, 0);

  viewport.report([...prices.slice(0, 6), duplicate], true);
  await settle();
  const waiting = () => vm.runInContext('requestQueue.queue.length', context);
  assert.deepEqual(requests.map(request => request.id), ['1', '2', '3', '4']);
  assert.equal(waiting(), 2);
  viewport.report([prices[0], prices[4], prices[5]], false);
  assert.equal(waiting(), 1);
  requests[0].finish();
  await settle();
  assert.equal(requests.at(-1).id, '5');
  assert.equal(prices[0].extra, undefined);
  requests.at(-1).finish();
  await settle();
  assert.equal(duplicate.extra.textContent, '(Free)');
  assert.equal(prices[4].extra, undefined);

  viewport.report([prices[0], prices[5]], true);
  await settle();
  assert.equal(prices[0].extra.textContent, '(Free)');
  assert.deepEqual(requests.map(request => request.id), ['1', '2', '3', '4', '5', '6']);
  viewport.report([prices[6]], true);
  assert.equal(waiting(), 1);
  prices[6].isConnected = false;
  observers[0].callback([{ type: 'childList', target: document.body, removedNodes: [prices[6]] }]);
  assert.equal(waiting(), 0);
  assert.equal(viewport.targets.has(prices[6]), false);

  prices[1].appId = '200';
  requests[1].finish();
  await settle();
  assert.equal(prices[1].extra, undefined);
  await time.advance(200);
  const replacement = requests.filter(request => request.id === '200');
  assert.equal(replacement.length, 1);
  replacement[0].finish();
  await settle();
  assert.equal(prices[1].extra.textContent, '(Free)');

  scope.dispose();
  await settle();
  assert.equal(viewport.targets.size, 0);
});

test('extra cart price is rendered for an ambiguous bundle and follows a replaced capsule', async () => {
  let row = cartRow('/bundle/42/');
  let extra;
  const priceEl = {
    nodeType: 1, isConnected: true, textContent: '$10.00',
    classList: { contains: () => false },
    closest: selector => row.matches(selector) ? row : null,
    querySelector: selector => selector === '.sapx-extra-price' ? extra : null,
    querySelectorAll: () => extra ? [extra] : [],
    appendChild(node) { extra = node; }
  };
  const { context, document } = await harness(['bundle-prices.js', 'regional-prices.js'], {
    isCartPage: () => true, getTargetRegion: () => ({ id: 'CNY', short: 'CN' }),
    getShowRegionCode: () => true, EXTRA_CLASS: 'sapx-extra-price', MARK_ATTR: 'data-region'
  });
  document.createElement = () => {
    const attrs = new Map();
    return { style: {}, setAttribute: (key, value) => attrs.set(key, value),
      getAttribute: key => attrs.get(key), remove() { extra = undefined; } };
  };
  const calls = [];
  context.requestPrice = async item => {
    calls.push(context.itemKey(item));
    return { ok: true, finalFormatted: item.type === 'bundle' ? '¥20.00' : '¥30.00' };
  };
  vm.runInContext('getPriceForItem = requestPrice;', context);
  await context.enhancePriceElement(priceEl, 'final');
  assert.equal(extra.textContent, '(CN ¥20.00)');
  await context.enhancePriceElement(priceEl, 'final');
  assert.equal(calls.length, 1);
  row = cartRow('/sub/123/');
  await context.enhancePriceElement(priceEl, 'final');
  assert.equal(extra.textContent, '(CN ¥30.00)');
  assert.deepEqual(calls, ['bundle:42', 'package:123']);
});

test('JPY Steam prices are converted into the selected currency without initializing account conversion', async () => {
  const requests = [];
  const { context } = await harness([
    'config.js', 'network.js', 'regional-prices.js', 'conversion/settings.js',
    'conversion/rates.js', 'conversion/price-processor.js', 'conversion/index.js'
  ], {
    GM_info: { script: { version: '1.10.0' } },
    GM_xmlhttpRequest({ url, onload }) {
      if (url.includes('/appdetails')) {
        onload({ status: 200, responseText: JSON.stringify({ 10: { success: true, data: { price_overview: {
          currency: 'JPY', initial: 150000, final: 75000, initial_formatted: '¥1,500', final_formatted: '¥750'
        } } } }) });
      } else {
        requests.push(url);
        onload({ status: 200, responseText: JSON.stringify({ USD: { JPY: 150 } }) });
      }
    }
  });
  const price = await context.getAppPrice('10', 'JP', 'JPY');
  assert.deepEqual([price.initial, price.final], [1500, 750]);
  const settings = vm.runInContext('conversion.setting', context);
  const formatFinal = () => context.formatRegionalDisplayPrice(price.final, price.currency, price.finalFormatted);
  assert.equal(await formatFinal(), '¥750');
  settings.regionalDisplayCurrency = 'JPY';
  assert.equal(await formatFinal(), '¥750');
  assert.equal(requests.length, 0);
  settings.regionalDisplayCurrency = 'USD';
  const expected = amount => '≈ ' + new Intl.NumberFormat(undefined, {
    style: 'currency', currency: 'USD', currencyDisplay: 'code'
  }).format(amount);
  assert.deepEqual(await Promise.all([
    context.formatRegionalDisplayPrice(price.initial, price.currency, price.initialFormatted), formatFinal()
  ]), [expected(10), expected(5)]);
  assert.equal(await formatFinal(), expected(5));
  assert.deepEqual(requests, ['https://api.augmentedsteam.com/rates/v1?to=JPY']);
  settings.regionalDisplayCurrency = 'EUR';
  assert.equal(await formatFinal(), '¥750');
});
