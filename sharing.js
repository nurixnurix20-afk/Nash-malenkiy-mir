"use strict";
function isDay(day) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || day.startsWith("0000")) return false;
  const date = new Date(day + "T12:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}
function cleanStory(raw, media = false) {
  const fail = () => {
    throw Error("Подарок не удалось прочитать. Проверьте, что ссылка скопирована полностью.");
  };
  const text = (s, n, optional = false) => {
    if (typeof s !== "string" || (!optional && !s.trim()) || s.length > n) fail();
    return s.trim();
  };
  const audio = (s) => {
    if (
      typeof s !== "string" ||
      s.length > 14000000 ||
      !/^data:audio\/[a-z\d.+-]+(?:;codecs=[a-z\d. -]+)?;base64,[a-z\d+/]+=*$/i.test(s)
    )
      fail();
    return s;
  };
  const idx = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);
  if (
    !raw ||
    !["husband", "wife"].includes(raw.to) ||
    !Couple.valid(raw.look) ||
    !Array.isArray(raw.memories) ||
    raw.memories.length !== 8
  )
    fail();
  const result = {
    husband: text(raw.husband, 24),
    wife: text(raw.wife, 24),
    to: raw.to,
    look: raw.look,
    theme: idx(raw.theme, 8),
    garden: idx(raw.garden, 3),
    seal: idx(raw.seal, 3),
    cat: raw.cat !== false,
    seasonal: raw.seasonal !== false,
    homeName: text(raw.homeName ?? "", 36, true),
    intro: text(raw.intro ?? "", 360, true),
    letter: text(raw.letter, 2400),
    future: text(raw.future ?? "", 800, true),
    memories: raw.memories.map((m, i) => {
      if (!m || (m.date && !isDay(m.date))) fail();
      const note = {
        title: text(m.title, 52),
        caption: text(m.caption, 450),
        date: m.date || "",
        card: idx(m.card ?? i, 9),
      };
      if (media && m.audio) note.audio = audio(m.audio);
      if (media && m.photo) {
        if (
          typeof m.photo !== "string" ||
          m.photo.length > 9200000 ||
          !/^data:image\/(jpeg|png|webp);base64,[a-z\d+/]+=*$/i.test(m.photo)
        )
          fail();
        note.photo = m.photo;
      }
      return note;
    }),
  };
  for (const [key, limit] of Object.entries(personalLimits)) {
    const value = text(raw[key] ?? "", limit, true);
    if (value) result[key] = value;
  }
  if (raw.gentle === true) result.gentle = true;
  if (media) for (const { field } of voiceScenes) if (raw[field]) result[field] = audio(raw[field]);
  return result;
}
async function encodeStory() {
  const json = JSON.stringify(cleanStory(draft));
  const zipped = new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(zipped).arrayBuffer());
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
async function unpack(code, version) {
  if (!/^[\w-]{1,32000}$/.test(code)) throw Error();
  const bytes = Uint8Array.from(atob(code.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > 65536) {
      await reader.cancel();
      throw Error();
    }
    parts.push(value);
  }
  let v = JSON.parse(await new Blob(parts).text());
  if (version < 3) {
    if (!Array.isArray(v) || v.length !== 27 + version) throw Error();
    const [husband, wife, to, letter] = v;
    v = {
      husband,
      wife,
      to,
      letter,
      look: version === 2 ? v[28] : Couple.initial(),
      memories: Array.from({ length: 8 }, (_, i) => ({
        title: v[4 + 3 * i],
        date: v[5 + 3 * i],
        caption: v[6 + 3 * i],
        card: i,
      })),
    };
  }
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return { id: hash.slice(0, 16).join("-"), story: cleanStory(v) };
}
function mountGift(story, id) {
  window.giftId = id;
  window.story = story;
  updateStart();
  $("uncover").hidden = true;
  $("startGame").disabled = false;
  document.documentElement.classList.remove("giftLoading");
  if (!resume().length) presentGift(story);
}
async function receiveStory() {
  document.body.classList.add("present");
  $("startGame").disabled = true;
  $("lead").textContent = "Открываем подарок…";
  const hash = location.hash;
  if (hash.startsWith("#private=")) {
    const notify = (msg) => ($("gateMessage").textContent = msg);
    $("uncover").hidden = false;
    document.documentElement.classList.remove("giftLoading");
    try {
      if (!Vault.enabled) throw Error("Хранилище не подключено на этом сайте.");
      const need = Vault.needsCode(hash);
      $("gateCode").hidden = !need;
      $("unlock").onsubmit = async (e) => {
        e?.preventDefault();
        $("gateSubmit").disabled = true;
        notify("Открываем подарок…");
        try {
          const clear = await Vault.open(hash, $("gateCode").value);
          $("gateCode").value = "";
          mountGift(cleanStory(clear, true), Vault.id(hash));
        } catch (err) {
          notify(err.message);
          $("gateSubmit").disabled = false;
        }
      };
      if (need) notify("Введите код, который вам передали отдельно.");
      else $("unlock").onsubmit();
    } catch (err) {
      notify(err.message);
      $("gateCode").hidden = $("gateSubmit").hidden = true;
    }
  } else {
    try {
      const { id, story } = await unpack(hash.slice(7), Number(hash[5]));
      mountGift(story, id);
    } catch {
      $("startGame").hidden = true;
      $("lead").textContent =
        "Ссылка повреждена или браузер устарел. Откройте полную ссылку в актуальном браузере.";
      document.documentElement.classList.remove("giftLoading");
    }
  }
}
function result(url) {
  $("giftUrl").value = url;
  $("sendLink").hidden = !navigator.share;
  $("resultLink").hidden = false;
  feedback.textContent =
    url.length > 4000 ? "Длинную ссылку мессенджер может обрезать. Проверьте её после отправки." : "";
  $("giftUrl").scrollIntoView({ block: "center" });
}
$("makeLink").onclick = async () => {
  if (!check()) return;
  if (
    (voiceScenes.some((scene) => draft[scene.field]) || draft.memories.some((m) => m.audio || m.photo)) &&
    !confirm("Фото и записи останутся на этом устройстве. Создать ссылку только с текстами и иллюстрациями?")
  )
    return;
  const version = revision;
  try {
    const code = await encodeStory();
    if (version === revision) result(location.origin + location.pathname + "#gift3=" + code);
  } catch {
    feedback.textContent = "Не удалось создать ссылку. Попробуйте обновить браузер или скачайте игру.";
  }
};
$("copyLink").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("giftUrl").value);
    feedback.textContent = "Ссылка скопирована";
  } catch {
    $("giftUrl").select();
    feedback.textContent = "Скопируйте выделенную ссылку";
  }
};
$("sendLink").onclick = async () => {
  try {
    await navigator.share({ title: "Наш маленький мир", url: $("giftUrl").value });
  } catch (e) {
    if (e.name !== "AbortError") feedback.textContent = "Скопируйте ссылку вручную";
  }
};
function receipts() {
  $("owned").replaceChildren();
  for (const entry of Vault.owned()) {
    const row = document.createElement("div");
    row.className = "row";
    row.textContent = entry.id.slice(0, 6) + "… · до " + new Date(entry.expiresAt).toLocaleDateString("ru-RU");
    const button = choice("Удалить", () => removeGift(entry.id, entry.deleteToken));
    row.append(button);
    $("owned").append(row);
  }
}
async function removeGift(id, key) {
  if (!confirm("Удалить зашифрованный подарок с сервера? По ссылке он больше не откроется.")) return;
  try {
    const deleted = await Vault.remove(id, key);
    $("deleteStatus").textContent = deleted ? "Подарок удалён." : "Подарка уже нет на сервере.";
    if ($("giftUrl").value.includes("." + id + ".")) invalidateLink();
    if ($("receipt").textContent.includes(id)) $("receipt").hidden = true;
    $("deleteKey").value = "";
    receipts();
  } catch (e) {
    $("deleteStatus").textContent = e.message;
  }
}
function connectVault() {
  $("manageVault").hidden = $("privateOptions").hidden = false;
  $("giveHow").textContent =
    "Для игры с фото и голосом создайте защищённую ссылку. Можно также отправить текстовую ссылку или скачать игру на память.";
  const details = $("dataTerms");
  details.lastChild.textContent =
    "Черновик хранится в браузере. При создании защищённой ссылки зашифрованная копия отправляется на сервер на " +
    Vault.days +
    " дней. Сохраните ключ удаления. Передавайте код отдельно от ссылки. В скачанном файле и в текстовой ссылке шифрования нет. На общем устройстве удалите черновик после отправки.";
  $("storageTerms").textContent =
    "На " +
    Vault.days +
    " дней. Фото и записи шифруются в браузере до отправки на сервер. У кого есть ссылка и код, тот может открыть игру. Код передайте отдельно. Сохраните ключ удаления.";
  $("deleteByKey").onclick = () => removeGift(...$("deleteKey").value.trim().split("."));
  receipts();
  $("publishPrivate").onclick = async () => {
    if (!check()) return;
    $("publishPrivate").disabled = true;
    const version = revision;
    feedback.textContent = "Шифруем подарок…";
    try {
      const row = await Vault.create(cleanStory(draft, true), $("pass").value);
      $("pass").value = "";
      $("receipt").textContent =
        (row.stored ? "До " : "Ключ не сохранился в браузере. До ") +
        new Date(row.expiresAt).toLocaleDateString("ru-RU") +
        ". Ключ удаления только для вас — " +
        row.id +
        "." +
        row.deleteToken;
      $("receipt").hidden = false;
      receipts();
      if (version === revision) result(row.url);
      else
        feedback.textContent = "Вы изменили подарок. На сервере сохранилась предыдущая версия, её можно удалить.";
    } catch (err) {
      feedback.textContent = err.message;
    } finally {
      $("publishPrivate").disabled = false;
    }
  };
}
const sharedLink = /^#(?:gift[123]|private)=/;
if (sharedLink.test(location.hash)) receiveStory();
else {
  if (Vault.enabled) connectVault();
  if (
    ["localhost", "127.0.0.1"].includes(location.hostname) ||
    document.querySelector('meta[name="mir-preview"]')
  ) {
    const warning = document.createElement("strong");
    warning.textContent = Vault.enabled
      ? "При проверке на своём компьютере ссылки работают только на нём. "
      : "В режиме проверки ссылка доступна только вам. ";
    $("shareNote").prepend(warning);
    if (Vault.enabled) $("storageTerms").prepend(warning.cloneNode(true));
  }
  if (!/^https?:$/.test(location.protocol)) {
    $("makeLink").hidden = true;
    $("personalPrivacy").textContent =
      "Все эти слова войдут в скачанный файл. Передавайте игру только тому, кому доверяете.";
    $("shareNote").textContent =
      "В автономной версии скачайте готовый подарок. Ссылки доступны при запуске сайта через сервер.";
  }
  initDraft();
}
window.addEventListener("hashchange", (event) => {
  if ([event.oldURL, event.newURL].some((url) => sharedLink.test(new URL(url).hash))) location.reload();
});
