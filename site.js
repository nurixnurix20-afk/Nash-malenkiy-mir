"use strict";
$("menu").onclick = () => {
  $("menu").setAttribute("aria-expanded", $("links").classList.toggle("open"));
};
document.addEventListener("click", (e) => {
  if (!e.target.closest("#menu")) {
    $("links").classList.remove("open");
    $("menu").setAttribute("aria-expanded", false);
  }
});
$("tour").onclick = () => startGame();
$("quietTour").onclick = () => {
  startGame(window.story);
  testing = "example";
  Quiet.open(4, true);
};
Quiet.preview($("dawnPicture"), window.story);
// A visit from the editor or the landing page never writes a player's progress.
function visitHome(example, stars = false) {
  if (!example) {
    if (!check()) return;
    editor.close();
  }
  startGame(example ? window.story : draft);
  if (example) testing = "example";
  state.opened = new Set([0, 1, 2, 3, 4, 5, 6, 7]);
  enter(3, true, false);
  if (stars) Stars.open(true);
  else Hearth.open(example ? "К сайту" : "В редактор");
}
$("roomTour").onclick = () => visitHome(true);
$("starsTour").onclick = () => visitHome(true, true);
$("visitHome").onclick = () => visitHome(false);
$("seasons").innerHTML = seasons
  .map(
    (s, i) =>
      '<button class="season"><img loading="lazy" data-src="' +
      asset(i + ".webp") +
      '" alt=""><span>' +
      s +
      "<small>" +
      places[i] +
      " →</small></span></button>",
  )
  .join("");
const showSeasons = new IntersectionObserver(
  (entries, observer) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        const img = entry.target;
        img.src = img.dataset.src;
        observer.unobserve(img);
      }
  },
  { rootMargin: "180px" },
);
$$(".season img").forEach((img) => showSeasons.observe(img));
$$(".season").forEach(
  (b, i) =>
    (b.onclick = () => {
      startGame(window.story);
      for (let n = 0; n < i * 2; n++) state.opened.add(n);
      enter(i, false, false);
      testing = "example";
    }),
);
$("box").onclick = () => {
  const open = $("box").classList.toggle("open");
  $("box").ariaExpanded = open;
  $("box").nextElementSibling.hidden = open;
  $("invite").hidden = !open;
  rustle(1100, 0.4);
};
$("invite").onclick = () => presentGift(window.story, false, true);
const samples = window.exampleGifts;
$("samples").innerHTML = samples
  .map(
    ([title, names, i]) =>
      "<button>" +
      item(i) +
      "<span>" +
      title +
      "<small>" +
      names +
      "</small></span>" +
      icon("arrow") +
      "</button>",
  )
  .join("");
