"use strict";

// Coordinates below belong to the painted backdrop. Keep touches anchored to
// its parallax layer, even while the couple and camera are still moving.
const Nature = (() => {
  const events = [];
  const lamps = [
    [113, 237],
    [158, 229],
    [286, 227],
    [328, 197],
    [484, 200],
    [643, 113],
    [703, 182],
    [747, 194],
    [820, 194],
  ];
  const chimneys = [
    [271, 207],
    [332, 233],
    [690, 230],
  ];
  const { sin, cos, PI } = Math;
  let rest = -1;

  function layer({ w, W, H, offset, top }, sc) {
    return {
      left: -offset * 0.94,
      dx: (w + (W - w) * 0.94) / 832,
      dy: H / 466,
      // The summer sky fits between the top edge and the sea.
      horizon: sc === 1 ? 466 * 0.51 : 0,
      sky: sc === 1 ? (top + H * 0.51) / (466 * 0.51) : H / 466,
    };
  }

  function reset() {
    events.length = 0;
    rest = -1;
  }

  // Invite exploration with one unobtrusive movement in the visible area.
  function settle(v, l, sc) {
    const center = (v.w / 2 - l.left) / l.dx;
    const nearest = (points) =>
      points.reduce((a, b) => (Math.abs(a[0] - center) < Math.abs(b[0] - center) ? a : b));
    const [x, y] =
      sc === 0
        ? [center, 91]
        : sc === 1
          ? nearest([
              [146, 298],
              [317, 300],
              [571, 34],
            ])
          : sc === 2
            ? nearest(lamps)
            : [clamp(center, 196, 737), 54];
    tap(l.left + l.dx * x, y < l.horizon ? y * l.sky : v.top + y * l.dy, v, sc);
  }

  function tap(px, py, v, sc) {
    if (sc >= 4 || py >= v.y - 0.085 * v.H) return false;
    const { left, dx, dy, sky, horizon } = layer(v, sc);
    let x = (px - left) / dx,
      y = py < horizon * sky ? py / sky : (py - v.top) / dy;
    let kind;
    if (sc === 0) {
      if (x > 523 && x < 673 && y > 320 && y < 368) kind = "water";
      else if (y < 95 || (x < 510 && y < 153)) kind = "petals";
    } else if (sc === 1) {
      if (x > 539 && x < 607 && y < 114) kind = "beacon";
      else if (x < 400 && y > 252 && y < 338) kind = "water";
    } else if (sc === 2) {
      const lamp = lamps.find(([a, b]) => Math.hypot(a - x, b - y) < 34);
      if (lamp) {
        [x, y] = lamp;
        kind = "moths";
      } else if ((x < 190 && y < 195) || (x < 530 && y < 94)) kind = "leaves";
    } else if (sc === 3) {
      if (y < 136 && x > 155 && x < 763) kind = "star";
      else if (x > 320 && x < 630 && y > 295 && y < 335) kind = "water";
      else if (chimneys.some(([a, b]) => Math.abs(a - x) < 37 && y > b - 28 && y < b + 61)) kind = "windows";
    }
    if (!kind) return false;
    const at = performance.now() / 1000;
    if (!events.some((e) => e.sc === sc && e.kind === kind && at - e.at < 0.28)) {
      if (events.length === 5) events.shift();
      events.push({ x, y, sc, kind, at });
    }
    return true;
  }

  // One pair glides on the same updraft. The shorter wingbeats between
  // glides are offset, so neither silhouette mirrors the other exactly.
  function birds(c, t, sea) {
    const cycle = sea ? 40 : 32;
    const u = ((t + (sea ? 6 : 2)) % cycle) / cycle;
    if (u > 0.82) return;
    c.save();
    c.globalAlpha = Math.min(1, u * 18, (0.82 - u) * 22);
    for (let i = 0; i < 2; i++) {
      const x = (sea ? 10 : 289) + u * (sea ? 644 : 605) - i * 27;
      const y = (sea ? 160 : 197) - u * (sea ? 96 : 56) + 10 * sin(0.76 * t + i) - 6 * i;
      const beat = Math.max(0, cos(t * 1.56 + i * 0.57));
      const lift = Math.round(2 + beat * sin((sea ? 9 : 14) * t + i * 1.45) * 5);
      const ink = sea ? "#475175" : "#43304b";
      const tip = sea ? "#40486b" : "#3e304d";
      const feather = sea ? "#ffffec" : "#66506b";
      c.save();
      c.translate(Math.round(x), Math.round(y));
      const size = (sea ? 1.15 : 0.87) * (1 - 0.17 * i);
      c.scale(size, size);
      for (const d of [-1, 1]) {
        line(c, 0, 0, 4 * d, -lift, ink, 2);
        line(c, 4 * d, -lift + 1, 8 * d, 2 - lift, tip);
        line(c, 0, -1, 4 * d, -lift - 1, feather, 2);
        line(c, 4 * d, -lift, 7 * d, 1 - lift, feather);
      }
      rect(c, -2, 1, 5, 1, ink);
      rect(c, 1, 0, 3, 1, sea ? "#fffdf6" : "#f4d0a6");
      c.restore();
    }
    c.restore();
  }

  function butterfly(c, x, y, phase, blue) {
    const spread = Math.round(2.4 + 1.5 * cos(phase));
    const rim = blue ? "#343366" : "#79324c";
    const upper = blue ? "#80eaff" : "#ffe674";
    const lower = blue ? "#4b8adc" : "#ff8839";
    for (const d of [-1, 1]) {
      const u = x + d * spread;
      pixelOval(c, u, y - 2, spread, 3, rim);
      pixelOval(c, u, y - 2, Math.max(0, spread - 1), 2, upper);
      rect(c, u - 1, y + 1, 3, 3, rim);
      rect(c, u - 1, y + 1, 2, 2, lower);
      rect(c, u, y - 3, 1, 1, "#fffeee");
    }
    rect(c, x, y - 2, 1, 5, "#4a324a");
  }

  function ring(c, x, y, r, k, color) {
    c.save();
    c.globalAlpha *= (1 - k) * 0.9;
    c.lineWidth = 0.8;
    c.strokeStyle = color;
    c.beginPath();
    c.ellipse(x, y, r, r * 0.19, 0, 0.2, 2 * PI - 0.2);
    c.stroke();
    c.restore();
  }

  function spring(c, t) {
    birds(c, t, false);
    for (let i = 0; i < 3; i++) {
      const p = i * 18 + t * (0.9 + 0.12 * i);
      const drift = 0.5 + 0.5 * cos(p * 0.53);
      const x = [109, 372, 786][i] + 52 * sin(p * 0.62) + 9 * drift * sin(p * 3);
      const y = [312, 303, 291][i] - drift * (58 + 17 * sin(p * 2.5)) + 3 * sin(p * 3.2);
      butterfly(c, x, y, p * 15 + drift * 14 + sin(p) * 4, i === 1);
    }
    for (let i = 0; i < 3; i++) {
      const k = (t / 2.25 + 0.38 * i) % 1;
      ring(c, [576, 610, 630][i], 351 - (i === 0 ? 2 : 0), (i ? 5 : 12) + k * 15, k, "#e5ffff");
    }
  }

  function beacon(c, strength) {
    glow(c, 571, 30, 11 + strength * 28, "#ffec88ba");
    rect(c, 568, 27, 6, 6, "#fff6b8");
    star(c, 571, 30, 2 + strength * 6, "#ffffea");
  }

  function skyLayer(c, l) {
    c.translate(0, l.horizon * (1 - l.sky / l.dy));
    c.scale(1, l.sky / l.dy);
  }

  function summer(c, t, l, quiet) {
    const dusk = state.opened.has(2) || state.opened.has(3);
    c.save();
    skyLayer(c, l);
    if (dusk) {
      c.save();
      const aspect = l.dx / l.sky;
      c.translate(184, l.horizon - 14 * aspect);
      c.scale(1, aspect);
      glow(c, 0, 0, 67, "#ffd273bb");
      pixelOval(c, 0, 0, 14, 14, "#ffea96");
      pixelOval(c, 0, -2, 13, 12, "#fff8d0");
      c.restore();
    }
    birds(c, t, true);
    const strength = reduceMotion ? 0.3 : Math.max(0, cos(t * 0.87)) ** 16;
    if (dusk || quiet || strength > 0.01) beacon(c, strength);
    c.restore();
    if (dusk) {
      for (let i = 0; i < 23; i++) {
        const s = sin(i * 35 + t * 1.65);
        const x = 183 + (6 + i * 1.28) * cos(i * 8.29) + 3 * s;
        const y = 257 + i * 3 + cos(t + i * 2);
        rect(c, x - 5, y, 7 + s * 4, 1, "#fff0a9d8");
        rect(c, x + 3, y + 1, 4, 1, "#ffcb785c");
      }
    }
  }

  function autumn(c, t) {
    for (const [x, y] of lamps) {
      const r = x === 643 ? 36 : 18;
      glow(c, x, y, r + sin(x + t * 2) * 2, "#ffc04388");
    }
    for (let i = 0; i < 9; i++) {
      const u = t * 0.94 + i * 1.49;
      const x = i * 87 + 45 + 23 * sin(3 * Math.floor(u) + i * 2);
      const y = 340 + 12 * sin(Math.floor(u) * 1.12 + i);
      ring(c, x, y, 1 + (u % 1) * 11, u % 1, "#ffe8cd");
    }
  }

  function winter(c, t) {
    // Backlight the existing folded curtain without covering the peaks.
    c.save();
    c.globalCompositeOperation = "screen";
    for (let i = 0; i < 12; i++) {
      const x = 228 + i * 29 + sin(t * 0.42 + i * 0.18) * 6;
      const y = (i < 4 ? 61 - 4 * i : 81 - (i - 4) * 12) - 4 * sin(t * 0.53 + i * 0.5);
      c.globalAlpha = 0.12 + 0.095 * sin(i * 0.83 - t);
      glow(c, x, y, 30, "#57ffc4");
    }
    c.restore();
    for (const [x, y] of chimneys) {
      for (let j = 0; j < 5; j++) {
        const u = (t * 0.22 + x * 0.01 + j * 0.2) % 1;
        const dx = (8 + 4 * sin(t + u)) * u + 3 * sin(u * 7 - t);
        c.save();
        c.globalAlpha = (1 - u) * 0.42;
        pixelOval(c, x + dx, y - 3 - 43 * u, 2 + u * 6, 4 + u * 5, "#e3e3ff");
        c.restore();
      }
    }
  }

  function response(c, event, age, v, layer) {
    const { kind, x, y, sc } = event;
    const k = reduceMotion ? 0.28 : age;
    c.save();
    c.globalAlpha = Math.min(1, (1 - age) * 3.5);
    if (kind === "water") {
      for (let i = 0; i < 3; i++) {
        const u = k - 0.12 * i;
        if (u < 0) break;
        ring(c, x, y, 1 + 29 * Math.sqrt(u), u, "#f7ffff");
      }
      for (let j = -2; j < 3; j++) {
        const u = k * 3;
        if (u < 1) star(c, x + j * 9 * u, y - (12 - 2 * Math.abs(j)) * sin(PI * u), 1, "#ffffe7");
      }
    } else if (kind === "leaves" || kind === "petals") {
      for (let j = -4; j <= 4; j++) {
        const u = k * (0.8 + 0.2 * sin(j * 7));
        const X = x + j * 9 * Math.sqrt(u) + 23 * sin(6 * u + j) * u;
        const Y = y - 22 * sin(PI * u) + u * (128 + 37 * sin(j * 4));
        c.save();
        c.translate(X, Y);
        c.rotate(j + 5 * u);
        const color = sc === 0 ? "#ffc2db" : "#ef6e21";
        pixelOval(c, 0, 0, 2 + sin(9 * u + j), 3, color);
        rect(c, 0, -2, 1, 4, sc === 0 ? "#fff9ee" : "#ffca62");
        c.restore();
      }
    } else if (kind === "beacon") {
      skyLayer(c, layer);
      const g = c.createLinearGradient(571, 30, 200, 125);
      g.addColorStop(0, "#fffadc30");
      g.addColorStop(1, "#fff1bd00");
      c.fillStyle = g;
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.moveTo(571, 30);
        c.lineTo(170, 61 + k * 117 - i * 6);
        c.lineTo(170, 85 + k * 117 + i * 6);
        c.fill();
      }
      beacon(c, 1);
    } else if (kind === "moths") {
      glow(c, x, y, 55, "#ffc54386");
      for (let j = 0; j < 2; j++) {
        const u = k * 8 + j * PI;
        const X = x + cos(u) * (20 + 20 * k);
        const Y = y + sin(u) * 19 - 29 * k;
        glow(c, X, Y, 10, "#ffde67b0");
        c.save();
        c.translate(X, Y);
        c.scale(0.65, 0.65);
        butterfly(c, 0, 0, u * 7, false);
        c.restore();
      }
    } else if (kind === "star") {
      const direction = x * layer.dx + layer.left > v.w / 2 ? -1 : 1;
      const distance = clamp(x + direction * 72, 165, 754) - x;
      const base = Math.min(y, 97 - 50 * Math.exp(-(((x - 537) / 132) ** 2)));
      const u = reduceMotion ? 0 : 1 - (1 - k) ** 3;
      for (let i = 0; i < 17; i++) {
        const a = u - i * 0.027;
        if (a < 0) break;
        const X = x + distance * a,
          Y = base + a * 22;
        if (!i) {
          glow(c, X, Y, 15, "#c2eeffbf");
          star(c, X, Y, 4, "#fff9e0");
        } else rect(c, X, Y + 2 * sin(i * 17 + k * 9), 2, 1, i < 9 ? "#ffffea" : "#c3e6ff99");
      }
    } else if (kind === "windows") {
      for (const [a, b] of [
        [292, 258],
        [342, 264],
        [691, 259],
      ]) {
        const u = Math.max(0, k - Math.abs(a - x) / 1400);
        glow(c, a, b, 37 * Math.min(1, u * 8) + 2, "#ffb73fa0");
        glow(c, a, 318, 24 * Math.min(1, u * 6) + 2, "#ffbd6487");
      }
    }
    c.restore();
  }

  function draw(c, v, t, sc, quiet) {
    if (sc >= 4) return;
    const l = layer(v, sc);
    if (quiet && !reduceMotion && rest !== sc && !events.length) settle(v, l, sc);
    rest = quiet ? sc : -1;
    c.save();
    c.translate(l.left, v.top);
    c.scale(l.dx, l.dy);
    if (reduceMotion) t = 1;
    if (sc === 0) spring(c, t);
    if (sc === 1) summer(c, t, l, quiet);
    if (sc === 2) autumn(c, t);
    if (sc === 3) winter(c, t);
    const now = performance.now() / 1000;
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i];
      const age = (now - e.at) / (reduceMotion ? 0.8 : 2.55);
      if (age >= 1 || sc !== e.sc) events.splice(i, 1);
      else response(c, e, age, v, l);
    }
    c.restore();
  }
  return { draw, tap, reset };
})();
