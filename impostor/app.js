const PLAYERS_STORAGE_KEY = "impostor-players";
const NAME_MAX_LENGTH = 12;
const STARTING_PLAYERS = 4;
// Decks everybody can talk about, whatever they watch or listen to
const EASY_DECKS = ["animals", "food", "objects"];
// Ignore taps right after a screen changes, so a double tap can't skip one
const SCREEN_GUARD_MS = 400;

const state = {
  lang: loadLanguage(),
  phase: "setup", // setup | peek | clues | vote | caught | results
  phaseSince: -Infinity,
  players: loadPlayers(),
  decks: new Set(EASY_DECKS),
  helpImpostor: true,
  usedWords: new Set(),
  round: null,
  turn: 0,
  recheck: false,
  accused: -1
};

const screens = {
  setup: document.getElementById("screen-setup"),
  peek: document.getElementById("screen-peek"),
  clues: document.getElementById("screen-clues"),
  vote: document.getElementById("screen-vote"),
  caught: document.getElementById("screen-caught"),
  results: document.getElementById("screen-results")
};

const els = {
  langSelect: document.getElementById("lang-select"),
  playerList: document.getElementById("player-list"),
  btnAddPlayer: document.getElementById("btn-add-player"),
  btnAllDecks: document.getElementById("btn-all-decks"),
  deckList: document.getElementById("deck-list"),
  toggleHelp: document.getElementById("toggle-help"),
  btnStart: document.getElementById("btn-start"),
  peekProgress: document.getElementById("peek-progress"),
  peekName: document.getElementById("peek-name"),
  peekCard: document.getElementById("peek-card"),
  peekFace: document.getElementById("peek-face"),
  peekSecret: document.getElementById("peek-secret"),
  peekLead: document.getElementById("peek-lead"),
  peekWordArea: document.getElementById("peek-word-area"),
  peekWord: document.getElementById("peek-word"),
  peekDeck: document.getElementById("peek-deck"),
  peekHold: document.getElementById("peek-hold"),
  peekPrivacy: document.getElementById("peek-privacy"),
  btnNext: document.getElementById("btn-next"),
  cluesStarter: document.getElementById("clues-starter"),
  cluesOrder: document.getElementById("clues-order"),
  btnVote: document.getElementById("btn-vote"),
  voteList: document.getElementById("vote-list"),
  btnAccuse: document.getElementById("btn-accuse"),
  caughtTitle: document.getElementById("caught-title"),
  caughtText: document.getElementById("caught-text"),
  btnWrong: document.getElementById("btn-wrong"),
  btnRight: document.getElementById("btn-right"),
  resultsTitle: document.getElementById("results-title"),
  resultsText: document.getElementById("results-text"),
  resultsWord: document.getElementById("results-word"),
  resultsList: document.getElementById("results-list"),
  btnNextRound: document.getElementById("btn-next-round"),
  btnChangeSetup: document.getElementById("btn-change-setup")
};

// Names are typed in any script, so isolate them from the direction of the sentence.
function t(key, values = {}) {
  return UI_STRINGS[state.lang][key].replace(/\{(\w+)\}/g, (_, name) => `\u2068${values[name]}\u2069`);
}

function make(tag, className, text = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (tag === "button") el.type = "button";
  el.textContent = text;
  return el;
}

function makeIcon(viewBox, path) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("aria-hidden", "true");
  const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
  shape.setAttribute("d", path);
  svg.append(shape);
  return svg;
}

/* ---------------- Players ---------------- */
function loadPlayers() {
  let names = [];
  try {
    const saved = JSON.parse(localStorage.getItem(PLAYERS_STORAGE_KEY));
    if (Array.isArray(saved)) names = saved.filter((name) => typeof name === "string").slice(0, MAX_PLAYERS);
  } catch {
    // Storage can be blocked or hold something else; start with empty names
  }
  if (names.length < MIN_PLAYERS) names = Array(STARTING_PLAYERS).fill("");
  return names.map((name) => ({ name: name.slice(0, NAME_MAX_LENGTH), score: 0 }));
}

function savePlayers() {
  try {
    localStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify(state.players.map((player) => player.name)));
  } catch {
    // Storage can be blocked; the names then last for this page only
  }
}

function defaultName(index) {
  return UI_STRINGS[state.lang].playerName.replace("{n}", index + 1);
}

function playerName(index) {
  return state.players[index].name.trim() || defaultName(index);
}

// The name rows and, after them, the add button
function playerItems() {
  return [...els.playerList.children, els.btnAddPlayer];
}