$$("#samples button").forEach(
  (b, i) =>
    (b.onclick = () => {
      $$("#samples button").forEach((el) => {
        el.classList.toggle("active", el === b);
        el.setAttribute("aria-pressed", el === b);
      });
      $("sample").innerHTML = postcard(samples[i][3]);
    }),
);
$("samples").firstElementChild.click();
// Shared by the editor and the allowlist used when sharing a gift.
const personalLimits = { nickname: 32, quality: 220, gratitude: 300, secret: 220, surprise: 320, dua: 500 };
const voiceScenes = ["intro", "middle", "final"].map((id) => {
  const suffix = id[0].toUpperCase() + id.slice(1);
  return {
    field: id + "Audio",
    file: id + "Voice",
    notice: id + "Notice",
    record: "record" + suffix,
    erase: "erase" + suffix,
    player: "preview" + suffix,
  };
});
function freshGift() {
  const d = {
    look: Couple.initial(),
    husband: "",
    wife: "",
    to: "wife",
    theme: 0,
    homeName: "",
    garden: 0,
    seal: 0,
    cat: true,
    seasonal: true,
    future: "",
    ...Object.fromEntries(Object.keys(personalLimits).map((id) => [id, ""])),
    gentle: false,
    ...Object.fromEntries(voiceScenes.map((scene) => [scene.field, ""])),
    step: 0,
    slot: 0,
  };
  const { intro, letter, memories } = Letters.build(d);
  return { ...d, intro, letter, memories };
}
const draft = freshGift();
let slot = 0;
const editor = $("editor");
const storyFields = { headline: "title", day: "date", caption: "caption" };
const personal = ["husband", "wife", "intro", "letter", "future", "homeName", ...Object.keys(personalLimits)];
const noteUndo = new Map();
function setCopy(update) {
  const before = Letters.build(draft);
  Object.assign(draft, update);
  if (draft.theme >= 6) draft.theme = draft.to === "wife" ? 7 : 6;
  const after = Letters.build(draft);
  for (const key of ["intro", "letter"])
    if (!draft[key].trim() || draft[key] === before[key]) {
      draft[key] = $(key).value = after[key];
    }
  draft.memories.forEach((m, i) => {
    for (const key of ["caption", "title"])
      if (m[key] === before.memories[i][key]) m[key] = after.memories[i][key];
  });
  syncSummary();
  selectSlot(slot);
}
function syncSummary() {
  const d = draft;
  $("recipient").value = d.to;
  $$("[data-to]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.to === d.to));
  $("theme").replaceChildren(
    ...Letters.labels
      .map((v, i) => new Option(v, i))
      .filter((o) => o.value < 6 || +o.value === (d.to === "wife" ? 7 : 6)),
  );
  $("theme").value = d.theme;
  $("openerSample").textContent = d.intro;
  syncAddress();
  $("themeTitle").textContent = Letters.labels[d.theme];
  $("introExcerpt").textContent = d.intro;
  $("pairLabel").textContent = [d.husband || "Он", d.wife || "Она"].join(" и ");
  $("summaryNames").textContent =
    d.husband + " и " + d.wife + " · " + (d.to === "wife" ? "Подарок жене" : "Подарок мужу");
  $("homeView").dataset.seal = d.seal;
}
function syncAddress() {
  const address = draft.nickname.trim() || draft[draft.to];
  $("introName").textContent = address + ", это для тебя";
  $("introSample").textContent =
    "«" + address + ", у тебя есть минутка? Пойдём со мной. Я хочу кое-что тебе показать».";
  $("middleSample").textContent =
    "«Знаешь, " +
    address +
    ", иногда мне достаточно услышать твой голос, и уже становится легче. Спасибо, что ты рядом».";
}
function countPersonalDetails() {
  const filled =
    Object.keys(personalLimits).filter((key) => draft[key].trim()).length +
    Number(draft.gentle) +
    Number(!!draft.introAudio) +
    Number(!!draft.middleAudio);
  $("personalCount").hidden = !filled;
  $("personalCount").textContent = filled ? "Добавлено " + filled : "";
}
function showPersonalTab(id) {
  if (id === "personalWords") pauseEditorAudio();
  for (const button of $$("#personalChoice button")) {
    const target = button.getAttribute("aria-controls");
    const selected = target === id;
    $(target).hidden = !selected;
    button.setAttribute("aria-pressed", selected);
  }
}
for (const button of $$("#personalChoice button")) {
  button.onclick = () => showPersonalTab(button.getAttribute("aria-controls"));
}
function showTip(button, visible) {
  button.setAttribute("aria-expanded", visible);
  button.textContent = visible ? "Скрыть подсказку" : "Подсказать слова";
  $(button.getAttribute("aria-controls")).hidden = !visible;
}
for (const button of $$("#personalPanel .voiceTip")) {
  button.onclick = () => showTip(button, button.getAttribute("aria-expanded") !== "true");
}
$("toFinalVoice").onclick = () => {
  pauseEditorAudio();
  $("lettersPanel").open = true;
  $("recordFinal").focus({ preventScroll: true });
  $("recordFinal").scrollIntoView({ block: "center" });
};
function prepare() {
  noteUndo.clear();
  for (const id of personal) {
    if (id in personalLimits) {
      $(id).maxLength = personalLimits[id];
      if (typeof draft[id] !== "string") draft[id] = "";
    }
    $(id).value = draft[id];
    $(id).oninput = () => {
      if (id === "husband" || id === "wife") setCopy({ [id]: $(id).value });
      else {
        draft[id] = $(id).value;
        if (id === "intro") syncSummary();
        if (id === "homeName") renderHomes();
        if (id in personalLimits) {
          if (id === "nickname") syncAddress();
          if (id === "surprise") checkNote();
          countPersonalDetails();
        }
      }
    };
  }
  for (const id of ["garden", "seal"]) {
    $(id).selectedIndex = draft[id];
    $(id).onchange = () => {
      draft[id] = $(id).selectedIndex;
      syncSummary();
      renderHomes();
      saveDraft();
    };
  }
  $("gentle").checked = draft.gentle === true;
  $("gentle").oninput = () => {
    draft.gentle = $("gentle").checked;
    renderHomes();
    countPersonalDetails();
  };
  showPersonalTab("personalWords");
  for (const button of $$("#personalPanel .voiceTip")) showTip(button, false);
  const peek = $("showSurprise");
  const checkNote = () => (peek.hidden = !$("surprise").value.trim());
  checkNote();
  peek.onclick = () => {
    if (mediaBusy) return;
    editor.close();
    extraNote(() => {
      closePanel();
      editor.showModal();
    }, draft);
  };
  $("seasonal").checked = draft.seasonal !== false;
  $("seasonal").oninput = () => {
    draft.seasonal = $("seasonal").checked;
    syncSummary();
    syncGallery();
  };
  $("cat").checked = draft.cat;
  $("cat").onchange = () => {
    draft.cat = $("cat").checked;
    renderHomes();
    saveDraft();
  };
  $$("[data-to]").forEach(
    (b) =>
      (b.onclick = () => {
        setCopy({ to: b.dataset.to });
        saveDraft();
      }),
  );
  $("theme").onchange = () => {
    setCopy({ theme: +$("theme").value });
    saveDraft();
  };
  $("recipient").onchange = () => setCopy({ to: $("recipient").value });
  for (const [id, key] of Object.entries(storyFields))
    $(id).oninput = () => {
      draft.memories[slot][key] = $(id).value;
      preview();
    };
  $("slots").innerHTML = prizes
    .map(
      (s, i) =>
        '<button type="button" aria-label="' +
        seasons[i >> 1] +
        " " +
        ((i % 2) + 1) +
        '">' +
        item(i) +
        "</button>",
    )
    .join("");
  $$("#slots button").forEach((b, i) => (b.onclick = () => selectSlot(i)));
  $("illustrations").innerHTML = Array.from(
    { length: 9 },
    (_, i) =>
      '<button type="button" aria-label="Иллюстрация ' +
      (i + 1) +
      '"><img loading="lazy" src="' +
      asset("card" + i + ".webp") +
      '" alt=""></button>',
  ).join("");
  $$("#illustrations button").forEach(
    (b, i) =>
      (b.onclick = () => {
        const m = draft.memories[slot];
        if (m.photo && !confirm("Заменить ваше фото иллюстрацией?")) return;
        delete m.photo;
        m.card = i;
        preview();
        saveDraft();
      }),
  );
  syncSummary();
  selectSlot(Number.isInteger(draft.slot) && draft.slot >= 0 && draft.slot < 8 ? draft.slot : 0);
  for (const scene of voiceScenes) {
    $(scene.notice).textContent = "";
    scenePlayer(scene);
  }
}
function scenePlayer(scene) {
  const audio = draft[scene.field];
  const el = $(scene.player);
  el.pause();
  el.hidden = $(scene.erase).hidden = !audio;
  el.preload = "none";
  if (audio) el.src = audio;
  else {
    el.removeAttribute("src");
    el.load();
  }
  $(scene.record).textContent = audio ? "Перезаписать" : "Записать голос";
  countPersonalDetails();
}
function pauseEditorAudio(except) {
  for (const player of $$("#editor audio")) if (player !== except) player.pause();
}
editor.addEventListener(
  "play",
  (event) => {
    if (event.target.tagName !== "AUDIO") return;
    if (mediaBusy) event.target.pause();
    else pauseEditorAudio(event.target);
  },
  true,
);
function editNote(change) {
  const { title, caption } = draft.memories[slot];
  noteUndo.set(slot, { title, caption });
  Object.assign(draft.memories[slot], change);
  selectSlot(slot);
  saveDraft();
}
$("another").onclick = () => {
  const { title, caption } = Letters.another(draft, slot);
  editNote({ title, caption });
};
$("undoNote").onclick = () => {
  Object.assign(draft.memories[slot], noteUndo.get(slot));
  noteUndo.delete(slot);
  selectSlot(slot);
  saveDraft();
};
let savedLetter;
$("newLetter").onclick = () => {
  if (!savedLetter) {
    savedLetter = draft.letter;
    const name = draft[draft.to];
    const sign = draft.to === "wife" ? "Твой " + draft.husband : "Твоя " + draft.wife;
    draft.letter =
      name +
      ", мне хочется, чтобы ты иногда возвращал" +
      (draft.to === "wife" ? "ась" : "ся") +
      " сюда. Особенно в те дни, когда у нас мало времени друг на друга.\n\nВот наша скамейка. Садись поближе. Расскажи, как прошёл твой день, а я пока побуду рядом и послушаю.\n\n" +
      sign;
    $("newLetter").textContent = "Вернуть мой текст";
  } else {
    draft.letter = savedLetter;
    savedLetter = null;
    $("newLetter").textContent = "Подобрать другой текст";
  }
  $("letter").value = draft.letter;
  saveDraft();
};
function selectSlot(i) {
  slot = draft.slot = i;
  $("counter").textContent = "Открытка " + (i + 1) + " из 8";
  $$("#slots button").forEach((b, n) => {
    b.classList.toggle("active", i === n);
    b.setAttribute("aria-pressed", i === n);
  });
  for (const [id, key] of Object.entries(storyFields)) $(id).value = draft.memories[i][key];
  $("error").textContent = "";
  preview();
}
function preview() {
  const m = draft.memories[slot];
  $("undoNote").hidden = !noteUndo.has(slot);
  $$("#illustrations button").forEach((b, i) => b.setAttribute("aria-pressed", !m.photo && m.card === i));
  $("preview").innerHTML =
    '<div class="tag">' +
    seasons[slot >> 1] +
    " · " +
    ((slot % 2) + 1) +
    " / 2</div>" +
    postcard(m) +
    (m.audio ? "<audio controls></audio>" : "");
  if (m.audio) $("preview").querySelector("audio").src = m.audio;
  $("clearMedia").hidden = !m.photo;
  $("eraseVoice").hidden = !m.audio;
  if (!$("record").classList.contains("live"))
    $("record").textContent = m.audio ? "Перезаписать" : "Записать голос";
}
$("clearMedia").onclick = () => {
  const m = draft.memories[slot];
  delete m.photo;
  saveDraft();
  preview();
};
// Keep the target card while the recorder or a file read is in flight.
function voiceDestination(scene) {
  const card = draft.memories[slot];
  const button = $(scene?.record || "record");
  const notice = $(scene?.notice || "error");
  return {
    button,
    notice,
    store(audio) {
      if (scene) {
        draft[scene.field] = audio;
        scenePlayer(scene);
      } else {
        card.audio = audio;
        preview();
      }
    },
  };
}
function readAudio(file) {
  return new Promise((ok, no) => {
    const mime = file.type.split(";")[0].trim();
    if (!file.size || file.size > 10 * 1024 * 1024 || !/^audio\/[a-z\d.+-]+$/i.test(mime))
      return no(Error("Выберите аудиофайл до 10 МБ."));
    const reader = new FileReader();
    reader.onload = () => {
      const probe = new Audio();
      probe.preload = "metadata";
      const fail = () => no(Error("Не удалось открыть запись. Попробуйте MP3."));
      // A stalled media decoder must not leave the editor locked.
      const timeout = setTimeout(fail, 15000);
      probe.onloadedmetadata = () => {
        clearTimeout(timeout);
        ok(reader.result);
      };
      probe.onerror = () => {
        clearTimeout(timeout);
        fail();
      };
      probe.src = reader.result;
    };
    reader.onerror = () => no(Error("Ошибка чтения аудио."));
    reader.readAsDataURL(file.slice(0, file.size, mime));
  });
}
for (const id of ["photo", "voice", ...voiceScenes.map((scene) => scene.file)])
  $(id).onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || mediaBusy) return;
    const target = voiceDestination(voiceScenes.find((scene) => scene.file === id));
    const { notice } = target,
      card = draft.memories[slot];
    notice.textContent = "Загружаем…";
    pauseEditorAudio();
    lockMedia(true);
    try {
      if (id === "photo") {
        card.photo = (await readPhoto(file)).src;
        preview();
      } else target.store(await readAudio(file));
      saveDraft();
      notice.textContent = "";
    } catch (err) {
      notice.textContent = err.message;
    } finally {
      lockMedia(false);
    }
  };
