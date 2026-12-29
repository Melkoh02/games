const PREP_SECONDS = 5;
const FLASH_MS = 500;

// How far the screen faces the floor (-1) or the ceiling (1); 0 is upright.
const TILT_TRIGGER = 0.6;
const TILT_NEUTRAL = 0.34;

// Phones and tablets tilt; computers use the keyboard.
const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;

const state = {
  lang: loadLanguage(),
  selectedCategory: "people",
  roundDuration: 60,
  soundEnabled: true,
  tiltEnabled: true,
  phase: "setup", // setup | countdown | play | results
  deck: [],
  deckIndex: 0,
  currentWord: "",
  history: [],
  score: 0,
  prepLeft: PREP_SECONDS,
  timeLeft: 60,
  prepTimerId: null,
  roundTimerId: null,
  flashTimerId: null,
  tiltLocked: false,
  actionLocked: false,
  audioCtx: null
};

const screens = {
  setup: document.getElementById("screen-setup"),
  countdown: document.getElementById("screen-countdown"),
  play: document.getElementById("screen-play"),
  results: document.getElementById("screen-results")
};

const els = {
  langSelect: document.getElementById("lang-select"),
  categoryGrid: document.getElementById("category-grid"),
  durationButtons: document.querySelectorAll("[data-duration]"),
  toggleTilt: document.getElementById("toggle-tilt"),
  btnSound: document.getElementById("btn-sound"),
  btnStart: document.getElementById("btn-start"),
  btnCancelCountdown: document.getElementById("btn-cancel-countdown"),
  countdownNumber: document.getElementById("countdown-number"),
  timerDisplay: document.getElementById("timer-display"),
  timeFill: document.getElementById("time-fill"),
  scoreDisplay: document.getElementById("score-display"),
  wordArea: document.getElementById("word-area"),
  word: document.getElementById("word"),
  flashCorrect: document.getElementById("flash-correct"),
  flashPass: document.getElementById("flash-pass"),
  btnPass: document.getElementById("btn-pass"),
  btnCorrect: document.getElementById("btn-correct"),
  btnEndRound: document.getElementById("btn-end-round"),
  resultsCategory: document.getElementById("results-category"),
  resultsHeading: document.getElementById("results-heading"),
  resultsScore: document.getElementById("results-score"),
  resultsList: document.getElementById("results-list"),
  btnPlayAgain: document.getElementById("btn-play-again"),
  btnChangeCategory: document.getElementById("btn-change-category")
};

function t(key) {
  const strings = UI_STRINGS[state.lang] || UI_STRINGS.en;
  return strings[key] || UI_STRINGS.en[key] || key;
}

function getCategoryLabel(categoryKey) {
  const category = CATEGORIES[categoryKey];
  return category.labels[state.lang] || category.labels.en;
}

function getCategoryWords(categoryKey) {
  const category = CATEGORIES[categoryKey];
  return category.words[state.lang] || category.words.en;
}

function renderCategories() {
  els.categoryGrid.replaceChildren(
    ...Object.keys(CATEGORIES).map((key) => {
      const btn = document.createElement("button");
      btn.className = "deck";
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(key === state.selectedCategory));

      const name = document.createElement("span");
      name.className = "deck-name";
      name.textContent = getCategoryLabel(key);

      const sample = document.createElement("span");
      sample.className = "deck-sample";
      sample.textContent = getCategoryWords(key).slice(0, 2).join(" / ");

      btn.append(name, sample);
      btn.addEventListener("click", () => {
        state.selectedCategory = key;
        els.categoryGrid.querySelectorAll(".deck").forEach((deck) => {
          deck.setAttribute("aria-pressed", String(deck === btn));
        });
      });
      return btn;
    })
  );
}

function renderSoundButton() {
  els.btnSound.classList.toggle("is-muted", !state.soundEnabled);
  els.btnSound.setAttribute("aria-label", state.soundEnabled ? t("soundOn") : t("soundOff"));
}

function applyLanguage(code) {
  state.lang = code;
  translatePage(UI_STRINGS, code);
  renderSoundButton();
  renderCategories();
}

function showScreen(name) {
  state.phase = name;
  Object.entries(screens).forEach(([key, el]) => {
    el.hidden = key !== name;
  });
}

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function ensureAudioContext() {
  if (!state.soundEnabled) return null;
  if (!state.audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      state.audioCtx = new AudioContextClass();
    }
  }
  if (state.audioCtx && state.audioCtx.state === "suspended") {
    state.audioCtx.resume().catch(() => {});
  }
  return state.audioCtx;
}