function playerPositions() {
  return playerItems().map((item) => (item.hidden ? null : item.getBoundingClientRect()));
}

function renderPlayers() {
  els.playerList.replaceChildren(
    ...state.players.map((player, index) => {
      const row = make("div", "player");
      const input = make("input");
      input.value = player.name;
      input.placeholder = defaultName(index);
      input.maxLength = NAME_MAX_LENGTH;
      input.autocomplete = "off";
      input.enterKeyHint = "done";
      input.setAttribute("aria-label", defaultName(index));
      input.addEventListener("input", () => {
        player.name = input.value;
        savePlayers();
      });
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.isComposing) input.blur();
      });
      row.append(input);

      if (state.players.length > MIN_PLAYERS) {
        const remove = make("button");
        remove.setAttribute("aria-label", t("removePlayer", { name: playerName(index) }));
        remove.append(makeIcon("0 0 16 16", "M3 3l10 10M13 3 3 13"));
        remove.addEventListener("click", () => {
          const before = playerPositions();
          before.splice(index, 1);
          state.players.splice(index, 1);
          savePlayers();
          renderPlayers();
          glideFrom(before, playerItems());
        });
        row.append(remove);
      }
      return row;
    })
  );
  els.btnAddPlayer.hidden = state.players.length >= MAX_PLAYERS;
  els.btnStart.textContent = t("start", { n: state.players.length });
}

/* ---------------- Decks ---------------- */
function renderDecks() {
  els.deckList.replaceChildren(
    ...Object.keys(CATEGORIES).map((key) => {
      const btn = make("button", "deck");
      btn.setAttribute("aria-pressed", String(state.decks.has(key)));
      btn.append(make("span", "deck-name", CATEGORIES[key].labels[state.lang]), makeIcon("0 0 100 100", "m14 54 26 26 48-56"));
      btn.addEventListener("click", () => {
        if (!state.decks.has(key)) state.decks.add(key);
        else if (state.decks.size > 1) state.decks.delete(key);
        btn.setAttribute("aria-pressed", String(state.decks.has(key)));
        renderAllDecksButton();
        pulse(btn);
      });
      return btn;
    })
  );
  renderAllDecksButton();
}

function hasAllDecks() {
  return state.decks.size === Object.keys(CATEGORIES).length;
}

function renderAllDecksButton() {
  els.btnAllDecks.textContent = hasAllDecks() ? t("fewerDecks") : t("allDecks");
}

/* ---------------- Screens ---------------- */
function fitVisibleText() {
  screens[state.phase].querySelectorAll(".fit, .vote-list button").forEach(shrinkToFit);
}

// How each screen arrives. Showing the word is the same for everyone, so it gives nothing away.
const entrances = {
  setup() {
    riseIn(screens.setup.querySelector("h1"));
    popIn(els.playerList.children, { stagger: 18 });
    popIn(els.deckList.children, { stagger: 18 });
    slideIn(screens.setup.querySelector(".setup-panel"));
  },
  peek() {
    riseIn(els.peekName);
    animate(els.peekCard, { scale: [0.95, 1] }, { duration: 420, easing: OVERSHOOT });
  },
  clues() {
    riseIn(els.cluesStarter);
    slideIn(screens.clues.querySelector(".results-sheet"));
    dropIn(els.cluesOrder.children, { delay: 80 });
  },
  vote() {
    riseIn(screens.vote.querySelector("h1"));
    popIn(els.voteList.children, { stagger: 34, delay: 60 });
  },
  caught() {
    springUp(screens.caught.querySelector(".caught-art"));
    slideIn(screens.caught.querySelector(".caught-sheet"));
  },
  results() {
    popIn(els.resultsTitle, { easing: ELASTIC, duration: 700 });
    slideIn(screens.results.querySelector(".results-sheet"));
    dropIn(els.resultsList.children, { delay: 120 });
    popIn(els.resultsList.querySelectorAll(".score-gain"), { easing: ELASTIC, duration: 600, delay: 420 });
  }
};

function showScreen(name) {
  const previous = screens[state.phase];
  state.phase = name;
  state.phaseSince = performance.now();
  Object.entries(screens).forEach(([key, el]) => {
    el.hidden = key !== name;
  });
  fitVisibleText();
  blendScreens(previous, screens[name]);
  entrances[name]();
}

function applyLanguage(code) {
  state.lang = code;
  translatePage(UI_STRINGS, code);
  document.title = t("title");
  renderPlayers();
  renderDecks();
  fitVisibleText();
}

