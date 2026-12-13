// Vercel serverless function: receives a lead from the landing page
// and forwards it to the Google Apps Script that writes to the sheet.
// SHEET_WEBHOOK_URL = the Apps Script "Web app" URL (ends with /exec),
// set in Vercel > Project > Settings > Environment Variables.

function cleanPhone(v) {
  let d = String(v || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+972')) d = '0' + d.slice(4);
  else if (d.startsWith('972')) d = '0' + d.slice(3);
  return d.replace(/\D/g, '');
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method' });
  }
  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  if (body.website) return res.status(200).json({ ok: true }); // honeypot

  const name = String(body.name || '').trim().slice(0, 80);
  const phone = cleanPhone(body.phone);
  if (name.length < 2) return res.status(400).json({ ok: false, error: 'name' });
  if (!/^0(5\d{8}|7\d{8}|[2-489]\d{7})$/.test(phone)) {
    return res.status(400).json({ ok: false, error: 'phone' });
  }

  const url = process.env.SHEET_WEBHOOK_URL;
  if (!url) return res.status(500).json({ ok: false, error: 'not-configured' });

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, secret: process.env.SHEET_SECRET || '' }),
      redirect: 'follow'
    });
    const text = await r.text();
    let data = {};
    try { data = JSON.parse(text); } catch {}
    if (!r.ok || !data.ok) {
      console.error('Sheet error', r.status, text.slice(0, 300));
      return res.status(502).json({ ok: false, error: 'sheet' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Sheet fetch failed', err);
    return res.status(502).json({ ok: false, error: 'sheet' });
  }
};
