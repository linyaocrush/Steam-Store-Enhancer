import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { harness, settle } from './helpers/runtime.mjs';

function element(tag, document) {
  const listeners = new Map();
  const attributes = new Map();
  return {
    tag, children: [], value: '', disabled: false, scrollTop: 0, scrollLeft: 0,
    get isConnected() { return this === document.documentElement || Boolean(this.parentElement?.isConnected); },
    get tabIndex() {
      const value = this.getAttribute('tabindex');
      return value == null ? (/^(button|input|select|textarea|summary)$/.test(tag) || (tag === 'a' && this.href) ? 0 : -1) : Number(value);
    },
    set tabIndex(value) { this.setAttribute('tabindex', value); },
    get rows() { return this.children; },
    get textContent() { return this.text ?? this.children.map(child => child.textContent).join(''); },
    set textContent(text) { this.text = text; },
    appendChild(child) { this.append(child); },
    append(...children) {
      for (const child of children) {
        if (child.tag === 'fragment') this.append(...child.children);
        else { this.children.push(child); child.parentElement = this; }
      }
    },
    replaceChildren(...children) {
      for (const child of this.children) child.parentElement = null;
      this.children = []; this.append(...children);
    },
    remove() {
      const parent = this.parentElement;
      if (parent) parent.children = parent.children.filter(child => child !== this);
      this.parentElement = null;
    },
    setAttribute(name, value) { attributes.set(name, String(value)); },
    getAttribute(name) {
      return attributes.get(name) ?? (name === 'href' ? this.href ?? null : ['hidden', 'inert'].includes(name) && this[name] ? '' : null);
    },
    removeAttribute(name) { attributes.delete(name); },
    matches(selector) {
      return selector.split(',').some(part => {
        const match = part.trim().match(/^([a-z]+)?(?:\[([\w-]+)(?:="([^"]*)")?\])?$/i);
        return Boolean(match && (!match[1] || tag === match[1]) && (!match[2] ||
          (this.getAttribute(match[2]) != null && (match[3] == null || this.getAttribute(match[2]) === match[3]))));
      });
    },
    querySelectorAll(selector) {
      return this.children.flatMap(child => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]);
    },
    closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) ?? null; },
    contains(node) { return node === this || this.children.some(child => child.contains(node)); },
    getClientRects() { return this.isConnected && !this.closest('[hidden], [inert]') ? [{}] : []; },
    focus() { document.activeElement = this; },
    style: {},
    addEventListener(type, callback) { listeners.set(type, callback); },
    removeEventListener(type, callback) { if (listeners.get(type) === callback) listeners.delete(type); },
    emit(type) { return listeners.get(type)?.(); }
  };
}

function setupDocument(document, window) {
  document.createElement = tag => element(tag, document);
  document.createDocumentFragment = () => element('fragment', document);
  document.documentElement = document.createElement('html');
  document.head = document.createElement('head');
  document.body = document.createElement('body');
  document.documentElement.append(document.head, document.body);
  document.activeElement = document.body;
  window.getComputedStyle = node => ({ visibility: node.style.visibility || 'visible' });
}

function find(root, predicate) {
  if (predicate(root)) return root;
  for (const child of root.children) {
    const match = find(child, predicate);
    if (match) return match;
  }
}