function check() {
  if (mediaBusy || !validNames() || !validCards()) return false;
  if (!draft.letter.trim()) {
    $("lettersPanel").open = true;
    $("letter").value = "";
    $("letter").reportValidity();
    return false;
  }
  return $("form").reportValidity();
}
$$("[data-edit]").forEach((b) => (b.onclick = () => openWizard()));
$("edClose").onclick = () => editor.close();
$("test").onclick = () => {
  if (check()) {
    editor.close();
    presentGift(draft, true);
  }
};
prepare();
// The export template is loaded on demand, even on file:// without fetch.
async function exportGift() {
  if (!window.template)
    await new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = "gift-template.js?v=4.1";
      s.onload = ok;
      s.onerror = no;
      document.body.append(s);
    });
  const content = JSON.stringify(cleanStory(draft, true)).replace(/</g, "\\u003c");
  const html = window.template.replace(
    "/*STORY*/",
    () => 'window.giftId="' + Date.now() + '";window.story=' + content + ";",
  );
  const blob = new Blob([html], { type: "text/html;charset=UTF-8" }),
    url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Наш маленький мир.html";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return (blob.size / 1048576).toFixed(1);
}
$("form").onsubmit = async (e) => {
  e.preventDefault();
  if (stepIndex < 3) return advance();
  if (!check()) return;
  $("feedback").textContent = "Собираем подарок…";
  $("save").disabled = true;
  try {
    const size = await exportGift();
    $("feedback").textContent = "Игра собрана (" + size + " МБ). Откройте скачанный HTML в браузере.";
  } catch {
    $("feedback").textContent =
      "Не удалось собрать подарок. Убедитесь, что рядом с сайтом есть gift-template.js.";
  } finally {
    $("save").disabled = false;
  }
};
