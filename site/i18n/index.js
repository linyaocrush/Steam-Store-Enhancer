import { SITE_MESSAGES } from './messages.js';

export const SITE_LANGUAGE_KEY = 'sse_site_language';
export const SITE_LANGUAGES = ['auto', 'zh-CN', 'en', 'ja'];
export const normalizeSiteMessage = message => message.replace(/\s+/g, ' ').trim();

export function resolveSiteLanguage(preference, languages = []) {
  if (SITE_LANGUAGES.includes(preference) && preference !== 'auto') return preference;
  for (const language of languages) {
    if (typeof language !== 'string') continue;
    const primary = language.toLowerCase().replace(/_/g, '-').split('-')[0];
    if (primary === 'zh') return 'zh-CN';
    if (primary === 'en' || primary === 'ja') return primary;
  }
  return 'en';
}

export function createSiteTranslator(language) {
  const column = language === 'zh-CN' ? 0 : language === 'ja' ? 2 : 1;
  const messages = new Map(SITE_MESSAGES.map(row => [normalizeSiteMessage(row[0]), row[column] || row[1] || row[0]]));
  return (message, values = {}) => {
    const translation = messages.get(normalizeSiteMessage(message));
    // Preserve source whitespace and text-node boundaries around inline markup.
    const text = translation && column !== 0
      ? message.match(/^\s*/)[0] + translation + message.match(/\s*$/)[0]
      : message;
    return text.replace(/\{(\w+)\}/g, (placeholder, key) => Object.hasOwn(values, key) ? String(values[key]) : placeholder);
  };
}

let translate = createSiteTranslator('zh-CN');
const textSources = new WeakMap();
const attributeSources = new WeakMap();
const liveText = new Map();
export const siteText = (message, values) => translate(message, values);

export function setSiteText(element, message, values) {
  liveText.set(element, { message, values });
  element.textContent = siteText(message, values);
}

export function restoreSiteContent(element, nodes) {
  liveText.delete(element);
  element.replaceChildren(...nodes);
  translateSiteDocument(element);
}

export function translateSiteDocument(root) {
  const doc = root.ownerDocument || root;
  const walker = doc.createTreeWalker(root, 4);
  let node;
  while ((node = walker.nextNode())) {
    if (liveText.has(node.parentElement) || node.parentElement?.closest('script, style, noscript, [data-i18n-skip]')) continue;
    if (!textSources.has(node)) textSources.set(node, node.nodeValue);
    node.nodeValue = siteText(textSources.get(node));
  }
  const selector = '[aria-label], [title], [alt], meta[name="description"]';
  const elements = [...(root.matches?.(selector) ? [root] : []), ...root.querySelectorAll(selector)];
  for (const element of elements) {
    if (element.closest('[data-i18n-skip]')) continue;
    if (!attributeSources.has(element)) attributeSources.set(element, new Map());
    const sources = attributeSources.get(element);
    for (const name of ['aria-label', 'title', 'alt', ...(element.matches('meta[name="description"]') ? ['content'] : [])]) {
      if (!element.hasAttribute(name)) continue;
      if (!sources.has(name)) sources.set(name, element.getAttribute(name));
      element.setAttribute(name, siteText(sources.get(name)));
    }
  }
  for (const [element, { message, values }] of liveText) {
    if (element.isConnected) element.textContent = siteText(message, values);
  }
}

export function initializeSiteLanguage(doc = document, env = window) {
  let preference = 'auto';
  try {
    const saved = env.localStorage.getItem(SITE_LANGUAGE_KEY);
    if (SITE_LANGUAGES.includes(saved)) preference = saved;
  } catch (_) { /* Browsing remains available when storage is blocked. */ }

  const control = doc.createElement('label');
  control.className = 'site-language';
  const label = doc.createElement('span');
  label.textContent = '语言';
  const select = doc.createElement('select');
  select.id = 'site-language';
  select.setAttribute('aria-label', '网站语言');
  for (const [value, text] of [['auto', '自动（跟随浏览器）'], ['zh-CN', '简体中文'], ['en', 'English'], ['ja', '日本語']]) {
    const option = doc.createElement('option');
    option.value = value;
    option.textContent = text;
    if (value !== 'auto') option.setAttribute('data-i18n-skip', '');
    select.append(option);
  }
  control.append(label, select);
  doc.querySelector('.header-inner')?.append(control);

  function apply() {
    const browser = env.navigator || {};
    const languages = [...(Array.isArray(browser.languages) ? browser.languages : []), browser.language];
    const language = resolveSiteLanguage(preference, languages);
    translate = createSiteTranslator(language);
    doc.documentElement.lang = language;
    select.value = preference;
    translateSiteDocument(doc);
    // Keep external documentation and install links in the selected reading language.
    for (const link of doc.querySelectorAll('a[href]')) {
      const url = new URL(link.href, env.location.href);
      if (url.hostname === 'greasyfork.org' && /\/scripts\/605911-/.test(url.pathname)) {
        url.pathname = url.pathname.replace(/^\/[^/]+\/scripts\//, '/' + language + '/scripts/');
        link.href = url.href;
      }
      if (url.hostname === 'github.com' && url.pathname.startsWith('/linyaocrush/Steam-Store-Enhancer') && url.hash &&
          ['#许可证与致谢', '#license-and-credits', '#ライセンスと謝辞'].includes(decodeURIComponent(url.hash))) {
        url.pathname = '/linyaocrush/Steam-Store-Enhancer' + (language === 'zh-CN' ? '' : `/blob/main/README.${language}.md`);
        url.hash = { 'zh-CN': '许可证与致谢', en: 'license-and-credits', ja: 'ライセンスと謝辞' }[language];
        link.href = url.href;
      }
    }
    return language;
  }

  select.addEventListener('change', () => {
    preference = SITE_LANGUAGES.includes(select.value) ? select.value : 'auto';
    try { env.localStorage.setItem(SITE_LANGUAGE_KEY, preference); } catch (_) {}
    apply();
  });
  env.addEventListener('languagechange', () => { if (preference === 'auto') apply(); });
  env.addEventListener('storage', event => {
    if (event.key !== SITE_LANGUAGE_KEY && event.key !== null) return;
    preference = SITE_LANGUAGES.includes(event.newValue) ? event.newValue : 'auto';
    apply();
  });
  apply();
  return { select, get preference() { return preference; }, apply };
}
