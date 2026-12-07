// Self-check for api/orders.js with a fake database: node scripts/check-orders.js
const assert = require('assert');
process.env.SUPABASE_URL = 'https://db.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_test';
const handler = require('../api/orders');
const { catalogue } = require('../api/_db');

let saved = [];
global.fetch = async (url, init = {}) => {
  if (init.method === 'POST') {
    const row = JSON.parse(init.body);
    if (saved.some(r => r.idempotency_key === row.idempotency_key)) return { status: 409, ok: false, text: async () => 'dup' };
    saved.push({ ...row, order_no: 1000 + saved.length + 1 });
    return { status: 201, ok: true, json: async () => [{ order_no: saved.at(-1).order_no, total: row.total }] };
  }
  const key = /idempotency_key=eq\.(.+)$/.exec(url)[1];
  return { ok: true, json: async () => saved.filter(r => r.idempotency_key === key).map(r => ({ order_no: r.order_no, total: r.total })) };
};
const call = body => new Promise(done => { const res = { code: 0, status(c) { this.code = c; return this; }, json(j) { done({ code: this.code, j }); } }; handler({ method: 'POST', body }, res); });
const form = { first: 'דנה', last: 'כהן', phone: '050-1234567', email: 'a@b.co', city: 'חיפה', street: 'הרצל', house: '5', terms: 'on' };
const key = '11111111-2222-4333-8444-555555555555';

(async () => {
  const { P, find } = catalogue();
  // one shirt with name+number and 3XL, plus a gift card; YETZIA10 coupon; the browser claims a price of 1
  const items = [{ id: 'barca-home-26', opt: { size: '3XL', print: { name: 'MESSI', number: '10' } }, qty: 1, p: 1 }, { id: 'gift-100', opt: { to: 'יוסי' }, qty: 1 }];
  const r = await call({ key, items, coupon: 'yetzia10', form, total: 1 });
  assert.strictEqual(r.code, 201, JSON.stringify(r.j));
  const exp = P.quote(items.map(({ id, opt, qty }) => ({ id, opt, qty })), find, 'YETZIA10');
  assert.strictEqual(saved[0].total, exp.total); assert.strictEqual(r.j.total, exp.total);
  assert.strictEqual(+(saved[0].subtotal - saved[0].discount + saved[0].delivery_fee).toFixed(2), saved[0].total); // the database's total check
  assert.strictEqual(saved[0].coupon, 'YETZIA10'); assert.strictEqual(saved[0].lines[0].price, 89.7);
  // the same checkout sent twice returns the same order, no second row
  const again = await call({ key, items, coupon: 'yetzia10', form });
  assert.deepStrictEqual([again.code, again.j.order_no, saved.length], [200, r.j.order_no, 1]);
  // rejects: bad phone, unknown product, fake gift value, no terms, bad qty
  const k2 = '11111111-2222-4333-8444-555555555556';
  for (const [body, why] of [
    [{ key: k2, items, form: { ...form, phone: '123' } }, 'phone'],
    [{ key: k2, items: [{ id: 'nope', qty: 1 }], form }, 'unknown id'],
    [{ key: k2, items: [{ id: 'gift-1', qty: 1 }], form }, 'gift value'],
    [{ key: k2, items, form: { ...form, terms: '' } }, 'terms'],
    [{ key: k2, items: [{ id: 'barca-home-26', qty: 0 }], form }, 'qty'],
    [{ key: 'x', items, form }, 'key'],
  ]) assert.strictEqual((await call(body)).code, 400, why);
  assert.strictEqual(saved.length, 1);
  console.log('orders self-check ok: total', saved[0].total);
})().catch(e => { console.error(e); process.exit(1); });
