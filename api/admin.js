// Owner orders page backend (admin.html). Every request carries the owner's password in the x-admin-password header.
// GET: the latest 200 orders. PATCH { order_no, status }: change an order's status.
// shortcut: no lockout after wrong passwords; use a long password, and add a Vercel Firewall rule on /api/admin if it is attacked.
const crypto = require('crypto');
const { db, dbReady } = require('./_db');

const STATUSES = ['pending_payment', 'paid', 'sent_to_supplier', 'supplier_issue', 'shipped', 'completed', 'cancelled', 'refunded', 'failed'];
const hash = v => crypto.createHash('sha256').update(String(v)).digest();
const passwordOk = given => !!process.env.ADMIN_PASSWORD && crypto.timingSafeEqual(hash(given ?? ''), hash(process.env.ADMIN_PASSWORD));

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  if (!dbReady() || !process.env.ADMIN_PASSWORD) return res.status(503).json({ error: 'מסך הניהול עוד לא הוגדר' });
  if (!passwordOk(req.headers['x-admin-password'])) return res.status(401).json({ error: 'סיסמה שגויה' });

  if (req.method === 'GET') {
    const r = await db('orders?select=order_no,created_at,status,lines,customer,subtotal,discount,delivery_fee,total,coupon&order=created_at.desc&limit=200');
    if (!r.ok) { console.error('orders list failed', r.status, await r.text()); return res.status(500).json({ error: 'טעינת ההזמנות נכשלה' }); }
    return res.status(200).json(await r.json());
  }
  if (req.method === 'PATCH') {
    const { order_no, status } = req.body || {};
    if (!Number.isInteger(order_no) || !STATUSES.includes(status)) return res.status(400).json({ error: 'בקשה לא תקינה' });
    const r = await db('orders?order_no=eq.' + order_no, { method: 'PATCH', body: JSON.stringify({ status, ...(status === 'paid' ? { paid_at: new Date().toISOString() } : {}), ...(status === 'cancelled' ? { cancelled_at: new Date().toISOString() } : {}) }) });
    if (!r.ok) { console.error('status update failed', r.status, await r.text()); return res.status(500).json({ error: 'העדכון נכשל' }); }
    return res.status(200).json({ ok: true });
  }
  return res.status(405).json({ error: 'GET or PATCH only' });
};
