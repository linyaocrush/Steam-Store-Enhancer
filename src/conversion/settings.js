  function createConversionSettings({ Jsons, countyCode2Info }) {
    const log = diagnostics.scope('conversion.settings');
    const STORAGE_KEY_SETTING = 'Storage:Setting';
    class Setting {
      countyCode = 'CN';
      regionalDisplayCurrency = '';
      currencySymbol = '￥';
      currencySymbolBeforeValue = true;
      rateCacheExpired = 3600000;
      useCustomRate = false;
      customRate = 1;
      oldVersion = '0.0.0';
      currVersion = '0.0.0';
      disableOnMarket = false;
    }
    const currencies = new Set([...countyCode2Info.values()].map(info => info.currencyCode));
    const validators = {
      countyCode: value => typeof value === 'string' && countyCode2Info.has(value),
      regionalDisplayCurrency: value => value === '' || (typeof value === 'string' && currencies.has(value)),
      currencySymbol: value => typeof value === 'string' && value.length <= 20 && !/[\x00-\x1f\x7f]/.test(value),
      currencySymbolBeforeValue: value => typeof value === 'boolean',
      rateCacheExpired: value => Number.isSafeInteger(value) && value > 0,
      useCustomRate: value => typeof value === 'boolean',
      customRate: value => typeof value === 'number' && Number.isFinite(value) && value > 0,
      oldVersion: value => typeof value === 'string' && value.length <= 64,
      currVersion: value => typeof value === 'string' && value.length <= 64,
      disableOnMarket: value => typeof value === 'boolean'
    };
    function validateSetting(value) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('设置结构无效');
      const setting = new Setting();
      for (const key of Object.keys(validators)) {
        if (!Object.hasOwn(value, key)) continue;
        if (!validators[key](value[key])) throw new Error(`设置字段无效：${key}`);
        setting[key] = value[key];
      }
      // Only declared fields are copied, including for __proto__/constructor input.
      return setting;
    }
    const storage = {
      getObjValue(cls, key, fallback) {
        const value = GM_getValue(key);
        if (!value) return fallback;
        return Jsons.readJson(typeof value === 'string' ? JSON.parse(value) : value, cls);
      },
      setObjValue(key, value) { GM_setValue(key, Jsons.toString(value)); },
      deleteValue(key) { GM_deleteValue(key); }
    };
    class SettingManager {
      constructor() { this.setting = this.loadSetting(); }
      loadSetting() {
        let setting;
        let needsSave = false;
        try {
          const raw = GM_getValue(STORAGE_KEY_SETTING);
          setting = raw === undefined ? new Setting() : validateSetting(typeof raw === 'string' ? JSON.parse(raw) : raw);
        } catch (_) {
          setting = new Setting();
          needsSave = true;
          this.recoveryMessage = t('价格转换设置读取失败或已损坏，已恢复该模块默认设置。其他功能可继续使用。');
          log.warn('load.recovered', this.recoveryMessage);
          // Quarantine metadata only: never copy arbitrary stored fields into logs/backups.
          try { GM_setValue(STORAGE_KEY_SETTING + ':recovery', { recoveredAt: Date.now() }); } catch (_) {}
        }
        setting.oldVersion = setting.currVersion;
        setting.currVersion = typeof GM_info !== 'undefined' ? String(GM_info.script?.version || '0.0.0') : '0.0.0';
        if (setting.oldVersion === setting.currVersion) {
          log.debug('load', '读取转换设置', setting);
        } else {
          log.debug('version', '更新设置版本', { previous: setting.oldVersion, current: setting.currVersion });
          needsSave = true;
        }
        if (needsSave) {
          try { storage.setObjValue(STORAGE_KEY_SETTING, setting); }
          catch (_) {
            this.recoveryMessage = t('价格转换设置暂时无法保存，当前使用安全设置；请检查脚本管理器的存储权限。');
            log.warn('load.storage-unavailable', this.recoveryMessage);
          }
        }
        return setting;
      }
      saveSetting(setting) {
        const validated = validateSetting(setting);
        storage.setObjValue(STORAGE_KEY_SETTING, validated);
        this.setting = validated;
        this.recoveryMessage = '';
        log.debug('save', '转换设置已保存', validated);
      }
      setCountyCode(code) {
        if (!countyCode2Info.has(code)) throw Error(`国家代码不存在：${code}`);
        this.setting.countyCode = code;
        this.saveSetting(this.setting);
      }
      setCurrencySymbol(value) { this.setting.currencySymbol = value; this.saveSetting(this.setting); }
      setCurrencySymbolBeforeValue(value) { this.setting.currencySymbolBeforeValue = value; this.saveSetting(this.setting); }
      setRateCacheExpired(value) { this.setting.rateCacheExpired = value; this.saveSetting(this.setting); }
      setUseCustomRate(value) { this.setting.useCustomRate = value; this.saveSetting(this.setting); }
      setCustomRate(value) { this.setting.customRate = value; this.saveSetting(this.setting); }
      reset() { this.saveSetting(new Setting()); }
    }
    SettingManager.instance = new SettingManager();
    return { SettingManager, storage };
  }
