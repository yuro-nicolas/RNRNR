const form = document.getElementById("login-form");
const error = document.getElementById("login-error");

if (new URLSearchParams(location.search).get("ended")) {
  error.textContent = "Your session ended. Please sign in again.";
  error.hidden = false;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.hidden = true;
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  const res = await api("/admin/login", {
    method: "POST",
    body: { username: form.elements.username.value, password: form.elements.password.value },
  });
  button.disabled = false;
  if (res.ok) {
    adminToken.set(res.data.token);
    location.href = "/admin/messages.html";
    return;
  }
  error.textContent = (res.data && res.data.error) || "Could not sign in.";
  error.hidden = false;
});
