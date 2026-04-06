(() => {
  "use strict";

  /** @type {(sel: string) => HTMLElement} */
  const $ = (sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`Missing element: ${sel}`);
    return /** @type {HTMLElement} */ (el);
  };

  const stage = $("#stage");
  const toast = $("#toast");

  const hudLevel = $("#hudLevel");
  const hudScore = $("#hudScore");
  const hudCombo = $("#hudCombo");
  const hudTime = $("#hudTime");
  const hudNeed = $("#hudNeed");
  const hudHit = $("#hudHit");

  const btnPlay = /** @type {HTMLButtonElement} */ ($("#btnPlay"));
  const btnPause = /** @type {HTMLButtonElement} */ ($("#btnPause"));
  const btnReset = /** @type {HTMLButtonElement} */ ($("#btnReset"));
  const btnHow = /** @type {HTMLButtonElement} */ ($("#btnHow"));
  const btnSettings = /** @type {HTMLButtonElement} */ ($("#btnSettings"));
  const btnStartAt = /** @type {HTMLButtonElement} */ ($("#btnStartAt"));
  const btnContinue = /** @type {HTMLButtonElement} */ ($("#btnContinue"));

  const levelPicker = /** @type {HTMLInputElement} */ ($("#levelPicker"));
  const levelPickerValue = $("#levelPickerValue");
  const unlockedUntil = $("#unlockedUntil");

  const bestLevel = $("#bestLevel");
  const bestScore = $("#bestScore");
  const bestCombo = $("#bestCombo");
  const levelTip = $("#levelTip");

  const modalBackdrop = $("#modalBackdrop");
  const modalTitle = $("#modalTitle");
  const modalBody = $("#modalBody");
  const modalClose = /** @type {HTMLButtonElement} */ ($("#modalClose"));
  const modalOk = /** @type {HTMLButtonElement} */ ($("#modalOk"));

  const STORAGE_KEY = "tapdash100_v1";

  /** @typedef {{ unlockedUntil:number, bestLevel:number, bestScore:number, bestCombo:number, settings:{reducedMotion:boolean, sound:boolean, music:boolean, musicVolume:number} }} SaveState */

  /** @returns {SaveState} */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) throw new Error("empty");
      const data = /** @type {SaveState} */ (JSON.parse(raw));
      if (!data || typeof data !== "object") throw new Error("bad");
      return {
        unlockedUntil: clampInt(data.unlockedUntil ?? 1, 1, 100),
        bestLevel: clampInt(data.bestLevel ?? 1, 1, 100),
        bestScore: clampInt(data.bestScore ?? 0, 0, 99999999),
        bestCombo: clampInt(data.bestCombo ?? 0, 0, 99999),
        settings: {
          reducedMotion: !!data.settings?.reducedMotion,
          sound: data.settings?.sound !== false,
          music: data.settings?.music !== false,
          musicVolume: clamp(Number(data.settings?.musicVolume ?? 0.35), 0, 1),
        },
      };
    } catch {
      return { unlockedUntil: 1, bestLevel: 1, bestScore: 0, bestCombo: 0, settings: { reducedMotion: false, sound: true, music: true, musicVolume: 0.35 } };
    }
  }

  /** @param {SaveState} st */
  function saveState(st) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  }

  /** @param {number} v @param {number} a @param {number} b */
  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  /** @param {number} v @param {number} a @param {number} b */
  function clampInt(v, a, b) {
    return Math.trunc(clamp(Number.isFinite(v) ? v : a, a, b));
  }

  /** @param {number} a @param {number} b */
  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  /** @param {number} n */
  function fmt1(n) {
    return (Math.round(n * 10) / 10).toFixed(1);
  }

  /** @param {string} msg @param {"good"|"bad"|"info"|"warn"} kind */
  function showToast(msg, kind = "info") {
    toast.textContent = msg;
    toast.classList.add("show");
    toast.style.borderColor =
      kind === "good" ? "rgba(61,255,159,.40)" :
      kind === "bad" ? "rgba(255,77,109,.45)" :
      kind === "warn" ? "rgba(255,200,87,.45)" :
      "rgba(255,255,255,.14)";
    toast.style.background =
      kind === "good" ? "rgba(0,0,0,.26)" :
      kind === "bad" ? "rgba(0,0,0,.30)" :
      kind === "warn" ? "rgba(0,0,0,.28)" :
      "rgba(0,0,0,.26)";
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => toast.classList.remove("show"), 1300);
  }
  showToast._t = 0;

  /** @param {string} title @param {string} bodyHtml */
  function openModal(title, bodyHtml) {
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHtml;
    modalBackdrop.hidden = false;
    modalOk.focus();
  }
  function closeModal() {
    modalBackdrop.hidden = true;
    btnPlay.focus();
  }

  modalClose.addEventListener("click", closeModal);
  modalOk.addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  window.addEventListener("keydown", (e) => {
    if (!modalBackdrop.hidden && e.key === "Escape") closeModal();
  });

  btnHow.addEventListener("click", () => {
    openModal(
      "Как играть",
      `
        <div>
          <p><b>Цель:</b> успеть собрать нужное число <b>зелёных</b> целей до конца таймера.</p>
          <p><b>Опасно:</b> клики по <b>красным</b> ловушкам дают штраф и ломают комбо. На высоких уровнях появляются <b>двойники</b> (почти как цель) и <b>щит</b> (прощает одну ошибку).</p>
          <p><b>Управление:</b> мышь/тап по объектам. Пауза — кнопка «Пауза».</p>
          <p><b>Совет:</b> комбо сильно разгоняет очки — лучше пропустить сомнительный объект, чем сломать серию.</p>
          <p>Горячие клавиши: <span class="kbd">Space</span> — пауза/продолжить, <span class="kbd">Enter</span> — старт/рестарт уровня.</p>
        </div>
      `
    );
  });

  btnSettings.addEventListener("click", () => {
    const st = state;
    openModal(
      "Настройки",
      `
        <div style="display:grid; gap:10px;">
          <label style="display:flex; gap:10px; align-items:center;">
            <input id="setReduced" type="checkbox" ${st.settings.reducedMotion ? "checked" : ""} />
            <span>Меньше анимаций (приятнее на слабых ПК)</span>
          </label>
          <label style="display:flex; gap:10px; align-items:center;">
            <input id="setSound" type="checkbox" ${st.settings.sound ? "checked" : ""} />
            <span>Звук (простой синтез)</span>
          </label>
          <label style="display:flex; gap:10px; align-items:center;">
            <input id="setMusic" type="checkbox" ${st.settings.music ? "checked" : ""} />
            <span>Фоновая музыка (минимал-трек)</span>
          </label>
          <label style="display:flex; gap:10px; align-items:center;">
            <span style="min-width:112px;">Громкость</span>
            <input id="setMusicVol" type="range" min="0" max="1" step="0.05" value="${st.settings.musicVolume}" style="width:100%;" />
            <span class="kbd" id="setMusicVolVal">${Math.round(st.settings.musicVolume * 100)}%</span>
          </label>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn ghost" id="setTestSound">Проверить звук</button>
          </div>
          <div style="color:var(--muted); font-size:13px;">
            Настройки сохраняются в браузере.
          </div>
        </div>
      `
    );
    const reduced = /** @type {HTMLInputElement} */ (document.getElementById("setReduced"));
    const sound = /** @type {HTMLInputElement} */ (document.getElementById("setSound"));
    const music = /** @type {HTMLInputElement} */ (document.getElementById("setMusic"));
    const musicVol = /** @type {HTMLInputElement} */ (document.getElementById("setMusicVol"));
    const musicVolVal = document.getElementById("setMusicVolVal");
    const testSound = /** @type {HTMLButtonElement} */ (document.getElementById("setTestSound"));
    reduced.addEventListener("change", () => {
      state.settings.reducedMotion = reduced.checked;
      saveState(state);
      showToast(state.settings.reducedMotion ? "Анимации уменьшены" : "Анимации включены", "info");
    });
    sound.addEventListener("change", () => {
      state.settings.sound = sound.checked;
      saveState(state);
      showToast(state.settings.sound ? "Звук включён" : "Звук выключен", "info");
    });
    music.addEventListener("change", () => {
      state.settings.music = music.checked;
      saveState(state);
      if (state.settings.music) audio.startMusic();
      else audio.stopMusic();
      showToast(state.settings.music ? "Музыка включена" : "Музыка выключена", "info");
    });
    musicVol.addEventListener("input", () => {
      state.settings.musicVolume = clamp(Number(musicVol.value), 0, 1);
      if (musicVolVal) musicVolVal.textContent = `${Math.round(state.settings.musicVolume * 100)}%`;
      audio.setMusicVolume(state.settings.musicVolume);
      saveState(state);
    });
    testSound.addEventListener("click", () => {
      audio.ensureUnlocked();
      beep(660, 70, "sine");
      window.setTimeout(() => beep(880, 90, "sine"), 90);
    });
  });

  /** @type {SaveState} */
  let state = loadState();

  /** @typedef {{ level:number, score:number, combo:number, timeLeft:number, needHits:number, hitCount:number, running:boolean, paused:boolean, shield:number, misses:number, lastGoodAt:number, startedAt:number, tickHandle:number, spawnHandle:number, orbs:Map<string, HTMLElement> }} RunState */
  /** @type {RunState} */
  let run = {
    level: 1,
    score: 0,
    combo: 0,
    timeLeft: 0,
    needHits: 0,
    hitCount: 0,
    running: false,
    paused: false,
    shield: 0,
    misses: 0,
    lastGoodAt: 0,
    startedAt: 0,
    tickHandle: 0,
    spawnHandle: 0,
    orbs: new Map(),
  };

  /** @param {number} lvl */
  function levelConfig(lvl) {
    const L = clamp(lvl, 1, 100);
    const timeLimit = clamp(10.5 - L * 0.04, 6.5, 10.5);
    const needHits = clampInt(6 + Math.floor(L * 0.42), 6, 52);
    const spawnEveryMs = clampInt(950 - L * 6.1, 320, 950);
    const lifetimeMs = clampInt(1200 - L * 5.8, 420, 1200);
    const maxOrbs = clampInt(1 + Math.floor(L / 12), 1, 7);
    const trapChance = clamp(0.05 + L * 0.0055, 0.05, 0.62);
    const decoyChance = clamp(Math.max(0, (L - 18) * 0.008), 0, 0.55);
    const shieldChance = clamp(Math.max(0, (L - 32) * 0.004), 0, 0.22);
    const movingFrom = L >= 15;
    const moveChance = clamp(Math.max(0, (L - 14) * 0.01), 0, 0.65);
    const moveEveryMs = clampInt(680 - L * 3.2, 220, 680);
    const stagePadding = clampInt(30 - Math.floor(L / 12), 18, 30);
    const size = clampInt(58 - Math.floor(L / 10), 38, 58);
    const baseGood = 10 + Math.floor(L * 0.4);
    const trapPenalty = 18 + Math.floor(L * 0.55);
    const missPenalty = 6 + Math.floor(L * 0.22);
    const tip =
      L <= 5 ? "Лови зелёные. Не спеши кликать всё подряд." :
      L <= 14 ? "Появляется больше объектов. Держи комбо, но избегай красного." :
      L <= 25 ? "Некоторые объекты могут двигаться. Старайся кликать ближе к центру." :
      L <= 40 ? "Пошли двойники: голубой — часто ловушка. Лучше пропустить сомнительное." :
      L <= 60 ? "Сложно? Лови только 100% зелёные. Комбо важнее жадности." :
      L <= 80 ? "Высокая плотность. Смотри на цвет и не кликай в панике." :
      "Финал. Супер-плотно и быстро. Спокойствие = победа.";

    return {
      level: L,
      timeLimit,
      needHits,
      spawnEveryMs,
      lifetimeMs,
      maxOrbs,
      trapChance,
      decoyChance,
      shieldChance,
      movingFrom,
      moveChance,
      moveEveryMs,
      stagePadding,
      size,
      baseGood,
      trapPenalty,
      missPenalty,
      tip,
    };
  }

  function updateUI() {
    hudLevel.textContent = String(run.level);
    hudScore.textContent = String(run.score);
    hudCombo.textContent = String(run.combo);
    hudTime.textContent = fmt1(Math.max(0, run.timeLeft));
    hudNeed.textContent = String(run.needHits);
    hudHit.textContent = String(run.hitCount);

    unlockedUntil.textContent = String(state.unlockedUntil);
    levelPicker.max = String(state.unlockedUntil);
    if (Number(levelPicker.value) > state.unlockedUntil) {
      levelPicker.value = String(state.unlockedUntil);
      levelPickerValue.textContent = levelPicker.value;
    }

    bestLevel.textContent = String(state.bestLevel);
    bestScore.textContent = String(state.bestScore);
    bestCombo.textContent = String(state.bestCombo);
  }

  levelPicker.addEventListener("input", () => {
    levelPickerValue.textContent = levelPicker.value;
  });

  const audio = (() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    /** @type {AudioContext|null} */
    let ctx = null;
    /** @type {GainNode|null} */
    let master = null;
    /** @type {GainNode|null} */
    let musicGain = null;
    /** @type {OscillatorNode|null} */
    let musicOsc = null;
    /** @type {number} */
    let musicTimer = 0;
    let step = 0;

    function ensureCtx() {
      if (!AudioCtx) return null;
      if (ctx) return ctx;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.65;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = state.settings.musicVolume ?? 0.35;
      musicGain.connect(master);
      return ctx;
    }

    function ensureUnlocked() {
      const c = ensureCtx();
      if (!c) return;
      if (c.state === "suspended") c.resume().catch(() => {});
    }

    /** @param {number} v */
    function setMusicVolume(v) {
      const c = ensureCtx();
      if (!c || !musicGain) return;
      musicGain.gain.setValueAtTime(clamp(v, 0, 1), c.currentTime);
    }

    /** @param {number} freq @param {number} dur @param {"sine"|"square"|"triangle"|"sawtooth"} type @param {number} amp */
    function fx(freq, dur, type, amp) {
      if (!state.settings.sound) return;
      const c = ensureCtx();
      if (!c || !master) return;
      ensureUnlocked();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(master);
      const now = c.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur / 1000);
      osc.start(now);
      osc.stop(now + dur / 1000 + 0.02);
    }

    function stopMusic() {
      if (musicTimer) window.clearInterval(musicTimer);
      musicTimer = 0;
      if (musicOsc) {
        try { musicOsc.stop(); } catch {}
        musicOsc.disconnect();
        musicOsc = null;
      }
    }

    function startMusic() {
      if (!state.settings.music) return;
      const c = ensureCtx();
      if (!c || !musicGain) return;
      ensureUnlocked();
      if (musicTimer || musicOsc) return;

      musicOsc = c.createOscillator();
      musicOsc.type = "triangle";
      musicOsc.connect(musicGain);
      musicOsc.start();

      step = 0;
      const bpm = 106;
      const stepMs = Math.round((60_000 / bpm) / 2);
      const scale = [0, 3, 7, 10];
      const base = 196;
      musicTimer = window.setInterval(() => {
        if (!musicOsc) return;
        const lvl = run.running ? run.level : clampInt(state.unlockedUntil, 1, 100);
        const octave = lvl >= 70 ? 1 : 0;
        const note = scale[step % scale.length] + (step % 8 === 7 ? 12 : 0) + octave * 12;
        const f = base * Math.pow(2, note / 12);
        const now = c.currentTime;
        musicOsc.frequency.setTargetAtTime(f, now, 0.015);
        const target = clamp((state.settings.musicVolume ?? 0.35) * (run.running && !run.paused ? 1 : 0.65), 0, 1);
        musicGain.gain.setTargetAtTime(target, now, 0.03);
        step++;
      }, stepMs);
    }

    return { ensureUnlocked, fx, startMusic, stopMusic, setMusicVolume };
  })();

  /** @param {number} freq @param {number} dur @param {"sine"|"square"|"triangle"|"sawtooth"} type */
  function beep(freq, dur, type = "sine") {
    audio.fx(freq, dur, type, 0.05);
  }

  /** @param {"good"|"bad"|"decoy"|"shield"} kind @param {ReturnType<typeof levelConfig>} cfg */
  function spawnOrb(kind, cfg) {
    const id = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const orb = document.createElement("div");
    orb.className = `orb ${kind}`;
    orb.dataset.id = id;
    orb.dataset.kind = kind;
    orb.style.width = `${cfg.size}px`;
    orb.style.height = `${cfg.size}px`;

    const label = document.createElement("div");
    label.className = "orbText";
    label.textContent =
      kind === "good" ? "✓" :
      kind === "bad" ? "✕" :
      kind === "shield" ? "🛡" :
      "≈";
    orb.appendChild(label);

    const rect = stage.getBoundingClientRect();
    const pad = cfg.stagePadding;
    const x = rand(pad, rect.width - pad);
    const y = rand(pad, rect.height - pad);
    orb.style.left = `${x}px`;
    orb.style.top = `${y}px`;

    const bornAt = performance.now();
    orb.dataset.bornAt = String(bornAt);
    orb.dataset.expiresAt = String(bornAt + cfg.lifetimeMs);

    if (cfg.movingFrom && Math.random() < cfg.moveChance) {
      const moveTimer = window.setInterval(() => {
        if (!run.running || run.paused || !run.orbs.has(id)) {
          window.clearInterval(moveTimer);
          return;
        }
        const rect2 = stage.getBoundingClientRect();
        const nx = rand(pad, rect2.width - pad);
        const ny = rand(pad, rect2.height - pad);
        if (!state.settings.reducedMotion) {
          orb.animate(
            [{ transform: "translate(-50%,-50%)" }, { transform: "translate(-50%,-50%) scale(1.02)" }, { transform: "translate(-50%,-50%)" }],
            { duration: 140, easing: "ease-out" }
          );
        }
        orb.style.left = `${nx}px`;
        orb.style.top = `${ny}px`;
      }, cfg.moveEveryMs);
      orb.dataset.moveTimer = String(moveTimer);
    }

    orb.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      onOrbClick(id, cfg);
    });

    stage.appendChild(orb);
    run.orbs.set(id, orb);
  }

  /** @param {string} id @param {ReturnType<typeof levelConfig>} cfg */
  function removeOrb(id, cfg) {
    const orb = run.orbs.get(id);
    if (!orb) return;
    const moveTimer = Number(orb.dataset.moveTimer || 0);
    if (moveTimer) window.clearInterval(moveTimer);
    run.orbs.delete(id);
    if (!state.settings.reducedMotion) {
      orb.animate([{ opacity: 1 }, { opacity: 0, transform: "translate(-50%,-50%) scale(.96)" }], { duration: 110, easing: "ease-in" });
      window.setTimeout(() => orb.remove(), 105);
    } else {
      orb.remove();
    }
  }

  /** @param {ReturnType<typeof levelConfig>} cfg */
  function cleanupExpired(cfg) {
    const now = performance.now();
    for (const [id, orb] of run.orbs) {
      const exp = Number(orb.dataset.expiresAt || 0);
      if (exp && now >= exp) {
        const kind = orb.dataset.kind;
        if (kind === "good") {
          run.score = Math.max(0, run.score - cfg.missPenalty);
          run.combo = 0;
          run.misses += 1;
          beep(140, 70, "triangle");
          showToast(`Промах: -${cfg.missPenalty} и комбо сброшено`, "warn");
        }
        removeOrb(id, cfg);
      }
    }
  }

  /** @param {string} id @param {ReturnType<typeof levelConfig>} cfg */
  function onOrbClick(id, cfg) {
    if (!run.running || run.paused) return;
    const orb = run.orbs.get(id);
    if (!orb) return;

    const kind = orb.dataset.kind;
    if (kind === "shield") {
      run.shield = Math.min(1, run.shield + 1);
      beep(660, 70, "sine");
      showToast("Щит: следующая ошибка простится", "good");
      removeOrb(id, cfg);
      return;
    }

    if (kind === "good") {
      const now = performance.now();
      const comboWindowMs = 1150;
      if (now - run.lastGoodAt <= comboWindowMs) run.combo += 1;
      else run.combo = 1;
      run.lastGoodAt = now;

      const mult = 1 + Math.min(9, Math.floor(run.combo / 3)) * 0.35;
      const gain = Math.floor(cfg.baseGood * mult);
      run.score += gain;
      run.hitCount += 1;

      if (run.combo >= 6) beep(880, 55, "sine");
      else beep(520, 45, "sine");

      if (!state.settings.reducedMotion) {
        orb.animate(
          [{ transform: "translate(-50%,-50%) scale(1)" }, { transform: "translate(-50%,-50%) scale(1.07)" }],
          { duration: 90, easing: "ease-out" }
        );
      }
      removeOrb(id, cfg);
      updateUI();
      if (run.hitCount >= run.needHits) finishLevel(true);
      return;
    }

    if (run.shield > 0) {
      run.shield = 0;
      run.combo = 0;
      beep(300, 90, "triangle");
      showToast("Щит спас: ошибка отменена (комбо сброшено)", "info");
      removeOrb(id, cfg);
      updateUI();
      return;
    }

    run.combo = 0;
    run.score = Math.max(0, run.score - cfg.trapPenalty);
    run.misses += 1;
    beep(170, 110, "square");
    showToast(`Ловушка: -${cfg.trapPenalty}`, "bad");
    removeOrb(id, cfg);
    updateUI();
  }

  function clearStage() {
    for (const [id] of run.orbs) {
      const orb = run.orbs.get(id);
      if (!orb) continue;
      const moveTimer = Number(orb.dataset.moveTimer || 0);
      if (moveTimer) window.clearInterval(moveTimer);
      orb.remove();
    }
    run.orbs.clear();
  }

  /** @param {number} lvl */
  function startLevel(lvl) {
    const cfg = levelConfig(lvl);
    run.level = cfg.level;
    run.score = 0;
    run.combo = 0;
    run.needHits = cfg.needHits;
    run.hitCount = 0;
    run.timeLeft = cfg.timeLimit;
    run.running = true;
    run.paused = false;
    run.shield = 0;
    run.misses = 0;
    run.lastGoodAt = 0;
    run.startedAt = performance.now();

    clearStage();
    levelTip.textContent = cfg.tip;
    btnPlay.textContent = "Рестарт";
    btnPause.disabled = false;
    btnPause.textContent = "Пауза";
    updateUI();

    showToast(`Уровень ${cfg.level}: собери ${cfg.needHits} целей`, "info");
    audio.ensureUnlocked();
    audio.startMusic();

    window.clearInterval(run.tickHandle);
    window.clearInterval(run.spawnHandle);
    run.tickHandle = window.setInterval(() => {
      if (!run.running || run.paused) return;
      run.timeLeft -= 0.05;
      cleanupExpired(cfg);
      if (run.timeLeft <= 0) finishLevel(false);
      updateUI();
    }, 50);

    run.spawnHandle = window.setInterval(() => {
      if (!run.running || run.paused) return;
      if (run.orbs.size >= cfg.maxOrbs) return;

      const roll = Math.random();
      if (roll < cfg.shieldChance) { spawnOrb("shield", cfg); return; }
      if (roll < cfg.shieldChance + cfg.decoyChance) { spawnOrb("decoy", cfg); return; }
      if (roll < cfg.shieldChance + cfg.decoyChance + cfg.trapChance) { spawnOrb("bad", cfg); return; }
      spawnOrb("good", cfg);
    }, cfg.spawnEveryMs);
  }

  function pauseToggle() {
    if (!run.running) return;
    run.paused = !run.paused;
    btnPause.textContent = run.paused ? "Продолжить" : "Пауза";
    showToast(run.paused ? "Пауза" : "Продолжили", "info");
    audio.startMusic();
  }

  /** @param {boolean} win */
  function finishLevel(win) {
    if (!run.running) return;
    run.running = false;
    run.paused = false;
    btnPause.disabled = true;
    btnPause.textContent = "Пауза";

    window.clearInterval(run.tickHandle);
    window.clearInterval(run.spawnHandle);
    run.tickHandle = 0;
    run.spawnHandle = 0;

    const level = run.level;
    const score = run.score;
    const combo = run.combo;

    state.bestScore = Math.max(state.bestScore, score);
    state.bestCombo = Math.max(state.bestCombo, combo);
    if (win) state.bestLevel = Math.max(state.bestLevel, level);

    if (win) state.unlockedUntil = Math.max(state.unlockedUntil, Math.min(100, level + 1));
    saveState(state);

    window.setTimeout(() => clearStage(), state.settings.reducedMotion ? 0 : 120);
    updateUI();

    if (win) {
      beep(740, 90, "sine");
      beep(980, 110, "sine");
      showToast(`Победа! Уровень ${level} пройден`, "good");
      openModal(
        `Уровень ${level} пройден`,
        `
          <div style="display:grid; gap:10px;">
            <div><b>Очки:</b> <span class="kbd">${score}</span></div>
            <div><b>Комбо в конце:</b> <span class="kbd">${combo}x</span></div>
            <div><b>Точность:</b> <span class="kbd">${run.hitCount}</span> / <span class="kbd">${run.needHits}</span></div>
            <div style="color:var(--muted); font-size:13px;">
              Доступно уровней: ${state.unlockedUntil}/100
            </div>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:4px;">
              <button class="btn" id="mNext">Следующий</button>
              <button class="btn ghost" id="mAgain">Ещё раз</button>
              <button class="btn ghost" id="mMenu">В меню</button>
            </div>
          </div>
        `
      );
      wireWinModal(level);
    } else {
      beep(200, 130, "triangle");
      beep(160, 160, "triangle");
      showToast(`Время вышло. Уровень ${level} не пройден`, "bad");
      openModal(
        `Не успел на уровне ${level}`,
        `
          <div style="display:grid; gap:10px;">
            <div><b>Собрано:</b> <span class="kbd">${run.hitCount}</span> / <span class="kbd">${run.needHits}</span></div>
            <div><b>Очки:</b> <span class="kbd">${score}</span></div>
            <div><b>Ошибки:</b> <span class="kbd">${run.misses}</span></div>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:4px;">
              <button class="btn" id="mRetry">Повторить</button>
              <button class="btn ghost" id="mLower">Упростить (-1 уровень)</button>
              <button class="btn ghost" id="mMenu2">В меню</button>
            </div>
          </div>
        `
      );
      wireLoseModal(level);
    }
  }

  /** @param {number} level */
  function wireWinModal(level) {
    const mNext = /** @type {HTMLButtonElement} */ (document.getElementById("mNext"));
    const mAgain = /** @type {HTMLButtonElement} */ (document.getElementById("mAgain"));
    const mMenu = /** @type {HTMLButtonElement} */ (document.getElementById("mMenu"));
    mNext.addEventListener("click", () => { closeModal(); startLevel(Math.min(100, level + 1)); });
    mAgain.addEventListener("click", () => { closeModal(); startLevel(level); });
    mMenu.addEventListener("click", () => { closeModal(); showToast("Выбери уровень и жми старт", "info"); });
  }

  /** @param {number} level */
  function wireLoseModal(level) {
    const mRetry = /** @type {HTMLButtonElement} */ (document.getElementById("mRetry"));
    const mLower = /** @type {HTMLButtonElement} */ (document.getElementById("mLower"));
    const mMenu2 = /** @type {HTMLButtonElement} */ (document.getElementById("mMenu2"));
    mRetry.addEventListener("click", () => { closeModal(); startLevel(level); });
    mLower.addEventListener("click", () => { closeModal(); startLevel(Math.max(1, level - 1)); });
    mMenu2.addEventListener("click", () => { closeModal(); showToast("Ок. Можешь продолжить или выбрать уровень", "info"); });
  }

  btnPlay.addEventListener("click", () => {
    const lvl = run.running ? run.level : Number(levelPicker.value || "1");
    startLevel(lvl);
  });

  btnPause.addEventListener("click", pauseToggle);

  btnStartAt.addEventListener("click", () => {
    const lvl = Number(levelPicker.value || "1");
    startLevel(lvl);
  });

  btnContinue.addEventListener("click", () => {
    const lvl = clampInt(state.unlockedUntil, 1, 100);
    startLevel(lvl);
  });

  btnReset.addEventListener("click", () => {
    openModal(
      "Сброс прогресса",
      `
        <div style="display:grid; gap:10px;">
          <div>Это удалит разблокировку уровней и рекорды на этом устройстве.</div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn danger" id="mResetYes">Сбросить</button>
            <button class="btn ghost" id="mResetNo">Отмена</button>
          </div>
        </div>
      `
    );
    const yes = /** @type {HTMLButtonElement} */ (document.getElementById("mResetYes"));
    const no = /** @type {HTMLButtonElement} */ (document.getElementById("mResetNo"));
    yes.addEventListener("click", () => {
      state = { unlockedUntil: 1, bestLevel: 1, bestScore: 0, bestCombo: 0, settings: state.settings };
      saveState(state);
      levelPicker.value = "1";
      levelPickerValue.textContent = "1";
      updateUI();
      closeModal();
      showToast("Прогресс сброшен", "warn");
    });
    no.addEventListener("click", closeModal);
  });

  window.addEventListener("keydown", (e) => {
    if (!modalBackdrop.hidden) return;
    if (e.key === " ") {
      e.preventDefault();
      if (run.running) pauseToggle();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const lvl = run.running ? run.level : Number(levelPicker.value || "1");
      startLevel(lvl);
    }
  });

  stage.addEventListener("pointerdown", () => {
    if (!run.running || run.paused) return;
    if (run.level >= 45 && Math.random() < 0.05) {
      run.combo = 0;
      updateUI();
    }
  });

  updateUI();
  levelPicker.value = String(clampInt(state.unlockedUntil, 1, 100));
  levelPickerValue.textContent = levelPicker.value;
  levelTip.textContent = levelConfig(1).tip;
  showToast("Выбери уровень или жми «Играть»", "info");
})();

