'use strict';
/* ============================ MusicEngine ================================
   Процедурная музыка: WebAudio-осцилляторы, аккордовые прогрессии,
   планировщик с lookahead. Темы: menu (медленный пэд), map (марш),
   battle (быстрый минор + барабаны). Старт — только из жеста пользователя:
   toggle()/start() из клика, либо первый жест, если музыка была включена
   в прошлый раз (mf_music=1). Всё в своём неймспейсе, ошибок наружу нет. */
window.MusicEngine = (function () {
  const MF_THEMES = {
    menu:   { bpm: 72,  lead: "triangle", padGain: 0.050, bassGain: 0.050, leadGain: 0.045,
              chords: [[45, 3], [41, 4], [48, 4], [43, 4]], drums: 0,
              melody: [4,-1,-1,7,-1,-1,9,-1, 7,-1,-1,4,-1,-1,-1,-1,
                       4,-1,-1,7,-1,-1,12,-1, 9,-1,7,-1,4,-1,-1,-1] },
    map:    { bpm: 96,  lead: "triangle", padGain: 0.035, bassGain: 0.065, leadGain: 0.050,
              chords: [[38, 3], [34, 4], [41, 4], [36, 4]], drums: 1,
              melody: [0,-1,3,-1,7,-1,3,-1, 5,-1,3,-1,0,-1,-1,-1,
                       0,-1,3,-1,7,-1,10,-1, 7,-1,5,-1,3,-1,-1,-1] },
    battle: { bpm: 132, lead: "square",   padGain: 0.022, bassGain: 0.075, leadGain: 0.032,
              chords: [[40, 3], [40, 3], [36, 4], [38, 4]], drums: 2,
              melody: [0,0,-1,3,0,-1,7,-1, 0,0,-1,3,10,-1,7,3,
                       0,0,-1,3,0,-1,7,-1, 12,-1,10,7,3,-1,0,-1] }
  };
  let mfCtx = null, mfMaster = null, mfFade = null, mfNoiseBuf = null;
  let mfTimer = null, mfStep = 0, mfNextTime = 0, mfPlaying = false;
  let mfEnabled = mfStoreGet("mf_music") === "1";
  let mfSfx = mfStoreGet("mf_sfx") !== "0"; /* по умолчанию вкл */
  let mfVol = parseFloat(mfStoreGet("mf_vol"));
  if (!(mfVol >= 0 && mfVol <= 1)) mfVol = 0.5;
  let mfTheme = mfStoreGet("mf_theme");
  if (!MF_THEMES[mfTheme]) mfTheme = "menu";
  let mfPendingTheme = null;

  const mfFreq = mfMidi => 440 * Math.pow(2, (mfMidi - 69) / 12);

  function mfEnsureCtx() {
    if (mfCtx) return true;
    try {
      const mfAC = window.AudioContext || window.webkitAudioContext;
      if (!mfAC) return false;
      mfCtx = new mfAC();
      mfFade = mfCtx.createGain(); mfFade.gain.value = 0;
      mfMaster = mfCtx.createGain(); mfMaster.gain.value = mfVol * 0.9;
      let mfTail = mfMaster;
      try {
        const mfComp = mfCtx.createDynamicsCompressor();
        mfMaster.connect(mfComp); mfTail = mfComp;
      } catch (e) {}
      mfFade.connect(mfMaster); mfTail.connect(mfCtx.destination);
      mfNoiseBuf = mfCtx.createBuffer(1, mfCtx.sampleRate * 0.5, mfCtx.sampleRate);
      const mfData = mfNoiseBuf.getChannelData(0);
      for (let mfI = 0; mfI < mfData.length; mfI++) mfData[mfI] = Math.random() * 2 - 1;
      return true;
    } catch (e) { mfCtx = null; return false; }
  }

  function mfTone(mfMidi, mfTime, mfDur, mfType, mfGain, mfAttack) {
    try {
      const mfOsc = mfCtx.createOscillator(), mfG = mfCtx.createGain();
      mfOsc.type = mfType; mfOsc.frequency.value = mfFreq(mfMidi);
      const mfA = Math.min(mfAttack || 0.01, mfDur / 2);
      mfG.gain.setValueAtTime(0.0001, mfTime);
      mfG.gain.exponentialRampToValueAtTime(Math.max(mfGain, 0.0002), mfTime + mfA);
      mfG.gain.exponentialRampToValueAtTime(0.0001, mfTime + mfDur);
      mfOsc.connect(mfG); mfG.connect(mfFade);
      mfOsc.start(mfTime); mfOsc.stop(mfTime + mfDur + 0.05);
    } catch (e) {}
  }
  function mfKick(mfTime, mfGain) {
    try {
      const mfOsc = mfCtx.createOscillator(), mfG = mfCtx.createGain();
      mfOsc.type = "sine";
      mfOsc.frequency.setValueAtTime(130, mfTime);
      mfOsc.frequency.exponentialRampToValueAtTime(42, mfTime + 0.11);
      mfG.gain.setValueAtTime(mfGain, mfTime);
      mfG.gain.exponentialRampToValueAtTime(0.0001, mfTime + 0.13);
      mfOsc.connect(mfG); mfG.connect(mfFade);
      mfOsc.start(mfTime); mfOsc.stop(mfTime + 0.16);
    } catch (e) {}
  }
  function mfHat(mfTime, mfGain) {
    try {
      const mfSrc = mfCtx.createBufferSource(); mfSrc.buffer = mfNoiseBuf;
      const mfF = mfCtx.createBiquadFilter(); mfF.type = "highpass"; mfF.frequency.value = 6500;
      const mfG = mfCtx.createGain();
      mfG.gain.setValueAtTime(mfGain, mfTime);
      mfG.gain.exponentialRampToValueAtTime(0.0001, mfTime + 0.05);
      mfSrc.connect(mfF); mfF.connect(mfG); mfG.connect(mfFade);
      mfSrc.start(mfTime); mfSrc.stop(mfTime + 0.07);
    } catch (e) {}
  }

  function mfScheduleStep(mfStepN, mfTime) {
    const mfTh = MF_THEMES[mfTheme];
    const mfStepDur = 60 / mfTh.bpm / 2; /* восьмые */
    const mfBar = Math.floor(mfStepN / 8) % 4, mfS = mfStepN % 8;
    const mfRoot = mfTh.chords[mfBar][0], mfThird = mfTh.chords[mfBar][1];
    if (mfS === 0) { /* пэд: тоника+терция+квинта на весь такт */
      [12, 12 + mfThird, 19].forEach(mfOff =>
        mfTone(mfRoot + mfOff, mfTime, mfStepDur * 8, "triangle", mfTh.padGain, 0.4));
    }
    if (mfTheme === "menu") {
      if (mfS === 0 || mfS === 4) mfTone(mfRoot, mfTime, mfStepDur * 3, "sine", mfTh.bassGain, 0.05);
    } else if (mfTheme === "map") {
      if (mfS % 2 === 0) mfTone(mfRoot + (mfS === 4 ? 7 : 0), mfTime, mfStepDur * 1.8, "triangle", mfTh.bassGain, 0.02);
    } else {
      mfTone(mfRoot + (mfS % 2 ? 12 : 0), mfTime, mfStepDur * 0.95, "sawtooth", mfTh.bassGain * 0.55, 0.01);
    }
    const mfDeg = mfTh.melody[mfStepN % 32];
    if (mfDeg >= 0)
      mfTone(mfRoot + 24 + mfDeg, mfTime, mfStepDur * (mfTheme === "menu" ? 3 : 1.7),
             mfTh.lead, mfTh.leadGain, 0.02);
    if (mfTh.drums >= 1 && (mfS === 0 || mfS === 4)) mfKick(mfTime, mfTh.drums === 2 ? 0.16 : 0.10);
    if (mfTh.drums === 2 && mfS === 6) mfKick(mfTime, 0.11);
    if (mfTh.drums >= 1 && mfS % 2 === 1) mfHat(mfTime, mfTh.drums === 2 ? 0.035 : 0.018);
  }

  function mfPump() {
    if (!mfPlaying || !mfCtx) return;
    try {
      while (mfNextTime < mfCtx.currentTime + 0.28) {
        if (mfPendingTheme && mfStep % 8 === 0) { mfTheme = mfPendingTheme; mfPendingTheme = null; }
        mfScheduleStep(mfStep, mfNextTime);
        mfNextTime += 60 / MF_THEMES[mfTheme].bpm / 2;
        mfStep++;
      }
    } catch (e) {}
  }
  function mfEmit() {
    try {
      window.dispatchEvent(new CustomEvent("mf:musicchange", {
        detail: { enabled: mfEnabled, playing: mfPlaying, theme: mfTheme, volume: mfVol, sfx: mfSfx }
      }));
    } catch (e) {}
  }

  const mfApi = {
    /* start() вызывать из жеста (клик/тап/клавиша), иначе браузер не даст звук */
    start() {
      if (!mfEnsureCtx()) return false;
      try { if (mfCtx.state === "suspended") mfCtx.resume(); } catch (e) {}
      if (mfPlaying) return true;
      mfPlaying = true; mfStep = 0;
      mfNextTime = mfCtx.currentTime + 0.06;
      try {
        mfFade.gain.cancelScheduledValues(mfCtx.currentTime);
        mfFade.gain.setTargetAtTime(1, mfCtx.currentTime, 0.25);
      } catch (e) {}
      mfPump();
      mfTimer = setInterval(mfPump, 90);
      mfEmit();
      return true;
    },
    stop() {
      mfPlaying = false;
      if (mfTimer) { clearInterval(mfTimer); mfTimer = null; }
      try { if (mfCtx && mfFade) mfFade.gain.setTargetAtTime(0, mfCtx.currentTime, 0.12); } catch (e) {}
      mfEmit();
    },
    toggle(mfForce) {
      mfEnabled = mfForce !== undefined ? !!mfForce : !mfEnabled;
      mfStoreSet("mf_music", mfEnabled ? "1" : "0");
      if (mfEnabled) mfApi.start(); else mfApi.stop();
      mfEmit();
      return mfEnabled;
    },
    setTheme(mfName) {
      if (!MF_THEMES[mfName]) return mfTheme;
      mfStoreSet("mf_theme", mfName);
      if (mfPlaying && mfName !== mfTheme) mfPendingTheme = mfName; /* со следующего такта */
      else mfTheme = mfName;
      mfEmit();
      return mfName;
    },
    setVolume(mfV) {
      mfV = Math.min(1, Math.max(0, parseFloat(mfV) || 0));
      mfVol = mfV;
      mfStoreSet("mf_vol", String(mfVol));
      try { if (mfMaster) mfMaster.gain.setTargetAtTime(mfVol * 0.9, mfCtx.currentTime, 0.05); } catch (e) {}
      mfEmit();
      return mfVol;
    },
    /* SFX — отдельная настройка mf_sfx. Существующий звук боя в game.js
       (sfxMuted/ef_mute) сам не трогает: родителю связать при желании. */
    setSfxEnabled(mfOn) {
      mfSfx = !!mfOn;
      mfStoreSet("mf_sfx", mfSfx ? "1" : "0");
      mfEmit();
      return mfSfx;
    },
    toggleSfx() { return mfApi.setSfxEnabled(!mfSfx); },
    sfxEnabled() { return mfSfx; },
    /* короткий UI-блип для нового кода; молчит при выключенных эффектах */
    blip(mfMidi) {
      if (!mfSfx || !mfEnsureCtx()) return false;
      try { if (mfCtx.state === "suspended") mfCtx.resume(); } catch (e) {}
      const mfWasFade = mfFade.gain.value;
      try { mfFade.gain.value = Math.max(mfWasFade, 0.9); } catch (e) {}
      mfTone(mfMidi || 76, mfCtx.currentTime + 0.01, 0.12, "sine", 0.08, 0.01);
      if (!mfPlaying) setTimeout(() => { try { mfFade.gain.value = mfWasFade; } catch (e) {} }, 200);
      return true;
    },
    get enabled() { return mfEnabled; },
    get playing() { return mfPlaying; },
    get theme() { return mfPendingTheme || mfTheme; },
    get volume() { return mfVol; },
    themes: Object.keys(MF_THEMES)
  };

  /* музыка была включена в прошлый раз -> стартуем по первому жесту */
  if (mfEnabled && typeof document !== "undefined") {
    const mfArm = () => {
      document.removeEventListener("pointerdown", mfArm);
      document.removeEventListener("keydown", mfArm);
      if (mfEnabled) mfApi.start();
    };
    try {
      document.addEventListener("pointerdown", mfArm);
      document.addEventListener("keydown", mfArm);
    } catch (e) {}
  }
  return mfApi;
})();

