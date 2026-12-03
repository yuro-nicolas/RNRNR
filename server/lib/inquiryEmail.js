/* ---------------------------------------------------------
   Emails a new inquiry to the shop owner through Resend. Runs only on the
   server, so the API key never reaches the browser.

   RESEND_API_KEY       turns real emails on (otherwise the alert is printed
                        in the terminal, handy on localhost)
   INQUIRY_ALERT_EMAIL  where alerts go
   RESEND_FROM          optional sender once a domain is verified

   Resend's default sender can only deliver to the address on the Resend
   account, so INQUIRY_ALERT_EMAIL must be that address until a domain is verified.
---------------------------------------------------------- */
const RESEND_URL = "https://api.resend.com/emails";
const DEFAULT_FROM = "Aslam King <onboarding@resend.dev>";
const TIMEOUT_MS = 10000;

// Everything a visitor typed goes through this before it's put in the
// email's HTML, so it always shows as plain text.
export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTime(date) {
  return new Intl.DateTimeFormat("en-PH", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Manila" }).format(new Date(date));
}

export function buildInquiryEmail({ inquiry, siteUrl }) {
  const adminUrl = siteUrl ? `${siteUrl.replace(/\/+$/, "")}/admin/messages.html` : null;
  const rows = [
    ["Name", inquiry.name],
    ["Email", inquiry.email],
    ["Phone", inquiry.phone],
    ["Bottles", inquiry.bottles],
    ["Time", `${formatTime(inquiry.created_at)} (Philippine time)`],
  ].filter(([, value]) => value);

  // Line breaks in a subject could otherwise add email headers.
  const name = String(inquiry.name).replace(/[\r\n\t]+/g, " ").slice(0, 100);

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111">
<h2 style="margin:0 0 12px;font-size:20px">New inquiry from the website</h2>
<table style="border-collapse:collapse">
${rows.map(([label, value]) => `<tr><td style="padding:3px 16px 3px 0;color:#5C5C5C;vertical-align:top">${escapeHtml(label)}</td><td style="padding:3px 0">${escapeHtml(value)}</td></tr>`).join("\n")}
</table>
<p style="margin:16px 0 4px;color:#5C5C5C">Message</p>
<div style="white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;background:#F3F1EE">${escapeHtml(inquiry.message)}</div>
${adminUrl ? `<p style="margin-top:16px"><a href="${escapeHtml(adminUrl)}">Open inquiries in the admin page</a></p>` : ""}
</div>`;

  const text = [
    "New inquiry from the website",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Message:",
    inquiry.message,
    ...(adminUrl ? ["", `Admin page: ${adminUrl}`] : []),
  ].join("\n");

  return { subject: `New inquiry from ${name}`, html, text };
}

/** Sends the alert. Never throws: the inquiry is already saved and the visitor told, so a failure is only logged. */
export async function sendInquiryAlert({ inquiry }) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.INQUIRY_ALERT_EMAIL;
  const email = buildInquiryEmail({ inquiry, siteUrl: process.env.SITE_URL });

  if (!apiKey || !to) {
    console.log(`[email not configured] ${email.subject}\n${email.text}`);
    return;
  }

  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.RESEND_FROM || DEFAULT_FROM, to: [to], reply_to: inquiry.email, ...email }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.error(`Inquiry ${inquiry.id}: email alert refused by Resend (${res.status})`);
  } catch (err) {
    console.error(`Inquiry ${inquiry.id}: email alert failed (${err.name})`);
  }
}
