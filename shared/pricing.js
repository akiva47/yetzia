/* YETZIA prices: one copy shared by the browser (window.KG_PRICING) and the order server (api/orders.js),
   so the price a customer sees is the price the server charges. */
(function (root) {
  const PRICE = { print: 9.9, size3xl: 4.9, patch: 4.9, player: 20, longSleeve: 15, shorts: 30, shipping: 14.9, freeShipFrom: 2 };
  const GIFTS = [100, 150, 200, 300, 500];
  const COUPONS = { YETZIA10: 0.1, FRIEND15: 0.15 };
  const r1 = n => Math.round(n * 10) / 10;

  function linePrice(p, o = {}) {
    let v = p.p;
    if (o.size === '3XL') v += PRICE.size3xl;
    if (o.print && (o.print.name || o.print.number)) v += PRICE.print;
    if (o.version === 'player') v += PRICE.player;
    if (o.long) v += PRICE.longSleeve;
    if (o.shorts) v += PRICE.shorts;
    v += (o.patches || []).length * PRICE.patch;
    return r1(v);
  }

  // items: [{ id, opt, qty }]; find(id) returns the product
  function quote(items, find, coupon) {
    const count = items.reduce((s, i) => s + i.qty, 0);
    const subtotal = r1(items.reduce((s, i) => s + linePrice(find(i.id), i.opt) * i.qty, 0));
    const shipping = count === 0 || count >= PRICE.freeShipFrom ? 0 : PRICE.shipping;
    const code = String(coupon || '').trim().toUpperCase();
    const discount = COUPONS[code] ? r1(subtotal * COUPONS[code]) : 0;
    return { count, subtotal, shipping, discount, total: r1(subtotal + shipping - discount), coupon: COUPONS[code] ? code : '' };
  }

  root.KG_PRICING = { PRICE, GIFTS, COUPONS, linePrice, quote };
})(typeof window !== 'undefined' ? window : globalThis);
