/* ============================================================================
   TURBOLUMC API — CLOUDFLARE WORKER (TAM KOD)
   ============================================================================
   Bu dosya, mevcut worker kodunun tamamıdır; yalnızca şu 4 yerde değişiklik
   yapıldı:

   [1] En üste "sifreSifirlamaMaili()" e-posta şablonu eklendi.
   [2] "/sifirla" bloğu: 100 satırlık gömülü HTML kaldırıldı, yerine sitendeki
       /mc/reset.html sayfasına yönlendirme geldi.
   [3] "/api/forgot-password": e-posta artık yeni şablonla gönderiliyor.
       Ayrıca kayıtlı olmayan e-postaya da aynı cevap dönüyor (kullanıcı
       numaralandırma açığı kapatıldı).
   [4] Admin parolası koddan ÇIKARILDI. Artık env.ADMIN_PASSWORD gizli
       değişkeninden okunuyor; secret yoksa admin oluşturulmuyor.

   DEĞİŞTİRİLMEYEN: "from: onboarding@resend.dev" aynen korundu. Alan adını
   Resend panelinden doğrulamadan bunu değiştirirsen mailler gönderilmez.

   YAPILACAK: Cloudflare panelinde worker'ı aç, tüm içeriği bununla değiştir,
   Deploy'a bas. Ayrıca Settings -> Variables and Secrets bölümünden
   ADMIN_PASSWORD adında bir Secret tanımla.
   ============================================================================ */

/* ==========================================================================
   ŞİFRE SIFIRLAMA E-POSTASI
   Tablo tabanlı, satır içi stilli — Gmail, Outlook ve Apple Mail uyumlu.
   ========================================================================== */
function sifreSifirlamaMaili({ username, email, resetLink }) {
  return `<!DOCTYPE html>
<html lang="tr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="dark light">
  <meta name="supported-color-schemes" content="dark light">
  <title>Şifreni Sıfırla - TurboluMC</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <![endif]-->
  <style>
    body { margin: 0 !important; padding: 0 !important; width: 100% !important; }
    table { border-collapse: collapse !important; }
    img { border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }
    a { text-decoration: none; }
    @media (max-width: 620px) {
      .wrap { width: 100% !important; }
      .pad { padding-left: 22px !important; padding-right: 22px !important; }
      .btn a { display: block !important; width: auto !important; }
      .h1 { font-size: 24px !important; }
    }
  </style>
</head>
<body style="margin:0; padding:0; background-color:#07090b;">

  <div style="display:none; max-height:0; overflow:hidden; opacity:0; color:#07090b; font-size:1px; line-height:1px;">
    TurboluMC hesabın için parola sıfırlama bağlantın hazır. Bağlantı 30 dakika geçerli.
    &#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#07090b;">
    <tr>
      <td align="center" style="padding: 36px 12px;">

        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="wrap"
               style="width:600px; max-width:600px; background-color:#0d1015; border-radius:20px; border:1px solid #1c2430; overflow:hidden;">

          <tr>
            <td height="4" style="height:4px; background-color:#22c55e; font-size:0; line-height:0;">&nbsp;</td>
          </tr>

          <tr>
            <td align="center" class="pad" style="padding: 34px 40px 0 40px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:17px; font-weight:700; letter-spacing:0.3px; color:#22c55e;">
                    TurboluMC
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding: 26px 40px 0 40px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" width="72" height="72"
                      style="width:72px; height:72px; background-color:#12241a; border:1px solid #1f4630; border-radius:50%; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:30px; line-height:72px; text-align:center;">
                    🔐
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" class="pad" style="padding: 22px 40px 0 40px;">
              <h1 class="h1" style="margin:0; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:27px; line-height:1.3; font-weight:700; color:#f1f5f3; letter-spacing:-0.4px;">
                Şifreni sıfırla
              </h1>
            </td>
          </tr>

          <tr>
            <td align="center" class="pad" style="padding: 14px 46px 0 46px;">
              <p style="margin:0; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.65; color:#9fb0a8;">
                Merhaba <strong style="color:#e6efe9;">${username}</strong>,<br>
                TurboluMC hesabın için bir parola sıfırlama talebi aldık. Yeni parolanı belirlemek için aşağıdaki butona tıkla.
              </p>
            </td>
          </tr>

          <tr>
            <td align="center" class="pad" style="padding: 30px 40px 0 40px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="btn">
                <tr>
                  <td align="center" bgcolor="#22c55e" style="border-radius:12px; box-shadow:0 8px 24px rgba(34,197,94,0.35);">
                    <a href="${resetLink}"
                       style="display:inline-block; padding:16px 44px; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:16px; font-weight:700; color:#06120a; text-decoration:none; border-radius:12px; letter-spacing:0.2px;">
                      Yeni Parola Belirle &nbsp;→
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" class="pad" style="padding: 26px 46px 0 46px;">
              <p style="margin:0 0 8px 0; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:13px; line-height:1.6; color:#8a9a93;">
                Buton çalışmazsa bu bağlantıyı tarayıcına yapıştır:
              </p>
              <p style="margin:0; font-family:'Courier New',Consolas,monospace; font-size:12px; line-height:1.6; color:#22c55e; word-break:break-all;">
                ${resetLink}
              </p>
            </td>
          </tr>

          <tr>
            <td class="pad" style="padding: 32px 40px 0 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr><td height="1" style="height:1px; background-color:#1c2430; font-size:0; line-height:0;">&nbsp;</td></tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="pad" style="padding: 26px 40px 0 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                     style="background-color:#101720; border-left:3px solid #22c55e; border-radius:10px;">
                <tr>
                  <td style="padding: 16px 20px; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:13px; line-height:1.75; color:#9fb0a8;">
                    <strong style="color:#e6efe9;">⏳ 30 dakika geçerli</strong><br>
                    Bu bağlantı 30 dakika boyunca ve yalnızca bir kez kullanılabilir.
                    Parolanı belirledikten sonra bağlantı geçersiz olur.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="pad" style="padding: 14px 40px 0 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                     style="background-color:#1a1410; border-left:3px solid #f59e0b; border-radius:10px;">
                <tr>
                  <td style="padding: 16px 20px; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:13px; line-height:1.75; color:#b6a99b;">
                    <strong style="color:#f1e7dd;">🛡️ Bu isteği sen yapmadıysan</strong><br>
                    Bu e-postayı yok say, parolan değişmez. Endişeleniyorsan
                    <a href="mailto:ereny116011@gmail.com" style="color:#f59e0b; text-decoration:underline;">bize ulaş</a>.
                    TurboluMC hiçbir zaman e-postayla parola sormaz.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="pad" align="center" style="padding: 34px 40px 8px 40px;">
              <p style="margin:0; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:12px; line-height:1.7; color:#6b7a74;">
                <a href="https://turboluweb.wasmer.app/" style="color:#22c55e; text-decoration:none;">turboluweb.wasmer.app</a>
                &nbsp;·&nbsp;
                <a href="https://turboluweb.wasmer.app/mc/" style="color:#22c55e; text-decoration:none;">Sunucu Paneli</a>
              </p>
            </td>
          </tr>

          <tr>
            <td class="pad" align="center" style="padding: 6px 40px 34px 40px;">
              <p style="margin:0; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:11px; line-height:1.7; color:#55635d;">
                © 2026 Turbolu Studios · Bu e-posta ${email} adresine, hesap güvenliği için gönderildi.
              </p>
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>`;
}

import { oauthIsle } from './_oauth.js';

/* Isolate ömrü boyunca yaşayan önbellek ve kilitler.
   Herkese açık listeler kısa süre önbelleğe alınır; böylece ucuz isteklerle
   KV'nin tekrar tekrar taranması (kaynak tüketme) engellenir. */
const publicCache = new Map();
const PUBLIC_CACHE_MS = 15000;
const keyLocks = new Map();
let adminChecked = false;
let statusCache = null;

/* ==========================================================================
   DURABLE OBJECT KİLİDİ — bakiye ve talep işlemleri
   Satın alma, talep tamamlama/reddetme ve puan verme işlemleri kullanıcı
   (veya talep) başına tek bir Durable Object örneğinde sıraya girer.
   Böylece farklı bölgelerden gelen eşzamanlı istekler bile çift harcama
   veya çift iade yapamaz. Bağlama yoksa (örn. panelden yapıştırma ile
   deploy) yerel kilide düşülür.
   ========================================================================== */
async function kvGetJSON(env, key) {
  const raw = await env.MC_DB.get(key);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (_) { return null; }
}
const kvPutJSON = (env, key, value) => env.MC_DB.put(key, JSON.stringify(value));
const UUID_RE_TOP = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function buyTransaction(env, username, itemId) {
  if (!UUID_RE_TOP.test(String(itemId || ''))) {
    return { status: 404, data: { error: 'Ürün bulunamadı' } };
  }
  const item = await kvGetJSON(env, `item:${itemId}`);
  if (!item) return { status: 404, data: { error: 'Ürün bulunamadı' } };
  if (!Number.isInteger(item.price) || item.price < 0) {
    return { status: 400, data: { error: 'Ürün fiyatı geçersiz.' } };
  }
  const user = await kvGetJSON(env, `user:${username}`);
  if (!user) return { status: 401, data: { error: 'Yetkisiz' } };
  if ((Number(user.balance) || 0) < item.price) {
    return { status: 400, data: { error: 'Yetersiz bakiye' } };
  }
  user.balance = (Number(user.balance) || 0) - item.price;
  await kvPutJSON(env, `user:${user.username}`, user);
  const requestId = crypto.randomUUID();
  await kvPutJSON(env, `purchase_request:${requestId}`, {
    id: requestId, user: user.username, item: item.name, itemId: item.id,
    command: item.command || '', price: item.price, status: 'pending',
    platform: item.platform || 'all',
    date: new Date().toISOString()
  });
  return { status: 200, data: { success: true, new_balance: user.balance, message: 'Talebiniz alındı.' } };
}

async function requestTransaction(env, action, requestId) {
  if (!UUID_RE_TOP.test(String(requestId || ''))) {
    return { status: 404, data: { error: 'Talep bulunamadı' } };
  }
  const req = await kvGetJSON(env, `purchase_request:${requestId}`);
  if (!req) return { status: 404, data: { error: 'Talep bulunamadı' } };
  if (req.status !== 'pending') {
    return { status: 400, data: { error: 'Bu talep zaten sonuçlandırılmış.' } };
  }
  if (action === 'complete') {
    req.status = 'completed';
    req.completedAt = new Date().toISOString();
    await kvPutJSON(env, `purchase_request:${requestId}`, req);
    return { status: 200, data: { success: true } };
  }
  req.status = 'rejected';
  req.rejectedAt = new Date().toISOString();
  const user = await kvGetJSON(env, `user:${req.user}`);
  if (user) {
    user.balance = (Number(user.balance) || 0) + (Number(req.price) || 0);
    await kvPutJSON(env, `user:${req.user}`, user);
  }
  await kvPutJSON(env, `purchase_request:${requestId}`, req);
  return { status: 200, data: { success: true, message: 'Talep reddedildi, bakiye iade edildi.' } };
}

async function pointsTransaction(env, adminUsername, username, amount, reason) {
  const user = await kvGetJSON(env, `user:${username}`);
  if (!user) return { status: 404, data: { error: 'Kullanıcı bulunamadı' } };
  const yeniPuan = Math.max(0, (Number(user.points) || 0) + amount);
  user.points = yeniPuan;
  await kvPutJSON(env, `user:${user.username}`, user);
  const kayitId = crypto.randomUUID();
  await kvPutJSON(env, `point_log:${kayitId}`, {
    id: kayitId, user: user.username, amount, result: yeniPuan,
    reason, by: adminUsername, date: new Date().toISOString()
  });
  return { status: 200, data: { success: true, username: user.username, points: yeniPuan } };
}

export class TurboluLock {
  constructor(state, env) {
    this.env = env;
    this.queue = Promise.resolve();
  }

