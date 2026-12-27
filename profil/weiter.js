// Loaded by the not-found page. GitHub Pages has no file for calcircleapp.com/@name, so it answers with 404.html;
// this hands such an address to the profile page before the not-found content shows. Every other address is left
// alone. The name travels in the fragment and /profil/ puts /@name back into the address bar.
(() => {
  let path = location.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    return;
  }
  const found = /^\/@([A-Za-z0-9_]{3,24})\/?$/.exec(path);
  if (!found) return;
  document.documentElement.hidden = true;
  location.replace("/profil/#" + found[1].toLowerCase());
})();
