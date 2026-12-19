// Vercel serverless function: receives the consultation form and emails it to the temple.
// Required environment variables (Vercel > Project > Settings > Environment Variables):
//   RESEND_API_KEY      API key from resend.com
//   CONSULT_TO_EMAIL    where requests are delivered (e.g. hello@okinifatemple.com.ng)
//   CONSULT_FROM_EMAIL  optional; a sender on a domain verified in Resend
//                       (defaults to Resend's test sender "onboarding@resend.dev")

const LABELS = {
  service: { reading: "Ifá reading", ebo: "Ẹbọ & cleansing", ori: "Orí & destiny counsel", counsel: "Spiritual counsel", naming: "Naming ceremony", itefa: "Ìtẹ́fá guidance", relationships: "Marriage & relationships", business: "Business, career & travel", home: "Home & business blessing", unsure: "Not sure yet" },
  mode: { "in-person": "In person at the temple", remote: "Remote (phone or video)" },
  location: { eruwa: "Head office, Eruwa (Oyo State)", ikotun: "Branch office, Ikotun (Lagos State)", remote: "No preference / remote session" }
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clean = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max) : "");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};

  // Honeypot: pretend success so bots learn nothing
  if (clean(body["bot-field"], 100)) return res.status(200).json({ ok: true });

  const d = {
    name: clean(body.name, 120),
    phone: clean(body.phone, 40),
    email: clean(body.email, 160),
    service: clean(body.service, 40),
    mode: clean(body.mode, 40),
    location: clean(body.location, 40),
    message: clean(body.message, 2000)
  };

  const errors = [];
  if (d.name.length < 2) errors.push("name");
  if (!/^[+()\d\s.-]{7,25}$/.test(d.phone)) errors.push("phone");
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) errors.push("email");
  if (errors.length) return res.status(400).json({ ok: false, error: "Invalid fields", fields: errors });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONSULT_TO_EMAIL;
  if (!key || !to) return res.status(503).json({ ok: false, error: "Email delivery is not configured" });

  const rows = [
    ["Name", d.name], ["Phone / WhatsApp", d.phone], ["Email", d.email || "Not given"],
    ["Service", LABELS.service[d.service] || d.service], ["Format", LABELS.mode[d.mode] || d.mode],
    ["Location", LABELS.location[d.location] || d.location], ["Note", d.message || "None"]
  ];
  const html = `<h2 style="font-family:Georgia,serif">New consultation request</h2>
<table cellpadding="8" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:15px">
${rows.map(([k, v]) => `<tr><td style="border-bottom:1px solid #e5dcc8"><b>${esc(k)}</b></td><td style="border-bottom:1px solid #e5dcc8;white-space:pre-wrap">${esc(v)}</td></tr>`).join("")}
</table>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `Okin Ifa Temple website <${process.env.CONSULT_FROM_EMAIL || "onboarding@resend.dev"}>`,
        to: to.split(",").map((s) => s.trim()).filter(Boolean),
        reply_to: d.email || undefined,
        subject: `Consultation request from ${d.name}`,
        html, text
      })
    });
    if (!r.ok) {
      console.error("Resend error", r.status, await r.text());
      return res.status(502).json({ ok: false, error: "Could not deliver the message" });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Consult handler error", err);
    return res.status(502).json({ ok: false, error: "Could not deliver the message" });
  }
};
