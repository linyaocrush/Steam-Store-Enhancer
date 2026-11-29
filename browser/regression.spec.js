import { test, expect } from '@playwright/test';
import { boot } from './helpers.mjs';

test('hydration, recycled price nodes, SPA navigation and quote layout', async ({ page }) => {
  const errors = await boot(page, { hydrated: false, settings: { sse_extra_enabled: true }, handle: async route => {
    const url = new URL(route.request().url());
    if (!url.pathname.endsWith('/appdetails')) return false;
    const id = url.searchParams.get('appids');
    await route.fulfill({ json: { [id]: { success: true, data: { price_overview: { currency: 'CNY', initial: 2000, final: Number(id) * 100, initial_formatted: '¥20.00', final_formatted: `¥${id}.00` } } } } });
    return true;
  } });
  await expect(page.locator('.sapx-extra-price')).toHaveCount(0);
  await page.evaluate(() => { window.SSR.hydrated = true; window.dispatchEvent(new Event('pageshow')); });
  const final = page.locator('.discount_final_price .sapx-extra-price');
  await expect(final).toContainText('¥10.00');
  await page.evaluate(() => { const row = document.querySelector('.search_result_row'); row.dataset.dsAppid = '20'; row.href = '/app/20/'; });
  await expect(final).toContainText('¥20.00');
  await page.evaluate(() => history.pushState({}, '', '/search/?page=2'));
  await expect(final).toContainText('¥20.00');
  await expect(page.locator('.sapx-extra-price')).toHaveCount(2);
  const fits = await page.locator('.search_result_row').evaluate(row => [...row.querySelectorAll('.sapx-extra-price')].every(label => {
    const a = row.getBoundingClientRect(), b = label.getBoundingClientRect();
    return b.left >= a.left && b.right <= a.right && b.bottom <= a.bottom;
  }));
  expect(fits).toBe(true);
  expect(errors).toEqual([]);
});

test('settings keyboard entry and Escape close work in a real browser', async ({ page }) => {
  const errors = await boot(page);
  await page.locator('#opener').focus();
  await page.evaluate(() => window.__menus['设置']());
  await expect(page.locator('#sapx-region-select')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#sapx-ui-root')).not.toHaveClass(/sapx-open/);
  expect(errors).toEqual([]);
});

test('multi-edition import retains 50 confirmed items and an uncertain second batch', async ({ page }) => {
  let batches = 0;
  const purchased = [];
  const errors = await boot(page, { fixture: 'cart', settings: { sse_cart_enabled: true }, handle: async route => {
    const url = new URL(route.request().url());
    if (url.pathname.includes('/IStoreBrowseService/GetItems/')) {
      const id = JSON.parse(url.searchParams.get('input_json')).ids[0].appid;
      await route.fulfill({ json: { response: { store_items: [{ appid: id, name: `App ${id}`, purchase_options: [
        { packageid: id + 1000, purchase_option_name: `Standard ${id}`, formatted_final_price: '$10' },
        { packageid: id + 2000, purchase_option_name: `Deluxe ${id}`, formatted_final_price: '$20' }
      ] }] } } });
      return true;
    }
    if (url.pathname.includes('/IAccountCartService/AddItemsToCart/')) {
      const payload = JSON.parse(new URLSearchParams(route.request().postData()).get('input_json'));
      purchased.push(...payload.items);
      if (++batches === 2) await route.abort('failed');
      else await route.fulfill({ headers: { 'x-eresult': '1', 'access-control-expose-headers': 'x-eresult' }, json: { response: {
        line_item_ids: payload.items.map(item => String(item.packageid)),
        cart: { line_items: payload.items.map(item => ({ ...item, line_item_id: String(item.packageid), is_valid: true })) }
      } } });
      return true;
    }
    return false;
  } });
  page.on('dialog', dialog => dialog.accept());
  await page.locator('.sse-cart-input').fill(Array.from({ length: 51 }, (_, i) => String(i + 1)).join('\n'));
  await page.getByRole('button', { name: '导入', exact: true }).click();
  await expect(page.locator('.sse-cart-status')).toContainText('服务端已确认加入: 50');
  await expect(page.locator('.sse-cart-status')).toContainText('待确认');
  const saved = await page.locator('.sse-cart-input').inputValue();
  expect(saved).toContain('默认采用接口第一个可购买版本 (1/2)');
  expect(saved).toContain('sub/1051');
  expect(saved.match(/服务端已确认加入/g)).toHaveLength(50);
  expect(purchased.map(item => item.packageid)).toEqual(Array.from({ length: 51 }, (_, i) => i + 1001));
  expect(batches).toBe(2);
  expect(errors).toEqual([]);
});
