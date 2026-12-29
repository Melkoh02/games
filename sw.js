// Keeps a copy of the whole site on the device so every game works offline.
// Online, pages still come from the network first, so a new release shows up as before.
const PAGES = ["/", "/heads-up/", "/impostor/"]; // Add each new game here
const SITE_CACHE = "site";
const FONT_CACHE = "fonts";
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const SLOW_NETWORK_MS = 3000;
// Chinese and Japanese fonts come in 100 or so files. Those are kept as they are used.
const MAX_FONT_FILES = 30;

// Every file a page links to, split into the site's own files and font stylesheets.
function linkedFiles(html, pageUrl) {
  const files = [];
  const fonts = [];
  for (const [, link] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    const url = new URL(link, pageUrl);
    if (url.origin === new URL(pageUrl).origin) {
      if (!url.pathname.endsWith("/")) files.push(url.href);
    } else if (url.pathname.startsWith("/css")) {
      fonts.push(url.href);
    }
  }
  return { files, fonts };
}

async function download(url) {
  // "no-cache" asks the server whether the file changed instead of trusting an old copy
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok || response.redirected) throw new Error(`Could not download ${url}`);
  return response;
}

async function saveFonts(cssUrl) {
  const cache = await caches.open(FONT_CACHE);
  let css = await cache.match(cssUrl, { ignoreVary: true });
  if (!css) {
    css = await fetch(cssUrl);
    if (!css.ok) return;
    await cache.put(cssUrl, css.clone());
  }
  const files = [...(await css.text()).matchAll(/url\(([^)]+)\)/g)].map((match) => match[1]);
  if (files.length > MAX_FONT_FILES) return;
  await Promise.all(files.map(async (file) => {
    if (!(await cache.match(file, { ignoreVary: true }))) await cache.add(file);
  }));
}

// Download everything first and only then replace the saved copy, so a lost
// connection never leaves a page without its files.
async function saveSite() {
  const pages = await Promise.all(PAGES.map(async (page) => {
    const url = new URL(page, self.location.origin).href;
    const response = await download(url);
    return { url, response, ...linkedFiles(await response.clone().text(), url) };
  }));
  const fileUrls = [...new Set(pages.flatMap((page) => page.files))];
  const files = await Promise.all(fileUrls.map(async (url) => ({ url, response: await download(url) })));

  const cache = await caches.open(SITE_CACHE);
  await Promise.all(files.map(({ url, response }) => cache.put(url, response)));
  await Promise.all(pages.map(({ url, response }) => cache.put(url, response)));
  const current = new Set([...fileUrls, ...pages.map((page) => page.url)]);
  const saved = await cache.keys();
  await Promise.all(saved.filter(({ url }) => !current.has(url)).map((request) => cache.delete(request)));

  // The games work without their fonts, so a font that fails can wait for next time
  await Promise.allSettled([...new Set(pages.flatMap((page) => page.fonts))].map(saveFonts));
}

let saving = null;
function saveSiteOnce() {
  saving ??= saveSite().finally(() => {
    saving = null;
  });
  return saving;
}

async function findSavedPage(url) {
  const { origin, pathname } = new URL(url);
  const page = pathname.replace(/index\.html$/, "").replace(/\/?$/, "/");
  const saved = await (await caches.open(SITE_CACHE)).match(origin + page);
  // Without its closing slash the page would look for its files in the wrong folder
  return saved && page !== pathname ? Response.redirect(origin + page) : saved;
}

async function openPage(request) {
  // "no-cache" makes a new release show up at once instead of when the old copy expires
  const network = fetch(request, { cache: "no-cache" });
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW_NETWORK_MS));
  try {
    const response = await Promise.race([network, slow]);
    if (response && response.status < 500) return response;
  } catch {
    // Offline: use the saved page
  }
  return (await findSavedPage(request.url)) ?? network;
}

async function openFile(request) {
  const saved = await (await caches.open(SITE_CACHE)).match(request, { ignoreVary: true });
  return saved ?? fetch(request);
}

async function openFont(event) {
  const { request } = event;
  const cache = await caches.open(FONT_CACHE);
  const saved = await cache.match(request, { ignoreVary: true });
  if (saved) return saved;
  if (new URL(request.url).pathname.startsWith("/css")) {
    event.waitUntil(saveFonts(request.url).catch(() => {}));
    return fetch(request);
  }
  const response = await fetch(request);
  if (response.ok) event.waitUntil(cache.put(request, response.clone()));
  return response;
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(saveSiteOnce());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const { origin, hostname } = new URL(request.url);
  if (request.mode === "navigate") {
    event.respondWith(openPage(request));
    // Offline this fails and the saved copy stays as it is
    event.waitUntil(saveSiteOnce().catch(() => {}));
  } else if (origin === self.location.origin) {
    event.respondWith(openFile(request));
  } else if (FONT_HOSTS.includes(hostname)) {
    event.respondWith(openFont(event));
  }
});