  async fetch(request) {
    const body = await request.json().catch(() => ({}));
    const run = async () => {
      if (body.action === 'buy') return buyTransaction(this.env, body.username, body.itemId);
      if (body.action === 'complete' || body.action === 'reject') {
        return requestTransaction(this.env, body.action, body.requestId);
      }
      if (body.action === 'points') {
        return pointsTransaction(this.env, body.adminUsername, body.username, body.amount, body.reason);
      }
      return { status: 400, data: { error: 'Geçersiz işlem' } };
    };
    const result = this.queue.then(run, run);
    this.queue = result.then(() => {}, () => {});
    const { status, data } = await result;
    return new Response(JSON.stringify(data), {
      status, headers: { 'Content-Type': 'application/json' }
    });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    /* CORS yalnızca kendi sitemize ve yerel geliştirmeye açık.
       Origin başlığı olmayan istemciler (masaüstü uygulama, curl) CORS'a
       tabi değildir; yabancı bir site tarayıcıdan API'yi çağıramaz. */
    const origin = request.headers.get('Origin') || '';
    const allowedOrigins = new Set([
      'https://turboluweb.wasmer.app',
      'https://tforum.wasmer.app',
      'http://localhost:8080', 'http://localhost:8765',
      'http://127.0.0.1:8080', 'http://127.0.0.1:8765',
      url.origin,
      ...String(env.OAUTH_ALLOWED_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean)
    ]);
    const corsHeaders = {
      'Vary': 'Origin',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
    };
    if (origin && allowedOrigins.has(origin)) {
      corsHeaders['Access-Control-Allow-Origin'] = origin;
      corsHeaders['Access-Control-Allow-Methods'] = 'GET,POST,PUT,DELETE,OPTIONS';
      corsHeaders['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
      corsHeaders['Access-Control-Max-Age'] = '86400';
    }
    if (method === 'OPTIONS') {
      if (origin && !allowedOrigins.has(origin)) {
        return new Response(null, { status: 403, headers: corsHeaders });
      }
      return new Response(null, { headers: corsHeaders });
    }

    const json = (data, status = 200) => {
      /* Başarılı yönetici değişikliği herkese açık önbelleği düşürür. */
      if (status < 300 && method !== 'GET' && path.startsWith('/api/admin/')) {
        publicCache.clear();
      }
      return new Response(JSON.stringify(data), {
        status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      });
    };

    /* Aşırı büyük gövdeler ayrıştırılmadan reddedilir (en büyük meşru gövde
       ~400 KB'lık profil görselidir). */
    const contentLength = Number(request.headers.get('Content-Length') || 0);
    const govdeSiniri = path === '/api/chat/media' ? 9000000 : 1000000;
    if (Number.isFinite(contentLength) && contentLength > govdeSiniri) {
      return json({ error: 'İstek çok büyük.' }, 413);
    }

    const getJSON = async (key) => {
      const raw = await env.MC_DB.get(key);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (_) {
        // Bozuk veri tüm isteği düşürmemeli; kayıt yok sayılır.
        return null;
      }
    };
    const putJSON = (key, value) => env.MC_DB.put(key, JSON.stringify(value));
    // Medya depolama: WASMER_S3_* tanımlıysa dosya Wasmer volume'una (S3)
    // gider, veritabanında yalnızca üst bilgi kalır. Tanımlı değilse eski
    // davranış (base64 veritabanında) sürer.
    async function s3Istek(method, key, body) {
      const endpoint = String(env.WASMER_S3_ENDPOINT || '').replace(/\/$/, '');
      const bucket = env.WASMER_S3_BUCKET;
      const ak = env.WASMER_S3_ACCESS_KEY, sk = env.WASMER_S3_SECRET_KEY;
      if (!endpoint || !bucket || !ak || !sk) return null;
      const host = new URL(endpoint).host;
      const path = `/${bucket}/${key}`;
      const now = new Date();
      const amz = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      const date = amz.slice(0, 8);
      const payload = await sha256Hex(body || '');
      const canon = [method, path, '', `host:${host}\nx-amz-content-sha256:${payload}\nx-amz-date:${amz}\n`,
        'host;x-amz-content-sha256;x-amz-date', payload].join('\n');
      const scope = `${date}/us-east-1/s3/aws4_request`;
      const sts = `AWS4-HMAC-SHA256\n${amz}\n${scope}\n${await sha256Hex(canon)}`;
      const enc = new TextEncoder();
      const hmac = async (k, m) => new Uint8Array(await crypto.subtle.sign('HMAC',
        await crypto.subtle.importKey('raw', typeof k === 'string' ? enc.encode(k) : k,
          { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(m)));
      let k = await hmac('AWS4' + sk, date);
      k = await hmac(k, 'us-east-1'); k = await hmac(k, 's3'); k = await hmac(k, 'aws4_request');
      const sig = [...await hmac(k, sts)].map((b) => b.toString(16).padStart(2, '0')).join('');
      return fetch(endpoint + path, {
        method, body: body || undefined,
        headers: {
          Authorization: `AWS4-HMAC-SHA256 Credential=${ak}/${scope}, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=${sig}`,
          'x-amz-date': amz, 'x-amz-content-sha256': payload,
        },
      });
    }

    const deleteKey = async (key) => env.MC_DB.delete(key);

    /* Gövde boyutu Content-Length başlığına güvenmeden de sınırlanır. */
    async function readJson() {
      const text = await request.text();
      if (text.length > govdeSiniri) throw new SyntaxError('body-too-large');
      return JSON.parse(text);
    }

    /* KV list() sayfalı okunur; 1000 anahtar sınırı sessizce veri
       kaybettirmez. */
    const listCache = new Map();
    async function listAllKeys(prefix) {
      // KV listeleme kotası sınırlı: kullanıcı listesi 5 dk, diğerleri 15 sn önbellekte.
      const ttl = prefix === 'user:' ? 300000 : 15000;
      const hit = listCache.get(prefix);
      if (hit && Date.now() - hit.at < ttl) return hit.keys;
      const keys = [];
      let cursor;
      do {
        const page = await env.MC_DB.list({ prefix, cursor });
        for (const k of page.keys) keys.push(k.name);
        cursor = page.list_complete ? undefined : page.cursor;
      } while (cursor);
      listCache.set(prefix, { at: Date.now(), keys });
      return keys;
    }

    /* Oturumlar: her giriş ayrı bir token üretir. "Beni hatırla" açıksa
       oturum 30 gün, kapalıysa 12 saat geçerlidir (istemci ayrıca token'ı
       yalnızca sekme ömrü boyunca saklar). Token'ın kendisi KV'ye hiç
       yazılmaz; yalnızca SHA-256 özeti saklanır, böylece KV sızıntısı
       oturumları ele geçirmez. Çıkış, parola değişimi ve sıfırlama
       oturumları sunucuda iptal eder. */
    const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
    const SHORT_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const HASH_RE = /^[0-9a-f]{64}$/;
    const tokenIndexKey = (tokenHash) => `token:${tokenHash}`;

    async function sha256Hex(text) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }

    async function tokenIndexEkle(tokenHash, username, expiry) {
      if (!tokenHash || !username) return;
      const ttlSec = Math.max(60, Math.floor(((expiry || Date.now() + SESSION_TTL_MS) - Date.now()) / 1000));
      await env.MC_DB.put(tokenIndexKey(tokenHash),
        JSON.stringify({ username, expiry: expiry || Date.now() + SESSION_TTL_MS }),
        { expirationTtl: ttlSec });
    }

    async function tokenIndexSil(tokenHash) {
      if (!tokenHash) return;
      await deleteKey(tokenIndexKey(tokenHash));
    }

    function pruneSessions(user) {
      const now = Date.now();
      user.sessions = (Array.isArray(user.sessions) ? user.sessions : [])
        .filter((s) => s && HASH_RE.test(String(s.tokenHash || '')) && Number(s.expiry) > now);
      return user.sessions;
    }

    /* Yeni oturum açar ve kullanıcıyı kaydeder. En fazla 10 oturum tutulur;
       taşan en eski oturum iptal edilir. */
    async function issueSession(user, remember = true) {
      const token = crypto.randomUUID();
      const tokenHash = await sha256Hex(token);
      const expiry = Date.now() + (remember ? SESSION_TTL_MS : SHORT_SESSION_TTL_MS);
      pruneSessions(user);
      user.sessions.push({ tokenHash, expiry, remember: Boolean(remember) });
      while (user.sessions.length > 10) {
        const eski = user.sessions.shift();
        await tokenIndexSil(eski.tokenHash);
      }
      delete user.token;
      delete user.tokenExpiresAt;
      await putJSON(`user:${user.username}`, user);
      await tokenIndexEkle(tokenHash, user.username, expiry);
      return token;
    }

    async function revokeSession(user, token) {
      const tokenHash = await sha256Hex(String(token || ''));
      pruneSessions(user);
      user.sessions = user.sessions.filter((s) => s.tokenHash !== tokenHash);
      await tokenIndexSil(tokenHash);
      delete user.token;
      delete user.tokenExpiresAt;
      await putJSON(`user:${user.username}`, user);
    }

    async function revokeAllSessions(user) {
      pruneSessions(user);
      for (const s of user.sessions) await tokenIndexSil(s.tokenHash);
      user.sessions = [];
      delete user.token;
      delete user.tokenExpiresAt;
      await putJSON(`user:${user.username}`, user);
    }

    function authToken(auth) {
      const match = /^Bearer\s+(\S+)$/i.exec(String(auth || '').trim());
      return match && UUID_RE.test(match[1]) ? match[1] : null;
    }

    async function getUser(auth) {
      const token = authToken(auth);
      if (!token) return null;

      /* Yalnızca dizin üzerinden bakılır. Eskiden dizinde bulunamayan
         (sahte) her token tüm kullanıcı kayıtlarını taratıyordu; bu,
         ucuz isteklerle KV kotasını tüketmeye açıktı. */
      const tokenHash = await sha256Hex(token);
      const index = await getJSON(tokenIndexKey(tokenHash));
      if (!index || !index.username || Number(index.expiry) <= Date.now()) return null;
      const user = await getJSON(`user:${index.username}`);
      if (!user) return null;
      const session = pruneSessions(user).find((s) => s.tokenHash === tokenHash);
      if (!session) return null;
      await clearExpiredBan(user);
      if (banActive(user)) return null;
      return user;
    }

    /* Basit hız sınırı (KV tabanlı, en iyi çaba). */
    async function rateLimited(key, limit, ttlSec) {
      const count = Number(await env.MC_DB.get(key) || 0);
      if (Number.isFinite(count) && count >= limit) return true;
      await env.MC_DB.put(key, String((Number.isFinite(count) ? count : 0) + 1),
        { expirationTtl: ttlSec });
      return false;
    }

    const clientIp = () => request.headers.get('CF-Connecting-IP') || 'bilinmiyor';

    /* Herkese açık listeler için kısa ömürlü isolate önbelleği. */
    async function cachedPublic(key, loader) {
      const hit = publicCache.get(key);
      if (hit && Date.now() - hit.time < PUBLIC_CACHE_MS) return hit.data;
      const data = await loader();
      publicCache.set(key, { time: Date.now(), data });
      return data;
    }

    /* Aynı anahtar için işlemleri bu isolate içinde sıraya sokar
       (bakiye/talep yarış durumlarına karşı). */
    async function withLock(key, fn) {
      const previous = keyLocks.get(key) || Promise.resolve();
      let release;
      const current = new Promise((resolve) => { release = resolve; });
      keyLocks.set(key, previous.then(() => current));
      await previous;
      try {
        return await fn();
      } finally {
        release();
        if (keyLocks.get(key) === current) keyLocks.delete(key);
      }
    }

    /* Bakiye/talep işlemini Durable Object kilidine gönderir; bağlama
       yoksa yerel kilitle aynı işlem fonksiyonunu çalıştırır. */
    async function lockedTransaction(lockName, payload) {
      if (env.TURBOLU_LOCK) {
        const stub = env.TURBOLU_LOCK.get(env.TURBOLU_LOCK.idFromName(lockName));
        const res = await stub.fetch('https://lock/transaction', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({ error: 'Sunucu hatası' }));
        return json(data, res.status);
      }
      return withLock(lockName, async () => {
        let result;
        if (payload.action === 'buy') {
          result = await buyTransaction(env, payload.username, payload.itemId);
        } else if (payload.action === 'points') {
          result = await pointsTransaction(env, payload.adminUsername, payload.username, payload.amount, payload.reason);
        } else {
          result = await requestTransaction(env, payload.action, payload.requestId);
        }
        return json(result.data, result.status);
      });
    }

    /* Yasak (ban) yardımcıları */
    function banActive(user) {
      if (!user || !user.banned) return false;
      if (user.banType === 'permanent') return true;
      return (Number(user.banUntil) || 0) > Date.now();
    }

    async function clearExpiredBan(user) {
      if (!user || !user.banned || user.banType === 'permanent') return;
      if ((Number(user.banUntil) || 0) > Date.now()) return;
      delete user.banned;
      delete user.banType;
      delete user.banUntil;
      delete user.banReason;
      delete user.bannedAt;
      delete user.bannedBy;
      await putJSON(`user:${user.username}`, user);
    }

    /* PBKDF2-HMAC-SHA256, 600.000 tur (OWASP önerisi). Yeni kayıt biçimi
       "v2:<tur>:<tuz>:<özet>"; eski "tuz:özet" (100.000 tur) kayıtları
       doğrulanmaya devam eder ve girişte sessizce yükseltilir. */
    const PBKDF2_ITERATIONS = 600000;

    async function hashPassword(password) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const enc = new TextEncoder().encode(password);
      const key = await crypto.subtle.importKey('raw', enc, 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' }, key, 256
      );
      const hash = Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2,'0')).join('');
      return `v2:${PBKDF2_ITERATIONS}:${Array.from(salt).join(',')}:${hash}`;
    }