function startRound() {
  const wordCounts = Object.fromEntries([...state.decks].map((key) => [key, CATEGORIES[key].words[state.lang].length]));
  state.round = dealRound(state.players.length, wordCounts, state.usedWords);
  state.accused = -1;
  showTurn(0);
}

function secretWord() {
  return CATEGORIES[state.round.deck].words[state.lang][state.round.wordIndex];
}

/* ---------------- Checking a word ---------------- */
function showTurn(player, recheck = false) {
  state.turn = player;
  state.recheck = recheck;
  const count = state.players.length;
  els.peekProgress.textContent = recheck ? t("checkingAgain") : t("progress", { n: player + 1, total: count });
  els.peekName.textContent = playerName(player);
  if (recheck) els.btnNext.textContent = t("backToClues");
  else if (player === count - 1) els.btnNext.textContent = t("everyoneReady");
  else els.btnNext.textContent = t("next", { name: playerName(player + 1) });
  els.btnNext.hidden = true;
  els.peekPrivacy.hidden = false;
  hideSecret();
  showScreen("peek");
  els.peekCard.focus({ preventScroll: true });
}

function showSecret() {
  if (state.phase !== "peek" || !els.peekSecret.hidden) return;
  const isImpostor = state.turn === state.round.impostor;
  els.peekFace.setAttribute("hidden", "");
  els.peekSecret.hidden = false;
  els.peekCard.classList.add("is-open");
  els.peekLead.textContent = isImpostor ? t("youAre") : t("yourWord");
  // Shown to everyone, so the screen looks the same for the impostor
  els.peekDeck.textContent = state.helpImpostor ? t("deck", { deck: CATEGORIES[state.round.deck].labels[state.lang] }) : "";
  els.peekHold.textContent = t("letGo");
  // Fit the word in the full area, then close the gap around it
  els.peekWordArea.style.flexBasis = "";
  fitText(els.peekWord, els.peekWordArea, isImpostor ? t("impostor") : secretWord(), window.innerWidth >= 820 ? 110 : 76);
  els.peekWordArea.style.flexBasis = "auto";
  popIn(els.peekSecret, { duration: 260 });
  if (els.btnNext.hidden) popIn(els.btnNext);
  els.btnNext.hidden = false;
  els.peekPrivacy.hidden = true;
}

function hideSecret() {
  // The word goes at once; only the face eases back in
  if (!els.peekSecret.hidden) popIn(els.peekFace, { duration: 260 });
  els.peekSecret.hidden = true;
  els.peekFace.removeAttribute("hidden");
  els.peekCard.classList.remove("is-open");
  els.peekLead.textContent = "";
  els.peekWord.textContent = "";
  els.peekDeck.textContent = "";
  els.peekHold.textContent = window.matchMedia("(pointer: fine)").matches ? t("holdOrSpace") : t("holdToLook");
}

function finishTurn() {
  if (state.recheck || state.turn === state.players.length - 1) showClues();
  else showTurn(state.turn + 1);
}

/* ---------------- Clues and vote ---------------- */
function showClues() {
  const count = state.players.length;
  els.cluesStarter.textContent = t("starts", { name: playerName(state.round.starter) });
  els.cluesOrder.replaceChildren(
    ...state.players.map((_, position) => {
      const player = (state.round.starter + position) % count;
      const btn = make("button", "order-check");
      btn.append(make("span", "order-number", position + 1), make("span", "order-name", playerName(player)));
      btn.addEventListener("click", () => showTurn(player, true));
      const item = make("li");
      item.append(btn);
      return item;
    })
  );
  showScreen("clues");
}

function showVote() {
  state.accused = -1;
  els.btnAccuse.hidden = true;
  els.voteList.replaceChildren(
    ...state.players.map((_, player) => {
      const btn = make("button", "", playerName(player));
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => {
        state.accused = player;
        [...els.voteList.children].forEach((other) => other.setAttribute("aria-pressed", String(other === btn)));
        els.btnAccuse.textContent = t("accuse", { name: playerName(player) });
        pulse(btn);
        if (els.btnAccuse.hidden) popIn(els.btnAccuse);
        els.btnAccuse.hidden = false;
      });
      return btn;
    })
  );
  showScreen("vote");
}

function accuse() {
  if (state.accused !== state.round.impostor) {
    finishRound(false);
    return;
  }
  const name = playerName(state.round.impostor);
  els.caughtTitle.textContent = t("caught", { name });
  els.caughtText.textContent = t("lastChance", { name });
  showScreen("caught");
}

