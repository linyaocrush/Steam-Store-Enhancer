  function createElement(tag, content, className) {
    const element = document.createElement(tag);
    if (content !== undefined) element.textContent = content;
    if (className) element.className = className;
    return element;
  }

  async function forEachConcurrent(items, concurrency, callback) {
    const iterator = items?.[Symbol.iterator]?.() || Array.from(items || []).values();
    const workerCount = Math.max(1, Math.floor(concurrency) || 1);
    let nextIndex = 0;
    await Promise.all(Array.from({ length: workerCount }, async () => {
      for (;;) {
        const entry = iterator.next();
        if (entry.done) return;
        await callback(entry.value, nextIndex++);
      }
    }));
  }

  function readStoreSession(doc, globals = {}) {
    const config = doc.querySelector('#application_config');
    const parse = (raw, name) => {
      try {
        const value = JSON.parse(raw || '{}');
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
      } catch (_) {
        diagnostics.scope('session').debug('config.invalid', '页面配置不可解析，尝试其他来源', { attribute: name });
        return {};
      }
    };
    const read = name => parse(config?.getAttribute(name), name);
    const ssr = parse(doc.querySelector('#valve-ssr-data')?.textContent, 'valve-ssr-data');
    const settings = { ...ssr.Config, ...globals.Config, ...read('data-config') };
    const userConfig = { ...ssr.UserConfig, ...globals.UserConfig };
    const user = read('data-store_user_config');
    const info = read('data-userinfo');
    let steamid = String(info.steamid || userConfig.steamid || globals.g_steamID || '');
    let token = user.webapi_token;
    const loaderData = globals.SSR?.loaderData ?? ssr.loaderData;
    for (const entry of Array.isArray(loaderData) ? loaderData : []) {
      try {
        const data = typeof entry === 'string' ? JSON.parse(entry) : entry;
        token ||= data?.strWebAPIToken;
        steamid ||= String(data?.steamid || '');
      } catch (_) {}
    }
    const account = globals.g_AccountID || userConfig.accountid;
    if (!steamid && account) {
      const accountId = Number(account);
      if (Number.isInteger(accountId) && accountId > 0 && accountId <= 4294967295) steamid = String(76561197960265728n + BigInt(accountId));
    }
    const country = settings.COUNTRY || settings.COUNTRY_CODE || settings.country_code || userConfig.country_code || userConfig.country || globals.g_strCountryCode || '';
    return { steamid, token, country: String(country).toUpperCase(), language: settings.LANGUAGE || globals.g_strLanguage || 'schinese' };
  }

  function encodeBase64(bytes) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';
    for (let index = 0; index < bytes.length; index += 3) {
      const first = bytes[index], second = bytes[index + 1] || 0, third = bytes[index + 2] || 0;
      result += chars[first >> 2] + chars[((first & 3) << 4) | (second >> 4)] +
        (index + 1 < bytes.length ? chars[((second & 15) << 2) | (third >> 6)] : '=') +
        (index + 2 < bytes.length ? chars[third & 63] : '=');
    }
    return result;
  }

  function appendRawVarint(target, value) {
    let current = BigInt.asUintN(64, BigInt(value));
    while (current > 127n) { target.push(Number(current & 127n) | 128); current >>= 7n; }
    target.push(Number(current));
  }
  function appendVarint(target, field, value) { target.push(field * 8); appendRawVarint(target, value); }
  function appendBool(target, field, value) { if (value) appendVarint(target, field, 1); }
  function appendFixed64(target, field, value) {
    target.push(field * 8 + 1);
    let current = BigInt(value);
    for (let index = 0; index < 8; index++) { target.push(Number(current & 255n)); current >>= 8n; }
  }
  function appendProtoBytes(target, field, bytes) {
    target.push(field * 8 + 2);
    appendRawVarint(target, bytes.length);
    for (const byte of bytes) target.push(byte);
  }
  function appendString(target, field, value) { appendProtoBytes(target, field, new TextEncoder().encode(String(value))); }
  function protoString(value) { return new TextDecoder().decode(value); }

  function protoReader(data, message) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    let offset = 0;
    const invalid = () => invalidResponse(message);
    return {
      get done() { return offset === bytes.length; },
      varint() {
        let value = 0n;
        for (let shift = 0n; shift <= 63n && offset < bytes.length; shift += 7n) {
          const byte = bytes[offset++];
          if (shift === 63n && byte > 1) break;
          value |= BigInt(byte & 127) << shift;
          if (!(byte & 128)) return value;
        }
        throw invalid();
      },
      bytes(length) {
        if (!Number.isSafeInteger(length) || length < 0 || length > bytes.length - offset) throw invalid();
        const value = bytes.subarray(offset, offset + length);
        offset += length;
        return value;
      }
    };
  }

  function decodeProtobuf(data, message) {
    const reader = protoReader(data, message);
    const fields = [];
    while (!reader.done) {
      const tag = reader.varint();
      const field = Number(tag >> 3n), wire = Number(tag & 7n);
      if (!field || field > 0x1fffffff) throw invalidResponse(message);
      let value;
      if (wire === 0) value = reader.varint();
      else if (wire === 1) {
        value = 0n;
        for (const [index, byte] of reader.bytes(8).entries()) value |= BigInt(byte) << BigInt(index * 8);
      } else if (wire === 2) value = reader.bytes(Number(reader.varint()));
      else if (wire === 5) value = reader.bytes(4);
      else throw invalidResponse(message);
      fields.push({ field, wire, value });
    }
    return fields;
  }
