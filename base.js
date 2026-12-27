const $ = (id) => document.getElementById(id);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function icon(name) {
  return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
}

function randomSeed(seed) {
  let value = seed >>> 0;
  return function () {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function rgbMix(a, b, t) {
  const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const aa = parse(a),
    bb = parse(b);
  return "rgb(" + aa.map((n, i) => Math.round(lerp(n, bb[i], t))).join(",") + ")";
}

function dateText(date) {
  if (!date) return "Особенный день";
  const d = new Date(date + "T12:00:00");
  if (Number.isNaN(d.getTime())) return "Особенный день";
  return (
    d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" }) +
    ", " +
    d.toLocaleDateString("ru-RU", { weekday: "long" })
  );
}
function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}

function ellipse(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

function pixelOval(c, x, y, rx, ry, color) {
  for (let j = -Math.floor(ry); j <= ry; j++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))));
    rect(c, x - w, y + j, w * 2 + 1, 1, color);
  }
}

function line(c, x1, y1, x2, y2, color, size = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
  for (let i = 0; i <= n; i++) {
    rect(c, lerp(x1, x2, i / n), lerp(y1, y2, i / n), size, size, color);
  }
}

function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(255,190,100,0)");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function pixelHeart(c, x, y, s = 1, color = "#F45E70") {
  const rows = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === "1") rect(c, x + (i - 3) * s, y + j * s, s, s, color);
    }
  });
  rect(c, x - 2 * s, y + s, s, s, "#FFADAF");
}

function star(c, x, y, size, color) {
  rect(c, x - size, y, 2 * size + 1, 1, color);
  rect(c, x, y - size, 1, 2 * size + 1, color);
}

function pine(c, x, y, s = 1, season = 0, seed = 1) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(s, s);
  const winter = season === 0;
  const dark = winter ? "#203B48" : "#244638";
  const mid = winter ? "#38606A" : "#356749";
  const light = winter ? "#5B8086" : "#64915B";
  rect(c, -2, -14, 5, 14, "#583F3D");
  rect(c, 1, -12, 2, 11, "#956A4D");
  const rnd = randomSeed(seed * 23 + 19);
  for (let layer = 0; layer < 4; layer++) {
    const top = -46 + layer * 8;
    const width = 7 + layer * 3;
    const height = 13 + layer * 2;
    for (let j = 0; j < height; j++) {
      const w = Math.floor((width * j) / height);
      rect(c, -w, top + j, w * 2 + 1, 1, dark);
      rect(c, -w + 1, top + j, Math.max(1, w), 1, mid);
      if (j % 3 === 0) rect(c, -w, top + j, 3, 2, light);
    }
    rect(c, -width, top + height - 1, width * 2 + 1, 2, dark);
    if (winter) {
      for (let j = 0; j < height * 0.62; j++) {
        const w = Math.floor((width * j) / height) + 1;
        rect(c, -w, top + j, w * 2 + 1, 1, j < height * 0.43 ? "#E4EDF0" : "#A9C6D3");
      }
      for (let j = 0; j < 7; j++) {
        const px = Math.floor((rnd() - 0.5) * width * 1.65);
        rect(c, px, top + height * 0.6 + Math.abs(px) * 0.25, 3, 2, "#D3E6ED");
      }
    } else {
      for (let j = 0; j < 8; j++) {
        rect(c, (rnd() - 0.5) * width * 1.6, top + height * 0.75 + rnd() * 3, 2, 1, light);
      }
    }
  }
  c.restore();
}

function blossom(c, x, y, s = 1, seed = 1, summer = false) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(s, s);
  const rnd = randomSeed(seed + 98);
  rect(c, -3, -24, 7, 24, "#67443D");
  rect(c, -1, -23, 3, 22, "#9A6750");
  line(c, 0, -16, -12, -29, "#67443D", 3);
  line(c, 1, -15, 13, -29, "#67443D", 3);
  const colors = summer
    ? ["#285641", "#3B7350", "#609452", "#91AC58", "#A8BE65"]
    : ["#A75F70", "#D2818E", "#F2A7AB", "#FFD0C3", "#FFE3D2"];
  for (let j = 0; j < 16; j++) {
    const a = j * 2.4;
    const px = Math.cos(a) * (7 + rnd() * 10);
    const py = -31 + Math.sin(a) * (5 + rnd() * 8);
    pixelOval(c, px, py, 8 + rnd() * 3, 6 + rnd() * 3, colors[j % 3]);
  }
  for (let j = 0; j < 45; j++) {
    const px = (rnd() - 0.5) * 37;
    const py = -32 + (rnd() - 0.5) * 24;
    rect(c, px, py, 2 + rnd() * 3, 2, colors[2 + Math.floor(rnd() * 3)]);
  }
  c.restore();
}

