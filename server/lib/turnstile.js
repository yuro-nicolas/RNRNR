/* ---------------------------------------------------------
   Checks a Cloudflare Turnstile token before an inquiry is saved. The
   secret stays on the server in TURNSTILE_SECRET_KEY. Without it,
   checking is off, so it has to be set wherever the site is live.
---------------------------------------------------------- */
const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 8000;
const MAX_TOKEN_LENGTH = 2048;

let warned = false;

// Returns "ok", "rejected" (missing or invalid token) or "unavailable"
// (Cloudflare couldn't be reached, so nothing is known about the token).
export async function checkTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (!warned && process.env.NODE_ENV === "production") {
      console.warn("TURNSTILE_SECRET_KEY isn't set, so inquiries aren't being checked for spam");
      warned = true;
    }
    return "ok";
  }
  if (typeof token !== "string" || !token || token.length > MAX_TOKEN_LENGTH) return "rejected";

  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const result = await res.json();
    return result.success === true ? "ok" : "rejected";
  } catch (err) {
    console.error(`Turnstile check failed (${err.name})`);
    return "unavailable";
  }
}
