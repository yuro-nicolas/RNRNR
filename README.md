# RNRNR: vinegar shop

A small site for one locally made vinegar. Visitors send an **inquiry** (no cart or checkout).
The owner gets an email and can read inquiries and edit the product in an admin area.

- `public/` the pages (plain HTML, Inter font) and their small scripts in `public/js/`
- `server/` Express API + Postgres, serves `public/` too, so one command runs everything

How an inquiry travels: form → Cloudflare Turnstile check → saved in Postgres → email through Resend → shows in Admin > Inquiries.

## Run on localhost

1. Install Node 20+ and have a Postgres database (a free Neon database works).
2. Set up the settings file:
   ```
   copy .env.example .env        (Mac/Linux: cp .env.example .env)
   ```
   Put your database address in `DATABASE_URL`.
3. Make your admin password hash, and paste the printed line into `.env`:
   ```
   npm run hash -- "choose-a-password"
   ```
4. Install, create the tables, and start:
   ```
   npm install
   npm run db:setup
   npm run dev
   ```
5. Open http://localhost:3000 (site), http://localhost:3000/admin/login.html (admin).

The server restarts by itself when you change server files. For page changes, refresh the browser.
After a `git pull`, run `npm install` again if `package.json` changed.

## Settings (`.env`)

| Setting | What it does |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` | Admin login (hash from `npm run hash`) |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Spam check. The ones in `.env.example` are Cloudflare's test keys (always pass), fine for localhost |
| `RESEND_API_KEY`, `INQUIRY_ALERT_EMAIL` | Email alerts. Leave empty on localhost: the alert prints in the terminal instead |
| `SITE_URL` | Public address, used for the link in the email |

Until you verify a domain in Resend, `INQUIRY_ALERT_EMAIL` must be the email on your Resend account.

## Going live (checklist)

- Create real Turnstile keys (Cloudflare dashboard) and set both in the host's settings
- Set `RESEND_API_KEY`, `INQUIRY_ALERT_EMAIL`, `SITE_URL`
- Use a strong admin password and keep `.env` out of git (it is already ignored)
- Run `npm run db:setup` once against the live database, then `npm start`
- Admin logins end when the server restarts (by design, one admin account)

## Tests

`npm test` runs the API tests against an in-memory database (no setup needed).

## Hosting a preview (Render + Neon)

1. Create the tables once, from your own computer, against the live database: put the Neon address in `.env` as `DATABASE_URL`, then run `npm run db:setup`.
2. On render.com choose New > Blueprint, connect this GitHub repo; it reads `render.yaml`.
3. Fill in the settings Render asks for (same names as `.env.example`). Set `SITE_URL` to the address Render gives you.
4. After the first deploy, open `/health`. It should say `{"status":"ok"}`.

The free plan sleeps after about 15 minutes without visitors, so the first load can take up to a minute.
Admin logins also end when it sleeps. `NOINDEX=true` keeps the preview out of Google.
