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
      ["Волосы", ["Волнистые", "Короткие", "Кудри", "С пробором"]],
      ["Цвет волос", ["Чёрные", "Каштановые", "Рыжие", "Русые", "Седые"], hair],
      ["Борода", ["Нет", "Короткая", "Длинная", "Окладистая"]],
      ["Головной убор", ["Нет", "Куфи", "Тюбетейка", "Шапка"]],
      ["Тон кожи", ["Светлый", "Персиковый", "Золотистый", "Смуглый", "Тёмный"], tones],
      ["Очки", ["Нет", "Есть"]],
      ["Рост", ["Средний", "Ниже", "Выше"]],
      ["Телосложение", ["Среднее", "Стройное", "Плотное"]],
    ],
    [
      ["Наряд", ["Платье", "Абая", "Пальто"]],
      ["Цвет наряда", colors, fabrics],
      ["Платок", ["Хиджаб", "Длинный химар", "Никаб"]],
      ["Цвет платка", colors, fabrics],
      ["Аксессуар", ["Нет", "Брошь", "Сумочка"]],
      ["Тон кожи", ["Светлый", "Персиковый", "Золотистый", "Смуглый", "Тёмный"], tones],
      ["Очки", ["Нет", "Есть"]],
      ["Рост", ["Средний", "Ниже", "Выше"]],
      ["Телосложение", ["Среднее", "Стройное", "Плотное"]],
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
      [0, 0, 0, 5, 0, 1, 1, 0, 1, 0, 0, 0],
      [0, 0, 0, 1, 1, 1, 0, 0, 0],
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
  function upgrade(pair) {
    return pair.map((part, i) => fields[i].map((_, j) => part[j] ?? 0));
  }
  function valid(pair) {
    return (
      Array.isArray(pair) &&
      pair.length === 2 &&
      fields.every(
        (group, i) =>
          Array.isArray(pair[i]) &&
          [group.length, group.length - 2].includes(pair[i].length) &&
          group.every(
            ([, options], j) =>
              j >= pair[i].length ||
              (Number.isInteger(pair[i][j]) && pair[i][j] >= 0 && pair[i][j] < options.length),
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
  const sunsets = ["#ffd681", "#56213d", 0.16],
    firelight = ["#ffb251", "#291333", 0.155];
  function lighting(scene, light) {
    return light === "sunset" ? sunsets : light === "fire" ? firelight : lights[scene] || lights[0];
  }
  // Body proportions are relative to the common ground line. A seated pair
  // shares the same bench and loses most of the height difference in the legs.
  function stature(p, woman, sit, act) {
    const difference = [0, -0.061, 0.057][p[woman ? 7 : 10] || 0];
    const settle = act?.name === "hug" ? act.close * 0.5 : sit * 0.6;
    return (woman ? 0.93 : 1) + difference * (1 - settle);
  }
  function dress(p, woman, season) {
    if (season < 0) return p;
    const q = p.slice();
    if (season === 3 || season === 2) q[0] = woman ? 2 : 4;
    if (!woman && !q[7] && season === 3) q[7] = 3;
    if (season === 1) {
      if (woman && q[0] === 2) q[0] = 0;
      if (!woman) {
        if (q[0] !== 3) q[0] = 0;
        if (q[7] === 3) q[7] = 0;
      }
    }
    return q;
  }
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
  function gait(phase, far, woman, walking, sitting, act, scale, stride = 1) {
    if (act?.name === "scarf") {
      // The trailing foot stays planted as they take one small step closer.
      const distance = (act.close * 7) / scale;
      return { x: far ? 4 + distance : -5 - distance, lift: far ? Math.sin(act.close * PI) * 4 : 0, turn: 0 };
    }
    if (act?.name === "petal") {
      const t = act.close;
      return { x: far ? 4 + t * 8 : -5 - t * 10, lift: far ? Math.sin(PI * t) * 3 : 0, turn: 0 };
    }
    if (act?.name === "hug") {
      const u = far ? beat(act.p, 0.03, 0.52) : beat(act.p, 0.4, 0.89);
      const lift = Math.sin(u * PI);
      return { x: (far ? 4 : -5) + u * (far ? 13 : 16) - 16 * act.close, lift: lift * 4, turn: lift * 0.14 };
    }
    if (act?.name === "lean") return { x: (far ? 4 : -5) + sitting * 6 - 7 * act.close, lift: 0, turn: 0 };
    if (sitting) return { x: (far ? 4 : -5) + sitting * 6, lift: 0, turn: 0 };
    if (!walking) return { x: far ? 4 : -5, lift: 0, turn: 0 };
    const u = (((phase / PI + (far ? 1 : 0)) % 2) + 2) % 2,
      half = (128 * 0.37 * 0.5) / scale;
    const lift = u <= 1 ? 0 : Math.sin(PI * (u - 1));
    return {
      x: lerp(far ? 4 : -5, half * (u <= 1 ? 1 - u * 2 : -Math.cos(PI * (u - 1))), stride),
      lift: lift * (10.4 - 2.7 * (u - 1)) * stride + 3.2 * lift * Math.sin(PI * stride),
      turn: stride * lift * (0.24 + 0.52 * Math.cos(PI * (u - 1))),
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
  function sleeve(cloth, skin, X, Y, near, detail, holding, raised, sit, elbow) {
    const x = near ? -4 : 4,
      y = 40,
      dx = X - x,
      dy = Y - y;
    const bend = raised ? 9 : sit ? 8 : holding ? 4.8 : 3.3;
    const midX = elbow ? elbow[0] : x + 0.49 * dx + (holding && dx < 0 ? 1 : -1) * bend;
    const midY = elbow ? elbow[1] : y + 0.52 * dy + (holding ? 5 : 2);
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

  function layers(p, f, scarf, season, woman, wind, sit, bob) {
    // Layer against the existing shoulder and hem anchors. Each coat uses
    // the chosen fabric with either a woven facing, or a quiet lining.
    if (season === 1) {
      // Embroidery on a light linen collar or the edge of a summer dress.
      if (woman) {
        const h = 78 + 12 * wind * 0.025;
        const w = -12 + wind * 0.15;
        path(`M-12 50L8 59Q2 68 ${w - 2} ${h}Q-11 60 -12 50`, f[3], f[2], 0.77);
        line(`M11 53 Q5 62 ${w} ${h} M11 56 Q6 66 ${w - 1} ${h + 3}`, f[5], 1.3);
        for (let i = 0; i < 4; i++) dot(w + i * 4, h + 1 - i * 4, 1.05, scarf[4]);
      } else {
        path("M-5 31 L4 35 H9 L8 40 L10 54 H5 L4 40 L-6 36Z", f[4], f[1], 1);
        line("M-5 33L5 37H9 M6 39L7 53", f[5], 1.2);
        for (let y = 41; y < 54; y += 4) dot(8, y, 0.85, gold);
      }
      return;
    }
    if (season === 0) {
      if (woman) {
        // A petal-shaped wrap with an embroidered edge and a narrow sash.
        const end = lerp(103, 81, sit) - bob * 0.25;
        const left = -16 + wind * 0.43;
        path(
          `M-14 40 Q-15 57 -13 67 L${left} ${end} Q8 ${end - 10} 12 60L8 39Z`,
          grad(-17, 42, 12, 74, f[2], f[3], f[2], f[4]),
          f[1],
          1.05,
        );
        line(`M-13 65 L${left + 3} ${end - 6} Q4 ${end - 12} 12 58`, f[4], 1.35);
        line(`M${left + 2} ${end - 2} Q8 ${end - 11} 12 58`, f[5], 0.95);
        for (let j = 0; j < 4; j++) {
          const x = left + 5 + j * 4,
            y = end - (j * j * 0.6 + j * 2 + 8);
          path(`M${x} ${y}q-5 -3 -3 -4l3 2q-1 -5 1 -4Z`, scarf[3]);
          dot(x - 1, y - 0.5, 0.8, sun);
        }
        line("M-14 59Q-4 62 12 58", f[1], 3.7);
        line("M-14 58Q-4 61 12 57", f[4], 1.3);
        jewel(6, 59);
      } else if (p[0] === 0 || p[0] === 1) {
        // The waistcoat keeps the shirt underneath visible.
        const shade = dye(blend(fabrics[p[1]], fabrics[p[3]], 0.47));
        path(
          "M-5 32L6 46 L7 66L2 71L-14 68 Q-12 56 -15 41Q-14 35 -5 32Z",
          grad(-11, 44, 10, 57, shade[2], shade[3], shade[2]),
          shade[0],
          1.2,
        );
        path("M10 35Q17 40 14 67L10 71L7 66V47Z", shade[3], shade[0], 1.1);
        line("M-4 35L5 47 V65L1 69 M11 40L8 47V66L11 69", shade[4], 1.2);
        line("M-3 60l5 2", shade[0], 2.8);
        line("M-3 59l5 2", shade[5], 0.98);
        for (let i = 0; i < 4; i++) {
          dot(6, 49 + i * 5, 1.5, shade[0]);
          dot(6, 48.5 + i * 5, 0.8, gold);
        }
      }
      return;
    }
    const frost = season === 3;
    const edge = frost ? "#fff1ca" : f[5];
    const trim = dye(blend(fabrics[p[1]], fabrics[p[3]], 0.38));
    // Duffle front, reverse folds and a waterproof shoulder cape.
    const bottom = lerp(woman ? 107 : 87, 79, sit);
    const left = -17 + wind * 0.36;
    path(
      `M-14 39Q-16 51 -14 60 Q-15 72 ${left} ${bottom}Q-3 ${bottom + 4} 6 ${bottom}L7 49L0 33Z`,
      grad(-19, 40, 8, 66, f[1], trim[3], f[2], f[3]),
      f[0],
      1.1,
    );
    line(`M-10 57Q-5 74 ${left + 6} ${bottom - 2}M6 57L4 ${bottom - 4}`, f[4], 1.4);
    line(`M5 56Q7 67 5 ${bottom}L8 ${bottom}`, trim[1], 1.55);
    line("M-11 67 L-3 71L-1 67 M-1 69 L-2 77", f[1], 2);
    line("M-10 66L-3 68", f[4]);
    path("M-15 48 Q-17 36 -7 33 L7 32Q16 34 16 48Q1 54 -15 48Z", trim[3], trim[1]);
    line("M-14 48Q-3 53 15 48", trim[5]);
    if (frost) {
      for (let k = 0; k < 4; k++) {
        const y = 49 + k * 8;
        line(`M2 ${y + 1}h9`, trim[0], 3.5);
        line(`M3 ${y}h7`, "#b67544", 1.9);
        line(`M7 ${y - 1}V${y + 2}`, edge, 1.65);
      }
    } else {
      line("M-15 58Q-1 61 13 58", trim[0], 5);
      line("M-15 57 Q-1 60 13 57", trim[3], 3.6);
      path("M3 56H9V61H3Z", trim[2], gold, 1.2);
      for (let y = 49; y < bottom - 5; y += 11) {
        dot(7, y, 1.55, f[0]);
        dot(6.7, y - 0.6, 0.7, gold);
      }
    }
  }
  function collar(p, f, scarf, woman, wind, season, tuck = 0) {
    const frost = season === 3;
    const trim = woman ? scarf : dye(blend(fabrics[p[3]], fabrics[p[1]], 0.11));
    if (frost) {
      const lining = dye("#eed7ab");
      path(
        "M-16 44Q-25 34 -15 27 L6 30 Q18 28 17 42Q3 51 -16 44Z",
        grad(-14, 28, 8, 42, lining[3], lining[4], lining[2]),
        lining[0],
      );
      for (let i = 0; i < 10; i++) {
        const x = i * 3.48 - 16,
          y = 41 + Math.sin(i * 0.37) * 4;
        dot(x, y, 3.8, lining[1]);
        dot(x - 0.3, y - 1, 3.3, lining[3]);
        dot(x - 0.8, y - 2, 2, lining[4]);
      }
    }
    if (woman) return;
    const flap = -8 + wind * 0.65 + 6 * tuck,
      h = frost ? 63 : 55;
    path(
      `M-10 33L-3 34Q-1 47 ${flap + 7} ${h - 1}L${flap - 4} ${h - 2}L-13 39Z`,
      grad(-10, 30, flap + 5, h, trim[1], trim[2], trim[3]),
      trim[0],
    );
    line(`M${flap - 4} ${h - 6}l10 1 M${flap - 4} ${h - 4}l10 1`, trim[5]);
    for (let i = 0; i < 4; i++) line(`M${flap - 3 + i * 2.7} ${h - 1}l${wind * 0.13} 3`, trim[2], 1.55);
    path(
      `M-12 28Q-4 33 11 31 Q${18 + 2 * tuck} ${35 - 3 * tuck} 12 ${42 - 3 * tuck} Q1 47 -13 39Z`,
      grad(-12, 33, 13, 38, trim[1], trim[3], trim[4]),
      trim[0],
      1.3,
    );
    line("M-10 31Q-2 38 10 34 M-12 36 Q-5 41 2 40", trim[5], 1.35);
    line("M-9 40Q3 44 12 35", trim[1], 2);
  }
  function snow(woman) {
    for (let i = 0; i < 4; i++) {
      const x = -10 + i * 2.8,
        y = (woman ? 37 : 36) + Math.sin(i * 3) * 1.4;
      dot(x, y, 1, "#e7fcff", 0.7);
    }
  }
  function blend(a, b, weight) {
    return (
      "#" +
      [1, 3, 5]
        .map((i) =>
          Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), weight))
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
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

  function face(p, skin, woman, blink, joy, gaze) {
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
      const l = p[6] === 2 ? 6 : p[6] === 3 ? 4 : 0;
      if (p[6] === 3) {
        path("M-6 15 Q-2 23 8 24L13 24Q17 32 13 36Q8 42 -1 36L-7 27Z", hairTone[2], hairTone[0]);
        line("M-4 23 Q-5 30 1 34 M0 30 Q4 38 9 37 M11 34l-2 3", hairTone[4]);
      }
      path(
        `M-4 17 Q0 26 5 26 L9 24 L13 24 Q16 30 9 ${34 + l} L5 ${33 + l} Q-4 ${32 + l / 3} -6 25Z`,
        hairTone[2],
        hairTone[0],
      );
      path(`M1 27 Q6 32 13 26 L10 ${32 + l} L5 ${32 + l}Z`, hairTone[3]);
      line(`M4 28 L7 ${31 + l} M11 28 L8 ${32 + l} M-1 25 L2 31`, hairTone[1]);
    }
    path("M9 10 L12 13 L12 17 L15 21 L12 21 L11 19 Z", skin[4]);
    // A readable profile with a shaded upper lid and a small reflected highlight.
    path("M9 13Q11 13 11 17L9 16 M9 22L12 21L11 22Z", skin[2]);
    line("M12 17L14 20", skin[5], 0.9);
    const e = 7 + gaze * 0.7;
    line(`M${e - 4} 14 q3 -1.8 6 -.2`, hairTone[0], woman ? 1.15 : 1.55);
    if (blink || joy) line(`M${e - 2.8} 18 Q${e} ${joy ? 15.7 : 20} ${e + 2} 18`, ink, 1.4);
    else {
      dot(e, 18.1, 2.38, skin[4], 2.65);
      dot(e + 0.45, 18 - Math.abs(gaze) * 0.65, 1.85, "#351d2b", 2.65);
      line("M5 16 Q7 15 9 16", ink, 1.1);
      dot(e + 0.45, 16.9 - Math.abs(gaze) * 0.65, 0.8, "#fff9d8");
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
  // Three-quarter view for the few frames between the two profiles.
  // Keep the eyes level and draw the second brow as the face turns in.
  function turningFace(p, skin, woman, turn, blink, gaze) {
    c.save();
    const h = woman ? dye(fabrics[p[3]]) : dye(hair[p[5]]);
    const glasses = woman ? p[6] : p[9];
    const scarf = woman && p[2] === 2;
    const beard = !woman && p[6];
    const reverse = gaze < -0.5;
    if (reverse) c.scale(-1, 1);
    const focus = Math.abs(gaze);
    c.translate((1 - turn) * 8, -focus);

    if (woman) {
      path("M-13 21 Q-14 8 0 7 Q13 7 13 20 Q12 34 0 34 Q-12 33 -13 21Z", h[1], h[0], 1.3);
      line("M-12 14 Q0 0 12 14", h[5], 1.3);
    }
    path(
      "M-11 20 Q-12 13 -7 10 Q0 6 8 10 Q12 13 11 21 Q9 31 0 31 Q-9 31 -11 20Z",
      grad(-11, 13, 10, 19, skin[2], skin[3], skin[3], skin[4]),
      skin[0],
      1.15,
    );
    if (!woman) {
      path("M-12 17L-12 7L10 6L12 15L7 9L-4 12L-1 9L-9 12Z", h[2]);
    }
    if (beard) {
      const end = [0, 34, 40, 37][beard];
      path(
        `M-11 19Q-7 27 0 26Q8 26 11 19L10 30Q8 ${end} 0 ${end} Q-8 ${end} -11 30Z`,
        grad(-9, 27, 9, 30, h[1], h[2], h[3]),
        h[0],
      );
      line(`M-6 28L-4 ${end - 5} M4 28 L3 ${end - 4}`, h[1], 1.3);
    }
    if (scarf) {
      path("M-11 20Q0 24 11 20L13 34L-12 36Z", h[1], h[0], 1.3);
      line("M-10 23Q0 27 10 23", h[3]);
    } else {
      line("M1 19L2 22L0 22", skin[2], 1.1);
      line("M-3 24Q0 26 3 24", skin[0], 1.1);
    }
    for (const dir of [-1, 1]) {
      c.save();
      c.scale(dir, 1);
      line("M3 14Q6 12 9 14", ink, 1.3);
      if (blink) line("M3 18Q6 20 8 18", ink, 1.45);
      else {
        const X = 5.5 + dir * (reverse ? 1 : -1) * focus;
        dot(X, 17.5 - focus * 0.75, 1.75, ink, 2.38);
        dot(X + 0.4, 16.75 - focus * 0.75, 0.8, sun);
      }
      if (glasses) {
        path("M.5 16 H10 V19 Q7 24 2 20Z", "#aef1ff22", ink, 1.05);
        line("M7 17L9 16.8", sun);
      }
      c.restore();
    }
    c.restore();
  }

  function manHead(p, skin, blink, joy, look, turn, gaze) {
    const h = dye(hair[p[5]]),
      style = p[4],
      hat = p[7];
    if (!look) face(p, skin, false, blink, joy, gaze);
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
    } else if (style === 3) {
      path("M-16 17 Q-19 4 -8 2 Q-4 -1 1 1 Q8 -3 15 3 Q19 7 11 11 Q6 7 2 6 L-2 11 Q-7 12 -12 17Z", h[2], h[0]);
      path("M-15 13 Q-11 0 2 2 Q-1 6 -4 7 Q-11 7 -15 13 M4 3 Q10 -1 15 6 L12 8Z", h[3]);
      line("M-13 9 Q-6 1 0 3 M4 3L1 8 M6 2Q10 1 13 5", h[4], 1.2);
      line("M-14 17 Q-10 10 -6 10 M-13 20L-9 16 M10 7L15 5", h[1], 1.3);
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
    if (turn > 0.3) turningFace(p, skin, false, turn, blink, gaze);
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
  function veil(p, f, skin, blink, joy, look, wind, act, gaze) {
    const tail = p[2] === 1 ? 85 : 55;
    // The scarf follows a tilt at the crown but hangs vertically at the hem.
    const drape = (x, y) => {
      if (!act?.tilt[1]) return x + " " + y;
      const weight = clamp((y - 35) / (tail - 40), 0, 1);
      const tilt = act.tilt[1] * weight * 0.87;
      const h = y - 30 - act.down[1] * weight * 0.6;
      return [x * Math.cos(tilt) + h * Math.sin(tilt), 30 + h * Math.cos(tilt) - x * Math.sin(tilt)].join(" ");
    };
    path("M-17 22 Q-21 -2 0 1 Q15 2 17 18 L17 27 L9 36 L-14 32Z", grad(-15, 8, 16, 15, f[2], f[4], f[3]), f[0]);
    if (!look) {
      face(p, skin, true, blink, joy, gaze);
      if (p[2] === 2) {
        path("M0 20 Q10 23 16 20 L14 36 L2 33Z", f[1], f[0]);
        line("M2 23 Q10 26 15 23", f[3], 1.5);
      }
    }
    const border = look ? "Q19 8 16 29 L14 39" : "Q16 5 17 16 Q11 9 8 10 Q2 12 0 20 Q-1 29 14 31 L15 39";
    path(
      `M-16 31 Q-18 26 -18 13 Q-15 -1 0 1 Q7 0 12 5 ${border} L${drape(13, tail - 4)} L${drape(8, tail)} Q${drape(-4, tail - 14)} ${drape(wind - 16, tail - 4)}Z`,
      grad(-18, 20, 16, 22, f[1], f[3], f[3], f[2]),
      f[0],
    );
    path("M-17 14 Q-11 6 5 6 Q-8 3 -16 11Z", f[4]);
    path("M-13 14 Q-5 31 12 32 L9 35 Q-8 29 -13 14Z", f[1]);
    path("M-16 19 Q-11 33 12 38 Q-1 39 -10 32 L-4 37 Q-15 35 -16 19Z", f[2]);
    path(
      `M-15 31 Q-4 43 10 39 L${drape(11, tail - 8)} Q3 43 -2 44 L${drape(7, tail - 4)} Q-1 46 ${drape(wind - 14, tail - 7)}Z`,
      f[2],
    );
    line("M-14 10 Q-6 0 6 4 M-14 19 Q-7 31 6 34 M-16 27 Q-13 33 -4 37", f[4], 1.3);
    line(
      `M-13 36 Q${drape(-15, tail - 10)} ${drape(wind - 12, tail - 8)} M-4 40 Q2 45 ${drape(9, tail - 5)}`,
      f[1],
      1.3,
    );
    line("M-16 14Q-7 2 8 6 M-10 28Q-4 34 8 36", f[4], 0.85);
    line(
      `M-11 38 Q${drape(-5, tail - 9)} ${drape(wind - 15, tail - 5)} M-1 41 Q${drape(8, tail - 9)} ${drape(6, tail - 7)}`,
      f[4],
      1.6,
    );
    line(`M${drape(wind - 15, tail - 6)}Q${drape(-2, tail - 16)} ${drape(8, tail - 2)}`, f[1], 1);
    if (!look) line("M-5 17 Q1 6 10 8", f[4], 1.8);
    if (look) {
      // The long cloth falls down her back. Keep the hem almost still
      // while her head comes to rest on his shoulder.
      const end = tail + 4;
      path(
        `M-15 13Q-7 -4 9 5Q15 9 14 23L${drape(15, end - 10)}Q${drape(6, end + 4)} ${drape(-12 + wind, end - 2)}L-17 20Z`,
        grad(-15, 10, 12, 32, f[1], f[3], f[4], f[2]),
      );
      for (let i = -1; i <= 1; i++) {
        line(`M${i * 7} 26Q${drape(i * 6, 39)} ${drape(i * 10 + wind * 0.35, end - 8)}`, f[i === 1 ? 4 : 2], 1.2);
      }
      line(`M${drape(-11 + wind, end - 6)}Q${drape(6, end - 1)} ${drape(12, end - 11)}`, f[5], 1);
    } else if (p[4] === 1) jewel(-8, 33);
  }
  function bench(dst, x, y, s, rear = false) {
    c = dst;
    c.save();
    c.translate(x, y);
    c.scale(s / 128, (s * (rear ? 0.68 : 1)) / 128);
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

  // Pair space uses sprite pixels. Y=0 is the standing husband's crown
  // and both soles land at Y=128. All wrists and props use this same rig.
  function beat(p, from, to) {
    const k = clamp((p - from) / (to - from), 0, 1);
    return k * k * (3 - 2 * k);
  }
  function choreography(options, sit, phase, walking, pair) {
    const name = options.gesture;
    if (!name) return null;
    const frame = Math.round(clamp(options.progress ?? 1, 0, 1) * 40);
    const p = frame / 40,
      giver = options.giver === 1 ? 1 : 0;
    const act = {
      name,
      key: [name, frame, giver, !!options.away, options.light, name === "petal" ? pair[1][7] : 0].join(":"),
      light: options.light,
      p,
      scene: options.scene ?? 0,
      gap: 32 - 9 * sit,
      palms: [],
      support: [],
      tilt: [0, 0],
      down: [0, 0],
      smile: [false, false],
      soft: [false, false],
      close: 0,
    };
    switch (name) {
      case "reach": {
        // Offer, answer, touch, then let the joined hands settle.
        for (const i of [0, 1]) {
          const u = beat(p, i ? 0.29 : 0, i ? 0.73 : 0.46);
          const settle = beat(p, 0.7, 1);
          act.palms.push([(i ? 1 : -1) * lerp(20, 0.4, u), lerp(77, 61 + 3 * i, u) + settle * (15 - 3 * i)]);
          act.tilt[i] = 0.14 * Math.sin(PI * u) + 0.07 * Math.sin(PI * p);
        }
        act.smile = [p > 0.71 && p < 0.93, p > 0.62 && p < 0.84];
        break;
      }
      case "glance": {
        const up = beat(p, 0.08, 0.42) * (1 - beat(p, 0.62, 0.94));
        for (const i of [0, 1]) {
          const u = beat(p, 0.03 + i * 0.14, 0.4 + i * 0.1) * (1 - beat(p, 0.69 + i * 0.06, 0.98));
          act.tilt[i] = (i ? -0.095 : 0.145) * u;
          act.palms.push([0, 76 - 11 * up + Math.sin(p * PI * 3) * up * 1.5]);
          act.smile[i] = p > 0.39 + i * 0.14 && p < 0.65 + i * 0.14;
        }
        break;
      }
      case "petal": {
        // A petal reaches the upper rim of her scarf. He leans in to lift
        // it, opens his hand, and the breeze carries it out of the frame.
        const reach = beat(p, 0.2, 0.53) * (1 - beat(p, 0.65, 0.95));
        const flower = beat(p, 0, 0.26),
          drift = beat(p, 0.57, 1);
        act.gap -= 10 * reach;
        act.close = reach;
        act.tilt = [0.17 * reach, 0.26 * reach];
        act.down = [1 * reach, 4 * reach];
        const crown = stature(pair[1], true, sit, act);
        const pin = [22 - 16 * crown, 128 - 115 * crown + 3 * reach];
        act.palms = [
          [pin[0] * reach, 76 - (76 - pin[1]) * reach],
          [-10 * reach, 76 - 3 * reach],
        ];
        act.smile = [p > 0.58 && p < 0.76, p > 0.47 && p < 0.72];
        act.petal = {
          x: pin[0] + 10 * (1 - reach) - 22 * (1 - flower) + 6 * Math.sin(flower * PI * 2) + drift * 28,
          y: pin[1] - (pin[1] + 4) * (1 - flower) - 17 * drift + 60 * drift * drift,
          drift,
        };
        break;
      }
      case "tea": {
        // Keep both rims level. His fingers find the handle before she lets go.
        const present = beat(p, 0.03, 0.43),
          take = beat(p, 0.56, 0.91),
          grip = beat(p, 0.14, 0.47),
          release = beat(p, 0.49, 0.79),
          herCup = beat(p, 0.56, 0.97);
        const x = 7 - present * 8 - take * 13,
          y = 55 - 6 * present + 4 * take;
        const x2 = 26 - herCup * 10,
          y2 = 69 - herCup * 14;
        act.cups = [
          [x, y],
          [x2, y2],
        ];
        act.palms[0] = [lerp(-17, x - 10, grip), lerp(76, y + 4, grip)];
        act.support[0] = [lerp(-38, x - 2, grip), lerp(76, y + 11, grip)];
        act.palms[1] = [lerp(x + 5, x2 - 5, release), lerp(y + 10, y2 + 10, release)];
        act.support[1] = [x2 + 9, y2 + 5];
        act.tilt = [0.18 * grip - 0.1 * take, 0.16 * present - 0.12 * release];
        act.smile = [p > 0.67 && p < 0.92, p > 0.42 && p < 0.66];
        break;
      }
      case "scarf": {
        const close = (act.close = beat(p, 0, 0.32) * (1 - beat(p, 0.75, 1)));
        const reach = beat(p, 0.16, 0.41) * (1 - beat(p, 0.66, 0.91));
        const brush = beat(p, 0.39, 0.61);
        const lift = (act.tuck = Math.sin(brush * PI));
        const size = stature(pair[0], false, 0, act);
        const width = [1, 0.872, 1.22][pair[0][11] || 0];
        act.key += ":" + size + ":" + width;
        act.gap -= close * 7;
        act.canopy = { x: -3, y: 54, spread: 1 };
        const collarX = -act.gap + (12 - 5 * brush) * size * width;
        const collarY = 128 - (86 + 4 * lift) * size;
        act.palms = [
          [-3, 54],
          [lerp(-1, collarX, reach), lerp(64, collarY, reach)],
        ];
        act.tilt = [0.19 * reach, 0.115 * close];
        act.smile = [p > 0.51 && p < 0.79, p > 0.69 && p < 0.95];
        break;
      }
      case "bouquet": {
        const d = giver ? 1 : -1,
          lift = beat(p, 0.02, 0.47),
          accept = beat(p, 0.61, 0.94);
        const x = d * (15 * (1 - lift) - 7 * accept);
        const y = 70 - 10 * lift + 5 * accept - 3 * Math.sin(lift * PI) - 1.5 * Math.sin(accept * PI);
        const receive = beat(p, 0.26, 0.56),
          release = beat(p, 0.59, 0.9);
        act.bunch = { x, y, angle: -d * (0.66 - 0.62 * lift - 0.49 * accept), blooms: options.blooms };
        act.palms[giver] = [lerp(x + d * 2, d * 22, release), lerp(y + 2, 77, release)];
        act.palms[1 - giver] = [lerp(-d * 21, x - d * 2, receive), lerp(77, y - 1, receive)];
        act.tilt[giver] = 0.16 * lift - 0.09 * accept;
        act.tilt[1 - giver] = 0.045 * receive + 0.085 * accept;
        act.smile[giver] = p > 0.56 && p < 0.9;
        act.smile[1 - giver] = p > 0.75;
        break;
      }
      case "kindle": {
        const up = beat(p, 0, 0.24) * (1 - beat(p, 0.58, 1));
        const other = 1 - giver;
        act.palms[giver] = [(giver ? 1 : -1) * up * 6, 76 - up * 44];
        act.palms[other] = [(other ? 1 : -1) * up * 15, 76 - up * 5];
        act.tilt[giver] = -0.21 * up;
        act.tilt[other] = -0.11 * up;
        act.smile[other] = p > 0.44 && p < 0.85;
        break;
      }
      case "warm": {
        // The sender wraps both hands around the recipient's still hands.
        const other = 1 - giver,
          d = giver ? 1 : -1;
        const lift = beat(p, 0.02, 0.49),
          cover = beat(p, 0.21, 0.65);
        const rub = Math.sin(beat(p, 0.58, 1) * PI * 3);
        const x = d * 4 * lift,
          y = lerp(76, 52, lift);
        act.palms[other] = [x, y];
        act.support[other] = [lerp(-d * 36, x - d * 6, lift), y + 3 * lift];
        act.palms[giver] = [x - d * 1.5 * lift, y + (6 + rub) * lift];
        act.support[giver] = [lerp(d * 36, x - d * 3, cover), lerp(76, y - 5, cover) - rub * 2];
        act.tilt[giver] = 0.25 * lift;
        act.tilt[other] = 0.1 * lift;
        act.soft[giver] = p > 0.52;
        act.soft[other] = p > 0.69;
        break;
      }
      case "umbrella": {
        // The middle of the pole keeps the same grip in both walk directions.
        const lift = beat(p, 0, 0.33),
          spread = beat(p, 0.23, 0.88);
        const bob = walking ? Math.round(Math.cos(phase * 2)) : 0;
        const x = -2 * lift,
          y = 76 - 23 * lift + 2 * spread + bob;
        act.palms = [
          [x, y],
          [x + 2 * lift, y + 8 * lift],
        ];
        act.canopy = { x, y, spread };
        act.tilt = [-0.1 * Math.sin(spread * PI), -0.04 * spread];
        break;
      }
      case "lean": {
        const nest = (act.close = sit * beat(p, 0, 0.82));
        const rest = sit * beat(p, 0.26, 1);
        act.away = !!options.away;
        act.gap -= (act.away ? 8 : 5) * nest;
        act.tilt = [0.065 * nest, (act.away ? 0.49 : 0.38) * rest];
        act.down = [0, (act.away ? 7 : 10) * rest];
        act.soft = [rest > 0.5, rest > 0.34];
        act.palms = [
          [0, 76 + 21 * sit],
          [0, 76 + 21 * sit],
        ];
        break;
      }
      case "hug": {
        const embrace = (act.close = beat(p, 0.05, 0.79));
        const settle = beat(p, 0.6, 1);
        act.gap -= 16 * embrace;
        act.tilt = [0.05 * embrace, 0.25 * settle];
        act.down = [0, 7 * settle];
        act.soft = [p > 0.52, p > 0.46];
        act.palms = [
          [0, 76 - 18 * embrace],
          [0, 76 - 18 * embrace],
        ];
        break;
      }
      default:
        return null;
    }
    return act;
  }

  // Draw at the same native resolution as the cached people. A single
  // reusable layer keeps the large umbrella outside the small sprite bounds.
  let propLayer, propKey;
  function playProps(dst, x, y, s, act, pair, t) {
    if (act.petal) {
      const a = act.petal;
      dst.save();
      dst.translate(x + (s * a.x) / 128, y + (s * (a.y - 128)) / 128);
      dst.scale(s / 128, s / 128);
      dst.rotate(act.p * 7.7);
      dst.globalAlpha *= clamp(5 - 5 * a.drift, 0, 1) * clamp(act.p * 14, 0, 1);
      c = dst;
      path("M-4 -1 Q-4 -5 0 -3 Q3 -4 4 0 Q1 4 -4 -1Z", "#ff9fbb", "#a3475a", 0.8);
      line("M-2 -2 L1 -1", "#fff3ce", 1.3);
      dst.restore();
      return;
    }
    if (!act.bunch && !act.cups && !act.canopy && act.name !== "hug") return;
    if (!propLayer) {
      propLayer = document.createElement("canvas");
      propLayer.width = 184;
      propLayer.height = 220;
    }
    // One cached frame. Reusing the static bouquet or a resting arm saves
    // path construction on every world redraw, even at high refresh rates.
    const extra = act.cups
      ? Math.round(t * 12)
      : act.canopy
        ? [act.canopy.y, Math.round(t * 20)]
        : act.bunch
          ? act.bunch.blooms
          : pair;
    const key = [act.key, act.scene, extra].join("|");
    if (propKey !== key) {
      propKey = key;
      c = propLayer.getContext("2d");
      c.clearRect(0, 0, 184, 220);
      c.lineJoin = c.lineCap = "round";
      c.save();
      c.translate(92, 78);
      if (act.canopy) umbrella(act.canopy, t);
      if (act.cups) act.cups.forEach(([x, y], i) => teacup(x, y, i, extra / 12));
      if (act.bunch) bouquet(act.bunch);
      if (act.name === "hug") embraceArms(act, pair);
      const [, shade, tint] = lighting(act.scene, act.light);
      c.globalCompositeOperation = "source-atop";
      c.globalAlpha = Number(tint) * (act.name === "hug" ? 0.95 : 0.5);
      c.fillStyle = shade;
      c.fillRect(-92, -78, 184, 220);
      c.restore();
    }
    dst.save();
    dst.imageSmoothingEnabled = false;
    dst.drawImage(propLayer, x - (s * 92) / 128, y - (s * 206) / 128, (s * 184) / 128, (s * 220) / 128);
    dst.restore();
  }

  function teacup(x, y, i, t) {
    const color = i ? ["#862443", "#e46464", "#ffac84"] : ["#21545e", "#20888a", "#81ded1"];
    c.save();
    c.translate(x, y);
    c.scale(i ? 0.92 : -1, i ? 0.92 : 1);
    // Porcelain, gilt lip, tea, hand-painted flower and a small reflected highlight.
    line("M7 1Q15 -1 12 5Q11 8 7 7", ink, 3.8);
    line("M7 1Q15 -1 12 5Q11 8 7 7", gold, 1.5);
    path(
      "M-9 0Q-9 9 -4 10Q0 11 4 10Q9 9 9 0Z",
      grad(-9, 0, 9, 0, color[0], color[1], color[2], color[1]),
      ink,
      1.4,
    );
    path("M-9 0Q-9 -4 0 -4Q9 -4 9 0Q5 3 0 3Q-6 3 -9 0Z", "#ffe3ae", ink, 1.3);
    dot(0, -0.2, 7, "#984124", 1.85);
    dot(1, -0.5, 4.7, "#dc833b", 0.95);
    line("M-7 4L-6 6M-3 9Q0 10 4 9", sun, 1.35);
    for (const d of [0, 1.57, 3.14, 4.71]) dot(1.7 * Math.cos(d), 5.7 + 1.6 * Math.sin(d), 0.95, "#fff4cf");
    dot(0, 5.7, 1, gold);
    for (let k = 0; k < 2; k++) {
      const phase = t * (2.5 + 0.4 * k) + i * 2.7;
      const shift = Math.sin(phase + k * 3) * 2.3;
      const h = 12 + Math.sin(phase * 0.69) * 3 + 6 * k;
      c.globalAlpha = 0.7 + 0.18 * Math.sin(phase);
      line(`M${k * 5 - 3} -5 q${shift - 5} -4 ${shift} ${-h * 0.48} t${shift} ${-h * 0.52}`, "#fff8df", 1.85);
    }
    c.restore();
  }

  function umbrella({ x, y, spread }, t) {
    c.translate(x, y);
    c.rotate(0.033 + spread * 0.018 * Math.sin(t * 1.8));
    line("M0 -111V12Q0 20 -6 18Q-9 17 -8 13", "#381e33", 4);
    line("M0 -110V12Q0 19 -6 17Q-8 16 -8 13", "#d68a51", 2.2);
    line("M-1 -54V-8 M-6 15V14", sun, 1);
    const open = spread + 0.04 * Math.sin(spread * PI);
    const w = lerp(5, 71, open),
      top = -107,
      rim = lerp(-40, -69, open);

    // Ribs meet at the crown. Each curved wedge unfurls, then the
    // scalloped edge bounces as its spoke locks in place.
    const rib = (i) =>
      [
        [-w, rim],
        [-0.56 * w, rim + 3 * open],
        [0, rim + 4 * open],
        [0.56 * w, rim + 3 * open],
        [w, rim],
      ][i];
    const join = (i) => {
      const [rx, ry] = rib(i);
      return [rx * 0.74, top + (ry - top) * 0.19, rx, ry];
    };
    const shades = [
      ["#e66c50", "#923053"],
      ["#ffaf70", "#d04644"],
      ["#e96d4e", "#a82e47"],
      ["#cb4348", "#742042"],
    ];
    for (let i = 0; i < 4; i++) {
      const [ax, ay, X, Y] = join(i),
        [bx, by, U, V] = join(i + 1);
      const dip = (Y + V) / 2 - 9 * open;
      path(
        `M0 ${top} Q${ax} ${ay} ${X} ${Y} Q${(X + U) / 2} ${dip} ${U} ${V} Q${bx} ${by} 0 ${top}Z`,
        grad(0, top, 0, rim + 2, ...shades[i]),
        "#592039",
        1.3,
      );
      if (open > 0.24) {
        line(`M${X} ${Y - 2} Q${(X + U) / 2} ${dip - 2} ${U} ${V - 2}`, gold, 1.7);
        line(`M${X} ${Y - 5} Q${(X + U) / 2} ${dip - 6} ${U} ${V - 5}`, "#67243b", 1);
        const starX = (X + U) * 0.43,
          starY = dip - 5;
        path(`M${starX} ${starY - 3} l1.6 2 2 1 -2 1 -1.6 2 -1.5 -2 -2 -1 2 -1Z`, gold);
      }
    }
    for (let i = 0; i <= 4; i++) {
      const [ax, ay, X, Y] = join(i);
      line(`M0 ${top + 1} Q${ax + 1} ${ay} ${X + 1} ${Y - 3}`, i === 0 ? sun : "#f5a46d", 1.1);
      dot(X, Y, 1.9, "#652736");
      dot(X, Y - 1, 1.2, gold);
      if (spread > 0.96 && (i === 0 || i === 4)) {
        const k = (t * 0.84 + i * 0.37) % 1;
        if (k < 0.59) {
          c.globalAlpha = 1 - k / 0.59;
          dot(X - 3 * k, Y + 2 + 125 * k * k, 1.35, "#cfeaff", 2.8);
          c.globalAlpha = 1;
        }
      }
    }
    path("M-4 -105Q0 -112 4 -105L1 -104H-3Z", "#d9783e", "#5c2231");
    dot(-1, -107, 1.3, sun);
  }
  function bouquet({ x, y, angle, blooms }) {
    c.translate(x, y);
    c.rotate(angle);
    const flowers = [
      ["#6b9ce7", "#363565"],
      ["#ff94bd", "#a43359"],
      ["#fff6d3", "#c78537"],
      ["#b194ef", "#553370"],
      ["#f66c58", "#952c3b"],
    ];
    for (let i = -1; i <= 1; i++) line(`M${i * 1.8} 9 L0 0 L${-i * 9} -17`, "#365133", 2.2);
    path("M-2 0L-14 -18L-10 -25L10 -22L15 -18L2 0Z", "#a05b3a", "#5f2730");
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      path("M4 -10Q7 -22 18 -22Q16 -13 4 -10M0 -13Q-4 -25 6 -29Q8 -17 0 -13", "#6d9d4b", "#2a4d39");
      line("M5 -12L15 -20 M1 -15L5 -25", "#bdd478", 1.2);
      c.restore();
    }
    const display = [
      [-9, -19],
      [9, -19],
      [0, -25],
    ];
    for (let i = 0; i < display.length; i++) {
      const [u, v] = display[i];
      const id = blooms?.[i] ?? [1, 2, 4][i];
      const [light, shadow] = flowers[id] || flowers[1];
      const n = [9, 5, 12, 6, 5][id] || 5;
      for (let ring = 0; ring < 2; ring++)
        for (let j = 0; j < n; j++) {
          const a = (j * 2 * PI) / n,
            bx = u + 4 * Math.sin(a),
            by = v + 4 * Math.cos(a);
          dot(bx, by, (n > 6 ? 2.45 : 3.2) - ring, ring ? light : shadow);
          if (ring) dot(bx - 0.65, by - 0.9, 0.85, "#fff9e7bc");
        }
      dot(u, v, 2.7, "#883128");
      dot(u, v, 1.9, "#ffb738");
      dot(u - 0.6, v - 0.6, 1, sun);
    }
    path("M-14 -16L3 -7L12 -14L3 -3H-4Z", "#f6b97a", "#793932", 1.35);
    path("M-3 -3L13 -15L3 -3Z", "#fadfa7", "#794235", 1);
    line("M-10 -13L2 -6M3 -6L10 -12", sun, 1.1);
    path(
      "M0 -3Q-10 -12 -9 -5Q-9 -2 -2 -4L-6 4L-3 3L0 -3L4 5L4 2L8 4L2 -4Q10 -2 8 -6Q8 -9 0 -3Z",
      "#ce3c51",
      "#6c273d",
      1.1,
    );
    dot(0, -4, 2.1, "#faad6c");
  }

  function embraceArms(act, pair) {
    // Crossing arms are layered over both coats, otherwise the foreground
    // character would hide their partner's sleeve halfway through the hug.
    for (const i of [1, 0]) {
      const f = pair[i],
        woman = i === 1,
        d = woman ? -1 : 1,
        scale = stature(f, woman, 0, act);
      const u = beat(act.p, i ? 0.16 : 0.02, i ? 0.87 : 0.73);
      c.save();
      c.translate(-d * act.gap, 128 * (1 - scale));
      c.scale(scale * d, scale);
      const handX = lerp(-6, woman ? 34 : 38, u);
      const handY = lerp(76, woman ? 55 : 48, u) - (woman ? 0 : 12) * Math.sin(PI * u);
      const elbow = [lerp(-8, 12, u), lerp(61, woman ? 66 : 57, u)];
      sleeve(
        dye(fabrics[f[1]]),
        dye(tones[f[woman ? 5 : 8]]),
        handX,
        handY,
        true,
        f[0] === (woman ? 1 : 3),
        true,
        true,
        0,
        elbow,
      );
      c.restore();
    }
  }

  // Twelve in-between seated poses keep the hands together while the knees bend.
  function seatProgress(pose, amount = 1) {
    return pose === "sit" ? Math.round(Math.min(1, Math.max(0, amount)) * 12) / 12 : 0;
  }
  function draw(dst, x, y, s, woman, dir, pair, phase, walking, t, joined = true, options = {}) {
    const season = options.seasonal === false || options.scene == null || options.scene > 3 ? -1 : options.scene;
    const p = dress((pair || defaults)[+woman], woman, season);
    const scene = options.scene ?? 0,
      pose = options.pose ?? (walking ? "walk" : "idle");
    const sit = seatProgress(pose, options.sitProgress),
      act = options.action,
      index = +woman,
      look = !!options.away || (pose === "look" && options.gaze == null),
      joy = act?.smile[index] || pose === "joy";
    const liftArms = joy && !act;
    const scale = stature(p, woman, sit, act);
    const stride = options.stride ?? (walking ? 1 : 0),
      turn = options.turn || 0;
    // A garden glance leads with the eyes, then turns the neck while both
    // feet stay planted. Keep the scarf's drape and the shoulders in place.
    const gaze = !walking && !look ? Math.round((options.gaze || 0) * dir * 16) / 16 : 0;
    const swivel = beat(-gaze, woman ? 0.05 : 0, woman ? 1 : 0.93);
    const headTurn = Math.max(turn, swivel < 0.5 ? swivel * 2 : 1 - (swivel - 0.5) * 0.79);
    const shape = [1, 0.872, 1.22][p[woman ? 8 : 11] || 0];
    const [rimLight, shade, tint] = lighting(scene, options.light);
    const cloth = dye(fabrics[p[1]]),
      scarf = dye(fabrics[p[3]]),
      skin = dye(tones[p[woman ? 5 : 8]]);
    const inward = (woman ? -1 : 1) * dir;
    const frame = walking ? Math.round((phase * 24) / PI) % 48 : 0;
    phase = (frame * PI) / 24;
    const bob = sit
      ? Math.round(sit * (woman ? 27 : 29))
      : walking
        ? -Math.round(Math.sin(phase) ** 2 * 2.7 * stride)
        : 0;
    const wind = Math.round(
      1.7 * Math.sin(t * 2.32 + 0.9) +
        1.2 * Math.sin(t * 1.67) +
        (walking ? (-7.5 + 1.6 * Math.sin(phase * 2 - 0.45)) * stride : 0),
    );
    const blink = turn > 0.89 || act?.soft[index] || (t + (woman ? 2.12 : 0.17)) % (woman ? 4.7 : 4.15) < 0.13;
    const breath = Math.round(Math.sin(t * 2.11 + (woman ? 1.32 : 0)));
    const nod = Math.round(Math.sin(t * 1.55 + (woman ? 0.58 : 0)));
    const key = [
      woman,
      ...p,
      scene,
      season,
      options.light,
      look,
      pose,
      sit,
      stride,
      turn,
      gaze,
      frame,
      blink,
      breath,
      nod,
      wind,
      inward,
      joined,
      act?.key,
    ].join(",");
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
      const feet = [false, true].map((far) => gait(phase, far, woman, walking, sit, act, scale, stride));
      const shoulder = walking
        ? (1.1 + Math.cos(phase - 0.4) * 0.64) * stride
        : sit
          ? 2 * sit + 3 * Math.sin(sit * PI)
          : liftArms
            ? 3
            : 0;
      const arm = (near) => {
        if (near && act?.name === "hug") return;
        const hold = joined && (near ? inward < 0 : inward > 0);
        const swing = walking ? (near ? 1 : -1) * Math.cos(phase - 0.16) * stride : 0;
        const high = liftArms || sit > 0.5;
        const hands = season === 3 ? dye(blend(fabrics[p[3]], "#764133", 0.48)) : skin;
        const reach = lerp(32, 23, sit) / scale;
        // Both hands share one world-space point, including while bobbing.
        const palmHeight = liftArms ? 52 : 76 + 21 * sit;
        const Y = 128 - (128 - palmHeight + (options.depth || 0)) / scale - bob;
        const freeX = lerp((near ? -6 : 4) - swing * 14 + nod, 13, sit);
        const freeY = 76 - Math.abs(swing) * 4 - 6 * sit;
        const mark = hold ? act?.palms[index] : act?.support[index];
        if (mark) {
          const localX = ((mark[0] + (woman ? -1 : 1) * act.gap) * dir) / scale - (near ? shoulder : 0);
          const localY = 128 - (128 - mark[1] + (options.depth || 0)) / scale - bob;
          const lifted = clamp((76 - localY) / 24, 0, 1);
          sleeve(cloth, hands, localX, localY, near, woman ? p[0] === 1 : p[0] === 3, true, lifted > 0.6, sit, [
            lerp(near ? -4 : 4, localX, 0.41) - inward * (3 + lifted * 4),
            lerp(40, localY, 0.5) + 5 + lifted * 8,
          ]);
          return;
        }
        sleeve(
          cloth,
          hands,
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
          `M${act ? -8 : -16} ${act ? 25 : 15} Q-16 35 ${-23 + wind} ${tail * 0.7} L${-21 + wind} ${tail} Q-14 ${tail - 4} -3 ${tail - 2} L-2 17Z`,
          scarf[2],
          scarf[0],
        );
        path(
          `M${act ? -8 : -14} ${act ? 25 : 21} Q-15 35 ${-22 + wind} ${tail * 0.7} L${-20 + wind} ${tail - 5} L-12 42Z`,
          scarf[3],
        );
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
      c.save();
      c.scale(shape, 1);
      garment(p, cloth, woman, feet, bob, sit, wind);
      if (season >= 0) layers(p, cloth, scarf, season, woman, wind, sit, bob);
      if (look) {
        // Seen from the pier: the yoke and seam face the viewer, the
        // buttons and embroidery face the horizon.
        path(
          "M-12 38 Q-7 31 -2 31 L7 31 Q13 32 14 43 L13 66 L14 73 Q4 78 -13 74 L-12 56Z",
          grad(-14, 52, 14, 54, cloth[2], cloth[4], cloth[3], cloth[2]),
          cloth[0],
          1.3,
        );
        line("M-10 45Q0 42 13 45M-10 66L0 68L10 65M-7 71Q0 75 13 70", cloth[2], 1.55);
        line("M-9 44Q0 41 13 44M-6 69Q0 73 13 68", cloth[5], 1);
        path("M-1 44L0 66L1 46L5 67L2 44Z", cloth[2]);
      }
      c.restore();
      if (woman && p[4] === 2) {
        line("M7 39 L-13 68", "#523338", 3);
        line("M7 39 L-13 68", "#d1884b", 1.2);
        path("M-19 65 H-2 L0 77 Q-9 81 -19 78Z", "#7f422e", "#432038");
        path("M-20 65 H-2 L-2 70 Q-12 74 -19 70Z", "#be7744", "#533033");
        jewel(-10, 71);
      }
      arm(true);
      if (season === 3) snow(woman);
      path("M-6 28 H4 V36 Q-1 35 -6 33Z", skin[2]);
      if (season === 3 || season === 2 || (act?.name === "scarf" && !woman))
        collar(p, cloth, scarf, woman, wind, season, act?.tuck);
      c.translate(-headTurn, 30 + breath + 1.5 * turn + (act?.down[index] || 0));
      c.rotate(
        (act?.tilt[index] || 0) -
          0.17 * gaze +
          (walking ? Math.sin(phase * 2 + 0.38) * 0.022 * stride : 0) +
          (woman ? -1 : 1) * 0.025 +
          nod * 0.027 +
          (liftArms ? 0.08 : sit ? 0.06 : 0),
      );
      c.translate(0, -30);
      // Pass through a three-quarter view on the way to a side profile. The
      // lower part of her veil stays over her shoulders during the turn.
      if (swivel > 0.88 && turn < 0.1) {
        if (woman) veil(p, scarf, skin, blink, joy, true, wind, act, gaze);
        c.save();
        c.scale(-1, 1);
        if (woman) {
          c.beginPath();
          c.rect(-22, -7, 44, 43);
          c.clip();
          veil(p, scarf, skin, blink, joy, false, -wind, act, -gaze);
        } else manHead(p, skin, blink, joy, false, 0, -gaze);
        c.restore();
      } else if (woman) {
        veil(p, scarf, skin, blink, joy, look || headTurn > 0.3, wind, act, gaze);
        if (!look && headTurn > 0.3) turningFace(p, skin, true, headTurn, blink, gaze);
      } else manHead(p, skin, blink, joy, look || headTurn > 0.3, look ? 0 : headTurn, gaze);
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
      c.globalAlpha = 1;
      const front =
        options.light === "fire"
          ? -inward
          : options.light === "sunset"
            ? -1
            : scene === 2
              ? inward
              : scene === 3
                ? -1
                : 1;
      c.fillStyle = grad(
        47 + front * 18,
        27,
        47 - front * 15,
        31,
        rimLight + (options.light ? "85" : "55"),
        rimLight + "00",
        shade + "24",
      );
      c.fillRect(0, 0, tile.width, tile.height);
      c.globalCompositeOperation = "source-over";
      frames.set(key, tile);
    }
    dst.save();
    dst.imageSmoothingEnabled = false;
    dst.translate(x, y);
    dst.scale(dir, 1);
    dst.drawImage(tile, (-s * 47) / 128, (-s * 145) / 128, (s * 94) / 128, (s * 148) / 128);
    dst.restore();
  }

  // Use one independent transition per live canvas. Previews and exported
  // pictures remain deterministic, with no animation state leaking into them.
  const transitions = new WeakMap();
  function movement(dst, t, scene, walking, dir) {
    let move = transitions.get(dst);
    const target = walking ? [dir, dir] : [1, -1];
    if (!move || move.scene !== scene || t < move.time || t - move.time > 0.26) {
      move = { time: t, scene, stride: +walking, direction: target };
      transitions.set(dst, move);
      return move;
    }
    const dt = t - move.time;
    const approach = (value, goal, speed) => value + clamp(goal - value, -speed * dt, speed * dt);
    move.stride = approach(move.stride, +walking, walking ? 7 : 4.7);
    for (let i = 0; i < 2; i++) move.direction[i] = approach(move.direction[i], target[i], i ? 8.5 : 9.5);
    move.time = t;
    // Keep the frame-cache key bounded across high-refresh phones.
    return { stride: move.stride, direction: move.direction.map((d) => Math.round(d * 8) / 8) };
  }
  function together(dst, x, y, s, pair, phase, walking, dir, t, options = {}) {
    const pose = options.gesture === "lean" ? "sit" : (options.pose ?? (walking ? "walk" : "idle")),
      sit = seatProgress(pose, options.sitProgress);
    const scene = options.scene ?? 0;
    walking = pose === "walk";
    const motion = options.motion ? movement(dst, t, scene, walking, dir) : null;
    const action = choreography(options, sit, phase, walking, pair || defaults);
    const showBench = pose === "sit" && options.bench !== false && !options.noBench;
    if (showBench && !options.away) bench(dst, x, y, s);
    if (action?.canopy) playProps(dst, x, y, s, action, pair || defaults, t);
    for (let i = 0; i < 2; i++) {
      const woman = !!i;
      const offset = (s * (action?.gap ?? 32 - 9 * sit)) / 128;
      const X = x + (woman ? offset : -offset),
        scale = stature((pair || defaults)[i], woman, sit, action),
        height = s * scale;
      const orient = motion?.direction[i] ?? (walking ? dir : woman ? -1 : 1);
      const facing = orient < 0 ? -1 : 1;
      const turn = 1 - Math.abs(orient);
      const stride = motion ? Math.round(motion.stride * (1 - turn) * 12) / 12 : +walking;
      const stepping = walking || stride > 0;
      const angle = phase + i * 0.36;
      const depth = (i ? 1.8 : -1.8) * stride;
      const Y = y + (s * depth) / 128;
      if (!options.noBench) {
        // A soft scene-coloured cast shadow plus short moving contact shadows.
        c = dst;
        dst.save();
        dst.translate(X, Y);
        dst.scale((facing * height) / 128, height / 128);
        const shade = lighting(scene, options.light)[1];
        if (!sit && scene <= 3) {
          const dx = (scene === 0 ? -14 : scene === 3 ? 16 : -7) * facing;
          dst.save();
          dst.transform(1, 0, dx / 8, 1, 0, 0);
          dot(0.5, 4, 19, shade + "22", 4.9);
          dot(0, 8, 15, shade + "14", 3.3);
          dst.restore();
        }
        dot(0, 0, 29, shade + "38", 3.9);
        dot(-5, -1, 22, shade + "34", 3.5);
        for (const far of [false, true]) {
          const { x: dx, lift } = gait(angle, far, woman, stepping, sit, action, scale, stride);
          dst.globalAlpha = Math.max(0.08, 0.62 - lift * 0.055);
          dot(dx + 2, 0.2, 11, "#311830", 1.7);
        }
        dst.restore();
      }
      draw(dst, X, Y, height, woman, facing, pair, angle, stepping, t, true, {
        stride,
        turn,
        scene,
        light: options.light,
        seasonal: options.seasonal,
        away: options.away,
        gaze: options.gaze,
        pose,
        depth,
        sitProgress: sit,
        action,
      });
    }
    if (showBench && options.away) bench(dst, x, y, s, true);
    if (action && !action.canopy) playProps(dst, x, y, s, action, pair || defaults, t);
  }
  return { initial, valid, upgrade, fields, outfits, apply, selected, together, bench, draw };
})();
