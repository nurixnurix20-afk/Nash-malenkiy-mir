"use strict";
// World-space traces follow camera pans. Discard these when changing scenes.
const PathEffects = (() => {
  const traces = [];
  function footstep() {
    if (reduceMotion || state.garden) return;
    traces.push({
      x: state.pos,
      at: performance.now(),
      dir: state.facing,
      leg: Math.floor(state.walkPhase / Math.PI) % 2,
    });
    if (traces.length > 14) traces.shift();
  }
  function draw(c, t, scene, x, { y, w, h, W, H, top, offset, size, vertical }) {
    if (reduceMotion) return;
    const px = Math.max(1, Math.round(size / 63));
    c.save();
    for (const mark of traces) {
      const k = (performance.now() - mark.at) / (scene === 3 ? 3400 : 660);
      if (k >= 1) continue;
      c.globalAlpha = (1 - k) * 0.9;
      for (const side of [-1, 1]) {
        const X = mark.x * W - offset + size * (side * 0.255 + mark.dir * 0.1);
        const Y = y + (mark.leg ? 2 : -2) * px;
        if (scene === 3) {
          pixelOval(c, X, Y, px * 3, px, "#6976aa");
          rect(c, X, Y + px, px * 5, px, "#dff4ff");
        } else {
          for (let j = 0; j < 3; j++) {
            const a = X - mark.dir * k * px * (8 + 5 * j);
            const b = Y - Math.sin(k * Math.PI) * (5 + j * 3) * px;
            const col = [
              ["#ffafbd", "#fff6de"],
              ["#ffde98", "#fffbe1"],
              ["#d85527", "#ffc045"],
            ][scene];
            rect(c, a, b, px * 2, px, col[j % 2]);
            rect(c, a + px, b - px, px, px, col[(j + 1) % 2]);
          }
        }
      }
    }
    c.globalAlpha = 1;
    if (scene === 0) {
      for (let j = 0; j < 5; j++) {
        const u = (0.09 + 0.18 * j) * W - offset + Math.sin(t * 0.92 + j) * size * 0.36;
        const v = y - size * (0.54 + 0.34 * Math.cos(1.6 * t + j * 7.3)) + 0.08 * size * Math.sin(t * 5);
        const spread = Math.round((2 + Math.cos(t * 13 + j) * 1.6) * px);
        for (const d of [-1, 1]) {
          pixelOval(c, u + d * spread, v - 2 * px, spread, px * 3, "#662848");
          pixelOval(
            c,
            u + d * spread,
            v - 2 * px,
            Math.max(1, spread - 1),
            px * 2,
            j % 2 ? "#ffab3d" : "#fffabb",
          );
          rect(c, u + spread * d - px, v + px, px * 2, px * 2, "#f77358");
        }
      }
    } else if (scene === 1) {
      // Lighthouse glint and drifting motes over the waves.
      const lx = 0.706 * (w + (W - w) * 0.94) - offset * 0.94;
      glow(c, lx, h * 0.16, h * 0.064, "#fff7b859");
      for (let j = 0; j < 12; j++) {
        const v = Math.sin(2 * t + j * 3);
        if (v > 0)
          star(
            c,
            ((j * 0.097 + 0.02) % 1) * W - offset + Math.sin(t * 0.7 + j) * 24,
            y - h * (0.09 + 0.05 * v),
            px * 2 * v,
            "#fff9c1",
          );
      }
    } else if (scene === 3) {
      for (let side of [-1, 1]) {
        const k = (t * 0.47 + (side === 1 ? 0.4 : 0)) % 1;
        const dir = state.walking ? state.facing : -side;
        c.globalAlpha = 0.48 * Math.sin(k * Math.PI);
        for (let i = 0; i < 3; i++) {
          const X = x + size * (0.255 * side + dir * (0.18 + 0.19 * k + i * 0.024));
          pixelOval(
            c,
            X,
            y - size * ((side === 1 ? 0.67 : 0.73) + 0.16 * k * k + i * 0.02),
            Math.ceil(px * (1 + k * 2)),
            Math.ceil(px * (1 + k)),
            "#fff",
          );
        }
      }
    } else if (scene >= 4) {
      if (scene === 5) {
        const chimney = W * (vertical ? 0.977 : 0.958) - offset;
        for (let i = 0; i < 10; i++) {
          const a = (t * 0.19 + i / 10) % 1;
          c.globalAlpha = 0.29 * (1 - a);
          const r = Math.ceil((0.007 + a * 0.02) * H);
          pixelOval(
            c,
            chimney - H * (0.07 * a + 0.013 * Math.sin(6 * a + t)),
            top + H * ((vertical ? 0.423 : 0.047) - a * 0.22),
            r,
            r,
            "#ffddde",
          );
        }
      }
      c.globalAlpha = 1;
    }
    c.restore();
  }
  return {
    footstep,
    draw,
    clear: () => {
      traces.length = 0;
    },
  };
})();

