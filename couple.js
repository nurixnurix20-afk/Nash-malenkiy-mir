"use strict";
// Compact, versioned wardrobe. Only palette and cut indices travel in a gift.
const Couple = (() => {
  const tones = ["#ffdeb2", "#f7bd89", "#da905c", "#ae6746", "#784536"];
  const hair = ["#302535", "#65372c", "#a05430", "#bd8c55", "#958788"];
  const fabrics = [
    "#fff1d2",
    "#efa9a1",
    "#b55365",
    "#ed8651",
    "#cb984b",
    "#927059",
    "#87a784",
    "#26685e",
    "#8eb8cf",
    "#33557c",
    "#9e85b3",
    "#383044",
  ];
  const colors = [
    "Сливочный",
    "Пудровый",
    "Вишня",
    "Коралл",
    "Мёд",
    "Кофе",
    "Шалфей",
    "Изумруд",
    "Небо",
    "Сапфир",
    "Сирень",
    "Графит",
  ];
  const fields = [
    [
      ["Верх", ["Рубашка", "Свитер", "Худи", "Камис", "Пальто"]],
      ["Цвет верха", colors, fabrics],
      ["Брюки", ["Брюки", "Джинсы"]],
      ["Цвет брюк", colors, fabrics],
      ["Волосы", ["Волнистые", "Короткие", "Кудри"]],
      ["Цвет волос", ["Чёрные", "Каштановые", "Рыжие", "Русые", "Седые"], hair],
      ["Борода", ["Нет", "Короткая", "Длинная"]],
      ["Головной убор", ["Нет", "Куфи", "Тюбетейка", "Шапка"]],
      ["Тон кожи", ["Светлый", "Персиковый", "Золотистый", "Смуглый", "Тёмный"], tones],
      ["Очки", ["Нет", "Есть"]],
    ],
    [
      ["Наряд", ["Платье", "Абая", "Пальто"]],
      ["Цвет наряда", colors, fabrics],
      ["Платок", ["Хиджаб", "Длинный химар", "Никаб"]],
      ["Цвет платка", colors, fabrics],
      ["Аксессуар", ["Нет", "Брошь", "Сумочка"]],
      ["Тон кожи", ["Светлый", "Персиковый", "Золотистый", "Смуглый", "Тёмный"], tones],
      ["Очки", ["Нет", "Есть"]],
    ],
  ];
  // Outfit changes leave physical traits untouched.
  const outfits = [
    ["Прогулка", [0, 0, 0, 5, 0], [0, 0, 0, 1, 1], 0],
    ["Никах", [3, 0, 0, 0, 1], [1, 0, 1, 0, 1], 0],
    ["Домашний уют", [2, 6, 1, 9, 0], [0, 1, 0, 0, 0], 4],
    ["Осенняя прогулка", [4, 5, 0, 11, 0], [2, 4, 0, 2, 2], 2],
    ["Зимняя сказка", [4, 9, 0, 11, 3], [2, 2, 1, 0, 1], 3],
    ["Восточная классика", [3, 7, 0, 11, 2], [1, 7, 2, 11, 1], 1],
    ["Вечер вдвоём", [1, 11, 0, 11, 0], [0, 10, 0, 11, 2], 5],
  ];
  function initial() {
    return [
      [0, 0, 0, 5, 0, 1, 1, 0, 1, 0],
      [0, 0, 0, 1, 1, 1, 0],
    ];
  }
  function apply(pair, i) {
    const [, man, woman] = outfits[i];
    pair[0].splice(0, 4, ...man.slice(0, 4));
    pair[0][7] = man[4];
    pair[1].splice(0, 5, ...woman);
  }
  function selected(pair) {
    return outfits.findIndex(
      ([, m, w]) => m.every((v, k) => v === pair[0][k === 4 ? 7 : k]) && w.every((v, k) => v === pair[1][k]),
    );
  }
  function valid(pair) {
    return (
      Array.isArray(pair) &&
      pair.length === 2 &&
      fields.every(
        (group, i) =>
          Array.isArray(pair[i]) &&
          pair[i].length === group.length &&
          group.every(
            ([, options], j) => Number.isInteger(pair[i][j]) && pair[i][j] >= 0 && pair[i][j] < options.length,
          ),
      )
    );
  }

  // On a 64-pixel grid, feet stay on the ground through the support part of a stride.
  // Keep a small pool of reusable raster frames rather than repainting each pixel
  // on every display refresh. Keys include pose, layers and orientation of the arm.
  let c;
  const frames = new Map();
  const ink = "#372036",
    rim = "#ffdc8a",
    amber = "#b76639",
    shoe = "#63352e";
  const ramps = new Map();
  function ramp(base) {
    if (!ramps.has(base))
      ramps.set(base, [
        rgbMix(base, ink, 0.68),
        rgbMix(base, "#58213b", 0.34),
        base,
        rgbMix(base, "#fff0bb", 0.34),
        rgbMix(base, "#fff4d2", 0.7),
      ]);
    return ramps.get(base);
  }
  function box(color, x, y, w = 1, h = 1) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  // Polygon scanlines keep cloth edges crisp, including on fractional screen scales.
  function poly(color, ...pts) {
    let lo = 100,
      hi = -100;
    for (let i = 1; i < pts.length; i += 2) {
      lo = Math.min(lo, pts[i]);
      hi = Math.max(hi, pts[i]);
    }
    c.fillStyle = color;
    for (let row = Math.round(lo); row < Math.round(hi); row++) {
      const edges = [],
        y = row + 0.5;
      for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
        const a = pts[i + 1],
          b = pts[j + 1];
        if (a > y !== b > y) edges.push(Math.round(pts[i] + ((y - a) * (pts[j] - pts[i])) / (b - a)));
      }
      edges.sort((a, b) => a - b);
      for (let i = 0; i < edges.length - 1; i += 2) c.fillRect(edges[i], row, edges[i + 1] - edges[i], 1);
    }
  }
  function oval(color, x, y, w, h) {
    pixelOval(c, Math.round(x), Math.round(y), w, h, color);
  }
  function stroke(col, x, y, X, Y, r = 0) {
    const n = Math.max(Math.abs(x - X), Math.abs(y - Y), 1);
    for (let i = 0; i <= n; i++) box(col, lerp(x, X, i / n) - r, lerp(y, Y, i / n) - r, 1 + 2 * r, 1 + 2 * r);
  }
  function jewel(x, y) {
    oval(amber, x, y, 2, 2);
    box(rim, x - 1, y - 1, 3, 3);
    box("#ffffed", x - 1, y - 1);
    box("#c45246", x, y);
    box(rim, x, y + 3, 1, 2);
  }
  function leg(pants, phase, far, jeans, walking, bob) {
    const swing = walking ? Math.cos(phase) : 0;
    const lift = walking ? Math.max(0, Math.sin(phase)) : 0;
    const hip = far ? 2 : -2,
      dx = Math.round(hip + (walking ? swing * 10 : hip * 0.6));
    const knee = Math.round((dx + hip) * 0.5 + lift * 4),
      ankle = 60 - bob - Math.round(lift * 5);
    const mid = 49 - Math.round(lift * 2),
      cloth = pants[far ? 1 : 2];
    for (const [color, r] of [
      [ink, 4],
      [cloth, 3],
    ]) {
      stroke(color, hip, 39, knee, mid, r);
      stroke(color, knee, mid, dx, ankle - 2, r);
    }
    stroke(pants[0], hip - 3, 40, knee - 3, mid);
    stroke(pants[0], knee - 3, mid, dx - 3, ankle - 2);
    stroke(pants[far ? 2 : 3], knee + 2, mid + 1, dx + 2, ankle - 3);
    box(pants[1], knee - 2, mid, 4);
    if (jeans) box(pants[3], dx - 3, ankle - 3, 7, 2);
    poly(ink, dx - 4, ankle - 1, dx + 3, ankle - 1, dx + 8, ankle + 1, dx + 8, ankle + 4, dx - 4, ankle + 4);
    box(shoe, dx - 3, ankle, 6, 3);
    box("#934f38", dx + 2, ankle + 1, 4, 2);
    box("#eba960", dx + 2, ankle + 1, 3);
    box("#482639", dx - 3, ankle + 2, 10);
  }
  function sleeve(cloth, skin, handX, handY, near, cuff) {
    const x = near ? -3 : 3,
      X = Math.round(handX),
      Y = Math.round(handY);
    const joint = Math.round((x + X) * 0.5) - 1,
      mid = Math.round((26 + Y) * 0.5) + 2;
    const wrist = Math.round(lerp(joint, X, 0.58)),
      end = Math.round(lerp(mid, Y, 0.48));

    for (const [color, r] of [
      [ink, 4],
      [cloth[near ? 2 : 1], 3],
    ]) {
      for (const [a, b, u, v] of [
        [x, 27, joint, mid],
        [joint, mid, wrist, end],
      ]) {
        const n = Math.max(Math.abs(a - u), Math.abs(b - v), 1);
        for (let i = 0; i <= n; i++) oval(color, lerp(a, u, i / n), lerp(b, v, i / n), r, r);
      }
    }
    stroke(cloth[near ? 3 : 2], x - 1, 25, joint - 1, mid - 2, 1);
    stroke(cloth[0], joint - 3, mid + 2, wrist - 3, end + 2);
    box(cloth[1], joint - 2, mid, 4);
    box(cuff ? rim : cloth[3], wrist - 3, end + 1, 7);
    box(cloth[0], wrist - 3, end + 2, 7);
    oval(ink, X, Y, 3, 2);
    oval(skin[2], X, Y, 2, 1);
    box(skin[3], X - 1, Y - 1, 2);
    box(skin[1], X - 1, Y + 1, 3);
  }
  function coat(cloth, cut, female, flare, bob) {
    const long = female || cut >= 3;
    const y = long ? (female ? 60 : cut === 3 ? 55 : 48) - bob : 40;
    const l = long ? -12 - flare : -8,
      r = long ? 12 + flare : 9;
    poly(ink, -8, 26, -4, 21, 5, 21, 9, 26, 9, 37, r + 1, y, l - 1, y, -9, 37);
    poly(cloth[2], -7, 26, -3, 23, 4, 23, 8, 26, 8, 37, r - 1, y - 1, l + 1, y - 1, -7, 37);
    poly(cloth[1], -7, 26, 0, 30, -1, 38, l + 5, y - 1, l + 1, y - 1, -7, 37);
    poly(cloth[3], 4, 25, 7, 27, 6, 37, r - 3, y - 2, 5, y - 2);
    if (long) {
      poly(cloth[0], -5, 37, l + 5, y - 1, l + 3, y - 1);
      poly(cloth[1], 0, 39, 2, y - 1, -2, y - 1);
      poly(cloth[3], -2, 39, -4, y - 2, -7, y - 2);
      box(cloth[0], l + 1, y - 2, r - l - 2);
      const formal = female ? cut === 1 : cut === 3;
      if (formal) {
        box(rim, l + 2, y - 3, r - l - 4);
        for (let i = l + 4; i < r - 2; i += 4) box(rim, i, y - 5);
      }
      if (cut !== 0) {
        box(cloth[0], 3, 27, 1, y - 29);
        box(formal ? rim : cloth[3], 4, 27, 1, y - 30);
        for (let i = 31; i < 45; i += 4) box(amber, 5, i, 2, 2);
      }
      if (female ? cut === 2 : cut === 4) {
        box(cloth[0], -8, 34, 17, 3);
        box(rim, 2, 34, 4, 3);
        box(amber, 3, 35, 2);
        poly(cloth[1], -4, 24, 7, 32, 1, 23);
        box(cloth[3], -7, 40, 5, 2);
      }
    } else {
      box(cloth[1], -7, 37, 15, 2);
      if (cut === 0) {
        box(cloth[1], 4, 25, 1, 14);
        for (let j = 28; j < 39; j += 4) box(cloth[0], 5, j);
        poly(cloth[1], -4, 22, 6, 25, 2, 30);
        poly(cloth[4], -3, 22, 5, 25, 2, 28);
      } else if (cut === 1) {
        for (let x = -7; x < 8; x += 4) {
          box(cloth[0], x, 38);
          box(rim, x, 30, 2, 2);
          box(rim, x + 2, 32, 2, 2);
        }
        box(cloth[0], -5, 23, 11, 3);
      } else {
        poly(ink, -7, 20, 3, 23, -7, 32, -12, 28);
        poly(cloth[1], -7, 21, 1, 23, -7, 30, -11, 28);
        box(cloth[4], 4, 25, 1, 6);
        box(cloth[4], 7, 26, 1, 4);
        box(cloth[1], 1, 34, 7, 3);
        box(cloth[3], 3, 33, 5);
      }
    }
  }
  function face(skin, blink, glasses, female) {
    oval(ink, 1, 13, 11, 10);
    oval(skin[1], 1, 13, 10, 9);
    oval(skin[2], 3, 14, 8, 8);
    box(skin[3], 7, 12, 3, 3);
    box(skin[3], 10, 16, 2, 1);
    box(skin[1], 2, 17, 3, 1);
    box(ink, 5, 11, 3);
    box(ink, 8, 12);
    if (blink) box(ink, 5, 16, 4);
    else {
      box(ink, 6, 14, 2, 4);
      box("#fffaf2", 6, 14);
      if (female) box(ink, 5, 14);
    }
    box(skin[0], 8, 19, 2);
    box(skin[0], 7, 18);
    if (glasses) {
      box(ink, -1, 14, 5);
      box(ink, 3, 13, 8);
      box(ink, 3, 14, 1, 4);
      box(ink, 10, 14, 1, 4);
      box(ink, 4, 18, 6);
      box("#fff6e2", 4, 14, 1, 2);
    }
  }
  function manHead(p, skin, blink) {
    const [, , , , style, hue, beard, hat, , glasses] = p;
    const h = ramp(hair[hue]);
    face(skin, blink, glasses, false);
    if (beard) {
      const length = beard === 2 ? 5 : 0;
      poly(ink, -2, 14, 2, 18, 6, 20, 11, 18, 10, 23 + length, 6, 25 + length, -3, 21);
      poly(h[2], -1, 16, 4, 21, 10, 20, 9, 22 + length, 6, 24 + length, -2, 20);
      box(h[3], 7, 21, 2, 1 + length);
      box(h[1], 3, 21, 1, 2);
    }
    oval(ink, -5, 13, 7, 8);
    oval(h[1], -5, 13, 6, 7);
    oval(ink, 0, 8, 11, 7);
    oval(h[2], 0, 8, 10, 6);
    // Reveal the forehead, temple and eye outside the sideburn.
    poly(skin[2], 1, 12, 6, 9, 10, 10, 11, 16, 8, 18, 4, 18, 1, 16);
    box(skin[1], 2, 17, 3);
    box(skin[3], 8, 12, 2, 3);
    box(ink, 5, 11, 3);
    box(ink, 8, 12);
    if (blink) box(ink, 5, 16, 4);
    else {
      box(ink, 6, 14, 2, 4);
      box("#ffffef", 6, 14);
    }
    if (glasses) {
      box(ink, -1, 14, 5);
      box(ink, 3, 13, 8);
      box(ink, 3, 14, 1, 4);
      box(ink, 10, 14, 1, 4);
      box(ink, 4, 18, 6);
      box("#ffffef", 4, 14, 1, 2);
    }
    oval(ink, -2, 15, 3, 3);
    oval(skin[2], -2, 15, 2, 2);
    box(skin[1], -3, 15, 2, 2);
    if (style === 0) {
      poly(
        ink,
        -13,
        10,
        -8,
        3,
        -2,
        3,
        0,
        0,
        6,
        3,
        13,
        2,
        10,
        8,
        13,
        11,
        7,
        9,
        2,
        14,
        3,
        9,
        -4,
        14,
        -4,
        19,
        -12,
        16,
        -10,
        13,
      );
      poly(
        h[2],
        -11,
        9,
        -7,
        4,
        0,
        4,
        1,
        2,
        6,
        4,
        11,
        4,
        9,
        8,
        6,
        7,
        4,
        11,
        4,
        7,
        -4,
        12,
        -6,
        16,
        -10,
        15,
        -8,
        12,
      );
      poly(h[3], -10, 9, -6, 5, 1, 4, -3, 7);
      box(h[3], 3, 5, 4);
      box(h[4], -7, 7, 2);
      box(h[1], -9, 11, 4);
    } else if (style === 2) {
      for (const [x, y] of [
        [-9, 14],
        [-10, 9],
        [-8, 6],
        [-4, 4],
        [2, 4],
        [8, 6],
        [3, 8],
        [-4, 10],
      ]) {
        oval(ink, x, y, 4, 4);
        oval(h[2], x, y, 3, 3);
        box(h[3], x - 2, y - 2, 3);
        box(h[1], x, y + 2, 2);
      }
    } else {
      box(h[3], -6, 5, 8);
      box(h[1], -10, 10, 8, 2);
      box(h[3], -8, 6, 4);
    }
    if (hat) {
      const f = ramp(hat === 1 ? fabrics[0] : hat === 2 ? fabrics[7] : fabrics[p[1]]);
      poly(ink, -13, 10, -11, 1, -6, -2, 6, -2, 11, 0, 13, 8);
      poly(f[2], -12, 9, -10, 2, -5, -1, 6, -1, 10, 1, 12, 7);
      box(f[1], -10, 3, 5, 4);
      box(f[3], 0, 1, 8, 2);
      if (hat === 3) {
        oval(ink, -3, -2, 4, 3);
        oval(f[3], -3, -2, 3, 2);
        box(ink, -13, 5, 26, 5);
        box(f[1], -12, 6, 24, 3);
        for (let i = -10; i < 12; i += 3) box(f[3], i, 6, 1, 3);
      } else
        for (let i = -9; i < 11; i += 4) {
          const a = hat === 2 ? rim : f[1];
          box(a, i, 4, 2, 2);
          box(a, i + 2, 6, 2);
        }
    }
  }
  function veil(p, f, skin, blink, wind) {
    const style = p[2],
      end = style === 1 ? 48 : 32;
    poly(ink, -12, 12, 0, 9, 9, 20, 11, 29, 6, end, -2, end - 4, -14 + wind, end + 2, -11, 22);
    poly(f[2], -11, 13, 0, 11, 8, 21, 10, 28, 5, end - 2, -3, end - 6, -13 + wind, end, -10, 22);
    poly(f[1], -10, 17, 6, end - 2, -4, end - 7, -11 + wind, end - 2, -6, 26);
    poly(f[3], -5, 20, 8, 27, 7, 30, -2, 26);
    oval(ink, 0, 13, 13, 12);
    oval(f[1], 0, 13, 12, 11);
    oval(f[2], 1, 12, 11, 10);
    face(skin, blink, p[6], true);
    if (style === 2) {
      poly(f[0], 0, 17, 12, 17, 11, 26, 3, 25, -1, 22);
      box(f[1], 3, 18, 8);
      box(f[1], 6, 20, 4);
    }
    poly(
      ink,
      -12,
      16,
      -10,
      6,
      -4,
      2,
      6,
      2,
      12,
      6,
      13,
      11,
      8,
      8,
      5,
      8,
      1,
      14,
      0,
      19,
      4,
      23,
      10,
      24,
      6,
      27,
      -4,
      24,
    );
    poly(f[2], -12, 15, -9, 6, -4, 3, 6, 3, 11, 7, 5, 6, 0, 13, -1, 19, 3, 24, 8, 25, 6, 26, -4, 23);
    poly(f[3], -10, 10, -6, 5, 2, 3, 7, 5, 0, 5, -5, 7);
    poly(f[1], -10, 11, -4, 19, 4, 24, -3, 22);
    poly(f[3], -5, 9, -2, 18, -7, 13);
    poly(f[0], -12, 14, -6, 22, 4, 26, -5, 24);
    stroke(f[3], -10, 18, -3, 24);
    box(f[4], -5, 5, 3);
    if (p[4] === 1) jewel(-5, 22);
  }
  const defaults = initial();
  function draw(dst, x, y, s, woman, dir, pair, phase, walking, t, joined = true) {
    const p = (pair || defaults)[+woman],
      cloth = ramp(fabrics[p[1]]);
    const skin = ramp(tones[p[woman ? 5 : 8]]),
      scarf = ramp(fabrics[p[3]]);
    phase = (Math.round((phase * 12) / Math.PI) * Math.PI) / 12;
    const stride = walking ? Math.cos(phase) : 0;
    const bob = walking ? Math.round(Math.abs(stride) * 1.5) - 1 : 0;
    const wind = Math.round(1.6 * Math.sin(t * 2.7) + (walking ? -3 : 0));
    const blink = (t + (woman ? 1.9 : 0)) % 4.3 > 4.14;
    const inward = (woman ? -1 : 1) * dir,
      reach = woman ? 17 : 16;
    const handY = (woman ? 39 : 41) - bob;
    const breath = Math.round(0.6 * Math.sin(t * 2 + (woman ? 0.7 : 0)));
    const pose = walking ? Math.round((phase * 12) / Math.PI) % 24 : -1;
    const key = [woman, ...p, pose, blink, breath, wind, inward, joined].join(",");
    let tile = frames.get(key);
    if (!tile) {
      tile = document.createElement("canvas");
      tile.width = 80;
      tile.height = 76;
      if (frames.size >= 128) frames.delete(frames.keys().next().value);
      frames.set(key, tile);
      c = tile.getContext("2d");
      c.translate(40, 10 + bob);
      if (woman) {
        const end = p[2] === 1 ? 52 : 39;
        poly(ink, -11, 13, 0, 25, -7, end, -16 + wind, end + 3, -14 + wind, 30);
        poly(scarf[1], -11, 16, -2, 25, -8, end - 1, -15 + wind, end + 1, -13 + wind, 31);
        poly(scarf[2], -10, 20, -7, 30, -14 + wind, end);
      }
      const arm = (near) => {
        const holding = joined && (near ? inward < 0 : inward > 0);
        const swing = (near ? 1 : -1) * stride;
        sleeve(
          cloth,
          skin,
          holding ? reach * inward : (near ? -4 : 4) - swing * 7,
          holding ? handY : 41 - Math.abs(swing) * 2,
          near,
          woman ? p[0] === 1 : p[0] === 3,
        );
      };
      arm(false);
      leg(scarf, phase + Math.PI, true, p[2] === 1 && !woman, walking, bob);
      leg(scarf, phase, false, p[2] === 1 && !woman, walking, bob);
      coat(cloth, p[0], woman, Math.round(Math.abs(stride) * 4), bob);
      if (woman && p[4] === 2) {
        stroke(shoe, 5, 24, -7, 38, 1);
        stroke(amber, 5, 24, -7, 38);
        box(ink, -12, 36, 11, 10);
        box(shoe, -11, 37, 9, 8);
        box(amber, -11, 37, 9, 4);
        box(rim, -7, 40, 2, 2);
      }
      arm(true);
      c.translate(0, breath);
      if (woman) veil(p, scarf, skin, blink, wind);
      else manHead(p, skin, blink);
    }
    dst.save();
    dst.imageSmoothingEnabled = false;
    dst.translate(Math.round(x), Math.round(y));
    dst.scale(dir, 1);
    dst.drawImage(tile, (-s * 40) / 64, (-s * 74) / 64, (s * 80) / 64, (s * 76) / 64);
    dst.restore();
  }
  function together(dst, x, y, s, pair, phase, walking, dir, t) {
    for (let i = 0; i < 2; i++) {
      const X = x + (i ? 1 : -1) * s * 0.255,
        height = s * (i ? 0.93 : 1);
      ellipse(dst, X, y, height * 0.214, height * 0.028, "#2b153d55");
      draw(dst, X, y, height, !!i, walking ? dir : i ? -1 : 1, pair, phase + i * 0.33, walking, t);
    }
  }
  return { initial, valid, fields, outfits, apply, selected, together, draw };
})();
