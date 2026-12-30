"use strict";

// Interludes use the same actors, outfit and sound settings as the walk.
// An interlude owns exactly one continuation. Closing it cancels its timer.
const Director = (() => {
  const ease = (p) => {
    const x = clamp(p, 0, 1);
    return x * x * (3 - 2 * x);
  };
  // Each direction has six shared occasions and one personal dedication.
  // The recipient plays the game. The sender speaks and offers the gesture.
  const forWife = [
    [
      "Эти цветы для тебя. Улыбнёшься мне?",
      "Посидим ещё немного? Мне так хорошо с тобой.",
      "Подвинься ко мне поближе. Так дождь нас не достанет.",
      "Дай мне свои руки, я их согрею.",
    ],
    [
      "Спасибо за то, как ты умеешь меня слушать.",
      "Спасибо за минуты, когда можно просто молчать рядом.",
      "Дай я сегодня позабочусь о тебе.",
      "Спасибо, что ты рядом. Даже в самые холодные дни.",
    ],
    [
      "В день нашего никаха мы стали семьёй. Я до сих пор люблю произносить это вслух.",
      "Давай в каждую годовщину находить время для нас двоих.",
      "Хочу и дальше делить с тобой и ясные дни, и ненастье.",
      "С годовщиной нашего никаха. Пойдём домой?",
    ],
    [
      "Этот букет просто так. Для тебя.",
      "Пусть сегодня у нас будет вечер у моря.",
      "Может, вместо того чтобы бежать от дождя, чуть-чуть прогуляемся?",
      "А дома у меня для тебя ещё кое-что.",
    ],
    [
      "Так хочется передать тебе эти цветы из рук в руки.",
      "Смотрю на воду и думаю, как бы сейчас оказаться рядом с тобой.",
      "Представляю, как мы идём под одним зонтом.",
      "Когда увидимся, я долго не отпущу твою руку.",
    ],
    [
      "Какие цветы напомнят тебе обо мне?",
      "Если бы можно было сохранить одну минуту на двоих, какую бы мы выбрали?",
      "О чём мы будем вспоминать через много лет?",
      "Как назовём следующую главу нашей истории?",
    ],
    [
      "Любимая, эти цветы я выбирал с мыслями о тебе.",
      "С тобой даже минуты у моря пролетают слишком быстро.",
      "Пойдём медленнее. Я хочу послушать, как прошёл твой день.",
      "Люблю называть тебя своей женой.",
    ],
  ];
  const forHusband = [
    [
      "Я заварила нам чай. Посидишь со мной, пока он горячий?",
      "Я всё смотрю на тебя. А ты, кажется, на закат.",
      "Дай поправлю тебе шарф. Вот так, теперь не задувает.",
      "У тебя руки совсем холодные. Давай их сюда.",
    ],
    [
      "Сегодня чай с меня. Хочу сказать тебе спасибо.",
      "Спасибо, что рядом с тобой мне так спокойно.",
      "Ты держишь зонт, а я поправлю тебе шарф.",
      "Спасибо за всё, что ты делаешь для нас, даже когда я забываю это сказать.",
    ],
    [
      "С годовщиной нашего никаха, родной. Я так рада, что ты мой муж.",
      "Вот бы нам и через много лет так же сидеть вдвоём у воды.",
      "Мне нравится заботиться о тебе. Даже в такой мелочи, как этот шарф.",
      "В день нашего никаха мы стали семьёй. Я благодарна за это.",
    ],
    [
      "Я принесла нам чай. Угадай, что у меня ещё для тебя?",
      "Кажется, для свидания я выбрала хорошее место.",
      "Постой секундочку, у тебя шарф съехал.",
      "У меня есть способ согреть тебе руки. Проверим?",
    ],
    [
      "Я бы сейчас налила тебе чаю и слушала, как прошёл твой день.",
      "Скучаю по тому, как хорошо нам бывает молчать вдвоём.",
      "Как бы я хотела сейчас поправить твой шарф и пойти с тобой дальше.",
      "Мне не хватает твоих рук. Скорее бы снова взять тебя за руку.",
    ],
    [
      "Какая наша беседа за чаем тебе запомнилась больше всего?",
      "Что мы будем вспоминать, когда увидим такой закат?",
      "Как ты понимаешь, что я о тебе забочусь?",
      "С чего нам начать следующую главу?",
    ],
    [
      "Любимый, твой чай готов. Давай хоть немного побудем вдвоём.",
      "Я пригласила тебя на свидание. Вот сюда, к морю.",
      "Подожди, я тебе шарф поправлю. Теперь можно и дальше под дождём.",
      "Люблю называть тебя своим мужем.",
    ],
  ];
  const rain = [
    "Пойдём со мной под зонтом. Можно не спешить.",
    "Спасибо, что под твоим зонтом и мне нашлось место.",
    "Мне нравится, что мы идём по этой улице вместе.",
    "А давай ещё немного прогуляемся под зонтом?",
    "Скучаю по тебе. Сейчас бы нам под один зонт.",
    "Как ты понимаешь, что я о тебе забочусь?",
    "Мне так уютно с тобой под одним зонтом.",
  ];
  const personalLine = (story, ch) => [story.quality, "", story.gratitude, story.secret][ch] || "";
  function scene(story, ch) {
    const husband = story.to === "husband";
    const giver = husband ? 1 : 0;
    const gentle = !!story.gentle;
    const scarf = husband && story.seasonal !== false;
    const theme =
      Number.isInteger(story.theme) && story.theme >= 0 && story.theme <= 7 ? Math.min(story.theme, 6) : 0;
    const gesture = [
      husband ? "tea" : "bouquet",
      gentle ? "" : "lean",
      scarf ? "scarf" : "umbrella",
      "warm",
      gentle ? "" : "hug",
    ][ch];
    const duration = ch === 0 ? 2.45 : gesture === "scarf" ? 2.6 : 1.55;
    const line =
      ch === 4
        ? story.husband + " и " + story.wife
        : husband && ch === 2 && !scarf
          ? rain[theme]
          : (husband ? forHusband : forWife)[theme][ch];
    return { words: personalLine(story, ch) || line, gesture, duration, giver };
  }
  let cut = null,
    blooms = [0, 1, 2],
    pier = null,
    touch = null;
  const bloomKey = () => progressKey() + ".flowers";
  function reset() {
    cancel();
    blooms = [0, 1, 2];
    touch = null;
    if (!testing)
      try {
        if (!state.opened.has(0)) {
          localStorage.removeItem(bloomKey());
          return;
        }
        const b = JSON.parse(localStorage.getItem(bloomKey()));
        if (Array.isArray(b) && b.length === 3 && b.every((n) => Number.isInteger(n) && n >= 0 && n < 5))
          blooms = b;
      } catch {}
  }
  function choose(b) {
    blooms = b.slice(0, 3);
    if (!testing)
      try {
        localStorage.setItem(bloomKey(), JSON.stringify(blooms));
      } catch {}
  }
  function warmPier() {
    if (!pier) pier = pic("pier.webp");
    return pier;
  }
  function playerOff() {
    const a = $("sceneAudio");
    a.pause();
    a.removeAttribute("src");
    a.hidden = true;
  }
  function cancel() {
    if (!cut) return;
    clearTimeout(cut.timer);
    cut = null;
    playerOff();
    game.classList.remove("in-scene");
    $("sceneText").hidden = true;
    ambience();
    lastBackdrop = 0;
  }
  function finish() {
    if (!cut) return;
    const { after, focus } = cut;
    cancel();
    after();
    if (!panel.open && !cut && focus?.isConnected && !focus.closest("[hidden]"))
      focus.focus({ preventScroll: true });
  }
  function play(ch, after = () => {}, replay = false) {
    stop();
    if (panel.open) closePanel();
    cancel();
    const letter = ch === 4;
    const backdrop = letter
      ? scenes[world.width / world.height < 0.85 ? 6 : 5]
      : ch === 1
        ? warmPier()
        : scenes[ch];
    const direction = scene(data, ch);
    const { words } = direction;
    const voice = ch === 1 ? data.middleAudio : null;
    const current = (cut = {
      ch,
      direction,
      after,
      backdrop,
      focus: document.activeElement,
      timer: null,
      at: null,
    });
    lastBackdrop = 0;
    game.classList.add("in-scene");
    ambience();
    const shot = $("sceneShot");
    shot.hidden = !replay;
    shot.disabled = false;
    shot.querySelector("span").textContent = "Снимок";
    shot.onclick = () => snapshot(current, shot);
    const sheet = $("sceneText");
    sheet.setAttribute("aria-busy", "true");
    sheet.hidden = false;
    sheet.dataset.chapter = ch;
    sheet.classList.toggle("long", words.length > 88);
    $("sceneQuote").textContent = words;
    $("sceneQuote").scrollTop = 0;
    $("sceneBy").textContent = letter
      ? data.homeName || "Наш маленький мир"
      : data.to === "wife"
        ? "Твой " + data.husband
        : "Твоя " + data.wife;
    $("sceneNext").textContent = replay
      ? "Вернуться"
      : letter
        ? "На память"
        : ch === 1
          ? "В наш сад"
          : "Открыть открытку";
    $("sceneNext").onclick = finish;
    $("sceneNext").focus({ preventScroll: true });
    function begin() {
      if (cut !== current || current.at !== null) return;
      // Start both the gesture and its clock only after the first background
      // is ready. This matters when an album is reopened on another device.
      current.at = performance.now();
      draw(ctx, world.width, world.height, reduceMotion ? 1 : current.at / 1000, current.at);
      sheet.setAttribute("aria-busy", "false");
      const a = $("sceneAudio");
      if (voice) {
        a.hidden = false;
        a.src = voice;
        a.play().catch(() => {});
      }
      // Never interrupt the sender's words, including recordings blocked by autoplay.
      if (!replay && !personalLine(data, ch) && !voice && !reduceMotion) {
        const ms = letter ? 4300 : Math.min(6600, 3200 + words.length * 27);
        current.timer = setTimeout(() => {
          if (cut === current && !document.hidden) finish();
        }, ms);
      }
    }
    if (decodedScenes.has(backdrop)) begin();
    else
      backdrop.decode().then(begin, () => {
        if (cut !== current) return;
        current.backdrop = state.garden
          ? scenes[world.width / world.height < 0.88 ? 6 : 5]
          : scenes[state.chapter];
        shot.hidden = true;
        begin();
      });
  }
  function afterFind(id, skipped, openCard) {
    const ch = id >> 1;
    if (
      (id === 0 || id === 7 || (ch === 2 && remaining().length === 2)) &&
      (isTrial() || (!skipped && !reduceMotion) || personalLine(data, ch))
    ) {
      play(ch, openCard);
    } else openCard();
  }
  function sunset(after) {
    if (reduceMotion && !data.middleAudio) after();
    else play(1, after);
  }
  function end() {
    if (reduceMotion) Moments.end(data);
    else play(4, () => Moments.end(data));
  }
  let idleStart = 0,
    lastScene = -1;
  function ambient(sc, walking, x, y, size, now) {
    if (walking || lastScene !== sceneAt) {
      idleStart = now;
      lastScene = sceneAt;
    }
    touch = { x, y, size };
    const p = reduceMotion ? 1 : (now - sceneAt) / 1000;
    if (sc === 2) return { gesture: "umbrella", progress: walking || reduceMotion ? 1 : ease(p / 0.95) };
    if (walking) return {};
    if (sc === 0 && p < 1.6 && !reduceMotion) return { gesture: "reach", progress: ease(p / 1.35) };
    if (!reduceMotion && sc < 2) {
      const pause = ((now - idleStart) / 1000) % 23;
      if (sc === 0 && !data.gentle && pause > 3 && pause < 7)
        return { gesture: "petal", progress: (pause - 3) / 4 };
      const glance = pause - (sc === 0 ? 10 : 3);
      if (glance > 0 && glance < 3) return { gesture: "glance", progress: glance / 3 };
    }
    if (!Quiet.active && sc === 5 && Math.abs(state.pos - 0.5) < 0.055 && !data.gentle) {
      // They settle on the bench, look at the lit windows, meet each other's eyes, then lean in.
      const rest = (now - Math.max(idleStart, growAt)) / 1000;
      return { gesture: "lean", progress: reduceMotion ? 1 : ease((rest - 3.5) / 1.9) };
    }
    if (sc === 3 && !reduceMotion && p > 1) {
      const beat = (p - 1) % 12;
      if (beat < 3.6)
        return {
          gesture: "warm",
          giver: data.to === "husband" ? 1 : 0,
          progress: Math.min(ease(beat), ease(3.6 - beat)),
        };
    }
    return {};
  }
  function tap(x, y) {
    if (!touch || state.walking || Activities.active || cut || state.room) return false;
    if (Math.abs(x - touch.x) > touch.size * 0.44 || y < touch.y - touch.size || y > touch.y) return false;
    if (state.garden) {
      if (state.opened.size !== 8) return false;
      play(4, () => {}, true);
    } else play(state.chapter, () => {}, true);
    return true;
  }
  function particles(c, w, h, t, ch) {
    const n = ch === 2 ? 110 : 52;
    for (let i = 0; i < n; i++) {
      const [a, b, d, f] = dots[i];
      const scale = Math.max(1, h / 530);
      const speed = ch === 2 ? 0.86 : ch === 0 ? 0.077 : 0.105;
      const v = (b + t * speed * (0.45 + d)) % 1;
      const x = ((a + 0.995 + 0.038 * Math.sin(t * 0.85 + 31 * f) + (ch === 2 ? -0.106 * v : 0)) % 1) * w;
      const y = v * h;
      if (ch === 2) {
        line(c, x, y, x - 3 * scale, y + scale * (5 + 6 * f), "#ffe6d840", scale * 0.75);
        if (i % 5 === 0) ellipse(c, a * w, h * (0.78 + 0.21 * b), scale * (1 + 4 * v), scale * 0.63, "#ffc69479");
      } else if (ch === 0) {
        const r = scale * (0.8 + 1.6 * f);
        ellipse(c, x, y, r * (0.5 + Math.abs(Math.sin(t + f * 72))), r * 0.7, "#ffbfd2d9");
      } else if (ch === 3) ellipse(c, x, y, scale * (0.65 + d), scale * (0.65 + d), "#fff5e0cb");
      else if (ch === 4) {
        const q = Math.sin(t * 1.6 + f * 50);
        if (q > 0) star(c, x, y, q * scale * 2.9, "#ffe5ac");
      }
    }
  }
  function ocean(c, w, h, t, W, H, left, top, p) {
    const lx = left + W * 0.887;
    glow(c, lx, top + H * 0.25, H * (0.05 + 0.016 * Math.sin(t * 1.4)), "#ffdf96bf");
    for (const [a, b, d, f] of dots.slice(0, 56)) {
      const x = left + W * (0.5 + (a - 0.5) * (0.15 + b * 0.18)),
        y = top + H * (0.516 + 0.222 * b);
      const q = Math.sin(t * (1.9 + d) + f * 64);
      if (q > 0)
        rect(
          c,
          x + 4 * Math.sin(t * d + f * 120),
          y,
          q * H * (0.004 + d * 0.014),
          Math.max(1, H * 0.002),
          "#fff6aaaa",
        );
    }
    const shipX = w * (0.14 + 0.15 * p),
      shipY = top + H * (0.69 - 0.12 * p) + Math.sin(t * 2) * 2;
    drawItem(c, 3, shipX, shipY, Math.min(w * 0.116, h * 0.108) * (1 - 0.36 * p));
  }
  // Render at export resolution with a settled pose. The souvenir never includes
  // personal messages, the editor, voice controls or any uploaded media.
  async function snapshot(scene, button) {
    button.disabled = true;
    const status = button.querySelector("span");
    status.textContent = "Готовим…";
    const mobile = world.width < world.height;
    try {
      const chapter = scene.ch;
      const bg = chapter === 1 ? warmPier() : scenes[chapter === 4 ? (mobile ? 6 : 5) : chapter];
      await Promise.all([bg.decode(), document.fonts.ready]);
      if (scene !== cut) return;
      const image = document.createElement("canvas");
      const w = (image.width = mobile ? 1080 : 1600),
        h = (image.height = mobile ? 1920 : 900);
      const c = image.getContext("2d");
      draw(c, w, h, reduceMotion ? 1 : performance.now() / 1000, Math.max(performance.now(), scene.at + 4000));
      const dim = c.createLinearGradient(0, 0, 0, h * 0.37);
      dim.addColorStop(0, "#1e0e2cbd");
      dim.addColorStop(1, "#1e0e2c00");
      c.fillStyle = dim;
      c.fillRect(0, 0, w, h * 0.37);
      c.shadowColor = "#250f2b";
      c.shadowBlur = 12;
      c.shadowOffsetY = 3;
      c.textAlign = "center";
      c.fillStyle = "#fff3d4";
      const names = data.husband + " и " + data.wife;
      const max = w * 0.87;
      const size = mobile ? 84 : 78;
      c.font = "700 " + size + "px Lora,serif";
      const rows = c.measureText(names).width > max * 1.35 ? [data.husband + " и", data.wife] : [names];
      const scale = Math.min(1, max / Math.max(...rows.map((s) => c.measureText(s).width)));
      c.font = "700 " + Math.round(size * scale) + "px Lora,serif";
      rows.forEach((s, i) =>
        c.fillText(s, w / 2, h * 0.151 + (i - (rows.length - 1) / 2) * size * scale * 1.25, max),
      );
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      pixelHeart(c, w / 2, h * 0.195 + (rows.length - 1) * size * scale * 0.63, mobile ? 8 : 6, "#ff9b94");
      const blob = await new Promise((resolve) => image.toBlob(resolve));
      if (scene !== cut) return;
      if (!blob) throw Error();
      const save = document.createElement("a");
      save.download = (seasons[chapter] || "Вечер дома") + ".png";
      save.href = URL.createObjectURL(blob);
      document.body.append(save);
      save.click();
      save.remove();
      setTimeout(() => URL.revokeObjectURL(save.href), 30000);
      rustle(950, 0.18, 0.11);
      status.textContent = "Ещё кадр";
    } catch {
      if (scene === cut) status.textContent = "Повторить";
    } finally {
      if (scene === cut) button.disabled = false;
    }
  }
  function draw(c, w, h, t, now) {
    const { ch, at } = cut;
    if (at === null) return;
    const passed = (now - at) / 1000,
      p = reduceMotion ? 1 : ease(passed / 4.5);
    const portrait = w / h < 0.85;
    const summer = ch === 1,
      final = ch === 4;
    let bg = final ? scenes[portrait ? 6 : 5] : summer ? warmPier() : scenes[ch];
    if (!bg.naturalWidth) bg = cut.backdrop;
    c.save();
    c.fillStyle = "#262037";
    c.fillRect(0, 0, w, h);
    const zoom = final || summer ? 1.12 - 0.12 * p : 1 + 0.105 * p;
    const W = Math.max(w, Math.min(h * 1.78, w * (final && portrait ? 1.04 : 3.34))) * zoom,
      H = h * zoom;
    const atX = [0.274, 0.5, 0.75, 0.386, 0.5][ch];
    const left = clamp(w / 2 - W * atX, w - W, 0),
      top = -(H - h) * 0.68;
    if (bg.naturalWidth) c.drawImage(bg, left, top, W, H);
    const actorX = summer ? w * (portrait ? 0.42 : 0.4) : w * 0.5;
    const compactAudio = portrait && data.middleAudio && c === ctx && world.clientHeight < 680;
    const Y = top + H * [0.84, compactAudio ? 0.8 : 0.821, 0.794, 0.793, portrait ? 0.741 : 0.772][ch];
    const size =
      Math.min(w * (final ? 0.44 : 0.52), h * (final ? 0.349 : ch === 2 ? 0.312 : 0.383)) * (1 + 0.04 * (1 - p));
    if (summer) ocean(c, w, h, t, W, H, left, top, p);
    if (ch === 3) {
      const span = reduceMotion ? 0.5 : ((passed + 0.7) % 5) / 5;
      const sx = w * (0.8 - 0.48 * span),
        sy = h * (0.12 + 0.31 * span);
      if (span < 0.74) {
        line(c, sx, sy, sx + w * 0.091, sy - h * 0.057, "#ffe2ba77", 2);
        star(c, sx, sy, 6, "#fff9d8");
      }
    }
    if (final) {
      const light = reduceMotion ? 1 : ease(passed / 1.22);
      c.fillStyle = "rgba(13,9,47," + 0.49 * (1 - light) + ")";
      c.fillRect(0, 0, w, h);
      c.save();
      c.translate(left, top);
      Moments.garland(c, W, H, t, data, portrait, light);
      c.restore();
      glow(
        c,
        left + W * (portrait ? 0.83 : 0.87),
        top + H * (portrait ? 0.47 : 0.31),
        H * 0.2 * light + 0.1,
        "#fdb05360",
      );
      if (data.cat !== false) Companion.draw(c, actorX - size * 0.74, Y + 2, size, t, false, 1);
    }
    const { gesture, duration, giver } = cut.direction;
    const progress = reduceMotion ? 1 : ease(passed / duration);
    Couple.together(c, actorX, Y, size, data.look, 0, false, 1, t, {
      scene: final ? 5 : ch,
      seasonal: data.seasonal !== false,
      light: summer ? "sunset" : undefined,
      pose: summer || (final && data.gentle) ? "sit" : "idle",
      gesture,
      progress,
      giver,
      blooms,
    });
    particles(c, w, h, t, ch);
    c.restore();
  }
  document.addEventListener(
    "keydown",
    (ev) => {
      if (!cut || panel.open || !["Escape", "Space", "Enter"].includes(ev.code)) return;
      if (ev.code !== "Escape" && ev.target.closest("audio,#sceneShot,[data-sound]")) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (!ev.repeat) finish();
    },
    true,
  );
  return {
    reset,
    choose,
    warmPier,
    afterFind,
    scene,
    sunset,
    end,
    play,
    ambient,
    draw,
    cancel,
    tap,
    get active() {
      return !!cut;
    },
    get blooms() {
      return blooms;
    },
    get chapter() {
      return cut?.ch;
    },
  };
})();
