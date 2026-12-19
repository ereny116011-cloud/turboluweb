// Cloudflare KV arayüzünü Supabase Postgres (PostgREST) üzerinde sağlayan katman.
// Ek paket yok; istekler fetch ile gider. Tablo: public.kv (supabase/schema.sql).
// SUPABASE_SERVICE_KEY service_role anahtarıdır; yalnızca sunucuda kullanılır.
export function createSupabaseKvShim(url, serviceKey) {
  const base = String(url || '').replace(/\/$/, '') + '/rest/v1/kv';
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };

  async function req(path, options = {}) {
    const r = await fetch(base + path, { ...options, headers: { ...headers, ...options.headers } });
    if (!r.ok) {
      const text = await r.text().catch(() => '');
      throw new Error(`Supabase hatası: ${r.status} ${text.slice(0, 200)}`);
    }
    return r;
  }

  // PostgREST filtre değerlerinde virgül/parantez özel anlam taşır; anahtarları
  // çift tırnakla sarıp içindeki tırnak/ters bölüyü kaçışlıyoruz.
  const q = (v) => '"' + String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
  // LIKE deseninde % _ \ özel; prefix içindeki karşılıklarını kaçışla.
  const likePrefix = (s) => s.replace(/([\\%_])/g, '\\$1') + '%';
  const alive = (row) => !row.expires_at || Date.parse(row.expires_at) > Date.now();

  return {
    async get(key) {
      const r = await req(`?key=eq.${encodeURIComponent(q(key))}&select=value,expires_at`);
      const rows = await r.json();
      if (!rows.length || !alive(rows[0])) return null;
      return rows[0].value;
    },
    async put(key, value, options) {
      const row = {
        key,
        value,
        expires_at: options?.expirationTtl
          ? new Date(Date.now() + options.expirationTtl * 1000).toISOString()
          : null,
      };
      await req('', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(row),
      });
    },
    async delete(key) {
      await req(`?key=eq.${encodeURIComponent(q(key))}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=minimal' },
      });
    },
    async list(options = {}) {
      const prefix = options.prefix ?? '';
      // Cursor, son dönen anahtardır; sayfalama key > cursor ile ilerler.
      const cursor = options.cursor || '';
      const params = new URLSearchParams({
        select: 'key,expires_at',
        key: `like.${likePrefix(prefix)}`,
        order: 'key.asc',
        limit: '1000',
      });
      let path = `?${params}`;
      if (cursor) path += `&key=gt.${encodeURIComponent(q(cursor))}`;
      const r = await req(path);
      const rows = await r.json();
      const keys = rows.filter(alive).map((row) => ({ name: row.key }));
      const complete = rows.length < 1000;
      return {
        keys,
        list_complete: complete,
        cursor: complete ? undefined : rows[rows.length - 1].key,
      };
    },
  };
}
