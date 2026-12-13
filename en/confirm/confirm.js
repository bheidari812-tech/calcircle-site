// English twin of /bestaetigen/bestaetigen.js for English account mails (auth-mail: CONFIRM_PAGE_URL_EN).
// `parse` and `confirm` are the same code as there – change both files together (Server/friends/tests/
// website_minimal_test.ts compares them); only the texts in `copy` differ.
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

const retry = "Try again";

export function copy(state, type) {
  const change = type === "email_change";
  switch (state) {
    case "ready":
    case "working":
      return [
        change ? "Confirm the change" : "Confirm your email address",
        change
          ? "Tap the button to confirm the change of your CalCircle sign-in address."
          : "Tap the button so that you can sign in to CalCircle with this address.",
        state === "working" ? "Confirming …" : "Confirm now",
      ];
    case "confirmed":
      return [
        "Confirmed",
        change
          ? "Your new sign-in address is active. From now on, sign in to CalCircle with it."
          : "Your email address is confirmed. Open CalCircle and sign in with your email address.",
        null,
      ];
    case "partial":
      return [
        "Almost done",
        "This confirmation has arrived. Now also open the link we sent to your other email address.",
        null,
      ];
    case "expired":
      return [
        "Link no longer valid",
        change
          ? "The link has expired or has already been used. If needed, start the change in CalCircle again."
          : "The link has expired or has already been used. If you can sign in to CalCircle, everything is done. Otherwise register again in the app with the same address to get a new link.",
        null,
      ];
    case "busy":
      return ["One moment, please", "Too many attempts just arrived. Wait a little and then tap again.", retry];
    case "offline":
      return [
        "No connection",
        "The confirmation did not work. Check your internet connection and try again.",
        retry,
      ];
    default:
      return [
        "Link incomplete",
        "Open the link directly from the CalCircle email. Copying sometimes cuts it short.",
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