let openingPreview = false;
function presentGift(story, preview = false, sample = false) {
  openingPreview = preview;
  $("arrival").style.setProperty(
    "--night",
    "url(" + asset(portrait.matches ? "mobile-home.webp" : "home.webp") + ")",
  );
  const from = story.to === "wife" ? story.husband : story.wife;
  $("dear").textContent = (story.nickname || story[story.to]) + ", это для тебя";
  $("sender").textContent = "С любовью, " + from;
  $("closeGift").hidden = !(preview || sample);
  $("closeGift").setAttribute("aria-label", sample ? "Вернуться к примеру" : "Назад в редактор");
  const arrival = $("arrival");
  arrival.dataset.seal = String(story.seal || 0);
  arrival.classList.remove("unsealed");
  arrival.hidden = false;
  arrival.scrollTop = 0;
  $("openSeal").hidden = false;
  $("introSheet").hidden = true;
  $("spoken").textContent =
    story.intro ||
    "Давай прогуляемся по нашему маленькому миру. Здесь тебя ждут восемь открыток и письмо от меня.";
  $("openSeal").focus({ preventScroll: true });
  const audio = $("introPlayer");
  audio.hidden = !story.introAudio;
  if (story.introAudio) audio.src = story.introAudio;
  else audio.removeAttribute("src");
  let timer;
  function leave() {
    clearTimeout(timer);
    audio.pause();
    audio.removeAttribute("src");
    arrival.hidden = true;
    openingPreview = false;
  }
  $("closeGift").onclick = () => {
    leave();
    if (sample) $("invite").focus();
    else $("editor").showModal();
  };
  const reveal = () => {
    clearTimeout(timer);
    $("openSeal").hidden = true;
    $("introSheet").hidden = false;
    $("intoGame").focus({ preventScroll: true });
  };
  $("openSeal").onclick = () => {
    if (arrival.classList.contains("unsealed")) return reveal();
    if (story.introAudio) audio.play().catch(() => {});
    if (reduceMotion || story.introAudio) return reveal();
    arrival.classList.add("unsealed");
    paperSound();
    timer = setTimeout(reveal, 540);
  };
  $("intoGame").onclick = () => {
    leave();
    startGame(preview || sample ? story : null);
    if (sample) testing = "example";
    $("go").focus({ preventScroll: true });
  };
}

