import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { SITE_MESSAGES } from '../site/i18n/messages.js';
import { createSiteTranslator, normalizeSiteMessage, resolveSiteLanguage } from '../site/i18n/index.js';

test('site language detection follows browser order, accepts regional variants and falls back to English', () => {
  for (const [languages, expected] of [
    [['ja-JP', 'en-US'], 'ja'], [['en-GB', 'ja'], 'en'], [['zh-TW', 'ja'], 'zh-CN'],
    [['ZH_hk'], 'zh-CN'], [['fr', 'ja'], 'ja'], [['de'], 'en'], [[], 'en'],
    [[null, {}, 1, 'constructor'], 'en']
  ]) assert.equal(resolveSiteLanguage('auto', languages), expected, JSON.stringify(languages));
});

test('manual website preferences override detection; invalid preferences use automatic mode', () => {
  for (const preference of ['zh-CN', 'en', 'ja']) {
    assert.equal(resolveSiteLanguage(preference, ['ja-JP']), preference);
  }
  for (const preference of [null, {}, true, 'EN', 'fr', '__proto__']) {
    assert.equal(resolveSiteLanguage(preference, ['ja-JP']), 'ja');
  }
});

test('site translations preserve inline spacing, source formatting and literal interpolation values', () => {
  const en = createSiteTranslator('en');
  const ja = createSiteTranslator('ja');
  const zh = createSiteTranslator('zh-CN');
  assert.equal(en('  安装指南 \n'), '  Installation guide \n');
  assert.equal(ja('设置'), '設定');
  assert.equal(zh('界面　完整音频　字幕'), '界面　完整音频　字幕');
  const sample = '570\napp/730\nsub/123    # 季票\nbundle/456 # 捆绑包';
  assert.equal(zh(sample), sample);
  assert.equal(en(sample), '570\napp/730\nsub/123    # Season pass\nbundle/456 # Bundle');
  assert.equal(ja(sample).split('\n').length, 4);
  assert.equal(en('{name}: {count}', { name: '$& <b>{count}</b>', count: 0 }), '$& <b>{count}</b>: 0');
  assert.equal(en('Unknown {name}'), 'Unknown {name}');
  assert.equal(createSiteTranslator('unsupported')('设置'), 'Settings');
});

test('site catalog has unique sources, complete translations and matching placeholders', () => {
  const seen = new Set();
  const placeholders = value => [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
  for (const [zh, en, ja] of SITE_MESSAGES) {
    const key = normalizeSiteMessage(zh);
    assert.equal(seen.has(key), false, `Duplicate website message: ${key}`);
    seen.add(key);
    assert.ok(en?.trim(), `Missing English: ${key}`);
    assert.ok(ja?.trim(), `Missing Japanese: ${key}`);
    assert.doesNotMatch(en, /\p{Script=Han}/u, `Chinese leaked into English: ${key}`);
    assert.deepEqual(placeholders(en), placeholders(zh), `English placeholders: ${key}`);
    assert.deepEqual(placeholders(ja), placeholders(zh), `Japanese placeholders: ${key}`);
  }
});

test('all six website pages have catalog coverage for visible text, metadata and accessibility labels', async () => {
  const keys = new Set(SITE_MESSAGES.map(row => normalizeSiteMessage(row[0])));
  for (const file of ['index', 'prices', 'cart', 'social', 'family', 'install']) {
    const html = await readFile(new URL(`../site/${file}.html`, import.meta.url), 'utf8');
    for (const part of html.split(/(<[^>]+>)/g)) {
      const values = part.startsWith('<')
        ? [...part.matchAll(/(?:aria-label|title|alt|content)="([^"]*)"/g)].map(match => match[1])
        : [part];
      for (const value of values) {
        const key = normalizeSiteMessage(value);
        if (/\p{Script=Han}/u.test(key)) assert.ok(keys.has(key), `${file}.html: ${key}`);
      }
    }
  }
});
