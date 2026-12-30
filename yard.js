"use strict";

// Keep the new object and both faces in frame until the first step.
const Yard = (() => {
  let active = false,
    focus,
    started = 0,
    pinned = false;
  const sit = $("sitSwing"),
    layer = $("yardView");
  function enter(garden, latest) {
    focus = garden ? latest : undefined;
    pinned = garden && latest !== undefined && state.opened.size < 8;
    sit.hidden = true;
    return follow(state.pos, 0);
  }
  function follow(x, dir) {
    if (dir) pinned = false;
    if (!pinned) return x;
    const target = gardenObjects[focus][0];
    return lerp(x, target, focus === 3 ? 0.55 : 0.48);
  }
  function gaze(now) {
    if (reduceMotion || focus === undefined) return 0;
    const age = (now - growAt) / 1000;
    const atObject = gardenObjects[focus][0] - state.pos;
    const ease = (u) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u, 0, 1));
    if (age < 3) return Math.sign(atObject) * ease((age - 0.12) / 0.55) * ease((2.72 - age) / 0.72);
    const visit = Math.floor(age / 14);
    const phase = age - visit * 14;
    if (visit === 0 || phase > 2.1 || state.opened.size === 8) return 0;
    const known = [...state.opened];
    const u = gardenObjects[known[(visit - 1) % known.length]][0];
    return Math.sign(u - state.pos) * ease(phase / 0.6) * ease((2.1 - phase) / 0.65);
  }
  function mark(x, y, w, h) {
    const ratio = x / w;
    sit.hidden = ratio < 0.08 || ratio > 0.92;
    if (sit.hidden) return;
    const border = 57 / world.clientWidth;
    sit.style.left = 100 * clamp(ratio, border, 1 - border) + "%";
    sit.style.top = 100 * clamp(y / h - 28 / world.clientHeight, 0.29, 0.66) + "%";
  }
  function open() {
    if (gameBlocked() || !state.garden || !state.opened.has(3)) return;
    stop();
    active = true;
    started = performance.now();
    game.classList.add("swinging");
    layer.hidden = false;
    $("yardBack").focus({ preventScroll: true });
    lastBackdrop = 0;
    rustle(460, 0.5, 0.08);
  }
  function close() {
    if (!active) return;
    active = false;
    layer.hidden = true;
    game.classList.remove("swinging");
    pendingBackdrop = null;
    worldLoad.hidden = true;
    lastBackdrop = 0;
    if (!sit.hidden) sit.focus({ preventScroll: true });
  }
  function frame(c, t) {
    if (!decodedScenes.has(scenes[4])) return waitForBackdrop(scenes[4]);
    if (pendingBackdrop) {
      started = performance.now();
      worldLoad.hidden = true;
      pendingBackdrop = null;
    }
    const age = (performance.now() - started) / 1000;
    Garden.porch(
      c,
      scenes[4],
      t,
      (ctx, x, y, size) => {
        Couple.together(ctx, x, y, size, data.look, 0, false, 1, t, {
          scene: 4,
          pose: "sit",
          noBench: true,
          seasonal: data.seasonal !== false,
          gesture: data.gentle ? "" : "lean",
          progress: reduceMotion ? 1 : clamp(age / 1.5, 0, 1),
          motion: !reduceMotion,
        });
      },
      data.garden,
      age,
    );
  }
  sit.onclick = open;
  $("yardBack").onclick = close;
  $("summerAgain").onclick = () =>
    memory(3, true, () => {
      closePanel();
      $("summerAgain").focus({ preventScroll: true });
    });
  return {
    enter,
    follow,
    gaze,
    mark,
    open,
    close,
    frame,
    get active() {
      return active;
    },
  };
})();
