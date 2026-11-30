  const LANGUAGE_STORAGE_KEY = 'sse_language';
  const SUPPORTED_LANGUAGES = ['auto', 'zh-CN', 'en', 'ja'];

  function createI18n({ read = (key, fallback) => GM_getValue(key, fallback), browser = typeof navigator === 'undefined' ? {} : navigator } = {}) {
    let preference = 'auto';
    try {
      const saved = read(LANGUAGE_STORAGE_KEY, 'auto');
      if (SUPPORTED_LANGUAGES.includes(saved)) preference = saved;
    } catch (_) { /* A storage failure must not prevent the UI from starting. */ }
    const normalize = value => {
      if (typeof value !== 'string') return null;
      const primary = value.toLowerCase().replace(/_/g, '-').split('-')[0];
      return primary === 'zh' ? 'zh-CN' : primary === 'en' ? 'en' : primary === 'ja' ? 'ja' : null;
    };
    const languages = [...(Array.isArray(browser.languages) ? browser.languages : []), browser.language];
    const language = preference === 'auto' ? languages.map(normalize).find(Boolean) || 'en' : preference;
    const locale = { 'zh-CN': 'zh-CN', en: 'en-US', ja: 'ja-JP' }[language];
    const column = { 'zh-CN': 0, en: 1, ja: 2 }[language];
    const messages = new Map(I18N_MESSAGES.map(row => [row[0], row[column] || row[1] || row[0]]));
    const names = new Map();
    function displayName(type, code, fallback) {
      try {
        if (!names.has(type)) names.set(type, new Intl.DisplayNames([locale], { type }));
        return names.get(type).of(code) || fallback;
      } catch (_) { return fallback || code; }
    }
    return {
      preference, language, locale,
      listSeparator: language === 'en' ? ', ' : '、',
      t(message, values = {}) {
        return (messages.get(message) || message).replace(/\{(\w+)\}/g, (placeholder, key) =>
          Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : placeholder);
      },
      countryName(country) { return displayName('region', country.code, language === 'zh-CN' ? country.name : country.nameEn); },
      currencyName(region) {
        const special = { SASIA_USD: '南亚 - 美元', CIS_USD: '独联体 - 美元', LATAM_USD: '拉丁美洲 - 美元', MENA_USD: '中东及北非 - 美元' };
        return special[region.id] ? this.t(special[region.id]) : displayName('currency', region.currency, region.label);
      }
    };
  }

  // Settings are applied together on reload, matching the existing settings workflow.
  const i18n = createI18n();
  const t = (message, values) => i18n.t(message, values);
