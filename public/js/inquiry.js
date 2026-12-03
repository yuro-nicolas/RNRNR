// Inquiry form: checks the fields, Cloudflare Turnstile, then POST /api/inquiries.
// Problems are listed in a box at the TOP of the form.
(async function () {
  const form = document.getElementById("inquiry-form");
  if (!form) return;
  const status = document.getElementById("form-status");
  const button = form.querySelector("button[type=submit]");
  const buttonText = button.textContent;
  let token = "";
  let widgetId = null;
  let siteKey = null;

  const LABELS = { name: "Name", email: "Email address", phone: "Phone", bottles: "Bottles", message: "How can we help?" };

  function clearInvalid() {
    for (const el of form.elements) el.removeAttribute && el.removeAttribute("aria-invalid");
  }

  // problems: [{ field, text }]. A problem with no field is a general message.
  function showProblems(problems) {
    clearInvalid();
    status.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = problems.length > 1 ? "Please fix these before sending:" : "Please fix this before sending:";
    if (problems.every((p) => !p.field)) title.textContent = problems.length > 1 ? "Something went wrong:" : "Something went wrong";
    const ul = document.createElement("ul");
    ul.style.cssText = "margin:8px 0 0;padding-left:20px";
    for (const p of problems) {
      const li = document.createElement("li");
      if (p.field && form.elements[p.field]) {
        const a = document.createElement("a");
        a.href = "#" + form.elements[p.field].id;
        a.textContent = p.text;
        a.style.color = "inherit";
        a.addEventListener("click", (e) => { e.preventDefault(); form.elements[p.field].focus(); });
        li.append(a);
        form.elements[p.field].setAttribute("aria-invalid", "true");
        form.elements[p.field].setAttribute("aria-describedby", "form-status");
      } else {
        li.textContent = p.text;
      }
      ul.append(li);
    }
    status.append(title, ul);
    status.hidden = false;
    status.scrollIntoView({ block: "center", behavior: "auto" });
    status.focus();
  }

  function hideProblems() {
    status.hidden = true;
    status.replaceChildren();
    clearInvalid();
  }

  // Same checks as the server, so people see every problem at once without waiting.
  function check(values) {
    const problems = [];
    if (!values.name.trim()) problems.push({ field: "name", text: "Name: please enter your name." });
    if (!values.email.trim()) problems.push({ field: "email", text: "Email address: please enter your email address." });
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) problems.push({ field: "email", text: "Email address: this doesn't look right. It should look like name@example.com." });
    if (values.bottles !== "" && !(Number.isInteger(Number(values.bottles)) && Number(values.bottles) >= 1)) problems.push({ field: "bottles", text: "Bottles: enter a whole number, 1 or more, or leave it empty." });
    if (!values.message.trim()) problems.push({ field: "message", text: "How can we help?: please write a short message." });
    return problems;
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
    hideProblems();

    const values = {
      name: form.elements.name.value,
      email: form.elements.email.value,
      phone: form.elements.phone.value,
      bottles: form.elements.bottles.value,
      message: form.elements.message.value,
    };

    const problems = check(values);
    if (problems.length) return showProblems(problems);

    if (siteKey && !token) {
      return showProblems([{ text: "Please wait a few seconds for the safety check to finish, then press Send inquiry again." }]);
    }

    button.disabled = true;
    button.textContent = "Sending…";
    const res = await api("/inquiries", { method: "POST", body: { ...values, turnstileToken: token } });
    button.disabled = false;
    button.textContent = buttonText;

    if (res.ok) {
      form.hidden = true;
      const thanks = document.getElementById("form-thanks");
      thanks.hidden = false;
      thanks.focus();
      return;
    }

    // A Turnstile token only works once, so get a fresh one.
    if (widgetId !== null) { token = ""; turnstile.reset(widgetId); }

    const fields = res.data && res.data.fields;
    if (fields && Object.keys(fields).length) {
      showProblems(Object.entries(fields).map(([field, text]) => ({ field, text: (LABELS[field] || field) + ": " + text })));
    } else {
      showProblems([{ text: (res.data && res.data.error) || "Something went wrong. Please try again." }]);
    }
  });
})();
