import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { i18nSource } from './helpers/i18n.mjs';

const source = await i18nSource() + '\n' + await readFile(new URL('../src/conversion/settings.js', import.meta.url), 'utf8');
function load(raw, { unreadable = false, unwritable = false } = {}) {
  const values = new Map(raw === undefined ? [] : [['Storage:Setting', raw]]);
  const warnings = [];
  const context = vm.createContext({
    GM_getValue() { if (unreadable) throw new Error('denied'); return values.get('Storage:Setting'); },
    GM_setValue(key, value) { if (unwritable) throw new Error('denied'); values.set(key, value); },
    GM_deleteValue: key => values.delete(key), GM_info: { script: { version: '1.15.4' } },
    diagnostics: { scope: () => ({ debug() {}, warn: (...args) => warnings.push(args) }) },
    countries: new Map([['CN', { currencyCode: 'CNY' }], ['US', { currencyCode: 'USD' }]])
  });
  const manager = vm.runInContext(source + '\ncreateConversionSettings({ Jsons: { toString: JSON.stringify }, countyCode2Info: countries }).SettingManager.instance', context);
  return { manager, values, warnings };
}

test('conversion settings recover from corrupt JSON, wrong shapes, invalid fields and storage failures', () => {
  for (const raw of ['{', 'null', '[]', 'false', '0', '"text"', '{"customRate":"2"}',
    '{"countyCode":"ZZ"}', '{"useCustomRate":1}', '{"rateCacheExpired":-1}',
    '{"customRate":0}', '{"regionalDisplayCurrency":"ZZZ"}', '{"disableOnMarket":null}']) {
    const { manager, values, warnings } = load(raw);
    assert.equal(manager.setting.countyCode, 'CN', raw);
    assert.equal(manager.setting.customRate, 1, raw);
    assert.match(manager.recoveryMessage, /恢复/);
    assert.ok(values.has('Storage:Setting:recovery'));
    assert.equal(warnings.length, 1);
  }
  for (const options of [{ unreadable: true }, { unwritable: true }, { unreadable: true, unwritable: true }]) {
    const { manager } = load('{', options);
    assert.equal(manager.setting.customRate, 1);
    assert.ok(manager.recoveryMessage);
  }
});

test('missing settings fields use defaults and unknown/prototype keys never enter live or saved settings', () => {
  const { manager, values } = load('{"countyCode":"US","__proto__":{"polluted":true},"constructor":{},"logLevel":"debug","token":"secret"}');
  assert.equal(manager.setting.countyCode, 'US');
  assert.equal(manager.setting.customRate, 1);
  assert.equal(manager.setting.polluted, undefined);
  assert.equal(Object.hasOwn(manager.setting, 'logLevel'), false);
  assert.equal(Object.hasOwn(manager.setting, 'token'), false);
  assert.doesNotMatch(values.get('Storage:Setting'), /secret|polluted|logLevel/);
  assert.equal(manager.recoveryMessage, undefined);
  assert.throws(() => manager.saveSetting({ customRate: NaN }), /customRate/);
  assert.equal(manager.setting.customRate, 1);
  assert.doesNotThrow(() => load());
});
