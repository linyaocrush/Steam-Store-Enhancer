import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { i18nSource } from './helpers/i18n.mjs';
import { harness } from './helpers/runtime.mjs';
import { sources } from '../scripts/build.mjs';

const source = await i18nSource();

function load({ preference = 'auto', languages = [], language, read } = {}) {
  const context = vm.createContext({ navigator: { languages, language },
    GM_getValue: read || ((key, fallback) => key === 'sse_language' ? preference : fallback) });
  vm.runInContext(source, context);
  return { context, api: vm.runInContext('i18n', context) };
}

test('automatic language selection honors browser preference order and regional variants', () => {
  for (const [languages, expected] of [
    [['ja-JP', 'en-US'], 'ja'], [['en-GB', 'ja'], 'en'], [['zh-TW', 'en'], 'zh-CN'],
    [['zh-HK'], 'zh-CN'], [['ZH_cn'], 'zh-CN'], [['fr-FR', 'ja'], 'ja'],
    [['de-DE'], 'en'], [[], 'en'], [[null, 1, {}, 'constructor'], 'en']
  ]) assert.equal(load({ languages }).api.language, expected, JSON.stringify(languages));
  assert.equal(load({ language: 'ja-JP' }).api.language, 'ja');
  assert.equal(load({ languages: ['fr'], language: 'zh-CN' }).api.language, 'zh-CN');
});

test('manual language overrides detection; invalid settings and unreadable storage use automatic selection', () => {
  for (const preference of ['zh-CN', 'en', 'ja']) {
    const { api } = load({ preference, languages: ['ja-JP', 'zh-CN'] });
    assert.equal(api.preference, preference);
    assert.equal(api.language, preference);
  }
  for (const preference of ['EN', 'de', null, {}, true]) {
    const { api } = load({ preference, languages: ['ja-JP'] });
    assert.equal(api.preference, 'auto');
    assert.equal(api.language, 'ja');
  }
  assert.equal(load({ languages: ['zh-CN'], read() { throw Error('storage'); } }).api.language, 'zh-CN');
});

test('translations preserve interpolation values literally and fall back safely', () => {
  const { context, api } = load({ preference: 'en' });
  assert.equal(api.t('设置'), 'Settings');
  assert.equal(api.t('选择 {name}', { name: '$& <b>{count}</b>' }), 'Select $& <b>{count}</b>');
  assert.equal(api.t('已选 {count} 位', { count: 0 }), 'Selected: 0');
  assert.equal(api.t('已选 {count} 位'), 'Selected: {count}');
  assert.equal(api.t('Unknown {name}', { name: 'value' }), 'Unknown value');
  vm.runInContext("I18N_MESSAGES.push(['fallback', 'English fallback', ''], ['source fallback', '', '']);", context);
  const japanese = vm.runInContext("createI18n({ read: () => 'ja' })", context);
  assert.equal(japanese.t('fallback'), 'English fallback');
  assert.equal(japanese.t('source fallback'), 'source fallback');
});

