import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inquiriesRouter } from "./routes/inquiries.js";
import { productRouter } from "./routes/product.js";
import { adminAuthRouter } from "./routes/adminAuth.js";

const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");

export function createApp() {
  const app = express();

  // Behind a host's proxy, req.ip would otherwise be the proxy's address,
  // which would make the rate limits useless.
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use((req, res, next) => {
    // NOINDEX=true on a preview site keeps search engines from listing it.
    if (process.env.NOINDEX === "true") res.set("X-Robots-Tag", "noindex, nofollow");
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "same-origin",
      // Pages use inline styles, so style-src allows them; scripts are files only.
      "Content-Security-Policy": [
        "default-src 'self'",
        "script-src 'self' https://challenges.cloudflare.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src https://fonts.gstatic.com",
        "img-src 'self' data:",
        "connect-src 'self'",
        "frame-src https://challenges.cloudflare.com",
        "frame-ancestors 'none'",
      ].join("; "),
    });
    next();
  });

  app.use(express.json({ limit: "20kb" }));

  app.get("/health", (req, res) => res.json({ status: "ok" }));

  // Public settings the browser needs. The Turnstile SITE key is meant to be public.
  app.get("/api/config", (req, res) => res.json({ turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || null }));

  app.use("/api/inquiries", inquiriesRouter);
  app.use("/api/product", productRouter);
  app.use("/api/admin", adminAuthRouter);
  app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

  app.use(express.static(PUBLIC_DIR, { extensions: ["html"] }));

  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  });

  return app;
}

// Start listening only when run directly (tests import createApp instead).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const PORT = process.env.PORT || 3000;
  createApp().listen(PORT, () => console.log(`RNRNR running at http://localhost:${PORT}`));
}
