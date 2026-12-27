// The profile page: calcircleapp.com/@<name>, the permanent link somebody puts into a bio or shows as a QR code.
// With CalCircle installed, iOS opens the app straight from the link (see /.well-known/apple-app-site-association).
// Without that, for example inside Instagram or TikTok, this page offers the calcircle:// button. It asks no server,
// stores nothing and does not know whether the account exists. The name only ever enters the page as text.

export function parseName(value) {
  const name = String(value);
  return /^[A-Za-z0-9_]{3,24}$/.test(name) ? name.toLowerCase() : null;
}

/** The name of `/@name` or `/@name/`; the query (igsh, fbclid, utm_…) is not part of the path. */
export function fromPath(pathname) {
  let path;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const found = /^\/@([^/]+)\/?$/.exec(path);
  return found ? parseName(found[1]) : null;
}

export function appLink(name) {
  return `calcircle://profil/${name}`;
}

export function isEnglish(languages) {
  return /^en\b/i.test(languages?.[0] ?? "");
}

const english = {
  title: (name) => `@${name} on CalCircle`,
  lead: "Adding someone shares nothing about your food or health.",
  open: "Open in CalCircle",
  noapp: "No app yet?",
  beta: "CalCircle is currently a closed beta for iPhone. We hand out new places ourselves, so you can’t download the app here.",
  join: "Join the beta waitlist.",
  androidText: "So far only the iPhone app opens profile links. We are testing the Android version with a small group.",
  androidJoin: "Join the beta waitlist.",
  questions: "Questions?",
  privacy: "Privacy",
  brokenTitle: "This profile link is incomplete",
  brokenLead: "Ask the person to send you the link again, straight from CalCircle.",
};

function show() {
  const $ = (id) => document.getElementById(id);
  const name = fromPath(location.pathname) ?? parseName(location.hash.slice(1));
  const en = isEnglish(navigator.languages);
  if (en) {
    document.documentElement.lang = "en";
    for (const id of ["lead", "open", "noapp", "beta", "join", "androidText", "androidJoin", "questions", "privacy"]) $(id).textContent = english[id];
    $("join").href = $("androidJoin").href = "/en/waitlist/";
    $("privacy").href = "/en/privacy/";
  }
  if (!name) {
    $("title").textContent = en ? english.brokenTitle : "Dieser Profillink ist unvollständig";
    $("lead").textContent = en ? english.brokenLead : "Bitte die Person, dir den Link noch einmal direkt aus CalCircle zu schicken.";
    return;
  }
  // The permanent address back in the bar, so that copying and sharing from the browser gives the link itself.
  if (location.pathname !== `/@${name}`) history.replaceState(null, "", `/@${name}`);
  const title = en ? english.title(name) : `@${name} bei CalCircle`;
  document.title = title;
  $("title").textContent = title;
  // A name of 24 characters is wider than a small phone.
  $("title").style.overflowWrap = "anywhere";
  $("open").href = appLink(name);
  const android = /Android/i.test(navigator.userAgent);
  $("action").hidden = android;
  $("iphone").hidden = android;
  $("android").hidden = !android;
  $("ready").hidden = false;
}

if (typeof document !== "undefined") show();