function playTone(freq, duration = 0.12, type = "sine", gainVal = 0.18) {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);

  gain.gain.setValueAtTime(gainVal, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function playBeep(kind) {
  if (!state.soundEnabled) return;
  if (kind === "tick") playTone(520, 0.08, "sine", 0.14);
  if (kind === "go") playTone(880, 0.22, "triangle", 0.2);
  if (kind === "correct") {
    playTone(587, 0.09, "triangle", 0.18);
    setTimeout(() => playTone(880, 0.14, "triangle", 0.2), 70);
  }
  if (kind === "pass") playTone(290, 0.15, "sawtooth", 0.12);
  if (kind === "end") {
    playTone(440, 0.14, "triangle", 0.18);
    setTimeout(() => playTone(330, 0.28, "triangle", 0.18), 140);
  }
}

async function requestTiltPermissionIfNeeded() {
  if (!state.tiltEnabled || !isTouchDevice) return;
  if (
    typeof DeviceOrientationEvent !== "undefined" &&
    typeof DeviceOrientationEvent.requestPermission === "function"
  ) {
    try {
      const response = await DeviceOrientationEvent.requestPermission();
      if (response !== "granted") {
        state.tiltEnabled = false;
        els.toggleTilt.checked = false;
      }
    } catch {
      // Ignore if permission request is blocked or unsupported
    }
  }
}

function clearTimers() {
  clearInterval(state.prepTimerId);
  clearInterval(state.roundTimerId);
  clearTimeout(state.flashTimerId);
  state.prepTimerId = null;
  state.roundTimerId = null;
  state.flashTimerId = null;
}

function startCountdown() {
  clearTimers();
  ensureAudioContext();
  requestTiltPermissionIfNeeded();

  state.prepLeft = PREP_SECONDS;
  els.countdownNumber.textContent = state.prepLeft;
  showScreen("countdown");
  playBeep("tick");

  state.prepTimerId = setInterval(() => {
    state.prepLeft -= 1;
    if (state.prepLeft > 0) {
      els.countdownNumber.textContent = state.prepLeft;
      playBeep("tick");
    } else {
      clearInterval(state.prepTimerId);
      state.prepTimerId = null;
      beginRound();
    }
  }, 1000);
}

function beginRound() {
  clearTimers();
  state.deck = shuffle(getCategoryWords(state.selectedCategory));
  state.deckIndex = 0;
  state.history = [];
  state.score = 0;
  state.timeLeft = state.roundDuration;
  // Locked until the phone is upright, so raising it doesn't count as an answer
  state.tiltLocked = true;
  state.actionLocked = false;

  hideFlash();
  els.timeFill.classList.remove("is-running");
  els.scoreDisplay.textContent = "0";
  updateTimerUI();

  showScreen("play");
  nextWord();
  playBeep("go");

  if (state.roundDuration > 0) {
    els.timeFill.classList.add("is-running");
    state.roundTimerId = setInterval(() => {
      state.timeLeft -= 1;
      updateTimerUI();
      if (state.timeLeft <= 5 && state.timeLeft > 0) {
        playBeep("tick");
      }
      if (state.timeLeft <= 0) {
        finishRound();
      }
    }, 1000);
  }
}

function updateTimerUI() {
  const timed = state.roundDuration > 0;
  els.timerDisplay.textContent = timed ? Math.max(0, state.timeLeft) : t("noLimit");
  els.timerDisplay.classList.toggle("is-text", !timed);
  els.timeFill.style.width = timed ? `${(state.timeLeft / state.roundDuration) * 100}%` : "100%";
}

// Break a word into the given number of lines, keeping the longest line short.
function splitIntoLines(parts, lineCount) {
  if (lineCount === 1) return [parts.join("").trim()];
  let best = null;
  for (let i = 1; i <= parts.length - lineCount + 1; i += 1) {
    const lines = [parts.slice(0, i).join("").trim(), ...splitIntoLines(parts.slice(i), lineCount - 1)];
    const longest = Math.max(...lines.map((line) => line.length));
    if (!best || longest < best.longest) best = { lines, longest };
  }
  return best.lines;
}

// Use whichever line count (up to three) lets the word be drawn largest.
function fitWord() {
  const parts = state.currentWord.match(/[^\s・·]+[\s・·]*/g);
  const { word, wordArea } = els;
  let best = null;
  for (let lineCount = 1; lineCount <= Math.min(3, parts.length); lineCount += 1) {
    const lines = splitIntoLines(parts, lineCount);
    const longest = Math.max(...lines.map((line) => line.length));
    const text = lines.join("\n");
    const stretch = longest <= 6 ? "125%" : longest <= 10 ? "100%" : "80%";
    word.textContent = text;
    word.style.fontStretch = stretch;
    word.style.fontSize = "100px";
    const scale = Math.min(wordArea.clientWidth / word.offsetWidth, wordArea.clientHeight / word.offsetHeight);
    if (!best || scale > best.scale) best = { text, stretch, scale };
  }
  word.textContent = best.text;
  word.style.fontStretch = best.stretch;
  word.style.fontSize = `${Math.floor(best.scale * 96)}px`;
}

function nextWord() {
  if (state.deckIndex >= state.deck.length) {
    state.deck = shuffle(getCategoryWords(state.selectedCategory));
    state.deckIndex = 0;
  }
  state.currentWord = state.deck[state.deckIndex];
  state.deckIndex += 1;
  fitWord();
}

function handleAnswer(correct) {
  if (state.phase !== "play" || state.actionLocked) return;

  state.actionLocked = true;
  state.history.push({ word: state.currentWord, correct });

  if (correct) {
    state.score += 1;
    els.scoreDisplay.textContent = String(state.score);
  }

  playBeep(correct ? "correct" : "pass");
  (correct ? els.flashCorrect : els.flashPass).hidden = false;

  state.flashTimerId = setTimeout(() => {
    hideFlash();
    nextWord();
    state.actionLocked = false;
  }, FLASH_MS);
}

function hideFlash() {
  els.flashCorrect.hidden = true;
  els.flashPass.hidden = true;
}

function finishRound() {
  clearTimers();
  playBeep("end");

  const expired = state.roundDuration > 0 && state.timeLeft <= 0;
  els.resultsHeading.textContent = expired ? t("timesUp") : t("roundComplete");
  els.resultsCategory.textContent = getCategoryLabel(state.selectedCategory);
  els.resultsScore.textContent = String(state.score);
  els.resultsList.replaceChildren(...state.history.map(createResultItem));

  if (state.history.length === 0) {
    const empty = document.createElement("li");
    empty.className = "results-item";
    empty.textContent = t("noWords");
    els.resultsList.append(empty);
  }

  showScreen("results");
}

function createResultItem({ word, correct }) {
  const li = document.createElement("li");
  li.className = `results-item${correct ? " is-correct" : ""}`;

  const wordSpan = document.createElement("span");
  wordSpan.textContent = word;

  const verdict = document.createElement("span");
  verdict.className = "results-verdict";
  const flash = correct ? els.flashCorrect : els.flashPass;
  verdict.append(correct ? t("gotItBadge") : t("passedBadge"), flash.querySelector(".mark").cloneNode(true));

  li.append(wordSpan, verdict);
  return li;
}

function handleOrientation({ beta, gamma }) {
  if (state.phase !== "play" || !state.tiltEnabled || !isTouchDevice) return;
  if (beta === null || gamma === null) return;

  // Works however the phone is turned, because it only looks at where the screen faces
  const toRadians = Math.PI / 180;
  const facing = Math.cos(beta * toRadians) * Math.cos(gamma * toRadians);

  if (state.tiltLocked) {
    if (Math.abs(facing) <= TILT_NEUTRAL) state.tiltLocked = false;
  } else if (Math.abs(facing) >= TILT_TRIGGER) {
    state.tiltLocked = true;
    handleAnswer(facing < 0);
  }
}

// Event Listeners
els.durationButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.roundDuration = Number(button.dataset.duration);
    els.durationButtons.forEach((other) => {
      other.setAttribute("aria-pressed", String(other === button));
    });
  });
});

