"use strict";
const asset = (name) => window.bundle?.[name] || "assets/" + name;
const pic = (name) => {
  const im = new Image();
  im.src = asset(name);
  return im;
};
const sprites = pic("items.png");
const scenes = [];
// WebKit can expose a natural width while drawImage still paints nothing.
// Gate the world and its hit targets on a decoded background.
const decodedScenes = new WeakSet();
const failedScenes = new WeakSet();
function prepareScene(image) {
  failedScenes.delete(image);
  image.decode().then(
    () => decodedScenes.add(image),
    () => failedScenes.add(image),
  );
  return image;
}
for (const [i, n] of ["0", "1", "2", "3", "garden", "home", "mobile-home"].entries()) {
  let image;
  Object.defineProperty(scenes, i, { get: () => (image ??= prepareScene(pic(n + ".webp"))) });
}
const seasons = ["Весна", "Лето", "Осень", "Зима"],
  places = ["Цветущий сад", "У маяка", "Старый город", "Зимняя долина"];
const finds = ["цветок", "письмо", "ракушку", "кораблик", "листок", "чемодан", "фонарь", "ключ"];
const prizes = ["Яблоня", "Скамейка", "Пруд", "Качели", "Цветы", "Почтовый ящик", "Фонарь", "Дом"];
const item = (i) =>
  i === 11
    ? Garden.token()
    : '<span aria-hidden="true" class="item" style="--at:' +
      ((i % 4) * 100) / 3 +
      "% " +
      (Math.floor(i / 4) * 100) / 3 +
      '%"></span>';
const escapeText = (v) =>
  String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
$$("[data-i]").forEach((i) => (i.outerHTML = icon(i.dataset.i)));
const portrait = matchMedia("(max-aspect-ratio:9/10)");
function titleArt() {
  const glyph = {
    Н: "660 660 660 660 660 7e0 7e0 660 660 660 660 660",
    а: "3c0 7e0 060 3e0 660 660 660 7e0 3e0",
    ш: "cc0 cc0 cc0 cc0 cc0 cc0 cc0 fc0 7c0",
    м: "c30 e70 ff0 db0 db0 c30 c30 c30 c30",
    л: "1f0 3f0 330 330 330 330 330 f30 e30",
    е: "3c0 7e0 660 7e0 7e0 600 600 7e0 3e0",
    н: "660 660 660 7e0 7e0 660 660 660 660",
    ь: "600 600 600 7c0 7e0 660 660 7e0 7c0",
    к: "630 660 6c0 780 780 6c0 660 630 630",
    и: "630 670 670 6f0 7b0 7b0 730 730 630",
    р: "7c0 7e0 660 660 660 660 660 7e0 7c0 600 600 600",
  };
  glyph["ш"] = "db0 db0 db0 db0 db0 db0 db0 ff0 7e0";
  glyph["й"] = "240 180 000 " + glyph["и"];
  // Lettering is drawn on an integer grid to retain the stepped outlines on all displays.
  const cn = $("title"),
    c = cn.getContext("2d"),
    lines = portrait.matches ? ["Наш", "маленький мир"] : ["Наш маленький мир"];
  const runs = lines.map((s, l) => {
    let x = 0,
      points = [];
    for (const a of s) {
      if (a === " ") {
        x += 4;
        continue;
      }
      const rows = glyph[a].split(" ").map((h) => parseInt(h, 16).toString(2).padStart(12, "0").slice(0, 8));
      let start = Math.min(...rows.filter((r) => r.includes(1)).map((r) => r.indexOf(1)));
      let w = Math.max(...rows.map((r) => r.lastIndexOf(1))) - start + 1;
      rows.forEach((r, j) =>
        r.split("").forEach((bit, i) => {
          if (bit === "1") points.push([x + i - start, j + (["Н", "й"].includes(a) ? 0 : 3)]);
        }),
      );
      x += w + 2;
    }
    return { points, w: x - 2 };
  });
  const W = Math.max(...runs.map((r) => r.w));
  cn.width = (W + 6) * 4;
  cn.height = (20 + (runs.length - 1) * 21) * 4;
  for (const [i, { points, w }] of runs.entries()) {
    const s = i === 0 && runs.length === 2 ? 5 : 4,
      x = Math.round((cn.width - w * s) / 2),
      y = 6 + i * 83;
    for (const [col, extra, dy] of [
      ["#48243a", 4, 7],
      ["#48243a", 4, 0],
      ["#bd534e", 0, 6],
      ["#ffb16e", 0, 3],
      ["#fff6d8", 0, 0],
    ]) {
      c.fillStyle = col;
      for (const [a, b] of points)
        c.fillRect(x + a * s - extra, y + b * s + dy - extra, s + extra * 2, s + extra * 2);
    }
  }
}
titleArt();
portrait.onchange = titleArt;
const cover = $("sunset"),
  sky = cover.getContext("2d"),
  rnd = randomSeed(592);
const dots = Array.from({ length: 190 }, () => [rnd(), rnd(), rnd(), rnd()]);
function sunset(t) {
  const w = cover.width,
    h = cover.height;
  sky.clearRect(0, 0, w, h);
  dots.slice(0, 70).forEach(([a, b, d, f], i) => {
    let x = a * w + Math.sin(t * d + f * 10) * 6,
      y = (0.68 + ((b + 1 - ((t * 0.015 * (d + 0.1)) % 1)) % 1) * 0.34) * h;
    if (Math.abs(x - w * 0.5) < w * 0.095) return;
    sky.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + f * 36);
    glow(sky, x, y, 2 + d * 3, "#ffdc5980");
    rect(sky, x, y, 1 + d, 1 + d, "#fffac1");
    if (i < 21 && !portrait.matches) {
      rect(sky, w * (0.27 + (a - 0.5) * 0.24), h * (0.71 + d * 0.09), 1 + b * 4, 1, "#fffddb");
    }
  });
  // Pink petals drift around the edges of the title, leaving the lettering clear.
  for (let i = 0; i < 15; i++) {
    const [a, b, d, f] = dots[i];
    const y = ((b + t * (0.034 + 0.032 * d)) % 1) * h;
    const x = (i % 2 ? 0.91 : 0.09) * w + (a - 0.5) * w * 0.15 + Math.sin(1.7 * t + f * 12) * w * 0.034;
    sky.globalAlpha = 0.54 + 0.25 * Math.sin(t + f);
    const k = 1 + Math.abs(Math.cos(t * 2 + f * 10)) * 2;
    rect(sky, x, y, k, 1, "#ff9b9e");
    rect(sky, x + 1, y - 1, k * 0.6, 1, "#fff4cd");
  }
  sky.globalAlpha = 1;
}
function person(c, x, y, kind = 0, step = 0, scale = 1) {
  Couple.draw(c, x, y, 40 * scale, !!kind, kind ? -1 : 1, data.look, step, false, 0, false);
}
const world = $("world"),
  ctx = world.getContext("2d", { alpha: false }),
  game = $("game"),
  panel = $("panel");