    async function verifyPassword(password, stored) {
      if (typeof stored !== 'string' || !stored.includes(':')) return false;
      let iterations = 100000;
      let saltStr;
      let hash;
      if (stored.startsWith('v2:')) {
        const parts = stored.split(':');
        if (parts.length !== 4) return false;
        iterations = Number(parts[1]);
        if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 2000000) return false;
        saltStr = parts[2];
        hash = parts[3];
      } else {
        [saltStr, hash] = stored.split(':');
      }
      const salt = new Uint8Array(saltStr.split(',').map(Number));
      if (salt.length < 8 || salt.some((b) => !Number.isInteger(b) || b < 0 || b > 255)) return false;
      const enc = new TextEncoder().encode(password);
      const key = await crypto.subtle.importKey('raw', enc, 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256
      );
      const computed = Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2,'0')).join('');
      if (!hash || computed.length !== hash.length) return false;
      let fark = 0;
      for (let i = 0; i < computed.length; i += 1) {
        fark |= computed.charCodeAt(i) ^ hash.charCodeAt(i);
      }
      return fark === 0;
    }

    // E-POSTA GÖNDERİMİ — üç yol var, sırayla denenir:
    //
    // 1) OPENMAIL  : OPENMAIL_API_KEY + OPENMAIL_INBOX_ID tanımlıysa.
    //                Ajan e-postası altyapısı (https://openmail.sh). Kendi alan
    //                adı GEREKMEZ; gönderen adresi inbox'ın kendisidir
    //                (örn. turboluweb@omail.sh).
    // 2) GMAIL KÖPRÜSÜ: MAIL_WEBHOOK_URL + MAIL_WEBHOOK_SECRET.
    //                 Google Apps Script ile kendi Gmail'inden gönderir.
    // 3) RESEND     : RESEND_API_KEY. Doğrulanmış alan adı ister.
    async function sendEmail(to, subject, html) {
      try {
        // ---- 1) OpenMail ----
        if (env.OPENMAIL_API_KEY && env.OPENMAIL_INBOX_ID) {
          const adres = 'https://api.openmail.sh/v1/inboxes/' +
            encodeURIComponent(env.OPENMAIL_INBOX_ID) + '/send';
          const res = await fetch(adres, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${env.OPENMAIL_API_KEY}`
            },
            // HTML otomatik algılanır; OpenMail düz metin sürümünü kendisi üretir.
            body: JSON.stringify({ to, subject, body: html })
          });
          return await res.json();
        }

        // ---- 2) Gmail köprüsü (Apps Script) ----
        if (env.MAIL_WEBHOOK_URL) {
          const res = await fetch(env.MAIL_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              secret: env.MAIL_WEBHOOK_SECRET,
              to, subject, html
            })
          });
          return await res.json();
        }

        // ---- 3) Resend ----
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${env.RESEND_API_KEY}`
          },
          body: JSON.stringify({
            from: env.RESEND_FROM || 'onboarding@resend.dev',
            to,
            subject,
            html
          })
        });
        return await res.json();
      } catch (e) {
        return { error: e.message };
      }
    }

    // Platform filtresi — eski kayıtlar için platform yoksa 'all' kabul edilir
    function matchPlatform(item, platform) {
      if (!platform) return true;
      // 'all' istendiğinde tüm kayıtlar döner.
      if (platform === 'all') return true;
      const p = item.platform || 'all';
      return p === 'all' || p === platform;
    }

    /* Kullanıcı adı: Türkçe karakterler (ı, ö, ş, ğ, ü, ç) korunur. */
    function normalizeUsername(value) {
      return String(value == null ? '' : value)
        .normalize('NFC')
        .trim()
        .replace(/\s+/g, ' ');
    }

    function usernameError(username) {
      const uzunluk = [...username].length;
      if (uzunluk < 3) return 'Kullanıcı adı en az 3 karakter olmalı.';
      if (uzunluk > 20) return 'Kullanıcı adı en fazla 20 karakter olabilir.';
      if (!/^[\p{L}\p{N}](?:[\p{L}\p{N} ._-]*[\p{L}\p{N}])?$/u.test(username)) {
        return 'Kullanıcı adı yalnızca harf, rakam, boşluk, nokta, tire ve alt çizgi içerebilir.';
      }
      return null;
    }

    /* Sunucu tarafı alan doğrulaması. Arayüz kuralları atlatılabildiği için
       her alan burada da denetlenir. */
    const PLATFORMS = ['java', 'bedrock', 'all'];
    const LIMITS = { title: 120, content: 4000, description: 2000, reward: 80, name: 120, command: 300, reason: 300 };
    const CHILD_AGE = 13;

    function textField(value, max, { required = false } = {}) {
      if (value === undefined || value === null) return { ok: !required, value: '' };
      const text = String(value).trim();
      if (required && !text) return { ok: false };
      if (text.length > max) return { ok: false };
      return { ok: true, value: text };
    }

    function platformValue(value) {
      const platform = String(value || 'all');
      return PLATFORMS.includes(platform) ? platform : 'all';
    }

    /* Silme işlemlerinde yalnızca UUID biçimli kimlikler kabul edilir. */
    function validId(value) {
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || ''));
    }

    function emailError(email) {
      if (!email) return 'E-posta gerekli.';
      if (email.length > 254) return 'E-posta adresi çok uzun.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Geçerli bir e-posta adresi gir.';
      return null;
    }

    function passwordError(password) {
      const length = [...String(password || '')].length;
      if (length < 8) return 'Parola en az 8 karakter olmalı.';
      if (length > 128) return 'Parola en fazla 128 karakter olabilir.';
      return null;
    }

    /* Doğum tarihi ve çocuk hesabı.
       "Çocuk" ölçütü 13 yaş altıdır; yalnızca yaş aralığı hesaplanır,
       doğum tarihi başka kullanıcılara gösterilmez. */
    function birthDateError(value) {
      const text = String(value || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return 'Doğum tarihini seç.';
      const date = new Date(`${text}T00:00:00Z`);
      if (Number.isNaN(date.getTime())) return 'Geçerli bir doğum tarihi gir.';
      const now = Date.now();
      if (date.getTime() > now) return 'Doğum tarihi gelecekte olamaz.';
      const yilOnce = new Date();
      yilOnce.setUTCFullYear(yilOnce.getUTCFullYear() - 120);
      if (date.getTime() < yilOnce.getTime()) return 'Geçerli bir doğum tarihi gir.';
      return null;
    }

    function ageFromBirthDate(value) {
      const text = String(value || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
      const date = new Date(`${text}T00:00:00Z`);
      if (Number.isNaN(date.getTime())) return null;
      const now = new Date();
      let age = now.getUTCFullYear() - date.getUTCFullYear();
      const ay = now.getUTCMonth() - date.getUTCMonth();
      if (ay < 0 || (ay === 0 && now.getUTCDate() < date.getUTCDate())) age -= 1;
      return age >= 0 && age < 130 ? age : null;
    }

    function isChildUser(user) {
      const age = ageFromBirthDate(user && user.birthDate);
      return age !== null && age < CHILD_AGE;
    }

    function minecraftNameError(value, edition) {
      const text = String(value || '').trim();
      if (!text) return null;
      if (edition === 'java') {
        return /^[A-Za-z0-9_]{3,16}$/.test(text) ? null : 'Java kullanıcı adı 3-16 karakter olmalı (harf, rakam, alt çizgi).';
      }
      return /^[\p{L}\p{N} _.-]{2,20}$/u.test(text) ? null : 'Bedrock oyuncu adı 2-20 karakter olabilir.';
    }

    /* Çocuk hediyeleri için kimlik listesi.
       KV list() çağrısı "eventual consistency" ile çalışır; yeni eklenen
       hediye listede dakikalar sonra görünebilir. Bu yüzden kimlikler ayrı
       bir indekste tutulur, liste anında güncel olur. */
    const CHILD_GIFT_INDEX_KEY = 'childgift_index';

    async function childGiftIndeksi() {
      const index = await getJSON(CHILD_GIFT_INDEX_KEY);
      return Array.isArray(index) ? index.filter((id) => typeof id === 'string') : [];
    }

    async function childGiftIndeksineEkle(id) {
      const index = await childGiftIndeksi();
      if (!index.includes(id)) index.unshift(id);
      await putJSON(CHILD_GIFT_INDEX_KEY, index.slice(0, 500));
    }

    async function childGiftIndeksindenSil(id) {
      const index = await childGiftIndeksi();
      await putJSON(CHILD_GIFT_INDEX_KEY, index.filter((value) => value !== id).slice(0, 500));
    }

    /* İndeks varsa ondan, yoksa KV taramasından hediyeleri toplar. */
    async function childGiftListesi() {
      const index = await childGiftIndeksi();
      const list = [];
      const gorulen = new Set();

      for (const id of index) {
        const gift = await getJSON(`childgift:${id}`);
        if (gift) { list.push(gift); gorulen.add(id); }
      }

      // İndekse girmemiş (eski) kayıtları da bulmak için KV taraması yapılır.
      const keys = await listAllKeys('childgift:');
      for (const k of keys) {
        const id = k.slice('childgift:'.length);
        if (gorulen.has(id)) continue;
        const gift = await getJSON(k);
        if (gift) list.push(gift);
      }

      return list;
    }

    /* Profil simgesi: yalnızca küçük base64 görsel veya izinli avatar adresi. */
    const MAX_ICON_LENGTH = 400000;
    function safeIcon(value) {
      const icon = String(value == null ? '' : value).trim();
      if (!icon) return '';
      if (icon.length > MAX_ICON_LENGTH) return null;
      if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(icon)) return icon;
      try {
        const parsed = new URL(icon);
        if (parsed.protocol !== 'https:') return null;
        const hosts = ['turboluweb.wasmer.app', 'shrill-salad-a498.ereny116011.workers.dev',
          'avatars.githubusercontent.com', 'lh3.googleusercontent.com', 'graph.microsoft.com'];
        if (!hosts.includes(parsed.hostname.toLowerCase())) return null;
        return parsed.href;
      } catch (_) {
        return null;
      }
    }

    // Admin hesabı (otomatik oluştur)
    // ÖNEMLİ: Parola artık KODDA DEĞİL — Cloudflare'deki gizli değişkenden okunur.
    //   Cloudflare paneli -> Worker -> Settings -> Variables and Secrets
    //   -> ADMIN_PASSWORD  (tip: Secret / Encrypt)
    //
    // Secret tanımlı değilse admin hesabı hiç OLUŞTURULMAZ. Böylece kodu okuyan
    // biri varsayılan bir parolayla giriş yapamaz.
    if (!adminChecked) {
      adminChecked = true;
      if (!(await env.MC_DB.get('user:TurboluMC')) && env.ADMIN_PASSWORD) {
        const hash = await hashPassword(env.ADMIN_PASSWORD);
        await putJSON('user:TurboluMC', {
          username: 'TurboluMC', password: hash, passwordSet: true,
          sessions: [], balance: 999999,
          icon: '', status: 'Online', theme: 'dark', language: 'tr', isAdmin: true,
          email: 'ereny116011@gmail.com', emailVerified: true
        });
      }
    }

    try {
      // === Sosyal giriş (GitHub, Google, Microsoft, Xbox) ===
      // Route'lar worker/src/oauth.js içinde tanımlıdır.
      const oauthYanit = await oauthIsle(request, env, url,
        { json, getJSON, putJSON, deleteKey, hashPassword, issueSession, tokenIndexEkle, listAllKeys, rateLimited, sha256Hex, clientIp });
      if (oauthYanit) return oauthYanit;

      // === Şifre sıfırlama sayfası (GET) ===
      // Sayfa artık sitede barınıyor (turboluweb.wasmer.app/mc/reset.html).
      // Daha önce gönderilmiş e-postalardaki /sifirla bağlantıları bozulmasın
      // diye burada token'ı koruyarak oraya yönlendiriyoruz.
      if (path === '/sifirla' && method === 'GET') {
        const token = url.searchParams.get('token');
        return Response.redirect(
          token
            ? `https://turboluweb.wasmer.app/mc/reset.html?token=${encodeURIComponent(token)}`
            : 'https://turboluweb.wasmer.app/sifremi-unuttum.html',
          302
        );
      }

      if (path === '/api/country' && method === 'GET') {
        const country = request.cf?.country || 'XX';
        return json({ country, tr: country === 'TR' });
      }

      // === Kayıt ===
      if (path === '/api/register' && method === 'POST') {
        if (await rateLimited(`register_rl:${clientIp()}`, 5, 3600)) {
          return json({ error: 'Çok fazla kayıt denemesi. Lütfen daha sonra tekrar dene.' }, 429);
        }
        const body = (await readJson().catch(() => null)) || {};
        const username = normalizeUsername(body.username);
        const password = String(body.password || '');
        const email = String(body.email || '').trim().toLowerCase();
        const platform = body.platform;
        if (!username || !password || !email) return json({ error: 'Kullanıcı adı, parola ve e-posta gerekli' }, 400);
        const adHatasi = usernameError(username);
        if (adHatasi) return json({ error: adHatasi }, 400);
        const sifreHatasi = passwordError(password);
        if (sifreHatasi) return json({ error: sifreHatasi }, 400);
        const epostaHatasi = emailError(email);
        if (epostaHatasi) return json({ error: epostaHatasi }, 400);
        if (await env.MC_DB.get(`user:${username}`)) return json({ error: 'Bu kullanıcı adı alınmış' }, 409);
        /* Aynı e-postayla ikinci hesap ve büyük/küçük harf farkıyla
           taklit kullanıcı adı açılamaz. E-posta dizini varsa tarama
           yapılmaz; dizin yoksa eski kayıtlar taranır. */
        const emailHash = await sha256Hex(email);
        if (await env.MC_DB.get(`email:${emailHash}`)) {
          return json({ error: 'Bu e-posta zaten kayıtlı' }, 409);
        }
        const existingKeys = await listAllKeys('user:');
        for (const k of existingKeys) {
          const existing = await getJSON(k);
          if (!existing) continue;
          if (String(existing.username || '').toLocaleLowerCase('tr-TR') ===
              username.toLocaleLowerCase('tr-TR')) {
            return json({ error: 'Bu kullanıcı adı alınmış' }, 409);
          }
          if (existing.email && String(existing.email).toLowerCase() === email) {
            return json({ error: 'Bu e-posta zaten kayıtlı' }, 409);
          }
        }
        const hash = await hashPassword(password);
        const user = {
          username, password: hash, passwordSet: true, sessions: [],
          balance: 0, points: 0,
          icon: '', status: 'Online', theme: 'dark', language: 'tr', isAdmin: false,
          email: email, emailVerified: false,
          platform: platformValue(platform),
          setupCompleted: false,
          createdAt: new Date().toISOString()
        };
        const token = await issueSession(user, body.remember !== false);
        await putJSON(`email:${emailHash}`, { username });
        return json({ token, username, balance: 0, isAdmin: false });
      }

      // === Giriş ===
      if (path === '/api/login' && method === 'POST') {
        const body = (await readJson().catch(() => null)) || {};
        const username = normalizeUsername(body.username);
        const password = String(body.password || '');
        if (!username || !password) return json({ error: 'Kullanıcı adı ve parola gerekli' }, 400);

        // Kaba kuvvet denemelerini sınırla: aynı IP 15 dakikada en fazla
        // 10 hatalı giriş yapabilir.
        const ip = clientIp();
        const failKey = `login_fail:${ip}`;
        const failCount = Number(await env.MC_DB.get(failKey) || 0);
        /* Dağıtık parola tahminine karşı hesap başına da sınır var. */
        const userFailKey = `login_fail_user:${await sha256Hex(username.toLocaleLowerCase('tr-TR'))}`;
        const userFailCount = Number(await env.MC_DB.get(userFailKey) || 0);
        if ((Number.isFinite(failCount) && failCount >= 10) ||
            (Number.isFinite(userFailCount) && userFailCount >= 30)) {
          return json({ error: 'Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar dene.' }, 429);
        }

        const user = await getJSON(`user:${username}`);
        // Kullanıcı adının kayıtlı olup olmadığını ele vermemek için iki hata
        // durumu da aynı mesajı ve durum kodunu döndürür; kayıt yokken de
        // sahte bir doğrulama çalıştırılarak zamanlama farkı kapatılır.
        const DUMMY_HASH = '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16:' + '0'.repeat(64);
        const gecerli = await verifyPassword(password, user ? user.password : DUMMY_HASH) && Boolean(user);
        if (!gecerli) {
          await env.MC_DB.put(failKey, String(failCount + 1), { expirationTtl: 900 });
          await env.MC_DB.put(userFailKey, String(userFailCount + 1), { expirationTtl: 900 });
          return json({ error: 'Kullanıcı adı veya parola hatalı' }, 401);
        }
        await deleteKey(failKey);
        await deleteKey(userFailKey);
        /* Eski parola özeti yeni tur sayısına yükseltilir. */
        if (!String(user.password || '').startsWith('v2:')) {
          user.password = await hashPassword(password);
        }
        await clearExpiredBan(user);
        if (banActive(user)) {
          return json({
            error: user.banType === 'permanent'
              ? 'Bu hesap kalıcı olarak yasaklandı.'
              : `Bu hesap ${new Date(Number(user.banUntil)).toLocaleString('tr-TR')} tarihine kadar yasaklı.`,
            banned: true,
            banType: user.banType,
            banUntil: user.banUntil || null,
            reason: user.banReason || ''
          }, 403);
        }
        user.lastLogin = new Date().toISOString();
        const token = await issueSession(user, body.remember !== false);
        return json({ token, username: user.username, balance: user.balance, isAdmin: user.isAdmin });
      }

      // === Çıkış (oturumu sunucuda iptal eder) ===
      if (path === '/api/logout' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        await revokeSession(user, authToken(request.headers.get('Authorization')));
        return json({ success: true });
      }

      // === Profil ===
      if (path === '/api/profile' && method === 'GET') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const { password, token, tokenHash, sessions, tokenExpiresAt, ...safe } = user;
        return json({ ...safe, isChild: isChildUser(user) });
      }

      if (path === '/api/profile' && method === 'PUT') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        if (await rateLimited(`profile_rl:${user.username}`, 60, 3600)) {
          return json({ error: 'Çok fazla istek. Lütfen daha sonra tekrar dene.' }, 429);
        }
        const updates = await readJson().catch(() => null);
        if (!updates || typeof updates !== 'object') return json({ error: 'Geçersiz istek' }, 400);

        if (updates.icon !== undefined) {
          const icon = safeIcon(updates.icon);
          if (icon === null) return json({ error: 'Geçersiz profil görseli.' }, 400);
          user.icon = icon;
        }
        if (updates.status !== undefined) {
          const status = String(updates.status);
          if (!['Online', 'Away', 'Busy', 'Offline'].includes(status)) {
            return json({ error: 'Geçersiz durum.' }, 400);
          }
          user.status = status;
        }
        if (updates.theme !== undefined) {
          const theme = String(updates.theme);
          if (!['dark', 'light', 'system'].includes(theme)) return json({ error: 'Geçersiz tema.' }, 400);
          user.theme = theme;
        }
        if (updates.language !== undefined) {
          const language = String(updates.language);
          if (!['tr', 'en'].includes(language)) return json({ error: 'Geçersiz dil.' }, 400);
          user.language = language;
        }
        if (updates.email !== undefined) {
          const email = String(updates.email).trim().toLowerCase();
          const epostaHatasi = emailError(email);
          if (epostaHatasi) return json({ error: epostaHatasi }, 400);
          if (email !== String(user.email || '').toLowerCase()) {
            /* Çalınan oturumla e-posta değiştirilip parola sıfırlama
               yoluyla hesap kalıcı ele geçirilemesin diye, parolası olan
               hesaplarda mevcut parola istenir. */
            if (user.passwordSet !== false &&
                !(await verifyPassword(String(updates.currentPassword || ''), user.password))) {
              return json({ error: 'E-posta değiştirmek için mevcut parolan gerekli.' }, 403);
            }
            const newHash = await sha256Hex(email);
            const indexed = await getJSON(`email:${newHash}`);
            if (indexed && indexed.username !== user.username) {
              return json({ error: 'Bu e-posta zaten kayıtlı' }, 409);
            }
            if (!indexed) {
              const keys = await listAllKeys('user:');
              for (const k of keys) {
                if (k === `user:${user.username}`) continue;
                const other = await getJSON(k);
                if (other && other.email &&
                    String(other.email).toLowerCase() === email) {
                  return json({ error: 'Bu e-posta zaten kayıtlı' }, 409);
                }
              }
            }
            const oldEmail = String(user.email || '').toLowerCase();
            user.email = email;
            /* Yeni adres doğrulanmadan doğrulanmış sayılmaz; aksi hâlde
               sosyal giriş birleştirmesi kötüye kullanılabilirdi. */
            user.emailVerified = false;
            if (oldEmail) await deleteKey(`email:${await sha256Hex(oldEmail)}`);
            await putJSON(`email:${newHash}`, { username: user.username });
          }
        }
        if (updates.minecraftJava !== undefined) {
          const value = String(updates.minecraftJava || '').trim();
          const hata = minecraftNameError(value, 'java');
          if (hata) return json({ error: hata }, 400);
          user.minecraftJava = value;
        }
        if (updates.minecraftBedrock !== undefined) {
          const value = String(updates.minecraftBedrock || '').trim();
          const hata = minecraftNameError(value, 'bedrock');
          if (hata) return json({ error: hata }, 400);
          user.minecraftBedrock = value;
        }
        if (updates.birthDate !== undefined) {
          const value = String(updates.birthDate || '').trim();
          const hata = birthDateError(value);
          if (hata) return json({ error: hata }, 400);
          user.birthDate = value;
        }
        if (updates.setupCompleted === true) {
          if (!user.birthDate) return json({ error: 'Doğum tarihi gerekli.' }, 400);
          if (!user.minecraftJava && !user.minecraftBedrock) {
            return json({ error: 'En az bir Minecraft kullanıcı adı gerekli.' }, 400);
          }
          user.setupCompleted = true;
        }

        await putJSON(`user:${user.username}`, user);
        return json({ success: true, setupCompleted: Boolean(user.setupCompleted), isChild: isChildUser(user) });
      }

      /* Hesap kaydını ve ona bağlı kayıtları siler. Yönetici silme ucu ve
         kullanıcının kendi hesabını silme ucu bu yardımcıyı kullanır. */
      async function hesapKaydiniSil(user) {
        const username = user.username;
        await deleteKey(`user:${username}`);
        for (const s of (Array.isArray(user.sessions) ? user.sessions : [])) {
          await tokenIndexSil(s.tokenHash);
        }
        if (user.email) {
          await deleteKey(`email:${await sha256Hex(String(user.email).toLowerCase())}`);
        }

        // Sosyal giriş bağlantıları (değerler JSON olarak saklanır).
        const oauthKeys = await listAllKeys('oauth:');
        for (const k of oauthKeys) {
          const linked = await getJSON(k);
          if (linked === username) await deleteKey(k);
        }

        await deleteKey(`notification_sub:${username}`);

        // Kullanıcıya ait market talepleri.
        const requestKeys = await listAllKeys('purchase_request:');
        for (const k of requestKeys) {
          const req = await getJSON(k);
          if (req && req.user === username) await deleteKey(k);
        }

        // Kullanıcıya ait şifre sıfırlama kodları.
        const resetKeys = await listAllKeys('pwd_reset:');
        for (const k of resetKeys) {
          const reset = await getJSON(k);
          if (reset && reset.userId === username) await deleteKey(k);
        }
      }

      // === Hesabı sil (kullanıcı kendi hesabını siler) ===
      if (path === '/api/account/delete' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        if (user.isAdmin) {
          return json({ error: 'Yönetici hesabı buradan silinemez.' }, 400);
        }

        const govde = (await readJson().catch(() => null)) || {};
        const onay = normalizeUsername(govde.confirm);
        if (!onay) return json({ error: 'Onay için kullanıcı adını yaz.' }, 400);
        if (onay.toLowerCase() !== String(user.username).toLowerCase()) {
          return json({ error: 'Kullanıcı adı eşleşmiyor.' }, 400);
        }
        /* Çalınan oturum tek başına hesabı silemesin. */
        if (user.passwordSet !== false &&
            !(await verifyPassword(String(govde.password || ''), user.password))) {
          return json({ error: 'Hesabı silmek için parolan gerekli.' }, 403);
        }

        await hesapKaydiniSil(user);
        return json({ success: true, message: 'Hesabın kalıcı olarak silindi.' });
      }

      // === Şifre değiştir ===
      if (path === '/api/password' && method === 'PUT') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const { oldPassword, newPassword } = (await readJson().catch(() => null)) || {};
        if (!(await verifyPassword(String(oldPassword || ''), user.password))) return json({ error: 'Mevcut parola yanlış' }, 400);
        const sifreHatasi = passwordError(newPassword);
        if (sifreHatasi) return json({ error: sifreHatasi }, 400);
        user.password = await hashPassword(newPassword);
        user.passwordSet = true;
        /* Parola değişince tüm eski oturumlar iptal edilir; bu cihaza
           yeni bir oturum verilir. */
        await revokeAllSessions(user);
        const token = await issueSession(user, true);
        return json({ success: true, token });
      }

      // === Şifremi unuttum ===
      if (path === '/api/forgot-password' && method === 'POST') {
        const body = (await readJson().catch(() => null)) || {};
        const email = String(body.email || '').trim().toLowerCase();
        /* E-posta bombardımanı ve kullanıcı tarama amplifikasyonuna karşı
           IP ve adres başına hız sınırı. */
        const emailKey = await sha256Hex(email);
        if (await rateLimited(`forgot_rl_ip:${clientIp()}`, 3, 3600) ||
            await rateLimited(`forgot_rl_mail:${emailKey}`, 3, 3600)) {
          return json({ error: 'Çok fazla deneme. Lütfen daha sonra tekrar dene.' }, 429);
        }
        let user = null;
        const indexed = await getJSON(`email:${emailKey}`);
        if (indexed && indexed.username) {
          const u = await getJSON(`user:${indexed.username}`);
          if (u && u.email && String(u.email).toLowerCase() === email) user = u;
        }
        if (!user) {
          const keys = await listAllKeys('user:');
          for (const k of keys) {
            const u = await getJSON(k);
            if (u && u.email && String(u.email).toLowerCase() === email) { user = u; break; }
          }
          if (user) await putJSON(`email:${emailKey}`, { username: user.username });
        }

        // Hesap yoksa da AYNI cevabı dön. Aksi hâlde biri tek tek e-posta
        // deneyerek hangi adreslerin sitede kayıtlı olduğunu öğrenebilir.
        if (!user) {
          return json({ success: true, message: 'Eğer bu e-posta kayıtlıysa sıfırlama linki gönderildi.' });
        }

        const resetToken = crypto.randomUUID();
        /* Sıfırlama anahtarı KV'de özetiyle saklanır. */
        await env.MC_DB.put(`pwd_reset:${await sha256Hex(resetToken)}`,
          JSON.stringify({
            userId: user.username,
            expiry: Date.now() + 30 * 60 * 1000
          }), { expirationTtl: 30 * 60 });

        const resetLink = `https://turboluweb.wasmer.app/mc/reset.html?token=${resetToken}`;
        const html = sifreSifirlamaMaili({
          username: user.username,
          email: user.email || email,
          resetLink
        });
        await sendEmail(email, 'Şifreni sıfırla · TurboluMC', html);

        /* Kayıtlı/kayıtsız ayrımı ele verilmez: mesaj her durumda aynı. */
        return json({ success: true, message: 'Eğer bu e-posta kayıtlıysa sıfırlama linki gönderildi.' });
      }

      // === Şifre sıfırla ===
      if (path === '/api/reset-password' && method === 'POST') {
        const { token, newPassword } = (await readJson().catch(() => null)) || {};
        if (!token || typeof token !== 'string' || token.length > 100) {
          return json({ error: 'Geçersiz veya süresi dolmuş token' }, 400);
        }
        const resetKey = `pwd_reset:${await sha256Hex(token)}`;
        const resetData = await getJSON(resetKey);
        if (!resetData) return json({ error: 'Geçersiz veya süresi dolmuş token' }, 400);
        if (Date.now() > resetData.expiry) return json({ error: 'Token süresi doldu' }, 400);

        const sifreHatasi = passwordError(newPassword);
        if (sifreHatasi) return json({ error: sifreHatasi }, 400);

        const user = await getJSON(`user:${resetData.userId}`);
        if (!user) return json({ error: 'Kullanıcı bulunamadı' }, 404);

        user.password = await hashPassword(newPassword);
        user.passwordSet = true;
        await deleteKey(resetKey);
        /* Sıfırlama sonrası tüm oturumlar iptal edilir. */
        await revokeAllSessions(user);
        return json({ success: true });
      }

      // === İkonlar ===
      if (path === '/api/icons' && method === 'GET') {
        const requester = await getUser(request.headers.get('Authorization'));
        if (!requester) return json({ error: 'Yetkisiz' }, 401);
        const icons = await cachedPublic('icons', async () => {
          const list = await listAllKeys('user:');
          const found = [];
          for (const k of list) {
            const u = await getJSON(k);
            if (u && u.icon) found.push(u.icon);
          }
          return [...new Set(found)];
        });
        return json(icons);
      }

      // === Sunucu durumu ===
      if (path === '/api/status' && method === 'GET') {
        if (statusCache && Date.now() - statusCache.time < 30000) {
          return json(statusCache.data);
        }
        try {
          const res = await fetch('https://api.mcstatus.io/v2/status/java/turbolu.mcsh.gg');
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          if (typeof data.online !== 'boolean') throw new Error('Geçersiz yanıt');
          const statusData = {
            online: data.online,
            players: {
              online: Number(data.players?.online) || 0,
              max: Number(data.players?.max) || 0
            },
            version: data.version?.name_clean || data.version?.name_raw || '',
            hostname: data.host || 'turbolu.mcsh.gg',
            ip: data.ip_address || '',
            debug: { cachehit: false }
          };
          statusCache = { time: Date.now(), data: statusData };
          return json(statusData);
        } catch {
          return json({ error: 'Sunucu durumu alınamadı' }, 502);
        }
      }

      // === Masaüstü uygulama sürümleri (GitHub Releases) ===
      // Sitedeki indirme bağlantıları bu uçtan beslenir; böylece yeni bir
      // sürüm yayınlandığında sayfayı elle güncellemeye gerek kalmaz.
      if (path === '/api/desktop/releases' && method === 'GET') {
        const cached = await getJSON('desktop_releases');
        const yeniMi = cached && Number(cached.zaman || 0) > Date.now() - 15 * 60 * 1000;
        if (yeniMi) return json(cached.veri);

        try {
          // Tüm release'ler taranır; "latest" işareti eski kalmış olsa bile
          // en yeni sürüm bulunur.
          const res = await fetch(
            'https://api.github.com/repos/ereny116011-cloud/turboluweb/releases?per_page=10',
            { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'TurboluApp' } }
          );
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const listeler = await res.json();
          if (!Array.isArray(listeler) || !listeler.length) throw new Error('Release bulunamadi');

          const surumSirasi = (a, b) => {
            const av = String(a.tag_name || '').match(/(\d+)\.(\d+)\.(\d+)/);
            const bv = String(b.tag_name || '').match(/(\d+)\.(\d+)\.(\d+)/);
            if (!av || !bv) return 0;
            for (let i = 0; i < 3; i += 1) {
              const fark = Number(bv[i]) - Number(av[i]);
              if (fark) return fark;
            }
            return 0;
          };

          const release = listeler
            .filter((r) => !r.draft && !r.prerelease)
            .sort(surumSirasi)[0] || listeler[0];

          const varliklar = Array.isArray(release.assets) ? release.assets : [];
          const bul = (desen) => {
            const eslesen = varliklar.find((a) => new RegExp(desen, 'i').test(a.name));
            return eslesen
              ? { ad: eslesen.name, url: eslesen.browser_download_url, boyut: eslesen.size }
              : null;
          };

          const veri = {
            surum: release.tag_name || '',
            tarih: release.published_at || '',
            sayfa: release.html_url || '',
            windows: bul('setup.*\\.exe$'),
            linux: bul('\\.AppImage$') || bul('\\.deb$'),
            linuxDeb: bul('\\.deb$'),
            linuxAppImage: bul('\\.AppImage$'),
            macos: bul('x64.*\\.dmg$') || bul('aarch64.*\\.dmg$'),
            macosIntel: bul('x64.*\\.dmg$'),
            macosArm: bul('aarch64.*\\.dmg$'),
            checksum: bul('SHA256SUMS\\.txt$')
          };

          await putJSON('desktop_releases', { zaman: Date.now(), veri });
          return json(veri);
        } catch (error) {
          // GitHub'a ulaşılamazsa son bilinen veriyi döndür.
          console.error('Sürüm bilgisi alınamadı:', error && (error.stack || error.message));
          if (cached && cached.veri) return json(cached.veri);
          return json({ error: 'Sürüm bilgisi alınamadı', neden: String((error && error.message) || error) }, 502);
        }
      }

      // === Ürünler (PLATFORM FİLTRELİ) ===
      if (path === '/api/items' && method === 'GET') {
        const platform = url.searchParams.get('platform');
        const all = await cachedPublic('items', async () => {
          const items = await listAllKeys('item:');
          const result = [];
          for (const k of items) {
            const item = await getJSON(k);
            if (item) result.push(item);
          }
          return result;
        });
        const requester = request.headers.get('Authorization')
          ? await getUser(request.headers.get('Authorization')) : null;
        const yoneticiMi = Boolean(requester && requester.isAdmin);
        /* Sunucu komutları yalnızca yöneticilere gösterilir. */
        return json(all
          .filter((item) => matchPlatform(item, platform))
          .map((item) => yoneticiMi ? item : { ...item, command: undefined }));
      }

      // === Satın al ===
      if (path === '/api/buy' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        if (await rateLimited(`buy_rl:${user.username}`, 30, 60)) {
          return json({ error: 'Çok fazla istek. Lütfen biraz bekle.' }, 429);
        }
        const { itemId } = (await readJson().catch(() => null)) || {};
        if (!validId(itemId)) return json({ error: 'Ürün bulunamadı' }, 404);
        return lockedTransaction(`buy:${user.username}`,
          { action: 'buy', username: user.username, itemId });
      }

      // === Envanter ===
      if (path === '/api/inventory' && method === 'GET') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const keys = await listAllKeys('purchase_request:');
        const all = [];
        for (const k of keys) {
          const req = await getJSON(k);
          if (req && req.user === user.username) all.push(req);
        }
        all.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        return json(all.map((req) => ({ ...req, command: undefined })));
      }

      // === Duyurular (PLATFORM FİLTRELİ) ===
      if (path === '/api/announcements' && method === 'GET') {
        const platform = url.searchParams.get('platform');
        const all = await cachedPublic('announcements', async () => {
          const keys = await listAllKeys('announce:');
          const list = [];
          for (const k of keys) {
            const a = await getJSON(k);
            if (a) list.push(a);
          }
          list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          return list;
        });
        return json(all.filter((item) => matchPlatform(item, platform)));
      }

      // === Haberler (PLATFORM FİLTRELİ) ===
      if (path === '/api/news' && method === 'GET') {
        const platform = url.searchParams.get('platform');
        const all = await cachedPublic('news', async () => {
          const keys = await listAllKeys('news:');
          const list = [];
          for (const k of keys) {
            const n = await getJSON(k);
            if (n) list.push(n);
          }
          list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          return list;
        });
        return json(all.filter((item) => matchPlatform(item, platform)));
      }

      // === Kampanyalar (PLATFORM FİLTRELİ) ===
      if (path === '/api/campaigns' && method === 'GET') {
        const platform = url.searchParams.get('platform');
        const all = await cachedPublic('campaigns', async () => {
          const keys = await listAllKeys('campaign:');
          const list = [];
          for (const k of keys) {
            const c = await getJSON(k);
            if (c) list.push(c);
          }
          list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          return list;
        });
        return json(all.filter((item) => matchPlatform(item, platform)));
      }

      // === Çocuk hediyeleri (yalnızca yayınlananlar) ===
      if (path === '/api/child-gifts' && method === 'GET') {
        const platform = url.searchParams.get('platform');
        const list = await cachedPublic('child-gifts', () => childGiftListesi());
        const yayinda = list.filter((gift) => gift.active !== false && matchPlatform(gift, platform));
        yayinda.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        return json(yayinda);
      }

      // === Bildirim abone ===
      if (path === '/api/notification/subscribe' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const { subscription, preferences } = await readJson();
        if (!subscription || typeof subscription !== 'object') {
          return json({ error: 'Geçersiz abonelik.' }, 400);
        }
        const endpoint = String(subscription.endpoint || '');
        let endpointHost = '';
        try { endpointHost = new URL(endpoint).hostname.toLowerCase(); } catch (_) { /* geçersiz */ }
        /* Yalnızca bilinen push servisleri kabul edilir (SSRF önlemi). */
        const pushHosts = ['fcm.googleapis.com', 'updates.push.services.mozilla.com',
          'web.push.apple.com'];
        const pushOk = pushHosts.includes(endpointHost) ||
          endpointHost.endsWith('.notify.windows.com');
        if (endpoint.length > 2048 || !endpoint.startsWith('https://') || !pushOk) {
          return json({ error: 'Geçersiz abonelik adresi.' }, 400);
        }
        const prefs = preferences && typeof preferences === 'object' ? preferences : {};
        const safePrefs = {
          announcements: Boolean(prefs.announcements),
          news: Boolean(prefs.news),
          campaigns: Boolean(prefs.campaigns),
          items: Boolean(prefs.items)
        };
        await putJSON(`notification_sub:${user.username}`, {
          subscription: {
            endpoint,
            keys: subscription.keys && typeof subscription.keys === 'object' ? subscription.keys : {}
          },
          preferences: safePrefs,
          isAdmin: Boolean(user.isAdmin)
        });
        return json({ success: true });
      }

      if (path === '/api/notification/preferences' && method === 'PUT') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const { preferences } = await readJson();
        const subId = `notification_sub:${user.username}`;
        const existing = await getJSON(subId);
        if (existing) {
          const prefs = preferences && typeof preferences === 'object' ? preferences : {};
          existing.preferences = {
            announcements: Boolean(prefs.announcements),
            news: Boolean(prefs.news),
            campaigns: Boolean(prefs.campaigns),
            items: Boolean(prefs.items)
          };
          await putJSON(subId, existing);
        }
        return json({ success: true });
      }

      // === TOPLULUK SIRALAMASI (herkese açık) ===
      // Sıralama puanı market bakiyesinden ayrıdır; panelden elle verilir.
      if (path === '/api/leaderboard' && method === 'GET') {
        const hamLimit = url.searchParams.get('limit');
        const istenen = hamLimit === null ? NaN : Number(hamLimit);
        const limit = Number.isFinite(istenen) ? Math.min(50, Math.max(1, Math.trunc(istenen))) : 20;
        const list = await cachedPublic('leaderboard', async () => {
          const keys = await listAllKeys('user:');
          const found = [];
          for (const k of keys) {
            const user = await getJSON(k);
            if (!user || user.isAdmin) continue;
            if (banActive(user)) continue;
            const points = Number(user.points) || 0;
            if (points <= 0) continue;
            found.push({ username: user.username, points });
          }
          found.sort((a, b) => b.points - a.points || String(a.username).localeCompare(String(b.username), 'tr'));
          return found;
        });
        return json(list.slice(0, limit));
      }

      // === ADMIN İŞLEMLERİ ===
      async function requireAdmin(request) {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user || !user.isAdmin) return null;
        return user;
      }

      // === SIRALAMA PUANI (yönetici) ===
      // Puanlar etkinlik ve topluluk katkısı karşılığında elle verilir.
      // Market bakiyesine dokunmaz; negatif miktar düzeltme için kullanılır.
      if (path === '/api/admin/points' && method === 'POST') {
        const admin = await requireAdmin(request);
        if (!admin) return json({ error: 'Yetkisiz' }, 403);

        const govde = (await readJson().catch(() => null)) || {};
        const username = normalizeUsername(govde.username);
        const miktar = Math.trunc(Number(govde.amount));
        const neden = String(govde.reason || '').trim().slice(0, 200);
        if (!username) return json({ error: 'Kullanıcı adı gerekli' }, 400);
        if (!Number.isFinite(miktar) || miktar === 0) return json({ error: 'Geçerli bir puan miktarı gir.' }, 400);
        if (Math.abs(miktar) > 100000) return json({ error: 'Tek seferde en fazla 100000 puan verilebilir.' }, 400);

        return lockedTransaction(`buy:${username}`, {
          action: 'points', adminUsername: admin.username,
          username, amount: miktar, reason: neden
        });
      }

      // === KAYITLI HESAPLARI YÖNETME (yönetici) ===

      if (path === '/api/admin/users' && method === 'GET') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const keys = await listAllKeys('user:');
        const list = [];
        for (const k of keys) {
          const user = await getJSON(k);
          if (!user) continue;
          await clearExpiredBan(user);
          list.push({
            username: user.username,
            email: user.email || '',
            balance: Number(user.balance) || 0,
            points: Number(user.points) || 0,
            isAdmin: Boolean(user.isAdmin),
            platform: user.platform || 'all',
            icon: user.icon || '',
            isChild: isChildUser(user),
            minecraftJava: user.minecraftJava || '',
            minecraftBedrock: user.minecraftBedrock || '',
            setupCompleted: Boolean(user.setupCompleted),
            banned: banActive(user),
            banType: banActive(user) ? user.banType : null,
            banUntil: banActive(user) ? (user.banUntil || null) : null,
            banReason: user.banReason || '',
            bannedAt: user.bannedAt || null,
            bannedBy: user.bannedBy || null,
            lastLogin: user.lastLogin || null
          });
        }
        list.sort((a, b) => {
          if (a.isAdmin !== b.isAdmin) return a.isAdmin ? -1 : 1;
          return String(a.username).localeCompare(String(b.username), 'tr');
        });
        return json(list);
      }

      if (path === '/api/admin/ban-user' && method === 'POST') {
        const admin = await requireAdmin(request);
        if (!admin) return json({ error: 'Yetkisiz' }, 403);

        const { username, type, durationHours, reason } = await readJson();
        if (!username) return json({ error: 'Kullanıcı adı gerekli' }, 400);
        if (username === admin.username) return json({ error: 'Kendi hesabını yasaklayamazsın.' }, 400);

        const user = await getJSON(`user:${username}`);
        if (!user) return json({ error: 'Kullanıcı bulunamadı' }, 404);
        if (user.isAdmin) return json({ error: 'Yönetici hesapları yasaklanamaz.' }, 400);

        const banType = type === 'permanent' ? 'permanent' : 'temporary';
        let banUntil = null;
        if (banType === 'temporary') {
          const saat = Number(durationHours);
          if (!Number.isFinite(saat) || saat <= 0) {
            return json({ error: 'Geçerli bir süre (saat) gir.' }, 400);
          }
          if (saat > 87600) return json({ error: 'Süre en fazla 10 yıl (87600 saat) olabilir.' }, 400);
          banUntil = Date.now() + Math.round(saat * 60 * 60 * 1000);
        }

        user.banned = true;
        user.banType = banType;
        user.banUntil = banUntil;
        user.banReason = String(reason || '').slice(0, 300);
        user.bannedAt = new Date().toISOString();
        user.bannedBy = admin.username;
        await putJSON(`user:${user.username}`, user);

        return json({
          success: true,
          message: banType === 'permanent'
            ? `${user.username} kalıcı olarak yasaklandı.`
            : `${user.username} ${new Date(banUntil).toLocaleString('tr-TR')} tarihine kadar yasaklandı.`
        });
      }

      if (path === '/api/admin/unban-user' && method === 'POST') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);

        const { username } = await readJson();
        if (!username) return json({ error: 'Kullanıcı adı gerekli' }, 400);
        const user = await getJSON(`user:${username}`);
        if (!user) return json({ error: 'Kullanıcı bulunamadı' }, 404);

        delete user.banned;
        delete user.banType;
        delete user.banUntil;
        delete user.banReason;
        delete user.bannedAt;
        delete user.bannedBy;
        await putJSON(`user:${user.username}`, user);

        return json({ success: true, message: `${user.username} yasağı kaldırıldı.` });
      }

      if (path === '/api/admin/delete-user' && method === 'POST') {
        const admin = await requireAdmin(request);
        if (!admin) return json({ error: 'Yetkisiz' }, 403);

        const { username } = await readJson();
        if (!username) return json({ error: 'Kullanıcı adı gerekli' }, 400);
        if (username === admin.username) return json({ error: 'Kendi hesabını silemezsin.' }, 400);

        const user = await getJSON(`user:${username}`);
        if (!user) return json({ error: 'Kullanıcı bulunamadı' }, 404);
        if (user.isAdmin) return json({ error: 'Yönetici hesapları silinemez.' }, 400);

        await hesapKaydiniSil(user);

        return json({ success: true, message: `${username} hesabı silindi.` });
      }

      if (path === '/api/admin/requests' && method === 'GET') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const keys = await listAllKeys('purchase_request:');
        const all = [];
        for (const k of keys) {
          const req = await getJSON(k);
          if (req) all.push(req);
        }
        all.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        return json(all);
      }

      if (path === '/api/admin/complete-request' && method === 'POST') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const { requestId } = (await readJson().catch(() => null)) || {};
        if (!validId(requestId)) return json({ error: 'Talep bulunamadı' }, 404);
        return lockedTransaction(`request:${requestId}`,
          { action: 'complete', requestId });
      }

      if (path === '/api/admin/reject-request' && method === 'POST') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const { requestId } = (await readJson().catch(() => null)) || {};
        if (!validId(requestId)) return json({ error: 'Talep bulunamadı' }, 404);
        return lockedTransaction(`request:${requestId}`,
          { action: 'reject', requestId });
      }

      // Duyuru ekle (PLATFORM EKLENDİ)
      if (path === '/api/admin/announcement' && method === 'POST') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const body = await readJson();
        const title = textField(body.title, LIMITS.title, { required: true });
        const content = textField(body.content, LIMITS.content, { required: true });
        if (!title.ok || !content.ok) return json({ error: 'Başlık veya içerik geçersiz.' }, 400);
        const id = crypto.randomUUID();
        await putJSON(`announce:${id}`, {
          id, title: title.value, content: content.value,
          platform: platformValue(body.platform),
          date: new Date().toISOString()
        });
        return json({ success: true });
      }

      // Duyuru sil
      if (path === '/api/admin/announcement' && method === 'DELETE') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const { id } = await readJson();
        if (!validId(id)) return json({ error: 'ID gerekli' }, 400);
        await deleteKey(`announce:${id}`);
        return json({ success: true });
      }

      // Haber ekle (PLATFORM EKLENDİ)
      if (path === '/api/admin/news' && method === 'POST') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const body = await readJson();
        const title = textField(body.title, LIMITS.title, { required: true });
        const content = textField(body.content, LIMITS.content, { required: true });
        if (!title.ok || !content.ok) return json({ error: 'Başlık veya içerik geçersiz.' }, 400);
        const id = crypto.randomUUID();
        await putJSON(`news:${id}`, {
          id, title: title.value, content: content.value,
          platform: platformValue(body.platform),
          date: new Date().toISOString()
        });
        return json({ success: true });
      }

      // Haber sil
      if (path === '/api/admin/news' && method === 'DELETE') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const { id } = await readJson();
        if (!validId(id)) return json({ error: 'ID gerekli' }, 400);
        await deleteKey(`news:${id}`);
        return json({ success: true });
      }

      // Kampanya ekle (PLATFORM EKLENDİ)
      if (path === '/api/admin/campaign' && method === 'POST') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const body = await readJson();
        const title = textField(body.title, LIMITS.title, { required: true });
        const description = textField(body.description, LIMITS.description, { required: true });
        const reward = textField(body.reward, LIMITS.reward);
        if (!title.ok || !description.ok || !reward.ok) {
          return json({ error: 'Kampanya alanları geçersiz.' }, 400);
        }
        // Bitiş tarihi yalnızca YYYY-AA-GG biçiminde kabul edilir.
        let endDate = null;
        if (body.endDate) {
          const raw = String(body.endDate);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(new Date(raw).getTime())) {
            return json({ error: 'Geçersiz bitiş tarihi.' }, 400);
          }
          endDate = raw;
        }
        const id = crypto.randomUUID();
        await putJSON(`campaign:${id}`, {
          id, title: title.value, description: description.value, reward: reward.value,
          endDate,
          platform: platformValue(body.platform),
          date: new Date().toISOString()
        });
        return json({ success: true });
      }

      // Kampanya sil
      if (path === '/api/admin/campaign' && method === 'DELETE') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const { id } = await readJson();
        if (!validId(id)) return json({ error: 'ID gerekli' }, 400);
        await deleteKey(`campaign:${id}`);
        return json({ success: true });
      }

      // Ürün ekle (PLATFORM EKLENDİ)
      if (path === '/api/admin/item' && method === 'POST') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const body = await readJson();
        const name = textField(body.name, LIMITS.name, { required: true });
        const command = textField(body.command, LIMITS.command);
        const price = Number(body.price);
        if (!name.ok || !command.ok) return json({ error: 'Ürün alanları geçersiz.' }, 400);
        if (!Number.isInteger(price) || price < 0 || price > 100000000) {
          return json({ error: 'Geçersiz fiyat.' }, 400);
        }
        const id = crypto.randomUUID();
        await putJSON(`item:${id}`, {
          id, name: name.value, price,
          command: command.value,
          platform: platformValue(body.platform)
        });
        return json({ success: true });
      }

      // Ürün sil
      if (path === '/api/admin/item' && method === 'DELETE') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const { id } = await readJson().catch(() => ({}));
        if (!validId(id)) return json({ error: 'ID gerekli' }, 400);
        await deleteKey(`item:${id}`);
        return json({ success: true });
      }

      // === ÇOCUK HEDİYELERİ (yönetici) ===
      if (path === '/api/admin/child-gifts' && method === 'GET') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const list = await childGiftListesi();
        list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        return json(list);
      }

      if (path === '/api/admin/child-gift' && method === 'POST') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const body = await readJson();
        const title = textField(body.title, LIMITS.title, { required: true });
        const description = textField(body.description, LIMITS.description, { required: true });
        const reward = textField(body.reward, LIMITS.reward);
        if (!title.ok || !description.ok || !reward.ok) {
          return json({ error: 'Hediye alanları geçersiz.' }, 400);
        }
        const id = crypto.randomUUID();
        await putJSON(`childgift:${id}`, {
          id,
          title: title.value,
          description: description.value,
          reward: reward.value,
          platform: platformValue(body.platform),
          active: body.active !== false,
          date: new Date().toISOString()
        });
        await childGiftIndeksineEkle(id);
        return json({ success: true, id });
      }

      if (path === '/api/admin/child-gift/publish' && method === 'POST') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const { id, active } = await readJson();
        if (!validId(id)) return json({ error: 'ID gerekli' }, 400);
        const gift = await getJSON(`childgift:${id}`);
        if (!gift) return json({ error: 'Hediye bulunamadı.' }, 404);
        gift.active = Boolean(active);
        await putJSON(`childgift:${id}`, gift);
        return json({ success: true, active: gift.active });
      }

      if (path === '/api/admin/child-gift' && method === 'DELETE') {
        if (!(await requireAdmin(request))) return json({ error: 'Yetkisiz' }, 403);
        const { id } = await readJson();
        if (!validId(id)) return json({ error: 'ID gerekli' }, 400);
        await deleteKey(`childgift:${id}`);
        await childGiftIndeksindenSil(id);
        return json({ success: true });
      }

      // === TFORUM (Turbolu Forum) ===
      // Ayrı statik site (tforum.wasmer.app) aynı hesapları kullanır.
      // Konular forum:topic:<id>, mesajlar forum:post:<konuId>:<mesajId>
      // anahtarlarıyla KV'de durur; metin düz saklanır, kaçış istemcide yapılır.
      const FORUM_CATEGORIES = [
        { slug: 'duyurular', name: 'Duyurular', desc: 'Turbolu Studios duyuruları', adminOnly: true },
        { slug: 'soru-cevap', name: 'Soru & Cevap', desc: 'Sorunu sor, cevabını al' },
        { slug: 'minecraft', name: 'Minecraft', desc: 'TurboluMC Java ve Bedrock' },
        { slug: 'teknoloji', name: 'Teknoloji', desc: 'Bilgisayar, telefon, donanım, yazılım' },
        { slug: 'oneriler', name: 'Öneriler', desc: 'Sunucu, oyun ve site önerileri' }
      ];
      const forumCategory = (slug) => FORUM_CATEGORIES.find((c) => c.slug === slug) || null;
      const forumId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      const forumText = (v, max) => String(v || '').replace(/\r\n/g, '\n').trim().slice(0, max);

      async function forumTopics() {
        const keys = await listAllKeys('forum:topic:');
        const topics = [];
        for (const k of keys) {
          const t = await getJSON(k);
          if (t && t.id) topics.push(t);
        }
        return topics;
      }
      async function forumAuthorInfo(usernames) {
        const info = {};
        for (const name of [...new Set(usernames.filter(Boolean))]) {
          const u = await getJSON(`user:${name}`);
          info[name] = u
            ? { username: name, icon: u.icon || '', isAdmin: Boolean(u.isAdmin), points: Number(u.points) || 0 }
            : { username: name, icon: '', isAdmin: false, points: 0 };
        }
        return info;
      }
      const forumTopicSummary = (t, authors) => ({
        id: t.id, category: t.category, title: t.title,
        author: authors[t.author] || { username: t.author, icon: '', isAdmin: false, points: 0 },
        createdAt: t.createdAt, updatedAt: t.updatedAt,
        pinned: Boolean(t.pinned), locked: Boolean(t.locked), solved: Boolean(t.solved),
        replyCount: Math.max(0, (t.postIds || []).length - 1),
        views: Number(t.views) || 0,
        lastReplyBy: t.lastReplyBy || t.author, lastReplyAt: t.lastReplyAt || t.createdAt
      });

      if (path === '/api/forum/categories' && method === 'GET') {
        const topics = await forumTopics();
        const categories = FORUM_CATEGORIES.map((c) => {
          const mine = topics.filter((t) => t.category === c.slug);
          const last = mine.sort((a, b) => (b.lastReplyAt || 0) - (a.lastReplyAt || 0))[0] || null;
          return {
            ...c,
            topicCount: mine.length,
            messageCount: mine.reduce((n, t) => n + (t.postIds || []).length, 0),
            lastTopic: last ? { id: last.id, title: last.title, lastReplyBy: last.lastReplyBy || last.author, lastReplyAt: last.lastReplyAt || last.createdAt } : null
          };
        });
        const stats = {
          topicCount: topics.length,
          messageCount: topics.reduce((n, t) => n + (t.postIds || []).length, 0)
        };
        return json({ categories, stats });
      }

      if (path === '/api/forum/topics' && method === 'GET') {
        const category = url.searchParams.get('category') || '';
        const q = (url.searchParams.get('q') || '').toLocaleLowerCase('tr-TR').trim();
        const sort = url.searchParams.get('sort') || 'hot';
        const page = Math.max(1, Math.trunc(Number(url.searchParams.get('page')) || 1));
        const perPage = 20;
        let topics = await forumTopics();
        if (category) topics = topics.filter((t) => t.category === category);
        if (q) {
          const kelimeler = q.split(/\s+/).filter(Boolean);
          const puanli = [];
          for (const t of topics) {
            const baslik = String(t.title).toLocaleLowerCase('tr-TR');
            let puan = 0;
            for (const k of kelimeler) {
              if (baslik.includes(k)) puan += 3;
              if (String(t.author).toLocaleLowerCase('tr-TR').includes(k)) puan += 1;
            }
            if (puan < kelimeler.length * 3) {
              for (const postId of (t.postIds || []).slice(0, 30)) {
                const post = await getJSON(`forum:post:${t.id}:${postId}`);
                if (!post) continue;
                const govde = String(post.body || '').toLocaleLowerCase('tr-TR');
                for (const k of kelimeler) if (govde.includes(k)) puan += 1;
              }
            }
            if (puan > 0) puanli.push({ t, puan });
          }
          puanli.sort((a, b) => b.puan - a.puan);
          topics = puanli.map((x) => x.t);
        }
        if (!q) topics.sort((a, b) => {
          if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
          if (sort === 'new') return b.createdAt - a.createdAt;
          if (sort === 'replies') return (b.postIds || []).length - (a.postIds || []).length;
          return (b.lastReplyAt || b.createdAt) - (a.lastReplyAt || a.createdAt);
        });
        const total = topics.length;
        const slice = topics.slice((page - 1) * perPage, page * perPage);
        const authors = await forumAuthorInfo(slice.map((t) => t.author));
        return json({
          topics: slice.map((t) => forumTopicSummary(t, authors)),
          total, page, pages: Math.max(1, Math.ceil(total / perPage))
        });
      }

      if (path === '/api/forum/topic' && method === 'GET') {
        const id = url.searchParams.get('id') || '';
        if (!/^[a-z0-9]{8,24}$/.test(id)) return json({ error: 'Konu bulunamadı.' }, 404);
        const topic = await getJSON(`forum:topic:${id}`);
        if (!topic) return json({ error: 'Konu bulunamadı.' }, 404);
        topic.views = (Number(topic.views) || 0) + 1;
        await putJSON(`forum:topic:${id}`, topic);
        const posts = [];
        for (const postId of topic.postIds || []) {
          const p = await getJSON(`forum:post:${id}:${postId}`);
          if (p) posts.push(p);
        }
        const authors = await forumAuthorInfo(posts.map((p) => p.author));
        const me = await getUser(request.headers.get('Authorization'));
        return json({
          topic: forumTopicSummary(topic, authors),
          category: forumCategory(topic.category),
          posts: posts.map((p) => ({
            id: p.id, body: p.body, createdAt: p.createdAt, editedAt: p.editedAt || null,
            author: authors[p.author] || { username: p.author, icon: '', isAdmin: false, points: 0 },
            likeCount: (p.likes || []).length,
            likedByMe: Boolean(me && (p.likes || []).includes(me.username))
          }))
        });
      }

      if (path === '/api/forum/topic' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Konu açmak için giriş yapmalısın.' }, 401);
        if (await rateLimited(`forum_topic:${await sha256Hex(user.username)}`, 5, 3600)) {
          return json({ error: 'Çok hızlı konu açıyorsun, biraz bekle.' }, 429);
        }
        const govde = (await readJson().catch(() => null)) || {};
        const category = forumCategory(String(govde.category || ''));
        const title = forumText(govde.title, 120);
        const body = forumText(govde.body, 10000);
        if (!category) return json({ error: 'Geçerli bir kategori seç.' }, 400);
        if (category.adminOnly && !user.isAdmin) return json({ error: 'Bu kategoriye yalnızca yöneticiler konu açabilir.' }, 403);
        if (title.length < 5) return json({ error: 'Başlık en az 5 karakter olmalı.' }, 400);
        if (body.length < 10) return json({ error: 'Mesaj en az 10 karakter olmalı.' }, 400);
        const now = Date.now();
        const topicId = forumId();
        const postId = forumId();
        const topic = {
          id: topicId, category: category.slug, title, author: user.username,
          createdAt: now, updatedAt: now, lastReplyAt: now, lastReplyBy: user.username,
          pinned: false, locked: false, solved: false, views: 0, postIds: [postId]
        };
        await putJSON(`forum:post:${topicId}:${postId}`,
          { id: postId, topicId, author: user.username, body, createdAt: now, likes: [] });
        await putJSON(`forum:topic:${topicId}`, topic);
        return json({ success: true, id: topicId });
      }

      if (path === '/api/forum/reply' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Cevap yazmak için giriş yapmalısın.' }, 401);
        if (await rateLimited(`forum_reply:${await sha256Hex(user.username)}`, 30, 3600)) {
          return json({ error: 'Çok hızlı mesaj yazıyorsun, biraz bekle.' }, 429);
        }
        const govde = (await readJson().catch(() => null)) || {};
        const topicId = String(govde.topicId || '');
        const body = forumText(govde.body, 10000);
        if (!/^[a-z0-9]{8,24}$/.test(topicId)) return json({ error: 'Konu bulunamadı.' }, 404);
        if (body.length < 2) return json({ error: 'Mesaj çok kısa.' }, 400);
        return withLock(`forum:${topicId}`, async () => {
          const topic = await getJSON(`forum:topic:${topicId}`);
          if (!topic) return json({ error: 'Konu bulunamadı.' }, 404);
          if (topic.locked && !user.isAdmin) return json({ error: 'Bu konu kilitli.' }, 403);
          const now = Date.now();
          const postId = forumId();
          await putJSON(`forum:post:${topicId}:${postId}`,
            { id: postId, topicId, author: user.username, body, createdAt: now, likes: [] });
          topic.postIds = [...(topic.postIds || []), postId];
          topic.updatedAt = now;
          topic.lastReplyAt = now;
          topic.lastReplyBy = user.username;
          await putJSON(`forum:topic:${topicId}`, topic);
          return json({ success: true, postId });
        });
      }

      if (path === '/api/forum/like' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Beğenmek için giriş yapmalısın.' }, 401);
        const govde = (await readJson().catch(() => null)) || {};
        const topicId = String(govde.topicId || '');
        const postId = String(govde.postId || '');
        if (!/^[a-z0-9]{8,24}$/.test(topicId) || !/^[a-z0-9]{8,24}$/.test(postId)) {
          return json({ error: 'Mesaj bulunamadı.' }, 404);
        }
        return withLock(`forum:${topicId}`, async () => {
          const post = await getJSON(`forum:post:${topicId}:${postId}`);
          if (!post) return json({ error: 'Mesaj bulunamadı.' }, 404);
          post.likes = Array.isArray(post.likes) ? post.likes : [];
          const i = post.likes.indexOf(user.username);
          if (i >= 0) post.likes.splice(i, 1); else post.likes.push(user.username);
          await putJSON(`forum:post:${topicId}:${postId}`, post);
          return json({ success: true, likeCount: post.likes.length, likedByMe: i < 0 });
        });
      }

      if (path === '/api/forum/post' && method === 'PUT') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const govde = (await readJson().catch(() => null)) || {};
        const topicId = String(govde.topicId || '');
        const postId = String(govde.postId || '');
        const body = forumText(govde.body, 10000);
        if (body.length < 2) return json({ error: 'Mesaj çok kısa.' }, 400);
        const post = await getJSON(`forum:post:${topicId}:${postId}`);
        if (!post) return json({ error: 'Mesaj bulunamadı.' }, 404);
        if (post.author !== user.username && !user.isAdmin) return json({ error: 'Yetkisiz' }, 403);
        post.body = body;
        post.editedAt = Date.now();
        await putJSON(`forum:post:${topicId}:${postId}`, post);
        return json({ success: true });
      }

      if (path === '/api/forum/post' && method === 'DELETE') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const topicId = url.searchParams.get('topicId') || '';
        const postId = url.searchParams.get('postId') || '';
        return withLock(`forum:${topicId}`, async () => {
          const topic = await getJSON(`forum:topic:${topicId}`);
          const post = await getJSON(`forum:post:${topicId}:${postId}`);
          if (!topic || !post) return json({ error: 'Mesaj bulunamadı.' }, 404);
          if (post.author !== user.username && !user.isAdmin) return json({ error: 'Yetkisiz' }, 403);
          if ((topic.postIds || [])[0] === postId) {
            for (const pid of topic.postIds || []) await deleteKey(`forum:post:${topicId}:${pid}`);
            await deleteKey(`forum:topic:${topicId}`);
            return json({ success: true, topicDeleted: true });
          }
          await deleteKey(`forum:post:${topicId}:${postId}`);
          topic.postIds = (topic.postIds || []).filter((pid) => pid !== postId);
          await putJSON(`forum:topic:${topicId}`, topic);
          return json({ success: true, topicDeleted: false });
        });
      }

      if (path === '/api/forum/moderate' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const govde = (await readJson().catch(() => null)) || {};
        const topicId = String(govde.topicId || '');
        const action = String(govde.action || '');
        const topic = await getJSON(`forum:topic:${topicId}`);
        if (!topic) return json({ error: 'Konu bulunamadı.' }, 404);
        const adminActions = ['pin', 'unpin', 'lock', 'unlock'];
        if (adminActions.includes(action) && !user.isAdmin) return json({ error: 'Yetkisiz' }, 403);
        if (['solved', 'unsolved'].includes(action) && !user.isAdmin && topic.author !== user.username) {
          return json({ error: 'Yetkisiz' }, 403);
        }
        if (action === 'pin') topic.pinned = true;
        else if (action === 'unpin') topic.pinned = false;
        else if (action === 'lock') topic.locked = true;
        else if (action === 'unlock') topic.locked = false;
        else if (action === 'solved') topic.solved = true;
        else if (action === 'unsolved') topic.solved = false;
        else return json({ error: 'Geçersiz işlem.' }, 400);
        await putJSON(`forum:topic:${topicId}`, topic);
        return json({ success: true });
      }

      // === TCHAT ===
      // Arkadaşlık: chat:friend:<kullanıcı>:<diğer>
      // Mesaj: chat:msg:<konuşmaId>:<mesajId>, medya: chat:media:<id> (base64)
      // Sesli arama WebRTC ile cihazlar arasında; sinyal mesajları buradan geçer.
      const chatConvId = async (a, b) =>
        (await sha256Hex([a, b].sort().join('\n'))).slice(0, 32);
      async function chatFriendStatus(me, other) {
        const rec = await getJSON(`chat:friend:${me}:${other}`);
        return rec ? rec.status : null;
      }
      async function chatRequireFriend(me, other) {
        return (await chatFriendStatus(me, other)) === 'accepted';
      }
      async function chatSaveMessage(from, to, type, body, mediaId) {
        const convId = await chatConvId(from, to);
        const now = Date.now();
        const id = now.toString(36) + Math.random().toString(36).slice(2, 10);
        const msg = { id, convId, from, to, type, body: body || '', mediaId: mediaId || null, createdAt: now, read: false };
        await putJSON(`chat:msg:${convId}:${id}`, msg);
        const ozet = type === 'text' ? body.slice(0, 80) : type === 'image' ? 'Fotoğraf' : type === 'video' ? 'Video' : '';
        if (type !== 'signal') {
          for (const [sahip, diger] of [[from, to], [to, from]]) {
            const onceki = await getJSON(`chat:conv:${sahip}:${diger}`);
            await putJSON(`chat:conv:${sahip}:${diger}`, {
              with: diger, lastAt: now, lastText: ozet, lastFrom: from,
              unread: sahip === to ? ((onceki && onceki.unread) || 0) + 1 : 0
            });
          }
        }
        return msg;
      }

      if (path === '/api/chat/search' && method === 'GET') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const q = (url.searchParams.get('q') || '').toLocaleLowerCase('tr-TR').trim();
        if (q.length < 2) return json([]);
        const keys = await listAllKeys('user:');
        const eslesen = keys.map(k => k.slice(5))
          .filter(name => name !== user.username &&
            name.toLocaleLowerCase('tr-TR').includes(q))
          .slice(0, 20);
        const sonuc = [];
        for (const name of eslesen) {
          const u = await getJSON(`user:${name}`).catch(() => null);
          if (!u) continue;
          const icon = typeof u.icon === 'string' && u.icon.length <= 2000
            ? u.icon : '';
          sonuc.push({
            username: name, icon, isAdmin: Boolean(u.isAdmin),
            friendStatus: await chatFriendStatus(user.username, name)
              .catch(() => null)
          });
        }
        return json(sonuc);
      }

      if (path === '/api/chat/friends' && method === 'GET') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const keys = await listAllKeys(`chat:friend:${user.username}:`);
        const arkadaslar = [], gelen = [], giden = [];
        for (const k of keys) {
          const other = k.slice(`chat:friend:${user.username}:`.length);
          const rec = await getJSON(k);
          if (!rec) continue;
          const u = await getJSON(`user:${other}`);
          const bilgi = { username: other, icon: (u && u.icon) || '', isAdmin: Boolean(u && u.isAdmin), since: rec.since || null };
          if (rec.status === 'accepted') arkadaslar.push(bilgi);
          else if (rec.status === 'pending_in') gelen.push(bilgi);
          else if (rec.status === 'pending_out') giden.push(bilgi);
        }
        return json({ friends: arkadaslar, incoming: gelen, outgoing: giden });
      }

      if (path === '/api/chat/friend' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        if (await rateLimited(`chat_friend:${await sha256Hex(user.username)}`, 30, 3600)) {
          return json({ error: 'Çok hızlı istek gönderiyorsun, biraz bekle.' }, 429);
        }
        const govde = (await readJson().catch(() => null)) || {};
        const other = normalizeUsername(govde.username);
        const action = String(govde.action || '');
        if (!other || other === user.username) return json({ error: 'Geçerli bir kullanıcı adı gir.' }, 400);
        const hedef = await getJSON(`user:${other}`);
        if (!hedef) return json({ error: 'Kullanıcı bulunamadı.' }, 404);
        const benim = await chatFriendStatus(user.username, other);
        const now = Date.now();
        if (action === 'request') {
          if (benim === 'accepted') return json({ error: 'Zaten arkadaşsınız.' }, 409);
          if (benim === 'pending_out') return json({ error: 'İstek zaten gönderilmiş.' }, 409);
          if (benim === 'pending_in') {
            await putJSON(`chat:friend:${user.username}:${other}`, { status: 'accepted', since: now });
            await putJSON(`chat:friend:${other}:${user.username}`, { status: 'accepted', since: now });
            return json({ success: true, status: 'accepted' });
          }
          await putJSON(`chat:friend:${user.username}:${other}`, { status: 'pending_out', since: now });
          await putJSON(`chat:friend:${other}:${user.username}`, { status: 'pending_in', since: now });
          return json({ success: true, status: 'pending_out' });
        }
        if (action === 'accept') {
          if (benim !== 'pending_in') return json({ error: 'Bekleyen istek yok.' }, 404);
          await putJSON(`chat:friend:${user.username}:${other}`, { status: 'accepted', since: now });
          await putJSON(`chat:friend:${other}:${user.username}`, { status: 'accepted', since: now });
          return json({ success: true, status: 'accepted' });
        }
        if (action === 'reject' || action === 'remove') {
          await deleteKey(`chat:friend:${user.username}:${other}`);
          await deleteKey(`chat:friend:${other}:${user.username}`);
          return json({ success: true, status: null });
        }
        return json({ error: 'Geçersiz işlem.' }, 400);
      }

      if (path === '/api/chat/conversations' && method === 'GET') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const keys = await listAllKeys(`chat:conv:${user.username}:`);
        const liste = [];
        for (const k of keys) {
          const c = await getJSON(k);
          if (!c) continue;
          const u = await getJSON(`user:${c.with}`);
          liste.push({ ...c, icon: (u && u.icon) || '', isAdmin: Boolean(u && u.isAdmin) });
        }
        liste.sort((a, b) => b.lastAt - a.lastAt);
        return json(liste);
      }

      if (path === '/api/chat/messages' && method === 'GET') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const other = normalizeUsername(url.searchParams.get('with'));
        const after = Number(url.searchParams.get('after')) || 0;
        if (!other) return json({ error: 'Kullanıcı gerekli.' }, 400);
        const convId = await chatConvId(user.username, other);
        const keys = await listAllKeys(`chat:msg:${convId}:`);
        const mesajlar = [];
        for (const k of keys) {
          const m = await getJSON(k);
          if (m && m.createdAt > after) mesajlar.push(m);
        }
        mesajlar.sort((a, b) => a.createdAt - b.createdAt);
        return json(mesajlar.slice(-200));
      }

      if (path === '/api/chat/message' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        if (await rateLimited(`chat_msg:${await sha256Hex(user.username)}`, 300, 3600)) {
          return json({ error: 'Çok hızlı mesaj gönderiyorsun.' }, 429);
        }
        const govde = (await readJson().catch(() => null)) || {};
        const other = normalizeUsername(govde.to);
        const type = ['text', 'signal'].includes(govde.type) ? govde.type : 'text';
        const body = String(govde.body || '').slice(0, type === 'signal' ? 20000 : 4000);
        if (!other || !body.trim()) return json({ error: 'Mesaj boş olamaz.' }, 400);
        if (!(await chatRequireFriend(user.username, other))) {
          return json({ error: 'Mesaj göndermek için arkadaş olmalısınız.' }, 403);
        }
        const msg = await chatSaveMessage(user.username, other, type, body, null);
        return json({ success: true, message: msg });
      }

      if (path === '/api/chat/media' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        if (await rateLimited(`chat_media:${await sha256Hex(user.username)}`, 60, 3600)) {
          return json({ error: 'Çok fazla medya gönderdin, biraz bekle.' }, 429);
        }
        const govde = (await readJson().catch(() => null)) || {};
        const other = normalizeUsername(govde.to);
        const kind = govde.kind === 'video' ? 'video' : 'image';
        const data = String(govde.data || '');
        const mime = String(govde.mime || '');
        const izinli = kind === 'image'
          ? ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
          : ['video/mp4', 'video/webm', 'video/quicktime'];
        if (!izinli.includes(mime)) return json({ error: 'Desteklenmeyen dosya türü.' }, 400);
        if (!data || data.length > 8000000) return json({ error: 'Dosya çok büyük (en fazla ~6 MB).' }, 413);
        if (!other || !(await chatRequireFriend(user.username, other))) {
          return json({ error: 'Medya göndermek için arkadaş olmalısınız.' }, 403);
        }
        const mediaId = Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
        let s3te = false;
        try {
          const r = await s3Istek('PUT', `chat/${mediaId}`, data);
          s3te = Boolean(r && r.ok);
        } catch (_) { s3te = false; }
        await putJSON(`chat:media:${mediaId}`,
          { id: mediaId, owner: user.username, to: other, kind, mime,
            data: s3te ? '' : data, s3: s3te, createdAt: Date.now() });
        const msg = await chatSaveMessage(user.username, other, kind, '', mediaId);
        return json({ success: true, message: msg });
      }

      if (path === '/api/chat/media' && method === 'GET') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const id = url.searchParams.get('id') || '';
        if (!/^[a-z0-9]{10,28}$/.test(id)) return json({ error: 'Medya bulunamadı.' }, 404);
        const media = await getJSON(`chat:media:${id}`);
        if (!media) return json({ error: 'Medya bulunamadı.' }, 404);
        if (media.owner !== user.username && media.to !== user.username) {
          return json({ error: 'Yetkisiz' }, 403);
        }
        let data = media.data || '';
        if (!data && media.s3) {
          const r = await s3Istek('GET', `chat/${media.id}`);
          if (!r || !r.ok) return json({ error: 'Medya bulunamadı.' }, 404);
          data = await r.text();
        }
        return json({ id: media.id, kind: media.kind, mime: media.mime, data });
      }

      // Uçtan uca şifreleme açık anahtarları (X25519, base64 32 bayt).
      // Özel anahtar sunucuya hiç gelmez; burada yalnızca açık anahtar durur.
      if (path === '/api/chat/keys' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        if (await rateLimited(`chat_keys:${await sha256Hex(user.username)}`, 30, 3600)) {
          return json({ error: 'Çok hızlı istek gönderiyorsun.' }, 429);
        }
        const govde = (await readJson().catch(() => null)) || {};
        const publicKey = String(govde.publicKey || '');
        let decoded;
        try {
          decoded = atob(publicKey);
        } catch (_) {
          return json({ error: 'Geçersiz anahtar.' }, 400);
        }
        if (decoded.length !== 32) {
          return json({ error: 'Geçersiz anahtar.' }, 400);
        }
        await putJSON(`chat:key:${user.username}`,
          { publicKey, updatedAt: Date.now() });
        return json({ success: true });
      }

      if (path === '/api/chat/keys' && method === 'GET') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const other = normalizeUsername(url.searchParams.get('user'));
        if (!other) return json({ error: 'Kullanıcı gerekli.' }, 400);
        const rec = await getJSON(`chat:key:${other}`);
        return json({ username: other, publicKey: rec ? rec.publicKey : null });
      }

      if (path === '/api/chat/read' && method === 'POST') {
        const user = await getUser(request.headers.get('Authorization'));
        if (!user) return json({ error: 'Yetkisiz' }, 401);
        const govde = (await readJson().catch(() => null)) || {};
        const other = normalizeUsername(govde.with);
        if (!other) return json({ error: 'Kullanıcı gerekli.' }, 400);
        const conv = await getJSON(`chat:conv:${user.username}:${other}`);
        if (conv) {
          conv.unread = 0;
          await putJSON(`chat:conv:${user.username}:${other}`, conv);
        }
        return json({ success: true });
      }

      // 404
      return new Response('Not found', { status: 404, headers: corsHeaders });
    } catch (e) {
      if (e instanceof SyntaxError) {
        return json({ error: 'Geçersiz istek gövdesi.' }, 400);
      }
      // Ayrıntı yalnızca günlüğe yazılır; istemciye iç hata metni sızdırılmaz.
      console.error('Worker hatası:', e && (e.stack || e.message));
      return json({ error: 'Sunucu hatası' }, 500);
    }
  }
};