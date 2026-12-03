import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newDb } from "pg-mem";
import crypto from "node:crypto";
import { setPool } from "../db/pool.js";
import { hashPassword } from "../middleware/adminAuth.js";

let server, base;

const salt = crypto.randomBytes(16).toString("hex");
process.env.ADMIN_USERNAME = "admin";
process.env.ADMIN_PASSWORD_HASH = `${salt}:${hashPassword("secret-pass", salt)}`;
delete process.env.TURNSTILE_SECRET_KEY;
delete process.env.RESEND_API_KEY;

before(async () => {
  const mem = newDb();
  const { Pool } = mem.adapters.createPg();
  setPool(new Pool());
  await mem.public.none(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
  const { createApp } = await import("../server.js");
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

const call = (path, { method = "GET", body, token } = {}) =>
  fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });

const good = { name: "Ana Cruz", email: "ana@example.com", phone: "0917 000 0000", bottles: 3, message: "Do you deliver to Angeles?" };

async function login() {
  const res = await call("/api/admin/login", { method: "POST", body: { username: "admin", password: "secret-pass" } });
  assert.equal(res.status, 200);
  return (await res.json()).token;
}

test("public inquiry is saved", async () => {
  const res = await call("/api/inquiries", { method: "POST", body: good });
  assert.equal(res.status, 201);
});

test("inquiry validation rejects bad input", async () => {
  for (const bad of [{ ...good, name: "" }, { ...good, email: "nope" }, { ...good, bottles: 0 }, { ...good, message: "" }]) {
    const res = await call("/api/inquiries", { method: "POST", body: bad });
    assert.equal(res.status, 400);
  }
});

test("turnstile: missing token is rejected when a secret is set", async () => {
  process.env.TURNSTILE_SECRET_KEY = "x";
  const res = await call("/api/inquiries", { method: "POST", body: good });
  delete process.env.TURNSTILE_SECRET_KEY;
  assert.equal(res.status, 400);
  assert.equal((await res.json()).code, "turnstile");
});

test("admin routes need a login", async () => {
  assert.equal((await call("/api/inquiries")).status, 401);
  assert.equal((await call("/api/inquiries", { token: "fake" })).status, 401);
  assert.equal((await call("/api/product", { method: "PUT", body: {} })).status, 401);
});

test("wrong password fails", async () => {
  const res = await call("/api/admin/login", { method: "POST", body: { username: "admin", password: "wrong" } });
  assert.equal(res.status, 401);
});

test("admin can read, mark read, and delete inquiries", async () => {
  const token = await login();
  const list = await (await call("/api/inquiries", { token })).json();
  assert.equal(list.length, 1);
  assert.equal(list[0].is_read, false);
  const id = list[0].id;

  const marked = await call(`/api/inquiries/${id}`, { method: "PATCH", body: { isRead: true }, token });
  assert.equal((await marked.json()).is_read, true);

  // deleting "unread" must not touch the read one
  assert.equal((await (await call("/api/inquiries?status=unread", { method: "DELETE", token })).json()).deleted, 0);
  assert.equal((await (await call("/api/inquiries?status=read", { method: "DELETE", token })).json()).deleted, 1);
  assert.equal((await call(`/api/inquiries/${id}`, { method: "DELETE", token })).status, 404);
});

test("product: public read, admin update, validation", async () => {
  const before = await (await call("/api/product")).json();
  assert.equal(before.name, "Signature Vinegar");

  const token = await login();
  const bad = await call("/api/product", { method: "PUT", token, body: { name: "X", price: "abc", inStock: true } });
  assert.equal(bad.status, 400);

  const ok = await call("/api/product", {
    method: "PUT", token,
    body: { name: "Cane Vinegar", price: 149.5, size: "500 ml", description: "Tangy.", ingredients: "Sugarcane juice", inStock: false },
  });
  assert.equal(ok.status, 200);
  const after = await (await call("/api/product")).json();
  assert.deepEqual(after, { name: "Cane Vinegar", price: 149.5, size: "500 ml", description: "Tangy.", ingredients: "Sugarcane juice", inStock: false });
});

test("config and static pages are served", async () => {
  assert.equal((await call("/api/config")).status, 200);
  assert.equal((await fetch(base + "/")).status, 200);
  assert.equal((await fetch(base + "/product")).status, 200);
  assert.equal((await fetch(base + "/server/server.js")).status, 404);
  assert.equal((await fetch(base + "/.env")).status, 404);
});
