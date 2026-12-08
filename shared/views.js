/* YETZIA views — shared page renderers. index.html styles these with its own CSS
   and supplies its own shell (header, home page, signature features) via window.SHELL. */
(function () {
  const { esc, fmt, img, logo, team, KINDS, AUDS, PRICE, link, cart, wish } = KG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const PAGE = 24;

  /* ---------- small pieces ---------- */
  const heart = id => `<button class="wish ${wish.has(id) ? 'on' : ''}" data-act="wish" data-id="${id}" aria-label="${wish.has(id) ? 'הסרה מהשמורים' : 'שמירה לשמורים'}" aria-pressed="${wish.has(id)}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4l1 1.5 1-1.5c.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg></button>`;
  const teamMark = (t, size = 28) => `<img class="mark" src="${logo(t)}" width="${size}" height="${size}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'mark mark-txt',textContent:'${esc(KG.initials(t))}',style:'background:${t.c1};color:${t.c2};width:${size}px;height:${size}px'}))">`;
  const badge = p => (KG.isNew(p) ? '<span class="badge new">חדש</span>' : p.k === 'retro' ? '<span class="badge retro">רטרו</span>' : '');

  function card(p, o = {}) {
    const t = team(p);
    const print = o.print ? `&pn=${encodeURIComponent(o.print.name)}&pnum=${o.print.number}` : '';
    return `<article class="card" data-id="${p.id}">
      <a class="card-img" href="#/p/${p.id}${print ? '?' + print.slice(1) : ''}" aria-label="${esc(p.n)}">
        <img src="${img(p, 0)}" alt="${esc(p.n)}" loading="lazy" width="600" height="600">
        ${p.im[1] ? `<img class="alt" src="${img(p, 1)}" alt="" loading="lazy" width="600" height="600">` : ''}
        ${badge(p)}
        ${o.print ? `<span class="badge print">${esc(o.print.name)} ${esc(o.print.number)}</span>` : ''}
      </a>
      ${heart(p.id)}
      <div class="card-body">
        <a class="card-team" href="${link('team', [t.id])}">${teamMark(t, 20)}<span>${esc(t.he)}</span></a>
        <a class="card-title" href="#/p/${p.id}">${esc(KG.kindLabel(p))}${p.s ? ' · ' + esc(p.s) : ''}${p.a !== 'men' ? ' · ' + AUDS[p.a] : ''}</a>
        <div class="card-foot"><span class="price">${fmt(p.p)}</span>
          <button class="quick" data-act="quick" data-id="${p.id}" aria-label="הוספה מהירה לסל">+ לסל</button></div>
      </div>
    </article>`;
  }

  function grid(list, o = {}) {
    if (!list.length) return `<div class="empty"><p>${o.emptyText || 'לא מצאנו חולצות כאלה.'}</p><a class="btn" href="#/shop">לכל החולצות</a></div>`;
    const n = o.limit || PAGE;
    return `<div class="grid ${o.cls || ''}">${list.slice(0, n).map(p => card(p.p ? p : p.p, o)).join('')}</div>
      ${list.length > n ? `<div class="more-wrap"><button class="btn ghost" data-act="more" data-n="${n}">עוד ${Math.min(PAGE, list.length - n)} חולצות <small>(${list.length - n} נוספות)</small></button></div>` : ''}`;
  }
  const rail = (title, list, href, o = {}) => list.length ? `<section class="rail"><div class="rail-head"><h2>${title}</h2>${href ? `<a href="${href}">לכל ה${o.allWord || 'חולצות'} ←</a>` : ''}</div>
    <div class="rail-track" tabindex="0">${list.map(p => (p.p && p.print ? card(p.p, { print: p.print }) : card(p))).join('')}</div></section>` : '';

  /* ---------- live jersey back (SVG in team colours) ---------- */
  function jersey(t, name = '', num = '', o = {}) {
    const c1 = o.c1 || t.c1 || '#111', c2 = o.c2 || t.c2 || '#fff';
    // print colour: team's second colour if it reads on the shirt, else white/black
    const lum = h => { const n = parseInt((h || '#000').slice(1).padEnd(6, '0'), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const txt = ratio(c1, c2) >= 3 ? c2 : (lum(c1) > .4 ? '#111' : '#fff');
    return `<svg class="jersey" viewBox="0 0 300 320" role="img" aria-label="תצוגה מקדימה: ${esc(name)} ${esc(num)}">
      <defs><linearGradient id="jg" x1="0" x2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".5" stop-color="${c1}" stop-opacity=".88"/><stop offset="1" stop-color="${c1}"/></linearGradient></defs>
      <path d="M95 18 L60 30 L10 72 L38 128 L68 110 L68 305 L232 305 L232 110 L262 128 L290 72 L240 30 L205 18 Q150 44 95 18Z" fill="url(#jg)" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
      <path d="M95 18 Q150 44 205 18" fill="none" stroke="${c2}" stroke-width="6"/>
      <path d="M10 72 L38 128 M290 72 L262 128" stroke="${c2}" stroke-width="5"/>
      <text x="150" y="105" text-anchor="middle" font-size="${name.length > 9 ? 22 : 28}" font-weight="800" letter-spacing="2" fill="${txt}" font-family="inherit">${esc(name.toUpperCase())}</text>
      <text x="150" y="230" text-anchor="middle" font-size="120" font-weight="900" fill="${txt}" font-family="inherit">${esc(num)}</text>
    </svg>`;
  }

  /* ---------- shop ---------- */
  const SORT_LABEL = { pop: 'הכי פופולרי', new: 'הכי חדש', old: 'הכי ותיק', low: 'מחיר: נמוך לגבוה', high: 'מחיר: גבוה לנמוך' };
  const audTabs = (cur, href, count) => `<nav class="aud-tabs" aria-label="מחלקה">${Object.entries(AUDS).filter(([k]) => count(k)).map(([k, v]) => `<a class="${cur === k ? 'on' : ''}" ${cur === k ? 'aria-current="page"' : ''} href="${href(k)}">${v}<small>${count(k).toLocaleString('he-IL')}</small></a>`).join('')}</nav>`;
  function shop(q0) {
    const q = { ...q0, a: KG.audOf(q0) }; const L = KG.filter(q); const fc = KG.facets(L);
    const chip = (k, v, label) => `<a class="chip ${q[k] === v ? 'on' : ''}" href="${link('shop', [], { ...q, [k]: q[k] === v ? '' : v })}">${label}</a>`;
    const active = Object.entries(q).filter(([k, v]) => v && k !== 'sort' && k !== 'a');
    const lab = (k, v) => k === 'a' ? AUDS[v] : k === 'k' ? KINDS[v] : k === 'l' ? KG.leagues[v]?.he : k === 't' ? KG.teams[v]?.he : k === 'q' ? '"' + v + '"' : k === 'g' ? (v === 'nation' ? 'נבחרות' : 'קבוצות') : k === 'max' ? 'עד ' + fmt(+v) : v;
    const topTeams = Object.entries(fc.t).sort((a, b) => b[1] - a[1]).slice(0, 14);
    const seasons = Object.keys(fc.s).sort((a, b) => sy(b) - sy(a)).slice(0, 14);
    const title = q.t ? KG.teams[q.t]?.he : q.l ? KG.leagues[q.l]?.he : q.k ? (q.k === 'retro' ? 'חולצות רטרו' : 'חולצות ' + KINDS[q.k]) : q.q ? 'תוצאות עבור "' + esc(q.q) + '"' : 'חולצות ' + AUDS[q.a];
    return `<section class="shop page">
      <header class="page-head"><h1>${title}</h1><p class="muted">${L.length.toLocaleString('he-IL')} פריטים · ${AUDS[q.a]}</p></header>
      ${audTabs(q.a, k => link('shop', [], { ...q, a: k }), k => k === q.a ? L.length : KG.filter({ ...q, a: k }).length)}
      <form class="shop-search" data-act="shopsearch" role="search"><input name="q" value="${esc(q.q || '')}" placeholder="חפשו קבוצה, נבחרת, שחקן, עונה…" aria-label="חיפוש בחנות" autocomplete="off"><button class="btn">חיפוש</button></form>
      <div class="filters" role="group" aria-label="סינון">
        <div class="frow"><span class="flabel">סוג</span>${['home', 'away', 'third', 'retro', 'special', 'training', 'tracksuit', 'shorts', 'gk'].filter(k => fc.k[k] || q.k === k).map(k => chip('k', k, KINDS[k] + ` <small>${fc.k[k] || 0}</small>`)).join('')}</div>
        <div class="frow"><span class="flabel">ליגה</span>${KG.D.leagues.filter(l => fc.l[l.id] || q.l === l.id).map(l => chip('l', l.id, esc(l.he))).join('')}</div>
        ${!q.t ? `<div class="frow"><span class="flabel">קבוצה</span>${topTeams.map(([id]) => chip('t', id, esc(KG.teams[id]?.he || id))).join('')}</div>` : ''}
        <div class="frow"><span class="flabel">עונה</span>${seasons.map(s => chip('s', s, s)).join('')}</div>
        <div class="frow frow-sort"><label class="flabel" for="sort">מיון</label>
          <select id="sort" data-act="sort">${Object.entries(SORT_LABEL).map(([k, v]) => `<option value="${k}" ${q.sort === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <label class="flabel" for="max">מחיר עד</label><select id="max" data-act="max"><option value="">הכל</option>${[80, 100, 150, 200].map(v => `<option value="${v}" ${q.max == v ? 'selected' : ''}>${fmt(v)}</option>`).join('')}</select>
        </div>
      </div>
      ${active.length ? `<div class="active-filters">${active.map(([k, v]) => `<a class="chip on" href="${link('shop', [], { ...q, [k]: '' })}">${esc(lab(k, v))} ✕</a>`).join('')}<a class="clear" href="${link('shop', [], { a: q.a })}">ניקוי הכל</a></div>` : ''}
      <div id="results">${grid(L)}</div>
    </section>`;
  }
  const sy = s => { if (/^\d{2}\//.test(s)) { const a = +s.slice(0, 2); return (a > 40 ? 1900 : 2000) + a; } return +s || 0; };

  /* ---------- product ---------- */
  function product(id, q) {
    const p = KG.byId[id]; if (!p) return notFound();
    if (p.k === 'gift') return gift();
    KG.recent.push(id);
    const t = team(p), ad = KG.addons(p);
    const pre = q.pn ? { mode: 'player', name: q.pn, number: q.pnum || '' } : { mode: 'none', name: '', number: '' };
    const players = KG.D.players.flatMap(pl => pl.career.filter(([tid, a, b]) => tid === p.t && (!p.sy || (p.sy >= a && p.sy <= b + 1))).map(c => ({ pl, num: c[3] })));
    const sizes = KG.sizesFor(p);
    state.pd = { id, size: '', version: 'fan', print: pre, patches: [], long: false, shorts: false, shortsSize: '' };
    return `<section class="pdp page">
      <nav class="crumbs" aria-label="פירורי לחם"><a href="#/">ראשי</a> / <a href="${link('shop', [], { l: t.league })}">${esc(KG.leagues[t.league]?.he || '')}</a> / <a href="${link('team', [t.id])}">${esc(t.he)}</a> / <span>${esc(KG.title(p))}</span></nav>
      <div class="pdp-grid">
        <div class="gallery">
          <div class="g-main" data-act="zoom" tabindex="0" role="button" aria-label="הגדלת תמונה">${p.im.map((_, i) => `<img src="${img(p, i)}" alt="${esc(p.n)} — תמונה ${i + 1}" ${i ? 'loading="lazy"' : ''} width="900" height="900" data-i="${i}">`).join('')}</div>
          <div class="g-thumbs">${p.im.map((_, i) => `<button data-act="thumb" data-i="${i}" class="${i ? '' : 'on'}" aria-label="תמונה ${i + 1}"><img src="${img(p, i)}" alt="" loading="lazy" width="90" height="90"></button>`).join('')}
            ${ad.print ? `<button data-act="thumb" data-i="back" aria-label="תצוגת הגב עם השם">גב</button>` : ''}</div>
        </div>
        <div class="buybox">
          <a class="pdp-team" href="${link('team', [t.id])}">${teamMark(t, 36)}<span>${esc(t.he)}</span></a>
          <h1>${esc(KG.title(p))}</h1>
          <div class="pdp-meta">${badge(p)} <span>${AUDS[p.a]}</span>${p.s ? ` · <span>עונת ${esc(p.s)}</span>` : ''}</div>
          <div class="pdp-price"><span id="pd-price">${fmt(p.p)}</span><small id="pd-break"></small></div>
          <div class="ship-note">🚚 ${cart.count() >= 1 ? '<b>עוד פריט אחד = משלוח חינם</b>' : 'קונים 2 פריטים = <b>משלוח חינם</b>'}</div>

          <fieldset class="opt"><legend>מידה <button type="button" class="link" data-act="sizeguide">${p.a === 'kids' ? 'לפי גיל הילד/ה' : 'לא בטוחים? מחשבון מידה'}</button></legend>
            <div class="sizes" role="radiogroup" aria-label="בחירת מידה">${sizes.map(s => `<button type="button" role="radio" aria-checked="false" data-act="size" data-v="${s}">${s}${s === '3XL' ? '<small>+' + fmt(PRICE.size3xl) + '</small>' : ''}${p.a === 'kids' ? `<small>גיל ${KG.KID_AGE[s]}</small>` : ''}</button>`).join('')}</div>
            <p class="size-tip" id="size-tip" hidden></p>
          </fieldset>

          ${ad.player ? `<fieldset class="opt"><legend>גרסה <button type="button" class="link" data-act="versioninfo">מה ההבדל?</button></legend>
            <div class="seg"><button type="button" class="on" data-act="version" data-v="fan">👕 אוהד</button><button type="button" data-act="version" data-v="player">⭐ שחקן <small>+${fmt(PRICE.player)}</small></button></div>
            <p class="muted small" id="version-tip">גזרה נוחה ומרווחת, המידה הרגילה שלך.</p></fieldset>` : ''}

          ${ad.print ? `<fieldset class="opt"><legend>שם ומספר על הגב <small>+${fmt(PRICE.print)}</small></legend>
            <div class="seg"><button type="button" data-act="pmode" data-v="none" class="${pre.mode === 'none' ? 'on' : ''}">בלי שם</button>${players.length ? `<button type="button" data-act="pmode" data-v="player" class="${pre.mode === 'player' ? 'on' : ''}">שם שחקן</button>` : ''}<button type="button" data-act="pmode" data-v="custom">שם אישי</button></div>
            <div class="pmode pm-player" ${pre.mode === 'player' ? '' : 'hidden'}>${players.map(({ pl, num }) => `<button type="button" class="pl-pick ${pre.name === pl.print ? 'on' : ''}" data-act="plpick" data-name="${esc(pl.print)}" data-num="${num}"><img src="${KG.asset(pl.photo)}" alt="" width="36" height="36" loading="lazy">${esc(pl.he)} <b>${num}</b></button>`).join('')}</div>
            <div class="pmode pm-custom" hidden><label>שם (אנגלית, עד 12 תווים)<input id="pc-name" maxlength="12" pattern="[A-Za-z .'-]*" placeholder="COHEN" autocomplete="off"></label><label>מספר<input id="pc-num" inputmode="numeric" maxlength="2" placeholder="10" autocomplete="off"></label></div>
            <p class="muted small">⚠️ חולצה עם הדפסה לא ניתן להחזיר, אלא אם יש בה פגם.</p>
          </fieldset>` : ''}

          ${p.pa?.length ? `<fieldset class="opt"><legend>פאצ׳ים <small>+${fmt(PRICE.patch)} לכל אחד</small></legend>
            <p class="muted small">הפאצ׳ים שהיו על החולצה בעונת ${esc(p.s)}.</p>
            ${p.pa.map((x, i) => `<label class="check"><input type="checkbox" data-act="patch" value="${esc(x)}"> ${esc(x)}</label>`).join('')}</fieldset>` : ''}

          ${ad.long || ad.shorts ? `<fieldset class="opt"><legend>תוספות</legend>
            ${ad.long ? `<label class="check"><input type="checkbox" data-act="long"> שרוול ארוך <small>+${fmt(PRICE.longSleeve)}</small></label>` : ''}
            ${ad.shorts ? `<label class="check"><input type="checkbox" data-act="shorts"> מכנס קצר תואם <small>+${fmt(PRICE.shorts)}</small></label>
            <div class="sizes small" id="shorts-sizes" hidden>${KG.SIZES.men.map(s => `<button type="button" data-act="shortsize" data-v="${s}">${s}</button>`).join('')}</div>` : ''}</fieldset>` : ''}

          <div class="buy-actions"><button class="btn primary big" data-act="add">הוספה לסל · <span id="pd-price2">${fmt(p.p)}</span></button>${heart(p.id)}</div>
          <button class="btn ghost w100" data-act="buynow">קנייה מהירה ←</button>
          <p class="err" id="pd-err" role="alert" hidden></p>
          <ul class="perks">
            <li>📦 הגעה משוערת: <b>${KG.deliveryRange()}</b> (7–18 ימים)</li>
            <li>🔁 החלפת מידה עד 14 ימים (בלי הדפסה)</li>
            <li>🔒 תשלום מאובטח בסליקה ישראלית</li>
          </ul>
          <div class="share-row"><a class="btn ghost" target="_blank" rel="noopener" href="${KG.wa('היי, יש לי שאלה על ' + p.n)}">💬 שאלה בוואטסאפ</a><a class="btn ghost" target="_blank" rel="noopener" href="${KG.shareWa(p)}">שליחה לחבר</a></div>
          <details class="acc" open><summary>פרטי החולצה</summary><p>${esc(p.d)}</p><ul><li>${ad.player ? 'גרסת אוהד או גרסת שחקן לבחירה' : 'גזרת ' + AUDS[p.a]}</li><li>כביסה במים קרים, הפוך ובלי מייבש</li><li>מידות לפי טבלת הספק</li></ul></details>
          <details class="acc"><summary>משלוח</summary><p>${fmt(PRICE.shipping)} · חינם מ־2 פריטים. זמן משלוח 7–18 ימים, נשלח ישירות מהספק בחו״ל. איחור מעבר לזמן שהובטח — ביטול והחזר מלא.</p></details>
          <details class="acc"><summary>החלפות והחזרות</summary><p>ביטול או החלפת מידה תוך 14 ימים, כשהחולצה לא נלבשה ובאריזה המקורית. דמי ביטול 5% או 100 ₪, הנמוך מביניהם. חולצה עם שם/מספר/פאץ׳ לא ניתנת להחזרה אלא אם פגומה.</p></details>
        </div>
      </div>
      ${rail('עוד עונות של ' + esc(t.he), KG.related(p, 12), link('team', [t.id]))}
      ${rail('אולי תאהבו גם', KG.alsoLike(p, 12))}
      ${rail('צפיתם לאחרונה', KG.recent.list().filter(x => x !== id).slice(0, 10).map(x => KG.byId[x]))}
      <div class="sticky-buy" id="sticky-buy"><span>${esc(t.he)} · <b id="pd-price3">${fmt(p.p)}</b></span><button class="btn primary" data-act="add">הוספה לסל</button></div>
    </section>`;
  }

  function pdUpdate() {
    const s = state.pd, p = KG.byId[s.id]; if (!p) return;
    const opt = pdOpt();
    const v = KG.linePrice(p, opt);
    ['pd-price', 'pd-price2', 'pd-price3'].forEach(i => { const e = document.getElementById(i); if (e) e.textContent = fmt(v); });
    const br = document.getElementById('pd-break'); if (br) br.textContent = v > p.p ? ` (חולצה ${fmt(p.p)} + תוספות ${fmt(v - p.p)})` : '';
    const back = $('.g-main .jersey-wrap');
    if (back) back.innerHTML = jersey(team(p), s.print.name, s.print.number);
  }
  const pdOpt = () => {
    const s = state.pd; const o = { size: s.size, version: s.version };
    if (s.print.mode !== 'none' && (s.print.name || s.print.number)) o.print = { name: s.print.name, number: s.print.number };
    if (s.patches.length) o.patches = s.patches;
    if (s.long) o.long = true;
    if (s.shorts) { o.shorts = true; o.shortsSize = s.shortsSize || s.size; }
    return o;
  };

  /* ---------- team page ---------- */
  function teamList(id, q) {
    const all = KG.filter({ t: id, sort: 'new' });
    const auds = Object.keys(AUDS).filter(x => all.some(p => p.a === x));
    const a = auds.includes(q.a) ? q.a : auds[0] || 'men', inA = all.filter(p => p.a === a), k = q.k || '';
    return { all, a, inA, k, L: inA.filter(p => !k || p.k === k) };
  }
  function teamPage(id, q) {
    const t = KG.teams[id]; if (!t) return notFound();
    const { all, a, inA, k, L } = teamList(id, q);
    const kinds = [...new Set(inA.map(p => p.k))];
    const pls = KG.D.players.filter(pl => pl.career.some(c => c[0] === id));
    return `<section class="team page">
      <header class="team-hero" style="--c1:${t.c1};--c2:${t.c2}">
        ${teamMark(t, 96)}<div><p class="eyebrow">${esc(KG.leagues[t.league]?.he || '')}</p><h1>${esc(t.he)}</h1><p>${esc(t.en)} · ${all.length} פריטים</p></div>
        <button class="btn ${KG.fav.get() === id ? 'primary' : 'ghost'}" data-act="fav" data-id="${id}">${KG.fav.get() === id ? '❤️ הקבוצה שלי' : '🤍 זאת הקבוצה שלי'}</button>
      </header>
      ${audTabs(a, x => link('team', [id], { a: x }), x => all.filter(p => p.a === x).length)}
      <div class="chips-row">${['', ...kinds].map(x => `<a class="chip ${k === x ? 'on' : ''}" href="${link('team', [id], { k: x, a })}">${x ? KINDS[x] : 'הכל'}</a>`).join('')}</div>
      ${pls.length ? `<div class="team-players"><span>שחקנים של ${esc(t.he)}:</span>${pls.map(pl => `<a href="${link('players', [pl.id])}"><img src="${KG.asset(pl.photo)}" alt="" width="32" height="32" loading="lazy">${esc(pl.he)}</a>`).join('')}</div>` : ''}
      <div id="results">${grid(L)}</div>
    </section>`;
  }

  /* ---------- players ---------- */
  function players(id) {
    const P = KG.D.players; const sel = P.find(p => p.id === id);
    const shirts = sel ? KG.playerShirts(sel) : [];
    return `<section class="players page"><header class="page-head"><h1>חולצות לפי שחקן</h1><p class="muted">בוחרים שחקן ורואים את כל המדים מהקריירה שלו, עם השם והמספר שהיו על הגב באותה עונה.</p></header>
      <div class="player-pick">${P.map(p => `<a class="pp ${id === p.id ? 'on' : ''}" href="${link('players', [p.id])}"><img src="${KG.asset(p.photo)}" alt="" width="120" height="120" loading="lazy"><b>${esc(p.he)}</b><small>${esc(p.tag || '')}</small></a>`).join('')}</div>
      ${sel ? `<div class="career"><h2>${esc(sel.he)} <small>${esc(sel.full)}</small></h2>
        <ol class="timeline">${sel.career.map(([tid, a, b, n]) => `<li><a href="${link('team', [tid])}">${KG.teams[tid] ? teamMark(KG.teams[tid], 28) : ''}<span>${esc(KG.teams[tid]?.he || tid)}</span></a><small>${a}${b !== a ? '–' + b : ''} · #${n}</small></li>`).join('')}</ol>
        <p class="muted">${shirts.length} חולצות עם ${esc(sel.print)} על הגב</p>
        ${grid(shirts.map(x => ({ p: x.p, print: x.print })).map(x => x.p), { limit: 48 }).replace(/href="#\/p\/([^"?]+)"/g, (m, pid) => { const x = shirts.find(s => s.p.id === pid); return x ? `href="#/p/${pid}?pn=${encodeURIComponent(x.print.name)}&pnum=${x.print.number}"` : m; })}
        <p class="muted small">התמונות באישור Creative Commons.</p></div>` : '<p class="center muted">בחרו שחקן כדי לראות את כל החולצות שלו</p>'}
    </section>`;
  }

  /* ---------- prediction game ---------- */
  function predict() {
    const F = KG.predict.fixtures(), S = KG.predict.get();
    const filled = F.filter((_, i) => S[i] && S[i][0] != null && S[i][1] != null).length;
    return `<section class="predict page"><header class="page-head"><p class="eyebrow">⚽ משחק הניחושים של יציע</p><h1>ניחוש מדויק. חולצה בחינם.</h1>
      <p class="muted">מנחשים את תוצאות המחזור בליגת העל. מי שמסיים ראשון במחזור מקבל חולצה לבחירה. ההשתתפות חינם.</p></header>
      <div class="progress"><span style="width:${(filled / F.length) * 100}%"></span></div><p class="muted small">${filled}/${F.length} משחקים נוחשו</p>
      <ol class="fixtures">${F.map(([h, a], i) => { const th = KG.teams[h], ta = KG.teams[a], v = S[i] || []; return `<li class="fx">
        <span class="fx-team">${teamMark(th, 40)}<b>${esc(th.he)}</b></span>
        <span class="fx-score"><input type="number" min="0" max="15" inputmode="numeric" aria-label="שערים ל${esc(th.he)}" data-act="pred" data-i="${i}" data-side="0" value="${v[0] ?? ''}"> : <input type="number" min="0" max="15" inputmode="numeric" aria-label="שערים ל${esc(ta.he)}" data-act="pred" data-i="${i}" data-side="1" value="${v[1] ?? ''}"></span>
        <span class="fx-team">${teamMark(ta, 40)}<b>${esc(ta.he)}</b></span></li>`; }).join('')}</ol>
      <div class="center"><button class="btn primary big" data-act="predsend" ${filled < F.length ? 'disabled' : ''}>שליחת הניחושים</button></div>
      <p class="muted small center">תקנון מלא: ניקוד 3 נק׳ לתוצאה מדויקת, נקודה לכיוון נכון. במקרה של שוויון — מי ששלח ראשון.</p></section>`;
  }

  /* ---------- wishlist ---------- */
  function saved() {
    const L = wish.list().map(id => KG.byId[id]);
    return `<section class="page"><header class="page-head"><h1>השמורים שלי</h1><p class="muted">${L.length} חולצות</p></header>
      ${L.length ? `<div class="center"><button class="btn ghost" data-act="shareWish">📲 שליחת הרשימה בוואטסאפ</button></div>` : ''}
      ${grid(L, { emptyText: 'עוד לא שמרתם חולצות. לחצו על הלב בכל חולצה כדי לשמור אותה כאן.' })}</section>`;
  }

  /* ---------- cart drawer & checkout ---------- */
  function optText(o) {
    const x = [];
    if (o.to) x.push('ל: ' + o.to);
    if (o.size) x.push('מידה ' + o.size);
    if (o.version === 'player') x.push('גרסת שחקן');
    if (o.print) x.push('הדפסה: ' + [o.print.name, o.print.number].filter(Boolean).join(' '));
    if (o.patches?.length) x.push(o.patches.length + ' פאצ׳ים');
    if (o.long) x.push('שרוול ארוך');
    if (o.shorts) x.push('+ מכנס ' + (o.shortsSize || ''));
    return x.join(' · ');
  }
  function shipBar() {
    const n = cart.count(), need = Math.max(0, PRICE.freeShipFrom - n);
    return `<div class="shipbar"><p>${n === 0 ? 'קונים 2 פריטים = משלוח חינם 🚚' : need ? `עוד <b>פריט ${need === 1 ? 'אחד' : need}</b> ומשלוח חינם!` : '🎉 יש לכם <b>משלוח חינם</b> + מתנה'}</p><div class="progress"><span style="width:${Math.min(100, (n / PRICE.freeShipFrom) * 100)}%"></span></div></div>`;
  }
  function cartBody() {
    const items = cart.items();
    if (!items.length) return `<div class="empty"><p>הסל ריק.</p><a class="btn primary" href="#/shop" data-act="closecart">לחולצות</a>${wish.list().length ? `<a class="btn ghost" href="#/saved" data-act="closecart">לשמורים (${wish.list().length})</a>` : ''}</div>`;
    return `${shipBar()}<ul class="lines">${items.map(i => { const p = KG.byId[i.id]; return `<li class="line">
        <a href="${p.k === 'gift' ? '#/gift' : '#/p/' + p.id}" data-act="closecart"><img src="${img(p)}" alt="" width="80" height="80" loading="lazy"></a>
        <div><a href="#/p/${p.id}" data-act="closecart"><b>${esc(team(p).he)}</b> ${esc(KG.title(p))}</a><small>${esc(optText(i.opt))}</small>
          <div class="qty"><button data-act="qty" data-key="${esc(i.key)}" data-d="-1" aria-label="הפחתה">−</button><span>${i.qty}</span><button data-act="qty" data-key="${esc(i.key)}" data-d="1" aria-label="הוספה">+</button>
          <button class="link" data-act="rm" data-key="${esc(i.key)}">הסרה</button></div></div>
        <b class="lp">${fmt(KG.linePrice(p, i.opt) * i.qty)}</b></li>`; }).join('')}</ul>
      ${upsell()}
      ${totals()}
      <p class="pts">⭐ בהזמנה הזאת תצברו <b>${KG.points.earn(cart.total())} נקודות יציע</b> (100 נק׳ = ₪10)</p>
      <a class="btn primary big w100" href="#/checkout" data-act="closecart">לתשלום מאובטח · ${fmt(cart.total())}</a>
      <button class="btn ghost w100" data-act="groupshare">👥 הזמנה קבוצתית: שלחו לחברים שיוסיפו את שלהם</button>
      <a class="btn ghost w100" target="_blank" rel="noopener" href="${KG.wa('היי, אשמח לעזרה עם ההזמנה: ' + items.map(i => KG.byId[i.id].n).join(', '))}">💬 שאלה לפני שמזמינים?</a>`;
  }
  function upsell() {
    if (cart.count() !== 1) return '';
    const p = KG.byId[cart.items()[0].id];
    const L = [...KG.related(p, 2), ...KG.alsoLike(p, 2)].slice(0, 3);
    return `<div class="upsell"><p><b>עוד אחת = משלוח חינם.</b> אולי:</p><div class="mini">${L.map(x => `<button data-act="quick" data-id="${x.id}"><img src="${img(x)}" alt="" width="64" height="64" loading="lazy"><span>${esc(team(x).he)} ${esc(x.s)}</span><b>${fmt(x.p)}</b></button>`).join('')}</div></div>`;
  }
  const totals = () => `<dl class="totals"><div><dt>סכום ביניים</dt><dd>${fmt(cart.subtotal())}</dd></div>
      ${cart.discount() ? `<div class="disc"><dt>קופון ${esc(cart.coupon())}</dt><dd>−${fmt(cart.discount())}</dd></div>` : ''}
      <div><dt>משלוח</dt><dd>${cart.shipping() ? fmt(cart.shipping()) : 'חינם'}</dd></div>
      <div class="grand"><dt>סה״כ</dt><dd>${fmt(cart.total())}</dd></div></dl>
      <form class="coupon" data-act="coupon"><input name="c" placeholder="קוד קופון" value="${esc(cart.coupon())}" aria-label="קוד קופון"><button class="btn ghost">הפעלה</button></form>`;

  const CITIES = ['תל אביב-יפו', 'ירושלים', 'חיפה', 'ראשון לציון', 'פתח תקווה', 'אשדוד', 'נתניה', 'באר שבע', 'בני ברק', 'חולון', 'רמת גן', 'אשקלון', 'רחובות', 'בת ים', 'בית שמש', 'כפר סבא', 'הרצליה', 'חדרה', 'מודיעין-מכבים-רעות', 'נצרת', 'רעננה', 'לוד', 'רמלה', 'ראש העין', 'קריית גת', 'נהריה', 'עפולה', 'אילת', 'הוד השרון', 'גבעתיים', 'קריית אתא', 'קריית ביאליק', 'קריית מוצקין', 'קריית ים', 'נס ציונה', 'אור יהודה', 'יבנה', 'טבריה', 'צפת', 'דימונה', 'אופקים', 'נתיבות', 'שדרות', 'קריית שמונה', 'סח׳נין', 'אום אל-פחם', 'טייבה', 'רהט', 'אריאל', 'מעלה אדומים', 'זכרון יעקב', 'יקנעם', 'כרמיאל', 'מגדל העמק', 'קריית מלאכי', 'גדרה', 'אור עקיבא', 'יהוד-מונוסון', 'קריית אונו', 'גני תקווה', 'אלעד', 'ביתר עילית', 'מודיעין עילית'];
  function checkout() {
    if (!cart.count()) return `<section class="page center"><h1>הסל ריק</h1><a class="btn primary" href="#/shop">לחולצות</a></section>`;
    const f = KG.LS.get('form', {});
    const fld = (n, l, o = '') => `<label>${l}<input name="${n}" value="${esc(f[n] || '')}" ${o}></label>`;
    return `<section class="checkout page"><header class="page-head"><h1>תשלום</h1><ol class="steps"><li class="on">פרטים</li><li>תשלום</li><li>אישור</li></ol></header>
      <div class="co-grid"><form class="co-form" data-act="order" novalidate>
        <h2>פרטי משלוח</h2>
        <div class="row2">${fld('first', 'שם פרטי', 'required autocomplete="given-name"')}${fld('last', 'שם משפחה', 'required autocomplete="family-name"')}</div>
        <div class="row2">${fld('phone', 'טלפון נייד', 'required inputmode="tel" autocomplete="tel" placeholder="050-0000000" pattern="0?5\\d-?\\d{7}"')}${fld('email', 'אימייל', 'type="email" autocomplete="email" required')}</div>
        <label>עיר / יישוב<input name="city" list="cities" value="${esc(f.city || '')}" required autocomplete="address-level2"></label><datalist id="cities">${CITIES.map(c => `<option value="${c}">`).join('')}</datalist>
        <div class="row3">${fld('street', 'רחוב', 'required autocomplete="address-line1"')}${fld('house', 'מס׳ בית', 'required inputmode="numeric"')}${fld('apt', 'דירה', 'inputmode="numeric"')}</div>
        ${fld('zip', 'מיקוד (לא חובה)', 'inputmode="numeric" maxlength="7"')}
        <label>הערה לשליח<textarea name="note" rows="2" placeholder="קוד כניסה, קומה, להשאיר ליד הדלת…">${esc(f.note || '')}</textarea></label>
        <label class="check"><input type="checkbox" name="gift"> זו מתנה — בלי מחירים בחבילה 🎁</label>
        <label class="check"><input type="checkbox" name="news" ${f.news ? 'checked' : ''}> עדכנו אותי על חולצות חדשות של הקבוצה שלי</label>
        <label class="check"><input type="checkbox" name="terms" required> קראתי ואני מסכים/ה <a href="#/help/terms">לתקנון</a> ול<a href="#/help/returns">מדיניות הביטולים</a></label>
        <h2>תשלום</h2>
        <p class="pay-note">🔒 התשלום מתבצע בעמוד מאובטח של ספק סליקה ישראלי (למשל PayPlus או Grow). פרטי כרטיס לא נשמרים באתר.</p>
        <p class="err" id="co-err" role="alert" hidden></p>
        <button class="btn primary big w100">המשך לתשלום · ${fmt(cart.total())}</button>
      </form>
      <aside class="co-sum"><h2>ההזמנה שלך (${cart.count()})</h2>
        <ul class="lines small">${cart.items().map(i => { const p = KG.byId[i.id]; return `<li class="line"><img src="${img(p)}" alt="" width="56" height="56" loading="lazy"><div><b>${esc(team(p).he)}</b> ${esc(KG.title(p))} ×${i.qty}<small>${esc(optText(i.opt))}</small></div><b class="lp">${fmt(KG.linePrice(p, i.opt) * i.qty)}</b></li>`; }).join('')}</ul>
        ${shipBar()}${totals()}<p class="muted small">📦 הגעה משוערת: ${KG.deliveryRange()}</p></aside></div></section>`;
  }
  function done(id) {
    const o = KG.LS.get('orders', []).find(x => x.id === id);
    if (!o) return notFound();
    return `<section class="page done center"><div class="done-mark" aria-hidden="true">✓</div><h1>תודה ${esc(o.form.first || '')}! ההזמנה התקבלה</h1>
      <p>מספר הזמנה <b>${o.id}</b> · סה״כ ${fmt(o.total)}</p><p>⭐ צברתם <b>${o.points || 0} נקודות יציע</b> · יתרה: ${KG.points.balance()}</p>
      <p class="muted">רוצים לפנק חבר? שלחו לו את הקוד <b>FRIEND15</b>: 15% הנחה בהזמנה הראשונה 🎁</p><p class="muted">אישור יישלח ל־${esc(o.form.email || '')}. הגעה משוערת: ${KG.deliveryRange()}.</p>
      <div class="share-row center"><a class="btn primary" href="#/">חזרה לחנות</a><a class="btn ghost" target="_blank" rel="noopener" href="${KG.wa('היי, ביצעתי הזמנה ' + o.id)}">💬 מעקב בוואטסאפ</a></div></section>`;
  }

  /* ---------- gift cards ---------- */
  function gift() {
    return `<section class="page gift-page"><header class="page-head"><p class="eyebrow">🎁 מתנה שתמיד מתאימה</p><h1>כרטיס מתנה של יציע</h1><p class="muted">לא בטוחים במידה או בקבוצה? תנו להם לבחור. הכרטיס נשלח מיד בוואטסאפ או במייל.</p></header>
      <div class="gift-grid"><div class="gift-prev" id="gift-prev"><img src="${img(KG.byId['gift-150'])}" alt="" width="600" height="600"><p id="gift-msg-prev" class="gift-msg">מזל טוב! 🎉</p></div>
      <form class="gift-form" data-act="giftadd">
        <fieldset class="opt"><legend>סכום</legend><div class="sizes">${KG.GIFTS.map(v => `<button type="button" data-act="giftv" data-v="${v}" class="${v === 150 ? 'on' : ''}">${fmt(v)}</button>`).join('')}</div></fieldset>
        <label>למי? <input name="to" required maxlength="30" placeholder="שם המקבל/ת"></label>
        <label>ברכה <textarea name="msg" rows="3" maxlength="140" placeholder="מזל טוב! שתהיה עונה של אליפות 🏆"></textarea></label>
        <fieldset class="opt"><legend>לאיזה אירוע?</legend><div class="chips-row">${['יום הולדת', 'בר/בת מצווה', 'סתם כי בא לי', 'אליפות!', 'חג'].map(x => `<button type="button" class="chip" data-act="giftocc" data-v="${x}">${x}</button>`).join('')}</div></fieldset>
        <button class="btn primary big w100">הוספת כרטיס מתנה לסל</button></form></div></section>`;
  }
  /* ---------- group order: a friend's shared cart ---------- */
  function join(c) {
    const L = KG.group.parse(c || '');
    if (!L.length) return `<section class="page center"><h1>הקישור לא תקין</h1><a class="btn primary" href="#/">לחנות</a></section>`;
    return `<section class="page"><header class="page-head"><p class="eyebrow">👥 הזמנה קבוצתית</p><h1>החבר שלך כבר בחר</h1><p class="muted">אלה החולצות בסל שלו. מוסיפים אותן בלחיצה ומצרפים גם את שלכם, וכולם מקבלים משלוח חינם.</p></header>
      <ul class="lines">${L.map(([id, o, q]) => { const p = KG.byId[id]; return `<li class="line"><img src="${img(p)}" alt="" width="80" height="80"><div><b>${esc(team(p).he)}</b> ${esc(KG.title(p))} ×${q}<small>${esc(optText(o))}</small></div><b class="lp">${fmt(KG.linePrice(p, o) * q)}</b></li>`; }).join('')}</ul>
      <div class="share-row" style="margin-top:20px"><button class="btn primary big" data-act="joinadd" data-c="${esc(c)}">הוספת הכל לסל שלי</button><a class="btn ghost big" href="#/shop">רק להוסיף את שלי</a></div></section>`;
  }

  /* ---------- help ---------- */
  const HELP = {
    delivery: ['משלוחים', `<p><b>${fmt(PRICE.shipping)}</b> · זמן משלוח משוער: <b>7–18 ימים</b>.</p><p>ההזמנה יוצאת מהמחסן של הספק בחו״ל, אז לפעמים הדואר או המכס מעכבים אותה בכמה ימים. את דמי המשלוח רואים בקופה לפני שמשלמים, ו<b>מ־2 פריטים המשלוח עלינו.</b></p><p>חבילה מתעכבת? כתבו לנו בוואטסאפ עם מספר ההזמנה ונבדוק. עבר הזמן שהבטחנו? מבטלים ומקבלים את כל הכסף בחזרה, בלי דמי ביטול.</p>`],
    returns: ['החלפות והחזרות', `<p>אפשר לבטל עסקה או להחליף מידה בתוך 14 ימים מקבלת החולצה, כשהיא לא נלבשה ובאריזה המקורית.</p><p>דמי ביטול: 5% ממחיר המוצר או 100 ₪, הנמוך מביניהם. במוצר פגום ההחזר מלא.</p><p>חולצה עם הדפסת שם, מספר או פאץ׳ ("טובין שיוצרו במיוחד בעבור הצרכן") אי אפשר לבטל או להחזיר, אלא אם יש בה פגם או שאינה תואמת להזמנה.</p><p>לפי סעיף 14ג לחוק הגנת הצרכן. אזרח ותיק (מגיל 65), אדם עם מוגבלות או עולה חדש (עד 5 שנים מעלייתו) רשאים לבטל עסקה שנעשתה בשיחה עם נציג תוך 4 חודשים, בתנאים שבחוק. ההחזר יבוצע בתוך 14 ימים מיום קבלת הודעת הביטול, באמצעי התשלום שבו שולם.</p>`],
    sizes: ['מדריך מידות', () => `<div class="table-wrap"><table><caption>גרסת אוהד · אורך ורוחב בס״מ (חולצה מונחת שטוחה, רוחב מבית שחי לבית שחי) · גובה בס״מ, משקל בק״ג</caption><thead><tr><th>מידה</th><th>אורך</th><th>רוחב</th><th>גובה</th><th>משקל</th></tr></thead><tbody>${KG.SIZE_TABLE.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}–${r[4]}</td><td>${r[5]}–${r[6]}</td></tr>`).join('')}</tbody></table></div>
      <p><b>בין שתי מידות?</b> מומלץ לבחור את הגדולה. <b>גרסת שחקן</b> צמודה — קחו מידה אחת גדולה (עד XXL). <b>ילדים:</b> המידה לפי גיל — ${Object.entries(KG.KID_AGE).map(([s, a]) => `${s} = גיל ${a}`).join(' · ')}.</p>
      <button class="btn primary" data-act="sizeguide">פתיחת מחשבון המידה</button>`],
    payment: ['תשלום', '<p>התשלום יתבצע בעמוד מאובטח של ספק סליקה ישראלי (למשל PayPlus או Grow) — פרטי כרטיס לא נשמרים באתר. אמצעי התשלום הזמינים מוצגים בעמוד התשלום.</p>'],
    track: ['מעקב הזמנה', () => { const O = KG.LS.get('orders', []); return `<p>רוצים לדעת איפה ההזמנה? שלחו לנו הודעה בוואטסאפ עם מספר ההזמנה, ונבדוק בשבילכם.</p>${O.length ? `<ul class="orders">${O.map(o => `<li><b>${o.id}</b> · ${new Date(o.at).toLocaleDateString('he-IL')} · ${fmt(o.total)} <a target="_blank" rel="noopener" href="${KG.wa('היי, איפה ההזמנה ' + o.id + '?')}">בדיקה בוואטסאפ</a></li>`).join('')}</ul>` : ''}`; }],
    contact: ['יצירת קשר', () => `<p>שעות מענה: ${KG.BRAND.hours}</p><p class="status ${KG.supportOpen() ? 'open' : ''}">${KG.supportOpen() ? '🟢 אנחנו זמינים עכשיו' : '🔴 כרגע סגור — נחזור אליכם בשעות הפעילות'}</p><p><a class="btn primary" target="_blank" rel="noopener" href="${KG.wa()}">💬 וואטסאפ</a> <a class="btn ghost" href="mailto:${KG.BRAND.email}">${KG.BRAND.email}</a></p>`],
    about: ['עלינו', '<p><b>לא קונים חולצה. מצטרפים ליציע.</b></p><p>יציע נולד ממשהו שכל אוהד מכיר: החולצה היא לא בגד. היא כרטיס חבר. ככה אומרים למי שייכים — בטדי, בבלומפילד, בסמי עופר, בטרנר או מול המסך בסלון.</p><p>בנינו את החנות שרצינו לקנות בה בעצמנו: כל הקבוצות והנבחרות הגדולות, יותר מאלף חולצות רטרו, שם ומספר על הגב ומחיר הוגן. בלי טפסים מסובכים, בלי הפתעות בקופה, ועם בן אדם אמיתי בוואטסאפ.</p><p>כל הזמנה נבדקת אצלנו לפני שהיא יוצאת. ואם משהו לא בסדר, מתקנים. זה הכל.</p><p><b>נתראה ביציע. 🏟️</b></p>'],
    faq: ['שאלות נפוצות', `<details class="acc"><summary>מה ההבדל בין גרסת אוהד לגרסת שחקן?</summary><p>👕 אוהד: גזרה נוחה ומרווחת, מתאימה ליום־יום ולמשחקים, המידה הרגילה שלך. ⭐ שחקן: כמו החולצה של השחקנים על המגרש — גזרה צמודה, בד דק ונושם שמתייבש מהר. כדאי לבחור מידה אחת גדולה. מגיעה עד XXL (+${fmt(PRICE.player)}).</p></details>
      <details class="acc"><summary>כמה עולה שם ומספר?</summary><p>${fmt(PRICE.print)} — שם שחקן או שם אישי. פאץ׳: ${fmt(PRICE.patch)} לכל אחד. שרוול ארוך: ${fmt(PRICE.longSleeve)}. מכנס תואם: ${fmt(PRICE.shorts)}. מידה 3XL: ${fmt(PRICE.size3xl)}.</p></details>
      <details class="acc"><summary>מתי המשלוח חינם?</summary><p>מ־2 פריטים ומעלה. אחרת ${fmt(PRICE.shipping)}.</p></details>
      <details class="acc"><summary>אפשר להחזיר חולצה עם שם?</summary><p>לא, אלא אם יש בה פגם או שהיא לא תואמת להזמנה. חולצה בלי הדפסה — אפשר תוך 14 ימים.</p></details>`],
    terms: ['תקנון', '<p>תקציר התקנון: המחירים בשקלים וכוללים מע״מ; ההזמנה כפופה לזמינות; זמני משלוח משוערים; מדיניות ביטולים לפי חוק הגנת הצרכן.</p>'],
    accessibility: ['הצהרת נגישות', '<p>האתר תוכנן לפי תקן ישראלי 5568 (WCAG 2.0 AA): ניווט מקלדת, ניגודיות, תיאורי תמונות, תמיכה בקוראי מסך וסרגל נגישות (הכפתור ♿ בפינה). נתקלתם בבעיה? כתבו לנו בוואטסאפ ונטפל.</p>'],
  };
  function help(sec = 'delivery') {
    return `<section class="help page"><header class="page-head"><h1>עזרה</h1></header><div class="help-grid">
      <nav class="help-nav" aria-label="נושאי עזרה">${Object.entries(HELP).map(([k, [l]]) => `<a href="${link('help', [k])}" class="${k === sec ? 'on' : ''}" ${k === sec ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
      <article class="help-body"><h2>${HELP[sec]?.[0] || ''}</h2>${typeof HELP[sec]?.[1] === 'function' ? HELP[sec][1]() : HELP[sec]?.[1] || ''}</article></div></section>`;
  }
  const notFound = () => `<section class="page center"><h1>אופס, נבדל 🚩</h1><p>הדף הזה לא קיים.</p><a class="btn primary" href="#/">חזרה לחנות</a></section>`;

  /* ---------- overlays: cart drawer, search, size advisor, a11y, toast, lightbox ---------- */
  function overlays() {
    return `<div class="scrim" data-act="closeall" hidden></div>
    <aside class="drawer" id="cart" role="dialog" aria-modal="true" aria-labelledby="cart-h" hidden><header><h2 id="cart-h">הסל שלי</h2><button class="x" data-act="closecart" aria-label="סגירת הסל">✕</button></header><div class="drawer-body" id="cart-body"></div></aside>
    <div class="modal" id="search" role="dialog" aria-modal="true" aria-label="חיפוש" hidden><div class="modal-in search-in">
      <form data-act="bigsearch" role="search"><input id="sq" name="q" placeholder="ריאל, מסי, מכבי חיפה, רטרו 98…" autocomplete="off" aria-label="חיפוש"><button class="x" type="button" data-act="closeall" aria-label="סגירה">✕</button></form>
      <div id="s-res"></div></div></div>
    <div class="modal" id="sizer" role="dialog" aria-modal="true" aria-labelledby="sz-h" hidden><div class="modal-in">
      <header><h2 id="sz-h">מחשבון מידה</h2><button class="x" data-act="closeall" aria-label="סגירה">✕</button></header>
      <div id="sz-adult"><div class="row2"><label>גובה (ס״מ)<input id="sz-h-in" type="number" inputmode="numeric" min="140" max="210" placeholder="175"></label><label>משקל (ק״ג)<input id="sz-w-in" type="number" inputmode="numeric" min="40" max="140" placeholder="72"></label></div>
        <div class="seg" role="radiogroup" aria-label="איך אתם אוהבים שהחולצה יושבת"><button type="button" data-act="fit" data-v="tight">צמוד</button><button type="button" data-act="fit" data-v="regular" class="on">רגיל</button><button type="button" data-act="fit" data-v="loose">מרווח</button></div></div>
      <div id="sz-kid" hidden><label>גיל הילד/ה<input id="sz-age" type="number" inputmode="numeric" min="2" max="14" placeholder="8"></label></div>
      <div id="sz-out" class="sz-out" aria-live="polite"></div>
      <button class="btn primary w100" data-act="szapply" hidden>בחירת המידה הזאת</button>
      <a class="link" href="#/help/sizes" data-act="closeall">לטבלת המידות המלאה</a></div></div>
    <div class="modal" id="lightbox" role="dialog" aria-modal="true" aria-label="תמונה מוגדלת" hidden><div class="lb-in"><button class="x" data-act="closeall" aria-label="סגירה">✕</button><img id="lb-img" alt=""><button class="lb-nav prev" data-act="lb" data-d="-1" aria-label="הקודמת">›</button><button class="lb-nav next" data-act="lb" data-d="1" aria-label="הבאה">‹</button></div></div>
    <div class="modal" id="a11y" role="dialog" aria-modal="true" aria-labelledby="a11y-h" hidden><div class="modal-in">
      <header><h2 id="a11y-h">♿ נגישות</h2><button class="x" data-act="closeall" aria-label="סגירה">✕</button></header>
      <div class="a11y-grid"><button data-act="a11y" data-k="font" data-v="1">א+ הגדלת טקסט</button><button data-act="a11y" data-k="font" data-v="-1">א− הקטנת טקסט</button>
      <button data-act="a11y" data-k="contrast">◐ ניגודיות גבוהה</button><button data-act="a11y" data-k="links">🔗 הדגשת קישורים</button>
      <button data-act="a11y" data-k="motion">⏸ עצירת אנימציות</button><button data-act="a11y" data-k="readable">Aa גופן קריא</button>
      <button data-act="a11yreset">↺ איפוס</button><a href="#/help/accessibility" data-act="closeall">הצהרת נגישות</a></div></div></div>
    <div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
    <a class="wa-float" target="_blank" rel="noopener" href="${KG.wa()}" aria-label="וואטסאפ — שאלו אותנו"><svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.7c-2 0-4-.5-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7zm5.9-8c-.3-.2-1.9-1-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.7 5 2.1.9 2.9 1 4 .8.6-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5l-.8-.4z"/></svg><span class="dot ${KG.supportOpen() ? 'open' : ''}"></span></a>
    <button class="a11y-btn" data-act="opena11y" aria-label="תפריט נגישות">♿</button>`;
  }

  const state = { pd: null, fit: 'regular', lb: 0, lastFocus: null };
  function open(id) {
    state.lastFocus = document.activeElement;
    $$('.modal:not([hidden]),.drawer:not([hidden])').forEach(m => (m.hidden = true));
    const el = document.getElementById(id); el.hidden = false; $('.scrim').hidden = false;
    document.body.classList.add('locked');
    requestAnimationFrame(() => el.classList.add('in'));
    (el.querySelector('input,button,[tabindex]'))?.focus();
  }
  function closeAll() {
    $$('.modal,.drawer').forEach(m => { m.classList.remove('in'); m.hidden = true; });
    $('#rm-ask')?.remove();
    $('.scrim').hidden = true; document.body.classList.remove('locked');
    state.lastFocus?.focus?.();
  }
  function toast(html, ms = 2600) {
    const t = $('#toast'); t.innerHTML = html; t.hidden = false; t.classList.add('in');
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.classList.remove('in'); setTimeout(() => (t.hidden = true), 250); }, ms);
  }
  function openCart() { $('#cart-body').innerHTML = cartBody(); open('cart'); }
  // Removing from the cart asks first, with an honest reason to keep it: the free shipping or the points they would lose.
  function askRemove(key) {
    const i = cart.items().find(x => x.key === key); if (!i) return;
    const p = KG.byId[i.id], left = cart.count() - i.qty;
    const why = left > 0 && left < PRICE.freeShipFrom && cart.shipping() === 0
      ? `בלי החולצה הזאת <b>המשלוח כבר לא חינם</b> (${fmt(PRICE.shipping)}) 🚚`
      : `החולצה הזאת שווה לכם <b>${KG.points.earn(KG.linePrice(p, i.opt) * i.qty)} נקודות יציע</b> ⭐`;
    $('#rm-ask')?.remove();
    $('#cart').insertAdjacentHTML('beforeend', `<div class="rm-ask" id="rm-ask" role="alertdialog" aria-modal="true" aria-labelledby="rm-h" aria-describedby="rm-why">
      <img src="${img(p)}" alt="" width="76" height="76"><h3 id="rm-h">רגע, בטוחים? 🥺</h3>
      <p><b>${esc(team(p).he)}</b> ${esc(KG.title(p))} כבר בסל שלכם.</p><p id="rm-why">${why}</p>
      <div class="rm-btns"><button class="btn big keep" data-act="rmkeep">לא, משאירים בסל 💚</button><button class="btn big drop" data-act="rmyes" data-key="${esc(key)}">כן, להסיר</button></div></div>`);
    requestAnimationFrame(() => $('#rm-ask')?.classList.add('in'));
    $('#rm-ask .keep').focus();
  }
  function refreshBadges() {
    $$('[data-cart-count]').forEach(e => { e.textContent = cart.count(); e.classList.toggle('has', cart.count() > 0); });
    $$('[data-wish-count]').forEach(e => { e.textContent = wish.list().length; e.classList.toggle('has', wish.list().length > 0); });
    if (!$('#cart').hidden) $('#cart-body').innerHTML = cartBody();
  }
  function bump() { $$('[data-cart-count]').forEach(e => { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }); }

  function searchResults(q) {
    if (!q.trim()) {
      const R = KG.recent.list().slice(0, 6).map(id => KG.byId[id]);
      return `<div class="s-sec"><h3>חיפושים פופולריים</h3><div class="chips-row">${['ריאל מדריד', 'ברצלונה', 'מכבי חיפה', 'בית״ר', 'מסי', 'רונאלדו', 'רטרו', 'ישראל', 'ארגנטינה', 'ילדים'].map(x => `<button class="chip" data-act="sfill" data-q="${x}">${x}</button>`).join('')}</div></div>
        ${R.length ? `<div class="s-sec"><h3>צפיתם לאחרונה</h3><div class="s-list">${R.map(sItem).join('')}</div></div>` : ''}`;
    }
    const T = KG.suggestTeams(q, 6);
    const pl = KG.D.players.filter(p => KG.norm(p.he + ' ' + p.full + ' ' + p.print).includes(KG.norm(q))).slice(0, 3);
    const r = route(), a = KG.audOf({ q, a: /נשים|אישה|נשי|women|ילד|kids/i.test(q) ? '' : r.name === 'shop' ? r.q.a : '' }), hits = KG.search(q), inA = hits.filter(p => p.a === a), P = inA.slice(0, 8);
    const other = Object.keys(AUDS).filter(x => x !== a && hits.some(p => p.a === x)).map(x => `<a class="chip" href="${link('shop', [], { q, a: x })}" data-act="closeall">${AUDS[x]} <small>${hits.filter(p => p.a === x).length}</small></a>`).join('');
    return `${T.length ? `<div class="s-sec"><h3>קבוצות ונבחרות</h3><div class="s-teams">${T.map(t => `<a href="${link('team', [t.id])}" data-act="closeall">${teamMark(t, 32)}<span>${esc(t.he)}</span><small>${t.count}</small></a>`).join('')}</div></div>` : ''}
      ${pl.length ? `<div class="s-sec"><h3>שחקנים</h3><div class="s-teams">${pl.map(p => `<a href="${link('players', [p.id])}" data-act="closeall"><img class="mark" src="${KG.asset(p.photo)}" width="32" height="32" alt=""><span>${esc(p.he)}</span></a>`).join('')}</div></div>` : ''}
      <div class="s-sec"><h3>חולצות ${AUDS[a]}</h3>${P.length ? `<div class="s-list">${P.map(sItem).join('')}</div><a class="btn ghost w100" href="${link('shop', [], { q, a })}" data-act="closeall">לכל ${inA.length} התוצאות ←</a>${other ? `<div class="chips-row"><span class="muted small">גם ב:</span>${other}</div>` : ''}` : '<p class="muted">לא מצאנו. נסו שם באנגלית או בעברית, או <a target="_blank" rel="noopener" href="' + KG.wa('היי, אני מחפש ' + q) + '">שאלו אותנו בוואטסאפ</a> — אולי נשיג.</p>'}</div>`;
  }
  const sItem = p => `<a class="s-item" href="#/p/${p.id}" data-act="closeall"><img src="${img(p)}" alt="" width="56" height="56" loading="lazy"><span><b>${esc(team(p).he)}</b> ${esc(KG.title(p))}</span><em>${fmt(p.p)}</em></a>`;

  function sizerCompute() {
    const p = state.pd && KG.byId[state.pd.id];
    let r;
    if (p && p.a === 'kids') { const s = KG.kidSizeForAge($('#sz-age').value); r = $('#sz-age').value ? { size: s, note: 'מידה ' + s + ' מתאימה לגיל ' + KG.KID_AGE[s] + '. ילד/ה גבוה/ה לגילו? קחו מידה אחת מעל.' } : null; }
    else r = KG.sizeAdvice($('#sz-h-in').value, $('#sz-w-in').value, state.fit, state.pd?.version);
    $('#sz-out').innerHTML = r ? `<div class="sz-big">${r.size}</div><p>${esc(r.note || 'המידה שמתאימה לכם לפי הגובה והמשקל.')}</p>${r.row ? `<small>אורך ${r.row[1]} · רוחב ${r.row[2]} ס״מ</small>` : ''}` : '';
    const ap = $('[data-act="szapply"]'); ap.hidden = !(r && p); ap.dataset.v = r ? r.size : '';
  }

  /* ---------- events (delegated) ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act, id = el.dataset.id;
    const s = state.pd;
    switch (a) {
      case 'wish': { e.preventDefault(); const on = wish.toggle(id); $$(`.wish[data-id="${id}"]`).forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); toast(on ? '❤️ נשמר לשמורים <a href="#/saved">לצפייה</a>' : 'הוסר מהשמורים'); break; }
      case 'quick': { e.preventDefault(); const p = KG.byId[id]; const sz = KG.LS.get('lastSize', {})[p.a]; if (!sz) { location.hash = '#/p/' + id; toast('בחרו מידה ונוסיף לסל 👕'); break; } cart.add(id, { size: sz, version: 'fan' }); bump(); toast(`נוסף לסל · מידה ${sz} <button class="link" data-act="opencart">לסל</button>`); break; }
      case 'opencart': e.preventDefault(); openCart(); break;
      case 'closecart': case 'closeall': if (a === 'closeall' && el.tagName === 'A') { closeAll(); break; } e.preventDefault?.(); closeAll(); if (el.tagName === 'A') location.hash = el.getAttribute('href'); break;
      case 'opensearch': e.preventDefault(); open('search'); $('#s-res').innerHTML = searchResults($('#sq').value); break;
      case 'sfill': $('#sq').value = el.dataset.q; $('#s-res').innerHTML = searchResults(el.dataset.q); break;
      case 'opena11y': open('a11y'); break;
      case 'a11y': { const st = KG.a11y.get(); if (el.dataset.k === 'font') KG.a11y.set('font', Math.max(-1, Math.min(4, (st.font || 0) + +el.dataset.v))); else KG.a11y.set(el.dataset.k, !st[el.dataset.k]); break; }
      case 'a11yreset': KG.a11y.reset(); break;
      case 'more': { const n = +el.dataset.n + PAGE; const r = route(); const L = currentList(r); el.closest('.more-wrap').outerHTML = ''; $('#results').innerHTML = grid(L, { limit: n }); break; }
      case 'qty': { const i = cart.items().find(x => x.key === el.dataset.key); if (i.qty + +el.dataset.d <= 0) askRemove(i.key); else cart.qty(el.dataset.key, i.qty + +el.dataset.d); break; }
      case 'rm': askRemove(el.dataset.key); break;
      case 'rmkeep': $('#rm-ask')?.remove(); toast('💚 נשאר בסל'); break;
      case 'rmyes': $('#rm-ask')?.remove(); cart.remove(el.dataset.key); toast('הוסר מהסל'); break;
      case 'fav': KG.fav.set(KG.fav.get() === id ? '' : id); render(); toast(KG.fav.get() ? '❤️ הדף הראשי יותאם לקבוצה שלך' : 'הוסר'); break;
      case 'shareWish': window.open('https://wa.me/?text=' + encodeURIComponent('רשימת המשאלות שלי מיציע 🎁\n' + wish.list().map(i => KG.byId[i].n + ' — ' + location.href.split('#')[0] + '#/p/' + i).join('\n')), '_blank', 'noopener'); break;
      // product page
      case 'size': $$('[data-act="size"]').forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-checked', b === el); }); s.size = el.dataset.v; $('#pd-err').hidden = true; pdUpdate(); break;
      case 'version': $$('[data-act="version"]').forEach(b => b.classList.toggle('on', b === el)); s.version = el.dataset.v;
        $('#version-tip').textContent = s.version === 'player' ? '⭐ גזרה צמודה כמו על המגרש, בד דק ונושם. מומלץ מידה אחת גדולה (עד XXL).' : 'גזרה נוחה ומרווחת, המידה הרגילה שלך.';
        $$('[data-act="size"][data-v="3XL"]').forEach(b => { b.disabled = s.version === 'player'; if (b.disabled && s.size === '3XL') { b.classList.remove('on'); s.size = ''; } }); pdUpdate(); break;
      case 'versioninfo': toast('👕 אוהד: גזרה נוחה ומרווחת. ⭐ שחקן: צמודה, בד דק שמתייבש מהר — מידה אחת גדולה.', 5000); break;
      case 'pmode': $$('[data-act="pmode"]').forEach(b => b.classList.toggle('on', b === el)); s.print.mode = el.dataset.v;
        $$('.pmode').forEach(x => (x.hidden = !x.classList.contains('pm-' + s.print.mode)));
        if (s.print.mode === 'none') { s.print.name = ''; s.print.number = ''; }
        if (s.print.mode === 'custom') { s.print.name = $('#pc-name').value; s.print.number = $('#pc-num').value; $('#pc-name').focus(); }
        if (s.print.mode === 'player') { const f = $('.pl-pick.on') || $('.pl-pick'); f && f.click(); }
        showBack(); pdUpdate(); break;
      case 'plpick': $$('.pl-pick').forEach(b => b.classList.toggle('on', b === el)); s.print.name = el.dataset.name; s.print.number = el.dataset.num; showBack(); pdUpdate(); break;
      case 'shortsize': $$('[data-act="shortsize"]').forEach(b => b.classList.toggle('on', b === el)); s.shortsSize = el.dataset.v; break;
      case 'thumb': $$('.g-thumbs button').forEach(b => b.classList.toggle('on', b === el)); if (el.dataset.i === 'back') showBack(); else { hideBack(); const im = $(`.g-main img[data-i="${el.dataset.i}"]`); im.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); state.lb = +el.dataset.i; } break;
      case 'zoom': { if (e.target.closest('.jersey-wrap')) break; const im = e.target.closest('img'); state.lb = im ? +im.dataset.i : 0; lb(0); open('lightbox'); break; }
      case 'lb': lb(+el.dataset.d); break;
      case 'sizeguide': { const p = state.pd && KG.byId[state.pd.id]; $('#sz-adult').hidden = !!(p && p.a === 'kids'); $('#sz-kid').hidden = !(p && p.a === 'kids'); open('sizer'); sizerCompute(); break; }
      case 'fit': $$('[data-act="fit"]').forEach(b => b.classList.toggle('on', b === el)); state.fit = el.dataset.v; sizerCompute(); break;
      case 'szapply': { closeAll(); const b = $(`[data-act="size"][data-v="${el.dataset.v}"]`); b && b.click(); toast('מידה ' + el.dataset.v + ' נבחרה ✓'); break; }
      case 'add': case 'buynow': {
        const p = KG.byId[s.id];
        if (!s.size) { const er = $('#pd-err'); er.textContent = 'בחרו מידה קודם 👆'; er.hidden = false; $('.sizes').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('.sizes').classList.remove('shake'); void $('.sizes').offsetWidth; $('.sizes').classList.add('shake'); break; }
        if (s.print.mode === 'custom' && !s.print.name && !s.print.number) { const er = $('#pd-err'); er.textContent = 'כתבו שם או מספר, או בחרו "בלי שם"'; er.hidden = false; break; }
        if (s.shorts && !s.shortsSize) s.shortsSize = s.size;
        const ls = KG.LS.get('lastSize', {}); ls[p.a] = s.size; KG.LS.set('lastSize', ls);
        cart.add(p.id, pdOpt()); bump();
        if (a === 'buynow') location.hash = '#/checkout'; else openCart();
        break;
      }
      case 'groupshare': window.open('https://wa.me/?text=' + encodeURIComponent('מזמין חולצות מיציע 🏟️ תוסיפו גם את שלכם ונקבל משלוח חינם:\n' + KG.group.link()), '_blank', 'noopener'); break;
      case 'joinadd': KG.group.parse(el.dataset.c).forEach(([id, o, q]) => cart.add(id, o, q)); toast('👥 נוסף לסל'); openCart(); break;
      case 'giftv': $$('[data-act="giftv"]').forEach(b => b.classList.toggle('on', b === el)); $('#gift-prev img').src = img(KG.byId['gift-' + el.dataset.v]); break;
      case 'giftocc': { const m = $('.gift-form [name=msg]'); const T = { 'יום הולדת': 'מזל טוב ליום ההולדת! 🎂', 'בר/בת מצווה': 'מזל טוב לבר/בת המצווה! 🎉', 'סתם כי בא לי': 'סתם כי מגיע לך 💚', 'אליפות!': 'אלופים!!! 🏆', 'חג': 'חג שמח! 🎁' }; m.value = T[el.dataset.v]; $('#gift-msg-prev').textContent = m.value; break; }
      case 'predsend': toast('✅ הניחושים נשלחו! בהצלחה 🍀', 3500); break;
    }
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'sq') { $('#s-res').innerHTML = searchResults(el.value); }
    if (el.id === 'pc-name' || el.id === 'pc-num') {
      if (el.id === 'pc-num') el.value = el.value.replace(/\D/g, '').slice(0, 2);
      if (el.id === 'pc-name') el.value = el.value.replace(/[^A-Za-z .'-]/g, '').toUpperCase();
      state.pd.print.name = $('#pc-name').value; state.pd.print.number = $('#pc-num').value; showBack(); pdUpdate();
    }
    if (['sz-h-in', 'sz-w-in', 'sz-age'].includes(el.id)) sizerCompute();
    if (el.name === 'msg' && el.closest('.gift-form')) $('#gift-msg-prev').textContent = el.value || 'מזל טוב! 🎉';
    if (el.dataset.act === 'pred') KG.predict.set(+el.dataset.i, +el.dataset.side, el.value === '' ? null : +el.value);
  });
  document.addEventListener('change', e => {
    const el = e.target, s = state.pd;
    if (el.dataset.act === 'sort' || el.dataset.act === 'max') { const r = route(); location.hash = link('shop', [], { ...r.q, [el.dataset.act]: el.value }); }
    if (el.dataset.act === 'patch') { s.patches = $$('[data-act="patch"]:checked').map(x => x.value); pdUpdate(); }
    if (el.dataset.act === 'long') { s.long = el.checked; pdUpdate(); }
    if (el.dataset.act === 'shorts') { s.shorts = el.checked; $('#shorts-sizes').hidden = !el.checked; pdUpdate(); }
  });
  document.addEventListener('submit', e => {
    const f = e.target, a = f.dataset.act; if (!a) return; e.preventDefault();
    if (a === 'shopsearch' || a === 'bigsearch') { const q = f.q.value.trim(); closeAll(); location.hash = link('shop', [], { ...(a === 'shopsearch' ? route().q : {}), q }); }
    if (a === 'giftadd') { const v = $('[data-act="giftv"].on').dataset.v; cart.add('gift-' + v, { to: f.to.value.trim(), msg: f.msg.value.trim() }); toast('🎁 כרטיס המתנה נוסף'); openCart(); return; }
    if (a === 'coupon') { const ok = cart.setCoupon(f.c.value); toast(ok ? '🎉 הקופון הופעל' : 'קוד הקופון לא תקין'); if (route().name === 'checkout') render(); }
    if (a === 'order') {
      const d = Object.fromEntries(new FormData(f)); d.gift = !!d.gift; d.news = !!d.news;
      const bad = [...f.elements].filter(x => x.willValidate && !x.checkValidity());
      $$('.co-form .invalid').forEach(x => x.classList.remove('invalid')); bad.forEach(x => x.classList.add('invalid'));
      if (bad.length) { const er = $('#co-err'); er.textContent = bad[0].name === 'phone' ? 'מספר הטלפון לא תקין (לדוגמה 050-1234567)' : bad[0].name === 'terms' ? 'צריך לאשר את התקנון' : 'יש למלא את כל השדות המסומנים'; er.hidden = false; bad[0].focus(); return; }
      const { terms, ...keep } = d; KG.LS.set('form', keep);
      const btn = f.querySelector('button.primary'), er = $('#co-err'); btn.disabled = true; er.hidden = true;
      KG.placeOrder(d).then(o => { location.hash = '#/done/' + o.id; }, err => { er.textContent = err.message; er.hidden = false; btn.disabled = false; });
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeAll();
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $('[data-act="opensearch"]')?.click(); }
    if (!$('#lightbox').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) lb(e.key === 'ArrowLeft' ? 1 : -1);
    if (e.key === 'Enter' && e.target.dataset?.act === 'zoom') e.target.click();
    // focus trap inside open dialog
    if (e.key === 'Tab') { const m = $('.modal:not([hidden]),.drawer:not([hidden])'); if (m) { const f = $$('a,button,input,select,textarea', m).filter(x => !x.disabled && x.offsetParent); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } } }
  });

  function showBack() {
    const g = $('.g-main'); if (!g) return;
    let w = $('.jersey-wrap', g);
    if (!w) { w = document.createElement('div'); w.className = 'jersey-wrap'; g.prepend(w); }
    g.classList.add('show-back'); w.innerHTML = jersey(team(KG.byId[state.pd.id]), state.pd.print.name, state.pd.print.number);
    $$('.g-thumbs button').forEach(b => b.classList.toggle('on', b.dataset.i === 'back'));
  }
  function hideBack() { $('.g-main')?.classList.remove('show-back'); }
  function lb(d) {
    const p = KG.byId[state.pd.id]; state.lb = (state.lb + d + p.im.length) % p.im.length;
    $('#lb-img').src = img(p, state.lb); $('#lb-img').alt = p.n + ' — תמונה ' + (state.lb + 1);
  }

  /* ---------- router ---------- */
  const route = KG.route;
  function currentList(r) {
    if (r.name === 'shop') return KG.filter({ ...r.q, a: KG.audOf(r.q) });
    if (r.name === 'team') return teamList(r.args[0], r.q).L;
    if (r.name === 'saved') return wish.list().map(id => KG.byId[id]);
    return (window.SHELL.list && window.SHELL.list(r)) || [];
  }
  function render() {
    const r = route(), S = window.SHELL;
    const views = { shop: () => shop(r.q), p: () => product(r.args[0], r.q), team: () => teamPage(r.args[0], r.q), players: () => players(r.args[0]), predict, saved, checkout, done: () => done(r.args[0]), help: () => help(r.args[0]) };
    views.gift = gift; views.join = () => join(r.q.c);
    const html = (S.views && S.views[r.name] && S.views[r.name](r)) || (r.name === 'home' ? S.home(r) : views[r.name] ? views[r.name]() : notFound());
    const app = $('#app'); app.innerHTML = html;
    document.title = (r.name === 'p' && KG.byId[r.args[0]] ? KG.byId[r.args[0]].n + ' · ' : '') + 'יציע — חולצות כדורגל';
    $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === r.name));
    if (r.name === 'p' && KG.byId[r.args[0]] && KG.byId[r.args[0]].k !== 'gift') { pdUpdate(); if (r.q.pn) showBack(); stickyBuy(); }
    S.after && S.after(r);
    if (!render.keepScroll) window.scrollTo(0, 0);
    render.keepScroll = false;
    refreshBadges();
  }
  function stickyBuy() {
    const sb = $('#sticky-buy'), btn = $('.buy-actions'); if (!sb || !btn) return;
    new IntersectionObserver(([en]) => sb.classList.toggle('show', !en.isIntersecting && en.boundingClientRect.top < 0)).observe(btn);
  }

  function boot() {
    document.body.insertAdjacentHTML('beforeend', overlays());
    window.addEventListener('hashchange', render);
    KG.on(refreshBadges);
    render();
  }
  window.V = { card, grid, rail, jersey, teamMark, heart, badge, shop, product, teamPage, players, predict, saved, checkout, help, cartBody, open, closeAll, toast, openCart, render, boot, searchResults, $, $$, optText };
})();