/* ---------------- Results ---------------- */
function finishRound(groupWon) {
  const { impostor } = state.round;
  const wasCaught = state.accused === impostor;
  const name = playerName(impostor);
  const points = roundPoints(state.players.length, impostor, groupWon);
  state.players.forEach((player, index) => {
    player.score += points[index];
  });

  if (groupWon) {
    els.resultsTitle.textContent = t("groupWins");
    els.resultsText.textContent = t("guessedWrong", { name });
  } else if (wasCaught) {
    els.resultsTitle.textContent = t("stole", { name });
    els.resultsText.textContent = t("guessedRight", { name });
  } else {
    els.resultsTitle.textContent = t("fooled", { name });
    els.resultsText.textContent = t("innocent", { accused: playerName(state.accused), name });
  }
  els.resultsWord.textContent = t("wordWas", { word: secretWord() });
  screens.results.classList.toggle("is-group-win", groupWon);
  screens.results.classList.toggle("is-impostor-win", !groupWon);

  const ranking = state.players.map((player, index) => ({ index, score: player.score })).sort((a, b) => b.score - a.score);
  els.resultsList.replaceChildren(
    ...ranking.map(({ index, score }) => {
      const item = make("li", "score-row");
      item.append(
        make("span", "score-name", playerName(index)),
        make("bdi", "score-gain", points[index] ? `+${points[index]}` : ""),
        make("span", "score-total", score)
      );
      return item;
    })
  );
  showScreen("results");
}

function backToSetup() {
  hideSecret();
  state.round = null;
  showScreen("setup");
}

/* ---------------- Events ---------------- */
document.addEventListener(
  "click",
  (event) => {
    if (performance.now() - state.phaseSince >= SCREEN_GUARD_MS) return;
    event.preventDefault();
    event.stopPropagation();
  },
  true
);

els.btnAddPlayer.addEventListener("click", () => {
  const [addButton] = playerPositions().slice(-1);
  state.players.push({ name: "", score: 0 });
  savePlayers();
  renderPlayers();
  popIn(els.playerList.lastElementChild);
  if (!els.btnAddPlayer.hidden) glideFrom([addButton], [els.btnAddPlayer]);
  els.playerList.lastElementChild.querySelector("input").focus();
});

els.btnAllDecks.addEventListener("click", () => {
  state.decks = new Set(hasAllDecks() ? EASY_DECKS : Object.keys(CATEGORIES));
  renderDecks();
  pulse(els.deckList.children, { stagger: 12 });
});

els.toggleHelp.addEventListener("change", () => {
  state.helpImpostor = els.toggleHelp.checked;
});

els.btnStart.addEventListener("click", startRound);
els.btnNext.addEventListener("click", finishTurn);
els.btnVote.addEventListener("click", showVote);
els.btnAccuse.addEventListener("click", accuse);
els.btnWrong.addEventListener("click", () => finishRound(true));
els.btnRight.addEventListener("click", () => finishRound(false));
els.btnNextRound.addEventListener("click", startRound);
els.btnChangeSetup.addEventListener("click", backToSetup);
document.querySelectorAll("[data-end-round]").forEach((btn) => btn.addEventListener("click", backToSetup));

// The word shows only while the card is held
els.peekCard.addEventListener("pointerdown", (event) => {
  if (event.button === 0) showSecret();
});
["pointerup", "pointercancel", "pointerleave", "blur"].forEach((type) => {
  els.peekCard.addEventListener(type, hideSecret);
});
els.peekCard.addEventListener("contextmenu", (event) => event.preventDefault());

document.addEventListener("keydown", (event) => {
  if (state.phase !== "peek" || (event.key !== " " && event.key !== "Enter")) return;
  // Let the keys press any other focused button as usual
  const btn = event.target.closest("button");
  if (btn && btn !== els.peekCard) return;
  event.preventDefault();
  // A key still held from the previous player must not open the card
  if (!event.repeat) showSecret();
});
document.addEventListener("keyup", (event) => {
  if (state.phase === "peek" && (event.key === " " || event.key === "Enter")) hideSecret();
});
window.addEventListener("blur", hideSecret);
document.addEventListener("visibilitychange", hideSecret);

window.addEventListener("resize", fitVisibleText);
document.fonts?.addEventListener("loadingdone", fitVisibleText);

// Initialize UI
setupLanguageSelect(els.langSelect, state.lang, applyLanguage);
applyLanguage(state.lang);
entrances.setup();
