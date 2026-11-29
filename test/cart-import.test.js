import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const context = vm.createContext({});
vm.runInContext(await readFile(new URL('../src/cart-tools.js', import.meta.url), 'utf8'), context);
const options = Array.from({ length: 121 }, (_, i) => ({ packageid: i + 1 }));
const success = payload => ({ line_item_ids: payload.items.map(item => String(item.packageid)),
  cart: { line_items: payload.items.map(item => ({ ...item, line_item_id: String(item.packageid), is_valid: true })) } });

test('cart imports split into 50-item batches and only confirm matched returned cart lines', async () => {
  const sizes = [], updates = [];
  const result = await context.submitCartOptions(options, async (method, payload) => {
    assert.equal(method, 'AddItemsToCart');
    sizes.push(payload.items.length);
    return success(payload);
  }, entries => updates.push(entries.map(entry => entry.state)));
  assert.deepEqual(sizes, [50, 50, 21]);
  assert.equal(result.entries.filter(entry => entry.state === 'confirmed').length, 121);
  assert.equal(updates[0][0], 'pending');
  assert.equal(updates[1][50], 'unsent');
});

test('failed/timeout batches preserve confirmed, failed or unconfirmed, and unsent ranges without retry', async () => {
  for (const kind of ['http', 'timeout', 'invalid-response']) {
    let calls = 0;
    const result = await context.submitCartOptions(options, async (_, payload) => {
      if (++calls === 2) throw Object.assign(new Error('lost'), { kind, status: 403 });
      return success(payload);
    });
    assert.equal(calls, 2);
    assert.ok(result.entries.slice(0, 50).every(entry => entry.state === 'confirmed'));
    assert.ok(result.entries.slice(50, 100).every(entry => entry.state === (kind === 'http' ? 'failed' : 'unconfirmed')));
    assert.ok(result.entries.slice(100).every(entry => entry.state === 'unsent'));
  }
});

test('a success envelope alone cannot confirm an import and invalid cart rows stop subsequent batches', async () => {
  for (const response of [{}, { line_item_ids: ['1'], cart: { line_items: [{ line_item_id: '2', packageid: 1 }] } }]) {
    const result = await context.submitCartOptions(options, async () => response);
    assert.equal(result.entries[0].state, 'unconfirmed');
    assert.equal(result.entries[50].state, 'unsent');
  }
  const result = await context.submitCartOptions(options, async (_, payload) => {
    const response = success(payload);
    response.cart.line_items[0].is_valid = false;
    return response;
  });
  assert.equal(result.entries[0].state, 'failed');
  assert.equal(result.entries[1].state, 'confirmed');
  assert.equal(result.entries[50].state, 'unsent');
});
