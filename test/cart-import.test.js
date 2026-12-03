import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { harness } from './helpers/runtime.mjs';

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

test('tokenless quick add uses the cart SSR region and confirms the returned line without resending', async () => {
  const calls = [];
  const lineId = '9007199254740993';
  const response = Uint8Array.from([
    0x0a, 8, 0x81, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x10,
    0x12, 17, 0x0a, 15, 0x08, 0x81, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x10,
    0x18, 42, 0x40, 1, 0x6a, 0
  ]);
  let code = '1', scan, control;
  const alerts = [];
  const { context: runtime, document, window } = await harness(['network.js', 'cart-tools.js'], {
    DOMParser: class {
      parseFromString() {
        return { querySelector: selector => selector === '#valve-ssr-data' ? { textContent: '{"UserConfig":{"country_code":"jp"}}' } : null };
      }
    },
    fetch: async (url, options) => {
      calls.push(new URL(url).pathname);
      assert.equal(new URL(url).origin, 'https://store.steampowered.com');
      assert.equal(options.credentials, 'same-origin');
      assert.equal(options.method, 'POST');
      assert.equal(options.headers['Content-Type'], 'application/octet-stream');
      assert.deepEqual(Array.from(options.body), [10, 2, 74, 80, 18, 8, 8, 42, 90, 4, 8, 0, 16, 0]);
      return { ok: true, headers: new Headers(code ? { 'x-eresult': code } : {}), arrayBuffer: async () => response.buffer };
    }
  });
  document.head = { appendChild() {} };
  document.getElementById = () => null;
  document.createElement = () => ({ classList: { add() {} }, querySelector: () => null,
    addEventListener(type, listener) { this[type] = listener; } });
  window.alert = message => alerts.push(message);
  runtime.captureScan = process => { scan = process; };
  runtime.mockItem = async value => {
    const url = new URL(value);
    calls.push(url.pathname);
    assert.equal(JSON.parse(url.searchParams.get('input_json')).context.country_code, 'JP');
    return JSON.stringify({ response: { store_items: [{ appid: 1, purchase_options: [{ packageid: 42 }] }] } });
  };
  vm.runInContext(`
    createDomScanner = ({ process }) => captureScan(process);
    inferItemFromScope = () => ({ type: 'app', id: 1 });
    gmGet = async url => url.endsWith('/cart/') ? '<html></html>' : mockItem(url);
    initializeCartTools();
  `, runtime);
  const quickRows = vm.runInContext('PAGE_ADAPTERS.quick.rows', runtime);
  scan([{ matches: selector => selector === quickRows,
    querySelector: () => null, appendChild: node => { control = node; } }]);
  const event = { preventDefault() {}, stopPropagation() {} };
  await control.click(event);
  assert.deepEqual(alerts, []);
  assert.equal(control.textContent, '✓ 已提交加购');
  assert.equal(runtime.decodeCartResponse('AddItemsToCart', response.buffer).line_item_ids[0], lineId);

  code = null;
  await control.click(event);
  assert.match(alerts[0], /Steam 未确认/);
  assert.deepEqual(calls, ['/IStoreBrowseService/GetItems/v1/', '/um/AccountCart/AddItemsToCart/', '/um/AccountCart/AddItemsToCart/']);
});

test('same-origin cart reads and edits preserve 64-bit line IDs and explicit privacy flags', async () => {
  const { context: runtime } = await harness(['cart-tools.js'], { TextDecoder });
  const line = '9007199254740993';
  const idBytes = [0x81, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x10];
  const calls = [];
  runtime.fetchBinary = async (address, options) => {
    const url = new URL(address);
    calls.push(url.pathname);
    if (url.pathname.endsWith('/GetCart/')) {
      assert.deepEqual([...Buffer.from(url.searchParams.get('input_protobuf_encoded'), 'base64')], [10, 2, 74, 80]);
      const data = Uint8Array.from([10, 17, 10, 15, 8, ...idBytes, 32, 42, 106, 2, 16, 1]);
      return { data, headers: new Headers({ 'x-eresult': '1' }) };
    }
    assert.deepEqual([...options.body], [8, ...idBytes, 18, 2, 74, 80, 90, 4, 8, 0, 16, 1]);
    return { data: new Uint8Array(), headers: new Headers({ 'x-eresult': '1' }) };
  };
  const account = (method, payload) => runtime.requestBrowserCart(method, 'JP', payload);
  const { cart } = await account('GetCart');
  assert.equal(cart.line_items[0].line_item_id, line);
  assert.equal(cart.line_items[0].bundleid, 42);
  const result = await runtime.modifyCartUsage({ items: cart.line_items, gift: false, giftInfo: null, account });
  assert.equal(result.entries[0].state, 'confirmed');
  assert.equal(result.privacy, 'unchanged');
  assert.deepEqual(calls, ['/um/AccountCart/GetCart/', '/um/AccountCart/ModifyLineItem/', '/um/AccountCart/GetCart/']);
});