test('family scan updates progress in place and reapplies the current filter to refreshed games', async () => {
  const steamid = '76561198000000000';
  const cache = { steamid, name: 'Family', updated: 1, members: [steamid], apps: { 10: { name: 'Alpha', owners: [steamid] } } };
  const requests = [];
  const { context, document, window } = await harness(['family-library.js'], {
    GM_getValue: (key, fallback) => key === 'sse_family_cache_v1' ? cache : key === 'sse_family_enabled' ? false : fallback,
    GM_deleteValue() {},
    gmGet: () => new Promise((resolve, reject) => requests.push({ resolve: response => resolve(JSON.stringify({ response })), reject }))
  });
  context.session = () => ({ steamid, token: 'test' });
  vm.runInContext('readStoreSession = session', context);
  setupDocument(document, window);
  window.confirm = () => true;

  const feature = context.initializeFamilyLibrary();
  feature.open();
  const panel = find(document.documentElement, node => node.className === 'sse-family-window');
  const search = find(panel, node => node.tag === 'input');
  const scroll = find(panel, node => node.className === 'sse-family-scroll');
  const body = find(panel, node => node.tag === 'tbody');
  const scanButton = find(panel, node => node.textContent === '现在扫描家庭库');
  const clearButton = find(panel, node => node.textContent === '清空缓存');
  const oldRow = body.rows[0];
  search.value = 'alpha';
  search.emit('input');
  panel.scrollTop = 45;
  scroll.scrollTop = 32;

  const scanning = scanButton.emit('click');
  assert.equal(scanButton.disabled, true);
  assert.match(panel.textContent, /正在读取家庭组/);
  assert.equal(body.rows[0], oldRow);
  requests[0].resolve({ family_groupid: '25', family_group: { members: [{ steamid }] } });
  await settle();
  assert.match(panel.textContent, /正在扫描家庭库游戏/);
  clearButton.emit('click');
  assert.match(panel.textContent, /请等待扫描完成/);
  assert.equal(body.rows[0], oldRow);
  assert.equal(scroll.scrollTop, 32);

  requests[1].resolve({ apps: [
    { appid: 10, name: 'Alpha 2', owner_steamids: [steamid] },
    { appid: 11, name: 'Beta', owner_steamids: [steamid] }
  ] });
  await settle();
  requests[2].resolve({ accounts: [] });
  await scanning;
  assert.match(panel.textContent, /扫描完成，已缓存 2 个家庭库游戏/);
  assert.equal(scanButton.disabled, false);
  assert.equal(find(document.documentElement, node => node.tag === 'input'), search);
  assert.equal(search.value, 'alpha');
  assert.equal(panel.scrollTop, 45);
  assert.equal(scroll.scrollTop, 32);
  assert.deepEqual(body.rows.map(row => row.hidden), [false, true]);

  const rows = body.rows;
  const failedScan = scanButton.emit('click');
  requests[3].reject(new Error('offline'));
  await failedScan;
  assert.match(panel.textContent, /offline/);
  assert.equal(body.rows, rows);
  assert.equal(search.value, 'alpha');
  clearButton.emit('click');
  assert.match(panel.textContent, /家庭库缓存已清空/);
  assert.equal(body.rows.length, 0);
  feature.dispose();
  assert.equal(document.activeElement, document.body);
});

test('family scan reads a Web API token from Steam when page config omits it', async () => {
  const steamid = '76561198000000000';
  const requests = [], writes = [];
  const { context, document, window } = await harness(['family-library.js'], {
    GM_getValue: (key, fallback) => key === 'sse_family_auto' ? false : fallback,
    GM_setValue: (key, value) => writes.push({ key, value }),
    gmGet: url => {
      if (new URL(url).pathname === '/pointssummary/ajaxgetasyncconfig') {
        return Promise.resolve(JSON.stringify({ success: 1, data: { webapi_token: 'fallback-token' } }));
      }
      return new Promise(resolve => requests.push({
        path: new URL(url).pathname,
        resolve: response => resolve(JSON.stringify({ response }))
      }));
    }
  });
  context.session = () => ({ steamid });
  vm.runInContext('readStoreSession = session', context);
  setupDocument(document, window);

  const feature = context.initializeFamilyLibrary();
  feature.open();
  const panel = find(document.documentElement, node => node.className === 'sse-family-window');
  const scanButton = find(panel, node => node.textContent === '现在扫描家庭库');
  const scanning = scanButton.emit('click');
  await settle();
  assert.equal(requests[0].path, '/IFamilyGroupsService/GetFamilyGroupForUser/v1/');
  requests[0].resolve({ family_groupid: '25', family_group: { members: [{ steamid }] } });
  await settle();
  requests[1].resolve({ apps: [] });
  await settle();
  requests[2].resolve({ accounts: [] });
  await scanning;

  assert.equal(writes.filter(write => write.key === 'sse_family_cache_v2').length, 1);
  assert.match(panel.textContent, /扫描完成，已缓存 0 个家庭库游戏/);
  feature.dispose();
});

