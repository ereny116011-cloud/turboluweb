// Cloudflare KV -> Supabase Postgres (public.kv) veri taşıma.
// Gerekli ortam değişkenleri: CF_ACCOUNT_ID, CF_NAMESPACE_ID, CF_API_TOKEN,
// SUPABASE_URL, SUPABASE_SERVICE_KEY
// Çalıştırma: node migrate.mjs   (kısa bakım penceresinde önerilir;
// önce supabase/schema.sql çalıştırılmış olmalı)
const { CF_ACCOUNT_ID, CF_NAMESPACE_ID, CF_API_TOKEN,
        SUPABASE_URL, SUPABASE_SERVICE_KEY } = process.env;
for (const [k, v] of Object.entries({ CF_ACCOUNT_ID, CF_NAMESPACE_ID, CF_API_TOKEN,
  SUPABASE_URL, SUPABASE_SERVICE_KEY }))
  if (!v) { console.error(`Eksik ortam değişkeni: ${k}`); process.exit(1); }

const cf = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/storage/kv/namespaces/${CF_NAMESPACE_ID}`;
const cfHeaders = { Authorization: `Bearer ${CF_API_TOKEN}` };
const sbUrl = SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/kv';
const sbHeaders = {
  apikey: SUPABASE_SERVICE_KEY,
  Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'resolution=merge-duplicates,return=minimal',
};

async function upsertBatch(rows) {
  if (!rows.length) return;
  const r = await fetch(sbUrl, { method: 'POST', headers: sbHeaders, body: JSON.stringify(rows) });
  if (!r.ok) throw new Error(`Supabase: ${r.status} ${(await r.text()).slice(0, 200)}`);
}

let cursor, total = 0, skipped = 0, batch = [];
do {
  const listUrl = `${cf}/keys?limit=1000${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
  const list = await (await fetch(listUrl, { headers: cfHeaders })).json();
  if (!list.success) throw new Error('KV listeleme hatası: ' + JSON.stringify(list.errors));
  for (const { name, expiration } of list.result) {
    const ttl = expiration ? expiration - Math.floor(Date.now() / 1000) : null;
    if (ttl !== null && ttl <= 0) { skipped++; continue; }
    const value = await (await fetch(`${cf}/values/${encodeURIComponent(name)}`, { headers: cfHeaders })).text();
    batch.push({
      key: name,
      value,
      expires_at: expiration ? new Date(expiration * 1000).toISOString() : null,
    });
    total++;
    if (batch.length >= 100) { await upsertBatch(batch); batch = []; }
  }
  cursor = list.result_info?.cursor;
} while (cursor);
await upsertBatch(batch);
console.log(`Taşındı: ${total} anahtar, atlandı (süresi dolmuş): ${skipped}`);
