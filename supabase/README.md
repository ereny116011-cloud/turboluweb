# Turbolu arka uç — Supabase sürümü

Plan: girişler Cloudflare'da kalır; mesajlar ve veri Supabase Postgres'te
(uçtan uca şifreli metin), medya Wasmer 100 GB volume'da, API Vercel'de
çalışır. Upstash ücretsizde 250 MB verdiği için depolama Supabase'e alındı.

API kodu aynen Worker kodudur; yalnızca `env.MC_DB` (KV arayüzü) Supabase
PostgREST üzerine yazılmış katmanla karşılanır
(`../vercel/api/_supabase-kv.js`). Vercel girişi, `SUPABASE_URL` ve
`SUPABASE_SERVICE_KEY` tanımlıysa Supabase'i, değilse yedek olarak
Upstash'i kullanır.

## Kurulum

1. **Supabase projesi**: supabase.com'da GitHub ile giriş yap, yeni proje
   aç (bölge: Frankfurt / eu-central-1 önerilir). Proje parolasını sakla.
2. **Şema**: Panelde SQL Editor'ı aç, `schema.sql` içeriğini yapıştırıp
   çalıştır. `public.kv` tablosu ve prefix index'i oluşur. RLS açık ve
   politika yok; tabloya yalnızca service_role anahtarı erişir.
3. **Anahtarlar**: Panelde Settings → API bölümünden şunları al:
   - Project URL → `SUPABASE_URL`
   - `service_role` anahtarı → `SUPABASE_SERVICE_KEY`
     (anon anahtarı değil; service_role yalnızca sunucuda durur,
     istemciye ve repoya asla girmez.)
4. **Vercel ortam değişkenleri**: `turbolu-api` projesine
   `SUPABASE_URL` ve `SUPABASE_SERVICE_KEY` ekle, yeniden deploy et.
   Diğer değişkenler (OAuth, e-posta vb.) `../vercel/README.md` içinde
   listelidir; girişler Cloudflare'da kaldığı sürece OAuth anahtarları
   Vercel'de gerekmeyebilir.
5. **Veri taşıma**: kısa bakım penceresinde
   `CF_ACCOUNT_ID=... CF_NAMESPACE_ID=... CF_API_TOKEN=... SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node migrate.mjs`
   Süreli anahtarlar kalan süreleriyle taşınır, süresi dolmuşlar atlanır.
6. **Doğrulama**: `https://turbolu-api.vercel.app/api/items` ve arkadaş
   araması gibi uçları kontrol et; sonra site/TFORUM/TChat API adresini
   yeni adrese çevir.

## Notlar

- Ücretsiz Supabase: 500 MB veritabanı, 1 GB depolama. Medya Wasmer'da
  olduğu için veritabanı yalnızca metin/JSON tutar.
- Süresi dolan satırlar okumada yok sayılır; yer temizliği için
  `select public.kv_temizle();` istenirse pg_cron ile saatlik çalıştırılır.
- İkinci aşamada chat, `schema.sql` sonundaki `messages`/`conversations`
  tablolarına taşınabilir; o zaman Supabase Realtime ile yoklama kalkar.
