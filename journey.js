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
      if (data.cat === false) {
        c.restore();
        return;
      }
      const X = W * 0.31 - offset,
        Y = y + size * 0.055;
      c.translate(Math.round(X), Math.round(Y));
      c.scale(px, px);
      const fur = "#d97940",
        line = "#3b2237";
      for (let n = 0; n < 11; n++) {
        const ix = -4 - n,
          iy = -2 - n * n * 0.074 + Math.sin(t * 2 + n * 0.4) * n * 0.3;
        pixelOval(c, ix, iy, 2, 2, line);
        pixelOval(c, ix, iy, 1, 1, n > 8 ? "#ffdda0" : fur);
      }
      pixelOval(c, 0, -6, 6, 6, line);
      pixelOval(c, 0, -6, 5, 5, fur);
      pixelOval(c, 2, -5, 2, 4, "#ffe7c0");
      for (const i of [-3, 4]) {
        rect(c, i, -18, 4, 6, line);
        rect(c, i + 1, -17, 2, 4, fur);
      }
      pixelOval(c, 2, -12, 6, 5, line);
      pixelOval(c, 2, -12, 5, 4, fur);
      rect(c, 1, -11, 4, 2, "#ffe7c0");
      rect(c, 2, -11, 2, 1, line);
      for (const i of [-1, 5]) rect(c, i, -13, 1, t % 4 > 0.15 ? 2 : 1, line);
      rect(c, -3, -1, 3, 1, "#fff1c6");
      rect(c, 3, -1, 3, 1, "#fff1c6");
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
  $("dear").textContent = story[story.to] + ", это для тебя";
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
  let timer;
  function leave() {
    clearTimeout(timer);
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
    if (arrival.classList.contains("unsealed") || reduceMotion) return reveal();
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