function lamp(c, x, y, t = 0) {
  rect(c, x - 2, y - 28, 4, 28, "#493B40");
  rect(c, x, y - 27, 1, 25, "#907058");
  rect(c, x - 4, y - 2, 8, 2, "#493B40");
  glow(c, x, y - 32, 24 + Math.sin(t * 2) * 2, "rgba(255,191,90,.45)");
  rect(c, x - 5, y - 37, 11, 12, "#45333A");
  rect(c, x - 3, y - 35, 7, 8, "#F7AE50");
  rect(c, x - 2, y - 34, 4, 6, "#FFF0A5");
  rect(c, x - 6, y - 38, 13, 3, "#493541");
  rect(c, x - 4, y - 40, 9, 2, "#493541");
  rect(c, x - 2, y - 42, 5, 2, "#493541");
  rect(c, x - 5, y - 39, 10, 1, "#D3E7E5");
}

function cottage(c, x, y, s = 1, winter = true, t = 0) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(s, s);

  rect(c, -31, -39, 62, 39, "#593A3D");
  rect(c, -28, -36, 56, 34, "#A4684B");
  for (let j = -34; j < -3; j += 5) {
    rect(c, -28, j, 56, 1, "#80503F");
    rect(c, -27, j + 1, 54, 1, "#BA7F54");
  }

  rect(c, 13, -59, 8, 20, "#714743");
  rect(c, 12, -61, 10, 4, "#BD8061");
  if (winter) rect(c, 12, -62, 10, 2, "#E7EFF0");

  for (let j = 0; j < 27; j++) {
    const w = Math.round(8 + j * 1.1);
    rect(c, -w, -63 + j, w * 2 + 1, 1, "#543945");
    rect(c, -w + 2, -63 + j, w * 2 - 3, 1, j % 5 === 0 ? "#8A4D4E" : "#9D5150");
    if (winter && j < 22) {
      rect(c, -w + 1, -64 + j, Math.max(2, w * 1.8), 1, j > 18 ? "#AEC9D5" : "#E0EDEF");
    }
  }
  rect(c, -38, -37, 76, 4, "#533743");
  if (winter) rect(c, -37, -39, 74, 3, "#D1E4E9");

  [-19, 18].forEach((dx) => {
    glow(c, dx, -20, 19, "rgba(255,181,75,.30)");
    rect(c, dx - 6, -28, 13, 15, "#553A3B");
    rect(c, dx - 5, -27, 11, 12, "#F6AB50");
    rect(c, dx - 4, -26, 9, 10, "#FFDA79");
    rect(c, dx, -27, 1, 12, "#8F5B49");
    rect(c, dx - 5, -22, 11, 1, "#8F5B49");
    rect(c, dx - 7, -14, 15, 2, "#E3D6BD");
    rect(c, dx - 4, -25, 3, 3, "#FFF0B9");
  });

  rect(c, -7, -25, 14, 25, "#4A333B");
  rect(c, -5, -23, 10, 22, "#69403C");
  rect(c, -4, -21, 8, 7, "#EAAA5D");
  rect(c, 2, -11, 2, 2, "#F8DD8A");
  rect(c, -10, -3, 20, 4, "#4F3E45");
  rect(c, -13, 0, 26, 3, winter ? "#D7E4E9" : "#8B7956");

  for (let j = 0; j < 5; j++) {
    const q = (t * 0.3 + j / 5) % 1;
    pixelOval(
      c,
      17 + Math.sin(q * 6) * 5,
      -65 - q * 32,
      2 + q * 4,
      2 + q * 3,
      "rgba(229,225,218," + 0.28 * (1 - q) + ")",
    );
  }
  c.restore();
}

