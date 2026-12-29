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

  // Coordinates use a 128-pixel figure. Each layer has its own joints, folds
  // and palette. Only complete, quantized poses are cached, never user photos.
  const defaults = initial(),
    frames = new Map(),
    palettes = new Map();
  const PI = Math.PI,
    ink = "#402334",
    gold = "#f5bc69",
    sun = "#fff3c2";
  const lights = [
    ["#ffe1a3", "#49213d", ".05"],
    ["#ffeaad", "#31395e", ".07"],
    ["#ffad60", "#451835", ".12"],
    ["#9be9ff", "#14256a", ".19"],
    ["#ffbc74", "#28205d", ".16"],
    ["#ffd183", "#25154d", ".18"],
  ];
  let c;
  function dye(color) {
    if (!palettes.has(color))
      palettes.set(color, [
        rgbMix(color, "#230f29", 0.78),
        rgbMix(color, "#40203c", 0.52),
        rgbMix(color, "#56243b", 0.26),
        color,
        rgbMix(color, "#fff1c8", 0.24),
        rgbMix(color, "#fff2bf", 0.58),
      ]);
    return palettes.get(color);
  }
  function grad(x0, y0, x1, y1, ...colors) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function path(d, fill, edge, width = 1.35) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function line(d, color, width = 1) {
    path(d, null, color, width);
  }
  function dot(x, y, r, color, h = r) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, r, h, 0, 0, PI * 2);
    c.fill();
  }
  function jewel(x, y) {
    dot(x, y, 3.2, "#784230");
    dot(x, y, 2.4, gold);
    dot(x, y, 1.55, "#a43740");
    dot(x - 0.7, y - 0.9, 0.75, sun);
    dot(x, y + 3.9, 0.94, gold, 1.4);
  }

  // The heel moves backwards at ground speed while planted, then clears
  // the ground and swings forwards. The knee bends in front, using two bones.
  function gait(phase, far, woman, walking, sitting) {
    if (sitting) return { x: (far ? 4 : -5) + sitting * 6, lift: 0, turn: 0 };
    if (!walking) return { x: far ? 4 : -5, lift: 0, turn: 0 };
    const u = (((phase / PI + (far ? 1 : 0)) % 2) + 2) % 2,
      half = (128 * 0.37 * 0.5) / (woman ? 0.93 : 1);
    const lift = u <= 1 ? 0 : Math.sin(PI * (u - 1));
    return {
      x: half * (u <= 1 ? 1 - u * 2 : -Math.cos(PI * (u - 1))),
      lift: lift * (11 - 3 * (u - 1)),
      turn: lift * (0.41 + 0.36 * Math.cos(PI * (u - 1))),
    };
  }
  function leg(pants, point, far, jeans, bob, sit) {
    const hip = far ? 2 : -2,
      root = 70,
      ankle = 121 - point.lift - bob;
    const dx = point.x - hip,
      dy = ankle - root,
      d = Math.hypot(dx, dy);
    const bend = Math.sqrt(Math.max(0, 25.72 ** 2 - d * d * 0.25));
    const kx = lerp(hip + dx * 0.5 + (dy / d) * bend * 0.67, far ? 14 : 7, sit);
    const ky = lerp(root + dy * 0.5 - (dx / d) * bend * 0.67, 74, sit);
    const x = point.x,
      y = ankle;
    const base = far ? pants[2] : pants[3];
    const front = sit ? kx + 3 : kx + 5;
    path(
      `M${hip - 7} 67 L${hip + 7} 67 L${front + 1} ${ky - 3} L${front + 2} ${ky} L${x + 5.4} ${y} L${x - 6} ${y} Q${kx - 7} ${ky + 9} ${kx - 6.2} ${ky} Z`,
      grad(kx - 8, ky, kx + 6, ky, pants[1], base, base, far ? pants[2] : pants[4]),
      pants[0],
    );
    path(`M${kx - 5} ${ky - 4} l8 4 -8 3 6 -1 L${x - 4} ${y - 1} L${x - 5} ${y - 1} Z`, pants[1]);
    line(`M${x - 4} ${y - 2} l6 -2 m-2 2 l4 -1 M${kx - 4} ${ky - 2} l7 1`, pants[2], 1.2);
    if (!far) line(`M${kx + 5} ${ky} L${x + 4} ${y - 6}`, pants[4], 1.45);
    if (jeans) path(`M${x - 6} ${y - 5} h12 v4 h-12 Z`, pants[4], pants[1], 1);
    c.save();
    c.translate(x, y);
    c.rotate(point.turn);
    path("M-6 -1 L4 -1 Q5 1 11 2 L13 4 V6 H-6Z", far ? "#532f32" : "#7b4234", "#341d30", 1.3);
    line("M-5 5H12", "#3a1c28", 1.5);
    line("M4 1 L9 3 H11 M-4 0 H0", far ? "#94644e" : "#d98952", 1.1);
    c.restore();
  }

  // The arm bends at the elbow with the palm fixed at the shared grip.
  function sleeve(cloth, skin, X, Y, near, detail, holding, raised, sit) {
    const x = near ? -4 : 4,
      y = 40,
      dx = X - x,
      dy = Y - y;
    const bend = raised ? 9 : sit ? 8 : holding ? 4.8 : 3.3;
    const midX = x + 0.49 * dx + (holding && dx < 0 ? 1 : -1) * bend;
    const midY = y + 0.52 * dy + (holding ? 5 : 2);
    const u = X * 0.74 + midX * 0.26,
      v = Y * 0.74 + midY * 0.26;
    const a = near ? 3 : 2;
    const route = `M${x} ${y} Q${x - 1} ${y + 4} ${midX} ${midY} L${u} ${v}`;
    c.save();
    c.lineCap = c.lineJoin = "round";
    line(route, cloth[0], 14.5);
    line(route, cloth[a - 1], 12);
    line(route, cloth[a], 9.2);
    c.translate(-2.2, -2.1);
    line(route, cloth[a + 1], 2);
    c.restore();
    path(`M${midX - 5} ${midY - 1} l7 2 -5 1 5 1 -7 0Z`, cloth[1]);
    c.save();
    c.translate(X, Y);
    c.rotate(Math.atan2(Y - midY, X - midX) - PI / 2);
    path("M-3.6 -6 L3 -6 L4 1 Q4 5 0 5 Q-4 4 -4 1Z", skin[2], skin[0], 1.1);
    path("M-2 -3 Q-4 3 0 4 L3 3 L3 0 L2 -4Z", skin[3]);
    line("M-3 -1 Q-1 -3 1 1", skin[4], 1.5);
    line("M1 4 L1 2 M3 3 L3 2", skin[1], 0.75);
    path("M-6 -8 L6 -8 L5 -3 L-5 -3Z", cloth[a], cloth[0], 1.1);
    line("M-5 -5L5 -5", detail ? gold : cloth[a + 1], 1.35);
    dot(3, -6, 1, detail ? sun : cloth[1]);
    c.restore();
  }

  function garment(p, f, woman, feet, bob, sit, wind) {
    const cut = p[0],
      coat = woman ? cut === 2 : cut === 4,
      formal = woman ? cut === 1 : cut === 3;
    const skirt = woman || coat || formal,
      tail = wind * 0.45;
    const end = lerp(woman ? 122 : coat ? 94 : 111, woman ? 97 : coat ? 82 : 87, sit) - (sit ? 0 : bob);
    const q = sit
      ? lerp(-17, -14, sit)
      : -17 + Math.min(0, feet[0].x, feet[1].x) * (coat && !woman ? 0.19 : 0.53) + tail;
    const r = sit ? lerp(17, 19, sit) : 17 + Math.max(0, feet[0].x, feet[1].x) * (coat && !woman ? 0.23 : 0.55);
    const shoulder = woman ? 12 : 14;
    const body = `M-12 38 Q-9 33 -3 31 L6 31 Q${shoulder} 35 ${shoulder} 43 L14 57 L13 68`;
    const hem = skirt
      ? sit > 0.5
        ? ` Q17 68 19 74 L20 ${end} Q17 ${end + 3} ${q} ${end - 5} L-12 68`
        : ` Q${r - 6} ${end - 18} ${r} ${end - 3} Q${r - 5} ${end + 1} 2 ${end - 1} Q-8 ${end + 2} ${q} ${end - 2} Q-14 80 -13 67`
      : sit > 0.5
        ? " Q21 69 16 77 L-12 76"
        : " L14 73 Q2 77 -14 74";
    const shape = body + hem + " L-12 58 Q-15 44 -12 38Z";
    path(shape, grad(-15, 45, 14, 48, f[1], f[2], f[3], f[3], f[4]), f[0], 1.6);
    c.save();
    c.clip(new Path2D(shape));
    path("M-13 37 Q-8 47 -8 56 L-1 63 L-10 61 Q-2 68 3 67 L-8 69 L-4 81 L-21 82Z", f[2]);
    path("M-10 48 L-4 55 L-8 54 L-6 59 L-11 60Z", f[1]);
    path("M9 35 L12 40 L10 54 L7 51 L10 62 L4 55 L6 66 L0 60 L4 44Z", f[4]);
    line("M1 67 L10 64 L8 66 M-3 72 Q5 72 10 69", f[2]);
    if (skirt) {
      for (let k = 0; k < 5; k++) {
        const a = k / 4,
          b = -9 + 19 * a,
          e = lerp(q + 3, r - 2, a);
        const mid = (b + e) * 0.5 + lerp(tail, 5, sit);
        path(
          `M${b} 63 Q${mid} ${0.5 * (64 + end)} ${e - 4} ${end + 2} L${e + 1} ${end + 2}Z`,
          f[k === 0 ? 1 : 2],
        );
        line(`M${b} 66 Q${mid + 3} ${0.5 * (64 + end)} ${e + 2} ${end - 4}`, f[4], 1.3);
      }
      const border =
        sit > 0.5
          ? `M-12 ${end - 7} Q7 ${end} 20 ${end - 2}`
          : `M${q} ${end - 4} Q-7 ${end - 1} 2 ${end - 3} Q${r - 4} ${end - 1} ${r} ${end - 5}`;
      line(border, f[1], 1.65);
      if (formal) {
        line(border, gold, 1);
        for (let a = q + 4; a < r; a += 5) dot(a, end - 7 - Math.abs(a) * 0.06, 0.9, gold);
      }
      if (cut !== 0 || !woman) {
        const seam = 6 + 9 * sit;
        line(`M5 38 L6 66 L${seam} ${end - 4}`, f[1], 2.7);
        line(`M6 38 L7 66 L${seam + 1} ${end - 4}`, formal ? gold : f[4], 1.25);
        for (let i = 40; i < 70; i += 6) dot(9, i, 1.1, formal ? gold : f[0]);
      }
      if (coat) {
        path("M-5 32 L4 46 L7 35 L10 39 L7 42 L11 43 L5 54 L-4 43 L-1 42 L-6 38Z", f[2], f[1], 1);
        line("M-4 36 L5 51 L9 43", f[4], 1.8);
        path("M-13 57 L12 58 V62 L-13 61Z", f[1]);
        path("M3 57 H9 V62 H3Z", f[1], gold, 1.3);
        line("M-10 68 L-4 70", f[4], 2);
      }
      if (sit > 0.5) {
        path("M-8 70 L17 74 L18 82 L0 78Z", f[2]);
        line("M-6 69 L13 72 L17 74", f[4], 1.8);
      }
    } else if (cut === 0) {
      line("M6 35 Q5 54 7 73", f[2], 2);
      for (let j = 40; j < 70; j += 7) dot(6, j, 0.9, f[0]);
      path("M-4 31 L6 35 L2 42 L-5 36Z", f[4], f[2], 1.2);
      path("M9 35 L7 40 L6 35Z", f[4], f[2], 1);
      path("M-2 45 H4 V51 L1 53 L-2 51Z", f[3], f[2], 0.9);
      line("M-1 46H3", f[5]);
    } else if (cut === 1) {
      for (let i = -13; i < 14; i += 6) {
        path(`M${i} 43 l3 4 -3 4 -3 -4Z`, f[4]);
        dot(i, 47, 1.5, f[2]);
        dot(i, 53, 1, gold);
      }
      line("M-14 41H14 M-14 55H14", f[2], 1.5);
      line("M-15 72H16", f[1], 4);
      for (let x = -13; x < 14; x += 3) line(`M${x} 71v3`, f[3]);
    } else {
      path("M3 60 L8 60 L13 68 L-4 68Z", f[2], f[1]);
      line("M2 60 L-3 67 M9 60 L12 66", f[4], 1.45);
      line("M4 36 L3 51 M8 36 L10 47", sun, 1.3);
    }
    if (woman || formal) {
      const cross = 5 + 12 * sit;
      for (let j = 0; j < 3; j++) {
        line(`M${q + 4 + j * 3} ${end - 5} Q${q * 0.5 + j} ${end - 13} -6 70`, j === 0 ? f[1] : f[4], 1.5);
      }
      path(`M-4 68 Q${cross - 3} ${end - 8} ${cross - 7} ${end - 4} L${cross} ${end - 4}Z`, f[4]);
    }
    c.restore();
    if (!woman && cut === 2) {
      path("M-2 33 Q-15 24 -19 40 Q-22 49 -11 53 L-7 43 L4 36Z", f[2], f[0]);
      line("M-17 42 Q-15 38 -7 35 M-17 47 Q-16 43 -10 40", f[4], 1.4);
    }
  }

  function face(p, skin, woman, blink, joy, look) {
    const beard = !woman && p[6];
    const glasses = woman ? p[6] : p[9];
    const hairTone = woman ? dye(fabrics[p[3]]) : dye(hair[p[5]]);
    path(
      "M-12 22 Q-17 8 -6 5 Q6 0 12 9 Q14 12 13 17 L15.6 21 L13 22 Q14 30 7 30 L3 30 L4 35 Q-3 36 -6 31 L-7 26Z",
      skin[2],
      skin[0],
      1.4,
    );
    path("M-3 16 L7 7 Q13 9 12 17 L14 21 L12 22 Q13 28 7 29 L1 27 L-3 24Z", skin[3]);
    path("M10 10 L12 14 L12 18 L14 21 L12 21 L9 19Z", skin[4]);
    if (beard) {
      const l = p[6] === 2 ? 6 : 0;
      path(
        `M-4 17 Q0 26 5 26 L9 24 L13 24 Q16 30 9 ${34 + l} L5 ${33 + l} Q-4 ${32 + l / 3} -6 25Z`,
        hairTone[2],
        hairTone[0],
      );
      path(`M1 27 Q6 32 13 26 L10 ${32 + l} L5 ${32 + l}Z`, hairTone[3]);
      line(`M4 28 L7 ${31 + l} M11 28 L8 ${32 + l} M-1 25 L2 31`, hairTone[1]);
    }
    path("M9 10 L12 13 L12 17 L15 21 L12 21 L11 19 Z", skin[4]);
    const e = look ? 9 : 7;
    line(`M${e - 4} 14 q3 -1.8 6 -.2`, hairTone[0], woman ? 1.15 : 1.55);
    if (blink || joy) line(`M${e - 2.8} 18 Q${e} ${joy ? 15.7 : 20} ${e + 2} 18`, ink, 1.4);
    else {
      dot(e, 18, 1.85, "#351d2b", 2.9);
      dot(e + 0.45, 16.9, 0.8, "#fff9d8");
      if (woman) line(`M${e - 3} 15.5 l1.6 1.5 h3`, ink, 1.35);
    }
    line("M3 22 l2 .3 m1.5 -.2 h1", rgbMix(tones[p[woman ? 5 : 8]], "#dc615a", 0.55), 1.6);
    path(joy ? "M8 24 Q10 26 13 24 Q10 30 8 24" : "M9 24 Q10 26 13 24", joy ? "#923442" : null, skin[0], 0.95);
    if (beard) {
      path("M8 23 L13 23 Q13 26 11 26 L9 26Z", skin[3]);
      line("M8 24 Q10 26 13 24", skin[0], 0.95);
    }
    if (glasses) {
      path("M1.5 15.7 Q7 14.3 13 15.5 L12 21 Q6 25 3 21Z", "#b6eded37", "#442737", 1.3);
      line("M-4 17 L2 16", "#502736", 1.35);
      line("M4 17 L7 16.4", "#ffebcb", 1.2);
    }
  }
  function manHead(p, skin, blink, joy, look) {
    const h = dye(hair[p[5]]),
      style = p[4],
      hat = p[7];
    if (!look) face(p, skin, false, blink, joy, false);
    const fill = grad(-15, 7, 10, 19, h[3], h[2], h[1]);
    path(
      "M-9 29 Q-17 23 -16 15 Q-16 2 -5 1 Q8 -2 14 9 L8 11 L4 10 L1 15 L0 21 L-4 22 L-5 28 L-8 26Z",
      fill,
      h[0],
    );
    if (look) {
      path("M-3 3 Q12 1 14 12 Q14 23 8 27 L5 26 L4 31 L-6 28 L-9 13Z", fill, h[0]);
      line("M-2 23 L0 26 M4 21 L3 27 M8 18 L6 24", h[0], 1.4);
      line("M-4 8 Q1 13 10 10", h[4]);
    } else {
      path("M-3 18 C-10 14 -9 24 -3 24 L0 22Z", skin[3], h[1]);
      line("M-6 20 Q-4 18 -4 22", skin[1], 1.1);
    }
    if (style === 0) {
      path(
        "M-15 19 L-20 15 L-16 14 L-18 10 L-13 8 Q-12 1 -4 2 L-2 -2 Q4 3 10 2 L16 1 L14 6 L18 9 L13 9 L14 13 Q9 13 6 9 Q4 14 -3 15 L0 10 Q-2 13 -9 14 L-11 20Z",
        h[3],
        h[0],
        1.4,
      );
      path("M-18 15 Q-11 14 -10 8 Q-3 10 4 4 L1 9 L-3 10 Q-7 15 -14 15 L-11 19Z", h[2]);
      path("M0 13 Q5 8 6 5 Q9 7 14 4 L12 8 L14 11 L8 9 L5 8Z", h[1]);
      line("M-14 11 Q-9 4 -4 5 L-2 3 M2 4 Q7 6 12 3 M-9 17 L-11 21", h[4], 1.35);
      line("M-11 7 L-8 5 M-6 6 L-4 5", h[5], 1);
      path("M-14 18 L-11 22 L-8 21 L-5 26 L-9 26 L-13 23 L-16 23Z", h[2]);
    } else if (style === 2) {
      for (const [x, y, r] of [
        [-13, 17, 5],
        [-15, 11, 4],
        [-11, 7, 6],
        [-6, 4, 5],
        [1, 4, 6],
        [9, 6, 6],
        [12, 10, 4],
        [4, 9, 5],
        [-4, 10, 4],
      ]) {
        dot(x, y, r, h[1]);
        dot(x - 1, y - 1, r - 1, h[3]);
        line(`M${x - 3} ${y} q0 -3 4 -3`, h[4], 1.35);
      }
    } else {
      line("M-13 10 Q-7 1 6 4 M-12 14 Q-9 6 -4 7 M2 8 L11 7", h[4], 1.5);
      line("M-13 16 L-10 15 M-13 20 L-10 19 M-9 11 L-5 10", h[1], 1.3);
    }
    if (hat) {
      const f = dye(fabrics[hat === 1 ? 0 : hat === 2 ? 7 : p[1]]);
      path("M-17 14 Q-18 -3 -5 -4 Q11 -8 16 6 L16 9 Q-2 7 -17 14Z", grad(-14, 4, 12, 8, f[1], f[3], f[4]), f[0]);
      line("M-14 6 Q-9 -4 4 -3", f[5], 1.45);
      if (hat === 3) {
        dot(-7, -5, 4.7, f[0]);
        dot(-7, -6, 4, f[2]);
        dot(-8, -7, 2, f[4]);
        path("M-18 9 Q1 3 16 4 L17 11 Q1 10 -17 17Z", f[2], f[0]);
        for (let x = -15; x < 16; x += 3) line(`M${x} ${5 + ((16 - x) / 14) ** 2} l1 4`, f[4], 1.25);
      } else {
        line("M-16 7 Q-2 3 14 4", f[2], 1.35);
        for (let x = -14; x < 15; x += 4) {
          const y = 6 + ((15 - x) / 14) ** 2;
          path(`M${x} ${y} l1.8 -1.6 2 1.5 -2 2Z`, hat === 2 ? gold : f[1]);
        }
      }
    }
  }
  function veil(p, f, skin, blink, joy, look, wind) {
    const tail = p[2] === 1 ? 85 : 55;
    path("M-17 22 Q-21 -2 0 1 Q15 2 17 18 L17 27 L9 36 L-14 32Z", grad(-15, 8, 16, 15, f[2], f[4], f[3]), f[0]);
    if (!look) {
      face(p, skin, true, blink, joy, false);
      if (p[2] === 2) {
        path("M0 20 Q10 23 16 20 L14 36 L2 33Z", f[1], f[0]);
        line("M2 23 Q10 26 15 23", f[3], 1.5);
      }
    }
    const border = look ? "Q19 8 16 29 L14 39" : "Q16 5 17 16 Q11 9 8 10 Q2 12 0 20 Q-1 29 14 31 L15 39";
    path(
      `M-16 31 Q-18 26 -18 13 Q-15 -1 0 1 Q7 0 12 5 ${border} L13 ${tail - 4} L8 ${tail} Q-4 ${tail - 14} ${wind - 16} ${tail - 4}Z`,
      grad(-18, 20, 16, 22, f[1], f[3], f[3], f[2]),
      f[0],
    );
    path("M-17 14 Q-11 6 5 6 Q-8 3 -16 11Z", f[4]);
    path("M-13 14 Q-5 31 12 32 L9 35 Q-8 29 -13 14Z", f[1]);
    path("M-16 19 Q-11 33 12 38 Q-1 39 -10 32 L-4 37 Q-15 35 -16 19Z", f[2]);
    path(
      `M-15 31 Q-4 43 10 39 L11 ${tail - 8} Q3 43 -2 44 L7 ${tail - 4} Q-1 46 ${wind - 14} ${tail - 7}Z`,
      f[2],
    );
    line("M-14 10 Q-6 0 6 4 M-14 19 Q-7 31 6 34 M-16 27 Q-13 33 -4 37", f[4], 1.3);
    line(`M-13 36 Q-15 ${tail - 10} ${wind - 12} ${tail - 8} M-4 40 Q2 45 9 ${tail - 5}`, f[1], 1.3);
    if (!look) line("M-5 17 Q1 6 10 8", f[4], 1.8);
    if (p[4] === 1) jewel(-8, 33);
  }
  function bench(dst, x, y, s) {
    c = dst;
    c.save();
    c.translate(x, y);
    c.scale(s / 128, s / 128);
    c.lineJoin = "round";
    dot(0, -2, 72, "#24112843", 5);
    for (const a of [-58, 58]) {
      path(`M${a - 4} -66 h7 v63 h-6 l1 -22 h-5Z`, "#4f2e35", "#30192a");
      line(`M${a + 2} -64 L${a + 1} -26`, "#cb7749", 2);
      dot(a, -68, 4, "#352134");
      dot(a - 1, -69, 2, "#eca657");
    }
    for (const Y of [-64, -51, -38]) {
      path(`M-62 ${Y} h124 v11 h-124Z`, grad(0, Y, 0, Y + 10, "#fbbe7a", "#b16347", "#88402f"), "#371e2d");
      line(`M-59 ${Y + 2} H59 M-47 ${Y + 5} l9 1 M39 ${Y + 4} l11 1`, "#ed955e");
      for (const a of [-57, 57]) dot(a, Y + 5, 1.3, "#66303b");
    }
    path("M-63 -27 H63 L68 -21 V-17 H-68 V-21Z", "#854232", "#301637");
    path("M-63 -27 H63 L68 -21 H-68Z", "#ed9d61", "#602836");
    line("M-66 -21H66", "#f5bf85");
    for (let d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      path("M56 -43 Q71 -43 65 -20 L61 -1 H55 L58 -18 L58 -35 L53 -37Z", "#452536", ink);
      line("M54 -40 Q68 -43 64 -30 L61 -19", "#ffbc78", 1.5);
      dot(58, -31, 3, "#ebad62");
      dot(58, -31, 1.5, ink);
      c.restore();
    }
    c.restore();
  }

  // Twelve in-between seated poses keep the hands together while the knees bend.
  function seatProgress(pose, amount = 1) {
    return pose === "sit" ? Math.round(Math.min(1, Math.max(0, amount)) * 12) / 12 : 0;
  }
  function draw(dst, x, y, s, woman, dir, pair, phase, walking, t, joined = true, options = {}) {
    const p = (pair || defaults)[+woman];
    const scene = options.scene ?? 0,
      pose = options.pose ?? (walking ? "walk" : "idle");
    const sit = seatProgress(pose, options.sitProgress),
      look = pose === "look",
      joy = pose === "joy";
    const [rimLight, shade, tint] = lights[scene] || lights[0];
    const cloth = dye(fabrics[p[1]]),
      scarf = dye(fabrics[p[3]]),
      skin = dye(tones[p[woman ? 5 : 8]]);
    const inward = (woman ? -1 : 1) * dir;
    const frame = walking ? Math.round((phase * 24) / PI) % 48 : 0;
    phase = (frame * PI) / 24;
    const bob = sit ? Math.round(sit * (woman ? 27 : 29)) : walking ? -Math.round(Math.sin(phase) ** 2 * 2.7) : 0;
    const wind = Math.round(1.7 * Math.sin(t * 2.32 + 0.9) + 1.2 * Math.sin(t * 1.67) + (walking ? -8 : 0));
    const blink = (t + (woman ? 2.12 : 0.17)) % (woman ? 4.7 : 4.15) < 0.13;
    const breath = Math.round(Math.sin(t * 2.11 + (woman ? 1.32 : 0)));
    const nod = Math.round(Math.sin(t * 1.55 + (woman ? 0.58 : 0)));
    const key = [woman, ...p, scene, pose, sit, frame, blink, breath, nod, wind, inward, joined].join(",");
    let tile = frames.get(key);
    if (!tile) {
      // Recycle canvases so that a long walk stays under ~6 MiB of raw sprite pixels.
      if (frames.size >= 112) {
        const oldest = frames.keys().next().value;
        tile = frames.get(oldest);
        frames.delete(oldest);
      } else {
        tile = document.createElement("canvas");
        tile.width = 94;
        tile.height = 148;
      }
      c = tile.getContext("2d");
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, tile.width, tile.height);
      c.lineJoin = c.lineCap = "round";
      c.save();
      c.translate(47, 17 + bob);
      const feet = [false, true].map((far) => gait(phase, far, woman, walking, sit));
      const shoulder = walking ? 1 : sit ? 2 * sit + 3 * Math.sin(sit * PI) : joy ? 3 : 0;
      const arm = (near) => {
        const hold = joined && (near ? inward < 0 : inward > 0);
        const swing = walking ? (near ? 1 : -1) * Math.cos(phase) : 0;
        const high = joy || sit > 0.5;
        const reach = lerp(32, 23, sit) / (woman ? 0.93 : 1);
        // Both hands share one world-space point, including while bobbing.
        const palmHeight = joy ? 52 : 76 + 21 * sit;
        const Y = 128 - (128 - palmHeight + (options.depth || 0)) / (woman ? 0.93 : 1) - bob;
        const freeX = lerp((near ? -6 : 4) - swing * 14 + nod, 13, sit);
        const freeY = 76 - Math.abs(swing) * 4 - 6 * sit;
        sleeve(
          cloth,
          skin,
          hold ? reach * inward - (near ? shoulder : 0) : freeX,
          hold ? Y : freeY,
          near,
          woman ? p[0] === 1 : p[0] === 3,
          hold,
          high,
          sit,
        );
      };
      if (woman) {
        const tail = p[2] === 1 ? 90 : 72;
        path(
          `M-16 15 Q-16 35 ${-23 + wind} ${tail * 0.7} L${-21 + wind} ${tail} Q-14 ${tail - 4} -3 ${tail - 2} L-2 17Z`,
          scarf[2],
          scarf[0],
        );
        path(`M-14 21 Q-15 35 ${-22 + wind} ${tail * 0.7} L${-20 + wind} ${tail - 5} L-12 42Z`, scarf[3]);
        line(`M-17 42 Q${wind - 17} ${tail * 0.8} ${wind - 19} ${tail - 2}`, scarf[4], 1.3);
      }
      arm(false);
      if (woman) {
        c.save();
        c.beginPath();
        c.rect(-46, 111 - sit * 25, 94, 32);
        c.clip();
      }
      leg(scarf, feet[1], true, !woman && p[2] === 1, bob, sit);
      leg(scarf, feet[0], false, !woman && p[2] === 1, bob, sit);
      if (woman) c.restore();
      c.translate(shoulder, 0);
      garment(p, cloth, woman, feet, bob, sit, wind);
      if (woman && p[4] === 2) {
        line("M7 39 L-13 68", "#523338", 3);
        line("M7 39 L-13 68", "#d1884b", 1.2);
        path("M-19 65 H-2 L0 77 Q-9 81 -19 78Z", "#7f422e", "#432038");
        path("M-20 65 H-2 L-2 70 Q-12 74 -19 70Z", "#be7744", "#533033");
        jewel(-10, 71);
      }
      arm(true);
      path("M-6 28 H4 V36 Q-1 35 -6 33Z", skin[2]);
      c.translate(0, 30 + breath);
      c.rotate((woman ? -1 : 1) * 0.025 + nod * 0.027 + (joy ? 0.08 : sit ? 0.06 : 0));
      c.translate(0, -30);
      if (woman) veil(p, scarf, skin, blink, joy, look, wind);
      else manHead(p, skin, blink, joy, look);
      // A warm contour on the side facing the strongest light, changing in winter.
      c.globalCompositeOperation = "source-atop";
      const outer = woman ? scarf : dye(hair[p[5]]);
      c.globalAlpha = 0.76;
      line(woman ? "M-16 21 Q-20 1 1 2 Q11 2 15 11" : "M-14 17 Q-17 1 -2 1 L7 3", rimLight, 1.9);
      line(woman ? "M-12 9 Q-5 2 3 5 M-11 20 Q-7 29 5 33" : "M-12 12 L-8 8 M-8 5 L-3 4", outer[5], 1);
      c.globalAlpha = 1;
      if (look && !woman) {
        path("M-12 16 Q-9 25 4 25 L1 29 L-6 28Z", outer[1]);
        line("M-10 13 Q-6 20 1 20 M-8 16 Q-7 21 -3 23 M2 22 L6 18 M6 25 L9 20", outer[2], 1.2);
      }
      c.restore();
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = shade;
      c.globalAlpha = Number(tint) * 0.82;
      c.fillRect(0, 0, tile.width, tile.height);
      c.globalAlpha = 1;
      c.fillStyle = grad(47, 8, 47, 135, rimLight + "18", rimLight + "00", shade + "24");
      c.fillRect(0, 0, tile.width, tile.height);
      frames.set(key, tile);
    }
    dst.save();
    dst.imageSmoothingEnabled = false;
    dst.translate(x, y);
    dst.scale(dir, 1);
    dst.drawImage(tile, (-s * 47) / 128, (-s * 145) / 128, (s * 94) / 128, (s * 148) / 128);
    dst.restore();
  }

  function together(dst, x, y, s, pair, phase, walking, dir, t, options = {}) {
    const pose = options.pose ?? (walking ? "walk" : "idle"),
      sit = seatProgress(pose, options.sitProgress);
    const scene = options.scene ?? 0;
    walking = pose === "walk";
    if (pose === "sit") bench(dst, x, y, s);
    for (let i = 0; i < 2; i++) {
      const woman = !!i;
      const offset = (s * (32 - 9 * sit)) / 128;
      const X = x + (woman ? offset : -offset),
        height = s * (woman ? 0.93 : 1);
      const facing = walking ? dir : woman ? -1 : 1;
      const angle = phase + i * 0.36;
      const depth = walking ? (i ? 1.8 : -1.8) : 0;
      const Y = y + (s * depth) / 128;
      // A soft scene-coloured cast shadow plus short moving contact shadows.
      c = dst;
      dst.save();
      dst.translate(X, Y);
      dst.scale((facing * height) / 128, height / 128);
      const shade = (lights[scene] || lights[0])[1];
      dot(0, 0, 29, shade + "38", 3.9);
      dot(-5, -1, 22, shade + "34", 3.5);
      for (const far of [false, true]) {
        const { x: dx, lift } = gait(angle, far, woman, walking, sit);
        dst.globalAlpha = Math.max(0.08, 0.62 - lift * 0.055);
        dot(dx + 2, 0.2, 11, "#311830", 1.7);
      }
      dst.restore();
      draw(dst, X, Y, height, woman, facing, pair, angle, walking, t, true, {
        scene,
        pose,
        depth,
        sitProgress: sit,
      });
    }
  }
  return { initial, valid, fields, outfits, apply, selected, together, draw };
})();
