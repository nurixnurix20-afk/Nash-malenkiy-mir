"use strict";
const feedback = $("feedback");
let db,
  saveTimer,
  recorder,
  recordingTimer,
  revision = 0;
let mediaBusy = false;
const mediaControls =
  "#steps button,#restoreCard,#prevStep,#nextStep,#slots button,#nextSlot,#voice,#photo,#test,#save,#makeLink,#resetDraft,#clearMedia,#eraseVoice";
function lockMedia(busy) {
  $$(mediaControls).forEach((b) => (b.disabled = busy));
  $("record").disabled = busy;
  $("useLook").disabled = busy;
  mediaBusy = busy;
}
function invalidateLink() {
  revision++;
  $("resultLink").hidden = true;
  $("giftUrl").value = feedback.textContent = "";
}
function storageError() {
  $("localState").textContent = "Не удалось сохранить черновик. Скачайте игру до закрытия страницы";
}
function persist() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!db) return storageError();
  try {
    const tx = db.transaction("drafts", "readwrite");
    tx.objectStore("drafts").put(draft, "current");
    tx.oncomplete = () => {
      if (!saveTimer) $("localState").textContent = "Черновик сохранён в этом браузере";
    };
    tx.onabort = storageError;
  } catch {
    storageError();
  }
}
function saveDraft() {
  invalidateLink();
  $("localState").textContent = "Сохраняем…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 350);
}
function initDraft() {
  try {
    const request = indexedDB.open("mir-editor", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts");
    request.onerror = storageError;
    request.onsuccess = () => {
      db = request.result;
      const read = db.transaction("drafts").objectStore("drafts").get("current");
      read.onsuccess = () => {
        if (revision || !read.result) return;
        Object.assign(draft, read.result);
        if (!Couple.valid(draft.look)) draft.look = Couple.initial();
        defaultLetter = defaultLetterFor(draft);
        prepare();
        syncCloset();
        $("localState").textContent = "Черновик восстановлен на этом устройстве";
      };
    };
  } catch {
    storageError();
  }
}
$("form").addEventListener("input", (e) => {
  if (e.target.type !== "file") saveDraft();
});
$("recipient").addEventListener("change", saveDraft);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && saveTimer) persist();
});
$("resetDraft").onclick = () => {
  if (!confirm("Удалить ваши тексты, фото и записи из этого браузера?")) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  invalidateLink();
  Object.assign(draft, freshGift());
  defaultLetter = draft.letter = defaultLetterFor(draft);
  prepare();
  syncCloset();
  showStep(0);
  if (db) {
    const tx = db.transaction("drafts", "readwrite");
    tx.objectStore("drafts").delete("current");
    tx.oncomplete = () => ($("localState").textContent = "Черновик удалён");
    tx.onabort = storageError;
  }
  editor.scrollTop = 0;
};
$("nextSlot").onclick = () => {
  selectSlot((slot + 1) % 8);
  $("headline").select();
};
$("eraseVoice").onclick = () => {
  delete draft.memories[slot].audio;
  preview();
  saveDraft();
};
function finishRecording() {
  clearInterval(recordingTimer);
  if (recorder?.state === "recording") {
    $("record").disabled = true;
    recorder.stop();
    recorder.stream.getTracks().forEach((t) => t.stop());
  }
}
editor.addEventListener("close", () => {
  finishRecording();
  $("preview").querySelector("audio")?.pause();
  if (saveTimer) persist();
});
window.addEventListener("pagehide", finishRecording);
$("record").onclick = async () => {
  if (recorder) return finishRecording();
  const button = $("record"),
    notice = $("error"),
    memory = draft.memories[slot];
  let stream;
  function clean() {
    clearInterval(recordingTimer);
    stream?.getTracks().forEach((t) => t.stop());
    recorder = null;
    lockMedia(false);
    button.classList.remove("live");
    preview();
  }
  $("preview").querySelector("audio")?.pause();
  lockMedia(true);
  notice.textContent = "Разрешите доступ к микрофону…";
  try {
    if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) throw Error();
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (!editor.open) return clean();
    const mimeType = ["audio/mp4", "audio/webm;codecs=opus", "audio/ogg;codecs=opus"].find((t) =>
      MediaRecorder.isTypeSupported(t),
    );
    recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
    const chunks = [];
    let failed = false;
    recorder.onerror = () => {
      failed = true;
      finishRecording();
    };
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(recordingTimer);
      try {
        if (failed || !chunks.length) throw Error();
        memory.audio = await readAudio(new Blob(chunks, { type: recorder.mimeType.split(";")[0] }));
        saveDraft();
        notice.textContent = "";
      } catch {
        notice.textContent = "Не удалось сохранить запись. Попробуйте ещё раз.";
      } finally {
        clean();
      }
    };
    recorder.start();
    notice.textContent = "";
    button.disabled = false;
    button.classList.add("live");
    const start = Date.now();
    const tick = () => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      button.textContent = "■ Стоп · 0:" + String(elapsed).padStart(2, "0");
      if (elapsed >= 60) finishRecording();
    };
    tick();
    recordingTimer = setInterval(tick, 250);
  } catch {
    clean();
    notice.textContent = "Микрофон недоступен. Разрешите запись в браузере или добавьте аудиофайл.";
  }
};