test('family scan uses Steam’s same-origin protobuf API when the page omits a Web API token', async () => {
  const steamid = '76561198000000000';
  const varint = value => {
    const bytes = [];
    let current = BigInt(value);
    while (current > 127n) { bytes.push(Number(current & 127n) | 128); current >>= 7n; }
    bytes.push(Number(current));
    return bytes;
  };
  const fixed64 = value => {
    const bytes = [];
    let current = BigInt(value);
    for (let index = 0; index < 8; index++) { bytes.push(Number(current & 255n)); current >>= 8n; }
    return bytes;
  };
  const bytes = value => [...new TextEncoder().encode(value)];
  const message = (field, wire, value) => [field * 8 + wire, ...(wire === 0 ? varint(value) : wire === 1 ? fixed64(value) : [...varint(value.length), ...value])];
  const member = message(1, 1, steamid);
  const group = [...message(1, 2, bytes('Family')), ...message(2, 2, member)];
  const family = [...message(1, 0, 25), ...message(8, 2, group)];
  const app = [...message(1, 0, 10), ...message(2, 1, steamid), ...message(6, 2, bytes('Alpha')), ...message(11, 0, 123)];
  const library = message(1, 2, app);
  const requests = [];
  const writes = [];
  const response = data => ({ data: Uint8Array.from(data).buffer, headers: { get: name => name === 'x-eresult' ? '1' : null } });
  const { context, document, window } = await harness(['family-library.js'], {
    TextDecoder,
    GM_getValue: (key, fallback) => key === 'sse_family_auto' ? false : fallback,
    GM_setValue: (key, value) => writes.push({ key, value }),
    fetchBinary: async url => {
      const path = new URL(url).pathname;
      requests.push(path);
      if (path.endsWith('/GetFamilyGroupForUser/')) return response(family);
      if (path.endsWith('/GetSharedLibraryApps/')) return response(library);
      throw new Error('unexpected browser API request');
    }
  });
  context.session = () => ({ steamid });
  vm.runInContext('readStoreSession = session', context);
  setupDocument(document, window);

  const feature = context.initializeFamilyLibrary();
  feature.open();
  const panel = find(document.documentElement, node => node.className === 'sse-family-window');
  const scanButton = find(panel, node => node.textContent === '现在扫描家庭库');
  await scanButton.emit('click');

  assert.deepEqual(requests, ['/um/FamilyGroups/GetFamilyGroupForUser/', '/um/FamilyGroups/GetSharedLibraryApps/']);
  assert.equal(writes.filter(write => write.key === 'sse_family_cache_v2').length, 1);
  assert.match(panel.textContent, /扫描完成，已缓存 1 个家庭库游戏/);
  feature.dispose();
});

test('family dialog traps keyboard focus, restores the opener and cleans up on close', async () => {
  const { context, document, window } = await harness(['family-library.js'], {
    GM_getValue: (key, fallback) => key === 'sse_family_auto' ? false : fallback
  });
  context.session = () => ({ steamid: '76561198000000000', token: 'test' });
  vm.runInContext('readStoreSession = session', context);
  setupDocument(document, window);
  const opener = document.createElement('button');
  document.body.appendChild(opener);
  opener.focus();
  const feature = context.initializeFamilyLibrary();
  feature.open();
  const panel = find(document.documentElement, node => node.className === 'sse-family-window');
  const first = find(panel, node => node.textContent === '现在扫描家庭库');
  const last = find(panel, node => node.textContent === '关闭');
  assert.equal(document.activeElement, first);
  assert.equal(panel.getAttribute('tabindex'), '-1');
  let prevented = 0;
  const keydown = (key, shiftKey = false) => document.emit('keydown', {
    key, shiftKey, preventDefault() { prevented++; }, stopImmediatePropagation() {}
  });
  last.focus();
  keydown('Tab');
  assert.equal(document.activeElement, first);
  keydown('Tab', true);
  assert.equal(document.activeElement, last);
  keydown('Escape');
  assert.equal(prevented, 3);
  assert.equal(panel.isConnected, false);
  assert.equal(panel.getAttribute('tabindex'), null);
  assert.equal(document.activeElement, opener);
  assert.equal(document.events.get('keydown').size, 0);
  assert.equal(document.events.get('focusin').size, 0);

  feature.open();
  opener.remove();
  keydown('Escape');
  assert.equal(document.activeElement, document.body);
  assert.equal(document.body.getAttribute('tabindex'), null);
  feature.dispose();
});