// Feet follow a separate path. The kitten waits when the pair draws level.
const Companion = (() => {
  let pos = null,
    last = 0,
    step = 0,
    face = 1,
    mark = null,
    jump = 0;
  function draw(c, x, y, size, t, moving = false, dir = 1, phase = 0) {
    const px = Math.max(1, size / 74);
    const ink = "#402338",
      coat = "#d26a32",
      lit = "#fda744",
      cream = "#ffe7bc";
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(dir * px, px);
    pixelOval(c, 0, 0, moving ? 11 : 8, 2, "#2b153d55");
    const hop = clamp((performance.now() - jump) / 560, 0, 1);
    if (!reduceMotion && hop < 1) c.translate(0, -6 * Math.sin(hop * Math.PI));
    const tail = [];
    for (let n = 0; n < 14; n++) {
      const a = n / 13,
        X = -4 - 8 * a - 3 * Math.sin(a * Math.PI) + 2 * Math.cos(t * 2 + a * 3) * a,
        Y = -4 - (moving ? 11 : 6) * a * a + 2.35 * Math.sin(t * 2.7 + a * 2.8) * a;
      tail.push([X, Y]);
      pixelOval(c, X, Y, 2, 2, ink);
    }
    tail.forEach(([a, b], n) => pixelOval(c, a, b, 1, 1, n > 9 ? cream : n % 4 === 0 ? "#a44a27" : coat));
    const lift = moving ? Math.round(Math.abs(Math.cos(phase))) : 0;
    if (moving) {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const k = phase + (i < 0 ? Math.PI : 0) + j * 1.35;
          const X = Math.round(i * 5 + Math.cos(k) * 3),
            Y = Math.round(-Math.max(0, Math.sin(k)) * 3);
          line(c, i * 4, -6, X, Y - 1, ink, 3.8);
          line(c, i * 4, -6, X, Y - 1, j < 0 ? coat : lit, 2);
          rect(c, X - 1, Y - 2, 3, 2, cream);
        }
    }
    c.translate(0, -lift);
    const dot = (a, b, w, h, color) => pixelOval(c, a, b, w, h, color);
    if (moving) {
      dot(0, -7, 9, 5, ink);
      dot(0, -7, 8, 4, coat);
      dot(1, -6, 7, 2, cream);
      dot(-1, -9, 7, 2, lit);
    } else {
      dot(0, -6, 7, 7, ink);
      dot(0, -6, 6, 6, coat);
      dot(2, -5, 3, 5, cream);
      rect(c, -3, -2, 3, 2, cream);
      rect(c, 3, -2, 3, 2, cream);
    }
    c.translate(moving ? 6 : 1, moving ? 1 : 0);
    for (const a of [-5, 3]) {
      rect(c, a, -19, 4, 6, ink);
      rect(c, a + 1, -18, 2, 4, lit);
      rect(c, a + 1, -17, 2, 2, "#e78a72");
    }
    dot(1, -13, 7, 6, ink);
    dot(1, -13, 6, 5, lit);
    for (const i of [-1, 1]) rect(c, i * 2, -17, 1, 2, "#a84b2a");
    dot(2, -11, 4, 2, cream);
    rect(c, 2, -12, 2, 1, ink);
    for (const a of [-1, 5]) rect(c, a, -14, 1, t % 3.87 > 0.18 ? 2 : 1, ink);
    rect(c, -3, -8, 8, 1, "#983147");
    rect(c, 3, -8, 2, 2, "#ffe562");
    c.restore();
  }
  function follow(c, t, sc, v) {
    mark = null;
    if (data.cat === false || sc < 2 || (sc === 2 && remaining().length === 2)) return;
    const { W, offset, w, x, y, size } = v;
    const now = performance.now(),
      dt = Math.min(0.09, (now - last) / 1000);
    last = now;
    let desired = state.pos * W - (sc === 5 ? 0.77 : 0.71) * size;
    if (state.walking && state.facing < 0) desired += size * 1.44;
    if (desired < offset + size * 0.22) desired = state.pos * W + size * 0.7;
    if (desired > offset + w - size * 0.22) desired = state.pos * W - size * 0.7;
    if (pos === null) pos = desired + (sc === 5 ? 1 : -1) * size * 0.9;
    const delta = desired - pos;
    const dx = reduceMotion ? delta : clamp(delta, -dt * size * 2.48, dt * size * 2.48);
    pos += dx;
    const moving = !reduceMotion && Math.abs(delta) > size * 0.048;
    const X = pos - offset;
    face = moving ? Math.sign(delta) : Math.sign(x - X) || 1;
    step += (Math.abs(dx) / size) * 29;
    const Y = y + size * 0.072;
    if (X > -size && X < w + size) draw(c, X, Y, size, t, moving, face, step);
    mark = { x: X, y: Y - size * 0.13, r: Math.max(32, size * 0.207) };
  }
  function pet(x, y) {
    if (!mark || Math.hypot(x - mark.x, y - mark.y) > mark.r) return false;
    jump = performance.now();
    Moments.joy();
    const note = $("surpriseText");
    clearTimeout(wishTimeout);
    note.textContent = state.garden ? "Похоже, у нас появился сосед." : "Смотри, кто увязался за нами!";
    note.hidden = false;
    wishTimeout = setTimeout(() => (note.hidden = true), 2800);
    return true;
  }
  let petSpot;
  function atHome(c, x, y, size, t, now) {
    draw(c, x, y, size, t, false, 1);
    petSpot = { x, y: y - size * 0.13, r: Math.max(31, size * 0.18) };
    const beat = (now - jump) / 1200;
    if (jump && beat < 1) {
      c.save();
      c.globalAlpha = clamp(2 - beat * 2, 0, 1);
      pixelHeart(
        c,
        x,
        y - size * (0.35 + (reduceMotion ? 0 : 0.18 * beat)),
        Math.max(2, Math.round(size / 90)),
        "#ff949a",
      );
      c.restore();
    }
  }
  function stroke(x, y) {
    if (!petSpot || Math.hypot(x - petSpot.x, y - petSpot.y) > petSpot.r) return false;
    jump = performance.now();
    rustle(210, 0.34, 0.1);
    return true;
  }
  return {
    draw,
    follow,
    pet,
    atHome,
    stroke,
    reset: () => {
      pos = null;
      mark = null;
      petSpot = null;
      jump = 0;
    },
  };
})();
