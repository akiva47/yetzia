// Shared by the api/ routes: the catalogue and prices (same files the browser loads) and YETZIA's database.
const fs = require('fs'), path = require('path'), vm = require('vm');

let cat;
function catalogue() {
  if (cat) return cat;
  const w = {};
  for (const f of ['shared/data.js', 'shared/pricing.js']) vm.runInNewContext(fs.readFileSync(path.join(process.cwd(), f), 'utf8'), { window: w });
  const P = w.KG_PRICING, byId = Object.fromEntries(w.KG_DATA.products.map(p => [p.id, p]));
  const find = id => {
    const m = /^gift-(\d+)$/.exec(id);
    return m ? (P.GIFTS.includes(+m[1]) ? { id, n: 'כרטיס מתנה — ₪' + m[1], p: +m[1], k: 'gift' } : undefined) : byId[id];
  };
  return (cat = { P, find });
}

// PostgREST with the service key (server only; it bypasses row security).
async function db(pathAndQuery, init = {}) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = { apikey: key, 'content-type': 'application/json', ...init.headers };
  if (!key.startsWith('sb_')) headers.authorization = 'Bearer ' + key; // legacy JWT keys also need this header
  return fetch(url + '/rest/v1/' + pathAndQuery, { ...init, headers });
}
const dbReady = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

module.exports = { catalogue, db, dbReady };