let data = window.story,
  testing = false;
const state = {
  active: false,
  garden: false,
  room: false,
  chapter: 0,
  opened: new Set(),
  pos: 0,
  camera: 0,
  manual: 0,
  target: null,
  destination: null,
  facing: 1,
  walkPhase: 0,
  walking: false,
  busy: false,
};
ambience();
function fitWorld() {
  cover.width = Math.ceil(cover.clientWidth / 3);
  cover.height = Math.ceil(cover.clientHeight / 3);
  if (!state.active) return;
  const scale = Math.min(1.5, 1600 / innerWidth, 1200 / innerHeight);
  world.width = Math.round(world.clientWidth * scale);
  world.height = Math.round(world.clientHeight * scale);
  if (panel.open) drawWorld(reduceMotion ? 1 : performance.now() * 0.001);
}
window.addEventListener("resize", fitWorld);
fitWorld();
let previous = 0,
  lastBackdrop = 0;
function frame(now) {
  const dt = clamp((now - previous) / 1000, 0, 0.05);
  if (state.active) {
    updateMovement(dt, now);
    const idle = !state.walking && !state.busy && !state.target;
    // Retain full refresh while walking, and avoid redrawing a still scene
    // at 90–120 Hz when only the fire, snow or idle poses are changing.
    const frameMs = panel.open ? 260 : reduceMotion && idle ? 160 : Activities.active ? 65 : idle ? 31 : 0;
    if (!previous || now - lastBackdrop >= frameMs) {
      drawWorld(reduceMotion ? 1 : now * 0.001);
      lastBackdrop = now;
    }
  } else if (
    !reduceMotion &&
    !document.querySelector("dialog[open]") &&
    $("arrival").hidden &&
    cover.getBoundingClientRect().bottom >= 0 &&
    now - previous >= 32
  )
    sunset(now * 0.001);
  else if (now - previous < 32) {
    requestAnimationFrame(frame);
    return;
  }
  previous = now;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
const anchors = [0.235, 0.765, 0.79, 0.22, 0.21, 0.76, 0.79, 0.23];
const gardenObjects = [
  [0.148, 0.72, 0.408],
  [0.246, 0.76, 0.16],
  [0.197, 0.965, 0.245],
  [0.403, 0.735, 0.202],
  [0.89, 0.816, 0.139],
  [0.64, 0.745, 0.172],
  [0.56, 0.765, 0.268],
  [0.804, 0.71, 0.535],
];
let camera = 0.5,
  foot = 0,
  growAt = 0,
  sceneAt = 0;
function view() {
  const w = world.width,
    h = world.height;
  if (Quiet.deck) return Quiet.viewOf(w, h);
  const vertical = state.garden && state.opened.size === 8 && w / h < 0.88;
  const W = vertical ? w * 1.035 : Math.max(w * 1.11, Math.min(h * 1.73, w * 3.1)),
    H = h;
  const path = vertical ? 0.743 : state.garden ? 0.776 : [0.842, 0.84, 0.794, 0.793][state.chapter];
  const y = h * (w < h ? 0.731 : h / w < 0.56 ? 0.71 : 0.747);
  const height = Math.max(H, y / path);
  return {
    vertical,
    w,
    h,
    W,
    H: height,
    top: y - height * path,
    y,
    offset: clamp(camera * W - w / 2, 0, W - w),
    size: Math.min(h * 0.249, w * 0.37),
  };
}
const worldLoad = $("worldLoad");
let pendingBackdrop = null;
$("retryWorld").onclick = () => {
  if (pendingBackdrop) {
    pendingBackdrop.src = pendingBackdrop.src;
    prepareScene(pendingBackdrop);
    $("retryWorld").hidden = true;
    worldLoad.querySelector("span").textContent = "Открываем ваш мир…";
  }
  lastBackdrop = 0;
};
function waitForBackdrop(image) {
  const failed = failedScenes.has(image);
  if (pendingBackdrop === image && failed === !$("retryWorld").hidden) return;
  pendingBackdrop = image;
  worldLoad.hidden = false;
  worldLoad.querySelector("span").textContent = failed
    ? "Пейзаж не загрузился. Проверьте соединение."
    : "Открываем ваш мир…";
  $("retryWorld").hidden = !failed;
}
function drawWorld(t) {
  if (Stars.active) return;
  if (Yard.active) return Yard.frame(ctx, t);
  if (Quiet.active && Quiet.frame(ctx, t, performance.now())) return;
  if (Director.active) return Director.draw(ctx, world.width, world.height, t, performance.now());
  if (state.room) return Hearth.draw(ctx, world.width, world.height, t, performance.now());
  const { vertical, w, h, W, H, top, y, offset, size } = view(),
    c = ctx,
    sc = state.garden ? (state.opened.size === 8 ? 5 : 4) : state.chapter,
    im = vertical ? scenes[6] : scenes[sc];
  const now = performance.now(),
    finish = sc === 5;
  if (!decodedScenes.has(im)) return waitForBackdrop(im);
  if (pendingBackdrop) {
    pendingBackdrop = null;
    worldLoad.hidden = true;
    sceneAt = growAt = now;
  }
  c.fillStyle = ["#a4cedc", "#378ad7", "#5c3a52", "#222565", "#161442", "#161442"][sc];
  c.fillRect(0, 0, w, h);
  Moments.clear();
  c.imageSmoothingEnabled = true;
  // Far hills, walking path and near foliage scroll at different speeds.

  const span = (start, end, depth) => {
    const a = sc === 1 && start === 0 && depth < 1 ? 0 : Math.round(top + start * H),
      b = end === 1 && depth > 1 ? h : Math.round(top + end * H),
      x = -offset * depth;
    c.drawImage(im, 0, start * im.height, im.width, (end - start) * im.height, x, a, w + (W - w) * depth, b - a);
  };
  span(0, 1, 1);
  if (sc < 4) {
    const cut = [0.8, 0.8, 0.757, 0.76][sc];
    if (sc === 1) {
      // Preserve the lighthouse at the top without shifting the water line.
      span(0, 0.51, 0.94);
      span(0.51, cut, 0.94);
    } else span(0, cut, 0.94);
    span([0.895, 0.91, 0.895, 0.894][sc], 1, 1.14);
  }
  if (sc >= 4) span(0.87, 1, 1.03);
  // Wind moves the nearest flowers independently of the background.
  if (sc === 0 || sc === 1) {
    const a = [0.895, 0.91][sc],
      base = Math.round(top + a * H);
    for (let n = 0; n < 6; n++) {
      const sy = a + ((1 - a) * n) / 6,
        dx = Math.sin(t * 1.25) * 3 * (1 - n / 6);
      c.drawImage(
        im,
        0,
        im.height * sy,
        im.width,
        (im.height * (1 - a)) / 6,
        -offset * 1.14 + dx - 4,
        base + Math.floor((n * (h - base)) / 6),
        w + (W - w) * 1.14 + 8,
        Math.ceil((h - base) / 6) + 1,
      );
    }
  }
  if (sc === 1) {
    c.save();
    c.globalAlpha = 0.35;
    for (let j = 0; j < 3; j++) {
      let x = ((t * 5 + W * (0.18 + j * 0.42)) % (W + 200)) - offset - 125,
        Y = h * (0.12 + j * 0.077);
      for (const [dx, dy, rx, ry] of [
        [4, 3, 44, 2],
        [31, 0, 19, 3],
        [53, 3, 34, 2],
        [-39, 8, 15, 1],
      ]) {
        pixelOval(c, x + dx, Y + dy, rx, ry, "#fffefa");
      }
    }
    c.restore();
  }
  // Horizontal wavelets shift the reflection a few pixels.
  if (sc === 1 || sc === 3 || sc === 5 || sc === 4) {
    const [u, v, a, b] = vertical
      ? [0.3, 0.57, 0.566, 0.593]
      : {
          1: [0.01, 0.35, 0.625, 0.69],
          3: [0.39, 0.7, 0.664, 0.711],
          4: [0.12, 0.93, 0.512, 0.565],
          5: [0.262, 0.581, 0.518, 0.55],
        }[sc];
    const depth = sc < 4 ? 0.94 : 1,
      band = w + (W - w) * depth;
    for (let n = 0; n < 9; n++) {
      const yy = lerp(a, b, n / 9),
        dy = (b - a) / 9;
      c.drawImage(
        im,
        im.width * u,
        im.height * yy,
        im.width * (v - u),
        im.height * dy,
        band * u - offset * depth + Math.sin(t * 1.8 + n) * 2,
        top + H * yy,
        band * (v - u),
        H * dy + 0.5,
      );
    }
  }
  if (sc === 4) {
    const latest = [...state.opened].at(-1);
    for (const id of state.opened) {
      const k = reduceMotion || id !== latest ? 1 : clamp((now - growAt - 160) / 840, 0, 1);
      const p = 1 - Math.pow(1 - k, 3);
      if (id === 3) {
        const q = Garden.swing(c, { W, H, w, h, top, offset }, t, p, null, data.garden);
        Moments.bind(id, q.x, q.y, Math.max(34, q.r));
        Yard.mark(q.x, q.ground - q.size * 1.41, w, h);
        continue;
      }
      const [u, v, f] = gardenObjects[id],
        s = Math.min(f * H, W * f * 0.68),
        x = u * W - offset,
        Y = v * H + top;
      Moments.bind(id, x, Y - s * 0.45, Math.max(34, s * 0.4));
      ellipse(c, x, Y - s * 0.085, s * 0.4 * p, s * 0.065 * p, "#170f323f");
      if (id === 6 && p) glow(c, x, Y - s * 0.73, s * 0.58 * p, "#ffbd5177");
      if (p) drawItem(c, id + 8, x, Y - s * p * 0.43, s * p);
    }
  } else if (finish && !vertical) {
    drawItem(c, 13, W * 0.673 - offset, top + H * 0.674, H * 0.173);
    drawItem(c, 12, W * 0.89 - offset, top + H * 0.66, H * 0.133);
    for (const [a, b] of [
      [0.105, 0.42],
      [0.87, 0.28],
      [0.82, 0.48],
      [0.94, 0.5],
      [0.255, 0.24],
    ])
      glow(c, W * a - offset, top + H * b, H * (0.085 + 0.009 * Math.sin(3 * t + a * 7)), "#ffb34668");
  }
  // Sparkling reflections, ripples, wind, falling petals, snowfall.
  const N = Math.min(190, Math.ceil((w * h) / 5300) + 46);
  const range = vertical
    ? [0.29, 0.58, 0.57, 0.6]
    : [
        [0.63, 0.93, 0.694, 0.777],
        [0, 0.69, 0.602, 0.705],
        [0, 1, 0.76, 0.884],
        [0.32, 0.81, 0.62, 0.714],
        [0.01, 0.99, 0.51, 0.58],
        [0.25, 0.65, 0.51, 0.559],
      ][sc];
  for (let i = 0; i < N; i++) {
    const [a, b, d, f] = dots[i],
      v = Math.sin(t * 2.7 + f * 304);
    let x = (((a * w * 2 - offset * (0.7 + d * 0.68) + t * (sc === 2 ? -24 : 10) * d) % w) + w) % w,
      z = (b * h + t * (sc === 2 ? 620 : 28) * (0.45 + d)) % h;
    const r = (0.8 + d * 1.6) * Math.max(1, h / 580);
    if (i < 65 && v > 0.25) {
      let X = lerp(range[0], range[1], a) * W - offset,
        Y = lerp(range[2], range[3], b) * H + top;
      rect(c, X, Y, (1 + v) * r * 3, 1, sc === 2 ? "#ffbe7b9c" : "#fffbe6b0");
      if (i % 6 === 0 && v > 0.92) star(c, X, Y, 3, "#fffbea");
    }
    if (sc === 0 || (sc === 2 && i % 13 === 0)) {
      c.save();
      c.translate(x + Math.sin(d * 48 + t * 2) * 16, z);
      c.rotate(t * 2 + d * 30);
      ellipse(c, 0, 0, r * 1.55, r * (0.5 + 0.32 * v), sc ? "#ef743ffd" : i % 2 ? "#fff5fbeb" : "#ffb2d8e6");
      c.restore();
    } else if (sc === 2) {
      c.fillStyle = "#efeaff60";
      c.fillRect(x, z, 0.9, r * 7);
      if (i % 3 === 0) ellipse(c, x, y + h * 0.09 * b, 4 + v * 3, 1, "#ffdeb989");
    } else if (sc === 3) {
      ellipse(c, x + Math.sin(t + d * 90) * 14, z, r * 0.78, r * 0.78, "#fffefaeb");
    } else if (sc >= 4 && v > 0) {
      if (b < 0.41) star(c, x, b * h, (h / 490) * v, "#fffdebdd");
      else {
        glow(c, x, b * h + v * 12, r * 4, "#ffaf396b");
        rect(c, x, b * h + v * 12, r, r, "#fff89a");
      }
    }
  }
  if (finish && vertical)
    for (const [a, b] of [
      [0.11, 0.54],
      [0.73, 0.54],
      [0.88, 0.45],
      [0.25, 0.42],
    ])
      glow(c, W * a - offset, top + H * b, H * (0.048 + 0.004 * Math.sin(3 * t + a * 7)), "#ffb34669");
  if (sc === 2) glow(c, W * 0.77 - offset, top + H * 0.25, H * 0.15, "#ffad4277");
  if (sc === 3 || sc === 5) {
    const k = t % 8;
    if (k < 1.6) {
      const X = w * (0.73 - k * 0.28),
        Y = h * (0.05 + k * 0.126);
      c.globalAlpha = Math.sin((Math.PI * k) / 1.6);
      line(c, X, Y, X + w * 0.085, Y - h * 0.038, "#fff3da94", 2);
      star(c, X, Y, 4, "#fff");
      c.globalAlpha = 1;
    }
  }
  if (finish && !reduceMotion) {
    const u = Math.min(1, (now - growAt) / 2700);
    if (u < 1)
      for (let j = 0; j < 68; j++) {
        const [a, b, d, f] = dots[j],
          k = clamp((u - b * 0.4) * 1.7, 0, 1);
        c.globalAlpha = Math.sin(k * Math.PI);
        const x = w * 0.5 + (a - 0.5) * k * w * 1.4,
          Y = h * (0.66 - d * k * 0.79 + k * k * 0.113);
        star(c, x, Y, 1 + f * 3, "#fff2a1");
      }
    c.globalAlpha = 1;
  }
  const x = clamp(state.pos * W - offset, size * 0.555, w - size * 0.555);
  const walk = state.walking;
  Moments.environment(c, sc, { w, h, W, H, top, offset, vertical }, t, now);
  const layout = { y, w, h, W, H, top, offset, size, vertical };
  if (sc < 4) Nature.draw(c, layout, t, sc, Quiet.active);
  PathEffects.draw(c, t, sc, x, layout);
  const garland = Activities.garland;
  if (
    Activities.active &&
    !garland &&
    (w / h > 0.7 ||
      game.querySelector(".task4") ||
      ((w / h > 0.54 || world.clientHeight < 700) && game.querySelector(".teaTime")))
  )
    return;
  Companion.follow(c, t, sc, { W, w, offset, x, y, size });
  const spark = garland?.answerAt && !reduceMotion ? clamp((now - garland.answerAt) / 1480, 0, 1) : 0;
  const giver = data.to === "wife" ? 0 : 1;
  const actionPose = garland
    ? { gesture: "kindle", progress: spark, giver }
    : Director.ambient(sc, walk, x, y, size, now);
  const seated = Quiet.active ? Quiet.posture(c, layout, now) : null;
  Couple.together(c, x, y, size, data.look, state.walkPhase, walk, state.facing, t, {
    scene: sc,
    ...actionPose,
    pose: walk
      ? "walk"
      : Moments.reacting()
        ? "joy"
        : !Quiet.active && finish && Math.abs(state.pos - 0.5) < 0.055
          ? "sit"
          : "idle",
    gaze: state.garden && !walk ? Yard.gaze(now) : 0,
    sitProgress: reduceMotion ? 1 : clamp((now - sceneAt) / 650, 0, 1),
    seasonal: data.seasonal !== false,
    motion: !reduceMotion,
    ...seated,
  });
  if (garland) {
    if (spark > 0 && spark < 1) {
      c.save();
      const f = clamp((spark - 0.18) / 0.5, 0, 1);
      const hand = x + (giver ? 1 : -1) * size * 0.047;
      const Y = y - size * (0.74 + 0.34 * f);
      c.globalAlpha = Math.sin(spark * Math.PI);
      glow(c, hand, Y, size * 0.31, "#ffc45fd1");
      star(c, hand, Y, Math.max(1, size * 0.033), "#fff5b4");
      c.restore();
    }
    return;
  }
  if (Quiet.active) return;
  if (
    !walk &&
    sc !== 2 &&
    !actionPose.gesture &&
    !state.garden &&
    !reduceMotion &&
    now - sceneAt > 5100 &&
    t % 7 < 1.6
  ) {
    c.save();
    c.globalAlpha = Math.sin(((t % 7) * Math.PI) / 1.6);
    pixelHeart(c, x, y - size * (1.09 + 0.11 * (t % 7)), Math.max(1, Math.round(size / 55)));
    c.restore();
  }
  if (!walk && sc !== 2 && !Activities.active && !state.garden && h > 390 && now - sceneAt < 4900) {
    c.save();
    c.globalAlpha = clamp((4900 - now + sceneAt) / 600, 0, 1);
    const px = clamp(h * 0.023, 13, 22);
    c.font = "800 " + px + "px Nunito, sans-serif";
    c.textAlign = "center";
    let names = data.husband + " и " + data.wife,
      tw = Math.min(w * 0.71, c.measureText(names).width + px * 2);
    const tx = clamp(x, tw / 2 + 6, w - tw / 2 - 6),
      ty = y - size - px * 2.35;
    c.fillStyle = "#271930bb";
    c.beginPath();
    c.roundRect(tx - tw / 2, ty, tw, px * 1.95, px);
    c.fill();
    c.fillStyle = "#fff7e2";
    c.fillText(names, tx, ty + px * 1.3, tw - px);
    c.restore();
  }
  if (!walk && state.garden)
    pixelHeart(c, x, y - size * (1.095 + 0.025 * Math.sin(t * 2)), Math.max(2, Math.round(size / 47)));
  if (finish) {
    Yard.mark(
      W * (vertical ? 0.23 : 0.195) - offset,
      top + H * (vertical ? 0.503 : world.clientHeight < 520 ? 0.527 : 0.455),
      w,
      h,
    );
    const btn = $("openHome");
    const dx = (W * (vertical ? 0.832 : 0.867) - offset) / w;
    btn.style.left = clamp(dx, 0.13, 0.866) * 100 + "%";
    btn.style.top = ((top + H * (vertical ? 0.454 : 0.356)) / h) * 100 + "%";
  }
  if (!state.garden)
    for (const btn of $("targets").children) {
      const id = +btn.dataset.id,
        xx = anchors[id] * W - offset,
        dist = world.clientWidth / w,
        margin = 44 / dist;
      btn.style.left = clamp(xx, margin, w - margin) * dist + "px";
      btn.style.top = (y - size * 0.31) * dist + "px";
      btn.dataset.arrow = xx < 0 ? "←" : xx > w ? "→" : "";
    }
}
function drawItem(c, i, x, y, s) {
  if (sprites.naturalWidth)
    c.drawImage(sprites, (i % 4) * 160, Math.floor(i / 4) * 160, 160, 160, x - s / 2, y - s / 2, s, s);
}
const progressKey = () =>
  "semya.mir." + (window.giftId || (window.story.to === "husband" ? "demo-husband" : "demo"));
function resume() {
  try {
    return JSON.parse(localStorage.getItem(progressKey()) || "[]").filter(
      (i) => Number.isInteger(i) && i >= 0 && i < 8,
    );
  } catch {
    return [];
  }
}
function remember() {
  if (!testing)
    try {
      localStorage.setItem(progressKey(), JSON.stringify([...state.opened]));
    } catch {}
}
function nextChapter() {
  return [0, 1, 2, 3].find((i) => ![i * 2, i * 2 + 1].every((id) => state.opened.has(id))) ?? 4;
}
function isTrial() {
  return testing === "trial";
}
function remaining() {
  if (isTrial()) return state.opened.has(0) ? [] : [0];
  return [2 * state.chapter, 2 * state.chapter + 1].filter((i) => !state.opened.has(i));
}
function stop() {
  state.velocity = 0;
  state.manual = 0;
  state.target = state.destination = null;
  state.walking = false;
}
function gameBlocked() {
  return (
    Stars.active ||
    Yard.active ||
    Quiet.room ||
    state.room ||
    Director.active ||
    Activities.active ||
    !state.active ||
    panel.open ||
    state.busy ||
    !worldLoad.hidden
  );
}
function startGame(custom = null, reset = false) {
  testing = custom?.trial ? "trial" : !!custom;
  game.classList.toggle("trial", isTrial());
  data = custom || window.story;
  state.opened = new Set(testing || reset ? [] : resume());
  if (state.room) Hearth.leave(false);
  Director.reset();
  remember();
  game.hidden = false;
  state.active = true;
  for (const el of $$("body > header,body > main")) el.inert = true;
  fitWorld();
  stop();
  const ch = nextChapter();
  enter(Math.min(3, ch), ch === 4, false);
}
let transition = 0;
function enter(ch, garden = false, fade = true) {
  stop();
  state.busy = true;
  const id = ++transition;
  const scene = garden ? (state.opened.size === 8 ? (world.width / world.height < 0.88 ? 6 : 5) : 4) : ch;
  scenes[scene].decode().catch(() => {});
  Moments.begin();
  game.classList.toggle("changing", fade);
  const reveal = () => {
    if (transition !== id) return;
    PathEffects.clear();
    Nature.reset();
    Companion.reset();
    if (ch === 1 && !garden) Director.warmPier();
    if (garden && state.opened.size === 8) Hearth.prepare();
    state.walkPhase = Math.PI / 2;
    state.garden = garden;
    state.chapter = ch;
    state.facing = ch % 2 ? 1 : -1;
    const latest = [...state.opened].at(-1);
    const focus = [0.274, 0.35, 0.31, 0.269, 0.78, 0.524, 0.445, 0.5];
    state.pos = garden && state.opened.size < 8 ? (focus[latest] ?? 0.5) : 0.5;
    camera = Yard.enter(garden, latest);
    sceneAt = growAt = performance.now();
    ambience();
    if (garden && nextChapter() < 4) scenes[nextChapter()].decode().catch(() => {});
    hud();
    drawWorld(reduceMotion ? 1 : performance.now() * 0.001);
    game.classList.remove("changing");
    state.busy = false;
    lastBackdrop = 0;
  };
  if (fade && !reduceMotion) setTimeout(reveal, 390);
  else reveal();
}
function exitGame() {
  Yard.close();
  Stars.close();
  Quiet.close(false);
  Director.cancel();
  if (state.room) Hearth.leave(false);
  Activities.close();
  ++transition;
  game.hidden = true;
  pendingBackdrop = null;
  worldLoad.hidden = true;
  state.active = false;
  for (const el of $$("body > header,body > main")) el.inert = false;
  state.busy = false;
  game.classList.remove("changing");
  stop();
  ambience();
  closePanel();
  if (testing === true) $("editor").showModal();
  testing = false;
  game.classList.remove("trial");
  data = window.story;
  updateStart();
}
function updateStart() {
  const n = window.Shop?.locked ? 0 : resume().length;
  $("startLabel").textContent = n
    ? n === 8
      ? "Наш мир"
      : "Продолжить"
    : window.giftId
      ? "Открыть подарок"
      : "Играть в демо";
  if (window.giftId) {
    $("lead").textContent = window.story.husband + " и " + window.story.wife + " · Для тебя, с любовью";
    document.body.classList.add("present");
  }
}
function hud() {
  const ch = state.chapter,
    g = state.garden,
    n = state.opened.size,
    done = n === 8,
    ids = remaining();
  $("objective").classList.toggle("longNames", g && data.husband.length + data.wife.length > 19);
  $("hiddenStar").hidden = g || isTrial();
  $("chapter").disabled = isTrial();
  $("openHome").hidden = $("openStars").hidden = !(g && done);
  $("chapter").textContent = g
    ? data.homeName || (done ? "Мы дома" : "Наш сад")
    : isTrial()
      ? "Весна · Демо"
      : seasons[ch] + " · " + (ch + 1) + "/4";
  $("chapter").setAttribute("aria-label", isTrial() ? "Весна · Демо" : "О путешествии и управлении");
  $("score").textContent = n + "/8";
  $("house").innerHTML = icon(g && !done ? "back" : "home");
  $("house").setAttribute("aria-label", g ? (done ? "Войти в дом" : "К прогулке") : "Семейный мир");
  $("targets").innerHTML = g
    ? ""
    : ids
        .map(
          (i) =>
            '<button class="hot" aria-label="Найти ' +
            Tea.label(i) +
            '" data-id="' +
            i +
            '">' +
            Tea.token(i) +
            "</button>",
        )
        .join("");
  $$(".hot").forEach((b) => (b.onclick = () => goTo(+b.dataset.id)));
  $("objective").innerHTML = g
    ? "<strong>" +
      escapeText(data.husband) +
      " и " +
      escapeText(data.wife) +
      '</strong><div id="gifts">' +
      prizes
        .map(
          (s, i) =>
            '<button aria-label="' +
            s +
            '" ' +
            (state.opened.has(i) ? "" : "disabled") +
            ">" +
            item(i + 8) +
            "</button>",
        )
        .join("") +
      "</div>"
    : "<strong>" +
      escapeText(Moments.mood(data, ch)) +
      "</strong><span>" +
      (isTrial() || ids.length === 2
        ? "Коснитесь находки или идите к ней"
        : ids.length
          ? "Осталось найти " + Tea.label(ids[0])
          : "Оба воспоминания найдены") +
      "</span>";
  $$("#gifts button").forEach((b, i) => (b.onclick = () => memory(i, true)));
  $("go").innerHTML = g
    ? done
      ? icon("heart") + " Прочитать письмо"
      : nextChapter() === ch
        ? "К прогулке"
        : "Дальше · " + seasons[nextChapter()]
    : ids.length
      ? Tea.token(ids[0]) + "Найти " + Tea.label(ids[0])
      : icon("home") + " В наш сад";
}
function goTo(i) {
  if (gameBlocked() || state.destination === i) return;
  stop();
  state.destination = i;
  state.target = anchors[i];
}
function arrive() {
  const id = state.destination;
  stop();
  if (id != null) {
    rustle(2100, 0.32, 0.16);
    const found = document.querySelector('.hot[data-id="' + id + '"]');
    if (!found || reduceMotion) return challenge(id);
    const version = transition;
    state.busy = true;
    const animation = found.animate(
      [
        { transform: "translateY(0) scale(1)" },
        { transform: "translateY(-32px) scale(1.26)", offset: 0.54 },
        { transform: "translateY(-62px) scale(.5)", opacity: 0 },
      ],
      { duration: 390, easing: "ease-out" },
    );
    animation.finished
      .catch(() => {})
      .then(() => {
        if (version !== transition) return;
        state.busy = false;
        if (!panel.open) challenge(id);
      });
  }
}
function updateMovement(dt, now) {
  if (gameBlocked()) return;
  const { W, size } = view();
  let direction = state.manual,
    speed = Math.min(0.248, (1.58 * size) / W);
  if (state.target !== null) {
    const distance = state.target - state.pos;
    direction = Math.sign(distance);
    speed = reduceMotion ? 1.5 : Math.min(speed * 1.3, Math.sqrt(4 * speed * Math.abs(distance) * 5));
    if (Math.abs(distance) <= Math.max(speed, Math.abs(state.velocity)) * dt + 0.0005) {
      state.pos = state.target;
      arrive();
      return;
    }
  }
  const before = state.pos;
  const goal = direction * speed;
  state.velocity = reduceMotion ? goal : lerp(state.velocity, goal, 1 - Math.exp(-dt * (direction ? 12 : 18)));
  if (!direction && Math.abs(state.velocity) < 0.004) state.velocity = 0;
  state.pos = clamp(state.pos + state.velocity * dt, 0.09, 0.91);
  state.walking = before !== state.pos;
  if (state.walking) {
    const previous = state.walkPhase;
    // A half cycle moves one stride in world space, independently of camera zoom.
    state.walkPhase += (Math.abs(state.pos - before) * W * Math.PI) / (size * 0.37);
    state.facing = Math.sign(state.velocity);
    if (Math.floor(previous / Math.PI) !== Math.floor(state.walkPhase / Math.PI) && now - foot > 160) {
      stepSound(state.garden ? 4 : state.chapter);
      PathEffects.footstep();
      foot = now;
    }
    if (state.manual && !state.garden && !Quiet.active)
      for (const i of remaining())
        if (Math.abs(state.pos - anchors[i]) < 0.009 || (before - anchors[i]) * (state.pos - anchors[i]) <= 0) {
          state.destination = i;
          arrive();
          return;
        }
  }
  const dest = Yard.follow(state.pos + direction * 0.026, direction);
  camera = lerp(camera, dest, 1 - Math.exp(-dt * 5.5));
}
function manual(dir) {
  if (gameBlocked()) return;
  if (state.manual === dir) return;
  state.target = state.destination = null;
  state.manual = dir;
}
for (const [id, d] of [
  ["left", -1],
  ["right", 1],
]) {
  const b = $(id);
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    manual(d);
  };
  b.onlostpointercapture = () => (state.manual = 0);
  b.oncontextmenu = (e) => e.preventDefault();
  b.onclick = (e) => {
    if (!e.detail && !gameBlocked()) {
      manual(d);
      setTimeout(() => (state.manual = 0), 220);
    }
  };
}
world.onpointerdown = (e) => {
  if (gameBlocked() && !Quiet.active) return;
  const px = (e.clientX * world.width) / world.clientWidth,
    py = (e.clientY * world.height) / world.clientHeight;
  if (Quiet.active && Quiet.tap(px, py)) return;
  if (Companion.pet(px, py) || (!isTrial() && Director.tap(px, py))) return;
  if (!state.garden && Nature.tap(px, py, view(), state.chapter)) return;
  const { W, offset, w } = view(),
    x = (offset + (e.clientX * w) / world.clientWidth) / W;
  if (
    state.garden &&
    Moments.hit((e.clientX * w) / world.clientWidth, (e.clientY * world.height) / world.clientHeight)
  )
    return;
  if (!state.garden) for (const i of remaining()) if (Math.abs(x - anchors[i]) < 0.055) return goTo(i);
  stop();
  state.target = clamp(x, 0.09, 0.91);
};
$("go").onclick = () => {
  if (gameBlocked()) return;
  if (state.garden) {
    if (state.opened.size === 8) finalLetter();
    else enter(nextChapter());
  } else if (remaining().length) goTo(remaining()[0]);
  else enter(state.chapter, true);
};
$("startGame").onclick = () => startGame();
$("exit").onclick = exitGame;
$("openStars").onclick = () => {
  if (!gameBlocked()) Stars.open();
};
$("house").onclick = () => {
  if (gameBlocked()) return;
  if (state.garden && state.opened.size === 8) Hearth.open();
  else enter(state.chapter, !state.garden);
};
$("journal").onclick = () => album();
$("chapter").onclick = () => help();
window.addEventListener("keydown", (e) => {
  if (Yard.active) {
    if (!panel.open && e.key === "Escape") Yard.close();
    return;
  }
  if (Quiet.key(e) || Hearth.key(e)) return;
  if (gameBlocked()) return;
  if (e.key === "Escape") exitGame();
  else if (["ArrowRight", "ArrowLeft", "KeyA", "KeyD"].includes(e.code)) {
    manual(["ArrowRight", "KeyD"].includes(e.code) ? 1 : -1);
    e.preventDefault();
  } else if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) $("go").click();
  }
});
window.addEventListener("keyup", (e) => {
  if (["ArrowRight", "ArrowLeft", "KeyA", "KeyD"].includes(e.code)) state.manual = 0;
});
window.addEventListener("blur", () => (state.manual = 0));
document.addEventListener("visibilitychange", () => {
  ambience();
  if (document.hidden) stopVoice();
});
updateStart();
let serial = 0,
  onDismiss = null;