test('all shipped messages have complete English/Japanese translations and matching placeholders', () => {
  const { context } = load();
  const rows = vm.runInContext('I18N_MESSAGES', context);
  const seen = new Set();
  const placeholders = value => [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
  for (const [zh, en, ja] of rows) {
    assert.equal(seen.has(zh), false, `Duplicate message: ${zh}`);
    seen.add(zh);
    assert.ok(en?.trim(), `Missing English: ${zh}`);
    assert.ok(ja?.trim(), `Missing Japanese: ${zh}`);
    assert.deepEqual(placeholders(en), placeholders(zh), `English placeholders: ${zh}`);
    assert.deepEqual(placeholders(ja), placeholders(zh), `Japanese placeholders: ${zh}`);
  }
});

test('every literal translation call has a catalog entry', async () => {
  const { context } = load();
  const messages = new Set(vm.runInContext('I18N_MESSAGES.map(row => row[0])', context));
  for (const name of sources.filter(name => !name.startsWith('i18n/'))) {
    const code = await readFile(new URL('../src/' + name, import.meta.url), 'utf8');
    for (const match of code.matchAll(/\bt\(\s*('(?:\\.|[^'\\])*')/g)) {
      const message = vm.runInNewContext(match[1]);
      assert.ok(messages.has(message), `${name}: ${message}`);
    }
  }
});

test('regional labels use translated region and currency names', () => {
  const country = { code: 'JP', name: '日本', nameEn: 'Japan' };
  assert.equal(load({ preference: 'en' }).api.countryName(country), 'Japan');
  assert.equal(load({ preference: 'ja' }).api.countryName(country), '日本');
  const region = { id: 'SASIA_USD', currency: 'USD' };
  assert.equal(load({ preference: 'ja' }).api.currencyName(region), '南アジア - 米ドル');
  assert.match(load({ preference: 'en' }).api.currencyName({ id: 'JPY', currency: 'JPY' }), /Japanese yen/i);
});

test('settings render and persist the global language, including returning to automatic mode', async () => {
  for (const [language, heading, label] of [['en', 'Steam Store Enhancer settings', 'Interface language'], ['ja', 'Steam Store Enhancer の設定', '表示言語']]) {
    const stored = new Map([['sse_language', language]]);
    const fields = new Map();
    const field = id => {
      if (!fields.has(id)) fields.set(id, { value: '', checked: false, textContent: '',
        addEventListener() {}, removeAttribute() {}, replaceChildren() {}, focus() {} });
      return fields.get(id);
    };
    let root;
    let reloads = 0;
    const { context } = await harness(['config.js', 'settings.js'], {
      navigator: { languages: ['zh-CN'] },
      document: { getElementById: () => root, documentElement: { appendChild(node) { root = node; } },
        createElement: () => ({ querySelector: field, classList: { add() {} } }) },
      activateModalFocus: () => () => {},
      location: { reload() { reloads++; } },
      GM_getValue: (key, fallback) => stored.has(key) ? stored.get(key) : fallback,
      GM_setValue: (key, value) => stored.set(key, value),
      conversion: { countries: [{ code: 'JP', nameEn: 'Japan', name: '日本', currencyCode: 'JPY' }],
        setting: { countyCode: 'CN', currencySymbol: '￥', rateCacheExpired: 3600000, currencySymbolBeforeValue: true, customRate: 1 }, save() {} }
    });
    vm.runInContext('activateModalFocus = () => () => {}; openSettingsUI()', context);
    assert.ok(root.innerHTML.includes(heading));
    assert.ok(root.innerHTML.includes(label));
    assert.match(root.innerHTML, /value="auto"/);
    assert.match(root.innerHTML, /value="ja">日本語/);
    assert.doesNotMatch(root.innerHTML, /sse-cart-language/);
    assert.equal(field('#sse-language').value, language);
    field('#sse-language').value = 'auto';
    field('#sapx-save').onclick();
    assert.equal(stored.get('sse_language'), 'auto');
    assert.equal(reloads, 1);
    assert.equal(load({ preference: stored.get('sse_language'), languages: ['zh-CN'] }).api.language, 'zh-CN');
  }
});

test('countdowns, reviews and regional status badges render in the chosen language', async () => {
  for (const [language, days, reviews, locked] of [
    ['en', '1d 01:01:01', '90% positive (1,000 reviews)', 'Region locked'],
    ['ja', '1日 01:01:01', '90% が好評（1,000 件）', '地域制限']
  ]) {
    const { context } = await harness(['config.js', 'wishlist-sale.js', 'game-hover.js', 'regional-prices.js'], {
      GM_getValue: (key, fallback) => key === 'sse_language' ? language : fallback
    });
    assert.equal(context.formatWishlistSaleCountdown(90061000), days);
    assert.equal(context.formatGameHoverReviews(90, 1000), reviews);
    const badge = { setAttribute() {} };
    context.markRegionalQuoteStatus({ querySelector: () => badge }, { id: 'JPY' }, 'region-locked');
    assert.equal(badge.textContent, locked);
  }
});

test('Japanese Steam cart and discount labels are recognized independently of script language', async () => {
  const { context } = await harness(['cart-tools.js', 'wishlist-sale.js']);
  const button = textContent => ({ textContent, getAttribute: () => null });
  assert.equal(context.isInCartButton(button('カート内')), true);
  assert.equal(context.isInCartButton(button('カートに入っています')), true);
  assert.equal(context.isInCartButton(button('カートに追加')), false);
  const link = { querySelectorAll: selector => selector === '[aria-label]' ? [{ getAttribute: () => '50% オフ' }] : [] };
  assert.equal(context.findWishlistSalePrice({ querySelectorAll: selector => selector === 'a[href*="/app/"]' ? [link] : [] }), link);
});

test('clearing caches preserves the language preference', async () => {
  const stored = new Map([['sse_language', 'ja'], ['sse_family_cache_v2', {}]]);
  const { context } = await harness(['cache.js'], {
    GM_getValue: (key, fallback) => stored.has(key) ? stored.get(key) : fallback,
    GM_deleteValue: key => stored.delete(key), location: { reload() {} }
  });
  context.clearScriptCaches();
  assert.equal(stored.get('sse_language'), 'ja');
  assert.equal(stored.has('sse_family_cache_v2'), false);
});

test('translated READMEs exist and the main README links to both language buttons', async () => {
  const [zh, en, ja] = await Promise.all(['README.md', 'README.en.md', 'README.ja.md'].map(file => readFile(new URL('../' + file, import.meta.url), 'utf8')));
  assert.match(zh.slice(0, 1000), /\]\(\.\/README\.en\.md\)/);
  assert.match(zh.slice(0, 1000), /\]\(\.\/README\.ja\.md\)/);
  assert.match(en, /Interface language/);
  assert.match(ja, /表示言語/);
});
