"use strict";
const feedback = $("feedback");
let db,
  saveTimer,
  capture,
  revision = 0;
let mediaBusy = false,
  restoredDraft = false;
let pendingDelete = false;
const mediaControls =
  "#gallery button,#detailMode,#keep,#newLetter,#illustrations button,#another,#undoNote,#personalPanel button,#personalPanel [type=file],#recordFinal,#finalVoice,#eraseFinal,#toCards,#toLooks,#publishPrivate,#visitHome,#showHouse,#steps button,#restoreCard,#prevStep,#nextStep,#slots button,#nextSlot,#voice,#photo,#test,#save,#makeLink,#resetDraft,#clearMedia,#eraseVoice";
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
        restoredDraft = true;
        Object.assign(draft, read.result);
        if (!Number.isInteger(draft.theme) || draft.theme < 0 || draft.theme >= Letters.labels.length)
          draft.theme = 0;
        Letters.restore(draft);
        draft.look = Couple.valid(draft.look) ? Couple.upgrade(draft.look) : Couple.initial();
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
  if (document.hidden) {
    finishRecording();
    if (saveTimer) persist();
    pauseEditorAudio();
  }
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
  restoredDraft = false;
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
  capture?.finish();
}
editor.addEventListener("close", () => {
  pauseEditorAudio();
  finishRecording();
  if (saveTimer) persist();
});
for (const fold of [$("lettersPanel"), $("personalPanel")]) {
  fold.addEventListener("toggle", () => {
    if (fold.open) return;
    for (const player of fold.querySelectorAll("audio")) player.pause();
    if (capture && fold.contains(capture.button)) finishRecording();
  });
}
window.addEventListener("pagehide", finishRecording);
for (const scene of voiceScenes) {
  $(scene.erase).onclick = () => {
    draft[scene.field] = "";
    $(scene.notice).textContent = "";
    scenePlayer(scene);
    saveDraft();
  };
  $(scene.record).onclick = () => beginVoice(scene);
}
$("record").onclick = () => beginVoice();
async function beginVoice(scene) {
  if (capture) return finishRecording();
  if (mediaBusy) return;
  const target = voiceDestination(scene),
    { button, notice } = target,
    label = button.textContent;
  let stream,
    recorder,
    timer,
    failed = false;
  const chunks = [];
  const request = (capture = { button, finish });
  function stopTracks() {
    stream?.getTracks().forEach((track) => track.stop());
  }
  function clean() {
    clearInterval(timer);
    stopTracks();
    if (capture !== request) return;
    capture = null;
    button.classList.remove("live");
    button.textContent = label;
    lockMedia(false);
  }
  function finish() {
    clearInterval(timer);
    if (!recorder) {
      // A late permission grant must not start recording after dismissal.
      notice.textContent = "";
      return clean();
    }
    button.disabled = true;
    if (recorder.state === "recording") recorder.stop();
    stopTracks();
  }
  pauseEditorAudio();
  lockMedia(true);
  notice.textContent = "Разрешите доступ к микрофону…";
  button.disabled = false;
  button.textContent = "Отменить";
  try {
    if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) throw Error();
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (capture !== request || !editor.open || document.hidden) return clean();
    const mimeType = ["audio/mp4", "audio/webm;codecs=opus", "audio/ogg;codecs=opus"].find((t) =>
      MediaRecorder.isTypeSupported(t),
    );
    recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64000 });
    recorder.onerror = () => {
      failed = true;
      finish();
    };
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    recorder.onstop = async () => {
      clearInterval(timer);
      stopTracks();
      button.disabled = true;
      notice.textContent = "Сохраняем запись…";
      try {
        if (failed || !chunks.length) throw Error();
        const audio = await readAudio(
          new Blob(chunks, { type: (recorder.mimeType || chunks[0].type).split(";")[0] }),
        );
        clean();
        target.store(audio);
        saveDraft();
        if (!editor.open || document.hidden) persist();
        notice.textContent = "";
      } catch {
        clean();
        notice.textContent = "Не удалось сохранить запись. Попробуйте ещё раз.";
      }
    };
    recorder.start();
    notice.textContent = "";
    button.classList.add("live");
    const start = Date.now();
    const tick = () => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      button.textContent = "Стоп · 0:" + String(Math.min(elapsed, 59)).padStart(2, "0");
      if (elapsed >= 60) finish();
    };
    tick();
    timer = setInterval(tick, 250);
  } catch {
    if (capture !== request) return;
    clean();
    notice.textContent = "Микрофон недоступен. Разрешите запись в браузере или добавьте аудиофайл.";
  }
}
