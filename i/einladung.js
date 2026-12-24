// The invitation page: calcircleapp.com/i/#<token>. With CalCircle installed, iOS opens the app straight from the
// link (Universal Link, see /.well-known/apple-app-site-association) and this page never shows. Without the app it
// says that the beta is closed and names the waitlist, never a way to install. The token stays in the URL fragment, which never reaches the web server; the page hands it only
// to the app, through the calcircle:// button. The app and the server check it again (64 hex digits, hashed, seven
// days, used once).

export function parse(hash) {
  const token = String(hash).replace(/^#/, "");
  return /^[0-9a-f]{64}$/.test(token) ? token : null;
}

export function appLink(token) {
  return `calcircle://invite/${token}`;
}

function show() {
  const $ = (id) => document.getElementById(id);
  const token = parse(location.hash);
  if (!token) {
    $("title").textContent = "Dieser Einladungslink ist unvollständig";
    $("lead").textContent =
      "Bitte die Person, die dich eingeladen hat, den Link noch einmal direkt aus CalCircle zu schicken.";
    $("ready").hidden = true;
    return;
  }
  $("open").href = appLink(token);
  const android = /Android/i.test(navigator.userAgent);
  $("iphone").hidden = android;
  $("android").hidden = !android;
  $("ready").hidden = false;
}

if (typeof document !== "undefined") {
  show();
  addEventListener("hashchange", show);
}
