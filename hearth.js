"use strict";

// Coordinates are fractions of the room illustration, independent of screen size.
const Hearth = (() => {
  const objects = [
    [0.168, 0.21, "Букет"],
    [0.112, 0.305, "Конверт"],
    [0.39, 0.53, "Ракушка"],
    [0.616, 0.521, "Кораблик"],
    [0.144, 0.677, "Осенний лист"],
    [0.856, 0.404, "Шкатулка"],
    [0.825, 0.266, "Фонарь"],
    [0.811, 0.566, "Ключ"],
  ];
  const objectAt = (i) => (i === 0 && Tea.husband(data) ? [0.192, 0.299, "Чашка чая"] : objects[i]);
  const labels = ["У огня", "У окна", "За чаем"];
  const sections = [0.155, 0.504, 0.839];
  let room = null,
    zone = 1,
    center = 0.504,
    previous = 0,
    grab = null,
    ready = false,
    entered = 0,
    layout = null;
  function prepare() {
    if (!room) room = pic("room.webp");
    return room;
  }
  function point(n) {
    zone = clamp(n, 0, 2);
    $$("#zones button").forEach((b, i) => b.setAttribute("aria-pressed", i === zone));
    if (reduceMotion) center = sections[zone];
    lastBackdrop = 0;
  }
  let returnLabel = null;
  function enterRoom(backLabel) {
    returnLabel = backLabel;
    if (state.opened.size !== 8 || !state.active) return;
    stop();
    closePanel();
    Director.cancel();
    state.room = true;
    game.classList.add("indoors");
    $("roomUI").hidden = false;
    const back = $("gardenBack");
    back.querySelector("span").textContent = backLabel || "В сад";
    back.setAttribute("aria-label", backLabel || "Вернуться в сад");
    back.onclick = backLabel ? exitGame : () => leave();
    $("roomName").textContent = data.homeName || "Наш дом";
    $("insideHint").textContent = "Коснитесь мерцающих предметов";
    $("roomSpots").replaceChildren();
    layout = null;
    $("zones").hidden = true;
    objects.forEach((_, i) => {
      const name = objectAt(i)[2];
      const b = document.createElement("button");
      b.hidden = true;
      b.className = "treasure";
      b.type = "button";
      b.dataset.memory = i;
      b.setAttribute("aria-label", name + " · " + data.memories[i].title);
      b.title = data.memories[i].title;
      b.onclick = () => memory(i, true);
      $("roomSpots").append(b);
    });
    entered = previous = performance.now();
    center = sections[1];
    point(1);
    $("roomNote").hidden = true;
    ready = false;
    const pending = prepare();
    pending
      .decode()
      .then(() => {
        ready = true;
        lastBackdrop = 0;
      })
      .catch(() => {
        if (!state.room) return;
        $("insideHint").textContent = "Комната не загрузилась. Письма и альбом доступны внизу.";
        room = null;
      });
    $("gardenBack").focus({ preventScroll: true });
    ambience();
    rustle(460, 0.43, 0.12);
  }
  function leave(focus = true) {
    grab = null;
    state.room = false;
    game.classList.remove("indoors");
    $("roomUI").hidden = true;
    $("roomSpots").replaceChildren();
    lastBackdrop = 0;
    if (focus) {
      ambience();
      $("go").focus({ preventScroll: true });
    }
  }
  function kindle(c, t) {
    // Logs and flames in the fireplace; a second muted reflection on the floor.
    const flicker = 0.88 + 0.085 * Math.sin(5.1 * t) + 0.028 * Math.cos(23.3 * t);
    glow(c, 284, 545, 252 * flicker, "#ff982e4f");
    c.save();
    c.globalAlpha = 0.38 * flicker;
    ellipse(c, 285, 674, 87, 18, "#ffa13e82");
    c.restore();
    for (let j = 0; j < 19; j++) {
      const a = (t * (0.33 + (j % 3) * 0.15) + j * 0.377) % 1;
      const x = 246 + 4 * j + 7 * Math.sin(t * 5 + j * 0.7 + a * 2),
        y = 566 - a * (55 + 54 * Math.sin((j / 19) * Math.PI));
      rect(c, x, y, 2, 4, "#fff4b8aa");
    }
    for (const [x, y] of [
      [143, 221],
      [185, 247],
      [380, 263],
      [410, 251],
    ]) {
      const u = Math.sin(t * 5 + x) * 1.8;
      glow(c, x, y, 22 + u, "#ffb64275");
      rect(c, x - 1 + u, y, 3, 7 + u, "#fff7a4");
    }
    glow(c, 1378, 258, 64 + 4 * Math.sin(t * 2), "#fcad3578");
  }
  function flurries(c, t) {
    c.save();
    c.beginPath();
    for (const [x, w] of [
      [661, 54],
      [730, 131],
      [879, 130],
      [1026, 34],
    ])
      for (const [y, h] of [
        [139, 100],
        [257, 113],
        [389, 103],
      ])
        c.rect(x, y, w, h);
    c.clip();
    for (const [a, b, d, f] of dots.slice(0, 82)) {
      const x = 656 + 413 * a + 16 * Math.sin(d * 40 + t * 0.86);
      const y = 133 + ((b + t * (0.034 + 0.093 * d)) % 1) * 364;
      rect(c, x, y, 1 + 3 * f, 1 + 3 * f, "#fffaf0a6");
    }
    c.restore();
    for (let i = 0; i < 13; i++) {
      const p = (t * 0.37 + i / 13) % 1;
      c.globalAlpha = 0.28 * Math.sin(p * Math.PI);
      pixelOval(c, 1275 + 6 * Math.sin(p * 7 + t * 1.52), 506 - p * 66, 2 + p * 4, 4, "#ffe1b4");
    }
    c.globalAlpha = 1;
  }
  function blossoms(c) {
    const palette = ["#7094ed", "#ff8fad", "#fff4d8", "#b999fd", "#e34841"];
    Director.blooms.forEach((id, k) => {
      const X = 257 + k * 24,
        Y = k === 1 ? 184 : 205;
      line(c, 282, 234, X, Y, "#638247", 4);
      for (let j = 0; j < 8; j++) {
        const a = (Math.PI * j) / 4,
          x = X + 8 * Math.cos(a),
          y = Y + 8 * Math.sin(a);
        pixelOval(c, x, y, 6, 6, "#843c41");
        pixelOval(c, x, y, 5, 5, palette[id]);
      }
      pixelOval(c, X, Y, 5, 5, "#f0a840");
      rect(c, X - 2, Y - 3, 4, 3, "#ffe895");
    });
  }
  function draw(c, w, h, t, now) {
    c.fillStyle = "#2e1825";
    c.fillRect(0, 0, w, h);
    if (!ready || !room?.naturalWidth) return;
    const W = Math.max(w, Math.min(w * 3.44, h * 1.776)),
      H = Math.max(h, Math.min(h * 1.1, W / 1.776));
    const dt = Math.min(0.09, (now - previous) / 1000);
    previous = now;
    if (!grab) center = lerp(center, sections[zone], reduceMotion ? 1 : 1 - Math.exp(-dt * 6.8));
    if (!grab && Math.abs(center - sections[zone]) < 0.0004) center = sections[zone];
    const offset = clamp(center * W - w / 2, 0, W - w);
    const top = (h - H) * 0.4;
    const moved = !layout || layout.w !== w || layout.h !== h || layout.offset !== offset;
    if (moved) {
      layout = { W, H, w, h, top, offset };
      $("zones").hidden = W <= w * 1.08;
    }
    c.save();
    c.translate(-offset, top);
    c.drawImage(room, 0, 0, W, H);
    c.save();
    c.scale(W / 1672, H / 941);
    kindle(c, t);
    flurries(c, t);
    blossoms(c);
    c.restore();
    if (Tea.husband(data) && Tea.image.naturalWidth) {
      const [u, v] = objectAt(0),
        d = H * 0.078;
      c.drawImage(Tea.image, u * W - d / 2, v * H - d / 2, d, d);
    }
    for (const i of [1, 2, 3, 4, 7]) {
      const [a, b] = objects[i],
        s = [0, 0.078, 0.073, 0.087, 0.085, 0, 0, 0.073][i] * H;
      ellipse(c, a * W, b * H + 0.32 * s, s * 0.35, s * 0.082, "#321a2782");
      drawItem(c, i, a * W, b * H, s);
    }
    const size = Math.min(0.448 * H, 0.76 * w);
    Couple.together(c, 0.505 * W, H * 0.559 + size * 0.193, size, data.look, 0, false, 1, t, {
      pose: "sit",
      scene: 5,
      light: "fire",
      seasonal: false,
      bench: false,
      gesture: data.gentle ? "" : "lean",
      progress: reduceMotion ? 1 : clamp((now - entered) / 1220, 0, 1),
    });
    if (data.cat !== false) {
      const x = 0.398 * W + Math.sin(t * 0.47) * 0.006 * H;
      Companion.atHome(c, x, H * 0.737, H * 0.364, t, now);
    }
    c.restore();
    // Only the camera or viewport can move the eight HTML hit targets.
    if (!state.room || !moved) return;
    const ribbon = $("roomNote"),
      mid = (0.505 * W - offset) / w;
    ribbon.hidden = !data.dua || mid < 0.24 || mid > 0.76;
    if (!ribbon.hidden) ribbon.style.left = mid * 100 + "%";
    for (const b of $("roomSpots").children) {
      const [a, v] = objectAt(+b.dataset.memory);
      const x = (W * a - offset) / w,
        y = (H * v + top) / h;
      b.hidden = x < 0.042 || x > 0.958;
      if (!b.hidden) {
        b.style.left = 100 * x + "%";
        b.style.top = 100 * y + "%";
      }
    }
  }
  function reprise(ch) {
    closePanel();
    Director.play(
      ch,
      () => {
        lastBackdrop = 0;
        letters();
      },
      true,
    );
  }
  function note(title, body, src) {
    paperSound();
    show(
      '<div class="tag">Из нашего дома</div>' +
        item(1) +
        "<h3>" +
        escapeText(title) +
        '</h3><p class="hand">' +
        escapeText(body) +
        "</p>" +
        (src ? '<audio controls id="player"></audio>' : "") +
        action("К письмам"),
      letters,
      "letter",
    );
    if (src) listen({ audio: src });
    $("ok").onclick = letters;
  }
  function letters() {
    const notes = [
      [
        1,
        "Приглашение",
        () =>
          note(
            (data.nickname || data[data.to]) + ", это для тебя",
            data.intro || "Давай прогуляемся по нашему маленькому миру.",
            data.introAudio,
          ),
        data.introAudio,
      ],
      [0, Tea.husband(data) ? "Весенний чай" : "Весенний букет", () => reprise(0)],
      [3, "Закат у моря", () => reprise(1), data.middleAudio],
      [4, Tea.husband(data) && data.seasonal !== false ? "Тёплый шарф" : "Под одним зонтом", () => reprise(2)],
      [6, "Тёплые ладони", () => reprise(3)],
      ...(data.dua ? [[8, "Моя дуа за тебя", () => note("Моя дуа за тебя", data.dua)]] : []),
      [15, "Письмо для тебя", () => finalLetter(), data.finalAudio],
      ...(data.surprise ? [[5, "Ещё один сюрприз", () => extraNote(letters)]] : []),
      ...(data.future ? [[11, "Наше будущее", () => note("Наше будущее", data.future)]] : []),
    ];
    show(
      '<div class="tag">У окна</div><h3>Только между нами</h3><div id="roomNotes">' +
        notes
          .map(
            ([i, title, , voice]) =>
              '<button type="button">' +
              Tea.token(i) +
              "<span>" +
              title +
              "</span>" +
              icon(voice ? "volume" : "arrow") +
              "</button>",
          )
          .join("") +
        "</div>" +
        action("В гостиную"),
      closePanel,
      "collection",
    );
    $$("#roomNotes button").forEach((b, i) => (b.onclick = notes[i][2]));
    $("ok").onclick = closePanel;
  }
  function key(e) {
    if (!state.room || Director.active || panel.open) return false;
    if (e.code === "Escape") $("gardenBack").click();
    else if (e.code === "ArrowLeft") point(zone - 1);
    else if (e.code === "ArrowRight") point(zone + 1);
    else return false;
    e.preventDefault();
    return true;
  }
  function hook() {
    $("roomLetters").onclick = letters;
    $("roomNote").onclick = () => note("Моя дуа за тебя", data.dua);
    $("roomReply").onclick = () => Reply.open(data);
    $("roomAlbum").onclick = album;
    $("openHome").onclick = () => enterRoom();
    $$("#zones button").forEach((b, i) => {
      b.onclick = () => point(i);
    });
    $("roomUI").onpointerdown = (e) => {
      if (!e.isPrimary || e.target.closest("button") || !layout) return;
      grab = { x: e.clientX, from: center, id: e.pointerId };
      $("roomUI").setPointerCapture(e.pointerId);
    };
    $("roomUI").onpointermove = (e) => {
      if (!grab || e.pointerId !== grab.id) return;
      center = clamp(grab.from - (((e.clientX - grab.x) / world.clientWidth) * layout.w) / layout.W, 0.12, 0.87);
    };
    $("roomUI").onpointerup = (e) => {
      if (!grab || grab.id !== e.pointerId) return;
      const dx = e.clientX - grab.x;
      grab = null;
      if (Math.abs(dx) > 24) point(zone - Math.sign(dx));
      else if (
        data.cat !== false &&
        Companion.stroke(
          (e.clientX / world.clientWidth) * layout.w + layout.offset,
          (e.clientY / world.clientHeight) * layout.h - layout.top,
        )
      )
        return;
      else if (
        Math.abs(((e.clientX / world.clientWidth) * layout.w + layout.offset) / layout.W - 0.505) < 0.08 &&
        e.clientY / world.clientHeight > 0.348 &&
        e.clientY / world.clientHeight < 0.68
      )
        letters();
    };
    $("roomUI").onlostpointercapture = () => (grab = null);
  }
  function rest() {
    ready = true;
    entered = previous = performance.now();
    layout = null;
    grab = null;
    center = sections[1];
    point(1);
  }
  function touchCat(x, y) {
    return layout && data.cat !== false && Companion.stroke(x + layout.offset, y - layout.top);
  }
  return {
    open: enterRoom,
    leave,
    prepare,
    draw,
    key,
    hook,
    rest,
    touchCat,
    get returnLabel() {
      return returnLabel;
    },
  };
})();