function snowman(c, x, y) {
  pixelOval(c, x, y - 6, 7, 7, "#B9D3DF");
  pixelOval(c, x - 1, y - 7, 6, 6, "#EBF2EE");
  pixelOval(c, x, y - 16, 5, 5, "#EAF3F3");
  rect(c, x - 6, y - 22, 12, 3, "#58404A");
  rect(c, x - 4, y - 26, 8, 5, "#58404A");
  rect(c, x - 5, y - 13, 10, 2, "#D65560");
  rect(c, x + 2, y - 12, 2, 5, "#D65560");
  rect(c, x - 2, y - 17, 1, 1, "#453140");
  rect(c, x + 2, y - 17, 1, 1, "#453140");
  rect(c, x, y - 15, 4, 1, "#E99448");
  rect(c, x, y - 8, 1, 1, "#58404A");
  rect(c, x, y - 5, 1, 1, "#58404A");
}

function makeIllustration(index, ratio) {
  const cn = document.createElement("canvas");
  const w = ratio >= 1 ? 240 : Math.round(240 * ratio);
  const h = ratio >= 1 ? Math.round(240 / ratio) : 240;
  cn.width = w;
  cn.height = h;
  const c = cn.getContext("2d");
  c.imageSmoothingEnabled = false;
  const rnd = randomSeed(1000 + index * 57);

  const palettes = [
    ["#344862", "#B5CED7", "#E4EBEB"],
    ["#253D57", "#B7C7D0", "#E1E8E8"],
    ["#302D4B", "#B5797E", "#97AAB7"],
    ["#9DCAD1", "#F6E4C3", "#86A464"],
    ["#679FB3", "#F4C8AD", "#80A76D"],
    ["#C28A62", "#FFE6BE", "#9F6E50"],
    ["#765C81", "#FFBC7B", "#5D8B99"],
    ["#79B7B7", "#F8DCA2", "#82A565"],
    ["#1B1B35", "#665177", "#283C45"],
  ];
  const palette = palettes[index];
  const sky = c.createLinearGradient(0, 0, 0, h * 0.75);
  sky.addColorStop(0, palette[0]);
  sky.addColorStop(1, palette[1]);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);

  const horizon = Math.floor(h * 0.57);
  const ground = palette[2];

  if ([2, 6, 8].includes(index)) {
    for (let n = 0; n < 75; n++) {
      let x = rnd() * w,
        y = rnd() * h * 0.5;
      if (rnd() < 0.15) star(c, x, y, 1, "#FFEEC0");
      else rect(c, x, y, 1, 1, "#EADFD2");
    }
  }

  if ([3, 4, 6, 7].includes(index)) {
    const sx = w * 0.68,
      sy = h * 0.35;
    glow(c, sx, sy, 38, "rgba(255,210,126,.6)");
    pixelOval(c, sx, sy, 14, 14, "#FFE8AA");
    for (let k = 0; k < 9; k++) {
      rect(c, w * rnd(), h * (0.12 + rnd() * 0.26), 10 + rnd() * 33, 2, "#FFDDB9A0");
    }
  }

  if (index === 8 || index === 2) {
    pixelOval(c, w * 0.73, h * 0.2, 12, 12, "#FBE9BB");
    pixelOval(c, w * 0.73 + 5, h * 0.2 - 3, 11, 11, palette[0]);
  }

  for (let layer = 0; layer < 3; layer++) {
    const col = [0, 1, 2].includes(index)
      ? ["#7C879D", "#576B7B", "#364F61"][layer]
      : index === 8
        ? ["#49405B", "#373D53", "#293748"][layer]
        : ["#9AA788", "#668A78", "#476F5C"][layer];
    for (let x = 0; x < w; x++) {
      const yy =
        horizon - 20 + layer * 10 + Math.sin(x * 0.046 + layer) * 7 + Math.sin(x * 0.085 + layer * 2) * 3;
      rect(c, x, yy, 1, h - yy, col);
    }
  }

  rect(c, 0, horizon, w, h - horizon, ground);

  for (let n = 0; n < 18; n++) {
    const x = rnd() * w;
    const y = horizon + rnd() * 10;
    if (index < 3 || index === 8 || index === 6) {
      pine(c, x, y, 0.36 + rnd() * 0.43, index < 3 ? 0 : 2, n + 5);
    } else {
      blossom(c, x, y, 0.32 + rnd() * 0.4, n + 8, index === 7);
    }
  }

  function flakes(count) {
    for (let i = 0; i < count; i++) {
      const x = rnd() * w,
        y = rnd() * h;
      rect(c, x, y, rnd() > 0.85 ? 2 : 1, 1, "#FFF5EBC9");
    }
  }

  function mug(x, y, s, color) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    pixelOval(c, 0, 2, 22, 5, "#392B3B50");
    pixelOval(c, 16, -14, 10, 12, color);
    pixelOval(c, 16, -14, 6, 8, "#D9C6AD");
    rect(c, -17, -29, 34, 26, color);
    pixelOval(c, 0, -3, 17, 5, color);
    rect(c, -13, -25, 5, 20, "#FFFFFF24");
    pixelOval(c, 0, -29, 17, 5, "#FFE9CD");
    pixelOval(c, 0, -29, 14, 4, "#6F4031");
    for (let i = 0; i < 5; i++) {
      rect(c, -10 + rnd() * 17, -32 + rnd() * 4, 4, 3, "#FAE9D3");
    }
    pixelHeart(c, -1, -20, 2, "#FFE3CE");
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 17; j++) {
        rect(c, -9 + i * 9 + Math.sin(j * 0.4 + i) * 2, -38 - j, 1, 2, "#FFFFFF85");
      }
    }
    c.restore();
  }

  if (index === 0) {
    pine(c, 25, horizon + 23, 1.4, 0, 9);
    pine(c, w - 20, horizon + 18, 1.5, 0, 11);
    cottage(c, w * 0.55, horizon + 4, 0.65, true, 1);
    rect(c, 0, h * 0.73, w, h * 0.3, "#855846");
    for (let y = h * 0.73; y < h; y += 13) {
      rect(c, 0, y, w, 2, "#533D3C");
      rect(c, 0, y + 2, w, 1, "#BC8660");
    }
    mug(w * 0.36, h * 0.87, 1.16, "#B84350");
    mug(w * 0.63, h * 0.88, 1.1, "#3B777B");
    flakes(95);
  }

  if (index === 1) {
    for (let x = 0; x < w; x++) {
      const y = h * 0.64 + Math.sin(x * 0.06) * 8;
      rect(c, x, y, 1, h - y, "#D4E0E6");
    }
    pine(c, 14, h * 0.75, 2.2, 0, 14);
    pine(c, w - 14, h * 0.72, 2.45, 0, 3);
    lamp(c, w * 0.24, h * 0.69, 2);
    snowman(c, w * 0.77, h * 0.71);
    person(c, w * 0.41, h * 0.84, 0, 0, 1.75);
    person(c, w * 0.62, h * 0.83, 1, 0.4, 1.75);
    pixelHeart(c, w * 0.52, h * 0.52, 2);
    flakes(190);
  }

  if (index === 2) {
    for (let y = horizon; y < h; y++) {
      const q = (y - horizon) / (h - horizon);
      rect(c, w * 0.52 - q * 65, y, 10 + q * 110, 1, "#C4B6B1");
    }
    for (let i = 0; i < 4; i++) {
      const y = horizon + i * 13;
      pine(c, 18 + i * 13, y, 1.4 - i * 0.12, 0, i);
      pine(c, w - 15 - i * 15, y, 1.5 - i * 0.12, 0, i + 3);
    }
    lamp(c, w * 0.33, h * 0.83, 2);
    lamp(c, w * 0.7, h * 0.78, 2);
    person(c, w * 0.48, h * 0.88, 0, 0, 1.1);
    person(c, w * 0.57, h * 0.88, 1, 0, 1.1);
    flakes(110);
  }

  if (index === 3) {
    for (let i = 0; i < 20; i++) {
      const y = horizon + rnd() * (h - horizon);
      rect(c, rnd() * w, y, 2 + rnd() * 7, 2, "#A9BD72");
    }
    blossom(c, 40, h * 0.75, 2.3, 9);
    blossom(c, w - 35, h * 0.76, 2.6, 7);
    pixelOval(c, w * 0.5, h * 0.86, 68, 15, "#AEC4B8");
    pixelOval(c, w * 0.53, h * 0.85, 60, 10, "#D2DED0");
    person(c, w * 0.42, h * 0.79, 0, 0.25, 1.8);
    person(c, w * 0.58, h * 0.79, 1, 0.6, 1.8);
    for (let i = 0; i < 80; i++) {
      rect(c, rnd() * w, rnd() * h, 2, 2, "#FFDED0");
    }
  }

  if (index === 4) {
    for (let y = horizon; y < h; y++) {
      const q = (y - horizon) / (h - horizon);
      const x = w * 0.51 + Math.sin(q * 5) * 15;
      rect(c, x - 8 - q * 58, y, 16 + q * 116, 1, "#D5AB76");
    }
    for (let i = 0; i < 5; i++) {
      blossom(c, 12 + i * 14, h * 0.8 - i * 4, 1.2, i);
      blossom(c, w - 8 - i * 14, h * 0.79 - i * 4, 1.25, i + 9);
    }
    person(c, w * 0.45, h * 0.88, 0, 0.7, 1.15);
    person(c, w * 0.54, h * 0.88, 1, -0.5, 1.15);
    for (let i = 0; i < 90; i++) {
      rect(c, rnd() * w, rnd() * h, 2, 1, "#FFD6C5");
    }
  }

  if (index === 5) {
    rect(c, 0, 0, w, h, "#C98965");
    for (let i = 0; i < 12; i++) {
      rect(c, i * 14, 0, 1, h, "#A86950");
    }
    rect(c, 12, 13, w - 24, 113, "#765044");
    rect(c, 17, 18, w - 34, 103, "#A4C8C6");
    pixelOval(c, w * 0.65, 52, 13, 13, "#FFE4A0");
    blossom(c, 38, 119, 1.3, 5);
    blossom(c, w - 22, 125, 1.45, 7);
    rect(c, w / 2 - 2, 15, 5, 110, "#FFF0C8");
    rect(c, 15, 70, w - 30, 5, "#FFF0C8");
    rect(c, 8, 123, w - 16, 6, "#F2D6B1");
    rect(c, 0, 144, w, h - 144, "#80503E");
    for (let y = 145; y < h; y += 15) {
      rect(c, 0, y, w, 1, "#C58A62");
    }
    pixelOval(c, 68, 196, 49, 19, "#EFE1C6");
    pixelOval(c, 68, 194, 41, 14, "#F9F0DA");
    pixelOval(c, 60, 190, 18, 8, "#B96F3C");
    pixelOval(c, 59, 188, 16, 7, "#E9A751");
    rect(c, 54, 183, 12, 8, "#FFE9A1");
    mug(99, 169, 0.78, "#568474");
    mug(35, 169, 0.74, "#C05556");
    for (let i = 0; i < 12; i++) {
      rect(c, rnd() * w, rnd() * 130, 1, 1, "#FFF4BD");
    }
  }

  if (index === 6) {
    rect(c, 0, horizon, w, h - horizon, "#638F9A");
    for (let i = 0; i < 120; i++) {
      const x = rnd() * w,
        y = horizon + rnd() * (h - horizon);
      rect(c, x, y, 3 + rnd() * 17, 1, Math.abs(x - w * 0.68) < 25 ? "#F6C78A" : "#9EB6B4");
    }
    for (let y = horizon + 7; y < h; y++) {
      const q = (y - horizon) / (h - horizon);
      const ww = 15 + q * 49;
      rect(c, w * 0.49 - ww, y, ww * 2, 1, Math.floor(y / 7) % 2 ? "#A46F4C" : "#BE895D");
      if (y % 7 === 0) rect(c, w * 0.49 - ww, y, ww * 2, 1, "#664C41");
    }
    for (let i = 0; i < 4; i++) {
      const y = horizon + 15 + i * 13;
      const dx = 21 + i * 13;
      rect(c, w * 0.49 - dx, y - 12, 4, 16, "#6D4D3B");
      rect(c, w * 0.49 + dx, y - 12, 4, 16, "#6D4D3B");
    }
    person(c, w * 0.45, h * 0.78, 0, 0, 1);
    person(c, w * 0.54, h * 0.78, 1, 0, 1);
    pixelHeart(c, w * 0.5, h * 0.46, 1);
  }

  if (index === 7) {
    blossom(c, 23, h * 0.78, 2.1, 22, true);
    blossom(c, w - 12, h * 0.7, 1.7, 33, true);
    for (let i = 0; i < 120; i++) {
      rect(c, rnd() * w, horizon + rnd() * (h - horizon), 2, 2, i % 3 === 0 ? "#EFDF8D" : "#A4B664");
    }
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 13; i++) {
        rect(c, 50 + i * 11 - j * 2, h * 0.61 + j * 7, 11, 7, (i + j) % 2 ? "#E7B8A2" : "#C95C60");
      }
    }
    pixelOval(c, 112, 138, 31, 11, "#EEE1CA");
    for (let i = 0; i < 14; i++) {
      const x = 91 + rnd() * 39,
        y = 132 + rnd() * 11;
      pixelOval(c, x, y, 4, 4, "#DA4350");
      rect(c, x - 1, y - 4, 3, 2, "#56854A");
    }
    mug(160, 135, 0.65, "#E8C478");
    mug(64, 142, 0.65, "#42776B");
    for (let i = 0; i < 12; i++) {
      star(c, rnd() * w, rnd() * h, 1, "#FFF2B2");
    }
  }

  if (index === 8) {
    for (let i = 0; i < 120; i++) {
      const x = rnd() * w,
        y = rnd() * h * 0.63;
      rect(c, x, y, 1, 1, "#FFE7B9");
      if (i % 14 === 0) star(c, x, y, 2, "#FFEBB7");
    }
    line(c, 48, 37, 84, 55, "#FFF2CC");
    line(c, 58, 43, 84, 55, "#FFFFFF");
    for (let i = 0; i < 17; i++) {
      pine(c, i * 16, h * 0.8 + rnd() * 30, 1 + rnd(), 2, i);
    }
    pixelOval(c, w * 0.5, h + 8, w * 0.75, h * 0.29, "#263D3D");
    person(c, w * 0.44, h * 0.86, 0, 0, 1.6);
    person(c, w * 0.57, h * 0.86, 1, 0, 1.6);
    for (let i = 0; i < 24; i++) {
      star(c, rnd() * w, h * 0.65 + rnd() * h * 0.3, 1, "#E6D477");
    }
  }

  for (let i = 0; i < w * h * 0.04; i++) {
    const a = rnd() * 0.07;
    rect(
      c,
      rnd() * w,
      rnd() * h,
      1,
      1,
      rnd() > 0.5 ? "rgba(255,241,200," + a + ")" : "rgba(46,30,45," + a + ")",
    );
  }

  const result = document.createElement("canvas");
  result.width = w * 3;
  result.height = h * 3;
  const rc = result.getContext("2d");
  rc.imageSmoothingEnabled = false;
  rc.drawImage(cn, 0, 0, result.width, result.height);
  return result.toDataURL("image/png");
}

function buildWave(id) {
  const rnd = randomSeed(id.length * 134);
  const box = $(id);
  for (let i = 0; i < 43; i++) {
    const bar = document.createElement("i");
    bar.style.setProperty("--h", 8 + rnd() * 26 + "px");
    bar.style.setProperty("--delay", -rnd() * 0.8 + "s");
    box.append(bar);
  }
}
function readPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Выберите файл изображения."));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error("Фотография больше 15 МБ. Выберите файл поменьше."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Не удалось прочитать файл."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Этот формат не удалось открыть. Попробуйте JPG, PNG или WebP."));
      image.onload = () => {
        try {
          const limit = 1800;
          const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
          const cn = document.createElement("canvas");
          cn.width = Math.max(1, Math.round(image.naturalWidth * scale));
          cn.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const c = cn.getContext("2d");
          c.fillStyle = "#FFF9ED";
          c.fillRect(0, 0, cn.width, cn.height);
          c.drawImage(image, 0, 0, cn.width, cn.height);
          resolve({
            src: cn.toDataURL("image/jpeg", 0.9),
            ratio: cn.width / cn.height,
            name: file.name,
          });
        } catch (error) {
          reject(new Error("Не удалось обработать фотографию."));
        }
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
