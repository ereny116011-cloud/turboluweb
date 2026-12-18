/* ============================================================================
   TURBOLUMC — SOSYAL GİRİŞ (OAUTH) İŞLEYİCİSİ
   ============================================================================
   GitHub, Google, Microsoft ve Xbox girişlerini mevcut Worker'a ekler.

   KULLANIM (tek dosya / Cloudflare panel):
   1. Bu dosyadaki `export` kelimesini sil.
   2. Fonksiyonu `export default { ... }` bloğunun ÜSTÜNE yapıştır.
   3. `try {` bloğunun en başına şu iki satırı ekle:

        const oauthYanit = await oauthIsle(request, env, url,
          { json, getJSON, putJSON, deleteKey, hashPassword });
        if (oauthYanit) return oauthYanit;

   KULLANIM (wrangler / modül):
        import { oauthIsle } from './oauth.js';
   ve yukarıdaki iki satırı yine `try` bloğunun başına ekle.

   GEREKLİ ORTAM DEĞİŞKENLERİ (Secret):
     GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET
     GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
     MICROSOFT_CLIENT_ID / MICROSOFT_CLIENT_SECRET
     XBOX_CLIENT_ID / XBOX_CLIENT_SECRET        (boşsa Microsoft ayarları kullanılır)
     OAUTH_ALLOWED_ORIGINS  (isteğe bağlı, virgülle ayrılmış)
     OAUTH_DEFAULT_REDIRECT (isteğe bağlı)

   NOT: Bu kod mevcut `env.MC_DB` anahtar-değer API'sini kullanır. D1'e
   geçilirse yalnızca `getJSON`, `putJSON`, `deleteKey` ve `list` çağrıları
   D1 karşılıklarıyla değiştirilmelidir.
   ========================================================================== */

const OAUTH_PROVIDERS = {
  github: {
    label: 'GitHub',
    authorize: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email'
  },
  google: {
    label: 'Google',
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    scope: 'openid email profile'
  },
  microsoft: {
    label: 'Microsoft',
    authorize: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    token: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scope: 'openid email profile'
  },
  xbox: {
    label: 'Xbox',
    authorize: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    token: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scope: 'openid profile email XboxLive.signin XboxLive.offline_access'
  }
};

const OAUTH_DEFAULT_REDIRECT = 'https://turboluweb.wasmer.app/';
const OAUTH_STATE_TTL = 10 * 60;   // saniye
const OAUTH_CODE_TTL = 120;        // saniye

