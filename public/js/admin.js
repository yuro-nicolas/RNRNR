// Shared by the admin pages (not the login page): checks the login, wires Log out.
window.adminReady = (async function () {
  const toLogin = (ended) => { location.replace("/admin/login.html" + (ended ? "?ended=1" : "")); };
  if (!adminToken.get()) { toLogin(false); return new Promise(() => {}); }

  const res = await api("/admin/session", { auth: true });
  if (res.status === 401) { adminToken.clear(); toLogin(true); return new Promise(() => {}); }

  document.querySelectorAll("[data-logout]").forEach((a) =>
    a.addEventListener("click", async (e) => {
      e.preventDefault();
      await api("/admin/logout", { method: "POST", auth: true });
      adminToken.clear();
      location.href = "/admin/login.html";
    }),
  );
})();
