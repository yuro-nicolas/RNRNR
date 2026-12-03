(async function () {
  await adminReady;
  const list = document.getElementById("list");
  const tabUnread = document.getElementById("tab-unread");
  const tabRead = document.getElementById("tab-read");
  const bulk = document.getElementById("bulk-delete");
  const note = document.getElementById("list-note");
  let inquiries = [];
  let tab = "unread";

  const when = (d) =>
    new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(new Date(d));

  function el(tag, style, text) {
    const e = document.createElement(tag);
    if (style) e.setAttribute("style", style);
    if (text !== undefined) e.textContent = text;
    return e;
  }

  const BTN = "min-height:44px;padding:0 16px;font-family:inherit;font-size:14px;cursor:pointer;";

  function button(label, style, onClick) {
    const b = el("button", BTN + style, label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }

  function card(q) {
    const c = el("article", "background:#FFFFFF;border-left:4px solid " + (q.is_read ? "#E2E0DC" : "#D4A62A") + ";padding:24px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px");

    const head = el("div", "display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px");
    const who = el("div");
    who.append(el("div", "font-weight:600", q.name));
    const contact = el("div", "font-size:14px;color:#5C5C5C");
    const mail = el("a", "", q.email);
    mail.href = "mailto:" + q.email;
    contact.append(mail);
    if (q.phone) contact.append(" · " + q.phone);
    who.append(contact);
    head.append(who, el("div", "font-size:13px;color:#5C5C5C", when(q.created_at)));
    c.append(head);

    if (q.bottles) c.append(el("div", "font-size:14px;color:#5C5C5C", "Bottles wanted: " + q.bottles));
    c.append(el("div", "white-space:pre-wrap;overflow-wrap:anywhere", q.message));

    const actions = el("div", "display:flex;flex-wrap:wrap;gap:8px;border-top:1px solid #E2E0DC;padding-top:14px");
    const reply = el("a", BTN + "display:inline-flex;align-items:center;background:#D4A62A;color:#111111;text-decoration:none;font-weight:600;box-sizing:border-box", "Reply by email");
    reply.href = "mailto:" + q.email + "?subject=" + encodeURIComponent("Re: your inquiry");
    actions.append(
      reply,
      button(q.is_read ? "Mark unread" : "Mark read", "border:1px solid #111111;background:#FFFFFF;", () => setRead(q, !q.is_read)),
      button("Delete", "border:1px solid #E2E0DC;background:#FFFFFF;color:#5C5C5C;", () => remove(q)),
    );
    c.append(actions);
    return c;
  }

  function render() {
    const unread = inquiries.filter((q) => !q.is_read);
    const read = inquiries.filter((q) => q.is_read);
    tabUnread.textContent = `Unread (${unread.length})`;
    tabRead.textContent = `Read (${read.length})`;
    for (const [t, on] of [[tabUnread, tab === "unread"], [tabRead, tab === "read"]]) {
      t.style.background = on ? "#111111" : "#FFFFFF";
      t.style.color = on ? "#FFFFFF" : "#111111";
      t.setAttribute("aria-pressed", String(on));
    }
    const shown = tab === "unread" ? unread : read;
    bulk.textContent = tab === "unread" ? "Delete all unread" : "Delete all read";
    bulk.hidden = shown.length === 0;
    list.replaceChildren(...shown.map(card));
    note.textContent = shown.length ? "" : tab === "unread" ? "No unread inquiries." : "No read inquiries.";
  }

  function fail(res) {
    if (res.status === 401) { adminToken.clear(); location.replace("/admin/login.html?ended=1"); return; }
    alert((res.data && res.data.error) || "Something went wrong.");
  }

  async function setRead(q, isRead) {
    const res = await api("/inquiries/" + q.id, { method: "PATCH", auth: true, body: { isRead } });
    if (!res.ok) return fail(res);
    q.is_read = isRead;
    render();
  }

  async function remove(q) {
    if (!confirm("Delete this inquiry from " + q.name + "? This can't be undone.")) return;
    const res = await api("/inquiries/" + q.id, { method: "DELETE", auth: true });
    if (!res.ok) return fail(res);
    inquiries = inquiries.filter((x) => x.id !== q.id);
    render();
  }

  tabUnread.addEventListener("click", () => { tab = "unread"; render(); });
  tabRead.addEventListener("click", () => { tab = "read"; render(); });
  bulk.addEventListener("click", async () => {
    const status = tab;
    if (!confirm(`Delete all ${status} inquiries? This can't be undone.`)) return;
    const res = await api("/inquiries?status=" + status, { method: "DELETE", auth: true });
    if (!res.ok) return fail(res);
    inquiries = inquiries.filter((q) => q.is_read !== (status === "read"));
    render();
  });

  const res = await api("/inquiries", { auth: true });
  if (!res.ok) return fail(res);
  inquiries = res.data;
  render();
})();
