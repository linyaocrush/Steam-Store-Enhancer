import { readFile } from 'node:fs/promises';

export async function i18nSource() {
  const sources = await Promise.all(['messages', 'index'].map(name =>
    readFile(new URL(`../../src/i18n/${name}.js`, import.meta.url), 'utf8')));
  // Existing Chinese UI assertions use an explicit browser locale, independent of the test machine.
  return "globalThis.navigator ??= { language: 'zh-CN', languages: ['zh-CN'] };\n" + sources.join('\n');
}
