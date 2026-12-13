// Confirms CalCircle sign-up and address-change links. The token arrives in the URL fragment, so it never
// reaches the web server, and it is redeemed only after a tap, so link scanners in mail systems cannot use it up.
// The publishable key is the same public key the apps ship with.
export const project = "https://rfsssrjnzlqicdkxanrw.supabase.co";
export const publishableKey = "sb_publishable_WMXw-LyRsiKRxLBbpxExxg_nHE7I1bG";

const types = new Set(["signup", "email_change"]);
const request = { credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", redirect: "error" };

export function parse(hash) {
  const params = new URLSearchParams(String(hash).replace(/^#/, ""));
  const tokenHash = params.get("token_hash") ?? "";
  const type = params.get("type") ?? "";
  if (!types.has(type) || !/^[A-Za-z0-9_-]{8,256}$/.test(tokenHash)) return null;
  return { tokenHash, type };
}

// Returns confirmed, partial (first half of an address change), expired, busy or offline.
export async function confirm(link, fetcher = fetch) {
  let response;
  try {
    response = await fetcher(`${project}/auth/v1/verify`, {
      ...request,
      method: "POST",
      headers: { apikey: publishableKey, "Content-Type": "application/json" },
      body: JSON.stringify({ type: link.type, token_hash: link.tokenHash }),
    });
  } catch {
    return "offline";
  }
  const body = await response.json().catch(() => ({}));
  if (response.ok && typeof body.access_token === "string") {
    // The page has no use for the session the confirmation opens, so it ends it right away.
    try {
      await fetcher(`${project}/auth/v1/logout?scope=local`, {
        ...request,
        method: "POST",
        headers: { apikey: publishableKey, Authorization: `Bearer ${body.access_token}` },
      });
    } catch {
      // The confirmation itself succeeded; an unused session expires on its own.
    }
    return "confirmed";
  }
  if (response.ok) return "partial";
  if (response.status === 429) return "busy";
  if (response.status >= 500) return "offline";
  return "expired";
}

const retry = "Noch einmal versuchen";

export function copy(state, type) {
  const change = type === "email_change";
  switch (state) {
    case "ready":
    case "working":
      return [
        change ? "Änderung bestätigen" : "E-Mail-Adresse bestätigen",
        change
          ? "Tippe auf die Schaltfläche, um die Änderung deiner CalCircle-Anmeldeadresse zu bestätigen."
          : "Tippe auf die Schaltfläche, damit du dich in CalCircle mit dieser Adresse anmelden kannst.",
        state === "working" ? "Wird bestätigt …" : "Jetzt bestätigen",
      ];
    case "confirmed":
      return [
        "Bestätigt",
        change
          ? "Deine neue Anmeldeadresse ist aktiv. Melde dich in CalCircle ab jetzt mit ihr an."
          : "Deine E-Mail-Adresse ist bestätigt. Öffne CalCircle und melde dich unter „Freunde“ mit deiner E-Mail-Adresse an.",
        null,
      ];
    case "partial":
      return [
        "Fast geschafft",
        "Diese Bestätigung ist angekommen. Öffne jetzt noch den Link, den wir an deine andere E-Mail-Adresse geschickt haben.",
        null,
      ];
    case "expired":
      return [
        "Link nicht mehr gültig",
        change
          ? "Der Link ist abgelaufen oder wurde schon verwendet. Starte die Änderung in CalCircle bei Bedarf noch einmal."
          : "Der Link ist abgelaufen oder wurde schon verwendet. Kannst du dich in CalCircle anmelden, ist alles erledigt. Sonst registriere dich in der App noch einmal mit derselben Adresse, dann bekommst du einen neuen Link.",
        null,
      ];
    case "busy":
      return ["Einen Moment bitte", "Gerade kamen zu viele Versuche an. Warte kurz und tippe dann noch einmal.", retry];
    case "offline":
      return [
        "Keine Verbindung",
        "Die Bestätigung hat nicht geklappt. Prüfe deine Internetverbindung und versuch es noch einmal.",
        retry,
      ];
    default:
      return [
        "Link unvollständig",
        "Öffne den Link direkt aus der CalCircle-E-Mail. Beim Kopieren wird er manchmal abgeschnitten.",
        null,
      ];
  }
}

if (typeof document !== "undefined") {
  const title = document.getElementById("title");
  const message = document.getElementById("message");
  const action = document.getElementById("action");
  const link = parse(location.hash);

  const show = (state) => {
    const [heading, text, label] = copy(state, link?.type);
    title.textContent = heading;
    message.textContent = text;
    action.hidden = !label;
    action.textContent = label ?? "";
    action.disabled = state === "working";
    document.title = `${heading} – CalCircle`;
    // Once the link is used up or invalid, drop it from the address bar and history entry.
    if (!label) history.replaceState(null, "", location.pathname);
  };

  action.addEventListener("click", async () => {
    if (!link || action.disabled) return;
    show("working");
    const state = await confirm(link);
    show(state);
    title.focus();
  });

  show(link ? "ready" : "invalid");
}
