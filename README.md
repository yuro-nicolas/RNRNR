# Vinegar shop: static front-end (Design 4, gold accent)

Plain HTML, no build step. Open `index.html` in a browser.

- Storefront: index, shop, product, about, contact, faq, cart, checkout, confirmation
- Admin screens: admin/login, admin/orders, admin/product, admin/messages (layout only, noindex)
- Fonts: Inter + Instrument Serif via Google Fonts
- Placeholders in [SQUARE BRACKETS] (brand, prices, contact details) are for you to fill in
- These are static layouts: buttons and forms do nothing yet. Wiring (Turnstile, Resend email,
  admin login, orders/stock, payments) is in the "Vinegar Site: Feature Setup Guide" doc.
- To build it for real, move each page into a React component (Vite + React Router) and
  replace the repeated blocks with data from your API.
