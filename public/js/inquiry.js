// Inquiry form: Cloudflare Turnstile check, then POST /api/inquiries.
(async function () {
  const form = document.getElementById("inquiry-form");
  if (!form) return;
  const status = document.getElementById("form-status");
  const button = form.querySelector("button[type=submit]");
  let token = "";
  let widgetId = null;
  let siteKey = null;

  function show(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  const config = await api("/config");
  siteKey = config.ok ? config.data.turnstileSiteKey : null;

  if (siteKey) {
    window.onTurnstileLoaded = () => {
      widgetId = turnstile.render("#turnstile", {
        sitekey: siteKey,
        appearance: "interaction-only", // only visible if it needs an answer
        callback: (t) => { token = t; },
        "expired-callback": () => { token = ""; },
        "error-callback": () => { token = ""; },
      });
    };
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoaded";
    s.async = true;
    document.head.appendChild(s);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    show("");
    if (siteKey && !token) {
      show("Please wait a moment for the spam check to finish, then press Send again.");
      return;
    }

    const value = (id) => form.elements[id].value;
    button.disabled = true;
    const res = await api("/inquiries", {
      method: "POST",
      body: {
        name: value("name"),
        email: value("email"),
        phone: value("phone"),
        bottles: value("bottles"),
        message: value("message"),
        turnstileToken: token,
      },
    });
    button.disabled = false;

    if (res.ok) {
      form.hidden = true;
      document.getElementById("form-thanks").hidden = false;
      document.getElementById("form-thanks").focus();
      return;
    }

    show((res.data && res.data.error) || "Something went wrong. Please try again.");
    // A Turnstile token only works once, so get a fresh one.
    if (widgetId !== null) { token = ""; turnstile.reset(widgetId); }
    const first = res.data && res.data.fields && Object.keys(res.data.fields)[0];
    if (first && form.elements[first]) form.elements[first].focus();
  });
})();
