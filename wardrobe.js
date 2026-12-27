"use strict";
const steps = ["Имена", "Образы", "Открытки", "Письмо"];
const pages = $$(".wizardPage");
let stepIndex = 0,
  closetTab = 0,
  modelWalking = false,
  demoLook = 0;
const demoPair = Couple.initial();
function choice(label, fn) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.onclick = fn;
  return b;
}
function showStep(i) {
  stepIndex = i;
  pages.forEach((p, n) => (p.hidden = n !== i));
  $$("#steps button").forEach((b, n) => {
    b.classList.toggle("done", n < i);
    if (n === i) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  $("progressLabel").textContent = "Шаг " + (i + 1) + " из 4";
  $("prevStep").hidden = i === 0;
  $("nextStep").hidden = i === 3;
  $("nextStep").textContent = ["Выбрать образы →", "К открыткам →", "К письму →", ""][i];
  $("preview").querySelector("audio")?.pause();
  $("summaryNames").textContent =
    draft.husband + " и " + draft.wife + " · " + (draft.to === "wife" ? "Подарок жене" : "Подарок мужу");
  if (i === 1) syncCloset();
  if (i === 2) preview();
  editor.scrollTop = 0;
  if (editor.open) {
    const title = pages[i].querySelector("h2");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}
function openWizard() {
  editor.showModal();
  showStep(stepIndex);
}
function validNames() {
  for (const id of ["husband", "wife"]) {
    if (!$(id).value.trim()) {
      if (stepIndex !== 0) showStep(0);
      $(id).value = "";
      $(id).reportValidity();
      return false;
    }
  }
  return true;
}
function validCards() {
  const missing = draft.memories.findIndex(
    (m) => !m.date || m.date.length !== 10 || !m.title.trim() || !m.caption.trim(),
  );
  if (missing < 0) return true;
  showStep(2);
  selectSlot(missing);
  $("error").textContent = "Заполните дату, заголовок и подпись или верните готовую открытку.";
  const m = draft.memories[missing];
  $(!m.title.trim() ? "headline" : !m.caption.trim() ? "caption" : "day").focus();
  return false;
}
function advance(i = stepIndex + 1) {
  if (mediaBusy || i >= 4) return;
  if (i > stepIndex && (!validNames() || (i === 3 && !validCards()))) return;
  showStep(i);
}
steps.forEach((name, i) => $("steps").append(choice(name, () => advance(i))));
$("nextStep").onclick = () => advance();
$("prevStep").onclick = () => showStep(stepIndex - 1);
$("restoreCard").onclick = () => {
  if (!confirm("Вернуть готовый текст и дату этой открытки? Фото и голос сохранятся.")) return;
  Object.assign(draft.memories[slot], freshGift().memories[slot]);
  selectSlot(slot);
  saveDraft();
};

function previewLook(index) {
  demoLook = (index + Couple.outfits.length) % Couple.outfits.length;
  Couple.apply(demoPair, demoLook);
  $("lookName").textContent = Couple.outfits[demoLook][0];
  $$("#lookDots button").forEach((b, i) => b.setAttribute("aria-pressed", i === demoLook));
}
Couple.outfits.forEach(([name], i) => {
  const dot = choice("", () => previewLook(i));
  dot.setAttribute("aria-label", name);
  $("lookDots").append(dot);
});
previewLook(0);
$("lookPrev").onclick = () => previewLook(demoLook - 1);
$("lookNext").onclick = () => previewLook(demoLook + 1);
$("useLook").onclick = () => {
  Couple.apply(draft.look, demoLook);
  closetTab = 0;
  saveDraft();
  stepIndex = 0;
  openWizard();
};
$("tryWalk").onclick = () => {
  modelWalking = !modelWalking;
  $("tryWalk").textContent = modelWalking ? "Остановиться" : "Пройтись";
  $("tryWalk").setAttribute("aria-pressed", modelWalking);
};
$$("#closetTabs button").forEach(
  (b, i) =>
    (b.onclick = () => {
      closetTab = i;
      syncCloset();
    }),
);
function markSelection() {
  const selection = Couple.selected(draft.look);
  $("lookCaption").textContent = selection < 0 ? "Свой образ" : Couple.outfits[selection][0];
  $$("#options button").forEach((b) => {
    const v = closetTab ? draft.look[closetTab - 1][+b.dataset.field] : selection;
    b.setAttribute("aria-pressed", v === +b.dataset.value);
  });
}
function syncCloset() {
  $$("#closetTabs button").forEach((b, i) => b.setAttribute("aria-pressed", i === closetTab));
  const options = $("options");
  options.replaceChildren();
  options.scrollTop = 0;
  options.classList.toggle("sets", closetTab === 0);
  if (closetTab === 0) {
    const list = document.createElement("div");
    list.className = "presets";
    Couple.outfits.forEach(([name, man, woman], i) => {
      const b = choice(name, () => {
        Couple.apply(draft.look, i);
        markSelection();
        saveDraft();
      });
      const swatch = document.createElement("span");
      swatch.className = "duo";
      const palette = Couple.fields[0][1][2];
      swatch.style.background =
        "linear-gradient(120deg," + palette[man[1]] + " 49%," + palette[woman[3]] + " 50%)";
      b.prepend(swatch);
      b.dataset.value = i;
      list.append(b);
    });
    options.append(list);
  } else {
    const who = closetTab - 1;
    Couple.fields[who].forEach(([name, choices, palette], j) => {
      const row = document.createElement("fieldset");
      const label = document.createElement("legend");
      label.textContent = name;
      row.append(label);
      choices.forEach((title, i) => {
        const b = choice(palette ? "" : title, () => {
          draft.look[who][j] = i;
          markSelection();
          saveDraft();
        });
        if (palette) {
          b.className = "swatch";
          b.style.backgroundColor = palette[i];
          b.title = title;
          b.setAttribute("aria-label", title);
        }
        b.dataset.field = j;
        b.dataset.value = i;
        row.append(b);
      });
      options.append(row);
    });
  }
  markSelection();
}

// Draw on the same pixel grid as the game. The background keeps its aspect ratio.
function portraitScene(canvas, pair, i, t, walking = false) {
  const c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  const scene = Couple.outfits[i]?.[3] ?? 0,
    im = scenes[scene];
  const road = [0.835, 0.85, 0.803, 0.799, 0.78, 0.78][scene];
  const scale = Math.max(w / 832, h / 466);
  const W = 832 * scale,
    H = 466 * scale;
  const y = Math.min(h * 0.865, road * H);
  if (im.naturalWidth) c.drawImage(im, (w - W) / 2, y - road * H, W, H);
  else {
    c.fillStyle = "#f1bc96";
    c.fillRect(0, 0, w, h);
  }
  const x = w / 2,
    s = h * 0.61;
  const glint = c.createRadialGradient(x, y - s * 0.65, 0, x, y - s * 0.65, s * 0.74);
  glint.addColorStop(0, "#fff5cfab");
  glint.addColorStop(1, "#fff5cf00");
  c.fillStyle = glint;
  c.fillRect(0, 0, w, h);
  Couple.together(c, x, y, s, pair, t * 9, walking, 1, t);
  pixelHeart(c, x, y - s * (1.17 + 0.02 * Math.sin(t * 2)), Math.ceil(s / 57));
  for (let j = 0; j < 20; j++) {
    const [a, b, d, f] = dots[j];
    const v = Math.sin(t * 2 + f * 124);
    if (v > 0.2) star(c, a * w, b * h + d * 8 * Math.sin(t), v * 4, "#fffad7");
  }
}
let lastFrame = 0;
function fittingFrame(now) {
  requestAnimationFrame(fittingFrame);
  if (
    state.active ||
    document.hidden ||
    now - lastFrame < 50 ||
    document.body.classList.contains("present") ||
    !$("arrival").hidden
  )
    return;
  lastFrame = now;
  const t = reduceMotion ? 0 : now / 1000;
  if (editor.open) {
    if (stepIndex === 0) portraitScene($("namesArt"), draft.look, Couple.selected(draft.look), t);
    if (stepIndex === 1)
      portraitScene(
        $("lookEditor"),
        draft.look,
        Couple.selected(draft.look),
        modelWalking ? now / 1000 : t,
        modelWalking,
      );
  } else {
    const box = $("lookDemo").getBoundingClientRect();
    if (box.bottom > 0 && box.top < innerHeight) portraitScene($("lookDemo"), demoPair, demoLook, t);
  }
}
requestAnimationFrame(fittingFrame);
let downX;
$("lookDemo").onpointerdown = (e) => {
  downX = e.clientX;
};
$("lookDemo").onpointercancel = () => {
  downX = null;
};
$("lookDemo").onpointerup = (e) => {
  if (downX != null && Math.abs(e.clientX - downX) > 45) previewLook(demoLook + (e.clientX < downX ? 1 : -1));
  downX = null;
};
