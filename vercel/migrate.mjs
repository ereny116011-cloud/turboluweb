// Cloudflare KV -> Upstash Redis veri taşıma.
// Gerekli ortam değişkenleri: CF_ACCOUNT_ID, CF_NAMESPACE_ID, CF_API_TOKEN,
// UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
// Çalıştırma: node migrate.mjs   (kısa bakım penceresinde önerilir)
const { CF_ACCOUNT_ID, CF_NAMESPACE_ID, CF_API_TOKEN,
        UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN } = process.env;
for (const [k, v] of Object.entries({ CF_ACCOUNT_ID, CF_NAMESPACE_ID, CF_API_TOKEN,
  UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN }))
  if (!v) { console.error(`Eksik ortam değişkeni: ${k}`); process.exit(1); }

const cf = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/storage/kv/namespaces/${CF_NAMESPACE_ID}`;
const cfHeaders = { Authorization: `Bearer ${CF_API_TOKEN}` };

async function upstash(...args) {
  const r = await fetch(UPSTASH_REDIS_REST_URL, { method: 'POST',
    headers: { Authorization: `Bearer ${UPSTASH_REDIS_REST_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error(`Upstash: ${d.error || r.status}`);
  return d.result;
}

let cursor, total = 0, skipped = 0;
do {
  const listUrl = `${cf}/keys?limit=1000${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
  const list = await (await fetch(listUrl, { headers: cfHeaders })).json();
  if (!list.success) throw new Error('KV listeleme hatası: ' + JSON.stringify(list.errors));
  for (const { name, expiration } of list.result) {
    const ttl = expiration ? expiration - Math.floor(Date.now() / 1000) : null;
    if (ttl !== null && ttl <= 0) { skipped++; continue; }
    const value = await (await fetch(`${cf}/values/${encodeURIComponent(name)}`, { headers: cfHeaders })).text();
    if (ttl) await upstash('SET', name, value, 'EX', String(ttl));
    else await upstash('SET', name, value);
    total++;
  }
  cursor = list.result_info?.cursor;
} while (cursor);
console.log(`Taşındı: ${total} anahtar, atlandı (süresi dolmuş): ${skipped}`);
