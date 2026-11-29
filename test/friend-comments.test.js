import assert from 'node:assert/strict';
import test from 'node:test';
import { harness, settle } from './helpers/runtime.mjs';

const recipients = [1, 2, 3].map(id => ({ steamId: String(id), name: 'Friend ' + id }));

test('stopping during the interval retains sent and unsent recipients and cancels the task wait', async () => {
  const { context, time } = await harness(['friend-tools.js']);
  const scope = context.createFeatureScope('test'), controller = new AbortController();
  let calls = 0;
  const job = context.runFriendComments({ recipients, signal: controller.signal, send: async () => { calls++; },
    wait: (delay, signal) => scope.wait(delay, signal) });
  await settle();
  controller.abort();
  const result = await job;
  assert.equal(calls, 1);
  assert.deepEqual(Array.from(result.entries, entry => entry.state), ['sent', 'unsent', 'unsent']);
  await time.advance(4000);
  assert.equal(calls, 1);
  assert.equal(time.size, 0);
});

test('stopping an in-flight request or disposing the page leaves it unconfirmed without resending', async () => {
  for (const dispose of [false, true]) {
    const { context } = await harness(['friend-tools.js']);
    const scope = context.createFeatureScope('test'), controller = new AbortController();
    scope.own(() => controller.abort());
    let calls = 0;
    const job = context.runFriendComments({ recipients, signal: controller.signal, wait: async () => true,
      send: (_, signal) => { calls++; return new Promise((_, reject) => signal.addEventListener('abort', () => reject(Object.assign(Error('aborted'), { kind: 'aborted' })))); } });
    if (dispose) scope.dispose(); else controller.abort();
    const result = await job;
    assert.equal(calls, 1);
    assert.deepEqual(Array.from(result.entries, entry => entry.state), ['unconfirmed', 'unsent', 'unsent']);
  }
});

test('403/429 stop the queue and timeouts are unconfirmed, while explicit business rejection is failed', async () => {
  const { context } = await harness(['friend-tools.js']);
  for (const failure of [{ kind: 'http', status: 403 }, { kind: 'http', status: 429 }, { kind: 'timeout' }]) {
    let calls = 0;
    const result = await context.runFriendComments({ recipients, signal: new AbortController().signal,
      wait: async () => true, send: async () => { calls++; throw Object.assign(Error('failed'), failure); } });
    assert.equal(calls, 1);
    assert.equal(result.entries[0].state, failure.kind === 'timeout' ? 'unconfirmed' : 'failed');
    assert.equal(result.entries[1].state, 'unsent');
    assert.match(result.reason, /停止/);
  }
  const intervals = [];
  const result = await context.runFriendComments({ recipients, signal: new AbortController().signal,
    wait: async delay => { intervals.push(delay); return true; }, send: async () => { throw Error('closed profile'); } });
  assert.ok(result.entries.every(entry => entry.state === 'failed'));
  assert.deepEqual(intervals, [4000, 4000]);
});