function closePanel() {
  serial++;
  stopVoice();
  onDismiss = null;
  panel.close();
  panel.innerHTML = "";
}
panel.oncancel = (e) => {
  e.preventDefault();
  if (onDismiss) onDismiss();
  else closePanel();
};
function show(html, dismiss = closePanel, kind = "") {
  stop();
  stopVoice();
  const gen = ++serial;
  onDismiss = dismiss;
  panel.className = kind;
  panel.innerHTML = '<button class="round dismiss" aria-label="Закрыть">' + icon("close") + "</button>" + html;
  panel.querySelector(".dismiss").onclick = dismiss;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  return (fn, ms) =>
    setTimeout(
      () => {
        if (serial === gen && panel.open) fn();
      },
      reduceMotion ? Math.min(ms, 140) : ms,
    );
}
const action = (text, id = "ok") => '<button class="btn dark" id="' + id + '">' + text + "</button>";
function help() {
  show(
    '<div class="tag">Подсказка</div><h3>Как гулять вдвоём</h3><p>Коснитесь дорожки или удерживайте стрелку. Нажмите на светящийся предмет, и вы сами подойдёте к нему.</p><p>Коснитесь пары, чтобы увидеть сцену вдвоём. Книга открывает альбом, а домик ведёт в ваш сад. Прикоснитесь к воде, веткам деревьев или ночному небу. Когда соберёте все открытки, в саду появится созвездие, а в альбоме откроется прогулка без заданий. На клавиатуре используйте ← и → для ходьбы, пробел для действия, Esc для выхода.</p>' +
      action("Понятно") +
      '<button class="link" id="restart">Начать сначала</button>',
  );
  $("ok").onclick = closePanel;
  $("restart").onclick = restart;
}
function restart() {
  show(
    "<h3>Начать сначала?</h3><p>Прогресс этой прогулки будет сброшен. Все фотографии и письма сохранятся.</p>" +
      action("Да, начать заново"),
  );
  $("ok").onclick = () => {
    closePanel();
    const example = testing === "example";
    startGame(testing ? data : null, true);
    if (example) testing = "example";
  };
}
function drawCalendar(month) {
  const opened = [...state.opened].map((i) => ({ ...data.memories[i], i })).filter((m) => m.date);
  const months = [...new Set(opened.map((m) => m.date.slice(0, 7)))].sort();
  month = month || months.at(-1);
  const pos = months.indexOf(month),
    [year, num] = month.split("-").map(Number);
  show(
    '<div class="tag">Наш альбом</div><div class="row"><button class="round" id="prev" aria-label="Раньше">' +
      icon("back") +
      '</button><h3 id="month"></h3><button class="round" id="next" aria-label="Позже">' +
      icon("arrow") +
      '</button></div><div id="grid"></div><div id="entries"></div><button id="all" class="link">Все воспоминания</button>',
  );
  $("month").textContent = new Date(month + "-01T12:00:00").toLocaleDateString("ru-RU", {
    month: "long",
    year: "numeric",
  });
  $("prev").disabled = pos === 0;
  $("next").disabled = pos === months.length - 1;
  $("prev").onclick = () => drawCalendar(months[pos - 1]);
  $("next").onclick = () => drawCalendar(months[pos + 1]);
  $("all").onclick = album;
  const grid = $("grid");
  ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].forEach((day) => {
    const el = document.createElement("span");
    el.className = "weekday";
    el.textContent = day;
    grid.append(el);
  });
  const start = (new Date(month + "-01T12:00:00").getDay() + 6) % 7,
    days = new Date(year, num, 0).getDate();
  const group = opened.filter((m) => m.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date));
  function entries(list) {
    $("entries").innerHTML = list
      .map(
        (m) =>
          '<button data-entry="' +
          m.i +
          '">' +
          Tea.token(m.i) +
          "<span>" +
          escapeText(m.title) +
          "<small>" +
          dateText(m.date) +
          "</small></span>" +
          icon("arrow") +
          "</button>",
      )
      .join("");
    $$("[data-entry]").forEach(
      (b) => (b.onclick = () => memory(+b.dataset.entry, true, () => drawCalendar(month))),
    );
  }
  for (let i = 0; i < start; i++) grid.append(document.createElement("span"));
  for (let day = 1; day <= days; day++) {
    const list = group.filter((m) => Number(m.date.slice(-2)) === day);
    const el = document.createElement(list.length ? "button" : "span");
    el.textContent = day;
    if (list.length)
      el.onclick = () => (list.length > 1 ? entries(list) : memory(list[0].i, true, () => drawCalendar(month)));
    grid.append(el);
  }
  entries(group);
}
function album() {
  show(
    '<div class="tag">Воспоминания · ' +
      state.opened.size +
      ' / 8</div><h3>Наш альбом</h3><button id="calendar" class="link">По датам</button><div id="entries">' +
      data.memories
        .map(
          (m, i) =>
            '<button data-entry="' +
            i +
            '" ' +
            (state.opened.has(i) ? "" : "disabled") +
            ">" +
            Tea.token(i) +
            "<span>" +
            escapeText(state.opened.has(i) ? m.title : seasons[i >> 1]) +
            "<small>" +
            (state.opened.has(i) ? (m.date ? dateText(m.date) : seasons[i >> 1]) : "Ещё не открыто") +
            "</small></span>" +
            icon(state.opened.has(i) ? "arrow" : "lock") +
            "</button>",
        )
        .join("") +
      "</div>" +
      (state.opened.size === 8
        ? '<button class="btn dark" id="albumQuiet">' +
          icon("sunrise") +
          'Побыть вдвоём</button><div id="roam"><p>Прогуляться ещё раз</p>' +
          seasons
            .map((name, i) => '<button type="button" data-season="' + i + '">' + name + "</button>")
            .join("") +
          "</div>"
        : "") +
      '<button class="link" id="restart">Начать сначала</button>',
  );
  if ($("albumQuiet")) $("albumQuiet").onclick = () => Quiet.open();
  $$("#roam button").forEach(
    (b, i) =>
      (b.onclick = () => {
        closePanel();
        if (state.room) Hearth.leave(false);
        enter(i);
      }),
  );
  $("calendar").hidden = ![...state.opened].some((i) => data.memories[i].date);
  $("calendar").onclick = () => drawCalendar();
  $$("[data-entry]").forEach((b, i) => (b.onclick = () => memory(i, true, album)));
  $("restart").onclick = restart;
}
let reading = false;
function stopVoice() {
  if (reading && window.speechSynthesis) window.speechSynthesis.cancel();
  reading = false;
  $$("audio").forEach((el) => el.pause());
  duckVoice(false);
}
function listen(m) {
  if (m.audio) {
    const el = $("player");
    el.src = m.audio;
    el.onerror = () => el.replaceWith("Запись недоступна на этом устройстве.");
    return;
  }
  const synth = window.speechSynthesis;
  if (!synth || !$("read")) return;
  synth.getVoices();
  const b = $("read");
  buildWave("wave");
  b.onclick = () => {
    if (reading) {
      stopVoice();
      b.classList.remove("playing");
      return;
    }
    const msg = new SpeechSynthesisUtterance(m.caption);
    msg.lang = "ru-RU";
    msg.rate = 0.93;
    const ru = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("ru") && v.localService);
    if (!ru) {
      b.replaceWith("На устройстве нет локального русского голоса.");
      return;
    }
    msg.voice = ru;
    reading = true;
    duckVoice(true);
    b.classList.add("playing");
    msg.onend = () => {
      reading = false;
      b.classList.remove("playing");
      duckVoice(false);
    };
    msg.onerror = (e) => {
      msg.onend();
      if (!["canceled", "interrupted"].includes(e.error))
        b.replaceWith("Русский голос на устройстве недоступен.");
    };
    synth.speak(msg);
  };
}
const arts = {};
function memorySrc(m) {
  if (m.photo) return m.photo;
  if (Number.isInteger(m.card)) return asset("card" + m.card + ".webp");
  return (arts[m.art] ??= makeIllustration(m.art, m.art === 5 ? 1 : 1.42));
}
function postcard(m) {
  return (
    '<figure class="post"><img alt="Открытка" src="' +
    escapeText(memorySrc(m)) +
    '">' +
    (m.date ? "<small>" + escapeText(dateText(m.date)) + " · " + m.date.slice(0, 4) + "</small>" : "") +
    "<h3>" +
    escapeText(m.title) +
    "</h3><p>" +
    escapeText(m.caption) +
    "</p></figure>"
  );
}
function memory(i, replay = false, back = closePanel) {
  paperSound();
  const m = data.memories[i];
  if (!replay) {
    state.opened.add(i);
    remember();
    // Warm up the approaching garden behind the postcard.
    if (!isTrial() && !remaining().length) {
      const n = state.opened.size === 8 ? (world.width / world.height < 0.88 ? 6 : 5) : 4;
      scenes[n].decode().catch(() => {});
    }
    hud();
  }
  const finish = () => {
    if (replay) return back();
    closePanel();
    if (isTrial()) {
      exitGame();
      window.Shop.finished();
      return;
    }
    Moments.joy();
    if (!remaining().length) {
      if (state.chapter === 1) Director.sunset(() => enter(1, true));
      else enter(state.chapter, true);
    }
  };
  show(
    '<div class="tag">' +
      seasons[i >> 1] +
      " · " +
      ((i % 2) + 1) +
      " / 2</div>" +
      postcard(m) +
      (m.audio
        ? '<audio id="player" controls></audio>'
        : m.voice && window.speechSynthesis
          ? '<button id="read">' + icon("volume") + '<span id="wave"></span>Читать вслух</button>'
          : "") +
      '<div class="gain">' +
      item(i + 8) +
      "<div><small>" +
      (replay ? "В вашем саду" : "Теперь в вашем саду") +
      "</small><b>" +
      prizes[i] +
      "</b></div></div>" +
      action(
        isTrial()
          ? "Завершить демо"
          : replay
            ? "Назад"
            : remaining().length
              ? "Продолжить прогулку"
              : "Увидеть наш мир",
      ),
    finish,
    "memory",
  );
  if (m.audio || m.voice) listen(m);
  const img = panel.querySelector(".post img");
  img.style.cursor = "zoom-in";
  img.onclick = () => {
    img.classList.toggle("zoomed");
    img.style.cursor = img.classList.contains("zoomed") ? "zoom-out" : "zoom-in";
  };
  $("ok").onclick = finish;
  if (replay && state.opened.size > 1) {
    const ids = [...state.opened].sort((a, b) => a - b);
    const turn = (d) => memory(ids[(ids.indexOf(i) + d + ids.length) % ids.length], true, back);
    const nav = document.createElement("div");
    nav.className = "turns";
    nav.innerHTML =
      '<button class="round" aria-label="Предыдущая открытка">' +
      icon("back") +
      "</button><span>" +
      (ids.indexOf(i) + 1) +
      " из " +
      ids.length +
      '</span><button class="round" aria-label="Следующая открытка">' +
      icon("arrow") +
      "</button>";
    nav.firstElementChild.onclick = () => turn(-1);
    nav.lastElementChild.onclick = () => turn(1);
    $("ok").before(nav);
    let touch;
    const card = panel.querySelector(".post");
    card.ontouchstart = (e) => {
      touch = e.touches.length === 1 ? e.touches[0] : null;
    };
    card.ontouchend = (e) => {
      if (!touch) return;
      const dx = e.changedTouches[0].clientX - touch.clientX,
        dy = e.changedTouches[0].clientY - touch.clientY;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1);
    };
  }
}
function finalLetter() {
  paperSound();
  show(
    '<div class="tag">Наш маленький мир</div>' +
      item(1) +
      "<h3>Для тебя, " +
      escapeText(data.nickname || data[data.to]) +
      '</h3><p class="hand">' +
      escapeText(data.letter) +
      "</p>" +
      (data.finalAudio ? '<audio id="player" controls></audio>' : "") +
      '<div class="heart"></div><div>' +
      action(data.future ? "Наше будущее" : "Открытка на память") +
      "</div>",
    closePanel,
    "letter",
  );
  if (data.finalAudio) {
    listen({ audio: data.finalAudio });
    $("player")
      .play()
      .catch(() => {});
  }
  $("ok").onclick = () => {
    if (!data.future) return Director.end();
    paperSound();
    show(
      '<div class="tag">Ещё одна глава</div>' +
        item(3) +
        '<h3>Наше будущее</h3><p class="hand">' +
        escapeText(data.future) +
        "</p>" +
        action("Открытка на память"),
      closePanel,
      "letter",
    );
    $("ok").onclick = Director.end;
  };
}
function challenge(id) {
  Activities.start(id, (skipped) => Director.afterFind(id, skipped, () => memory(id)));
}
Hearth.hook();
if (window.giftId && !resume().length) presentGift(window.story);
