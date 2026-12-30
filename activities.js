"use strict";

// Each scene owns its listeners, particles and delayed actions. Leaving the scene
// cancels the entire session, including a pending transition to the postcard.
const Activities = (() => {
  let current = null;
  const titles = [
    ["Букет для тебя", "Выбери три цветка, а я соберу для тебя букет."],
    ["Почта под яблоней", "Найдите конверт со знаком сердца."],
    ["Дары моря", "Загляните под ракушки. Соберите три пары одинаковых находок."],
    ["Попутный ветер", "Ведите кораблик по волнам или касайтесь огоньков на воде."],
    ["На запотевшем стекле", "Нарисуйте сердце по контуру. Можно просто касаться звёздочек."],
    ["С собой в дорогу", "Что возьмём с собой? Перетащите в чемодан три сувенира или нажмите на них."],
    ["Свет на двоих", "Задержите палец на одном фонарике или зажгите каждый касанием."],
    ["Ключ от дома", "Смахните снег, чтобы найти ключ. Можно коснуться сугроба несколько раз."],
  ];
  const games = [flowers, letters, shells, voyage, mist, suitcase, lights, unlock];

  function close() {
    if (!current) return;
    const { root, events, previous } = current;
    current = null;
    events.abort();
    root.remove();
    game.classList.remove("in-activity");
    previous?.focus({ preventScroll: true });
  }
  function start(id, reveal) {
    close();
    const events = new AbortController();
    const root = document.createElement("section");
    const run = (current = { events, root, previous: document.activeElement });
    const tea = id === 0 && Tea.husband(data);
    const [title, description] = tea
      ? ["Чай на двоих", "Я заварила чай. Что добавить в твою чашку?"]
      : titles[id];
    root.className = "activity task" + id;
    root.setAttribute("aria-label", title);
    root.innerHTML =
      '<div class="act-heading"><button class="act-back" type="button" aria-label="Вернуться к прогулке">' +
      icon("back") +
      '</button><h2 tabindex="-1">' +
      title +
      '</h2><button class="act-volume" aria-label="Звуки природы"></button><p aria-live="polite">' +
      description +
      '</p></div><div class="act-stage"></div><footer><button id="skip">Пропустить задание</button></footer>';
    game.classList.add("in-activity");
    game.append(root);
    const stage = root.querySelector(".act-stage");
    const hint = (text) => (root.querySelector("p").textContent = text);
    const volume = root.querySelector(".act-volume");
    const ambienceButton = game.querySelector("[data-sound]");
    function reflectSound() {
      const on = ambienceButton.getAttribute("aria-pressed") === "true";
      volume.setAttribute("aria-pressed", on);
      volume.innerHTML = icon(on ? "volume" : "mute");
    }
    reflectSound();
    volume.onclick = () => {
      ambienceButton.click();
      reflectSound();
    };
    root.querySelector(".act-back").onclick = close;
    root.querySelector("h2").focus({ preventScroll: true });
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      },
      { capture: true, signal: events.signal },
    );
    function later(fn, ms) {
      const timeout = setTimeout(
        () => {
          if (current === run) fn();
        },
        reduceMotion ? Math.min(ms, 90) : ms,
      );
      events.signal.addEventListener("abort", () => clearTimeout(timeout), { once: true });
    }
    const finish = (skipped = false) => {
      if (current !== run) return;
      close();
      reveal(skipped);
    };
    root.querySelector("#skip").onclick = () => finish(true);
    function done(text, time = 680) {
      if (run.won || current !== run) return;
      run.won = true;
      root.classList.add("act-won");
      stage.inert = true;
      hint(text);
      rustle(1250, 0.26, 0.13);
      later(finish, time);
    }
    function add(label, x, y, cls, html, onClick, parent = stage) {
      const el = document.createElement(label ? "button" : "div");
      if (label) {
        el.type = "button";
        el.setAttribute("aria-label", label);
      } else el.setAttribute("aria-hidden", "true");
      el.className = "act-pos " + cls;
      place(el, x, y);
      el.innerHTML = html;
      if (onClick)
        el.onclick = (e) => {
          if (!run.won && !el.disabled) onClick(el, e);
        };
      parent.append(el);
      return el;
    }
    function burst(x, y, colour = "#fff4b6") {
      if (reduceMotion) return;
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5,
          d = 32 + 9 * (j % 3);
        const spark = add("", x, y, "act-spark", "");
        spark.style.backgroundColor = j % 2 ? colour : "#fff6d0";
        const anim = spark.animate(
          [
            { transform: "scale(1)" },
            {
              transform: "translate(" + d * Math.sin(a) + "px," + (d * Math.cos(a) - 15) + "px) scale(.25)",
              opacity: 0,
            },
          ],
          { duration: 420 + j * 15, easing: "ease-out" },
        );
        anim.onfinish = () => spark.remove();
      }
    }
    if ([2, 3, 7].includes(id)) landscape(root, id);
    (tea ? Tea.game : games[id])({ root, stage, add, hint, done, later, burst, events });
  }
  // Wide scenery continues the horizon painted in the original locations.
  function landscape(root, id) {
    const seed = randomSeed(177);
    const canvas = document.createElement("canvas");
    canvas.className = "act-shore";
    root.prepend(canvas);
    const h = (canvas.height = 216),
      w = (canvas.width = 360);
    const c = canvas.getContext("2d");
    if (id === 7) {
      root.style.setProperty("--mountains", "url(" + asset("3.webp") + ")");
      const snow = ["#8194d5", "#7186c0", "#c1d9ff", "#dbeaff", "#b5ccf7"];
      for (let j = 0; j < snow.length; j++) {
        for (let x = 0; x < w; x++) {
          const y = Math.round(17 + j * 24 + 12 * Math.sin(x / 73 + j * 1.6) + 4 * Math.cos(x / 35 + j));
          rect(c, x, y, 1, h, snow[j]);
          rect(c, x, y, 1, j === 2 ? 3 : 1, "#e4f6ff");
          if (seed() < 0.18) rect(c, x, y + 3 + seed() * 17, 3 + seed() * 9, 1, "#7f92d665");
        }
      }
      for (let j = 0; j < 90; j++) star(c, seed() * w, seed() * h, seed() > 0.89 ? 1 : 0, "#fff");
      for (let j = 0; j < 24; j++) {
        const side = j % 2;
        pine(c, (side ? w : 0) + (side ? -1 : 1) * seed() * 65, 48 + j * 4, 0.45 + j * 0.045, 0, 9 + j);
      }
    } else {
      const sea = c.createLinearGradient(0, 0, 0, h);
      sea.addColorStop(0, "#23bae500");
      sea.addColorStop(0.21, "#10c6da");
      sea.addColorStop(0.64, "#1b87b6");
      sea.addColorStop(1, "#104869");
      c.fillStyle = sea;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const x = seed() * w,
          y = seed() * h;
        rect(c, x, y, 2 + seed() * 13, 1, seed() > 0.55 ? "#afeff539" : "#16458331");
      }
      for (let i = 0; i < 75; i++) {
        const y = seed() * h;
        rect(
          c,
          234 + Math.sin(y * 0.18) * 12 + (seed() - 0.5) * (45 + y * 0.52),
          y,
          1 + seed() * 10,
          1,
          "#ffecab7a",
        );
      }
      for (let i = 0; i < 14; i++) star(c, seed() * w, seed() * h, 1, "#ffffd8");
      if (id === 2) {
        for (let x = 0; x < w; x++) {
          const y = 52 + 11 * Math.sin(x / 95) + 3 * Math.cos(x / 18) + seed() * 2;
          rect(c, x, y, 1, h, "#e7b578");
          rect(c, x, y + 11, 1, h, "#ffdaa0");
          rect(c, x, y - 6, 1, 10, "#effffc");
          rect(c, x, y - 11, 1, 6, "#d1fff4ab");
          if (seed() < 0.46) rect(c, x, y - 13 - seed() * 6, 1 + seed() * 4, 1, "#fffbd9");
          for (let j = 0; j < 3; j++)
            rect(c, x, y + 8 + seed() * 174, 1 + seed() * 2, 1, seed() > 0.5 ? "#fff1c8" : "#df93598f");
        }
      }
    }
  }
  function place(el, x, y) {
    el.style.left = x + "%";
    el.style.top = y + "%";
  }
  function point(stage, e) {
    const r = stage.getBoundingClientRect();
    return [((e.clientX - r.left) * 100) / r.width, ((e.clientY - r.top) * 100) / r.height];
  }
  // Pointer capture permits one continuous stroke. Taps and keyboard activation
  // are always alternatives to dragging.
  function trace(stage, onMove, onEnd) {
    let pointer = null;
    stage.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      pointer = e.pointerId;
      e.target.setPointerCapture(pointer);
      onMove(...point(stage, e), true);
    };
    stage.onpointermove = (e) => {
      if (e.pointerId === pointer) onMove(...point(stage, e), false);
    };
    stage.onpointercancel = stage.onpointerup = (e) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      onEnd?.(...point(stage, e), e.type === "pointercancel");
    };
  }
  function thread(points, cls) {
    return (
      '<svg class="act-thread ' +
      cls +
      '" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" points="' +
      points.map((p) => p.join(",")).join(" ") +
      '"/></svg>'
    );
  }

  function flowers({ add, hint, done, burst }) {
    const names = ["Василёк", "Яблоневый цвет", "Ромашка", "Колокольчик", "Мак"];
    const petals = ["#6b9ce7", "#ff94bd", "#fff6d3", "#b194ef", "#f66c58"];
    const shadow = ["#413872", "#b43e67", "#c88142", "#59367d", "#ac3149"];
    const heads = [],
      stems = [];
    function bloom(i) {
      const canvas = document.createElement("canvas");
      canvas.width = 48;
      canvas.height = 74;
      const c = canvas.getContext("2d");
      for (let j = 0; j < 2; j++) {
        line(c, 23 + j, 22, 22 + j, 70, ["#3b3c23", "#84a946"][j], 2 - j);
        for (let l = 0; l < 15; l++) {
          const x = j ? 25 + l : 22 - l,
            y = (j ? 58 : 64) - l;
          const size = Math.round(Math.sin(l * 0.22) * 4);
          rect(c, x, y - size, 1, size * 2 + 1, "#353c28");
          if (size) rect(c, x, y - size + 1, 1, size * 2 - 1, "#709542");
          rect(c, x, y, 1, 1, "#bfcd63");
        }
      }
      const n = [9, 5, 12, 6, 5][i];
      for (let ring = 0; ring < 2; ring++)
        for (let j = 0; j < n; j++) {
          const a = (j * 2 * Math.PI) / n;
          const x = 23 + 12 * Math.sin(a),
            y = 22 + 12 * Math.cos(a);
          const r = (n > 7 ? 6 : 9) - ring;
          pixelOval(c, x, y, r, r, ring ? petals[i] : shadow[i]);
          if (ring) {
            pixelOval(c, x - 2, y - 2, 2, 2, "#ffffff99");
            line(c, 23, 22, 23 + 10 * Math.sin(a), 22 + 10 * Math.cos(a), shadow[i], 2);
          }
        }
      pixelOval(c, 23, 22, 7, 7, "#813e37");
      pixelOval(c, 23, 22, 6, 6, "#ef9834");
      for (let j = 0; j < 15; j++)
        rect(
          c,
          23 + (Math.sin(j * 8) * j) / 3,
          22 + (Math.cos(j * 8) * j) / 3,
          2,
          2,
          j % 2 ? "#ffd665" : "#fff6b8",
        );
      return canvas;
    }
    const wrap = add("", 50, 35, "act-wrap", "<i></i>");
    function pick(b, i) {
      if (heads.length === 3) return;
      const dest = [
        [41, 24, -22],
        [59, 24, 22],
        [50, 19, 0],
      ][heads.length];
      heads.push(i);
      b.disabled = true;
      b.classList.add("picked");
      b.style.setProperty("--turn", dest[2] + "deg");
      place(b, ...dest);
      burst(dest[0], dest[1], petals[i]);
      rustle(960, 0.13, 0.14);
      if (heads.length === 3) {
        stems.forEach((s) => {
          if (!s.disabled) s.hidden = true;
        });
        hint("Осталось завязать ленту.");
        wrap.classList.add("full");
        const tie = add("Перевязать букет", 50, 71, "act-action", "Перевязать лентой", (b) => {
          b.hidden = true;
          Director.choose(heads);
          wrap.classList.add("tied");
          burst(50, 40, "#fa7f87");
          done("Первые цветы этой весны — для тебя.");
        });
        tie.focus({ preventScroll: true });
      } else
        hint(
          "Выбрано " +
            heads.length +
            " из 3. Добавьте ещё " +
            (heads.length === 1 ? "два цветка." : "один цветок."),
        );
    }
    for (let i = 0; i < 5; i++) {
      const b = add(names[i], 10 + i * 20, 72 - (i % 2) * 12, "act-flower", "", (b) => pick(b, i));
      b.append(bloom(i));
      b.style.setProperty("--turn", (i - 2) * 5 + "deg");
      stems.push(b);
    }
  }

  function letters({ stage, add, hint, done, burst }) {
    const pts = [
      [13, 19],
      [50, 28],
      [87, 19],
      [28, 69],
      [72, 69],
    ];
    const sign = Math.floor(Math.random() * 5);
    stage.innerHTML =
      thread(
        [
          [-40, 0],
          [13, 13],
          [50, 21],
          [87, 13],
          [140, 0],
        ],
        "cord",
      ) +
      thread(
        [
          [-40, 35],
          [0, 53],
          [28, 62],
          [50, 64],
          [72, 62],
          [100, 53],
          [140, 35],
        ],
        "cord",
      );
    const captions = ["Люблю", "Спасибо", "Обнимаю", "Рядом", "Ценю"];
    const notes = pts.map(([x, y], i) => {
      const b = add(
        i === sign ? "Письмо с сердцем" : "Письмо " + (i + 1),
        x,
        y,
        "act-note",
        "<span></span><i></i>",
        (b) => {
          if (i !== sign) {
            b.classList.add("opened");
            b.querySelector("span").textContent = captions[i];
            rustle(1550, 0.15, 0.13);
            return;
          }
          stage.classList.add("found-note");
          b.classList.add("chosen");
          place(b, 50, 45);
          notes.forEach((n) => {
            if (n !== b) n.disabled = true;
          });
          hint("Снимите печать с письма.");
          const seal = add("Снять печать", 50, 47, "act-seal", '<span class="heart"></span>', (s) => {
            s.hidden = true;
            b.classList.add("opened");
            b.querySelector("span").textContent = data[data.to];
            burst(50, 45);
            done("Узнаёшь почерк?", 740);
          });
          b.disabled = true;
          seal.focus({ preventScroll: true });
        },
      );
      if (i === sign) b.querySelector("i").className = "heart";
      b.style.setProperty("--tilt", [-7, 3, 7, -4, 5][i] + "deg");
      return b;
    });
  }

  function shells({ root, stage, add, hint, done, later, burst }) {
    root.style.setProperty("--coast", "url(" + asset("1.webp") + ")");
    let first = null,
      busy = false,
      pairs = 0;
    const treasures = [0, 3, 4, 0, 3, 4],
      names = { 0: Tea.husband(data) ? "Чашка" : "Цветок", 3: "Кораблик", 4: "Листок" };
    for (let i = 5; i > 0; i--) {
      const k = Math.floor(Math.random() * (i + 1));
      [treasures[k], treasures[i]] = [treasures[i], treasures[k]];
    }
    treasures.forEach((v, i) => {
      const x = 19 + (i % 3) * 31,
        y = i < 3 ? 26 : 71;
      const b = add("Ракушка " + (i + 1), x, y, "act-shell", item(2) + Tea.token(v), (b) => {
        if (busy || first === b) return;
        b.classList.add("turned");
        b.setAttribute("aria-label", names[v]);
        rustle(460, 0.17, 0.13);
        if (!first) {
          first = b;
          return;
        }
        const other = first;
        first = null;
        if (+other.dataset.treasure === v) {
          b.disabled = other.disabled = true;
          b.classList.add("twins");
          other.classList.add("twins");
          burst(x, y);
          if (++pairs === 3) done("Все три пары вместе.");
          else hint("Собрано пар — " + pairs + " из 3.");
        } else {
          busy = true;
          later(() => {
            for (const btn of [other, b]) {
              btn.classList.remove("turned");
              btn.setAttribute("aria-label", "Ракушка " + btn.dataset.number);
            }
            busy = false;
          }, 660);
        }
      });
      b.dataset.treasure = v;
      b.dataset.number = i + 1;
    });
  }

  function voyage({ root, stage, add, hint, done, burst }) {
    root.style.setProperty("--coast", "url(" + asset("1.webp") + ")");
    const route = [
      [10, 83],
      [31, 55],
      [51, 70],
      [65, 40],
      [85, 19],
    ];
    stage.innerHTML = thread(route, "wake");
    const ship = add("", ...route[0], "act-ship", item(3));
    let n = 1;
    const lamps = route.map(([x, y], i) => {
      if (i === 0) return null;
      const b = add("Огонёк " + i, x, y, "act-buoy", "<i></i>", () => visit(i));
      b.disabled = i !== 1;
      return b;
    });
    function visit(i) {
      if (i !== n || n >= route.length) return;
      const [x, y] = route[n];
      lamps[n].disabled = true;
      lamps[n].classList.add("passed");
      place(ship, x, y);
      ship.style.setProperty("--scale", (1 - i * 0.1).toFixed(2));
      burst(x, y);
      rustle(480, 0.25, 0.13);
      if (++n === route.length) {
        root.classList.add("beacon");
        burst(78, 6);
        done("Маяк ответил огоньком.", 850);
      } else {
        lamps[n].disabled = false;
        hint("Дальше — к следующему огоньку.");
      }
    }
    trace(stage, (x, y) => {
      if (n === route.length) return;
      const [tx, ty] = route[n];
      if (Math.hypot(tx - x, (ty - y) * 0.78) < 13) visit(n);
    });
  }

  function mist({ stage, add, hint, done, burst }) {
    const leaf = add("", 50, 49, "act-leaf", item(4));
    const portrait = document.createElement("img");
    portrait.className = "mistImage";
    portrait.alt = "";
    portrait.src = memorySrc(data.memories[4]);
    stage.prepend(portrait);
    const points = [
      [50, 26],
      [28, 14],
      [16, 38],
      [27, 64],
      [50, 89],
      [73, 64],
      [84, 38],
      [72, 14],
    ];
    stage.appendChild(threadElement([...points, points[0]], "dew"));
    const canvas = document.createElement("canvas");
    canvas.width = 440;
    canvas.height = 330;
    portrait.after(canvas);
    const c = canvas.getContext("2d");
    c.fillStyle = "#e1f4ff5c";
    c.fillRect(0, 0, 440, 330);
    for (let j = 0; j < 380; j++) {
      const x = Math.random() * 440,
        y = Math.random() * 330;
      rect(c, x, y, 2, 4, "#604a6130");
      rect(c, x, y + 1, 2, 2, "#fffeef9c");
    }
    c.globalCompositeOperation = "destination-out";
    let last = null,
      count = 0;
    const stars = points.map(([x, y], i) =>
      add("Капля " + (i + 1), x, y, "act-drop", "", () => wipe(x, y, true)),
    );
    function wipe(x, y, first) {
      if (first) last = null;
      const X = x * 4.4,
        Y = y * 3.3;
      c.beginPath();
      c.lineWidth = 28;
      c.lineCap = "round";
      c.moveTo(...(last || [X, Y]));
      c.lineTo(X + 0.1, Y);
      c.stroke();
      last = [X, Y];
      points.forEach(([u, v], i) => {
        if (stars[i].classList.contains("dry") || Math.hypot(u - x, (v - y) * 0.8) > 14) return;
        stars[i].classList.add("dry");
        stars[i].setAttribute("aria-pressed", "true");
        if (++count === points.length) {
          stage.appendChild(threadElement([...points, points[0]], "heartline"));
          burst(50, 47, "#ffb796");
          done("Сердце на стекле", 1550);
        }
      });
    }
    trace(stage, wipe);
  }
  function threadElement(points, cls) {
    const div = document.createElement("div");
    div.innerHTML = thread(points, cls);
    return div.firstElementChild;
  }

  function suitcase({ stage, add, hint, done, burst }) {
    const bag = add("", 50, 71, "act-case", item(5));
    const captions = [
      Tea.husband(data) ? "Чашка из весеннего сада" : "Цветок из весеннего сада",
      "Ракушка с берега",
      "Осенний листок",
    ];
    const keepsakes = [0, 2, 4];
    let packed = 0;
    for (let i = 0; i < 3; i++) {
      const x = 18 + 32 * i,
        y = 18 + (i === 1 ? 6 : 0);
      const b = add(captions[i], x, y, "act-token", Tea.token(keepsakes[i]), pack);
      let pointer = null,
        moved = false;
      function pack() {
        if (b.disabled) return;
        b.disabled = true;
        b.classList.add("packed");
        place(b, 40 + i * 10, 74);
        bag.classList.remove("sway");
        void bag.offsetWidth;
        bag.classList.add("sway");
        burst(50, 63);
        rustle(385, 0.18, 0.2);
        if (++packed === 3) done("Все три сезона с нами.", 730);
        else hint(captions[i] + " уже в чемодане.");
      }
      b.onpointerdown = (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        pointer = e.pointerId;
        moved = false;
        b.setPointerCapture(pointer);
      };
      b.onpointermove = (e) => {
        if (e.pointerId !== pointer) return;
        const [u, v] = point(stage, e);
        if (!moved && Math.hypot(x - u, y - v) < 3) return;
        moved = true;
        b.classList.add("moving");
        place(b, u, v);
      };
      b.onpointerup = b.onpointercancel = (e) => {
        if (pointer !== e.pointerId) return;
        pointer = null;
        b.classList.remove("moving");
        const [u, v] = point(stage, e);
        if (moved && Math.abs(u - 50) < 27 && Math.abs(v - 71) < 27 && e.type !== "pointercancel") pack();
        else if (moved) place(b, x, y);
      };
      b.onclick = (e) => {
        if (!moved || !e.detail) pack();
      };
    }
  }

  function lights({ root, stage, add, hint, done, burst, later, events }) {
    // All five lanterns hang from one sagging cord, with smaller lamps in between.
    const wire = (x) => 37 - 0.005 * (x - 50) ** 2;
    const positions = [10, 30, 50, 70, 90].map((x) => [x, wire(x)]);
    const path = Array.from({ length: 61 }, (_, i) => [i * 2 - 10, wire(i * 2 - 10)]);
    stage.innerHTML = thread([[-220, -107], ...path, [320, -107]], "nightcord");
    const line = (current.garland = { answerAt: null });
    const beads = Array.from({ length: 21 }, (_, i) => {
      const x = i * 5;
      if (i % 4 === 2) return null;
      return add("", x, wire(x), "frost-bead", "");
    });
    let count = 0,
      timer;
    function stopHolding() {
      clearTimeout(timer);
    }
    events.signal.addEventListener("abort", stopHolding, { once: true });
    const lanterns = positions.map(([x, y], i) => {
      const el = add("Фонарь " + (i + 1), x, y, "act-lamp", item(6), () => ignite(i));
      el.setAttribute("aria-pressed", "false");
      el.style.setProperty("--swing", 3100 + ((i * 537) % 1100) + "ms");
      el.style.setProperty("--lag", -i * 0.8 + "s");
      el.oncontextmenu = (e) => e.preventDefault();
      return el;
    });
    function ignite(i) {
      const el = lanterns[i];
      if (el.classList.contains("lit")) return;
      el.classList.add("lit");
      el.setAttribute("aria-pressed", "true");
      for (const bead of beads.slice(i * 4, i * 4 + 5)) bead?.classList.add("lit");
      const [x, y] = positions[i];
      burst(x, y + 12, "#ffb54d");
      rustle(670 + i * 41, 0.16, 0.12);
      if (++count === lanterns.length) {
        stopHolding();
        done("Пусть в нашем доме всегда будет светло.", 950);
      }
    }
    function answer(i) {
      if (line.answerAt != null || count === lanterns.length) return;
      line.answerAt = performance.now();
      hint("Теперь моя очередь. Смотри…");
      root.classList.add("sharing-light");
      const rest = lanterns
        .map((_, j) => j)
        .filter((j) => !lanterns[j].classList.contains("lit"))
        .sort((a, b) => Math.abs(a - i) - Math.abs(b - i));
      rest.forEach((j, k) => later(() => ignite(j), 270 + k * 200));
    }
    trace(
      stage,
      (x, y, first) => {
        const hit = positions.findIndex(([u, v]) => Math.abs(x - u) < 10 && y > v - 5 && y < v + 30);
        if (hit < 0) {
          stopHolding();
          return;
        }
        ignite(hit);
        if (first && count < lanterns.length) {
          stopHolding();
          timer = setTimeout(() => answer(hit), 490);
        }
      },
      stopHolding,
    );
    stage.onlostpointercapture = stopHolding;
    window.addEventListener("blur", stopHolding, { signal: events.signal });
  }

  function unlock({ stage, add, hint, done, burst }) {
    const house = add("", 50, 30, "act-cabin", item(15));
    const key = add("Повернуть ключ", 50, 74, "act-key", item(7), () => {
      key.disabled = true;
      key.classList.add("turned");
      place(key, 50, 37);
      house.classList.add("lit");
      burst(50, 35);
      done("Мы дома.", 900);
    });
    key.disabled = true;
    const cover = add("Смахнуть снег", 50, 75, "act-drift", "", () => brush(1));
    const snow = document.createElement("canvas");
    snow.width = 180;
    snow.height = 76;
    cover.append(snow);
    const c = snow.getContext("2d");
    const seed = randomSeed(127);
    for (let i = 0; i < 90; i++) {
      const x = 10 + seed() * 160,
        y = 33 + 10 * Math.sin(x / 17) + seed() * 14;
      pixelOval(c, x, y, 14, 13, "#849ccc");
      pixelOval(c, x, y - 4, 14, 12, "#d8eaff");
      pixelOval(c, x, y - 8, 14, 8, "#fcfeff");
    }
    for (let j = 0; j < 100; j++) star(c, seed() * 180, seed() * 68, 1, "#ffffff");
    let progress = 0,
      last = null;
    function brush(a) {
      if (progress >= 4) return;
      progress += a;
      const f = clamp(progress / 4, 0, 1);
      cover.style.opacity = String(1 - f * 0.68);
      cover.style.transform = "translateX(" + Math.round(f * 42) + "%)";
      if (progress >= 4) {
        cover.hidden = true;
        key.disabled = false;
        key.focus({ preventScroll: true });
        burst(50, 72);
        hint("Коснитесь ключа, чтобы зажечь свет в доме.");
      }
    }
    trace(cover, (x, y, first) => {
      if (first) {
        last = x;
        return;
      }
      brush(Math.abs(x - last) / 13);
      last = x;
    });
  }
  return {
    start,
    close,
    get garland() {
      return current?.garland;
    },
    get active() {
      return !!current;
    },
  };
})();