export async function oauthIsle(request, env, url, yardimcilar) {
  const { json, getJSON, putJSON, deleteKey, hashPassword, issueSession, tokenIndexEkle, listAllKeys, rateLimited, sha256Hex, clientIp } = yardimcilar;
  const path = url.pathname;
  const method = request.method;

  const providerConfigs = () => {
    /* Panodan yapıştırılan değerlerde satır sonu/boşluk kalabiliyor.
       Client ID ve secret içinde boşluk olamayacağı için temizliyoruz. */
    const temiz = (deger) => String(deger || '').replace(/\s+/g, '');
    return {
      github: {
        ...OAUTH_PROVIDERS.github,
        clientId: temiz(env.GITHUB_CLIENT_ID),
        clientSecret: temiz(env.GITHUB_CLIENT_SECRET)
      },
      google: {
        ...OAUTH_PROVIDERS.google,
        clientId: temiz(env.GOOGLE_CLIENT_ID),
        clientSecret: temiz(env.GOOGLE_CLIENT_SECRET)
      },
      microsoft: {
        ...OAUTH_PROVIDERS.microsoft,
        clientId: temiz(env.MICROSOFT_CLIENT_ID),
        clientSecret: temiz(env.MICROSOFT_CLIENT_SECRET)
      },
      xbox: {
        ...OAUTH_PROVIDERS.xbox,
        clientId: temiz(env.XBOX_CLIENT_ID || env.MICROSOFT_CLIENT_ID),
        clientSecret: temiz(env.XBOX_CLIENT_SECRET || env.MICROSOFT_CLIENT_SECRET)
      }
    };
  };

  const isConfigured = (provider) => {
    const cfg = providerConfigs()[provider];
    return Boolean(cfg && cfg.clientId && cfg.clientSecret);
  };

  const callbackUrl = (provider) => `${url.origin}/api/auth/oauth/${provider}/callback`;

  /* Masaüstü uygulaması girişi 127.0.0.1 üzerindeki geçici bir yerel
     sunucuya döner. Yalnızca geri döngü adreslerine izin verilir; rastgele
     bir dış adres kabul edilmez. */
  const isLoopbackRedirect = (value) => {
    try {
      const target = new URL(value);
      if (target.protocol !== 'http:' && target.protocol !== 'https:') return false;
      const host = target.hostname;
      return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1';
    } catch (_) {
      return false;
    }
  };

  /* Yalnızca izin listesindeki site adreslerine geri dönüşe izin ver. */
  const isAllowedRedirect = (value) => {
    if (isLoopbackRedirect(value)) return true;
    try {
      const origin = new URL(value).origin;
      const allowed = String(env.OAUTH_ALLOWED_ORIGINS || '')
        .split(',')
        .map(item => item.trim())
        .filter(Boolean);
      const defaults = [
        'https://turboluweb.wasmer.app',
        'http://localhost:8080',
        'http://localhost:8765'
      ];
      return [...defaults, ...allowed, url.origin].includes(origin);
    } catch (_) {
      return false;
    }
  };

  const withOAuthParams = (redirectUri, params) => {
    try {
      const target = new URL(redirectUri || env.OAUTH_DEFAULT_REDIRECT || OAUTH_DEFAULT_REDIRECT);
      Object.entries(params).forEach(([key, value]) => target.searchParams.set(key, value));
      return Response.redirect(target.toString(), 302);
    } catch (_) {
      return Response.redirect(OAUTH_DEFAULT_REDIRECT, 302);
    }
  };

  const failRedirect = (redirectUri, message) =>
    withOAuthParams(redirectUri, { oauth: 'error', message });

  /* Süreli kayıt: KV varsa expirationTtl kullan, yoksa normal yaz. */
  const putExpiring = async (key, value, seconds) => {
    try {
      await env.MC_DB.put(key, JSON.stringify(value), { expirationTtl: seconds });
    } catch (_) {
      await putJSON(key, value);
    }
  };

  const sanitizeUsername = (value) => {
    // Türkçe karakterler (ı, ö, ş, ğ, ü, ç) ve diğer alfabeler korunur.
    const cleaned = String(value || '')
      .normalize('NFC')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .replace(/[^\p{L}\p{N}_. -]+/gu, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 20)
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

    return cleaned || 'oyuncu';
  };

  const findUserByEmail = async (email) => {
    if (!email) return null;
    const wanted = String(email).toLowerCase();
    // Yalnızca e-postası doğrulanmış hesaplarla birleştir. Aksi halde
    // profilinden e-postasını değiştiren biri başka hesabı ele geçirebilir.
    const uygun = (user) => user && user.emailVerified === true && user.email &&
      String(user.email).toLowerCase() === wanted;
    const indexed = await getJSON(`email:${await sha256Hex(wanted)}`);
    if (indexed && indexed.username) {
      const user = await getJSON(`user:${indexed.username}`);
      if (uygun(user)) return user;
    }
    const keys = await listAllKeys('user:');
    for (const key of keys) {
      const user = await getJSON(key);
      if (uygun(user)) return user;
    }
    return null;
  };

  const base64Url = (bytes) => btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const fetchJson = async (target, options) => {
    const response = await fetch(target, options);
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  };

  /* Kimlik belirtecinin (id_token) gövdesini çözer. İmza doğrulaması yapılmaz;
     belirteç doğrudan sağlayıcının token ucundan geldiği için güvenilirdir. */
  const jwtPayload = (token) => {
    try {
      const parca = String(token || '').split('.')[1];
      if (!parca) return {};
      const normal = parca.replace(/-/g, '+').replace(/_/g, '/');
      const metin = decodeURIComponent(
        atob(normal).split('').map(k => `%${k.charCodeAt(0).toString(16).padStart(2, '0')}`).join('')
      );
      return JSON.parse(metin);
    } catch (_) {
      return {};
    }
  };

  /* Xbox Live profilinden oyuncu etiketi (gamertag) ve avatari okur.
     Microsoft token'ı önce Xbox Live kullanıcı belirtecine, ardından XSTS
     belirtecine çevrilir; imza doğrulaması yapılmaz. Herhangi bir adım
     başarısız olursa null döner ve Microsoft hesap adı kullanılır. */
  const xboxProfile = async (accessToken) => {
    try {
      const kullanici = await fetchJson('https://user.auth.xboxlive.com/user/authenticate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'x-xbl-contract-version': '1'
        },
        body: JSON.stringify({
          Properties: {
            AuthMethod: 'RPS',
            SiteName: 'user.auth.xboxlive.com',
            RpsTicket: `d=${accessToken}`
          },
          RelyingParty: 'http://auth.xboxlive.com',
          TokenType: 'JWT'
        })
      });
      if (!kullanici.ok || !kullanici.data.Token) return null;

      const xsts = await fetchJson('https://xsts.auth.xboxlive.com/xsts/authorize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'x-xbl-contract-version': '1'
        },
        body: JSON.stringify({
          Properties: {
            SandboxId: 'RETAIL',
            UserTokens: [kullanici.data.Token]
          },
          RelyingParty: 'http://xboxlive.com',
          TokenType: 'JWT'
        })
      });
      if (!xsts.ok || !xsts.data.Token) return null;

      const uhs = xsts.data.DisplayClaims && xsts.data.DisplayClaims.xui &&
        xsts.data.DisplayClaims.xui[0] && xsts.data.DisplayClaims.xui[0].uhs;
      if (!uhs) return null;

      const profil = await fetchJson(
        'https://profile.xboxlive.com/users/me/profile/settings?settings=Gamertag,DisplayPicRaw',
        {
          headers: {
            Authorization: `XBL3.0 x=${uhs};${xsts.data.Token}`,
            'x-xbl-contract-version': '3',
            Accept: 'application/json'
          }
        }
      );
      if (!profil.ok) return null;

      const kayit = (profil.data.profileUsers && profil.data.profileUsers[0]) || {};
      const ayarlar = Array.isArray(kayit.settings) ? kayit.settings : [];
      const deger = (id) => {
        const bulunan = ayarlar.find(a => a && a.id === id);
        return bulunan && bulunan.value ? String(bulunan.value) : '';
      };

      const gamertag = deger('Gamertag');
      if (!gamertag) return null;
      return { gamertag, avatar: deger('DisplayPicRaw') };
    } catch (_) {
      return null;
    }
  };

  /* Microsoft ve Xbox aynı OIDC sağlayıcısını kullanır. Ad için önce kimlik
     belirtecindeki talepler, gerekirse Graph profil ucu denenir. Xbox
     girişinde ayrıca Xbox Live gamertag'i tercih edilir. */
  const readMicrosoftProfile = async (provider, accessToken, idToken) => {
    const talepler = jwtPayload(idToken);
    let kaynak = talepler;

    if (!kaynak.name && !kaynak.preferred_username) {
      const profil = await fetchJson('https://graph.microsoft.com/oidc/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (profil.ok && profil.data) kaynak = profil.data;
    }

    const preferred = String(kaynak.preferred_username || '');
    const verifiedEmail = String(kaynak.email || '');
    const fallbackEmail = preferred.includes('@') ? preferred : '';

    let name = kaynak.name || preferred.split('@')[0] || provider;
    let avatar = '';

    if (provider === 'xbox') {
      const xbox = await xboxProfile(accessToken);
      if (xbox) {
        // Oyuncu etiketi, Microsoft hesabının görünen adından önce gelir.
        name = xbox.gamertag;
        avatar = xbox.avatar || '';
      }
    }

    /* Sağlayıcı adı veya "Microsoft Hesabı" gibi genel bir metin ad yerine
       geçmesin; e-postanın yerel kısmını kullan. */
    const sadeles = String(name).trim().toLowerCase().replace(/\s+/g, ' ');
    if (!sadeles || ['microsoft', 'xbox', 'microsoft account', 'microsoft hesabı',
      'microsoft hesabi', provider].includes(sadeles)) {
      name = fallbackEmail ? fallbackEmail.split('@')[0] : 'oyuncu';
    }

    return {
      id: String(kaynak.sub || kaynak.oid || ''),
      email: verifiedEmail || fallbackEmail,
      // E-posta yalnızca sağlayıcı açıkça doğruladığını söylerse
      // (email_verified / xms_edov) doğrulanmış sayılır; aksi hâlde
      // hesap birleştirmede kullanılmaz.
      verified: Boolean(verifiedEmail) && (
        kaynak.email_verified === true || kaynak.email_verified === 'true' ||
        kaynak.xms_edov === true || kaynak.xms_edov === 'true'),
      name,
      avatar
    };
  };

  const readProfile = async (provider, accessToken, idToken) => {
    if (provider === 'github') {
      const headers = {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'TurboluStudios'
      };
      const profile = await fetchJson('https://api.github.com/user', { headers });
      if (!profile.ok) throw new Error('GitHub profili alınamadı.');
      const emails = await fetchJson('https://api.github.com/user/emails', { headers }).catch(() => null);
      let email = profile.data.email || '';
      let verified = false;
      if (emails && emails.ok && Array.isArray(emails.data)) {
        const primary = emails.data.find(item => item.primary && item.verified) ||
          emails.data.find(item => item.verified);
        if (primary) {
          email = primary.email;
          verified = true;
        }
      }
      return {
        id: String(profile.data.id),
        email,
        verified,
        name: profile.data.name || profile.data.login || 'github',
        avatar: profile.data.avatar_url || ''
      };
    }

    if (provider === 'google') {
      const profile = await fetchJson('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!profile.ok) throw new Error('Google profili alınamadı.');
      return {
        id: String(profile.data.sub),
        email: profile.data.email || '',
        verified: profile.data.email_verified === true || profile.data.email_verified === 'true',
        name: profile.data.name || 'google',
        avatar: profile.data.picture || ''
      };
    }

    /* Microsoft ve Xbox aynı OIDC profilini kullanır. */
    return readMicrosoftProfile(provider, accessToken, idToken);
  };

  try {
    /* === Sağlayıcı listesi === */
    if (path === '/api/auth/oauth/providers' && method === 'GET') {
      const providers = Object.keys(OAUTH_PROVIDERS).filter(isConfigured);
      return json({ providers });
    }

    /* === Giriş başlat === */
    const startMatch = path.match(/^\/api\/auth\/oauth\/(github|google|microsoft|xbox)\/start$/);
    if (startMatch && method === 'GET') {
      const provider = startMatch[1];
      if (await rateLimited(`oauth_start_rl:${clientIp()}`, 30, 3600)) {
        return json({ error: 'Çok fazla deneme. Lütfen daha sonra tekrar dene.' }, 429);
      }
      if (!isConfigured(provider)) {
        return json({ error: 'Bu giriş yöntemi henüz etkin değil.' }, 404);
      }

      const redirectUri = url.searchParams.get('redirect_uri') || '';
      if (!isAllowedRedirect(redirectUri)) {
        return json({ error: 'Geçersiz yönlendirme adresi.' }, 400);
      }

      const cfg = providerConfigs()[provider];
      const state = `${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '')}`;
      /* PKCE: kod ele geçirilse bile doğrulayıcı olmadan kullanılamaz.
         State anahtarı KV'de özetiyle saklanır. */
      const codeVerifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
      const challengeDigest = await crypto.subtle.digest(
        'SHA-256', new TextEncoder().encode(codeVerifier));
      const codeChallenge = base64Url(new Uint8Array(challengeDigest));
      await putExpiring(`oauth_state:${await sha256Hex(state)}`, {
        provider,
        redirectUri,
        codeVerifier,
        expiry: Date.now() + OAUTH_STATE_TTL * 1000
      }, OAUTH_STATE_TTL);

      /* Sağlayıcıya gönderilecek geri dönüş (callback) adresi Worker origin'i
         üzerinden üretilir; site domain'i /api yollarını proxy etmediği için
         callback site adresinden olursa 404 döner. Desktop akışında ise loopback
         geri dönüş adresi kullanılır. */
      /* Sağlayıcı her zaman Worker callback'ine döner; Worker, tek
         kullanımlık giriş koduyla kullanıcıyı redirectUri'ye (site veya
         uygulamanın 127.0.0.1 dinleyicisi) yönlendirir. */
      const callbackUri = `${url.origin}/api/auth/oauth/${provider}/callback`;

      const authorize = new URL(cfg.authorize);
      authorize.searchParams.set('client_id', cfg.clientId);
      authorize.searchParams.set('redirect_uri', callbackUri);
      authorize.searchParams.set('response_type', 'code');
      authorize.searchParams.set('scope', cfg.scope);
      authorize.searchParams.set('state', state);
      authorize.searchParams.set('code_challenge', codeChallenge);
      authorize.searchParams.set('code_challenge_method', 'S256');
      if (provider === 'google') authorize.searchParams.set('access_type', 'online');
      if (provider === 'microsoft' || provider === 'xbox') {
        authorize.searchParams.set('response_mode', 'query');
      }

      return Response.redirect(authorize.toString(), 302);
    }

    /* === Sağlayıcı geri dönüşü === */
    const callbackMatch = path.match(/^\/api\/auth\/oauth\/(github|google|microsoft|xbox)\/callback$/);
    if (callbackMatch && method === 'GET') {
      const provider = callbackMatch[1];
      const state = url.searchParams.get('state') || '';
      const stateKey = /^[A-Za-z0-9]{20,120}$/.test(state)
        ? `oauth_state:${await sha256Hex(state)}` : '';
      const saved = stateKey ? await getJSON(stateKey) : null;

      if (saved) await deleteKey(stateKey);

      if (!saved || saved.provider !== provider || Date.now() > saved.expiry) {
        return failRedirect(saved && saved.redirectUri, 'Giriş oturumu geçersiz veya süresi doldu. Lütfen yeniden dene.');
      }

      if (url.searchParams.get('error')) {
        return failRedirect(saved.redirectUri, 'Giriş iptal edildi veya sağlayıcı hata döndürdü.');
      }

      if (!isConfigured(provider)) {
        return failRedirect(saved.redirectUri, 'Bu giriş yöntemi henüz etkin değil.');
      }

      const code = url.searchParams.get('code');
      if (!code) return failRedirect(saved.redirectUri, 'Sağlayıcıdan giriş kodu alınamadı.');

      try {
        const cfg = providerConfigs()[provider];
        const body = new URLSearchParams();
        body.set('client_id', cfg.clientId);
        body.set('client_secret', cfg.clientSecret);
        body.set('code', code);
        const callbackUri = `${url.origin}/api/auth/oauth/${provider}/callback`;
        body.set('redirect_uri', callbackUri);
        if (saved.codeVerifier) body.set('code_verifier', saved.codeVerifier);
        if (provider !== 'github') body.set('grant_type', 'authorization_code');

        const tokenResult = await fetchJson(cfg.token, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Accept: 'application/json',
            'User-Agent': 'TurboluStudios'
          },
          body: body.toString()
        });

        if (!tokenResult.ok || !tokenResult.data.access_token) {
          // Ayrıntıyı yalnızca Worker günlüğüne yaz; kullanıcıya gizli bilgi sızdırma.
          console.warn('OAuth token takası başarısız:', provider, tokenResult.status,
            tokenResult.data.error || '', tokenResult.data.error_description || '');
          throw new Error('Sağlayıcıdan oturum alınamadı.');
        }

        const profile = await readProfile(provider, tokenResult.data.access_token, tokenResult.data.id_token);
        if (!profile.id) throw new Error('Sağlayıcı kimliği alınamadı.');

        /* Yönetici hesabı yalnızca Google'ın doğruladığı e-posta ile açılır.
           E-posta adresi istemciden değil, sağlayıcı profilinden okunur;
           profilde kullanıcı girdisi olamaz. Başka sağlayıcılar veya
           doğrulanmamış e-postalar yönetici yetkisi kazanamaz. */
        const adminEmail = String(env.ADMIN_GOOGLE_EMAIL || '').trim().toLowerCase();
        const adminMi = Boolean(adminEmail) &&
          provider === 'google' &&
          profile.verified === true &&
          String(profile.email || '').trim().toLowerCase() === adminEmail;

        const linkKey = `oauth:${provider}:${profile.id}`;
        const linkedUsername = await getJSON(linkKey);
        let user = linkedUsername ? await getJSON(`user:${linkedUsername}`) : null;

        if (!user && profile.verified && profile.email) {
          user = await findUserByEmail(profile.email);
        }

        // Yasaklı hesaplar sosyal girişle de giriş yapamaz.
        const banAktif = user && user.banned &&
          (user.banType === 'permanent' || (Number(user.banUntil) || 0) > Date.now());
        if (banAktif) {
          return failRedirect(saved.redirectUri, 'Bu hesap yasaklandı. Ayrıntı için yöneticiye ulaş.');
        }

        if (!user) {
          const base = sanitizeUsername(profile.name || profile.email.split('@')[0] || provider);
          /* Büyük/küçük harf farkıyla taklit ad açılamaz. */
          const existingKeys = await listAllKeys('user:');
          const taken = new Set();
          for (const k of existingKeys) {
            taken.add(k.slice('user:'.length).toLocaleLowerCase('tr-TR'));
          }
          let username = base;
          let suffix = 1;
          while (taken.has(username.toLocaleLowerCase('tr-TR'))) {
            suffix += 1;
            username = `${base}${suffix}`;
          }

          user = {
            username,
            password: await hashPassword(crypto.randomUUID()),
            passwordSet: false,
            balance: 0,
            icon: profile.avatar || '',
            status: 'Online',
            theme: 'dark',
            language: 'tr',
            isAdmin: adminMi,
            sessions: [],
            email: profile.email || '',
            emailVerified: Boolean(profile.verified),
            platform: 'all',
            setupCompleted: false,
            createdAt: new Date().toISOString()
          };
          await putJSON(`user:${user.username}`, user);
          if (user.email) {
            await putJSON(`email:${await sha256Hex(String(user.email).toLowerCase())}`,
              { username: user.username });
          }
          // Oturum, tek kullanımlık kod değişiminde açılır.
        } else {
          let changed = false;

          /* Xbox girişinde hesap adı yer tutucu kalmışsa (ör. "microsoft",
             "xbox", "oyuncu") oyuncunun etiketiyle değiştirilir. Gerçek bir
             kullanıcı adı varsa dokunulmaz. */
          if (provider === 'xbox' && profile.name) {
            const eski = String(user.username || '');
            if (/^(microsoft|xbox|oyuncu|user)\d*$/i.test(eski)) {
              const temel = sanitizeUsername(profile.name);
              let aday = temel;
              let sayac = 1;
              while (aday !== eski && await env.MC_DB.get(`user:${aday}`)) {
                sayac += 1;
                aday = `${temel}${sayac}`;
              }
              if (aday !== eski) {
                await deleteKey(`user:${eski}`);
                user.username = aday;
                changed = true;
              }
            }
          }

          /* Google yönetici hesabıyla giriş yapıldıysa yetki tazelenir.
             Yetki yalnızca yükseltilir; başka bir sağlayıcıyla giriş
             yönetici yetkisini düşürmez. */
          if (adminMi && user.isAdmin !== true) {
            user.isAdmin = true;
            changed = true;
          }
          if (!user.email && profile.email) {
            user.email = profile.email;
            changed = true;
          }
          /* Profil görseli boşsa sağlayıcının avatarı yazılır. Kullanıcının
             kendi yüklediği görsel varsa üzerine yazılmaz. */
          if (!user.icon && profile.avatar) {
            user.icon = profile.avatar;
            changed = true;
          }
          if (profile.verified && profile.email && user.email &&
              String(user.email).toLowerCase() === String(profile.email).toLowerCase() &&
              user.emailVerified !== true) {
            user.emailVerified = true;
            changed = true;
          }
          if (changed) {
            await putJSON(`user:${user.username}`, user);
            /* Kullanıcı adı değiştiyse oturum dizinleri yeni adı göstersin. */
            for (const s of (Array.isArray(user.sessions) ? user.sessions : [])) {
              await tokenIndexEkle(s.tokenHash, user.username, s.expiry);
            }
          }
        }

        await putJSON(linkKey, user.username);

        const loginCode = `${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '')}`;
        await putExpiring(`oauth_code:${await sha256Hex(loginCode)}`, {
          username: user.username,
          provider,
          expiry: Date.now() + OAUTH_CODE_TTL * 1000
        }, OAUTH_CODE_TTL);

        return withOAuthParams(saved.redirectUri, { oauth: 'success', code: loginCode });
      } catch (error) {
        return failRedirect(saved.redirectUri, 'Giriş tamamlanamadı. Lütfen yeniden dene.');
      }
    }

    /* === Tek kullanımlık kodu site token'ına çevir === */
    if (path === '/api/auth/oauth/exchange' && method === 'POST') {
      if (await rateLimited(`oauth_exchange_rl:${clientIp()}`, 30, 3600)) {
        return json({ error: 'Çok fazla deneme. Lütfen daha sonra tekrar dene.' }, 429);
      }
      const payload = await request.json().catch(() => ({}));
      const code = String(payload.code || '');
      if (!code || code.length > 200) return json({ error: 'Giriş kodu gerekli.' }, 400);

      const codeKey = `oauth_code:${await sha256Hex(code)}`;
      const stored = await getJSON(codeKey);
      if (!stored) return json({ error: 'Giriş kodu geçersiz veya kullanılmış.' }, 400);

      await deleteKey(codeKey);
      if (Date.now() > stored.expiry) {
        return json({ error: 'Giriş kodunun süresi doldu.' }, 400);
      }

      const user = await getJSON(`user:${stored.username}`);
      if (!user) return json({ error: 'Kullanıcı bulunamadı.' }, 400);

      const banAktif = user.banned &&
        (user.banType === 'permanent' || (Number(user.banUntil) || 0) > Date.now());
      if (banAktif) return json({ error: 'Bu hesap yasaklandı.' }, 403);

      const sessionToken = await issueSession(user, payload.remember !== false);
      return json({
        token: sessionToken,
        username: user.username,
        balance: user.balance,
        isAdmin: Boolean(user.isAdmin)
      });
    }

    return null;
  } catch (error) {
    return json({ error: 'Sosyal giriş sırasında beklenmeyen bir hata oluştu.' }, 500);
  }
}
