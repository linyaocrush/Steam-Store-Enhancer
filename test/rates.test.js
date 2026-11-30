import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { loggingSource } from './helpers/logging.mjs';
import { i18nSource } from './helpers/i18n.mjs';
import { clock } from './helpers/runtime.mjs';

async function harness({ cache, fetchRates, values = new Map(), time } = {}) {
  const context = vm.createContext({
    ...time,
    GM_getValue: (key, fallback) => values.has(key) ? values.get(key) : fallback,
    GM_setValue: (key, value) => values.set(key, value), GM_deleteValue: key => values.delete(key),
    GM_info: { script: { version: '1.3.1' } }, fetchRates,
    // JSON hydration of the existing cache format must produce a Map.
    cache: cache ? JSON.stringify({ caches: { 'USD:CNY': cache } }) : null
  });
  const modules = await Promise.all(['settings', 'rates', 'index'].map(name =>
    readFile(new URL(`../src/conversion/${name}.js`, import.meta.url), 'utf8')));
  // Obtain the existing serializer from the conversion bundle, without starting page features.
  const serializer = modules[2].slice(modules[2].indexOf('  class Jsons {'), modules[2].indexOf('  const countyInfos'));
  vm.runInContext(await i18nSource() + '\n' + await loggingSource() + '\n' + serializer + '\n' + modules[0] + '\n' + modules[1] + `
    const settings = createConversionSettings({Jsons, countyCode2Info: new Map()});
    if (cache) GM_setValue('Storage:RateCache', cache);
    const service = createRateService({storage: settings.storage, fetchRates,
      getSetting: () => ({oldVersion: '1.3.1', currVersion: '1.3.1', rateCacheExpired: 3600000}),
      getContext: () => ({
        currentCountyInfo: {currencyCode: 'USD'}, targetCountyInfo: {currencyCode: 'CNY'}})});
  `, context);
  return vm.runInContext('service', context);
}

test('rate service hydrates existing caches without making requests', async () => {
  const service = await harness({ cache: { from: 'USD', to: 'CNY', rate: 0.125, createdAt: Date.now() },
    fetchRates: () => { throw Error('unexpected request'); } });
  assert.equal(await service.getRate(), 0.125);
});

test('rate quotes expose stale timestamps, throttle refresh failures and recover after cooldown', async () => {
  const time = clock();
  await time.advance(3600000);
  let available = false, calls = 0;
  const service = await harness({ time, cache: { from: 'USD', to: 'CNY', rate: 0.125, createdAt: 1 },
    fetchRates: async () => { calls++; if (!available) throw Error('offline'); return new Map([['CNY', { USD: 0.14 }]]); } });
  const quote = await service.getQuote();
  assert.equal(quote.stale, true);
  assert.equal(quote.updatedAt, 1);
  await service.getQuote();
  assert.equal(calls, 1);
  available = true;
  await time.advance(60000);
  const fresh = await service.getQuote();
  assert.equal(fresh.stale, false);
  assert.equal(fresh.rate, 0.14);
  assert.equal(fresh.updatedAt, time.Date.now());
  assert.equal(calls, 2);
});

test('no-cache breakers expire; cross-tab leases and shared cache prevent duplicate requests', async () => {
  const time = clock(), values = new Map();
  let calls = 0, finish;
  const fetchRates = () => { calls++; return new Promise(resolve => { finish = resolve; }); };
  const a = await harness({ time, values, fetchRates });
  const b = await harness({ time, values, fetchRates });
  const pending = a.getRate();
  await assert.rejects(b.getRate(), error => error.kind === 'cooldown');
  assert.equal(calls, 1);
  finish(new Map([['CNY', { USD: 0.125 }]]));
  await pending;
  assert.equal(await b.getRate(), 0.125);
  assert.equal(calls, 1);

  let recovered = false;
  const empty = await harness({ time, fetchRates: async () => {
    if (!recovered) throw Error('offline');
    return new Map([['CNY', { USD: 0.2 }]]);
  } });
  await assert.rejects(empty.getRate(), /offline/);
  await assert.rejects(empty.getRate(), /熔断/);
  recovered = true;
  await time.advance(60000);
  assert.equal(await empty.getRate(), 0.2);
});

test('aborting a rate read releases the shared lease without poisoning the currency pair', async () => {
  let calls = 0;
  const service = await harness({ fetchRates: async () => {
    if (++calls === 1) throw Object.assign(Error('cancelled'), { kind: 'aborted' });
    return new Map([['CNY', { USD: 0.125 }]]);
  } });
  await assert.rejects(service.getRate(), error => error.kind === 'aborted');
  assert.equal(await service.getRate(), 0.125);
});

test('concurrent currency queries merge into one request and then use memory cache', async () => {
  let calls = 0;
  const service = await harness({ fetchRates: async () => { calls++; return new Map([['CNY', { USD: 0.125 }]]); } });
  assert.deepEqual(await Promise.all([service.getRate(), service.getRate()]), [0.125, 0.125]);
  assert.equal(await service.getRate(), 0.125);
  assert.equal(calls, 1);
});

test('rate refresh failures fall back to stale cache, and missing rates only block the affected pair', async () => {
  const stale = await harness({ cache: { from: 'USD', to: 'CNY', rate: 0.125, createdAt: 1 },
    fetchRates: async () => { throw Error('offline'); } });
  assert.equal(await stale.getRate(), 0.125);
  assert.equal(stale.brokenPairs.size, 0);
  let calls = 0;
  const empty = await harness({ fetchRates: async from => {
    calls++;
    if (from === 'JPY') return new Map([['USD', { JPY: 150 }]]);
    throw Error('offline');
  } });
  await assert.rejects(empty.getRate(), /offline/);
  await assert.rejects(empty.getRate(), /熔断/);
  assert.equal(calls, 1);
  assert.equal(await empty.getRate('JPY', 'USD'), 150);
});
