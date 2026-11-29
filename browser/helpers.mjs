import { readFile } from 'node:fs/promises';

export const script = await readFile(new URL('../Steam Store Enhancer.user.js', import.meta.url), 'utf8');

export async function boot(page, { fixture = 'search', settings = {}, hydrated = true, handle } = {}) {
  const html = await readFile(new URL(`./fixtures/${fixture}.html`, import.meta.url), 'utf8');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // Every request is intercepted. These tests never access a live Steam account.
  await page.route('**/*', async route => {
    if (route.request().isNavigationRequest()) return route.fulfill({ contentType: 'text/html', body: html });
    if (handle && await handle(route)) return;
    return route.fulfill({ status: 503, body: 'Unconfigured fixture request' });
  });
  await page.goto(`https://store.steampowered.com/${fixture === 'cart' ? 'cart/' : 'search/'}`);
  await page.evaluate(({ settings, hydrated }) => {
    const values = new Map(Object.entries({ sse_extra_enabled: false, sse_convert_enabled: false,
      sse_cart_enabled: false, sse_family_enabled: false, sse_family_auto: false,
      sse_restrictions_enabled: false, sse_wishlist_sale_enabled: false, sse_game_hover_enabled: false,
      ...settings }));
    window.__values = values;
    window.__menus = {};
    window.SSR = { hydrated, loaderData: [] };
    window.unsafeWindow = window;
    window.GM_getValue = (key, fallback) => values.has(key) ? values.get(key) : fallback;
    window.GM_setValue = (key, value) => values.set(key, value);
    window.GM_deleteValue = key => values.delete(key);
    window.GM_info = { script: { version: '1.15.4' } };
    window.GM_registerMenuCommand = (label, callback) => { window.__menus[label] = callback; };
    window.GM_setClipboard = () => {};
    window.GM_xmlhttpRequest = options => {
      const controller = new AbortController();
      fetch(options.url, { signal: controller.signal }).then(async response => options.onload?.({ status: response.status,
        responseText: await response.text() }), () => options.onerror?.());
      return { abort: () => controller.abort() };
    };
  }, { settings, hydrated });
  await page.addScriptTag({ content: script });
  return errors;
}
