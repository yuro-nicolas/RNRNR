// Small fetch helper shared by every page. Admin pages keep their login token in sessionStorage.
(function () {
  const KEY = "rnrnr_admin_token";

  async function api(path, { method = "GET", body, auth = false } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth) {
      const token = sessionStorage.getItem(KEY);
      if (token) headers.Authorization = "Bearer " + token;
    }
    let res;
    try {
      res = await fetch("/api" + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch {
      return { ok: false, status: 0, data: { error: "Can't reach the server. Is it running?" } };
    }
    let data = null;
    if (res.status !== 204) {
      try { data = await res.json(); } catch { data = null; }
    }
    return { ok: res.ok, status: res.status, data };
  }

  window.api = api;
  window.adminToken = {
    get: () => sessionStorage.getItem(KEY),
    set: (t) => sessionStorage.setItem(KEY, t),
    clear: () => sessionStorage.removeItem(KEY),
  };
})();
