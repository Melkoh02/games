// Lets the site work offline (see sw.js). Off during local development, which runs
// over http, so edits always show up right away.
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("/sw.js").catch(() => {
    // Without it the games still work online
  });
}
