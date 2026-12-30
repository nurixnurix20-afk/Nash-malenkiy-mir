"use strict";
const Moments = (() => {
  const wishes = [
    ["Первая улыбка", "Ещё один повод обнять тебя", "Время для двоих", "Куда ведёт любовь"],
    ["За твоё внимание", "За наши разговоры", "За твою заботу", "За то, что мы вместе"],
    ["День никаха", "Традиция для двоих", "Семейное тепло", "Впереди ещё столько всего"],
    ["Букет без повода", "К морю на минутку", "Сюрприз под дождём", "Подарок в тишине"],
    ["Обнять бы тебя", "Весточка с берега", "До нашей встречи", "Под одним небом"],
    ["С чего начать?", "Места, о которых мечтаем", "Воспоминания о доме", "Следующая глава"],
    ["Приглашаю на свидание", "Хочу тебя услышать", "Время для себя", "С любовью, твоя жена"],
    ["Цветы для тебя", "Твоя улыбка", "Побудем рядом", "С любовью, твой муж"],
  ];
  let spots = [],
    reaction = 0;
  function mood(text, chapter) {
    if (chapter === 0 && Tea.husband(text))
      return [
        "Чай на двоих",
        "За твоё внимание",
        "Утро вдвоём",
        "Чай без повода",
        "Так скучаю",
        "С чего начать?",
        "Для моего мужа",
      ][Math.min(6, text.theme || 0)];
    return wishes[text.theme || 0]?.[chapter] || places[chapter];
  }
  function begin() {
    spots = [];
    reaction = 0;
    $("surpriseText").hidden = true;
  }
  function bind(i, x, y, r) {
    spots.push({ i, x, y, r });
  }
  function hit(x, y) {
    const nearest = spots
      .filter((p) => state.opened.has(p.i) && Math.hypot(x - p.x, y - p.y) < p.r)
      .sort((a, b) => Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y))[0];
    if (!nearest) return false;
    if (nearest.i === 3) Yard.open();
    else memory(nearest.i, true);
    return true;
  }
  function constellations(c, s, w, h, t) {
    if (s.garden === 1) {
      for (const [a, b, d, f] of dots.slice(0, 39)) {
        const x = (a + 0.013 * Math.sin(t * 0.8 + d * 30)) * w,
          y = ((b + t * 0.017 * (1 + d)) % 1) * h;
        pixelOval(c, x, y, Math.ceil(h * 0.004), Math.ceil(h * 0.002), "#ffd9d8c9");
      }
    } else if (s.garden === 2) {
      for (const [a, b, d] of dots.slice(0, 79))
        ellipse(
          c,
          w * (a + 0.01 * Math.sin(b * 10 + t)),
          ((b + t * (d + 0.6) * 0.035) % 1) * h,
          1 + h * 0.002 * d,
          1 + h * 0.002 * d,
          "#fff9",
        );
    }
  }
  function garland(c, w, h, t, s, vertical, light = 1) {
    c.save();
    const k = Math.max(1, h / 430),
      colors = [
        ["#ffe0a2", "#ffaf54"],
        ["#ffcdbb", "#f789a0"],
        ["#b9ecff", "#f6f7ff"],
      ][s.garden || 0];
    const start = w * (vertical ? 0.57 : 0.7),
      end = w * (vertical ? 0.975 : 0.974),
      base = h * (vertical ? 0.519 : 0.389);
    let X = start,
      Y = base;
    for (let j = 1; j <= 16; j++) {
      const x = lerp(start, end, j / 16),
        y = base + h * 0.037 * Math.sin((j / 16) * Math.PI);
      line(c, X, Y, x, y, "#36203e", k);
      X = x;
      Y = y;
      if (j % 2) {
        const f = clamp(light * 2 - j / 16, 0, 1);
        rect(c, x - k, y, 2 * k, 3 * k, "#382837");
        glow(c, x, y + 4 * k, 11 * k * f + 0.01, "#ffba505c");
        if (f > 0)
          pixelOval(c, x, y + 4 * k, Math.ceil(k * f), Math.ceil(1.7 * k * f), colors[j % 4 === 1 ? 0 : 1]);
      }
    }
    c.restore();
  }
  function environment(c, sc, v, t, now) {
    const { w, h, W, H, top, offset, vertical } = v;
    if (sc === 1) {
      const dusk = state.opened.has(2) || state.opened.has(3);
      const grad = c.createLinearGradient(0, 0, 0, h * 0.64);
      grad.addColorStop(0, dusk ? "#c552784f" : "#ffd39411");
      grad.addColorStop(0.83, dusk ? "#ff985a73" : "#fff7c91c");
      grad.addColorStop(1, "#ffdc9700");
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);
      if (dusk) glow(c, W * 0.25 - offset, h * 0.41, h * 0.32, "#ffcd72a8");
    }
    if (sc === 2) {
      const x = (w + (W - w) * 0.94) * 0.776 - offset * 0.94;
      glow(c, x, top + 0.474 * H, H * (0.114 + 0.005 * Math.sin(t * 1.7)), "#ffc33e66");
    }
    if (sc === 4 || sc === 5) constellations(c, data, w, h, t);
    if (sc === 5) {
      const light = reduceMotion ? 1 : clamp((now - growAt) / 1500, 0, 1);
      if (light < 1) {
        c.fillStyle = "rgba(13,9,47," + 0.55 * (1 - light) + ")";
        c.fillRect(0, 0, w, h);
      }
      c.save();
      c.translate(-offset, top);
      garland(c, W, H, t, data, vertical, light);
      c.restore();
      const pts = vertical
        ? [
            [0.12, 0.47],
            [0.16, 0.65],
            [0.38, 0.88],
            [0.23, 0.555],
            [0.7, 0.58],
            [0.945, 0.61],
            [0.64, 0.52],
            [0.832, 0.46],
          ]
        : [
            [0.143, 0.366],
            [0.176, 0.625],
            [0.477, 0.926],
            [0.195, 0.5],
            [0.889, 0.607],
            [0.673, 0.605],
            [0.833, 0.461],
            [0.88, 0.285],
          ];
      pts.forEach(([a, b], i) => bind(i, a * W - offset, b * H + top, Math.max(h * 0.064, 38)));
    }
  }
  function souvenir(canvas, s, n = 8) {
    const w = canvas.width,
      h = canvas.height,
      c = canvas.getContext("2d");
    const scene = scenes[n === 8 ? 5 : 4];
    if (!scene.naturalWidth) return;
    c.drawImage(scene, 0, 0, w, h);
    if (n < 8) {
      for (let id = 0; id < n; id++) {
        if (id === 3) {
          Garden.swing(c, { W: w, H: h }, 0, 1, null, s.garden);
          continue;
        }
        const [u, v, f] = gardenObjects[id];
        drawItem(c, id + 8, u * w, (v - f * 0.43) * h, h * f);
      }
    } else garland(c, w, h, 0, s, false);
    constellations(c, s, w, h, 0);
    if (s.cat !== false) Companion.draw(c, w * 0.317, h * 0.794, h * 0.345, 0, false, 1);
    Couple.together(
      c,
      w * (n === 8 ? 0.48 : 0.53),
      h * 0.794,
      h * (n === 8 ? 0.345 : 0.247),
      s.look,
      0,
      false,
      1,
      1,
      {
        scene: n === 8 ? 5 : 4,
        pose: n === 8 ? "sit" : "idle",
        gesture: n === 8 && !s.gentle ? "lean" : "",
        progress: 1,
      },
    );
    const tint = c.createLinearGradient(0, 0, 0, h * 0.437);
    tint.addColorStop(0, "#151029a8");
    tint.addColorStop(1, "#15102900");
    c.fillStyle = tint;
    c.fillRect(0, 0, w, h * 0.437);
    c.textAlign = "center";
    c.shadowColor = "#140921";
    c.shadowBlur = w / 180;
    c.fillStyle = "#fff3cd";
    const names = s.husband + " и " + s.wife;
    let fontSize = w * 0.052;
    c.font = "700 " + fontSize + "px Lora,serif";
    if (c.measureText(names).width > w * 0.86) fontSize *= (w * 0.86) / c.measureText(names).width;
    c.font = "700 " + fontSize + "px Lora,serif";
    c.fillText(names, w / 2, h * 0.181, w * 0.94);
    c.font = "600 " + w * 0.036 + "px Caveat,cursive";
    c.fillText(s.homeName || "Наш маленький мир", w * 0.5, h * 0.274, w * 0.74);
    c.shadowBlur = 0;
    pixelHeart(c, w * 0.5, h * 0.301, w / 440);
  }
  function end(s, author = false) {
    const after = () => {
      closePanel();
      if (author) $("editor").showModal();
    };
    show(
      '<div class="tag">На память</div><div class="keepsakeLayout"><canvas id="souvenir" width="1600" height="900" aria-label="Семейная открытка"></canvas>' +
        '<div class="souvenirActions"><button id="creatingShot" type="button" class="btn coral" disabled>Готовим открытку…</button>' +
        '<a id="take" class="btn coral" download="Наш маленький мир.png" hidden>' +
        icon("download") +
        "Сохранить открытку</a>" +
        '<div id="imageNotice" role="status"></div>' +
        (author
          ? ""
          : '<div class="afterActions">' +
            (!state.room ? '<button id="inside">' + icon("home") + "Войти в дом</button>" : "") +
            '<button id="stay">' +
            icon("sunrise") +
            "Побыть вдвоём</button>" +
            (s.surprise ? '<button id="revealGift">' + icon("gift") + "Ещё один сюрприз</button>" : "") +
            '<button id="writeBack">' +
            icon("back") +
            "Ответить</button></div>") +
        "<div>" +
        action(author ? "В редактор" : state.room ? "В гостиную" : "Вернуться в сад") +
        "</div>" +
        (author
          ? ""
          : '<button class="link" id="reread">Прочитать письмо ещё раз</button><button class="link" id="again">Пройти заново</button>') +
        "</div></div>",
      after,
      "keepsake",
    );
    const pic = $("souvenir");
    $("ok").onclick = after;
    if (!author) {
      if ($("inside")) $("inside").onclick = () => Hearth.open();
      $("stay").onclick = () => Quiet.open();
      if ($("revealGift")) $("revealGift").onclick = () => extraNote(() => end(s));
      $("writeBack").onclick = () => Reply.open(s, () => end(s));
      $("reread").onclick = finalLetter;
      $("again").onclick = restart;
    }
    Promise.all([scenes[5].decode(), document.fonts.ready])
      .then(() => {
        if (!pic.isConnected) return;
        souvenir(pic, s);
        pic.toBlob((blob) => {
          if (!pic.isConnected) return;
          $("creatingShot").hidden = true;
          if (!blob) {
            $("imageNotice").textContent = "Не удалось сохранить картинку.";
            return;
          }
          const url = URL.createObjectURL(blob);
          $("take").href = url;
          $("take").hidden = false;
          panel.addEventListener("close", () => setTimeout(() => URL.revokeObjectURL(url), 20000), {
            once: true,
          });
        });
      })
      .catch(() => {
        if (!pic.isConnected) return;
        $("creatingShot").hidden = true;
        $("imageNotice").textContent = "Не удалось загрузить открытку. Проверьте соединение.";
      });
  }
  return {
    mood,
    begin,
    bind,
    hit,
    environment,
    garland,
    clear: () => {
      spots.length = 0;
    },
    souvenir,
    end,
    joy: () => {
      reaction = performance.now() + 1650;
    },
    reacting: () => performance.now() < reaction,
  };
})();
function renderHomes() {
  const canvas = $("homeView");
  if (!canvas) return;
  scenes[5]
    .decode()
    .then(() => Moments.souvenir(canvas, draft))
    .catch(() => {});
}
if ($("sampleGarden")) {
  const drawSample = () => {
    const n = +$("grow").value;
    $("growCount").textContent = n + " из 8";
    Promise.all([scenes[n === 8 ? 5 : 4].decode(), sprites.decode(), document.fonts.ready])
      .then(() => {
        if (n === +$("grow").value) Moments.souvenir($("sampleGarden"), window.story, n);
      })
      .catch(() => {});
  };
  $("grow").oninput = drawSample;
  const observe = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        drawSample();
        observe.disconnect();
      }
    },
    { rootMargin: "250px" },
  );
  observe.observe($("sampleGarden"));
  $("showHouse").onclick = () => {
    editor.close();
    Moments.end(draft, true);
  };
}
let wishTimeout;
$("hiddenStar").onclick = () => {
  if (gameBlocked()) return;
  const note = $("surpriseText");
  note.textContent = [
    "Где бы мы ни были, я выбираю тебя.",
    "Только ты и я. Что загадаем?",
    "Здесь под дождём можно не спешить.",
    "Загадай желание. Я тоже загадал" + (data.to === "wife" ? "" : "а") + " одно.",
  ][state.chapter];
  note.hidden = false;
  Moments.joy();
  clearTimeout(wishTimeout);
  wishTimeout = setTimeout(() => (note.hidden = true), 3200);
};