// Only text crosses devices. Never include the complete draft or a media URL.
const textKeys = ["title", "date", "caption"];
async function encodeStory() {
  const values = [
    draft.husband,
    draft.wife,
    draft.to,
    draft.letter,
    ...draft.memories.flatMap((m) => textKeys.map((k) => m[k])),
    draft.look,
  ];
  const bytes = new TextEncoder().encode(JSON.stringify(values));
  const compressed = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  const buffer = new Uint8Array(await new Response(compressed).arrayBuffer());
  return btoa(String.fromCharCode(...buffer))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
async function receiveStory(code, v2) {
  document.body.classList.add("present");
  $("startGame").disabled = true;
  $("lead").textContent = "Открываем подарок…";
  try {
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
    const values = JSON.parse(await new Blob(parts).text());
    const look = v2 && Array.isArray(values) ? values.pop() : Couple.initial();
    if (
      !Couple.valid(look) ||
      !Array.isArray(values) ||
      values.length !== 28 ||
      !["wife", "husband"].includes(values[2]) ||
      values.some((v) => typeof v !== "string" || !v.trim() || v.length > 2400)
    )
      throw Error();
    const [husband, wife, to, letter] = values;
    const memories = window.story.memories.map((m, i) => {
      const [title, date, caption] = values.slice(4 + i * 3, 7 + i * 3);
      if (!/^\d{4}-\d\d-\d\d$/.test(date) || isNaN(Date.parse(date))) throw Error();
      return { title, date, caption, card: m.card };
    });
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    window.giftId = hash.slice(0, 16).join("-");
    window.story = { husband, wife, to, letter, memories, look };
    updateStart();
    $("startGame").disabled = false;
    if (!resume().length) presentGift(window.story);
  } catch {
    $("lead").textContent = "Проверьте, что ссылка скопирована целиком, и откройте её в обновлённом браузере.";
    $("startGame").hidden = true;
  } finally {
    document.documentElement.classList.remove("giftLoading");
  }
}
$("makeLink").onclick = async () => {
  if (!check()) return;
  if (
    draft.memories.some((m) => m.audio || m.photo) &&
    !confirm("В ссылке будут только тексты и рисованные открытки. Создать её без фото и голоса?")
  )
    return;
  if (!/^https?:$/.test(location.protocol)) {
    feedback.textContent = "Создайте ссылку на опубликованном сайте или скачайте игру.";
    return;
  }
  const version = revision;
  try {
    const code = await encodeStory();
    if (version !== revision) return;
    const url = location.origin + location.pathname + "#gift2=" + code;
    $("giftUrl").value = url;
    $("sendLink").hidden = !navigator.share;
    $("resultLink").hidden = false;
    feedback.textContent =
      url.length > 4000 ? "Длинную ссылку мессенджер может обрезать. Проверьте её после отправки." : "";
    $("giftUrl").scrollIntoView({ block: "center" });
  } catch {
    feedback.textContent = "Для ссылки нужен современный браузер. Можно скачать игру.";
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
if (/^#gift[12]=/.test(location.hash)) receiveStory(location.hash.slice(7), location.hash.startsWith("#gift2="));
else initDraft();

window.addEventListener("hashchange", (event) => {
  if ([event.oldURL, event.newURL].some((url) => /^#gift[12]=/.test(new URL(url).hash))) location.reload();
});
