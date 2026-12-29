"use strict";

// Recipient replies never go into the gift, the editor draft or the gift URL.
const Reply = (() => {
  const microphone =
    '<svg aria-hidden="true" viewBox="0 0 16 16" width="21" height="21" fill="currentColor"><path d="M6 1h4v1h1v7h-1v1H6V9H5V2h1zm-4 5h2v4h2v1h4v-1h2V6h2v4h-1v1h-1v1h-2v1H9v1h2v1H5v-1h2v-1H6v-1H4v-1H3v-1H2z"/></svg>';

  function canShare(payload) {
    if (!navigator.share) return false;
    try {
      return navigator.canShare ? navigator.canShare(payload) : !payload.files;
    } catch {
      return false;
    }
  }

  function open(story, back = closePanel) {
    const forHusband = story.to === "wife";
    const name = forHusband ? story.husband : story.wife;
    const supportsVoice = !!(window.MediaRecorder && navigator.mediaDevices?.getUserMedia);
    show(
      `<section id="replyNote" aria-labelledby="replyTitle">
        <div class="tag">После прогулки</div>
        <div class="replyHeading">${item(1)}<h3 id="replyTitle">Ответ ${forHusband ? "мужу" : "жене"}</h3></div>
        <textarea id="replyText" rows="4" maxlength="1600" aria-label="Текст ответа" autocomplete="off"></textarea>
        <div id="replyMic">
          <button type="button" id="replyRecord">${microphone}<span>Записать голос</span></button>
          <small>до минуты</small>
        </div>
        <div id="replyClip" hidden>
          <audio id="replyAudio" controls aria-label="Твоя запись"></audio>
          <button type="button" class="link" id="replyRemove">Убрать запись</button>
        </div>
        <p id="replyGuide"></p>
        <button type="button" id="replyShare" class="btn coral" hidden></button>
        <div class="replyTransfer">
          <button type="button" id="replyCopy">Скопировать текст</button>
          <a id="replyDownload" hidden>Скачать голос</a>
        </div>
        <p id="replyStatus" role="status"></p>
        <p class="replyPrivacy">${icon("lock")} При закрытии окна ответ исчезнет.</p>
      </section>`,
      dismiss,
      "reply",
    );
    const root = $("replyNote"),
      text = $("replyText"),
      mic = $("replyMic"),
      record = $("replyRecord");
    const clip = $("replyClip"),
      player = $("replyAudio"),
      remove = $("replyRemove");
    const share = $("replyShare"),
      download = $("replyDownload"),
      copy = $("replyCopy");
    const guide = $("replyGuide"),
      status = $("replyStatus");
    text.placeholder = name + ", спасибо за эту прогулку…";

    let closed = false,
      sending = false,
      savedText = "",
      savedAudio = false;
    let file, fileUrl, pending, recorder, timer, limit;
    const getText = () => text.value.trim();
    const isOpen = () => !closed && root.isConnected && panel.open;
    function contents() {
      const body = getText();
      const payload = body ? { text: body } : {};
      if (file && canShare({ ...payload, files: [file] })) payload.files = [file];
      return payload;
    }
    function update() {
      const { text: body, files } = contents();
      const native = !!files || (!body && !file && !!navigator.share) || (!!body && canShare({ text: body }));
      const busy = !!(pending || recorder || sending);
      mic.hidden = !supportsVoice || !!file;
      clip.hidden = !file;
      record.disabled = !!pending || sending || recorder?.state === "inactive";
      remove.disabled = busy;
      copy.hidden = !body && (native || !!file);
      copy.disabled = busy || !body;
      copy.className = native || file ? "link" : "btn dark";
      download.hidden = !file;
      download.className = native ? "link" : "btn dark";
      share.hidden = !native;
      share.disabled = busy || !(body || files);
      share.textContent = files
        ? body
          ? "Поделиться с записью"
          : "Поделиться записью"
        : file
          ? "Поделиться только текстом"
          : "Поделиться ответом";
      guide.textContent = !supportsVoice ? "Запись голоса недоступна. " : "";
      guide.textContent +=
        file && !files
          ? "Скачай запись и прикрепи её к сообщению в вашем чате."
          : native
            ? "Выбери мессенджер и подтверди отправку в вашем чате."
            : "Скопируй ответ и вставь его в ваш чат.";
    }

    text.oninput = () => {
      status.textContent = "";
      update();
    };
    copy.onclick = async () => {
      const body = getText();
      if (!body) return;
      try {
        await navigator.clipboard.writeText(body);
        savedText = body;
        status.textContent = "Текст скопирован. Вставь его в ваш чат.";
      } catch {
        if (!isOpen()) return;
        text.focus();
        text.select();
        text.setSelectionRange(0, text.value.length);
        status.textContent = "Текст выделен. Выбери «Скопировать» в меню.";
      }
    };
    download.onclick = () => {
      savedAudio = true;
      status.textContent = "Прикрепи сохранённую запись в вашем чате.";
    };
    share.onclick = async () => {
      // Only include explicitly authored text and voice, never any part of location.href.
      status.textContent = "";
      const payload = contents();
      if (!canShare(payload)) {
        status.textContent = "Скопируй текст и скачай запись отдельно.";
        return;
      }
      sending = true;
      update();
      player.pause();
      try {
        await navigator.share(payload);
        if (payload.files) savedAudio = true;
        savedText = payload.text || "";
        status.textContent = "Проверь отправку в вашем чате.";
      } catch (e) {
        if (e.name !== "AbortError")
          status.textContent = file
            ? "Можно скачать запись и прикрепить её к сообщению вручную."
            : "Можно скопировать ответ и отправить его вручную.";
      } finally {
        sending = false;
        if (isOpen()) update();
      }
    };
    function removeVoice() {
      player.pause();
      if (fileUrl) {
        player.removeAttribute("src");
        player.load();
        URL.revokeObjectURL(fileUrl);
      }
      fileUrl = file = null;
      savedAudio = false;
      download.removeAttribute("href");
    }
    remove.onclick = () => {
      if (!savedAudio && !confirm("Удалить голосовой ответ?")) return;
      removeVoice();
      status.textContent = "";
      update();
      record.focus({ preventScroll: true });
    };

    function release(stream) {
      stream?.getTracks().forEach((track) => track.stop());
    }
    function finish() {
      pending = null;
      clearTimeout(limit);
      clearInterval(timer);
      if (recorder?.state === "recording") recorder.stop();
      release(recorder?.stream);
      record.classList.remove("live");
      record.querySelector("span").textContent = "Записать голос";
      ambience();
      if (isOpen()) update();
    }
    record.onclick = async () => {
      if (recorder) return finish();
      const request = (pending = {});
      status.textContent = "Разреши доступ к микрофону.";
      update();
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!isOpen() || request !== pending || document.hidden) return release(stream);
        pending = null;
        const mimeType = ["audio/mp4", "audio/webm;codecs=opus", "audio/ogg;codecs=opus"].find((type) =>
          MediaRecorder.isTypeSupported?.(type),
        );
        const active = (recorder = new MediaRecorder(stream, {
          ...(mimeType ? { mimeType } : {}),
          audioBitsPerSecond: 64000,
        }));
        const chunks = [];
        let failed = false;
        active.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        active.onerror = () => {
          if (active !== recorder) return;
          failed = true;
          finish();
        };
        active.onstop = () => {
          release(stream);
          if (!isOpen() || active !== recorder) return;
          recorder = null;
          finish();
          if (failed || !chunks.length) {
            status.textContent = "Запись не сохранилась. Попробуй ещё раз.";
            return;
          }
          const type = (active.mimeType || chunks[0].type).split(";")[0];
          const ext =
            { "audio/mp4": "m4a", "audio/ogg": "ogg", "audio/wav": "wav", "audio/mpeg": "mp3" }[type] || "webm";
          file = new File(chunks, "Ответ." + ext, { type });
          fileUrl = URL.createObjectURL(file);
          download.download = file.name;
          download.href = player.src = fileUrl;
          status.textContent = "";
          update();
        };
        stopVoice();
        record.classList.add("live");
        ambience();
        active.start();
        const started = Date.now();
        const tick = () => {
          const seconds = Math.floor((Date.now() - started) / 1000);
          if (seconds >= 60) return finish();
          record.querySelector("span").textContent = "Стоп · 0:" + String(seconds).padStart(2, "0");
        };
        timer = setInterval(tick, 250);
        limit = setTimeout(finish, 60000);
        tick();
        status.textContent = "";
        update();
      } catch {
        release(stream);
        if (!isOpen() || (!stream && request !== pending)) return;
        recorder = null;
        finish();
        status.textContent = "Нет доступа к микрофону. Разреши запись в браузере или напиши ответ.";
      }
    };

    function background() {
      if (document.hidden && (pending || recorder)) {
        finish();
        status.textContent = "";
      }
    }
    function dispose() {
      if (closed) return;
      closed = true;
      document.removeEventListener("visibilitychange", background);
      window.removeEventListener("pagehide", leave);
      observer.disconnect();
      finish();
      recorder = null;
      removeVoice();
      text.value = savedText = "";
    }
    function leave() {
      if (!isOpen()) return;
      dispose();
      closePanel();
    }
    function dismiss() {
      if (recorder) finish();
      if (
        (recorder || (getText() && savedText !== getText()) || (file && !savedAudio)) &&
        !confirm("Если закрыть окно, ответ исчезнет. Закрыть?")
      )
        return;
      dispose();
      back();
    }
    const observer = new MutationObserver(() => {
      if (!isOpen()) dispose();
    });
    observer.observe(panel, { childList: true, attributes: true, attributeFilter: ["open"] });
    document.addEventListener("visibilitychange", background);
    window.addEventListener("pagehide", leave);
    update();
    paperSound();
  }
  return { open };
})();
