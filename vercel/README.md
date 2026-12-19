# Turbolu API — Vercel + Upstash sürümü

Cloudflare Worker kodunun (`../worker/src/`) Vercel serverless function +
Upstash Redis üzerinde çalışan hâli. Kod aynen kullanılır; yalnızca
`env.MC_DB` (KV) Upstash REST üzerine yazılmış ince katmanla karşılanır
(`api/_kv.js`). `TURBOLU_LOCK` yoktur, kilit süreç içinde çalışır.

## Kurulum

1. **Upstash**: upstash.com'da ücretsiz Redis veritabanı aç.
   `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN` değerlerini al.
2. **Vercel**: vercel.com'da projeyi bu repodan içe aktar, kök dizin
   olarak `vercel/` seç (ya da `vercel` CLI ile bu klasörden deploy et).
3. **Ortam değişkenleri** (Vercel proje ayarları → Environment Variables).
   Değerler Cloudflare secret'larıyla aynı olacak:
   - `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
   - `ADMIN_PASSWORD`, `ADMIN_GOOGLE_EMAIL`
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
   - `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`
   - `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`
   - `XBOX_CLIENT_ID`, `XBOX_CLIENT_SECRET`
   - `RESEND_API_KEY`, `RESEND_FROM` (varsa)
   - `OPENMAIL_API_KEY`, `OPENMAIL_INBOX_ID`
   - `MAIL_WEBHOOK_URL`, `MAIL_WEBHOOK_SECRET` (varsa)
   - `OAUTH_ALLOWED_ORIGINS` (ör. `https://tforum.wasmer.app`)
   - `OAUTH_DEFAULT_REDIRECT` (varsa)
4. **Veri taşıma**: kısa bakım penceresinde
   `CF_ACCOUNT_ID=... CF_NAMESPACE_ID=... CF_API_TOKEN=... UPSTASH_REDIS_REST_URL=... UPSTASH_REDIS_REST_TOKEN=... node migrate.mjs`
   Süreli anahtarlar kalan süreleriyle taşınır.
5. **OAuth callback**: Google/GitHub/Microsoft/Xbox panellerinde callback
   adresini yeni alan adına güncelle
   (`https://<proje>.vercel.app/api/auth/oauth/callback/<sağlayıcı>` —
   kesin yol worker kodundaki callback yolundan kontrol edilmeli).
6. **API adresi**: site (`site-account.js`, `mc/app.js`, `bedrock/app.js`,
   panel, TFORUM `app.js`) ve TChat uygulamasındaki API adresini yeni
   adrese çevirip yayınla.

## Notlar

- Ücretsiz Upstash: günlük komut kotası vardır; yoklama aralığı ve
  önbellekler buna göre ayarlıdır.
- Vercel function süresi `vercel.json` içinde 60 sn.

