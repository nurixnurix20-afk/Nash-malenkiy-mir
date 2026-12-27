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
$("seasons").innerHTML = seasons
  .map(
    (s, i) =>
      '<button class="season"><img loading="lazy" src="' +
      asset(i + ".webp") +
      '" alt=""><span>' +
      s +
      "<small>" +
      places[i] +
      " →</small></span></button>",
  )
  .join("");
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
  $("box").nextElementSibling.textContent = open ? "Откройте игру вместе" : "Нажмите на подарок";
  rustle(1100, 0.4);
};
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
actors.decode().then(() => $("samples").firstElementChild.click());
const draft = JSON.parse(JSON.stringify(window.story));
let slot = 0;
const editor = $("editor");
const storyFields = { headline: "title", day: "date", caption: "caption" };
function prepare() {
  ["husband", "wife", "letter"].forEach((id) => {
    $(id).value = draft[id];
    $(id).oninput = () => {
      if (id !== "letter" && draft.letter === defaultLetter) {
        const people = { ...draft, [id]: $(id).value };
        defaultLetter = defaultLetterFor(people);
        draft.letter = $("letter").value = defaultLetter;
      }
      draft[id] = $(id).value;
    };
  });
  $("recipient").value = draft.to;
  $("recipient").onchange = () => {
    const current = draft.to;
    draft.to = $("recipient").value;
    if ($("letter").value === window.story.letter || $("letter").value === defaultLetter) {
      defaultLetter = defaultLetterFor(draft);
      draft.letter = $("letter").value = defaultLetter;
    }
    draft.memories.forEach((m, i) => {
      const alt = window.toHusband[i];
      if (m.caption === (current === "wife" ? window.story.memories[i].caption : alt))
        m.caption = draft.to === "wife" ? window.story.memories[i].caption : alt;
    });
    selectSlot(slot);
  };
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
  selectSlot(0);
}
function defaultLetterFor(d) {
  return d.to === "husband"
    ? window.forHusband(d)
    : window.story.letter
        .replace(window.story.wife, () => d.wife)
        .replace(window.story.husband, () => d.husband);
}
let defaultLetter = window.story.letter;
function selectSlot(i) {
  slot = i;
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
  $("preview").innerHTML =
    '<div class="tag">' +
    seasons[slot >> 1] +
    " · " +
    ((slot % 2) + 1) +
    " / 2</div>" +
    postcard(m) +
    (m.audio ? "<audio controls></audio>" : "");
  if (m.audio) $("preview").querySelector("audio").src = m.audio;
  $("clearMedia").hidden = !m.audio && !m.photo;
}
$("clearMedia").onclick = () => {
  const m = draft.memories[slot];
  delete m.audio;
  delete m.photo;
  preview();
};
function readAudio(file) {
  return new Promise((ok, no) => {
    if (file.size > 10 * 1024 * 1024 || !file.type.startsWith("audio/"))
      return no(Error("Выберите аудиофайл до 10 МБ."));
    const reader = new FileReader();
    reader.onload = () => {
      const a = new Audio();
      a.onloadedmetadata = () => ok(reader.result);
      a.onerror = () => no(Error("Не удалось открыть запись. Попробуйте MP3."));
      a.src = reader.result;
    };
    reader.onerror = () => no(Error("Ошибка чтения аудио."));
    reader.readAsDataURL(file);
  });
}
for (const id of ["photo", "voice"])
  $(id).onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const m = draft.memories[slot];
    $("error").textContent = "Загружаем…";
    $("test").disabled = $("save").disabled = true;
    try {
      if (id === "photo") m.photo = (await readPhoto(file)).src;
      else m.audio = await readAudio(file);
      $("error").textContent = "";
      preview();
    } catch (err) {
      $("error").textContent = err.message;
    } finally {
      $(id).value = "";
      $("test").disabled = $("save").disabled = false;
    }
  };
function check() {
  for (const id of ["husband", "wife", "letter"]) {
    if (!$(id).value.trim()) {
      $(id).value = "";
      $(id).reportValidity();
      return false;
    }
  }
  const missing = draft.memories.findIndex((m) => !m.date || !m.caption.trim() || !m.title.trim());
  if (missing >= 0) {
    selectSlot(missing);
    $("headline").focus();
    $("error").textContent = "Заполните дату, заголовок и подпись.";
    return false;
  }
  return $("form").reportValidity();
}
$$("[data-edit]").forEach(
  (b) =>
    (b.onclick = () => {
      editor.showModal();
      editor.scrollTop = 0;
      preview();
    }),
);
$("edClose").onclick = () => editor.close();
$("test").onclick = () => {
  if (check()) {
    editor.close();
    startGame(draft);
  }
};
prepare();
// The export template is loaded on demand, even on file:// without fetch.
async function exportGift() {
  if (!window.template)
    await new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = "gift-template.js";
      s.onload = ok;
      s.onerror = no;
      document.body.append(s);
    });
  const content = JSON.stringify(draft).replace(/</g, "\\u003c");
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
