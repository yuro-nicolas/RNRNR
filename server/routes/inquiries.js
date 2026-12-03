import { Router } from "express";
import * as Inquiries from "../db/inquiries.js";
import { requireAdmin } from "../middleware/adminAuth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { validateInquiry } from "../lib/inquiryValidation.js";
import { sendInquiryAlert } from "../lib/inquiryEmail.js";
import { checkTurnstile } from "../lib/turnstile.js";

export const inquiriesRouter = Router();

const inquiryLimit = rateLimit({ max: 10, windowMinutes: 15, message: "Too many inquiries sent. Please try again later." });

const isValidId = (v) => Number.isInteger(v) && v > 0 && v <= 2147483647;

// POST /api/inquiries  { name, email, phone, bottles, message, turnstileToken }  (public)
inquiriesRouter.post("/", inquiryLimit, async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const { errors, values } = validateInquiry(body);
    const firstError = Object.values(errors)[0];
    if (firstError) return res.status(400).json({ error: firstError, fields: errors });

    // Last, because a token only works once: a typing mistake shouldn't use it up.
    const turnstile = await checkTurnstile(body.turnstileToken, req.ip);
    if (turnstile === "rejected") {
      return res.status(400).json({ code: "turnstile", error: "We couldn't confirm you're a person. Please try sending again." });
    }
    if (turnstile === "unavailable") {
      return res.status(503).json({ code: "turnstile", error: "Our spam check isn't responding right now. Please try again in a few minutes." });
    }

    const created = await Inquiries.create(values);
    res.status(201).json({ id: created.id });
    // After the reply on purpose: a slow or failed email can't affect the visitor.
    sendInquiryAlert({ inquiry: created });
  } catch (err) {
    next(err);
  }
});

// GET /api/inquiries (admin)
inquiriesRouter.get("/", requireAdmin, async (req, res, next) => {
  try {
    res.json(await Inquiries.getAll());
  } catch (err) {
    next(err);
  }
});

// DELETE /api/inquiries?status=read|unread (admin). Never both at once.
inquiriesRouter.delete("/", requireAdmin, async (req, res, next) => {
  const { status } = req.query;
  if (status !== "read" && status !== "unread") return res.status(400).json({ error: 'status must be "read" or "unread"' });
  try {
    res.json({ deleted: await Inquiries.removeByReadState(status === "read") });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/inquiries/:id  { isRead } (admin)
inquiriesRouter.patch("/:id", requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!isValidId(id) || typeof req.body?.isRead !== "boolean") return res.status(400).json({ error: "isRead must be true or false" });
    const updated = await Inquiries.setRead(id, req.body.isRead);
    if (!updated) return res.status(404).json({ error: "Inquiry not found" });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/inquiries/:id (admin)
inquiriesRouter.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!isValidId(id)) return res.status(400).json({ error: "Invalid id" });
    if (!(await Inquiries.remove(id))) return res.status(404).json({ error: "Inquiry not found" });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
