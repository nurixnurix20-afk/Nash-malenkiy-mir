"use strict";

// A separate visit never edits the album or resets the walk that opened it.
const Quiet = (() => {
  const places = [
    ["В цветущем саду", "0.webp", 0, 0.43, "Коснитесь цветущей ветки"],
    ["У маяка", "1.webp", 1, 0.603, "Коснитесь маяка или воды"],
    ["Под дождём", "2.webp", 2, 0.77, "Коснитесь фонаря у кафе"],
    ["Среди снегов", "3.webp", 3, 0.46, "Коснитесь неба над горами"],
    ["На рассвете", "terrace.webp", 0, 0.51, "Коснитесь озера у перил"],
    ["На закате", "pier.webp", 1, 0.44, "Коснитесь воды, чтобы пустить кораблик"],
    ["У окна", "room.webp", 5, 0.5, "Нажмите на экран, чтобы вернуть кнопки"],
    ["Наш сад", "home.webp", 4, 0.5, "Коснитесь дорожки, чтобы прогуляться"],
  ];
  const decks = new Map();
  let visit = null,
    timer,
    toast,
    stage = null,
    request = 0,
    beginAt = 0,
    settled = 0,
    sat = false,
    approach = false,
    boat,
    ring,
    place = 4;
  const ui = $("quietUI"),
    hint = $("quietHint"),
    audio = $("quietAudio");
  const isRoom = () => place === 6;
  const hasBench = () => ![1, 2, 6].includes(place);
  const deck = () => place === 4 || place === 5;
  function placeImage(i) {
    if (i === 6) return Hearth.prepare();
    if (i === 5) return Director.warmPier();
    if (i < 4) return scenes[i];
    if (i === 7) return scenes[world.width / world.height < 0.88 ? 6 : 5];
    if (!decks.has(i)) decks.set(i, pic(places[i][1]));
    return decks.get(i);
  }
  function hide() {
    if (!visit || panel.open || !$("quietPlayer").hidden) return;
    ui.classList.add("asleep");
  }
  function wake() {
    if (!visit) return;
    ui.classList.remove("asleep");
    clearTimeout(timer);
    if (!reduceMotion && stage?.ready && !visit.keyboard) timer = setTimeout(hide, 8000);
  }
  function tip(message) {
    clearTimeout(toast);
    hint.textContent = message;
    hint.hidden = !message;
    if (message) toast = setTimeout(() => (hint.hidden = true), 4400);
  }
  function open(i = 4, example = false) {
    if (visit || !state.active || (!example && state.opened.size !== 8)) return;
    closePanel();
    stop();
    visit = {
      example,
      chapter: state.chapter,
      pos: state.pos,
      camera,
      facing: state.facing,
      garden: state.garden,
      room: state.room,
      returnLabel: state.room ? Hearth.returnLabel : null,
    };
    if (state.room) Hearth.leave(false);
    if (example) state.opened = new Set([0, 1, 2, 3, 4, 5, 6, 7]);
    game.classList.add("resting");
    ui.hidden = false;
    $("quietBack").focus({ preventScroll: true });
    $("quietListen").hidden = !voices().length;
    $("quietBack").setAttribute("aria-label", example ? "Вернуться к сайту" : "Вернуться в игру");
    select(i);
  }
  function close(restore = true) {
    if (!visit) return;
    const back = visit;
    visit = null;
    request++;
    clearTimeout(timer);
    clearTimeout(toast);
    stopListening();
    stage = boat = ring = null;
    ui.hidden = true;
    game.classList.remove("resting");
    stop();
    if (!restore) return;
    if (back.example) {
      exitGame();
      $("quietTour")?.focus({ preventScroll: true });
      return;
    }
    enter(back.chapter, back.garden, false);
    camera = back.camera;
    state.pos = back.pos;
    state.facing = back.facing;
    if (back.room) Hearth.open(back.returnLabel);
    else $("go").focus({ preventScroll: true });
  }
  async function select(i) {
    const token = ++request;
    if (panel.open) closePanel();
    stopListening();
    stop();
    Nature.reset();
    Companion.reset();
    PathEffects.clear();
    state.chapter = places[i][2] % 4;
    state.garden = i === 7;
    place = i;
    state.pos = camera = places[i][3];
    state.walkPhase = Math.PI / 2;
    state.facing = 1;
    sat = hasBench();
    approach = false;
    boat = ring = null;
    pendingBackdrop = null;
    worldLoad.hidden = true;
    stage = { ready: false, background: placeImage(i) };
    ui.classList.add("loading");
    ui.querySelector("#placesButton span").textContent = places[i][0];
    ui.querySelector("#placesButton").setAttribute("aria-label", places[i][0] + ". Сменить место");
    $("quietAct").hidden = !hasBench();
    $("quietPhoto").disabled = true;
    labelSeat();
    tip("Открываем пейзаж…");
    wake();
    lastBackdrop = 0;
    try {
      await stage.background.decode();
      if (!visit || token !== request) return;
      if (isRoom()) Hearth.rest();
      stage.ready = true;
      beginAt = settled = sceneAt = growAt = performance.now();
      lastBackdrop = 0;
      ambience();
      ui.classList.remove("loading");
      drawWorld(reduceMotion ? 1 : beginAt / 1000);
      $("quietPhoto").disabled = false;
      tip(places[i][4]);
      wake();
    } catch {
      if (!visit || token !== request) return;
      decks.delete(i);
      if (stage.background && !stage.background.naturalWidth) {
        // Retry on a subsequent visit, including cached Images managed by the main walk.
        stage.background.src = stage.background.src;
        if (i < 4 || i === 7) prepareScene(stage.background);
      }
      clearTimeout(toast);
      hint.hidden = false;
      hint.textContent = "Пейзаж не загрузился. Выберите другое место или повторите попытку.";
    }
  }
  function picker() {
    wake();
    const available = places
      .map(
        ([name, src], i) =>
          '<button data-spot="' +
          i +
          '" aria-pressed="' +
          (place === i) +
          '"><img alt="" src="' +
          asset(src) +
          '"><span>' +
          name +
          "</span></button>",
      )
      .join("");
    show(
      '<div class="tag">Просто побыть вдвоём</div><h3>Куда пойдём?</h3><div id="spots">' + available + "</div>",
      () => {
        closePanel();
        wake();
      },
      "spotsDialog",
    );
    $$("[data-spot]").forEach((b, i) => (b.onclick = () => select(i)));
  }
  function labelSeat() {
    $("quietAct").textContent = sat ? "Пройтись" : approach ? "Остановиться" : "На скамейку";
  }
  function seat() {
    if (!stage?.ready || !hasBench()) return;
    stop();
    if (sat || approach) {
      sat = false;
      approach = false;
    } else {
      approach = true;
      state.target = places[place][3];
    }
    labelSeat();
    wake();
  }
  function stand() {
    sat = approach = false;
    labelSeat();
  }
  function posture(c, v, now) {
    if (!hasBench()) return null;
    const bx = places[place][3] * v.W - v.offset;
    if (approach && !state.walking && state.target == null && Math.abs(state.pos - places[place][3]) < 0.001) {
      sat = true;
      approach = false;
      settled = now;
      labelSeat();
    }
    if (!sat || state.walking) {
      if (bx > -v.size && bx < v.w + v.size) Couple.bench(c, bx, v.y, v.size, place === 4);
      return null;
    }
    const age = now - settled;
    return {
      pose: "sit",
      sitProgress: reduceMotion ? 1 : clamp(age / 700, 0, 1),
      gesture: data.gentle ? "" : "lean",
      away: place === 4,
      progress: reduceMotion ? 1 : clamp((age - 490) / 1450, 0, 1),
    };
  }
  // Lake highlights stay attached to the sunrise or sunset in landscape and portrait.
  function water(c, v, t, dawn, at) {
    const { W, H, top, offset } = v;
    const sun = (dawn ? 0.56 : 0.5) * W - offset,
      lineY = top + H * (dawn ? 0.493 : 0.516);
    c.save();
    const px = H / 680;
    for (let n = 0; n < 63; n++) {
      const [a, b, d, f] = dots[n],
        u = Math.sin(t * (0.95 + 1.6 * d) + 29 * f);
      if (u < 0) continue;
      const x = sun + W * ((a - 0.5) * (0.108 + 0.23 * b) + Math.sin(n + t * d) * 0.008);
      const y = lineY + H * b * (dawn ? 0.097 : 0.22);
      c.globalAlpha = u * 0.76;
      rect(c, x, y, px * (3 + 11 * f) * u, Math.max(1, px), "#fff5b4");
    }
    if (dawn) {
      for (const ax of [0.095, 0.906]) glow(c, ax * W - offset, top + H * 0.212, H * 0.07, "#ffca6738");
      for (let j = 0; j < 21; j++) {
        const [a, b, d, f] = dots[j];
        const dy = (b + t * 0.055 * (1 + d)) % 1;
        c.globalAlpha = 0.6 * Math.sin(Math.PI * dy);
        pixelOval(
          c,
          (a + Math.sin(dy * 6 + d * 3) * 0.045) * W - offset,
          top + H * dy,
          px * 3,
          px * 1.6,
          f > 0.6 ? "#ffd7fd" : "#ffe9c9",
        );
      }
    } else {
      const lx = 0.887 * W - offset;
      glow(c, lx, top + H * 0.25, H * (0.05 + 0.016 * Math.sin(t * 1.4)), "#ffdf96bf");
    }
    if (ring && at - ring.at < 1700) {
      const k = clamp((at - ring.at) / 1700, 0, 1);
      for (let m = 0; m < 3; m++) {
        const f = k - m * 0.15;
        if (f <= 0) continue;
        c.globalAlpha = (1 - k) * 0.9;
        c.beginPath();
        c.ellipse(ring.u * W - offset, top + ring.v * H, H * 0.088 * f, H * 0.018 * f, 0, 0, Math.PI * 2);
        c.strokeStyle = "#fff6c1";
        c.lineWidth = px * 1.5;
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    if (!dawn && boat) {
      const k = reduceMotion ? 0.43 : clamp((at - boat.at) / 17500, 0, 1);
      c.globalAlpha = clamp((1 - k) * 4, 0, 1);
      drawItem(
        c,
        3,
        W * (boat.u + boat.side * 0.052 * k) - offset,
        top + H * lerp(boat.v, 0.532, k) + px * Math.sin(t * 2),
        H * (0.094 - 0.07 * k),
      );
    }
    c.restore();
  }
  function frame(c, t, now) {
    if (!stage?.ready) return true;
    if (isRoom()) {
      Hearth.draw(c, world.width, world.height, t, now);
      return true;
    }
    if (!deck()) return false;
    const v = view();
    c.drawImage(stage.background, -v.offset, v.top, v.W, v.H);
    water(c, v, t, place === 4, now);
    const x = clamp(state.pos * v.W - v.offset, v.size * 0.51, v.w - v.size * 0.51);
    const sitting = posture(c, v, now);
    Couple.together(c, x, v.y, v.size, data.look, state.walkPhase, state.walking, state.facing, t, {
      motion: !reduceMotion,
      scene: place === 4 ? 4 : 1,
      light: "sunset",
      seasonal: data.seasonal !== false,
      pose: state.walking ? "walk" : "idle",
      ...sitting,
    });
    return true;
  }
  function viewOf(w, h) {
    const W = Math.max(w, Math.min(w * 3.25, h * 1.778));
    return {
      vertical: false,
      w,
      h,
      W,
      H: h,
      y: h * (place === 4 ? 0.833 : 0.813),
      top: 0,
      offset: clamp(camera * W - w / 2, 0, W - w),
      size: Math.min(h * 0.348, w * 0.52),
    };
  }
  function tap(x, y) {
    if (!visit) return false;
    const asleep = ui.classList.contains("asleep");
    visit.keyboard = false;
    wake();
    if (asleep || !stage?.ready || panel.open || !worldLoad.hidden) return true;
    const v = view();
    if (isRoom()) {
      Hearth.touchCat(x, y);
      return true;
    }
    if (deck() && y < v.h * (place === 4 ? 0.61 : 0.69)) {
      const u = (x + v.offset) / v.W,
        at = performance.now();
      ring = { u, v: place === 4 ? clamp(y / v.H, 0.508, 0.58) : clamp(y / v.H, 0.55, 0.69), at };
      if (place === 5) {
        // Launch to the side of the couple so the silhouette stays clear of their heads.
        const center = state.pos * v.W - v.offset;
        const side = center < v.w * 0.3 ? 1 : center > v.w * 0.7 ? -1 : x < center ? -1 : 1;
        const launch = clamp(
          center + side * Math.max(v.size * 0.64, Math.abs(center - x)),
          v.w * 0.12,
          v.w * 0.88,
        );
        boat = { u: (launch + v.offset) / v.W, side, v: clamp(ring.v, 0.57, 0.67), at };
        ring.u = boat.u;
        ring.v = boat.v;
      }
      rustle(560, 0.29, 0.12);
      return true;
    }
    if (!deck() && (Companion.pet(x, y) || Nature.tap(x, y, v, place === 7 ? 5 : place))) return true;
    if (
      hasBench() &&
      Math.abs((x + v.offset) / v.W - places[place][3]) < (0.295 * v.size) / v.W &&
      y > v.y - v.size * 0.85 &&
      y < v.y + v.size * 0.12
    ) {
      seat();
      return true;
    }
    stop();
    stand();
    state.target = clamp((x + v.offset) / v.W, 0.115, 0.885);
    return true;
  }
  function voices() {
    return [
      ["Приглашение", data.introAudio],
      ...data.memories.map((m, i) => [m.title || seasons[i >> 1], m.audio]),
      ["Закат у моря", data.middleAudio],
      ["Последнее письмо", data.finalAudio],
    ].filter(([, src]) => !!src);
  }
  function stopListening() {
    audio.pause();
    audio.removeAttribute("src");
    $("quietPlayer").hidden = true;
  }
  function listen() {
    const choices = voices();
    const play = ([name, url]) => {
      closePanel();
      audio.src = url;
      audio.setAttribute("aria-label", name);
      $("quietPlayer").hidden = false;
      audio.play().catch(() => {});
      tip(name);
      wake();
    };
    if (choices.length === 1) return play(choices[0]);
    show(
      '<div class="tag">Остаться рядом</div><h3>Твой голос</h3><div id="quietTracks">' +
        choices.map(([name]) => "<button>" + icon("volume") + escapeText(name) + "</button>").join("") +
        "</div>",
      () => {
        closePanel();
        wake();
      },
    );
    $$("#quietTracks button").forEach((b, i) => (b.onclick = () => play(choices[i])));
  }
  function key(e) {
    if (!visit || panel.open) return false;
    visit.keyboard = true;
    wake();
    if (e.code === "Escape") {
      close();
      e.preventDefault();
      return true;
    }
    if (e.target.closest("audio")) return true;
    if (["ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(e.code)) {
      if (!isRoom() && stage?.ready) {
        stand();
        manual(["ArrowLeft", "KeyA"].includes(e.code) ? -1 : 1);
      }
      e.preventDefault();
    } else if (e.code === "Space" && !e.target.closest("#quietUI button")) {
      if (!e.repeat) seat();
      e.preventDefault();
    }
    return true;
  }
  function photo() {
    if (!visit || !stage?.ready) return;
    const id = request;
    const b = $("quietPhoto");
    b.disabled = true;
    world.toBlob((blob) => {
      if (!visit || id !== request) return;
      b.disabled = false;
      if (!blob) return tip("Попробуйте сохранить ещё раз");
      const a = document.createElement("a");
      a.download = places[place][0] + ".png";
      a.href = URL.createObjectURL(blob);
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      tip("Кадр без кнопок · PNG");
      wake();
    });
  }
  function preview(canvas, story) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const art = placeImage(4);
        art
          .decode()
          .then(() => {
            const c = canvas.getContext("2d"),
              w = canvas.width,
              h = canvas.height;
            c.drawImage(art, 0, 0, w, h);
            Couple.together(c, w * 0.456, h * 0.83, h * 0.356, story.look, 0, false, 1, 1, {
              pose: "sit",
              scene: 4,
              light: "sunset",
              gesture: story.gentle ? "" : "lean",
              away: true,
              progress: 1,
            });
          })
          .catch(() => (canvas.hidden = true));
      },
      { rootMargin: "230px" },
    );
    observer.observe(canvas);
  }
  $("quietBack").onclick = () => close();
  $("placesButton").onclick = picker;
  $("quietPhoto").onclick = photo;
  $("quietAct").onclick = seat;
  $("quietListen").onclick = listen;
  $("closeListen").onclick = () => {
    stopListening();
    wake();
  };
  $("quietHide").onclick = hide;
  ui.onpointerdown = () => {
    if (visit) visit.keyboard = false;
    wake();
  };
  ui.onfocusin = wake;
  document.addEventListener(
    "pointermove",
    (e) => {
      if (
        visit &&
        e.pointerType === "mouse" &&
        !panel.open &&
        Math.abs(e.movementX) + Math.abs(e.movementY) > 1
      ) {
        visit.keyboard = false;
        wake();
      }
    },
    { passive: true },
  );
  audio.onerror = () => {
    if (visit && audio.hasAttribute("src")) tip("Не получилось открыть эту запись");
  };
  return {
    open,
    close,
    frame,
    viewOf,
    tap,
    key,
    posture,
    preview,
    get active() {
      return !!visit;
    },
    get room() {
      return !!visit && isRoom();
    },
    get track() {
      return visit ? places[place][2] : null;
    },
    get deck() {
      return !!visit && deck();
    },
  };
})();

function extraNote(back, s = data) {
  show(
    '<div class="tinyGift">' +
      icon("gift") +
      '</div><h3>Ещё один сюрприз</h3><p class="giftMessage">' +
      escapeText(s.surprise) +
      "</p>" +
      action("Вернуться"),
    back,
    "revealNote",
  );
  $("ok").onclick = back;
  rustle(980, 0.42, 0.12);
}