els.toggleTilt.addEventListener("change", () => {
  state.tiltEnabled = els.toggleTilt.checked;
});

els.btnSound.addEventListener("click", () => {
  state.soundEnabled = !state.soundEnabled;
  renderSoundButton();
});

els.btnStart.addEventListener("click", startCountdown);
els.btnCancelCountdown.addEventListener("click", () => {
  clearTimers();
  showScreen("setup");
});

els.btnPass.addEventListener("click", () => handleAnswer(false));
els.btnCorrect.addEventListener("click", () => handleAnswer(true));
els.btnEndRound.addEventListener("click", finishRound);

els.btnPlayAgain.addEventListener("click", startCountdown);
els.btnChangeCategory.addEventListener("click", () => showScreen("setup"));

window.addEventListener("deviceorientation", handleOrientation);
window.addEventListener("resize", () => {
  if (state.phase === "play") fitWord();
});
document.fonts?.addEventListener("loadingdone", () => {
  if (state.phase === "play") fitWord();
});
window.addEventListener("keydown", (event) => {
  if (state.phase !== "play") return;
  // Let Space and Enter press a focused button as usual
  if ((event.code === "Space" || event.code === "Enter") && event.target.closest("button")) return;
  if (event.code === "ArrowRight" || event.code === "Space" || event.code === "Enter") {
    event.preventDefault();
    handleAnswer(true);
  } else if (event.code === "ArrowLeft" || event.key.toLowerCase() === "p") {
    event.preventDefault();
    handleAnswer(false);
  } else if (event.code === "Escape") {
    finishRound();
  }
});

// Initialize UI
setupLanguageSelect(els.langSelect, state.lang, applyLanguage);
applyLanguage(state.lang);
