// POST /api/orders: prices the cart again from the catalogue (never trusts the browser's totals) and saves it in YETZIA's database.
// shortcut: no rate limit; add a Vercel Firewall rule on /api/orders if it is ever spammed.
const { catalogue, db, dbReady } = require('./_db');

const s = (v, max) => String(v ?? '').trim().slice(0, max);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PHONE = /^0?5\d-?\d{7}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// keep only the options the site offers, with length caps (they are stored and shown to the owner)
function cleanOpt(o) {
  o = o && typeof o === 'object' ? o : {};
  const x = {};
  if (o.size) x.size = s(o.size, 4);
  if (o.version === 'player') x.version = 'player';
  if (o.print && (o.print.name || o.print.number)) x.print = { name: s(o.print.name, 16), number: s(o.print.number, 3) };
  if (Array.isArray(o.patches) && o.patches.length) x.patches = o.patches.slice(0, 6).map(p => s(p, 40));
  if (o.long) x.long = true;
  if (o.shorts) { x.shorts = true; x.shortsSize = s(o.shortsSize, 4); }
  if (o.to) x.to = s(o.to, 30);
  if (o.msg) x.msg = s(o.msg, 140);
  return x;
}

function cleanCustomer(f) {
  f = f && typeof f === 'object' ? f : {};
  const c = {
    first: s(f.first, 40), last: s(f.last, 40), phone: s(f.phone, 12).replace(/\D/g, ''), email: s(f.email, 100),
    city: s(f.city, 60), street: s(f.street, 80), house: s(f.house, 10), apt: s(f.apt, 10), zip: s(f.zip, 7),
    note: s(f.note, 300), gift: !!f.gift, news: !!f.news,
  };
  if (!c.first || !c.last || !c.city || !c.street || !c.house) return [null, 'יש למלא את כל השדות המסומנים'];
  if (!PHONE.test(s(f.phone, 12))) return [null, 'מספר הטלפון לא תקין (לדוגמה 050-1234567)'];
  if (!EMAIL.test(c.email)) return [null, 'כתובת האימייל לא תקינה'];
  if (!f.terms) return [null, 'צריך לאשר את התקנון'];
  return [c];
}

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!dbReady()) return res.status(503).json({ error: 'ההזמנות באתר עוד לא פתוחות. נסו שוב בקרוב.' });
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  if (!UUID.test(b.key || '')) return res.status(400).json({ error: 'בקשה לא תקינה. רעננו את הדף ונסו שוב.' });

  const { P, find } = catalogue();
  const raw = Array.isArray(b.items) ? b.items : [];
  if (!raw.length || raw.length > 30) return res.status(400).json({ error: 'הסל ריק או גדול מדי' });
  const items = [];
  for (const i of raw) {
    const p = find(String(i?.id)), qty = Number(i?.qty);
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > 20) return res.status(400).json({ error: 'אחד הפריטים בסל כבר לא זמין. רעננו את הדף ונסו שוב.' });
    items.push({ id: p.id, opt: cleanOpt(i.opt), qty });
  }
  const [customer, bad] = cleanCustomer(b.form);
  if (!customer) return res.status(400).json({ error: bad });

  const q = P.quote(items, find, b.coupon);
  const lines = items.map(i => ({ ...i, name: find(i.id).n, price: P.linePrice(find(i.id), i.opt) }));
  const row = {
    idempotency_key: b.key, status: 'pending_payment', lines, customer, delivery_id: 'standard',
    subtotal: q.subtotal, discount: q.discount, delivery_fee: q.shipping, total: q.total, coupon: q.coupon || null,
  };
  const r = await db('orders?select=order_no,total', { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify(row) });
  if (r.status === 409) { // the same checkout sent twice: answer with the order already saved
    const [o] = await (await db('orders?select=order_no,total&idempotency_key=eq.' + b.key)).json();
    if (o) return res.status(200).json(o);
  }
  if (!r.ok) { console.error('order insert failed', r.status, await r.text()); return res.status(500).json({ error: 'משהו השתבש בשמירת ההזמנה. נסו שוב בעוד רגע.' }); }
  const [o] = await r.json();
  return res.status(201).json(o);
}

module.exports = handler;
module.exports.cleanOpt = cleanOpt;
module.exports.cleanCustomer = cleanCustomer;
