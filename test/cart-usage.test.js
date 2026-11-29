import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const context = vm.createContext({});
vm.runInContext(await readFile(new URL('../src/cart-tools.js', import.meta.url), 'utf8'), context);
const modify = context.modifyCartUsage;
const items = [true, false, true].map((value, i) => ({ line_item_id: String(i + 1), flags: { is_private: value } }));

test('gift/self conversions preserve mixed privacy choices and verify the resulting cart', async () => {
  for (const gift of [true, false]) {
    const calls = [];
    const result = await modify({ items, gift, giftInfo: null, account: async (method, payload) => {
      calls.push({ method, payload });
      return { cart: { line_items: items } };
    } });
    assert.deepEqual(calls.slice(0, 3).map(call => call.payload.flags.is_private), [true, false, true]);
    assert.ok(calls.slice(0, 3).every(call => call.payload.flags.is_gift === gift));
    assert.equal(calls.at(-1).method, 'GetCart');
    assert.equal(result.privacy, 'unchanged');
    assert.ok(result.entries.every(entry => entry.state === 'confirmed'));
  }
});

test('rejection and timeout stop later writes, retain partial progress and never clear privacy to retry', async () => {
  for (const kind of ['http', 'timeout']) {
    const calls = [];
    const result = await modify({ items, gift: true, account: async (method, payload) => {
      if (method === 'GetCart') return { cart: { line_items: items } };
      calls.push(payload);
      if (calls.length === 2) throw Object.assign(new Error('rejected'), { kind });
      return {};
    } });
    assert.equal(calls.length, 2);
    assert.equal(result.entries[0].state, 'confirmed');
    assert.equal(result.entries[1].state, kind === 'timeout' ? 'unconfirmed' : 'failed');
    assert.equal(result.entries[2].state, 'unsent');
    assert.equal(calls[0].flags.is_private, true);
    assert.ok(result.error);
  }
});

test('privacy feedback reports server changes and failed verification explicitly', async () => {
  const changed = await modify({ items, gift: false, account: async () => ({ cart: { line_items: items.map(item => ({ ...item, flags: {} })) } }) });
  assert.equal(changed.privacy, 'changed');
  const unknown = await modify({ items, gift: true, account: async method => {
    if (method === 'GetCart') throw new Error('offline');
    return {};
  } });
  assert.equal(unknown.privacy, 'unconfirmed');
});
