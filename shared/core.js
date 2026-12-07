/* YETZIA (יציע) core.
   Catalogue data: window.KG_DATA (built by scrape/build_data.py from the source catalogue).
   Everything here is UI-agnostic: catalogue queries, pricing, cart, wishlist, size advice, a11y, router. */
(function () {
  const D = window.KG_DATA;
  // Brand config — the placeholders (WhatsApp number, email) MUST be replaced with the real ones before launch.
  const BRAND = {
    he: 'יציע', en: 'YETZIA', tagline: 'לא קונים חולצה. מצטרפים ליציע.',
    wa: '972500000000', waIsPlaceholder: true, email: 'hello@yetzia.example',
    hours: 'א׳–ה׳ 9:00–20:00 · ו׳ 9:00–13:00 · שבת סגור',
  };
  // Wordmark: three stand tiers + Hebrew name. color = text/mark colour, acc = accent tier.
  const logoSVG = (color = 'currentColor', acc = '#19e36b', h = 34) => `<svg class="brand-logo" direction="ltr" height="${h}" viewBox="0 0 150 40" role="img" aria-label="יציע — YETZIA"><g transform="translate(118 6)"><rect x="0" y="0" width="30" height="7" rx="3.5" fill="${acc}"/><rect x="4" y="10.5" width="22" height="7" rx="3.5" fill="${color}"/><rect x="8" y="21" width="14" height="7" rx="3.5" fill="${color}"/></g><text x="110" y="29" text-anchor="end" font-family="Heebo, Rubik, system-ui, sans-serif" font-weight="900" font-size="30" fill="${color}" letter-spacing="-.5">יציע</text><text x="148" y="39" text-anchor="end" font-family="system-ui, sans-serif" font-weight="800" font-size="6.5" letter-spacing="2.6" fill="${color}" opacity=".7">YETZIA</text></svg>`;
  const IMG_HOST = 'https://kitgoil.com';
  const LS = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem('kg_' + k)) ?? d; } catch { return d; } },
    set: (k, v) => localStorage.setItem('kg_' + k, JSON.stringify(v)),
  };

  /* ---------- catalogue ---------- */
  const teams = Object.fromEntries(D.teams.map(t => [t.id, t]));
  const leagues = Object.fromEntries(D.leagues.map(l => [l.id, l]));
  const byId = Object.fromEntries(D.products.map(p => [p.id, p]));

  const KINDS = {
    gift: 'כרטיס מתנה', home: 'בית', away: 'חוץ', third: 'שלישית', fourth: 'רביעית', special: 'מהדורה מיוחדת',
    retro: 'רטרו', gk: 'שוער', training: 'אימון', tracksuit: 'אימונית', shorts: 'מכנס', set: 'סט',
  };
  const AUDS = { men: 'גברים', women: 'נשים', kids: 'ילדים' };
  // Men, women and kids are separate departments: a list always shows one. A search that names one picks it.
  const audOf = (q = {}) => AUDS[q.a] ? q.a : /נשים|אישה|נשי|women/i.test(q.q || '') ? 'women' : /ילד|kids/i.test(q.q || '') ? 'kids' : 'men';

  const img = (p, i = 0) => /^(https?:|data:)/.test(p.im[i] || p.im[0] || '') ? p.im[i] || p.im[0] : IMG_HOST + (p.im[i] || p.im[0] || '');
  const asset = path => IMG_HOST + path;
  const logo = t => IMG_HOST + '/team-marks/' + (typeof t === 'string' ? t : t.id) + (((typeof t === 'string' ? t : t.id) === 'israel') ? '.svg' : '.png');
  const leagueLogo = l => IMG_HOST + '/league-marks/' + (typeof l === 'string' ? l : l.id) + '.png';
  const team = p => teams[p.t] || { id: p.t, he: p.tn || p.t, en: p.t, c1: '#19e36b', c2: '#fff', league: '' };
  const initials = t => (t.en || t.he || '?').replace(/^(FC|AC|AS|SC)\s+/i, '').split(/[\s.-]+/).map(w => w[0]).join('').slice(0, 3).toUpperCase();
  const isNew = p => /26\/27|2026/.test(p.s || '') && p.k !== 'retro';

  // Hebrew-aware normalisation: drop geresh/quotes, unify final letters, lowercase latin.
  const FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const norm = s => (s || '').toLowerCase().replace(/[׳״'"`’.\-_/·]/g, ' ').replace(/[ךםןףץ]/g, c => FINALS[c]).replace(/\s+/g, ' ').trim();
  // Common Hebrew/English synonyms people type
  const SYN = { 'ריאל': 'real madrid', 'בארסה': 'barcelona', 'ברסה': 'barcelona', 'יונייטד': 'man utd', 'סיטי': 'man city', 'מסי': 'messi', 'רונאלדו': 'ronaldo', 'כריסטיאנו': 'ronaldo', 'נבחרת': '', 'חולצה': '', 'חולצת': '', 'של': '' };

  // search index built lazily (first search) so it can include player names on their shirts
  let hay = null;
  function buildHay() {
    hay = {};
    D.products.forEach(p => {
      const t = team(p);
      hay[p.id] = norm([p.n, t.he, t.en, t.alias, AUDS[p.a], KINDS[p.k], p.s, leagues[t.league]?.he, leagues[t.league]?.name, p.id].join(' '));
    });
    D.players.forEach(pl => playerShirts(pl).forEach(({ p }) => { hay[p.id] += ' ' + norm(pl.he + ' ' + pl.full + ' ' + pl.print); }));
  }

  function search(q, list = D.products) {
    let words = norm(q).split(' ').filter(Boolean).flatMap(w => (SYN[w] !== undefined ? norm(SYN[w]).split(' ') : [w])).filter(Boolean);
    if (!words.length) return list;
    if (!hay) buildHay();
    const scored = [];
    for (const p of list) {
      const h = hay[p.id]; let s = 0;
      for (const w of words) {
        if (h.includes(' ' + w) || h.startsWith(w)) s += 3; else if (h.includes(w)) s += 1; else { s = -1; break; }
      }
      if (s > 0) scored.push([s + (isNew(p) ? 0.5 : 0), p]);
    }
    return scored.sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }

  // Team suggestions for autocomplete
  function suggestTeams(q, n = 6) {
    const w = norm(q); if (!w) return [];
    return D.teams.filter(t => t.count && norm([t.he, t.en, t.alias].join(' ')).includes(w)).sort((a, b) => b.count - a.count).slice(0, n);
  }

  const SORTS = {
    pop: (a, b) => (b.pop || 0) - (a.pop || 0),
    new: (a, b) => (b.sy || 0) - (a.sy || 0),
    low: (a, b) => a.p - b.p,
    high: (a, b) => b.p - a.p,
    old: (a, b) => (a.sy || 0) - (b.sy || 0),
  };

  function filter(f = {}) {
    let L = D.products;
    if (f.a) L = L.filter(p => p.a === f.a);
    if (f.k) L = L.filter(p => (f.k === 'retro' ? p.k === 'retro' : p.k === f.k));
    if (f.t) L = L.filter(p => p.t === f.t);
    if (f.l) L = L.filter(p => team(p).league === f.l);
    if (f.g === 'nation') L = L.filter(p => team(p).type === 'nation');
    if (f.g === 'club') L = L.filter(p => team(p).type !== 'nation');
    if (f.s) L = L.filter(p => p.s === f.s);
    if (f.y1 || f.y2) L = L.filter(p => p.sy && p.sy >= (+f.y1 || 0) && p.sy <= (+f.y2 || 9999));
    if (f.max) L = L.filter(p => p.p <= +f.max);
    if (f.q) L = search(f.q, L);
    if (f.sort && SORTS[f.sort]) L = [...L].sort(SORTS[f.sort]);
    else if (!f.q) L = [...L].sort(SORTS.pop);
    return L;
  }

  // Facets for the current list (counts per value)
  function facets(L) {
    const c = (fn) => L.reduce((m, p) => { const v = fn(p); if (v) m[v] = (m[v] || 0) + 1; return m; }, {});
    return { a: c(p => p.a), k: c(p => p.k), l: c(p => team(p).league), t: c(p => p.t), s: c(p => p.s) };
  }

  const related = (p, n = 8) => D.products.filter(x => x.id !== p.id && x.t === p.t && x.a === p.a).sort((a, b) => Math.abs((a.sy || 0) - (p.sy || 0)) - Math.abs((b.sy || 0) - (p.sy || 0))).slice(0, n);
  const alsoLike = (p, n = 8) => D.products.filter(x => x.t !== p.t && x.k === p.k && x.a === p.a && team(x).league === team(p).league).sort(SORTS.pop).slice(0, n);
  const random = (f = {}) => { const L = filter(f).filter(p => p.k !== 'shorts'); return L[Math.floor(Math.random() * L.length)]; };

  /* ---------- pricing (add-on prices from the source catalogue) ---------- */
  const { PRICE, GIFTS, COUPONS, linePrice } = window.KG_PRICING; // shared/pricing.js: the order server uses the same file
  const SIZES = { men: ['S', 'M', 'L', 'XL', 'XXL', '3XL'], women: ['S', 'M', 'L', 'XL'], kids: ['16', '18', '20', '22', '24', '26', '28'] };
  // Kids sizes by age (16 = age 3–4 … 28 = age 12–13)
  const KID_AGE = { 16: '3–4', 18: '4–5', 20: '5–6', 22: '6–8', 24: '8–10', 26: '10–12', 28: '12–13' };
  const kidSizeForAge = age => { const a = +age; return a <= 4 ? '16' : a <= 5 ? '18' : a <= 6 ? '20' : a <= 8 ? '22' : a <= 10 ? '24' : a <= 12 ? '26' : '28'; };
  // Add-ons offered only on adult men's match shirts
  const addons = p => ({ player: !!p.pl && p.a === 'men', long: p.a === 'men' && ['home', 'away', 'third', 'fourth', 'special', 'gk'].includes(p.k), shorts: p.a === 'men' && ['home', 'away', 'third', 'fourth', 'special'].includes(p.k), print: !['shorts', 'tracksuit', 'training'].includes(p.k) });
  const sizesFor = (p, opt = {}) => (SIZES[p.a] || SIZES.men).filter(s => !(opt.version === 'player' && s === '3XL'));

  /* ---------- cart / wishlist / recent ---------- */
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => fn());
  const cart = {
    items: () => LS.get('cart', []).filter(i => byId[i.id]),
    add(id, opt = {}, qty = 1) {
      const items = cart.items(); const key = id + JSON.stringify(opt);
      const ex = items.find(i => i.key === key);
      if (ex) ex.qty += qty; else items.push({ key, id, opt, qty });
      LS.set('cart', items); emit();
    },
    qty(key, q) { let items = cart.items(); const i = items.find(x => x.key === key); if (!i) return; i.qty = q; items = items.filter(x => x.qty > 0); LS.set('cart', items); emit(); },
    remove(key) { LS.set('cart', cart.items().filter(i => i.key !== key)); emit(); },
    clear() { LS.set('cart', []); emit(); },
    count: () => cart.items().reduce((s, i) => s + i.qty, 0),
    quote: () => window.KG_PRICING.quote(cart.items(), id => byId[id], cart.coupon()),
    subtotal: () => cart.quote().subtotal,
    shipping: () => cart.quote().shipping,
    total: () => cart.quote().total,
    coupon: () => LS.get('coupon', ''),
    setCoupon(c) { const ok = COUPONS[c.trim().toUpperCase()]; LS.set('coupon', ok ? c.trim().toUpperCase() : ''); emit(); return !!ok; },
    discount: () => cart.quote().discount,
  };

  const wish = {
    list: () => LS.get('wish', []).filter(id => byId[id]),
    has: id => wish.list().includes(id),
    toggle(id) { const l = wish.list(); const i = l.indexOf(id); i < 0 ? l.unshift(id) : l.splice(i, 1); LS.set('wish', l); emit(); return i < 0; },
  };
  const recent = {
    list: () => LS.get('recent', []).filter(id => byId[id]),
    push(id) { LS.set('recent', [id, ...recent.list().filter(x => x !== id)].slice(0, 16)); },
  };
  // Favourite team: personalises the home page
  const fav = { get: () => LS.get('favTeam', ''), set: id => { LS.set('favTeam', id); emit(); } };

  /* ---------- size advisor (fan size table) ---------- */
  const SIZE_TABLE = [
    ['S', '69–71', '53–55', 162, 170, 50, 62], ['M', '71–73', '55–57', 170, 176, 62, 78],
    ['L', '73–75', '57–58', 176, 182, 78, 83], ['XL', '75–78', '58–60', 182, 190, 83, 90],
    ['XXL', '78–81', '60–62', 190, 195, 90, 97], ['3XL', '81–83', '62–64', 192, 197, 97, 104],
  ];
  function sizeAdvice(h, w, fit = 'regular', version = 'fan') {
    h = +h; w = +w; if (!h || !w) return null;
    const idx = r => Math.max(0, SIZE_TABLE.findIndex(x => r <= x[4]) < 0 ? SIZE_TABLE.length - 1 : SIZE_TABLE.findIndex(x => r <= x[4]));
    const byH = idx(h);
    let byW = SIZE_TABLE.findIndex(x => w <= x[6]); if (byW < 0) byW = SIZE_TABLE.length - 1;
    let i = Math.max(byH, byW); // between sizes → take the bigger
    if (fit === 'loose') i++;
    if (fit === 'tight') i--;
    if (version === 'player') i++; // player version runs tight: one size up
    i = Math.min(Math.max(i, 0), SIZE_TABLE.length - 1);
    let size = SIZE_TABLE[i][0];
    if (version === 'player' && size === '3XL') size = 'XXL';
    return { size, row: SIZE_TABLE[i], note: version === 'player' ? 'בגרסת שחקן החולצה צמודה — לקחנו מידה אחת גדולה. גרסת שחקן מגיעה עד XXL.' : (byH !== byW ? 'בין שתי מידות — המלצנו על הגדולה.' : '') };
  }

  /* ---------- players: a shirt from every club/season they played, with their name+number ---------- */
  function playerShirts(pl) {
    const out = [];
    for (const [tid, from, to, num] of pl.career) {
      D.products.filter(p => p.t === tid && p.a === 'men' && p.sy && p.sy >= from && p.sy <= to + 1 && ['home', 'away', 'third', 'retro', 'special', 'fourth'].includes(p.k))
        .forEach(p => out.push({ p, print: { name: pl.print, number: num } }));
    }
    const seen = new Set();
    return out.filter(x => !seen.has(x.p.id) && seen.add(x.p.id)).sort((a, b) => (b.p.sy || 0) - (a.p.sy || 0));
  }

  /* ---------- Hebrew helpers ---------- */
  const fmt = n => '₪' + (Math.round(n * 10) / 10).toLocaleString('he-IL', { minimumFractionDigits: n % 1 ? 1 : 0, maximumFractionDigits: 1 });
  const plural = (n, one, many) => (n === 1 ? one : n + ' ' + many);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kindLabel = p => (p.k === 'retro' ? 'רטרו' : p.k === 'gift' ? 'כרטיס מתנה' : 'חולצת ' + (KINDS[p.k] || ''));
  const title = p => p.n.split('—').slice(1).join('—').trim() || p.n;

  // Delivery window: 7–18 days, skip Shabbat in the estimate text
  function deliveryRange() {
    const add = d => { const x = new Date(); x.setDate(x.getDate() + d); return x; };
    const f = d => d.toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric' });
    return f(add(7)) + ' – ' + f(add(18));
  }

  // Israel time-aware support status (א׳–ה׳ 9–20, ו׳ 9–12, שבת סגור)
  function supportOpen() {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
    const d = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
    if (d <= 4) return h >= 9 && h < 20;
    if (d === 5) return h >= 9 && h < 12;
    return false;
  }
  const wa = text => 'https://wa.me/' + BRAND.wa + '?text=' + encodeURIComponent(text || 'היי יציע, יש לי שאלה על חולצה');
  const shareWa = p => 'https://wa.me/?text=' + encodeURIComponent('תראה את החולצה הזאת ביציע 🔥 ' + p.n + ' ' + location.href.split('#')[0] + '#/p/' + p.id);

  /* ---------- loyalty: נקודות יציע (1 point per ₪1, 100 points = ₪10) ---------- */
  const points = {
    balance: () => LS.get('points', 0),
    earn: total => Math.floor(total),
    add(n) { LS.set('points', points.balance() + n); emit(); },
  };

  /* ---------- group order: share the cart as a link, friends add theirs ---------- */
  const group = {
    link: () => location.href.split('#')[0] + '#/join?c=' + encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(cart.items().map(i => [i.id, i.opt, i.qty])))))),
    parse(c) { try { return JSON.parse(decodeURIComponent(escape(atob(c)))).filter(x => byId[x[0]]); } catch { return []; } },
  };

  /* ---------- digital gift cards (virtual products, not in the catalogue grid) ---------- */
  const giftImg = v => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#19e36b"/><stop offset="1" stop-color="#2f5bff"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><text x="300" y="250" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="90" fill="#fff">יציע</text><text x="300" y="370" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="110" fill="#fff">₪${v}</text><text x="300" y="450" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="40" fill="#fff" opacity=".85">כרטיס מתנה</text></svg>`);
  GIFTS.forEach(v => { byId['gift-' + v] = { id: 'gift-' + v, n: 'כרטיס מתנה — ₪' + v, d: 'כרטיס מתנה דיגיטלי ליציע, נשלח בוואטסאפ או במייל.', p: v, im: [giftImg(v)], t: 'gift', tn: 'כרטיס מתנה', a: 'men', k: 'gift', s: '', sy: 0, pa: [], pop: 0 }; });

  /* ---------- accessibility (Israeli Standard 5568 style toolbar) ---------- */
  const a11y = {
    get: () => LS.get('a11y', { font: 0, contrast: false, links: false, motion: false, readable: false }),
    set(k, v) { const s = a11y.get(); s[k] = v; LS.set('a11y', s); a11y.apply(); },
    reset() { LS.set('a11y', {}); a11y.apply(); },
    apply() {
      const s = a11y.get(), r = document.documentElement;
      r.style.fontSize = (100 + (s.font || 0) * 12.5) + '%';
      r.classList.toggle('a11y-contrast', !!s.contrast);
      r.classList.toggle('a11y-links', !!s.links);
      r.classList.toggle('a11y-motion', !!s.motion);
      r.classList.toggle('a11y-readable', !!s.readable);
    },
  };

  /* ---------- tiny hash router ---------- */
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
    return { name: parts[0] || 'home', args: parts.slice(1), q: Object.fromEntries(new URLSearchParams(qs || '')) };
  }
  const link = (name, args = [], q = {}) => '#/' + [name, ...args].map(encodeURIComponent).join('/') + (Object.keys(q).length ? '?' + new URLSearchParams(Object.entries(q).filter(([, v]) => v !== '' && v != null)) : '');

  /* ---------- prediction game (saved in this browser only) ---------- */
  const FIXTURES = [
    ['maccabi-ta', 'hapoel-ta'], ['maccabi-haifa', 'beitar'], ['hapoel-beer-sheva', 'maccabi-netanya'],
    ['bnei-sakhnin', 'hapoel-haifa'], ['hapoel-jerusalem', 'ironi-tiberias'], ['maccabi-pt', 'hapoel-pt'], ['ironi-ks', 'hapoel-rg'],
  ];
  const predict = {
    fixtures: () => FIXTURES.filter(([a, b]) => teams[a] && teams[b]),
    get: () => LS.get('predict', {}),
    set(i, side, v) { const s = predict.get(); s[i] = s[i] || [null, null]; s[i][side] = v; LS.set('predict', s); emit(); },
  };

  // Sends the order to the server (api/orders.js), which prices it again and saves it in YETZIA's database.
  // One key per checkout: a double click or a retry after a network error returns the same order instead of a second one.
  async function placeOrder(form) {
    if (!LS.get('orderKey', '')) LS.set('orderKey', crypto.randomUUID());
    let r, res = {};
    try {
      r = await fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: LS.get('orderKey', ''), items: cart.items().map(({ id, opt, qty }) => ({ id, opt, qty })), coupon: cart.coupon(), form }) });
      res = await r.json().catch(() => ({}));
    } catch { throw new Error('אין חיבור לאינטרנט. בדקו את החיבור ונסו שוב.'); }
    if (!r.ok) throw new Error(res.error || 'משהו השתבש בשליחת ההזמנה. נסו שוב.');
    const order = { id: String(res.order_no), at: new Date().toISOString(), items: cart.items(), total: +res.total, form };
    order.points = points.earn(order.total); points.add(order.points);
    LS.set('orders', [order, ...LS.get('orders', [])].slice(0, 20));
    LS.set('orderKey', ''); cart.clear(); LS.set('coupon', '');
    return order;
  }

  window.KG = {
    D, BRAND, logoSVG, points, group, GIFTS, teams, leagues, byId, KINDS, AUDS, audOf, PRICE, SIZES, SIZE_TABLE, IMG_HOST,
    img, asset, logo, leagueLogo, team, initials, isNew, norm, search, suggestTeams, filter, facets, related, alsoLike, random,
    sizesFor, linePrice, KID_AGE, kidSizeForAge, addons, cart, wish, recent, fav, sizeAdvice, playerShirts, fmt, plural, esc, kindLabel, title,
    deliveryRange, supportOpen, wa, shareWa, a11y, route, link, predict, placeOrder, LS,
    on: fn => listeners.add(fn),
  };
  a11y.apply();
})();
