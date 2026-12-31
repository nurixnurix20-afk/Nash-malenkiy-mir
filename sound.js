"use strict";

// No autoplay. Both the four original nature beds and the generated foley
// pass through the same gate, including on iOS where element.volume is ignored.
let sound = false;
const Soundscape = (() => {
  let context, output, bed, foley, texture;
  let current = null,
    loading = null,
    desired = -1;
  let duck = 0.48,
    recording = false,
    away = false;
  let fireTimer,
    suspendTimer,
    lastStep = -1,
    lastEffect = -1;
  const scenes = new Map();
  const levels = [0.93, 0.86, 0.65, 0.84, 0.67, 0.18];
  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  const audible = () =>
    sound && !document.hidden && !away && !recording && !document.querySelector("#replyRecord.live");

  function ramp(param, target, time) {
    // setTargetAtTime starts from the current level even on rapid switches.
    param.setTargetAtTime(target, context.currentTime, time);
  }

  function bus(destination, level) {
    const node = context.createGain();
    node.gain.value = level;
    node.connect(destination);
    return node;
  }

  const preference = "semya.mir.muted";
  let muted = false, native = null, attempt = 0;
  try { muted = localStorage.getItem(preference) === "yes"; } catch {}
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function session(type) {
    try {
      if (!navigator.audioSession) return false;
      if (navigator.audioSession.type !== type) navigator.audioSession.type = type;
      return navigator.audioSession.type === type;
    } catch { return false; }
  }
  // Old iOS versions use the media player for ambience so the ringer
  // switch does not silence it. Pause under speech when volume is fixed.
  function media(index) {
    if (!native) {
      native = new Audio();
      native.loop = true;
    }
    const id = ++attempt;
    if (!audible() || duck < 0.3) {
      native.pause();
      return;
    }
    const src = asset(Math.min(index, 3) + ".mp3");
    if (native.getAttribute("src") !== src) native.src = src;
    try { native.volume = levels[index] * duck; } catch {}
    if (native.paused) native.play().catch(() => {
      if (attempt !== id) return;
      sound = false;
      update();
    });
  }
  function initialize() {
    const Engine = window.AudioContext || window.webkitAudioContext;
    if (!Engine) return false;
    if (context && context.state !== "closed") return true;
    try {
      context = new Engine({ latencyHint: "interactive" });
      output = bus(context.destination, 0);
      bed = bus(output, duck);
      foley = bus(output, 0.76);
      texture = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = texture.getChannelData(0);
      for (let n = 0; n < samples.length; n++) samples[n] = random(-1, 1);
      return true;
    } catch {
      return false;
    }
  }

  function volume(level) {
    duck = Math.min(1, Math.max(0, level));
    if (native) media(desired);
    if (!context) return;
    ramp(bed.gain, duck, duck < 0.3 ? 0.042 : 0.24);
    ramp(foley.gain, duck < 0.3 ? 0.14 : 0.76, 0.08);
  }

  function retire(layer) {
    if (!layer) return;
    ramp(layer.gain.gain, 0, 0.19);
    layer.source.stop(context.currentTime + 1.24);
  }

  // Blend the outgoing tail into the first 0.38 s of each recording. The loop
  // then resumes immediately after that head, without a click or a silent gap.
  function stitch(buffer) {
    const count = Math.min(Math.floor(buffer.length / 4), Math.floor(buffer.sampleRate * 0.38));
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const row = buffer.getChannelData(ch);
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI) / (2 * count);
        const j = row.length - count + i;
        row[j] = row[j] * Math.cos(a) + row[i] * Math.sin(a);
      }
    }
    return { buffer, start: count / buffer.sampleRate };
  }

  async function change(index) {
    desired = index;
    const track = Math.min(index, 3);
    if (loading && loading.track !== track) {
      loading.abort.abort();
      loading = null;
    }
    if (current?.track === track) {
      ramp(current.gain.gain, levels[index], 0.22);
      return;
    }
    if (loading?.track === track) return;
    const request = { track, abort: new AbortController() };
    loading = request;
    try {
      let loop = scenes.get(track);
      if (!loop) {
        const src = asset(track + ".mp3");
        let bytes;
        if (src.startsWith("data:")) {
          // Single-file gifts run without a network or a fetch on file://.
          bytes = Uint8Array.from(atob(src.slice(src.indexOf(",") + 1)), (ch) => ch.charCodeAt(0)).buffer;
        } else {
          const response = await fetch(src, { signal: request.abort.signal });
          if (!response.ok) throw Error();
          bytes = await response.arrayBuffer();
        }
        loop = stitch(await context.decodeAudioData(bytes));
        if (request !== loading) return;
        if (scenes.size === 2) scenes.delete(scenes.keys().next().value);
        scenes.set(track, loop);
      }
      if (!audible() || request !== loading) return;
      const source = context.createBufferSource();
      const gain = bus(bed, 0);
      source.buffer = loop.buffer;
      source.loop = true;
      source.loopStart = loop.start;
      source.loopEnd = loop.buffer.duration;
      source.connect(gain);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
      };
      source.start(0, loop.start);
      ramp(gain.gain, levels[desired], 0.29);
      retire(current);
      current = { source, track, gain };
    } catch {
      // Keep navigation and local effects usable if a media file is unavailable.
      if (request === loading) {
        retire(current);
        current = null;
        media(desired);
      }
    } finally {
      if (request === loading) loading = null;
    }
  }

  // Short, non-pitched layers of filtered noise. No oscillators or melodies.
  function burst(type, from, to, attack, duration, level, delay = 0, width = 0.72) {
    if (!audible() || !context || context.state === "closed") return;
    const t = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = texture;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = width;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + duration);
    const gain = bus(foley, 0);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source.connect(filter).connect(gain);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    source.start(t, random(0, 0.4), duration);
  }

  function rustle(freq, length, level) {
    if (!audible() || !context || context.currentTime - lastEffect < 0.075) return;
    lastEffect = context.currentTime;
    burst(
      "bandpass",
      freq * random(1.09, 1.36),
      freq * 0.62,
      0.014,
      Math.min(0.56, Math.max(0.06, length)),
      Math.min(0.17, level * 0.74),
    );
  }

  function step(scene) {
    if (!audible() || !context || context.currentTime - lastStep < 0.245) return;
    lastStep = context.currentTime;
    const gain = random(0.68, 0.96);
    const pitch = random(0.91, 1.1);
    burst("lowpass", 285 * pitch, 100, 0.009, 0.105, 0.24 * gain);
    if (scene === 1) {
      // Heel on wooden planks, with an occasional short creak.
      burst("bandpass", 390 * pitch, 240, 0.007, 0.11, 0.12 * gain, 0.025, 2.2);
      if (Math.random() < 0.14) burst("bandpass", 530, 355, 0.05, 0.29, 0.09, 0.045, 4);
    } else if (scene === 3) {
      burst("bandpass", 3100 * pitch, 465, 0.032, 0.21, 0.062 * gain, 0.012);
      burst("lowpass", 1330, 430, 0.031, 0.18, 0.088 * gain, 0.075);
    } else if (scene === 2) {
      burst("bandpass", 2100 * pitch, 870, 0.014, 0.13, 0.06 * gain);
      burst("bandpass", 1450, 2750, 0.012, 0.095, 0.037 * gain, 0.052);
    } else {
      burst("bandpass", 1250 * pitch, 520, 0.032, 0.19, 0.066 * gain, 0.019);
    }
  }

  function paper() {
    if (!audible() || !context || context.currentTime - lastEffect < 0.08) return;
    lastEffect = context.currentTime;
    const freq = random(2100, 2810);
    burst("bandpass", 880, freq, 0.057, 0.24, 0.115);
    burst("bandpass", freq, 570, 0.024, 0.28, 0.085, 0.1);
    burst("lowpass", 790, 340, 0.011, 0.11, 0.09, 0.177);
  }

  function hearth() {
    clearTimeout(fireTimer);
    if (
      !audible() ||
      !state.active ||
      Director.active ||
      (!Quiet.room && (Quiet.active || !state.garden || state.opened.size !== 8))
    )
      return;
    fireTimer = setTimeout(
      () => {
        if (duck > 0.25 && !state.walking) {
          burst("lowpass", 1460, 370, 0.004, 0.1, 0.077);
          burst("bandpass", 2060, 820, 0.003, 0.062, 0.045, random(0.04, 0.23));
        }
        hearth();
      },
      state.room || Quiet.room ? random(380, 1720) : random(2100, 5800),
    );
  }

  function update() {
    for (const b of $$("[data-sound]")) {
      b.innerHTML =
        icon(sound ? "volume" : "mute") +
        (b.classList.contains("audio") ? "<span>Звук " + (sound ? "вкл." : "выкл.") + "</span>" : "");
      b.setAttribute("aria-pressed", String(sound));
    }
    const index = !state.active ? 0 :
      (Director.chapter ?? Quiet.track ?? (state.room ? 5 : state.garden ? 4 : state.chapter));
    if (ios && (context || native)) session(audible() ? "playback" : "auto");
    if (native) {
      desired = index;
      media(index);
    }
    if (!context) return;
    clearTimeout(suspendTimer);
    hearth();
    if (!audible()) {
      ramp(output.gain, 0, 0.016);
      if (loading) {
        loading.abort.abort();
        loading = null;
      }
      suspendTimer = setTimeout(() => {
        if (!audible() && context.state === "running") context.suspend().catch(() => {});
      }, 110);
      return;
    }
    if (context.state !== "running") context.resume().catch(() => {});
    ramp(output.gain, 1, 0.085);
    if (!native) change(index);
  }

  function enable() {
    const playback = ios && session("playback");
    if (!initialize() || (ios && !playback)) native ??= new Audio();
    sound = true;
    update();
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-sound]")) {
      muted = sound;
      try { localStorage.setItem(preference, muted ? "yes" : "no"); } catch {}
      if (!sound) enable();
      else {
        sound = false;
        update();
      }
      return;
    }
    if (muted || !e.isTrusted) return;
    if (sound) {
      if (audible() && (context?.state === "interrupted" || context?.state === "suspended" || native?.paused)) update();
      return;
    }
    const play = e.target.closest("[data-trial],#openSeal,#intoGame,#tour,.season,#roomTour,#quietTour,#starsTour,#startGame");
    if (play && (!window.Shop?.locked || play.matches("[data-trial]"))) enable();
  }, true);
  document.addEventListener(
    "play",
    (e) => {
      if (e.target.tagName === "AUDIO") volume(0.08);
    },
    true,
  );
  for (const event of ["pause", "ended", "error"]) {
    document.addEventListener(
      event,
      (e) => {
        if (e.target.tagName === "AUDIO" && !$$("audio").some((el) => !el.paused && !el.ended)) volume(0.48);
      },
      true,
    );
  }
  window.addEventListener("pagehide", () => {
    away = true;
    update();
  });
  window.addEventListener("pageshow", () => {
    away = false;
    if (context) update();
  });
  // Prevent the ambience from leaking into a recording through speakers.
  for (const recordButton of $$("#record,#recordFinal,#recordIntro,#recordMiddle"))
    new MutationObserver(() => {
      recording = !!document.querySelector("#record.live,#recordFinal.live,#recordIntro.live,#recordMiddle.live");
      if (context) update();
    }).observe(recordButton, { attributes: true, attributeFilter: ["class"] });

  return {
    update,
    rustle,
    step,
    paper,
    volume,
    get level() {
      return duck;
    },
  };
})();

function ambience() {
  Soundscape.update();
}
function duckVoice(playing) {
  Soundscape.volume(playing ? 0.08 : 0.48);
}
function rustle(freq = 450, time = 0.13, level = 0.22) {
  Soundscape.rustle(freq, time, level);
}
function stepSound(scene) {
  Soundscape.step(scene);
}
function paperSound() {
  Soundscape.paper();
}
