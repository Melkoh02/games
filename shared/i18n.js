// Language handling shared by the hub and every game.
const LANGUAGES = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "es", label: "Español", dir: "ltr" },
  { code: "pt", label: "Português", dir: "ltr" },
  { code: "fr", label: "Français", dir: "ltr" },
  { code: "de", label: "Deutsch", dir: "ltr" },
  { code: "it", label: "Italiano", dir: "ltr" },
  { code: "zh", label: "中文", dir: "ltr", font: "Noto+Sans+SC" },
  { code: "hi", label: "हिन्दी", dir: "ltr", font: "Noto+Sans+Devanagari" },
  { code: "ar", label: "العربية", dir: "rtl", font: "Noto+Kufi+Arabic" },
  { code: "ja", label: "日本語", dir: "ltr", font: "Noto+Sans+JP" }
];

const LANG_STORAGE_KEY = "games-lang";

function findLanguage(code) {
  return LANGUAGES.find((lang) => lang.code === code);
}

function loadLanguage() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (findLanguage(saved)) return saved;
  } catch {
    // Storage can be blocked; fall back to the browser language
  }
  const browserLang = (navigator.language || "en").slice(0, 2).toLowerCase();
  return findLanguage(browserLang) ? browserLang : "en";
}

function saveLanguage(code) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, code);
  } catch {
    // Storage can be blocked; the choice then lasts for this page only
  }
}

// The display font only covers Latin, so other scripts load a matching bold one.
function loadScriptFont({ code, font }) {
  const id = `font-${code}`;
  if (!font || document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${font}:wght@900&display=swap`;
  document.head.appendChild(link);
}

function translatePage(strings, code) {
  const lang = findLanguage(code);
  document.documentElement.lang = lang.code;
  document.documentElement.dir = lang.dir;
  loadScriptFont(lang);
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = strings[code][el.dataset.i18n];
  });
  document.querySelectorAll("[data-i18n-label]").forEach((el) => {
    el.setAttribute("aria-label", strings[code][el.dataset.i18nLabel]);
  });
}

function setupLanguageSelect(select, current, onChange) {
  LANGUAGES.forEach((lang) => {
    select.add(new Option(lang.label, lang.code, false, lang.code === current));
  });
  select.addEventListener("change", () => {
    saveLanguage(select.value);
    onChange(select.value);
  });
}
