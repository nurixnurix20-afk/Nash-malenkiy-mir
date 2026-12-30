"use strict";

// Each of the eight lights belongs to one opened postcard. Any order works.
const Stars = (() => {
  const shape = [
    [0.5, 0.2],
    [0.22, 0],
    [0, 0.25],
    [0.13, 0.58],
    [0.5, 1],
    [0.87, 0.58],
    [1, 0.25],
    [0.78, 0],
  ];
  const rnd = randomSeed(382);
  const dust = Array.from({ length: 330 }, () => [rnd(), rnd(), rnd(), rnd()]);
  let session = null;
  const names = () => data.husband + " и " + data.wife;
  const ready = (s) => s.hits.size === shape.length;

  // Coordinates use screen units or export pixels, never the canvas backing ratio.
  function layout(w, h, top) {
    const phone = w / h < 0.64;
    const floor = h * (phone ? 0.831 : 0.803);
    const size = Math.min(w * 0.424, h * (phone ? 0.22 : 0.262));
    const bottom = floor - size * 1.12;
    const height = Math.min(Math.max(0, bottom - top), w * 0.625, h * (phone ? 0.35 : 0.292));
    const mid = (bottom + top) * 0.5;
    const width = Math.min(w * 0.793, height * (phone ? 1.26 : 1.39));
    const stars = shape.map(([u, v]) => [w / 2 + width * (u - 0.5), mid + height * (v - 0.5)]);
    return { w, h, stars, phone, floor, size, mid, width, height };
  }
  function backdrop(c, v, image) {
    const { w, h, phone, floor } = v;
    const H = phone ? clamp(w / 0.61, h * 0.708, h * 0.82) : clamp(w / 1.805, h * 1.046, h * 1.25),
      W = Math.max(w, H * (phone ? 0.565 : 1.57));
    const y = floor - H * (phone ? 0.742 : 0.771);
    c.fillStyle = "#130f35";
    c.fillRect(0, 0, w, h);
    if (image?.naturalWidth) c.drawImage(image, (w - W) / 2, y, W, H);
    // Blend a quiet patch of sky into the original lake painting.
    const film = c.createLinearGradient(0, 0, 0, h);
    if (phone) {
      film.addColorStop(0, "#0f1232");
      film.addColorStop(0.31, "#1d184c");
      film.addColorStop(0.43, "#302365cf");
      film.addColorStop(0.59, "#542a6300");
    } else {
      film.addColorStop(0, "#120e34c9");
      film.addColorStop(0.36, "#1d174c83");
      film.addColorStop(0.56, "#542a6300");
    }
    film.addColorStop(0.78, "#1c102011");
    film.addColorStop(1, "#1c102061");
    c.fillStyle = film;
    c.fillRect(0, 0, w, h);
    const haze = c.createRadialGradient(w * 0.5, v.mid, 0, w * 0.5, v.mid, Math.max(h * 0.31, v.width * 0.89));
    haze.addColorStop(0, "#0b1148e8");
    haze.addColorStop(0.54, "#1d165689");
    haze.addColorStop(1, "#22134b00");
    c.fillStyle = haze;
    c.fillRect(0, 0, w, h);
    const step = h / 790;
    for (const [x, a, k, m] of dust) {
      // A diagonal band of tiny points, kept dimmer than the eight landmarks.
      const yy = a < 0.55 ? a * 0.96 : 0.57 - 0.42 * x + 0.21 * (m - k);
      if (yy > 0.55) continue;
      c.globalAlpha = (0.22 + 0.56 * m) * clamp((0.55 - yy) * 10, 0, 1);
      rect(c, x * w, yy * h, (0.48 + k * 1.2) * step, (0.48 + k * 1.2) * step, k > 0.61 ? "#fae0dc" : "#bfccff");
    }
    c.globalAlpha = 1;
  }
  function lineToStar(c, a, b, progress, scale) {
    // At rest every edge follows the same heart outline regardless of tap order.
    c.save();
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(lerp(a[0], b[0], progress), lerp(a[1], b[1], progress));
    c.lineWidth = 1.35 * scale;
    c.lineCap = "round";
    if (progress === 0) {
      c.lineTo(...b);
      c.setLineDash([1.45 * scale, 5.25 * scale]);
      c.strokeStyle = "#fff3d56b";
    } else {
      c.strokeStyle = "#ffd46945";
      c.lineWidth = 5 * scale;
      c.stroke();
      c.strokeStyle = "#ffe5ab";
      c.lineWidth = 1.48 * scale;
    }
    c.stroke();
    c.restore();
  }
  function light(c, x, y, unit, lit, k) {
    const s = unit * (lit ? 1 : 0.86);
    glow(c, x, y, s * (lit ? 31 : 22), lit ? "#ff9625c4" : "#ffd78072");
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(s, s);
    const color = lit ? "#ffe086" : "#ffdcb1";
    for (let d = -2; d <= 2; d++) {
      const n = [2, 4, 10, 4, 2][d + 2];
      rect(c, d - 0.5, -n, 1, n * 2, color);
      rect(c, -n, d - 0.5, n * 2, 1, color);
    }
    star(c, 0, 0, 5, "#fff9dd");
    rect(c, -1, -1, 3, 3, "#fff");
    if (k > 0 && k < 1) {
      c.globalAlpha = 1 - k;
      for (let j = 0; j < 7; j++) {
        const a = (j * 6.28) / 7;
        star(c, Math.sin(a) * (8 + k * 25), Math.cos(a) * (8 + k * 25), j % 2, "#ffdf97");
      }
    }
    c.restore();
  }
  function paint(c, v, s, now, print = false) {
    const { w, h, stars, floor, size } = v;
    const t = print || reduceMotion ? 2 : now / 1000;
    const final = print || ready(s);
    const elapsed = print || reduceMotion ? 2 : (now - (s.completed ?? now)) / 1000;
    const stage = final ? clamp(elapsed / 0.84, 0, 1) : 0;
    const scale = print ? h / (v.phone ? 820 : 810) : clamp(h / 785, 0.86, 1.52);
    c.save();
    for (const [x, y, a, m] of dust.slice(0, 49)) {
      if (y > 0.52) continue;
      c.globalAlpha = 0.4 + 0.33 * Math.sin(t * (0.76 + a) + 80 * m);
      star(c, x * w, y * h, scale * (0.44 + 1.54 * m), "#fff2dc");
    }
    c.globalAlpha = 1;
    for (let i = 0; i < stars.length; i++) {
      const j = (i + 1) % stars.length;
      const A = s.hits.get(i),
        B = s.hits.get(j);
      const active = print || (A != null && B != null && (reduceMotion || (A <= now && B <= now)));
      const p = active ? (print || reduceMotion ? 1 : clamp((now - Math.max(A, B)) / 285, 0.01, 1)) : 0;
      lineToStar(c, stars[A > B ? j : i], stars[A > B ? i : j], p, scale);
    }
    stars.forEach(([x, y], i) => {
      const lit = print || (s.hits.has(i) && (reduceMotion || s.hits.get(i) <= now));
      const age = !lit || reduceMotion || print ? 1 : clamp((now - s.hits.get(i)) / 760, 0, 1);
      const pulse = lit ? 1 + 0.045 * Math.sin(i + t) : 1 + 0.094 * Math.sin(i * 0.72 + t * 2);
      light(c, x, y, scale * pulse, lit, age);
    });
    if (final) {
      const x = w * 0.5,
        y = v.mid - v.height * 0.054;
      c.save();
      c.globalAlpha = stage;
      glow(c, x, y, scale * 35, "#fb896563");
      pixelHeart(c, x, y - scale * 7, scale * 3.1, "#ff8b89");
      c.restore();
      const p = (elapsed - 0.1) / 1.6;
      if (p > 0 && p < 1) {
        c.save();
        c.globalAlpha = Math.sin(p * Math.PI);
        const X = w * (0.97 - p * 0.89),
          Y = h * (0.12 + p * 0.35);
        const tail = c.createLinearGradient(X, Y, X + w * 0.14, Y - h * 0.055);
        tail.addColorStop(0, "#fff1c6");
        tail.addColorStop(1, "#ffebae00");
        c.beginPath();
        c.moveTo(X, Y);
        c.lineTo(X + w * 0.14, Y - h * 0.055);
        c.strokeStyle = tail;
        c.lineWidth = 1.5 * scale;
        c.stroke();
        star(c, X, Y, scale * 3, "#fff9dc");
        c.restore();
      }
    }
    Couple.together(c, w / 2, floor, size, data.look, 0, false, 1, t, {
      scene: 5,
      pose: "sit",
      gesture: final && !data.gentle ? "lean" : "",
      progress: stage,
      seasonal: false,
    });
    if (data.cat !== false)
      Companion.draw(c, w * 0.5 - size * 0.728, floor + size * 0.033, size * 0.87, t, false, 1);
    c.restore();
  }

  function progress(s, index, all = false) {
    if (session !== s) return;
    const now = performance.now();
    const before = s.hits.size;
    for (let i = 0; i < shape.length; i++) {
      if ((all || i === index) && !s.hits.has(i)) {
        // Cascade only the light, never delay the controls or the export.
        s.hits.set(i, now + (all && !reduceMotion ? i * 58 : 0));
        s.keys[i].setAttribute("aria-pressed", "true");
      }
    }
    if (before === s.hits.size) {
      // Revisit a lit memory without restarting the constellation.
      if (!all && (s.point == null || !s.point.moved)) {
        s.hint.textContent = data.memories[index].title;
        if (s.el.classList.contains("sky-long")) s.status.textContent = s.hint.textContent;
        s.hits.set(index, now - 300);
        s.dirty = true;
      }
      return;
    }
    rustle(1400, 0.145, 0.07);
    if (ready(s)) {
      s.completed = Math.max(...s.hits.values());
      s.el.classList.add("sky-finished");
      s.title.textContent = names();
      s.el.classList.toggle("sky-long", s.title.textContent.length > 26);
      const phrase = data.secret?.trim();
      s.hint.textContent = phrase && phrase.length <= 40 ? phrase : "Теперь у нас есть своё созвездие.";
      s.auto.hidden = true;
      s.reset.hidden = s.save.hidden = false;
      if (s.header.getBoundingClientRect().bottom + 24 > s.layout.stars[1][1]) resize(s);
      if (document.activeElement === s.auto || all) s.save.focus({ preventScroll: true });
    } else {
      s.hint.textContent = s.hits.size + " из 8  ·  " + data.memories[index].title;
    }
    s.status.textContent = "";
    s.dirty = true;
  }
  function reset(s) {
    s.hits.clear();
    s.dirty = true;
    s.el.classList.remove("sky-finished", "sky-long");
    s.keys.forEach((b) => b.setAttribute("aria-pressed", "false"));
    s.title.textContent = "Наше созвездие";
    s.hint.textContent = "Зажги восемь звёзд касаниями или проведи по ним пальцем.";
    s.auto.hidden = false;
    s.reset.hidden = s.save.hidden = true;
    s.status.textContent = "";
  }
  function resize(s) {
    if (session !== s) return;
    const w = s.el.clientWidth,
      h = s.el.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1), 1560 / w, 1560 / h);
    s.canvas.width = Math.round(w * ratio);
    s.canvas.height = Math.round(h * ratio);
    s.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const top = Math.max(h * 0.166, s.header.getBoundingClientRect().bottom + 24);
    const v = (s.layout = layout(w, h, top));
    v.stars.forEach(([x, y], i) => {
      s.keys[i].style.left = x + "px";
      s.keys[i].style.top = y + "px";
    });
    const bg = scenes[v.phone ? 6 : 5];
    const c = s.background;
    c.width = s.canvas.width;
    c.height = s.canvas.height;
    const b = c.getContext("2d");
    b.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (decodedScenes.has(bg)) s.image = bg;
    // On rotation, keep the previous painting until the second image has decoded.
    backdrop(b, v, s.image);
    if (!decodedScenes.has(bg)) {
      bg.decode()
        .then(() => {
          if (session !== s || s.layout !== v) return;
          s.image = bg;
          backdrop(b, v, bg);
          s.dirty = true;
        })
        .catch(() => {
          if (session === s && s.layout === v) s.status.textContent = "Не удалось загрузить вид сада.";
        });
    }
    s.dirty = true;
  }
  function animate(s, now) {
    if (session !== s) return;
    if (s.layout && (s.dirty || (!reduceMotion && now - s.last >= 41))) {
      s.dirty = false;
      s.last = now;
      s.ctx.drawImage(s.background, 0, 0, s.layout.w, s.layout.h);
      paint(s.ctx, s.layout, s, now);
    }
    s.raf = requestAnimationFrame((ms) => animate(s, ms));
  }
  function touch(s, e) {
    const from = s.point;
    const x = e.clientX,
      y = e.clientY;
    const dx = x - from.x,
      dy = y - from.y;
    const r = Math.max(24, Math.min(39, s.layout.width * 0.116));
    s.layout.stars.forEach(([u, v], i) => {
      const p = clamp(((u - from.x) * dx + (v - from.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      if (Math.hypot(u - from.x - p * dx, v - from.y - p * dy) < r) progress(s, i);
    });
    s.point = { id: e.pointerId, x, y, moved: true };
  }

  async function save(s) {
    if (s.save.disabled || !ready(s)) return;
    s.save.disabled = true;
    try {
      const phone = s.layout.h > s.layout.w;
      const img = scenes[phone ? 6 : 5];
      await Promise.all([img.decode(), document.fonts.ready]);
      if (session !== s) return;
      const out = document.createElement("canvas");
      const w = (out.width = phone ? 1080 : 1600),
        h = (out.height = phone ? 1920 : 900);
      const c = out.getContext("2d"),
        v = layout(w, h, h * 0.196);
      backdrop(c, v, img);
      paint(c, v, s, 0, true);
      // The export intentionally contains only the artwork and the couple's names.
      c.save();
      c.textAlign = "center";
      c.fillStyle = "#ffefd0";
      c.shadowColor = "#150a25";
      c.shadowBlur = 10;
      c.shadowOffsetY = 3;
      const size = phone ? 94 : 71;
      c.font = "700 " + size + "px Lora,serif";
      const full = names(),
        max = w * 0.89;
      const lines = c.measureText(full).width > max * 1.3 ? [data.husband + " и", data.wife] : [full];
      const fontSize = size * Math.min(1, max / Math.max(...lines.map((v) => c.measureText(v).width)));
      c.font = "700 " + fontSize + "px Lora,serif";
      lines.forEach((value, i) =>
        c.fillText(value, w / 2, h * 0.105 + (i - (lines.length - 1) / 2) * fontSize * 1.19, max),
      );
      c.restore();
      const blob = await new Promise((resolve) => out.toBlob(resolve));
      if (session !== s) return;
      if (!blob) throw Error();
      const a = document.createElement("a");
      a.download = "Наше созвездие.png";
      a.href = URL.createObjectURL(blob);
      s.el.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      s.status.textContent = "";
    } catch {
      if (session === s) s.status.textContent = "Не удалось сохранить открытку. Попробуй ещё раз.";
    } finally {
      if (session === s) s.save.disabled = false;
    }
  }

  function close() {
    const s = session;
    if (!s) return;
    session = null;
    s.events.abort();
    cancelAnimationFrame(s.raf);
    s.el.close();
    s.el.remove();
    s.canvas.width = s.background.width = 0;
    game.classList.remove("is-stargazing");
    if (s.fromSite) exitGame();
    if (s.focus?.isConnected) s.focus.focus({ preventScroll: true });
  }
  function open(fromSite = false) {
    if (session || !state.active || state.opened.size !== 8 || !state.garden || state.room || panel.open) return;
    stop();
    const el = document.createElement("dialog");
    el.id = "starlight";
    el.setAttribute("aria-labelledby", "skyTitle");
    el.setAttribute("aria-describedby", "skyHint");
    el.innerHTML =
      '<canvas aria-hidden="true"></canvas>' +
      '<div id="skyHeader"><button id="skyBack" class="glass" aria-label="Вернуться в сад">' +
      icon("back") +
      "</button>" +
      '<div><h2 id="skyTitle"></h2><p id="skyHint" role="status"></p></div>' +
      '<button class="glass" data-sound aria-label="Звуки сада"></button></div>' +
      '<div id="skyField" role="group" aria-label="Восемь звёзд"></div>' +
      '<div id="skyFooter"><div id="skyStatus" role="status"></div><button id="skyAuto" class="glass">Зажечь все звёзды</button>' +
      '<button id="skyReset" class="glass">Ещё раз</button><button id="skySave" class="btn coral">' +
      icon("download") +
      "Сохранить открытку</button></div>";
    const focus = fromSite ? $("starsTour") : document.activeElement;
    if (fromSite) el.querySelector("#skyBack").setAttribute("aria-label", "Вернуться к сайту");
    game.append(el);
    game.classList.add("is-stargazing");
    const canvas = el.querySelector("canvas");
    const s = (session = {
      el,
      focus,
      fromSite,
      canvas,
      ctx: canvas.getContext("2d", { alpha: false }),
      background: document.createElement("canvas"),
      hits: new Map(),
      keys: [],
      events: new AbortController(),
      last: 0,
      dirty: true,
      header: $("skyHeader"),
      title: $("skyTitle"),
      hint: $("skyHint"),
      status: $("skyStatus"),
      auto: $("skyAuto"),
      reset: $("skyReset"),
      save: $("skySave"),
    });
    const field = $("skyField");
    shape.forEach((_, i) => {
      const b = document.createElement("button");
      b.dataset.skyStar = i;
      b.setAttribute("aria-label", "Звезда " + (i + 1) + " · " + data.memories[i].title);
      // Pointer presses are handled by the continuous path below.
      b.onclick = (e) => {
        if (!e.detail) progress(s, i);
      };
      field.append(b);
      s.keys.push(b);
    });
    reset(s);
    $("skyBack").onclick = close;
    s.auto.onclick = () => progress(s, 0, true);
    s.save.onclick = () => save(s);
    s.reset.onclick = () => {
      reset(s);
      resize(s);
      s.keys[0].focus({ preventScroll: true });
    };
    field.onpointerdown = (e) => {
      if (!s.layout || !e.isPrimary || e.button !== 0) return;
      s.point = { id: e.pointerId, x: e.clientX, y: e.clientY };
      field.setPointerCapture(e.pointerId);
      touch(s, e);
    };
    field.onpointermove = (e) => {
      if (s.point?.id === e.pointerId) touch(s, e);
    };
    field.onlostpointercapture = field.onpointercancel = field.onpointerup = () => (s.point = null);
    el.oncancel = (e) => {
      e.preventDefault();
      close();
    };
    el.onclose = () => {
      if (session === s) close();
    };
    el.showModal();
    $("skyBack").focus({ preventScroll: true });
    ambience();
    resize(s);
    window.addEventListener("resize", () => resize(s), { signal: s.events.signal });
    animate(s, performance.now());
  }
  return {
    open,
    close,
    get active() {
      return !!session;
    },
  };
})();
