// Consistency checks for the static site. Run with: node --test
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

// Run a browser script and return one of its top-level constants.
function loadConst(file, name, globals = {}) {
  const value = vm.runInNewContext(`${read(file)}\n;JSON.stringify(${name})`, globals);
  return JSON.parse(value);
}

const languages = loadConst("shared/i18n.js", "LANGUAGES").map((lang) => lang.code);
const categories = loadConst("shared/decks.js", "CATEGORIES");

const pages = [
  {
    html: "index.html",
    script: "hub/hub.js",
    strings: loadConst("hub/hub.js", "HUB_STRINGS", {
      document: { getElementById() {} },
      loadLanguage: () => "en",
      setupLanguageSelect() {},
      translatePage() {}
    })
  },
  {
    html: "heads-up/index.html",
    script: "heads-up/app.js",
    strings: loadConst("heads-up/strings.js", "UI_STRINGS")
  },
  {
    html: "impostor/index.html",
    script: "impostor/app.js",
    strings: loadConst("impostor/strings.js", "UI_STRINGS")
  }
];

const matches = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]);
const placeholders = (text) => matches(text, /\{(\w+)\}/g).sort();

for (const { html, script, strings } of pages) {
  test(`${html}: every language has every string`, () => {
    assert.deepEqual(Object.keys(strings).sort(), [...languages].sort());
    const expected = Object.keys(strings.en).sort();
    for (const lang of languages) {
      assert.deepEqual(Object.keys(strings[lang]).sort(), expected, lang);
      for (const [key, text] of Object.entries(strings[lang])) {
        assert.ok(text.trim(), `${lang}.${key} is empty`);
        assert.deepEqual(placeholders(text), placeholders(strings.en[key]), `${lang}.${key} has other placeholders`);
      }
    }
  });

  test(`${html}: every string it uses exists`, () => {
    const keys = [
      ...matches(read(html), /data-i18n(?:-label)?="([^"]+)"/g),
      ...matches(read(script), /\bt\("([^"]+)"/g)
    ];
    assert.ok(keys.length > 0);
    for (const key of keys) assert.ok(key in strings.en, `missing string: ${key}`);
  });

  test(`${html}: linked files exist`, () => {
    const links = matches(read(html), /(?:href|src)="([^"]+)"/g).filter((link) => !/^(https?:|#)/.test(link));
    assert.ok(links.length > 0);
    for (const link of links) {
      const target = path.join(root, path.dirname(html), link.split(/[?#]/)[0]);
      const file = link.endsWith("/") ? path.join(target, "index.html") : target;
      assert.ok(fs.existsSync(file), `broken link: ${link}`);
    }
  });

  test(`${html}: elements its script looks up exist`, () => {
    const ids = new Set(matches(read(html), /\bid="([^"]+)"/g));
    const used = matches(read(script), /getElementById\("([^"]+)"\)/g);
    assert.ok(used.length > 0);
    for (const id of used) assert.ok(ids.has(id), `missing element: #${id}`);
  });
}

test("Installed app: opens the hub and its icons have the declared size", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  for (const { src, sizes } of manifest.icons) {
    const png = fs.readFileSync(path.join(root, src));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
  }
  for (const { html } of pages) {
    assert.match(read(html), /<link rel="manifest" href="(?:\.\.\/)?manifest\.webmanifest"/, html);
  }
});

test("Offline: every page and every file it links to is saved", () => {
  const worker = () => ({ URL, self: { addEventListener() {}, location: { origin: "https://example.com" } } });
  const saved = loadConst("sw.js", "PAGES", worker());
  assert.deepEqual(saved, pages.map(({ html }) => `/${html.replace("index.html", "")}`));
  for (const { html } of pages) {
    const url = `https://example.com/${html.replace("index.html", "")}`;
    const { files, fonts } = loadConst("sw.js", `linkedFiles(${JSON.stringify(read(html))}, ${JSON.stringify(url)})`, worker());
    assert.ok(fonts.length > 0, html);
    assert.ok(files.some((file) => file.includes("/shared/offline.js")), `${html} does not turn on offline support`);
    for (const file of files) assert.ok(fs.existsSync(path.join(root, new URL(file).pathname)), file);
    for (const [, script] of read(html).matchAll(/<script src="([^"]+)"/g)) {
      assert.ok(files.includes(new URL(script, url).href), script);
    }
  }
});

test("Decks: every language has a name and the same number of unique words", () => {
  for (const [key, category] of Object.entries(categories)) {
    for (const lang of languages) {
      const where = `${key}.${lang}`;
      assert.ok(category.labels[lang]?.trim(), `${where} has no name`);
      const words = category.words[lang] ?? [];
      assert.ok(words.length > 0, `${where} has no words`);
      assert.equal(words.length, category.words.en.length, `${where} and English differ in length`);
      assert.ok(words.every((word) => word.trim()), `${where} has an empty word`);
      const repeated = words.filter((word, index) => words.indexOf(word) !== index);
      assert.deepEqual(repeated, [], `${where} repeats words`);
    }
  }
});
