"use strict";
const feedback = $("feedback");
let db,
  saveTimer,
  recorder,
  recordingTimer,
  revision = 0;
let mediaBusy = false;
let pendingDelete = false;
const mediaControls =
  "#gallery button,#detailMode,#keep,#newLetter,#illustrations button,#another,#undoNote,#recordFinal,#finalVoice,#eraseFinal,#toCards,#toLooks,#publishPrivate,#showHouse,#steps button,#restoreCard,#prevStep,#nextStep,#slots button,#nextSlot,#voice,#photo,#test,#save,#makeLink,#resetDraft,#clearMedia,#eraseVoice";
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
  pendingDelete = false;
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
      if (pendingDelete) return deleteCurrent();
      if (revision) {
        if (!saveTimer) persist();
        return;
      }
      const read = db.transaction("drafts").objectStore("drafts").get("current");
      read.onsuccess = () => {
        if (revision || !read.result) return;
        if (
          !Array.isArray(read.result.memories) ||
          read.result.memories.length !== 8 ||
          read.result.memories.some((m) => !m || typeof m.title !== "string" || typeof m.caption !== "string")
        )
          return storageError();
        Object.assign(draft, read.result);
        if (!Number.isInteger(draft.theme) || draft.theme < 0 || draft.theme >= Letters.labels.length)
          draft.theme = 0;
        if (!Couple.valid(draft.look)) draft.look = Couple.initial();
        stepIndex = Number.isInteger(draft.step) && draft.step >= 0 && draft.step < 4 ? draft.step : 0;
        $("resumeDraft").hidden = !draft.husband || !draft.wife;
        $$("[data-edit]").forEach((b) => (b.lastChild.textContent = "Продолжить"));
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
  if (!["file", "password"].includes(e.target.type) && !["deleteKey", "giftUrl"].includes(e.target.id))
    saveDraft();
});
$("recipient").addEventListener("change", saveDraft);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && saveTimer) persist();
});
function deleteCurrent() {
  try {
    const tx = db.transaction("drafts", "readwrite");
    tx.objectStore("drafts").delete("current");
    tx.oncomplete = () => {
      if (pendingDelete) $("localState").textContent = "Черновик удалён";
      pendingDelete = false;
    };
    tx.onabort = () =>
      ($("localState").textContent = "Не удалось удалить черновик. Очистите данные сайта в браузере.");
  } catch {
    $("localState").textContent = "Не удалось удалить черновик. Очистите данные сайта в браузере.";
  }
}
$("resetDraft").onclick = () => {
  if (!confirm("Удалить ваши тексты, фото и записи из этого браузера?")) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  invalidateLink();
  pendingDelete = true;
  Object.assign(draft, freshGift());
  savedLetter = null;
  $("newLetter").textContent = "Подобрать другой текст";
  $("resumeDraft").hidden = true;
  $("pass").value = $("deleteKey").value = $("receipt").textContent = "";
  $("receipt").hidden = true;
  $$("[data-edit]").forEach((b) => (b.lastChild.textContent = "Создать подарок"));
  prepare();
  syncCloset();
  showStep(0);
  clearTimeout(saveTimer);
  saveTimer = null;
  if (db) deleteCurrent();
  else $("localState").textContent = "Форма очищена. Проверьте доступ к локальному хранилищу браузера.";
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
    $("record").disabled = $("recordFinal").disabled = true;
    recorder.stop();
    recorder.stream.getTracks().forEach((t) => t.stop());
  }
}
editor.addEventListener("close", () => {
  $("previewFinal").pause();
  finishRecording();
  $("preview").querySelector("audio")?.pause();
  if (saveTimer) persist();
});
window.addEventListener("pagehide", finishRecording);
$("eraseFinal").onclick = () => {
  draft.finalAudio = "";
  finalPlayer();
  saveDraft();
};
$("record").onclick = () => beginVoice(false);
$("recordFinal").onclick = () => beginVoice(true);
async function beginVoice(final) {
  if (recorder) return finishRecording();
  const button = $(final ? "recordFinal" : "record"),
    notice = $(final ? "finalNotice" : "error"),
    memory = draft.memories[slot];
  let stream;
  function clean() {
    clearInterval(recordingTimer);
    stream?.getTracks().forEach((t) => t.stop());
    recorder = null;
    lockMedia(false);
    button.classList.remove("live");
    button.textContent = "Записать голос";
    preview();
  }
  $("preview").querySelector("audio")?.pause();
  $("previewFinal").pause();
  lockMedia(true);
  notice.textContent = "Разрешите доступ к микрофону…";
  try {
    if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) throw Error();
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (!editor.open) return clean();
    const mimeType = ["audio/mp4", "audio/webm;codecs=opus", "audio/ogg;codecs=opus"].find((t) =>
      MediaRecorder.isTypeSupported(t),
    );
    recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64000 });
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
        const audio = await readAudio(
          new Blob(chunks, { type: (recorder.mimeType || chunks[0].type).split(";")[0] }),
        );
        if (final) {
          draft.finalAudio = audio;
          finalPlayer();
        } else memory.audio = audio;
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
      button.textContent = "Стоп · 0:" + String(Math.min(elapsed, 59)).padStart(2, "0");
      if (elapsed >= 60) finishRecording();
    };
    tick();
    recordingTimer = setInterval(tick, 250);
  } catch {
    clean();
    notice.textContent = "Микрофон недоступен. Разрешите запись в браузере или добавьте аудиофайл.";
  }
}
