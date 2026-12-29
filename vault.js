"use strict";

// No backend is inferred from URLs. Only the publisher can opt in via a meta tag.
window.Vault = (() => {
  const setting = document.querySelector('meta[name="mir-vault"]')?.content;
  let endpoint = null;
  if (setting && window.isSecureContext && window.crypto?.subtle) {
    try {
      const url = new URL(setting, location.origin);
      if (url.protocol === "https:" || (url.origin === location.origin && url.protocol === "http:")) {
        endpoint = new URL("/api/v1/gifts/", url.origin).href;
      }
    } catch {
      /* A missing or malformed setting must never trigger an upload. */
    }
  }

  const maxBytes = 32 * 1024 * 1024;
  const tooLarge = "Подарок занимает больше 32 МБ. Уменьшите фото или сократите записи.";
  const invalid = "Проверьте, что ссылка на подарок скопирована целиком.";
  const expired = "Подарок недоступен. Возможно, срок хранения истёк или отправитель удалил его.";
  const offline = "Нет связи с хранилищем подарков. Попробуйте позже.";
  const receiptKey = "mir.receipts.v1:" + endpoint + ":" + location.pathname;
  const secretPattern = /^[A-Za-z0-9_-]{43}$/;
  const idPattern = /^[A-Za-z0-9_-]{22}$/;
  const utf8 = new TextEncoder();
  const random = (size) => crypto.getRandomValues(new Uint8Array(size));

  function base64(bytes) {
    return btoa(String.fromCharCode(...bytes))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "");
  }
  function decode(text) {
    const raw = Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
    if (base64(raw) !== text) throw Error(invalid);
    return raw;
  }
  function parse(hash) {
    const parts = /^#private=1\.([a-zA-Z0-9_-]{22})\.([a-zA-Z0-9_-]{43})\.([01])$/.exec(hash);
    if (!parts) throw Error(invalid);
    return { id: parts[1], seed: decode(parts[2]), protected: parts[3] === "1" };
  }
  function requireServer() {
    if (!endpoint)
      throw Error("Хранилище недоступно на этом адресе. Откройте исходную ссылку в браузере с HTTPS.");
  }

  // A fresh random secret for every upload. The read and delete capabilities
  // are independent of the content key. Only the read token is needed on GET.
  async function keys(id, seed, code) {
    const salt = utf8.encode("mir:v1:" + id);
    let material = seed;
    if (code) {
      const phrase = await crypto.subtle.importKey("raw", utf8.encode(code), "PBKDF2", false, ["deriveBits"]);
      material = await crypto.subtle.deriveBits(
        { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt: seed },
        phrase,
        256,
      );
    }
    const root = await crypto.subtle.importKey("raw", material, "HKDF", false, ["deriveBits", "deriveKey"]);
    const purpose = (kind) => ({ name: "HKDF", hash: "SHA-256", salt, info: utf8.encode(kind) });
    const key = await crypto.subtle.deriveKey(purpose("story"), root, { name: "AES-GCM", length: 256 }, false, [
      "encrypt",
      "decrypt",
    ]);
    const read = new Uint8Array(await crypto.subtle.deriveBits(purpose("read"), root, 256));
    return { key, read };
  }
  function cipher(id, iv, flag) {
    return { name: "AES-GCM", iv, additionalData: utf8.encode("mir:v1:" + id + ":" + flag), tagLength: 128 };
  }
  async function digest(token) {
    return base64(new Uint8Array(await crypto.subtle.digest("SHA-256", token)));
  }
  async function bounded(stream, limit) {
    const reader = stream.getReader();
    const parts = [];
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if ((length += value.byteLength) > limit) {
        await reader.cancel();
        throw Error(tooLarge);
      }
      parts.push(value);
    }
    return new Blob(parts).arrayBuffer();
  }
  async function request(id, init) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90000);
    try {
      const response = await fetch(endpoint + id, {
        ...init,
        referrerPolicy: "no-referrer",
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        signal: controller.signal,
      });
      if (init.method === "GET" && response.ok) {
        if (response.headers.get("content-type") !== "application/octet-stream") throw Error();
        return { status: response.status, data: await bounded(response.body, maxBytes + 29) };
      }
      if (init.method === "PUT" && response.status === 201) {
        return { status: 201, data: await response.json() };
      }
      return { status: response.status };
    } catch {
      throw Error(offline);
    } finally {
      clearTimeout(timeout);
    }
  }
  function owned() {
    try {
      const rows = JSON.parse(localStorage.getItem(receiptKey) || "[]");
      return rows
        .filter(
          (r) =>
            r &&
            idPattern.test(r.id) &&
            secretPattern.test(r.deleteToken) &&
            Date.parse(r.expiresAt) > Date.now(),
        )
        .map(({ id, deleteToken, expiresAt }) => ({ id, deleteToken, expiresAt }));
    } catch {
      return [];
    }
  }
  function remember(rows) {
    try {
      localStorage.setItem(receiptKey, JSON.stringify(rows));
      return true;
    } catch {
      return false;
    }
  }
  async function create(story, code = "") {
    requireServer();
    code = code.normalize("NFC").trim();
    if (code && (code.length < 8 || code.length > 128)) throw Error("Введите код длиной от 8 до 128 символов.");
    // Refuse oversized media before allocating a second copy in JSON.
    let estimate = 0;
    for (const item of [story, ...(story.memories || [])]) {
      for (const field of Object.values(item)) if (typeof field === "string") estimate += field.length;
    }
    if (estimate > maxBytes) throw Error(tooLarge);
    const clear = new Blob([JSON.stringify(story)]);
    if (clear.size > maxBytes) throw Error(tooLarge);
    let plain;
    let flag = 0;
    if (window.CompressionStream && window.DecompressionStream && clear.stream) {
      plain = await new Response(clear.stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
      flag = 1;
    }
    if (!plain || plain.byteLength >= clear.size) {
      plain = await clear.arrayBuffer();
      flag = 0;
    }
    const id = base64(random(16)),
      seed = random(32),
      deletion = random(32),
      iv = random(12);
    const { key, read } = await keys(id, seed, code);
    const sealed = await crypto.subtle.encrypt(cipher(id, iv, flag), key, plain);
    const headers = {
      "Content-Type": "application/octet-stream",
      "X-Read-Hash": await digest(read),
      "X-Delete-Hash": await digest(deletion),
    };
    const { status, data } = await request(id, {
      method: "PUT",
      headers,
      body: new Blob([Uint8Array.of(flag), iv, sealed], { type: "application/octet-stream" }),
    });
    if (status === 413) throw Error(tooLarge);
    if (status === 429 || status === 507)
      throw Error("Хранилище сейчас занято. Попробуйте позже или скачайте игру.");
    if (status !== 201 || !Number.isFinite(Date.parse(data.expiresAt))) throw Error(offline);
    const receipt = { id, deleteToken: base64(deletion), expiresAt: data.expiresAt };
    const stored = remember([receipt, ...owned()]);
    const fragment = "#private=1." + id + "." + base64(seed) + "." + (code ? "1" : "0");
    return { ...receipt, stored, url: location.origin + location.pathname + fragment };
  }
  async function open(hash, code = "") {
    requireServer();
    const info = parse(hash);
    const { id, seed } = info;
    const phrase = info.protected ? code.normalize("NFC").trim() : "";
    if (info.protected && !phrase) throw Error("Введите код из сообщения отправителя.");
    const { key, read } = await keys(id, seed, phrase);
    const { status, data } = await request(id, {
      method: "GET",
      headers: { Authorization: "Bearer " + base64(read) },
    });
    if (status === 429) throw Error("Слишком много попыток. Попробуйте чуть позже.");
    if (status === 403) throw Error(info.protected ? "Проверьте код и ссылку на подарок." : invalid);
    if (status === 404) throw Error(expired);
    if (status !== 200 || !data || data.byteLength < 29) throw Error(offline);
    const raw = new Uint8Array(data);
    if (raw[0] > 1) throw Error(invalid);
    let plain;
    try {
      plain = await crypto.subtle.decrypt(cipher(id, raw.subarray(1, 13), raw[0]), key, raw.subarray(13));
    } catch {
      throw Error("Не удалось проверить целостность подарка. Попросите отправителя проверить ссылку.");
    }
    if (raw[0] === 1) {
      if (!window.DecompressionStream) throw Error("Откройте подарок в обновлённом браузере.");
      plain = await bounded(new Blob([plain]).stream().pipeThrough(new DecompressionStream("gzip")), maxBytes);
    }
    try {
      return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plain));
    } catch {
      throw Error("Не удалось прочитать подарок.");
    }
  }
  async function remove(id, deleteToken) {
    requireServer();
    if (!idPattern.test(id) || !secretPattern.test(deleteToken)) throw Error("Проверьте ключ удаления.");
    const { status } = await request(id, {
      method: "DELETE",
      headers: { Authorization: "Bearer " + deleteToken },
    });
    if (status === 403) throw Error("Ключ удаления не подходит.");
    if (status !== 204 && status !== 404) throw Error(offline);
    remember(owned().filter((row) => row.id !== id));
    return status === 204;
  }
  return Object.freeze({
    enabled: !!endpoint,
    days: 30,
    create,
    open,
    remove,
    owned,
    needsCode: (hash) => parse(hash).protected,
    id: (hash) => parse(hash).id,
  });
})();
