// Cloudflare KV arayüzünü Upstash Redis REST API üzerinde sağlayan katman.
// Ek paket yok; komutlar fetch ile POST gövdesinde JSON dizi olarak gider.
export function createKvShim(url, token) {
  async function cmd(...args) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.error) throw new Error(`Upstash hatası: ${data.error || r.status}`);
    return data.result;
  }
  const escapeGlob = (s) => s.replace(/([*?\[\]\\])/g, '\\$1');
  return {
    async get(key) { return await cmd('GET', key); },
    async put(key, value, options) {
      if (options?.expirationTtl) await cmd('SET', key, value, 'EX', String(options.expirationTtl));
      else await cmd('SET', key, value);
    },
    async delete(key) { await cmd('DEL', key); },
    async list(options = {}) {
      const prefix = options.prefix ?? '';
      let cursor = options.cursor || '0';
      const keys = [];
      // SCAN sayfalı gezer; 1000 anahtar dolana veya tarama bitene kadar devam.
      do {
        const [next, batch] = await cmd('SCAN', cursor, 'MATCH', escapeGlob(prefix) + '*', 'COUNT', '1000');
        cursor = next;
        for (const name of batch) if (name.startsWith(prefix)) keys.push({ name });
      } while (cursor !== '0' && keys.length < 1000);
      const complete = cursor === '0';
      return { keys: keys.slice(0, 1000), list_complete: complete, cursor: complete ? undefined : cursor };
    },
  };
}
