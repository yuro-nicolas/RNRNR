import { Router } from "express";
import { login, logout, requireAdmin } from "../middleware/adminAuth.js";

export const adminAuthRouter = Router();

// POST /api/admin/login  { username, password }
adminAuthRouter.post("/login", (req, res) => {
  const { username, password } = req.body ?? {};
  const result = login(String(username ?? ""), String(password ?? ""), req.ip);
  if (result.error) return res.status(401).json({ error: result.error });
  res.json({ token: result.token });
});

// GET /api/admin/session: lets an admin page check a login is still valid.
adminAuthRouter.get("/session", requireAdmin, (req, res) => res.status(204).send());

// POST /api/admin/logout
adminAuthRouter.post("/logout", (req, res) => {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) logout(header.slice(7));
  res.status(204).send();
});