test('family cache migration is account-gated and independent accounts can be cleared separately', async () => {
  const a = '76561198000000000', b = '76561198000000001';
  const cache = id => ({ steamid: id, updated: 1000000, members: [id], apps: { 10: { name: id, owners: [id] } } });
  const values = new Map([['sse_family_cache_v1', cache(a)]]);
  const { context } = await harness(['family-library.js'], {
    GM_getValue: (key, fallback) => values.get(key) ?? fallback,
    GM_setValue: (key, value) => values.set(key, value), GM_deleteValue: key => values.delete(key)
  });
  const store = context.createFamilyCacheStore();
  assert.equal(store.load(''), null);
  assert.equal(store.load(b), null);
  assert.equal(values.has('sse_family_cache_v2'), false);
  assert.equal(store.load(a).steamid, a);
  assert.equal(values.has('sse_family_cache_v1'), false);
  store.save(b, cache(b));
  assert.equal(store.load(a).steamid, a);
  assert.equal(store.load(b).steamid, b);
  store.clear(a);
  assert.equal(store.load(a), null);
  assert.equal(store.load(b).steamid, b);
  assert.throws(() => store.save(a, cache(b)), /账号/);
});

test('community manager hides a different account and an unverified identity', async () => {
  const a = '76561198000000000', b = '76561198000000001';
  const cache = { steamid: a, name: 'Private A', updated: 1, members: [a], apps: {} };
  let current = b;
  const { context, document, window } = await harness(['family-library.js'], {
    location: { hostname: 'steamcommunity.com', pathname: '/my/' },
    GM_getValue: (key, fallback) => key === 'sse_family_cache_v1' ? cache : key === 'sse_family_enabled' ? false : fallback
  });
  context.session = () => ({ steamid: current });
  vm.runInContext('readStoreSession = session', context);
  setupDocument(document, window);
  const feature = context.initializeFamilyLibrary();
  feature.open();
  assert.doesNotMatch(document.documentElement.textContent, /Private A/);
  current = a; window.emit('focus');
  assert.match(document.documentElement.textContent, /Private A/);
  current = ''; window.emit('focus');
  assert.doesNotMatch(document.documentElement.textContent, /Private A/);
  assert.match(document.documentElement.textContent, /无法确认当前登录账号/);
  feature.dispose();
});

test('family refresh runs at expiry, merges visibility events, backs off failure and cancels on dispose', async () => {
  const id = '76561198000000000';
  const values = new Map([['sse_family_cache_v2', { version: 2, accounts: {
    [id]: { steamid: id, updated: 1000000, name: 'Family', members: [id], apps: {} }
  } }]]);
  let calls = 0, reject;
  const { context, document, window, time } = await harness(['family-library.js'], {
    GM_getValue: (key, fallback) => values.get(key) ?? fallback,
    gmGet: () => { calls++; return new Promise((_, fail) => { reject = fail; }); }
  });
  context.session = () => ({ steamid: id, token: 'token' });
  vm.runInContext('readStoreSession = session', context);
  setupDocument(document, window);
  const feature = context.initializeFamilyLibrary();
  await time.advance(86400000 - 1);
  assert.equal(calls, 0);
  await time.advance(1);
  assert.equal(calls, 1);
  document.emit('visibilitychange'); window.emit('focus');
  assert.equal(calls, 1);
  reject(new Error('offline')); await settle();
  await time.advance(3599999);
  assert.equal(calls, 1);
  document.hidden = true;
  await time.advance(1);
  assert.equal(calls, 1);
  document.hidden = false; document.emit('visibilitychange');
  assert.equal(calls, 2);
  feature.dispose(); reject(new Error('disposed')); await settle();
  await time.advance(2 * 86400000);
  assert.equal(calls, 2);
});

test('disabled automatic scanning stays idle and an account change discards an in-flight manual result', async () => {
  const a = '76561198000000000', b = '76561198000000001';
  let id = a;
  const requests = [], writes = [];
  const { context, document, window, time } = await harness(['family-library.js'], {
    GM_getValue: (key, fallback) => key === 'sse_family_auto' ? false : fallback,
    GM_setValue: (key, value) => writes.push({ key, value }),
    gmGet: () => new Promise(resolve => requests.push(value => resolve(JSON.stringify({ response: value }))))
  });
  context.session = () => ({ steamid: id, token: id });
  vm.runInContext('readStoreSession = session', context);
  setupDocument(document, window);
  const feature = context.initializeFamilyLibrary();
  await time.advance(2 * 86400000);
  assert.equal(requests.length, 0);
  feature.open();
  const scanning = find(document.documentElement, node => node.textContent === '现在扫描家庭库').emit('click');
  requests[0]({ family_groupid: '1', family_group: { members: [{ steamid: a }] } }); await settle();
  id = b;
  requests[1]({ apps: [] }); await settle();
  requests[2]({ accounts: [] }); await scanning;
  assert.equal(writes.filter(write => write.key === 'sse_family_cache_v2').length, 0);
  feature.dispose();
});
