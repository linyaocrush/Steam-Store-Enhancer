import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

test('README local links resolve to real files or directories', async () => {
  const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  for (const file of ['README.md', 'README.en.md', 'README.ja.md']) {
    const source = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    assert.ok(source.includes(`version-${version}-`), `${file} version badge`);
    for (const [, href] of source.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(?:https?:|#)/.test(href)) continue;
      await access(new URL(decodeURIComponent(href.split('#')[0]), new URL('../', import.meta.url)));
    }
  }
});

test('retired extractor refuses to overwrite source files even when a userscript exists', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'sse-extract-test-'));
  try {
    await mkdir(path.join(directory, 'src'));
    await writeFile(path.join(directory, 'src', 'settings.js'), 'keep this source');
    await writeFile(path.join(directory, 'Steam Store Enhancer.user.js'), 'unrelated\n'.repeat(3000));
    const result = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/extract.mjs', import.meta.url))], { cwd: directory, encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /npm run build/);
    assert.equal(await readFile(path.join(directory, 'src', 'settings.js'), 'utf8'), 'keep this source');
  } finally { await rm(directory, { recursive: true, force: true }); }
});
