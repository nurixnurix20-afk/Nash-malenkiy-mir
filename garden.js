"use strict";

// Coordinates use the same 128-unit figure as Couple. Timber, flowers and
// upholstery are static sprites. Only the suspension and seat move each frame.
const Garden = (() => {
  const edge = "#341d35",
    bronze = "#733c30",
    gold = "#ffbf64";
  const themes = [
    ["#fff4c2", "#fc8760", "#eb4558", "#a42e4c"],
    ["#fff2e4", "#ffa4b4", "#f06a91", "#a93a65"],
    ["#fffbe6", "#d0effe", "#8dabe6", "#5a5493"],
  ];
  const frames = new Map();
  let seat;
  const unit = 128;
  function sprite(w, h, x, y, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d");
    c.translate(x, y);
    draw(c);
    return canvas;
  }

  function bolt(c, x, y) {
    pixelOval(c, x, y, 3, 3, edge);
    pixelOval(c, x, y, 2, 2, bronze);
    rect(c, x - 1, y - 1, 3, 2, gold);
    rect(c, x - 1, y - 1, 1, 1, "#fff4bd");
  }

  // Cut timber with a narrow edge facing the sunset, dark end grain on the right.
  function plank(c, left, right, y, h, seed) {
    const w = right - left;
    rect(c, left - 1, y + 1, w + 2, h - 2, edge);
    rect(c, left, y, w, h, edge);
    rect(c, left + 1, y + 1, w - 2, h - 2, "#713139");
    rect(c, left + 1, y + 1, w - 2, h - 4, "#be5d3e");
    rect(c, left + 1, y + 1, w - 2, 2, "#ef9257");
    rect(c, left + 3, y + 1, w - 6, 1, "#ffbe75");
    for (let i = 0; i < w / 7; i++) {
      const x = left + 3 + Math.floor(seed() * (w - 9));
      const b = y + 3 + Math.floor(seed() * (h - 6));
      const color = i % 3 ? "#8e4140" : "#f29852";
      rect(c, x, b, Math.min(right - x - 3, 3 + seed() * 13), 1, color);
    }
    rect(c, right - 5, y + 2, 4, h - 4, bronze);
    rect(c, right - 4, y + 2, 1, h - 6, "#d1733f");
    rect(c, left + 1, y + 2, 1, h - 5, "#fdb462");
  }

  function timber(c, a, b, width, rear) {
    const palette = rear
      ? [edge, "#442238", "#69323b", "#914437", "#c16c42"]
      : [edge, "#5b2b35", "#9a473d", "#ca6743", "#ffa864"];
    const [x0, y0] = a,
      [x1, y1] = b;
    const count = Math.max(Math.abs(x0 - x1), Math.abs(y0 - y1));
    for (let pass = 0; pass < 5; pass++) {
      const thick = [width + 2, width, width - 3, 3, 1][pass];
      for (let j = 0; j <= count; j++) {
        const d = j / count,
          x = lerp(x0, x1, d) - width / 2,
          y = lerp(y0, y1, d);
        const shift = [-1, 0, 2, width - 5, width - 3][pass];
        rect(c, x + shift, y - thick / 2, thick, thick, palette[pass]);
      }
    }
    for (const [u, v] of [
      [0.06, 0.22],
      [0.32, 0.37],
      [0.54, 0.67],
      [0.8, 0.93],
    ]) {
      const offset = u > 0.5 ? -2 : 1;
      line(c, lerp(x0, x1, u) + offset, lerp(y0, y1, u), lerp(x0, x1, v) + offset, lerp(y0, y1, v), palette[1]);
    }
  }

  function sprig(c, x, y, seed, colors, flower) {
    const greens = ["#372637", "#425031", "#758336", "#b1b446", "#f0cc68"];
    for (let j = 0; j < 5; j++) {
      const a = seed() * Math.PI * 2;
      const X = x + Math.sin(a) * 6,
        Y = y + Math.cos(a) * 5;
      const k = 1 + Math.floor(seed() * 2);
      pixelOval(c, X, Y, 4, 3, greens[0]);
      pixelOval(c, X, Y, 3, 2, greens[k]);
      rect(c, X - 2, Y - 1, 4, 1, greens[k + 1]);
      rect(c, X - 2, Y - 2, 2, 1, greens[k + 2]);
    }
    if (!flower) return;
    for (const [a, b] of [
      [0, -3],
      [-3, -1],
      [3, -1],
      [-2, 2],
      [2, 2],
    ]) {
      pixelOval(c, x + a, y + b, 3, 3, colors[3]);
      pixelOval(c, x + a, y + b - 1, 2, 2, colors[1]);
      rect(c, x + a - 1, y + b - 2, 2, 1, colors[0]);
    }
    pixelOval(c, x, y, 3, 2, colors[3]);
    rect(c, x - 1, y - 2, 3, 3, colors[2]);
    rect(c, x - 2, y - 2, 3, 1, colors[0]);
    rect(c, x, y, 2, 1, "#ffda67");
  }

  function frame(theme) {
    if (frames.has(theme)) return frames.get(theme);
    const colors = themes[theme] || themes[0];
    const canvas = sprite(264, 210, 132, 188, (c) => {
      const seed = randomSeed(9236);
      // Each side forms its own A-frame. The far feet are higher up the lawn.
      for (const d of [-1, 1]) {
        c.save();
        c.scale(d, 1);
        timber(c, [89, -153], [82, -21], 11, true);
        timber(c, [83, -60], [104, -52], 8, true);
        timber(c, [91, -153], [109, -6], 13, false);
        timber(c, [61, -154], [97, -119], 10, false);
        bolt(c, 95, -120);
        rect(c, 101, -14, 16, 8, edge);
        rect(c, 102, -13, 14, 2, "#d18851");
        rect(c, 102, -10, 14, 3, "#6b3940");
        bolt(c, 101, -53);
        c.restore();
      }
      plank(c, -111, 111, -165, 16, seed);
      for (const d of [-1, 1]) {
        bolt(c, d * 90, -157);
        const x = d * 61;
        rect(c, x - 5, -165, 11, 17, edge);
        rect(c, x - 4, -164, 4, 16, "#ad5d37");
        rect(c, x - 2, -164, 2, 16, gold);
        rect(c, x + 1, -164, 3, 16, "#65303c");
        bolt(c, x, -156);
        pixelOval(c, x, -147, 5, 6, edge);
        pixelOval(c, x, -147, 3, 4, "#e49852");
        pixelOval(c, x, -147, 2, 2, bronze);
      }
      // A low vine follows the left brace and the top beam. The brass rings
      // and the ends of the ropes remain visible even at phone resolution.
      for (const d of [-1, 1]) {
        const count = d < 0 ? 15 : 7;
        for (let j = 0; j < count; j++) {
          const x = j < 7 ? d * (96 - j) : d * (90 - (j - 6) * 9);
          const y = j < 7 ? -117 - j * 8 : -167;
          sprig(c, x + seed() * 8 - 4, y + seed() * 6 - 3, seed, colors, j % 3 === 0);
        }
        for (let i = 0; i < 35; i++) {
          const x = d * (75 + seed() * 42);
          const y = -15 + seed() * 18;
          const h = 3 + seed() * 11;
          line(c, x, y, x + seed() * 7 - 3, y - h, i % 2 ? "#7a8637" : "#403d33", 2);
          rect(c, x, y - h + 1, 2, 2, "#d6bd56");
        }
        for (let i = 0; i < 8; i++) {
          sprig(c, d * (78 + seed() * 39), -15 + seed() * 16, seed, colors, i % 3 === 0);
        }
        for (let i = 0; i < 12; i++) {
          const x = d * (72 + seed() * 48),
            y = -4 + seed() * 10;
          rect(c, x, y, 3, 1, "#6c772e");
          rect(c, x, y - 1, 2, 1, "#bec958");
        }
      }
      // Six miniature bulbs fastened to a catenary between the hinges.
      for (let x = -58; x <= 58; x++) rect(c, x, -149 + 9 * (1 - (x / 58) ** 2), 2, 2, edge);
      for (let x = -45; x <= 45; x += 18) {
        const y = -149 + 9 * (1 - (x / 58) ** 2);
        rect(c, x - 1, y, 3, 5, edge);
        pixelOval(c, x, y + 5, 2, 3, colors[1]);
        rect(c, x - 1, y + 3, 3, 3, colors[0]);
      }
    });
    frames.set(theme, canvas);
    return canvas;
  }
  function bench() {
    if (!seat)
      seat = sprite(150, 80, 75, 78, (c) => {
        const seed = randomSeed(341);
        for (const d of [-1, 1]) {
          rect(c, d * 56 - 4, -65, 8, 44, edge);
          rect(c, d * 56 - 3, -64, 5, 41, "#a95842");
        }
        for (const y of [-61, -49, -37]) {
          plank(c, -59, 59, y, 11, seed);
          for (const d of [-1, 1]) bolt(c, d * 54, y + 5);
        }
        rect(c, -65, -29, 130, 13, edge);
        rect(c, -64, -28, 128, 11, "#77363b");
        rect(c, -63, -28, 126, 5, "#fab070");
        rect(c, -62, -27, 124, 3, "#dc7849");
        rect(c, -62, -22, 124, 2, "#a24e3d");
        for (const d of [-1, 1]) {
          rect(c, d * 59 - 4, -44, 8, 24, edge);
          rect(c, d * 59 - 2, -43, 4, 21, "#a34c3d");
          plank(c, d * 59 - 7, d * 59 + 7, -45, 8, seed);
          bolt(c, d * 60, -22);
        }
      });
    return seat;
  }
  function layout({ W, H, w = W, top = 0, offset = 0 }) {
    const u = 0.403,
      x = W * u - offset;
    const ground = top + 0.735 * H;
    const size = Math.min(0.202 * H, 0.136 * W, 0.335 * w);
    return { u, x, ground, size, y: ground - 0.53 * size, r: 0.6 * size };
  }
  function suspension(c, a, b, x, y) {
    line(c, a - 2, b, x - 2, y, edge, 4);
    line(c, a - 1, b, x - 1, y, "#d98648", 2);
    for (let j = 0; j < y - b - 1; j += 4) {
      rect(c, lerp(a, x, j / (y - b)) - 1, b + j, 1, 2, "#ffda85");
    }
  }
  function render(c, v, t, p, riders, theme) {
    const { x, ground, size } = v;
    const scale = size / unit;
    const growth = clamp(p, 0, 1);
    const time = reduceMotion ? 0 : t;
    // Projection of the pendulum onto the lawn from slightly above. The seat
    // rises at both ends of its arc; moving towards us also makes it larger.
    const angle = (riders ? 0.142 : 0.047) * Math.sin(time * Math.sqrt(9.81 / 1.58));
    const z = 110 * Math.sin(angle);
    const fy = -13 + z * 0.29 - 110 * (1 - Math.cos(angle)),
      k = 1 + z * 0.0025;
    c.save();
    c.globalAlpha *= growth;
    c.save();
    c.translate(x, ground);
    c.scale(scale, scale);
    c.imageSmoothingEnabled = false;
    ellipse(c, 0, -6, 121, 13, "#160d353d");
    ellipse(c, 0, -7 + z * 0.32, 68 * k, 8 * k, "#1b10395e");
    for (const d of [-1, 1]) {
      pixelOval(c, d * 89, -15, 21, 6, "#26123763");
      pixelOval(c, d * 106, 0, 17, 4, "#24133784");
    }
    c.drawImage(frame(theme), -132, -188);
    for (const d of [-1, 1]) {
      suspension(c, d * 61, -146, d * 62 * k, fy - 68 * k);
      suspension(c, d * 62 * k, fy - 70 * k, d * 55 * k, fy - 57 * k);
    }
    c.save();
    c.translate(0, fy);
    c.scale(k, k);
    c.drawImage(bench(), -75, -78);
    c.restore();
    for (let sx = -45; sx <= 45; sx += 18) {
      const y = -144 + 9 * (1 - (sx / 58) ** 2);
      glow(c, sx, y, 13 + Math.sin(time + sx) * 1.5, "#ffbd5461");
    }
    c.restore();
    if (riders) riders(c, x, ground + fy * scale, size * k);
    c.save();
    c.translate(x, ground + fy * scale);
    c.scale(scale * k, scale * k);
    for (const d of [-1, 1]) {
      suspension(c, d * 62, -70, d * 64, -23);
      bolt(c, d * 62, -69);
      bolt(c, d * 64, -23);
    }
    c.restore();
    c.restore();
    return v;
  }
  function swing(c, v, t, p = 1, riders = null, theme = 0) {
    const q = layout(v);
    if (p <= 0 || q.x + q.size < 0 || q.x - q.size > (v.w ?? v.W)) return q;
    return render(c, q, t, p, riders, theme);
  }
  // An intimate view of the same lakeside lawn, using the existing painted
  // background rather than laying a second swing over the painted final home.
  function porch(c, image, t, riders, theme = 0, age = 2) {
    const w = c.canvas.width,
      h = c.canvas.height;
    const entrance = reduceMotion ? 1 : 1 - Math.pow(1 - clamp(age / 1.4, 0, 1), 3);
    const zoom = 0.95 + 0.05 * entrance,
      time = reduceMotion ? 0 : t;
    const H = Math.max(h * 1.04, (w * 941) / 1672) * (0.966 + 0.034 * entrance);
    const W = Math.max(w, (H * 1672) / 941);
    const top = Math.max(h - H, Math.min(0, h * 0.485 - H * 0.501));
    const left = (w - W) * 0.5;
    c.save();
    c.drawImage(image, left, top, W, H);
    c.fillStyle = "#22123a38";
    c.fillRect(0, 0, w, h);
    const rnd = randomSeed(11237);
    for (let i = 0; i < 57; i++) {
      const a = rnd(),
        b = rnd(),
        s = rnd(),
        x = w * a,
        y = top + H * (0.51 + 0.063 * b);
      const pulse = Math.sin(27 * a + time * (0.8 + 1.12 * s));
      if (pulse > 0) rect(c, x, y, (w * 0.013 * s + 2) * pulse, h / 800, "#ffd7afaa");
    }
    const size = Math.min(0.492 * w, 0.416 * h) * zoom;
    const ground = clamp(top + H * 0.738, h * 0.68, h * 0.8);
    render(c, { x: w / 2, ground, size }, time, 1, riders, theme);
    for (let i = 0; i < 30; i++) {
      const f = rnd(),
        s = rnd(),
        v = rnd(),
        k = Math.sin(50 * v + time * (0.66 + s));
      if (k < 0.1) continue;
      const x = w * (f + 0.026 * Math.sin(time * (0.31 + v * 0.5) + 25 * s)),
        y = h * (0.55 + 0.41 * s + 0.035 * Math.sin(time * 0.7 + 42 * f));
      const r = h / 490;
      c.globalAlpha = 0.78 * k;
      glow(c, x, y, r * 6, "#ffc54ba1");
      rect(c, x, y, r, r, "#fff5a8");
    }
    c.restore();
  }
  let badge;
  function token() {
    if (!badge) {
      const canvas = sprite(264, 264, 0, 0, (c) => render(c, { x: 132, ground: 215, size: 128 }, 0, 1, null, 0));
      badge = '<img class="item frameBadge" alt="" src="' + canvas.toDataURL() + '">';
    }
    return badge;
  }
  return { layout, swing, porch, token };
})();
