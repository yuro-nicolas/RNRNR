/* ---------------------------------------------------------
   A plain in-memory, per-IP request limit, in the same style as the
   login limiter in adminAuth.js. It resets on server restart, which
   is an accepted tradeoff for a project this size.
---------------------------------------------------------- */
export function rateLimit({ max, windowMinutes, message }) {
  const windowMs = windowMinutes * 60 * 1000;
  const hits = new Map(); // ip -> { count, resetAt }

  return (req, res, next) => {
    const now = Date.now();
    for (const [ip, record] of hits) {
      if (record.resetAt <= now) hits.delete(ip);
    }

    const record = hits.get(req.ip) || { count: 0, resetAt: now + windowMs };
    if (record.count >= max) {
      res.set("Retry-After", String(Math.ceil((record.resetAt - now) / 1000)));
      return res.status(429).json({ error: message });
    }

    record.count += 1;
    hits.set(req.ip, record);
    next();
  };
}
