// ============================================
// TURBOLU BEDROCK - app.js
// ============================================

const API = 'https://shrill-salad-a498.ereny116011.workers.dev';

// ========== GÜVENLİK: HTML KAÇIŞI ==========
// API'den gelen metinler (duyuru başlığı, ürün adı, kullanıcı adı, kampanya
// açıklaması...) innerHTML'e basılmadan önce buradan geçirilir. Aksi hâlde
// içeriğe HTML/script gömülebilir ve sayfayı açan herkese çalışır (XSS).
function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
// HTML niteliği içinde onclick="fn('...')" yazarken kullanılır. Kaçış tek
// başına yetmez: tarayıcı &#39; gibi varlıkları JS çalışmadan önce çözer.
// Bu yüzden id'yi yalnızca güvenli karakterlere indirgiyoruz.
function safeId(value) {
  return String(value === null || value === undefined ? '' : value).replace(/[^a-zA-Z0-9_-]/g, '');
}
function safeImageSrc(value) {
  const v = String(value || '').trim();
  if (!v) return DEFAULT_AVATAR;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(v)) return v;
  if (/^(https?:\/\/|\/|\.{0,2}\/)/i.test(v)) return v;
  return DEFAULT_AVATAR;
}
const VAPID_PUBLIC_KEY = 'BD3kAyCW2OpZmM7SzNSEeANMtFNDXUiFP3ZDpgOfeRv78S3Igz4qOxZZubXBo1kXaj_9Q53lwKghx0PIIsRsaXk';
const DEFAULT_AVATAR = '../mc/crpr.png';
const PLATFORM = 'bedrock';

// ============================================
// BEDROCK SUNUCU IP AYARLARI
// ============================================
const SERVER_HOST = 'turbolubedrock.mcsh.io';
const SERVER_ALT = '57.128.140.147:19132';
const SERVER_STATUS_QUERY = SERVER_HOST;
const SERVER_IP_DISPLAY = SERVER_HOST;

const translations = {
  tr: { shop: 'Market', campaigns: 'Kampanyalar', announcements: 'Duyurular',
    news: 'Haberler', inventory: 'Taleplerim', profile: 'Profil',
    logout: 'Çıkış', register: 'Kaydol', login: 'Giriş Yap',
    requests: 'Talepler', addAnnouncement: 'Duyuru Ekle', manageAnnouncements: 'Duyuru Yönet',
    addCampaign: 'Kampanya Ekle', manageCampaigns: 'Kampanya Yönet',
    addNews: 'Haber Ekle', manageNews: 'Haber Yönet', addItem: 'Ürün Ekle',
    manageItems: 'Ürün Yönet' },
  en: { shop: 'Shop', campaigns: 'Campaigns', announcements: 'Announcements',
    news: 'News', inventory: 'My Requests', profile: 'Profile',
    logout: 'Logout', register: 'Register', login: 'Login',
    requests: 'Requests', addAnnouncement: 'Add Announcement', manageAnnouncements: 'Manage Announcements',
    addCampaign: 'Add Campaign', manageCampaigns: 'Manage Campaigns',
    addNews: 'Add News', manageNews: 'Manage News', addItem: 'Add Item',
    manageItems: 'Manage Items' }
};

let currentLang = localStorage.getItem('lang') || 'tr';
let currentUser = null;
let token = localStorage.getItem('token') || null;
let statusInterval = null;
let aktifBolum = 'status';
let notificationPreferences;
let adminSunucuSürümü = null;
try {
  const kayitliTercihler = JSON.parse(localStorage.getItem('notifyPrefs') || 'null');
  notificationPreferences = Object.assign(
    { announcements: true, news: true, campaigns: true, items: true },
    kayitliTercihler && typeof kayitliTercihler === 'object' ? kayitliTercihler : {}
  );
} catch (e) {
  notificationPreferences = { announcements: true, news: true, campaigns: true, items: true };
}

function t(key) { return (translations[currentLang] && translations[currentLang][key]) || key; }

// Global fonksiyonlar
window.showContent = showContent;
window.kopyalaIP = kopyalaIP;
window.kopyalaAltIP = kopyalaAltIP;
window.refreshStatus = refreshStatus;
window.buy = buy;
window.completeRequest = completeRequest;
window.rejectRequest = rejectRequest;
window.deleteAnnouncement = deleteAnnouncement;
window.deleteNews = deleteNews;
window.deleteCampaign = deleteCampaign;
window.deleteItem = deleteItem;
window.openAuthModal = openAuthModal;
window.openForgotPasswordModal = openForgotPasswordModal;
window.logout = logout;
window.requestNotificationPermission = requestNotificationPermission;
window.toggleTheme = toggleTheme;
window.submitAdmin = submitAdmin;

// ========== TEMA: Koyu / Açık / Duvar kağıdı ==========
const TEMA_MODLAR = ['dark', 'light'];
const TEMA_ETIKET = { dark: 'Koyu', light: 'Açık' };
const TEMA_IKON = { dark: 'fa-moon', light: 'fa-sun' };

function aktifTema() {
  const root = document.documentElement;
  if (root.classList.contains('light')) return 'light';
  return 'dark';
}

function temaUygula(mod) {
  const root = document.documentElement;
  root.classList.remove('light', 'wallpaper');
  if (mod === 'light') root.classList.add('light');
  localStorage.setItem('theme', mod);
  updateThemeIcon();
}

function initTheme() {
  const saved = localStorage.getItem('theme');
  const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  let mod = prefersLight ? 'light' : 'dark';
  if (saved === 'light' || saved === 'dark') mod = saved;
  const root = document.documentElement;
  root.classList.remove('light', 'wallpaper');
  if (mod === 'light') root.classList.add('light');
  updateThemeIcon();
}

function toggleTheme() {
  const i = TEMA_MODLAR.indexOf(aktifTema());
  temaUygula(TEMA_MODLAR[(i + 1) % TEMA_MODLAR.length]);
}

function updateThemeIcon() {
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  const mod = aktifTema();
  btn.innerHTML = '<i class="fa-solid ' + TEMA_IKON[mod] + '"></i>';
  btn.title = 'Tema: ' + TEMA_ETIKET[mod] + ' (değiştirmek için tıkla)';
  btn.setAttribute('aria-label', btn.title);
}

// ========== MOUSE BUHAR İZİ ==========
const MAX_PARTICLES = 70;
const MAX_PARTICLES_POOL = 90;
let steamParticles = [];
let steamCanvas, steamCtx;
let steamRAF = null;
let steamLastTime = 0;
let steamLastMouseTime = 0;

function initSteam() {
  steamCanvas = document.getElementById('steamCanvas');
  if (!steamCanvas) return;
  steamCtx = steamCanvas.getContext('2d', { alpha: true, desynchronized: true });
  if (!steamCtx) return;
  resizeSteamCanvas();

  document.addEventListener('mousemove', (e) => {
    const now = performance.now();
    if (now - steamLastMouseTime < 16) return;
    steamLastMouseTime = now;
    if (steamParticles.length >= MAX_PARTICLES_POOL) steamParticles.shift();
    steamParticles.push({
      x: e.clientX + (Math.random() - 0.5) * 10,
      y: e.clientY + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -0.5 - Math.random() * 0.5,
      size: 6 + Math.random() * 10,
      life: 1.0,
      decay: 0.022 + Math.random() * 0.014
    });
    if (steamParticles.length > MAX_PARTICLES) {
      steamParticles.splice(0, steamParticles.length - MAX_PARTICLES);
    }
    startSteamLoop();
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (steamRAF) { cancelAnimationFrame(steamRAF); steamRAF = null; }
    } else if (steamParticles.length > 0) {
      startSteamLoop();
    }
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeSteamCanvas, 150);
  }, { passive: true });
}

function startSteamLoop() {
  if (steamRAF || document.hidden) return;
  steamLastTime = performance.now();
  steamRAF = requestAnimationFrame(animateSteam);
}

function resizeSteamCanvas() {
  if (!steamCanvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  steamCanvas.width = window.innerWidth * dpr;
  steamCanvas.height = window.innerHeight * dpr;
  steamCanvas.style.width = window.innerWidth + 'px';
  steamCanvas.style.height = window.innerHeight + 'px';
  steamCtx.setTransform(1, 0, 0, 1, 0, 0);
  steamCtx.scale(dpr, dpr);
}

function animateSteam(now) {
  if (!steamCtx) { steamRAF = null; return; }
  const dt = Math.min((now - steamLastTime) / 16.67, 3);
  steamLastTime = now;

  const w = window.innerWidth;
  const h = window.innerHeight;
  steamCtx.clearRect(0, 0, w, h);

  const isLight = document.documentElement.classList.contains('light');
  const color = isLight ? '22, 163, 74' : '34, 197, 94';

  for (let i = steamParticles.length - 1; i >= 0; i--) {
    const p = steamParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.size += 0.7 * dt;
    p.life -= p.decay * dt;
    if (p.life <= 0) { steamParticles.splice(i, 1); continue; }
    const alpha = p.life * 0.32;
    const gradient = steamCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
    gradient.addColorStop(0, `rgba(${color}, ${alpha})`);
    gradient.addColorStop(0.5, `rgba(${color}, ${alpha * 0.4})`);
    gradient.addColorStop(1, `rgba(${color}, 0)`);
    steamCtx.fillStyle = gradient;
    steamCtx.beginPath();
    steamCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    steamCtx.fill();
  }

  if (steamParticles.length === 0) { steamRAF = null; return; }
  steamRAF = requestAnimationFrame(animateSteam);
}

// ========== ARKA PLAN SERBEST BUHAR ==========
let bgSteamCanvas, bgSteamCtx;
let bgParticles = [];
let bgRAF = null;
let bgLastTime = 0;
let bgEmitAccumulator = 0;
const BG_MAX = 46;
const BG_EMIT_INTERVAL = 260;
const BG_TARGET_FPS = 30;

function initBgSteam() {
  bgSteamCanvas = document.getElementById('bgSteamCanvas');
  if (!bgSteamCanvas) return;
  bgSteamCtx = bgSteamCanvas.getContext('2d', { alpha: true, desynchronized: true });
  if (!bgSteamCtx) return;
  resizeBgSteamCanvas();

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeBgSteamCanvas, 200);
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (bgRAF) { cancelAnimationFrame(bgRAF); bgRAF = null; }
    } else if (!bgRAF) {
      startBgLoop();
    }
  });

  /* Açılışta ekran boş görünmesin: bulutları ömürlerinin farklı
     evrelerinden başlat, böylece her yere dağılmış hâlde belirsinler. */
  for (let i = 0; i < BG_MAX; i++) {
    emitBgParticle();
    bgParticles[bgParticles.length - 1].life = Math.random();
  }

  startBgLoop();
}

function startBgLoop() {
  if (bgRAF || document.hidden) return;
  bgLastTime = performance.now();
  bgRAF = requestAnimationFrame(animateBgSteam);
}

function resizeBgSteamCanvas() {
  if (!bgSteamCanvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  bgSteamCanvas.width = window.innerWidth * dpr;
  bgSteamCanvas.height = window.innerHeight * dpr;
  bgSteamCanvas.style.width = window.innerWidth + 'px';
  bgSteamCanvas.style.height = window.innerHeight + 'px';
  bgSteamCtx.setTransform(1, 0, 0, 1, 0, 0);
  bgSteamCtx.scale(dpr, dpr);
}

/* Bulutlar artık sadece ekranın alt şeridinde birikmiyor; tüm alana
   dağılıyorlar. Ani belirmeyi önlemek için ömürlerinin başında ve
   sonunda saydamlaşıyorlar (aşağıdaki fade hesabı). */
function emitBgParticle() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  bgParticles.push({
    x: Math.random() * w,
    y: h * (0.02 + Math.random() * 1.06),
    vx: (Math.random() - 0.5) * 0.22,
    vy: -0.18 - Math.random() * 0.30,
    size: 34 + Math.random() * 58,
    life: 1.0,
    decay: 0.0016 + Math.random() * 0.0018,
    wobble: Math.random() * Math.PI * 2,
    wobbleSpeed: 0.004 + Math.random() * 0.008
  });
}

function animateBgSteam(now) {
  if (!bgSteamCtx) { bgRAF = null; return; }
  const elapsed = now - bgLastTime;
  if (elapsed < 1000 / BG_TARGET_FPS) {
    bgRAF = requestAnimationFrame(animateBgSteam);
    return;
  }
  const dt = Math.min(elapsed / 16.67, 4);
  bgLastTime = now;

  bgEmitAccumulator += elapsed;
  while (bgEmitAccumulator > BG_EMIT_INTERVAL) {
    bgEmitAccumulator -= BG_EMIT_INTERVAL;
    if (bgParticles.length < BG_MAX) emitBgParticle();
  }

  const w = window.innerWidth;
  const h = window.innerHeight;
  bgSteamCtx.clearRect(0, 0, w, h);

  const isLight = document.documentElement.classList.contains('light');
  const color = isLight ? '22, 163, 74' : '34, 197, 94';

  for (let i = bgParticles.length - 1; i >= 0; i--) {
    const p = bgParticles[i];
    p.wobble += p.wobbleSpeed * dt;
    p.x += (p.vx + Math.sin(p.wobble) * 0.3) * dt;
    p.y += p.vy * dt;
    p.size += 0.25 * dt;
    p.life -= p.decay * dt;
    if (p.life <= 0 || p.y + p.size < -50) { bgParticles.splice(i, 1); continue; }

    /* 0 → 1 → 0: doğarken yumuşakça belirir, ölürken yumuşakça kaybolur */
    const fade = Math.sin(Math.PI * Math.min(Math.max(1 - p.life, 0), 1));
    const alpha = fade * 0.30;
    const gradient = bgSteamCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
    gradient.addColorStop(0, `rgba(${color}, ${alpha})`);
    gradient.addColorStop(0.4, `rgba(${color}, ${alpha * 0.55})`);
    gradient.addColorStop(0.75, `rgba(${color}, ${alpha * 0.18})`);
    gradient.addColorStop(1, `rgba(${color}, 0)`);
    bgSteamCtx.fillStyle = gradient;
    bgSteamCtx.beginPath();
    bgSteamCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    bgSteamCtx.fill();
  }

  bgRAF = requestAnimationFrame(animateBgSteam);
}

// ========== IP KOPYALAMA ==========
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

let toastTimer = null;
function showToast(message) {
  let toast = document.getElementById('site-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'site-toast';
    toast.className = 'site-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.innerHTML = '<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span></span>';
  toast.querySelector('span').textContent = message;
  toast.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
}

// ========== AGU API YARDIMCILARI ==========
// Tüm Worker çağrıları burada yapılır; ağ hatası veya bozuk yanıt
// durumunda sayfa bozulmaz, çağırana null/hata nesnesi döner.
async function apiGet(url, headers) {
  try {
    const res = await fetch(url, { headers: headers || {}, cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function apiPost(url, body, headers, method) {
  try {
    const res = await fetch(url, {
      method: method || 'POST',
      headers: { 'Content-Type': 'application/json', ...(headers || {}) },
      body: JSON.stringify(body)
    });
    return await res.json().catch(() => ({}));
  } catch (e) {
    return { error: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.' };
  }
}

async function kopyalaIP() {
  await copyText(SERVER_IP_DISPLAY);
  const box = document.querySelector('.hero-card .ip-box');
  if (box) {
    box.classList.add('is-copied');
    const btn = box.querySelector('.copy-btn');
    if (btn) {
      const original = btn.innerHTML;
      btn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Kopyalandı';
      setTimeout(() => {
        box.classList.remove('is-copied');
        btn.innerHTML = original;
      }, 1800);
    }
  }
  const altInfo = document.getElementById('alt-ip-info');
  if (altInfo) {
    altInfo.innerHTML = `
      <div class="copy-result">
        <i class="fa-solid fa-circle-check" aria-hidden="true"></i>
        <div>
          <strong>Adres kopyalandı.</strong>
          <span>Bağlanamazsan doğrudan IP'yi dene: <button type="button" class="inline-copy" onclick="kopyalaAltIP()">${SERVER_ALT}</button></span>
        </div>
      </div>`;
  }
  showToast('Sunucu adresi kopyalandı');
}

async function kopyalaAltIP() {
  await copyText(SERVER_ALT);
  showToast('Alternatif IP kopyalandı');
}

// ========== BİLDİRİM ==========
async function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}
async function subscribeToPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    alert('Tarayıcınız bildirimleri desteklemiyor.'); return null;
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') { alert('Bildirim izni verilmedi.'); return null; }
  const registration = await navigator.serviceWorker.register('../mc/sw.js');
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: await urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
  });
  const subData = subscription.toJSON();
  await apiPost(`${API}/api/notification/subscribe`, { subscription: subData, preferences: notificationPreferences, isAdmin: currentUser?.isAdmin || false }, { 'Authorization': `Bearer ${token}` });
  return subscription;
}
async function requestNotificationPermission() {
  if (!token) return alert('Önce giriş yapmalısınız.');
  const result = await subscribeToPush();
  if (result) { localStorage.setItem('notificationsEnabled', 'true'); alert('Bildirimler aktif edildi!'); }
}

// ========== BAŞLAT ==========
document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  initSteam();
  initBgSteam();

  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('../mc/sw.js'); } catch (e) {}
  }

  // Profil önce yüklenir: içerik (çocuk hediyeleri, kurulum uyarısı) doğru
  // bilgiyle çizilsin.
  if (token) {
    const data = await apiGet(`${API}/api/profile`, { 'Authorization': `Bearer ${token}` });
    if (data) currentUser = data;
    else logout();
  }

  await yukleSunucuSürümü();

  const country = await apiGet(`${API}/api/country`);
  if (country && !localStorage.getItem('lang')) setLang(country.tr ? 'tr' : 'en'); else setLang(currentLang);

  renderUI();
  if (currentUser && currentUser.setupCompleted === false) hesapKurulumAc(currentUser);

  // Kurulum penceresi kapanınca profil bilgileri tazelenir; hediyeler ve
  // profil alanları güncel veriyle çizilsin.
  window.addEventListener('turbolu:setup-complete', async () => {
    await profilYenile();
    renderUI();
    showContent(aktifBolum || 'status');
  });
});

// ========== HESAP KURULUMU ==========
// Minecraft kullanıcı adları ve doğum tarihi. Ortak bileşen site-account.js
// içindedir; burada yalnızca doğru zaman tetiklenir.
function bugunTarih() {
  const simdi = new Date();
  const ay = String(simdi.getMonth() + 1).padStart(2, '0');
  const gun = String(simdi.getDate()).padStart(2, '0');
  return `${simdi.getFullYear()}-${ay}-${gun}`;
}

// Kurulum ekranını açar. `zorla` verilirse "şimdilik geç" işareti yok sayılır
// (profil sayfasındaki "Hesap kurulumunu güncelle" düğmesi bunu kullanır).
function hesapKurulumAc(profil, zorla) {
  if (!profil) return;
  if (!zorla) {
    try {
      if (localStorage.getItem('turboluSetupSkipped') === String(profil.username || '')) return;
    } catch (e) { /* yoksay */ }
  }
  if (window.TurboluSetup && typeof window.TurboluSetup.open === 'function') {
    window.TurboluSetup.open(profil);
  }
}

// Admin panelinden ayarlanmış Bedrock sunucu sürümünü yükler.
// /api/releases/latest'den title === 'Bedrock Sunucu Sürümü' olanı arar.
async function yukleSunucuSürümü() {
  try {
    const res = await fetch(`${API}/api/releases/latest`, { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.title === 'Bedrock Sunucu Sürümü' && data.version) {
      adminSunucuSürümü = data.version;
    }
  } catch (_) { /* sürüm bilgisi alınamazsa yedek (mcsrvstat) kullanılır */ }
}

// Profil bilgilerini sunucudan yeniler (yaş, Minecraft adları, kurulum durumu).
async function profilYenile() {
  if (!token) return null;
  const data = await apiGet(`${API}/api/profile`, { 'Authorization': `Bearer ${token}` });
  if (!data) return null;
  currentUser = data;
  return currentUser;
}

// ========== UI ==========
const NAV_OGELERI = {
  guest: [
    ['status', 'Sunucu', 'fa-server'],
    ['announcements', 'Duyurular', 'fa-bullhorn'],
    ['news', 'Haberler', 'fa-newspaper'],
    ['campaigns', 'Kampanyalar', 'fa-tags'],
    ['shop', 'Market', 'fa-cart-shopping']
  ],
  user: [
    ['status', 'Sunucu', 'fa-server'],
    ['shop', 'Market', 'fa-cart-shopping'],
    ['inventory', 'Taleplerim', 'fa-box'],
    ['announcements', 'Duyurular', 'fa-bullhorn'],
    ['news', 'Haberler', 'fa-newspaper'],
    ['campaigns', 'Kampanyalar', 'fa-tags']
  ],
  admin: [
    ['status', 'Sunucu', 'fa-server'],
    ['requests', 'Talepler', 'fa-clipboard-list'],
    ['announcements', 'Duyurular', 'fa-bullhorn'],
    ['news', 'Haberler', 'fa-newspaper'],
    ['campaigns', 'Kampanyalar', 'fa-tags'],
    ['shop', 'Market', 'fa-cart-shopping'],
    ['manage', 'Yönetim', 'fa-sliders']
  ]
};

function navButonlari(liste) {
  return liste.map(([bolum, etiket, ikon]) => {
    const hedef = bolum === 'manage'
      ? 'openManageModal()'
      : `showContent('${bolum}')`;
    return `<button type="button" data-section="${bolum}" onclick="${hedef}"><i class="fa-solid ${ikon}" aria-hidden="true"></i>${etiket}</button>`;
  }).join('');
}

function setActiveNav(section) {
  const grup = /^(manage|add)/.test(section) ? 'manage' : section;
  document.querySelectorAll('#navLinks button[data-section]').forEach(btn => {
    const aktif = btn.dataset.section === grup;
    btn.classList.toggle('is-active', aktif);
    if (aktif) {
      btn.setAttribute('aria-current', 'page');
      if (typeof btn.scrollIntoView === 'function') {
        btn.scrollIntoView({ inline: 'center', block: 'nearest' });
      }
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

function openManageModal() {
  const modal = document.getElementById('modal');
  const body = document.getElementById('modalBody');
  modal.classList.remove('auth-full');
  body.innerHTML = `
    <div class="menu-panel">
      <div class="menu-head">
        <h3>Yönetim</h3>
        <button class="icon-btn" type="button" onclick="closeModal()" aria-label="Kapat"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
      </div>
      <p class="menu-sub">İçerik ve market işlemlerini buradan yönet.</p>
      <div class="menu-group">
        <p class="menu-label">Duyurular</p>
        <button class="menu-item" type="button" onclick="showContent('addAnnouncement'); closeModal();"><i class="fa-solid fa-plus" aria-hidden="true"></i><span>Yeni duyuru ekle</span></button>
        <button class="menu-item" type="button" onclick="showContent('manageAnnouncements'); closeModal();"><i class="fa-solid fa-list" aria-hidden="true"></i><span>Duyuruları yönet</span></button>
      </div>
      <div class="menu-group">
        <p class="menu-label">Haberler</p>
        <button class="menu-item" type="button" onclick="showContent('addNews'); closeModal();"><i class="fa-solid fa-plus" aria-hidden="true"></i><span>Yeni haber ekle</span></button>
        <button class="menu-item" type="button" onclick="showContent('manageNews'); closeModal();"><i class="fa-solid fa-list" aria-hidden="true"></i><span>Haberleri yönet</span></button>
      </div>
      <div class="menu-group">
        <p class="menu-label">Kampanyalar</p>
        <button class="menu-item" type="button" onclick="showContent('addCampaign'); closeModal();"><i class="fa-solid fa-plus" aria-hidden="true"></i><span>Yeni kampanya ekle</span></button>
        <button class="menu-item" type="button" onclick="showContent('manageCampaigns'); closeModal();"><i class="fa-solid fa-list" aria-hidden="true"></i><span>Kampanyaları yönet</span></button>
      </div>
      <div class="menu-group">
        <p class="menu-label">Market</p>
        <button class="menu-item" type="button" onclick="showContent('addItem'); closeModal();"><i class="fa-solid fa-plus" aria-hidden="true"></i><span>Yeni ürün ekle</span></button>
        <button class="menu-item" type="button" onclick="showContent('manageItems'); closeModal();"><i class="fa-solid fa-list" aria-hidden="true"></i><span>Ürünleri yönet</span></button>
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
  body.scrollTop = 0;
}

function renderUI() {
  const userArea = document.getElementById('userArea');
  const navLinks = document.getElementById('navLinks');
  const content = document.getElementById('content');

  let grup = 'guest';
  if (currentUser) grup = currentUser.isAdmin ? 'admin' : 'user';
  if (navLinks) navLinks.innerHTML = navButonlari(NAV_OGELERI[grup]);
  setActiveNav(aktifBolum);

  if (currentUser) {
    if (userArea) userArea.innerHTML = `
      <button class="icon-btn" onclick="requestNotificationPermission()" title="Bildirimleri aç" aria-label="Bildirimleri aç"><i class="fa-regular fa-bell" aria-hidden="true"></i></button>
      <button class="user-chip" type="button" onclick="showContent('profile')" title="Profil">
        <img src="${esc(safeImageSrc(currentUser.icon))}" class="profile-icon" loading="lazy" alt="">
        <span class="username-label">${esc(currentUser.username)}</span>
      </button>
      <button class="icon-btn is-danger" onclick="logout()" title="Çıkış yap" aria-label="Çıkış yap"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i></button>
    `;
  } else if (userArea) {
    userArea.innerHTML = `
      <button class="btn-ghost" onclick="openAuthModal('login')">Giriş yap</button>
      <button class="btn-green" onclick="openAuthModal('register')">Kaydol</button>
    `;
  }
  if (content && !content.innerHTML.trim()) showContent('status');
}

function showContent(section) {
  const content = document.getElementById('content');
  if (!content) return;
  aktifBolum = section;
  content.classList.remove('page-enter');
  void content.offsetWidth;
  content.classList.add('page-enter');
  setActiveNav(section);

  if (section !== 'status' && statusInterval) { clearInterval(statusInterval); statusInterval = null; }

  switch (section) {
    case 'status': renderStatus(); break;
    case 'shop': renderShop(); break;
    case 'campaigns': renderCampaigns(); break;
    case 'announcements': renderAnnouncements(); break;
    case 'news': renderNews(); break;
    case 'manageCampaigns': renderManageCampaigns(); break;
    case 'manageAnnouncements': renderManageAnnouncements(); break;
    case 'manageNews': renderManageNews(); break;
    case 'manageItems': renderManageItems(); break;
    case 'addAnnouncement': renderAdminForm('announcement'); break;
    case 'addCampaign': renderAdminForm('campaign'); break;
    case 'addNews': renderAdminForm('news'); break;
    case 'addItem': renderAdminForm('item'); break;
    case 'requests': renderRequests(); break;
    case 'inventory': renderInventory(); break;
    case 'profile': renderProfile(); break;
    default: renderStatus();
  }
}

// ========== SUNUCU DURUMU ==========
async function fetchServerStatus() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(
      `https://api.mcsrvstat.us/bedrock/2/${SERVER_STATUS_QUERY}`,
      { signal: controller.signal, cache: 'no-store' }
    );
    if (!res.ok) throw new Error('Sunucu durumu alınamadı');
    return await res.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

function setStatusText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function applyServerStatus(data) {
  const online = Boolean(data && data.online);
  const players = data && data.players ? data.players : {};
  const onlineCount = Number.isFinite(players.online) ? players.online : 0;
  const maxCount = Number.isFinite(players.max) ? players.max : 0;
  const version = adminSunucuSürümü || (data && (data.version || data.protocol_name))
    ? (adminSunucuSürümü || data.version || data.protocol_name)
    : '—';
  const rawMode = data && data.gamemode ? String(data.gamemode) : '';
  const gamemode = rawMode ? rawMode.charAt(0).toUpperCase() + rawMode.slice(1) : '—';
  const playerText = online ? `${onlineCount} / ${maxCount || '?'}` : '— / —';

  const pill = document.getElementById('hero-live-pill');
  if (pill) {
    pill.classList.remove('is-loading', 'is-online', 'is-offline');
    pill.classList.add(online ? 'is-online' : 'is-offline');
  }
  setStatusText('hero-live-text', online ? 'Çevrimiçi' : 'Çevrimdışı');
  setStatusText('hero-player-count', playerText);
  setStatusText('hero-version', online ? version : '—');
  setStatusText('hero-gamemode', online ? gamemode : '—');

  const bar = document.getElementById('hero-player-bar');
  if (bar) {
    const pct = online && maxCount > 0 ? Math.min(100, Math.round((onlineCount / maxCount) * 100)) : 0;
    bar.style.width = `${pct}%`;
    if (bar.parentElement) {
      bar.parentElement.setAttribute('aria-label', online ? `Oyuncu doluluk oranı: yüzde ${pct}` : 'Sunucu çevrimdışı');
    }
  }
  setStatusText('hero-panel-note', online
    ? (onlineCount === 0 ? 'Şu an kimse yok; ilk gelen sen ol!' : `Sunucuda şu an ${onlineCount} oyuncu var.`)
    : 'Sunucu şu an yanıt vermiyor. Bakımda olabilir; birazdan tekrar dene.');

  const statusEl = document.getElementById('online-durum');
  if (statusEl) {
    statusEl.innerHTML = online
      ? '<span class="status-online"><i class="fa-solid fa-circle" aria-hidden="true"></i> Çevrimiçi</span>'
      : '<span class="status-offline"><i class="fa-solid fa-circle" aria-hidden="true"></i> Çevrimdışı</span>';
  }
  setStatusText('oyuncu-sayisi', playerText);
  setStatusText('sunucu-surum', online ? version : '—');
  setStatusText('sunucu-mod', online ? gamemode : '—');
  setStatusText('status-note', online
    ? (onlineCount === 0 ? 'Sunucu açık ama şu an boş. İlk oyuncu sen ol!' : `Sunucuda şu an ${onlineCount} oyuncu var.`)
    : 'Sunucu şu an çevrimdışı görünüyor. Yeniden açıldığında bilgiler otomatik güncellenecek.');
  setStatusText('status-time', new Date().toLocaleTimeString('tr-TR', {
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }));
}

function applyStatusError() {
  const pill = document.getElementById('hero-live-pill');
  if (pill) {
    pill.classList.remove('is-loading', 'is-online');
    pill.classList.add('is-offline');
  }
  setStatusText('hero-live-text', 'Bilinmiyor');
  setStatusText('hero-player-count', '— / —');
  setStatusText('hero-version', '—');
  setStatusText('hero-gamemode', '—');
  setStatusText('hero-panel-note', 'Canlı durum şu an alınamıyor. Bağlantını kontrol edip yeniden dene.');
  const statusEl = document.getElementById('online-durum');
  if (statusEl) {
    statusEl.innerHTML = '<span class="status-offline"><i class="fa-solid fa-circle" aria-hidden="true"></i> Bilinmiyor</span>';
  }
  setStatusText('oyuncu-sayisi', '— / —');
  setStatusText('sunucu-surum', '—');
  setStatusText('sunucu-mod', '—');
  setStatusText('status-note', 'Durum bilgisi şu an alınamıyor. İnternet bağlantını kontrol edip yeniden dene.');
  setStatusText('status-time', new Date().toLocaleTimeString('tr-TR', {
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }));
}

async function updateStatus() {
  const refreshBtn = document.getElementById('refresh-status');
  if (refreshBtn) refreshBtn.classList.add('is-spinning');
  try {
    const data = await fetchServerStatus();
    applyServerStatus(data);
  } catch (e) {
    applyStatusError();
  } finally {
    if (refreshBtn) refreshBtn.classList.remove('is-spinning');
  }
}

function refreshStatus() {
  updateStatus();
}

let revealObserver = null;
function setupReveals() {
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }
  const targets = document.querySelectorAll('[data-reveal]');
  if (!targets.length) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  targets.forEach((el) => el.classList.add('reveal'));
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });
  targets.forEach((el) => revealObserver.observe(el));
}

// ========== SAYFALAR ==========
async function renderStatus() {
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="glass-card hero-card">
      <div class="hero-copy">
        <p class="hero-kicker"><i class="fa-solid fa-leaf" aria-hidden="true"></i> Birlikte oynayacak yerin hazır</p>
        <h1><i class="fa-solid fa-cube" aria-hidden="true"></i> Turbolu <span class="hero-title-accent">Bedrock</span>'a Hoş Geldiniz!</h1>
        <p class="hero-lead">Telefondan, tabletten ya da konsoldan katıl; arkadaşlarınla aynı dünyada buluş. Cross-play destekli, 7/24 açık bir Bedrock sunucusu.</p>

        <div class="hero-join">
          <span class="field-label">Sunucu adresi</span>
          <button class="ip-box" type="button" onclick="kopyalaIP()" title="Kopyalamak için tıkla" aria-label="Sunucu adresini kopyala: ${SERVER_IP_DISPLAY}">
            <span class="ip-text">${SERVER_IP_DISPLAY}</span>
            <span class="copy-btn" aria-hidden="true"><i class="fa-regular fa-copy"></i> Kopyala</span>
          </button>
          <p class="click-info">Adrese tıklayarak kopyalayabilirsin.</p>
          <div id="alt-ip-info" class="alt-ip-info" role="status" aria-live="polite"></div>
        </div>

        <div class="hero-chips" aria-label="Sunucu özellikleri">
          <span><i class="fa-solid fa-globe" aria-hidden="true"></i> Cross-play</span>
          <span><i class="fa-solid fa-clock" aria-hidden="true"></i> 7/24 açık</span>
          <span><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> Adil oyun</span>
        </div>
      </div>

      <aside class="hero-panel" aria-label="Canlı sunucu özeti">
        <div class="hero-panel-head">
          <div class="hero-panel-brand">
            <img src="../mc/crpr.webp" alt="" width="44" height="44" loading="eager" decoding="async">
            <div><span>Turbolu Bedrock</span><strong>Sunucu özeti</strong></div>
          </div>
          <span class="live-pill is-loading" id="hero-live-pill">
            <span class="live-dot" aria-hidden="true"></span>
            <span id="hero-live-text" aria-live="polite">Kontrol ediliyor</span>
          </span>
        </div>

        <div class="hero-stat-grid">
          <div class="hero-stat"><span>Oyuncu</span><strong id="hero-player-count">- / -</strong></div>
          <div class="hero-stat"><span>Sürüm</span><strong id="hero-version">-</strong></div>
          <div class="hero-stat"><span>Mod</span><strong id="hero-gamemode">Survival</strong></div>
          <div class="hero-stat"><span>Platform</span><strong>Bedrock</strong></div>
        </div>

        <div class="player-meter" role="img" aria-label="Oyuncu doluluk oranı">
          <span id="hero-player-bar"></span>
        </div>
        <p class="hero-panel-note" id="hero-panel-note">Canlı bilgiler birkaç saniye içinde yüklenir.</p>
        <a class="panel-link" href="#nasil-katilirim">Nasıl katılırım? <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
      </aside>
    </div>

    <div class="glass-card" id="nasil-katilirim" data-reveal>
      <div class="section-head">
        <div>
          <p class="section-eyebrow"><i class="fa-solid fa-compass" aria-hidden="true"></i> Yeni başlayanlar için</p>
          <h2>3 adımda sunucuya katıl</h2>
          <p class="section-note">Hesap açmadan oynayabilirsin; site hesabı yalnızca market ve talepler için gerekir.</p>
        </div>
        <span class="section-badge"><i class="fa-solid fa-clock" aria-hidden="true"></i> ~2 dakika</span>
      </div>
      <div class="steps-grid">
        <article class="step-card">
          <span class="step-num" aria-hidden="true">01</span>
          <span class="step-icon"><i class="fa-solid fa-gamepad" aria-hidden="true"></i></span>
          <h3>Bedrock'u aç</h3>
          <p>Minecraft Bedrock Edition'ı telefon, tablet, bilgisayar veya konsolunda başlat.</p>
        </article>
        <article class="step-card">
          <span class="step-num" aria-hidden="true">02</span>
          <span class="step-icon"><i class="fa-solid fa-server" aria-hidden="true"></i></span>
          <h3>Sunucuyu ekle</h3>
          <p><strong>Play → Servers → Add Server</strong> yolunu izle ve sunucu adresini yapıştır.</p>
        </article>
        <article class="step-card">
          <span class="step-num" aria-hidden="true">03</span>
          <span class="step-icon"><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
          <h3>Katıl ve keşfet</h3>
          <p>Sunucuyu kaydet, listeden seç ve arkadaşlarınla aynı dünyaya adım at.</p>
        </article>
      </div>
      <div class="platform-row" aria-label="Desteklenen platformlar">
        <span><i class="fa-solid fa-mobile-screen-button" aria-hidden="true"></i> Android</span>
        <span><i class="fa-solid fa-mobile-screen-button" aria-hidden="true"></i> iOS</span>
        <span><i class="fa-solid fa-desktop" aria-hidden="true"></i> Windows</span>
        <span><i class="fa-solid fa-gamepad" aria-hidden="true"></i> Xbox</span>
        <span><i class="fa-solid fa-gamepad" aria-hidden="true"></i> PlayStation</span>
        <span><i class="fa-solid fa-gamepad" aria-hidden="true"></i> Switch</span>
      </div>
    </div>

    <div class="glass-card" id="features" data-reveal>
      <div class="section-head">
        <div>
          <p class="section-eyebrow"><i class="fa-solid fa-cubes" aria-hidden="true"></i> Neden Turbolu?</p>
          <h2>Her cihazdan aynı macera</h2>
          <p class="section-note">Tek bir dünya, farklı cihazlar ve herkes için eşit bir başlangıç.</p>
        </div>
      </div>
      <div class="features-grid">
        <div class="feature-item"><i class="fa-solid fa-globe" aria-hidden="true"></i><h3>Cross-Play</h3><p>Telefon, konsol, PC fark etmez — herkes aynı dünyada oynar.</p></div>
        <div class="feature-item"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i><h3>Adil Oyun</h3><p>Hileye sıfır tolerans, güvenli ve dengeli bir ortam.</p></div>
        <div class="feature-item"><i class="fa-solid fa-users" aria-hidden="true"></i><h3>Aktif Topluluk</h3><p>7/24 oyuncu, sohbet ve birlikte keşfedilecek yeni yerler.</p></div>
        <div class="feature-item"><i class="fa-solid fa-bolt" aria-hidden="true"></i><h3>Akıcı Bağlantı</h3><p>Kararlı sunucu kaynakları ve düşük gecikme için optimize edildi.</p></div>
        <div class="feature-item"><i class="fa-solid fa-calendar-days" aria-hidden="true"></i><h3>Etkinlikler</h3><p>Build yarışmaları, mini oyunlar ve haftalık buluşmalar.</p></div>
        <div class="feature-item"><i class="fa-solid fa-gift" aria-hidden="true"></i><h3>Güvenli Market</h3><p>Puanla destek al, talebini oluştur ve süreci buradan takip et.</p></div>
      </div>
    </div>

    <div class="glass-card" id="durum" data-reveal>
      <div class="section-head">
        <div>
          <p class="section-eyebrow"><i class="fa-solid fa-signal" aria-hidden="true"></i> Canlı durum</p>
          <h2>Sunucu durumu</h2>
          <p class="section-note">Bilgiler yaklaşık 30 saniyede bir yenilenir.</p>
        </div>
        <button class="refresh-btn" id="refresh-status" type="button" onclick="refreshStatus()">
          <i class="fa-solid fa-rotate" aria-hidden="true"></i> Yenile
        </button>
      </div>
      <div class="status-grid">
        <div class="status-tile">
          <span class="status-icon"><i class="fa-solid fa-signal" aria-hidden="true"></i></span>
          <div><span>Durum</span><strong id="online-durum">Kontrol ediliyor...</strong></div>
        </div>
        <div class="status-tile">
          <span class="status-icon"><i class="fa-solid fa-users" aria-hidden="true"></i></span>
          <div><span>Oyuncular</span><strong id="oyuncu-sayisi">- / -</strong></div>
        </div>
        <div class="status-tile">
          <span class="status-icon"><i class="fa-solid fa-cube" aria-hidden="true"></i></span>
          <div><span>Sürüm</span><strong id="sunucu-surum">-</strong></div>
        </div>
        <div class="status-tile">
          <span class="status-icon"><i class="fa-solid fa-map" aria-hidden="true"></i></span>
          <div><span>Mod</span><strong id="sunucu-mod">-</strong></div>
        </div>
      </div>
      <div class="status-foot">
        <p id="status-note" aria-live="polite">Sunucuya bağlanılıyor...</p>
        <p class="status-time">Son kontrol: <span id="status-time">-</span></p>
      </div>
      <details class="connection-help">
        <summary><span><i class="fa-solid fa-plug" aria-hidden="true"></i> Bağlantı sorunu mu yaşıyorsun?</span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></summary>
        <div class="connection-body">
          <p>Sunucu adresi yerine doğrudan IP kullanmayı dene: <button type="button" class="inline-copy" onclick="kopyalaAltIP()">${SERVER_ALT}</button></p>
          <p>Bedrock sürümünün güncel olduğundan ve sunucu eklerken port alanını boş bıraktığından emin ol.</p>
        </div>
      </details>
    </div>

    <div class="glass-card" id="sss" data-reveal>
      <div class="section-head">
        <div>
          <p class="section-eyebrow"><i class="fa-solid fa-circle-question" aria-hidden="true"></i> Aklında kalanlar</p>
          <h2>Sık sorulan sorular</h2>
        </div>
      </div>
      <div class="faq-list">
        <details class="faq-item">
          <summary>Bedrock Edition nedir, Java ile aynı mı?<span class="faq-icon" aria-hidden="true"><i class="fa-solid fa-plus"></i></span></summary>
          <div class="faq-body"><p>Bedrock Edition; telefon, tablet, konsol ve Windows'ta oynanan Minecraft sürümüdür. Java Edition ile aynı dünyayı paylaşmaz, ancak kendi içinde cross-play destekler.</p></div>
        </details>
        <details class="faq-item">
          <summary>Telefonumdan nasıl bağlanırım?<span class="faq-icon" aria-hidden="true"><i class="fa-solid fa-plus"></i></span></summary>
          <div class="faq-body"><p>Minecraft'ı aç, <strong>Play → Servers → Add Server</strong> ekranına git. Sunucu adresi alanına <strong>${SERVER_IP_DISPLAY}</strong> yaz, port alanını boş bırak ve kaydet.</p></div>
        </details>
        <details class="faq-item">
          <summary>Oynamak için site hesabı açmam gerekiyor mu?<span class="faq-icon" aria-hidden="true"><i class="fa-solid fa-plus"></i></span></summary>
          <div class="faq-body"><p>Hayır. Sunucuya katılmak için site hesabı gerekmez. Hesap; market, puan ve talep takibi gibi site özellikleri için kullanılır.</p></div>
        </details>
        <details class="faq-item">
          <summary>Market nasıl çalışıyor?<span class="faq-icon" aria-hidden="true"><i class="fa-solid fa-plus"></i></span></summary>
          <div class="faq-body"><p>Marketten bir ürün seçtiğinde talebin oluşturulur. Yetkili ekip talebi oyun içinde tamamladığında durumunu <strong>Taleplerim</strong> sayfasından takip edebilirsin.</p></div>
        </details>
        <details class="faq-item">
          <summary>Bağlantı sorunu yaşıyorum, ne yapmalıyım?<span class="faq-icon" aria-hidden="true"><i class="fa-solid fa-plus"></i></span></summary>
          <div class="faq-body"><p>Önce sunucu adresini tekrar kopyala; olmazsa doğrudan IP'yi dene: <strong>${SERVER_ALT}</strong>. Bedrock sürümünü güncelle ve farklı bir ağda tekrar bağlanmayı dene.</p></div>
        </details>
      </div>
    </div>

    ${currentUser && currentUser.isChild ? `
    <div class="glass-card" id="cocuk-hediyeleri" data-reveal>
      <div class="section-head">
        <div>
          <p class="section-eyebrow"><i class="fa-solid fa-gift" aria-hidden="true"></i> Sadece senin için</p>
          <h2>Çocuklara özel hediyeler</h2>
          <p class="section-note">Sana ayrılmış sürprizler burada. Yeni hediye eklendiğinde haber vereceğiz.</p>
        </div>
      </div>
      <div id="cocukHediyeListesi"><p class="empty-note">Hediyeler yükleniyor...</p></div>
    </div>` : ''}

    <footer class="footer">
      <div class="footer-top">
        <div class="footer-brand">
          <img src="../mc/crpr.webp" alt="" width="34" height="34" loading="lazy" decoding="async">
          <div><strong>Turbolu Bedrock</strong><span>Cross-play Minecraft sunucusu</span></div>
        </div>
        <nav class="footer-links" aria-label="Alt bağlantılar">
          <a href="/">Ana Sayfa</a>
          <a href="/mc/">Java Sunucusu</a>
          <a href="/tikla/">Tıkla</a>
          <a href="#nasil-katilirim">Nasıl Katılırım?</a>
        </nav>
      </div>
      <div class="footer-meta">
        <p>&copy; 2026 Eren Yılmaz — Turbolu Bedrock. Tüm hakları saklıdır.</p>
        <p class="license-text">GNU General Public License v3.0</p>
      </div>
    </footer>
  `;
  updateStatus();
  if (statusInterval) clearInterval(statusInterval);
  statusInterval = setInterval(updateStatus, 30000);
  setupReveals();
  cocukHediyeleriYukle();
}

// Çocuk hesaplarına özel hediyeler.
async function cocukHediyeleriYukle() {
  const hedef = document.getElementById('cocukHediyeListesi');
  if (!hedef) return;
  const gifts = await apiGet(`${API}/api/child-gifts?platform=${PLATFORM}`) || [];
  if (!Array.isArray(gifts) || gifts.length === 0) {
    hedef.innerHTML = '<p class="empty-note">Şimdilik yeni bir hediye yok. Seni bekleyen sürprizler olabilir!</p>';
    return;
  }
  hedef.innerHTML = gifts.map(g => `
    <div class="cocuk-hediye">
      <i class="fa-solid fa-gift" aria-hidden="true"></i>
      <div>
        <b>${esc(g.title)}</b>
        <p>${esc(g.description)}</p>
        ${g.reward ? `<span class="hediye-odul"><i class="fa-solid fa-star" aria-hidden="true"></i> ${esc(g.reward)}</span>` : ''}
      </div>
    </div>`).join('');
}

async function renderShop() {
  const content = document.getElementById('content');
  const items = await apiGet(`${API}/api/items?platform=${PLATFORM}`) || [];
  content.innerHTML = `<div class="glass-card"><h2><i class="fa-solid fa-cart-shopping"></i> Market</h2>${currentUser ? `<p>Bakiye: <strong>${esc(currentUser.balance)}</strong> puan</p>` : ''}${items.length ? items.map(i => `<div style="display:flex; justify-content:space-between; align-items:center; padding:12px; background:var(--surface-soft); border-radius:10px; margin:8px 0; border:1px solid var(--glass-border);"><div><b>${esc(i.name)}</b><p style="font-size:0.85rem; opacity:0.7;">${esc(i.price)} puan</p></div><button onclick="buy('${safeId(i.id)}')">Satın Al</button></div>`).join('') : '<p class="empty-note">Market şu an biraz sakin. Yeni ürünler eklendiğinde burada görebilirsin.</p>'}</div>`;
}
async function buy(itemId) {
  if (!token) { showToast('Lütfen giriş yapın.'); return; }
  const data = await apiPost(`${API}/api/buy`, { itemId }, { 'Authorization': `Bearer ${token}` });
  if (data.error) { showToast(data.error); return; }
  showToast('Talep alındı!');
  currentUser.balance = data.new_balance;
  renderShop();
}

async function renderInventory() {
  const content = document.getElementById('content');
  if (!currentUser) return;
  const requests = await apiGet(`${API}/api/inventory`, { 'Authorization': `Bearer ${token}` }) || [];
  content.innerHTML = `<div class="glass-card"><h2><i class="fa-solid fa-box"></i> Taleplerim</h2>${requests.length === 0 ? '<p class="empty-note">Henüz bir isteğin yok. Marketten beğendiğin bir şeyi seçince burada takip edebilirsin.</p>' : requests.map(r => `<div style="padding:12px; background:var(--surface-soft); border-radius:10px; margin:6px 0; display:flex; justify-content:space-between; border:1px solid var(--glass-border);"><div><b>${esc(r.item_name)}</b> (${esc(r.price)} puan)<br><small>${esc(new Date(r.date).toLocaleString())}</small></div><span style="padding:4px 12px; border-radius:20px; font-size:0.85rem; background:${r.status==='completed'?'#22c55e':r.status==='rejected'?'#ef4444':'#eab308'}; color:white;">${esc(r.status)}</span></div>`).join('')}</div>`;
}

async function renderRequests() {
  if (!currentUser?.isAdmin) return;
  const requests = await apiGet(`${API}/api/admin/requests`, { 'Authorization': `Bearer ${token}` }) || [];
  const content = document.getElementById('content');
  content.innerHTML = `<div class="glass-card"><h2><i class="fa-solid fa-clipboard-list"></i> Talepler</h2>${requests.length===0?'<p class="empty-note">Şimdilik bekleyen bir talep yok. Yeni istekler gelince burada görünecek.</p>':requests.map(r=>`<div style="padding:12px; background:var(--surface-soft); border-radius:10px; margin:6px 0; border:1px solid var(--glass-border);"><div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;"><div><b>${esc(r.user_name)}</b> <i class="fa-solid fa-arrow-right"></i> ${esc(r.item_name)} (${esc(r.price)} puan)<br><small>${esc(new Date(r.date).toLocaleString())} • ${esc(r.platform || 'all')}</small></div><div style="display:flex; gap:6px;">${r.status==='pending'?`<button onclick="completeRequest('${safeId(r.id)}')"><i class="fa-solid fa-circle-check"></i></button><button class="logout-btn" onclick="rejectRequest('${safeId(r.id)}')"><i class="fa-solid fa-xmark"></i></button>`:`<span>${esc(r.status)}</span>`}</div></div></div>`).join('')}</div>`;
}
async function completeRequest(id) {
  const data = await apiPost(`${API}/api/admin/complete-request`, { requestId: id }, { 'Authorization': `Bearer ${token}` });
  if (data.error) { showToast(data.error); return; }
  showToast('Talep onaylandı.');
  renderRequests();
}
async function rejectRequest(id) {
  if (!confirm('Reddedilirse bakiye iade edilir.')) return;
  const data = await apiPost(`${API}/api/admin/reject-request`, { requestId: id }, { 'Authorization': `Bearer ${token}` });
  if (data.error) { showToast(data.error); return; }
  showToast('Talep reddedildi.');
  renderRequests();
}

async function renderAnnouncements() {
  const content = document.getElementById('content');
  const announcements = await apiGet(`${API}/api/announcements?platform=${PLATFORM}`) || [];
  content.innerHTML = `<div class="glass-card"><h2><i class="fa-solid fa-bullhorn"></i> Duyurular</h2>${announcements.length === 0 ? '<p class="empty-note">Yeni bir haberimiz olduğunda burada paylaşacağız. Şimdilik keyfine bak!</p>' : announcements.map(a => `<div class="announcement-item"><h3>${esc(a.title)}</h3><p>${esc(a.content)}</p><small>${new Date(a.date).toLocaleString()}</small></div>`).join('')}</div>`;
}

async function renderNews() {
  const content = document.getElementById('content');
  const news = await apiGet(`${API}/api/news?platform=${PLATFORM}`) || [];
  content.innerHTML = `<div class="glass-card"><h2><i class="fa-solid fa-newspaper"></i> Haberler</h2>${news.length === 0 ? '<p class="empty-note">Şu an paylaşacak yeni bir gelişme yok. Yeni haberler burada olacak.</p>' : news.map(n => `<div class="news-item"><h3>${esc(n.title)}</h3><p>${esc(n.content)}</p><small>${new Date(n.date).toLocaleString()}</small></div>`).join('')}</div>`;
}

async function renderManageAnnouncements() {
  if (!currentUser?.isAdmin) return;
  const content = document.getElementById('content');
  const announcements = await apiGet(`${API}/api/announcements`) || [];
  content.innerHTML = `<div class="glass-card"><h2><i class="fa-solid fa-clipboard-list"></i> Duyuru Yönet</h2>${announcements.length === 0 ? '<p>Henüz duyuru yok.</p>' : announcements.map(a => `<div style="padding:12px; background:var(--surface-soft); border-radius:10px; margin:6px 0; display:flex; justify-content:space-between; align-items:center; border:1px solid var(--glass-border);"><div><b>${esc(a.title)}</b> <small style="opacity:0.6;">[${esc(a.platform||'all')}]</small><br><small>${esc(new Date(a.date).toLocaleString())}</small></div><button class="logout-btn" onclick="deleteAnnouncement('${safeId(a.id)}')"><i class="fa-solid fa-trash"></i> Sil</button></div>`).join('')}</div>`;
}
async function deleteAnnouncement(id) {
  if (!confirm('Bu duyuruyu silmek istediğinize emin misiniz?')) return;
  await apiPost(`${API}/api/admin/announcement`, { id }, { 'Authorization': `Bearer ${token}` }, 'DELETE');
  renderManageAnnouncements();
}

async function renderManageNews() {
  if (!currentUser?.isAdmin) return;
  const content = document.getElementById('content');
  const news = await apiGet(`${API}/api/news`) || [];
  content.innerHTML = `<div class="glass-card"><h2><i class="fa-solid fa-clipboard-list"></i> Haber Yönet</h2>${news.length === 0 ? '<p>Henüz haber yok.</p>' : news.map(n => `<div style="padding:12px; background:var(--surface-soft); border-radius:10px; margin:6px 0; display:flex; justify-content:space-between; align-items:center; border:1px solid var(--glass-border);"><div><b>${esc(n.title)}</b> <small style="opacity:0.6;">[${esc(n.platform||'all')}]</small><br><small>${esc(new Date(n.date).toLocaleString())}</small></div><button class="logout-btn" onclick="deleteNews('${safeId(n.id)}')"><i class="fa-solid fa-trash"></i> Sil</button></div>`).join('')}</div>`;
}
async function deleteNews(id) {
  if (!confirm('Bu haberi silmek istediğinize emin misiniz?')) return;
  await apiPost(`${API}/api/admin/news`, { id }, { 'Authorization': `Bearer ${token}` }, 'DELETE');
  renderManageNews();
}

async function renderManageItems() {
  if (!currentUser?.isAdmin) return;
  const items = await apiGet(`${API}/api/items?platform=${PLATFORM}`) || [];
  document.getElementById('content').innerHTML = `<div class="glass-card"><h2><i class="fa-solid fa-cart-shopping"></i> Ürün Yönet</h2>${items.length === 0 ? '<p class="empty-note">Market ürünü yok. Üst menüden yeni ürün ekleyebilirsin.</p>' : items.map(i => `<div style="padding:12px; background:var(--surface-soft); border-radius:10px; margin:6px 0; display:flex; justify-content:space-between; align-items:center; gap:8px; border:1px solid var(--glass-border);"><div><b>${esc(i.name)}</b> <small style="opacity:0.6;">[${esc(i.platform||'all')}]</small><br><small>${esc(i.price)} puan${i.command ? ' · ' + esc(i.command) : ''}</small></div><button class="logout-btn" onclick="deleteItem('${safeId(i.id)}')"><i class="fa-solid fa-trash"></i> Sil</button></div>`).join('')}</div>`;
}
async function deleteItem(id) {
  if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return;
  await apiPost(`${API}/api/admin/item`, { id }, { 'Authorization': `Bearer ${token}` }, 'DELETE');
  renderManageItems();
}

async function renderCampaigns() {
  const campaigns = await apiGet(`${API}/api/campaigns?platform=${PLATFORM}`) || [];
  const now = Date.now();
  document.getElementById('content').innerHTML = `<div class="glass-card"><h2><i class="fa-solid fa-tags"></i> Kampanyalar</h2>${campaigns.length ? campaigns.map(c=>{const expired=c.end_date&&new Date(c.end_date).getTime()<now;return`<div class="${expired?'campaign-expired':'campaign-active'}" style="padding:12px; background:var(--surface-soft); border-radius:10px; margin:6px 0; border:1px solid var(--glass-border);"><b>${esc(c.title)}</b><p>${esc(c.description)}</p><p><i class="fa-solid fa-gift"></i> ${esc(c.reward)}</p><small>${c.end_date?new Date(c.end_date).toLocaleString():'Süresiz'} ${expired?'<i class="fa-solid fa-triangle-exclamation"></i> Süresi Doldu':''}</small></div>`}).join('') : '<p class="empty-note">Şu an aktif bir kampanya yok. Yeni fırsatlar çıktığında burada duyuracağız.</p>'}</div>`;
}

async function renderManageCampaigns() {
  if (!currentUser?.isAdmin) return;
  const campaigns = await apiGet(`${API}/api/campaigns`) || [];
  const now = Date.now();
  document.getElementById('content').innerHTML = `<div class="glass-card"><h2><i class="fa-solid fa-chart-simple"></i> Kampanya Yönet</h2>${campaigns.map(c=>{const expired=c.end_date&&new Date(c.end_date).getTime()<now;return`<div class="${expired?'campaign-expired':'campaign-active'}" style="padding:12px; background:var(--surface-soft); border-radius:10px; margin:6px 0; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; border:1px solid var(--glass-border);"><div><b>${esc(c.title)}</b> <small style="opacity:0.6;">[${esc(c.platform||'all')}]</small><br><small>${esc(c.description)} | <i class="fa-solid fa-gift"></i> ${esc(c.reward)}</small><br><small><i class="fa-solid fa-calendar"></i> ${esc(c.end_date?new Date(c.end_date).toLocaleString():'Süresiz')} ${expired?'<i class="fa-solid fa-triangle-exclamation"></i> Süresi Doldu':''}</small></div><button class="logout-btn" onclick="deleteCampaign('${safeId(c.id)}')"><i class="fa-solid fa-trash"></i> Sil</button></div>`}).join('')}</div>`;
}
async function deleteCampaign(id) {
  if (!confirm('Emin misiniz?')) return;
  await apiPost(`${API}/api/admin/campaign`, { id }, { 'Authorization': `Bearer ${token}` }, 'DELETE');
  renderManageCampaigns();
}

function renderAdminForm(type) {
  let html = '';
  const platformOptions = `
    <label><i class="fa-solid fa-bullseye"></i> Platform:</label>
    <select id="platform">
      <option value="all">Her İkisi (MC + Bedrock)</option>
      <option value="bedrock" selected>Sadece Bedrock</option>
      <option value="java">Sadece MC (Java)</option>
    </select>`;

  if (type === 'announcement') html = `<h2><i class="fa-solid fa-bullhorn"></i> Duyuru Ekle</h2><input id="title" placeholder="Başlık">${platformOptions}<textarea id="content" placeholder="İçerik"></textarea><button onclick="submitAdmin('announcement')">Ekle</button>`;
  else if (type === 'campaign') html = `<h2><i class="fa-solid fa-bullseye"></i> Kampanya Ekle</h2><input id="title" placeholder="Başlık"><input id="description" placeholder="Açıklama"><input id="reward" placeholder="Ödül"><label><i class="fa-solid fa-calendar"></i> Bitiş Tarihi:</label><input id="endDate" type="datetime-local">${platformOptions}<button onclick="submitAdmin('campaign')">Ekle</button>`;
  else if (type === 'news') html = `<h2><i class="fa-solid fa-newspaper"></i> Haber Ekle</h2><input id="title" placeholder="Başlık">${platformOptions}<textarea id="content" placeholder="İçerik"></textarea><button onclick="submitAdmin('news')">Ekle</button>`;
  else if (type === 'item') html = `<h2><i class="fa-solid fa-cart-shopping"></i> Ürün Ekle</h2><input id="itemName" placeholder="Ürün adı"><input id="itemPrice" type="number" placeholder="Fiyat"><input id="itemCommand" placeholder="Komut">${platformOptions}<button onclick="submitAdmin('item')">Ekle</button>`;
  document.getElementById('content').innerHTML = `<div class="glass-card admin-form" style="max-width:600px; margin:2rem auto;">${html}</div>`;
}

async function submitAdmin(type) {
  const platformEl = document.getElementById('platform');
  const platform = platformEl ? platformEl.value : PLATFORM;

  let endpoint, body;
  if (type === 'announcement') { endpoint = 'announcement'; body = { title: document.getElementById('title').value, content: document.getElementById('content').value, platform }; }
  else if (type === 'news') { endpoint = 'news'; body = { title: document.getElementById('title').value, content: document.getElementById('content').value, platform }; }
  else if (type === 'campaign') { endpoint = 'campaign'; body = { title: document.getElementById('title').value, description: document.getElementById('description').value, reward: document.getElementById('reward').value, endDate: document.getElementById('endDate')?.value || null, platform }; }
  else if (type === 'item') { endpoint = 'item'; body = { name: document.getElementById('itemName').value, price: Number(document.getElementById('itemPrice').value), command: document.getElementById('itemCommand').value, platform }; }
  const data = await apiPost(`${API}/api/admin/${endpoint}`, body, { 'Authorization': `Bearer ${token}` });
  if (data.error) { showToast(data.error); return; }
  showToast('Başarıyla eklendi.');
}

function openAuthModal(mode) {
  const modal = document.getElementById('modal');
  const body = document.getElementById('modalBody');
  const isRegister = mode === 'register';
  modal.classList.add('auth-full');
  body.innerHTML = `
    <div class="auth-page">
      <section class="auth-panel">
        <button class="auth-close" id="cancelModal" type="button" aria-label="Kapat">×</button>
        <a class="auth-brand" href="/">
          <img src="/mc/crpr.webp" alt="" width="34" height="34">
          <span>Turbolu Bedrock</span>
        </a>
        <div class="auth-form-wrap">
          <header class="auth-head">
            <p class="auth-kicker">Turbolu Studios</p>
            <h2 class="auth-title">${isRegister ? 'Kaydol' : 'Giriş Yap'}</h2>
            <p>${isRegister
              ? 'Hesabını oluştur; Java ve Bedrock sunucularına tek hesapla bağlan.'
              : 'Hesabına giriş yap; market, talepler ve profil tek yerde.'}</p>
          </header>
          <div class="glass-card auth-card">
            <input id="authUsername" placeholder="Kullanıcı adı" autocomplete="username"
                   maxlength="20" minlength="3" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next">
            ${isRegister ? `<input id="authEmail" type="email" placeholder="E-posta" autocomplete="email"
                   inputmode="email" autocapitalize="none" spellcheck="false" enterkeyhint="next">` : ''}
            <input id="authPassword" type="password" placeholder="Parola"
                   autocomplete="${isRegister ? 'new-password' : 'current-password'}" enterkeyhint="done">
            <p id="authError" class="auth-error" role="alert" aria-live="polite"></p>
            <button class="btn-green" id="authSubmit" type="button">${isRegister ? 'Kaydol' : 'Giriş Yap'}</button>
            <div data-oauth-mount></div>
            ${!isRegister ? `<p class="auth-links"><a href="#" onclick="openForgotPasswordModal(); return false;">Şifremi unuttum</a></p>` : ''}
          </div>
        </div>
      </section>
      <aside class="auth-visual" aria-hidden="true">
        <canvas></canvas>
        <div class="auth-visual-copy">
          <p class="auth-visual-kicker">Turbolu Studios</p>
          <p>Kesintisiz macera, tek hesap.</p>
        </div>
      </aside>
    </div>
  `;
  document.getElementById('authSubmit').addEventListener('click', () => handleAuth(mode));
  document.getElementById('cancelModal').addEventListener('click', closeModal);
  if (window.TurboluOAuth) window.TurboluOAuth.mountAll(body);
  modal.classList.remove('hidden');
  modal.scrollTop = 0;
  body.scrollTop = 0;
  body.querySelectorAll('input').forEach(inp => {
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        handleAuth(mode);
      }
    });
  });
  setTimeout(() => document.getElementById('authUsername')?.focus(), 60);
}

function openForgotPasswordModal() {
  const modal = document.getElementById('modal');
  const body = document.getElementById('modalBody');
  modal.classList.add('auth-full');
  body.innerHTML = `
    <div class="auth-page">
      <section class="auth-panel">
        <button class="auth-close" id="cancelForgot" type="button" aria-label="Kapat">×</button>
        <a class="auth-brand" href="/">
          <img src="/mc/crpr.webp" alt="" width="34" height="34">
          <span>Turbolu Bedrock</span>
        </a>
        <div class="auth-form-wrap">
          <header class="auth-head">
            <p class="auth-kicker">Turbolu Studios</p>
            <h2 class="auth-title">Şifremi Unuttum</h2>
            <p>Hesabına kayıtlı e-postayı yaz, sana sıfırlama bağlantısı gönderelim.</p>
          </header>
          <div class="glass-card auth-card">
            <input id="forgotEmail" type="email" placeholder="E-posta adresiniz" autocomplete="email">
            <button class="btn-green" id="forgotSubmit" type="button">Gönder</button>
            <p class="auth-links"><a href="#" onclick="openAuthModal('login'); return false;">Girişe dön</a></p>
          </div>
        </div>
      </section>
      <aside class="auth-visual" aria-hidden="true">
        <canvas></canvas>
        <div class="auth-visual-copy">
          <p class="auth-visual-kicker">Turbolu Studios</p>
          <p>Hesabın güvende, oyuna kaldığın yerden devam et.</p>
        </div>
      </aside>
    </div>
  `;
  document.getElementById('forgotSubmit').addEventListener('click', async () => {
    const emailEl = document.getElementById('forgotEmail');
    const btn = document.getElementById('forgotSubmit');
    const email = emailEl.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('Geçerli bir e-posta adresi gir.');
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Gönderiliyor…';
    const data = await apiPost(`${API}/api/forgot-password`, { email });
    if (data.error) {
      alert(data.error);
      btn.disabled = false;
      btn.textContent = 'Gönder';
      return;
    }
    alert(data.message || 'Şifre sıfırlama bağlantısı gönderildi.');
    closeModal();
    btn.disabled = false;
    btn.textContent = 'Gönder';
  });
  document.getElementById('forgotEmail').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      document.getElementById('forgotSubmit').click();
    }
  });
  document.getElementById('cancelForgot').addEventListener('click', closeModal);
  modal.classList.remove('hidden');
  setTimeout(() => document.getElementById('forgotEmail')?.focus(), 60);
}

let authBusy = false;

async function handleAuth(mode) {
  if (authBusy) return;

  const usernameEl = document.getElementById('authUsername');
  const passwordEl = document.getElementById('authPassword');
  const emailEl = document.getElementById('authEmail');
  const submit = document.getElementById('authSubmit');
  const errorEl = document.getElementById('authError');
  if (!usernameEl || !passwordEl) return;

  const username = usernameEl.value.trim().replace(/\s+/g, ' ');
  const password = passwordEl.value;
  const email = emailEl ? emailEl.value.trim() : '';
  const hata = (mesaj) => {
    if (errorEl) errorEl.textContent = mesaj;
    else alert(mesaj);
  };

  if (!username) return hata('Kullanıcı adı gerekli.');
  if ([...username].length < 3) return hata('Kullanıcı adı en az 3 karakter olmalı.');
  if (!password) return hata('Parola gerekli.');
  if (mode === 'register') {
    if (!email) return hata('E-posta gerekli.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return hata('Geçerli bir e-posta adresi gir.');
  }

  authBusy = true;
  if (errorEl) errorEl.textContent = '';
  if (submit) {
    submit.disabled = true;
    submit.textContent = mode === 'register' ? 'Kaydediliyor…' : 'Giriş yapılıyor…';
  }

  const data = await apiPost(`${API}/api/${mode}`, mode === 'register'
    ? { username, password, email, platform: PLATFORM }
    : { username, password });

  if (data.error) {
    hata(data.error || 'İşlem tamamlanamadı. Lütfen tekrar dene.');
  } else {
    localStorage.setItem('token', data.token);
    token = data.token;
    currentUser = { username: data.username, balance: data.balance, isAdmin: data.isAdmin };
    closeModal();
    await profilYenile();
    renderUI();
    showContent('status');
    // Yeni hesaplarda kurulum ekranı açılır.
    if (currentUser && currentUser.setupCompleted === false) hesapKurulumAc(currentUser);
  }

  authBusy = false;
  if (submit && document.body.contains(submit)) {
    submit.disabled = false;
    submit.textContent = mode === 'register' ? 'Kaydol' : 'Giriş';
  }
}

async function renderProfile() {
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="glass-card profile-card">
      <h2><i class="fa-solid fa-user"></i> Profil</h2>
      <div class="profile-avatar-section">
        <img src="${esc(safeImageSrc(currentUser.icon))}" class="profile-avatar" id="profileAvatar" loading="lazy" alt="Profil fotoğrafı">
        <button id="changeAvatarBtn" class="small-btn"><i class="fa-solid fa-folder"></i> Avatar Değiştir</button>
        <input type="file" id="avatarUpload" accept="image/*" style="display:none">
      </div>
      <div class="profile-field">
        <label><i class="fa-solid fa-globe"></i> Dil</label>
        <select id="langSelect"><option value="tr">Türkçe</option><option value="en">English</option></select>
      </div>
      <div class="profile-field">
        <label><i class="fa-solid fa-comment"></i> Durum</label>
        <select id="statusSelect"><option value="Online">Çevrimiçi</option><option value="Offline">Çevrimdışı</option></select>
      </div>
      <div class="profile-field">
        <label><i class="fa-solid fa-cube"></i> Java Minecraft adın</label>
        <input id="minecraftJavaInput" type="text" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Örn. TurboluMC" value="${esc(currentUser.minecraftJava || '')}">
      </div>
      <div class="profile-field">
        <label><i class="fa-solid fa-cubes"></i> Bedrock oyuncu adın</label>
        <input id="minecraftBedrockInput" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="Örn. TurboluMC" value="${esc(currentUser.minecraftBedrock || '')}">
      </div>
      <div class="profile-field">
        <label><i class="fa-solid fa-cake-candles"></i> Doğum tarihi</label>
        <input id="birthDateInput" type="date" max="${bugunTarih()}">
      </div>
      <p class="empty-note" style="text-align:left; margin-top:-4px;">
        ${currentUser.isChild ? 'Çocuk hesabısın: sana özel hediyeler ana sayfada görünüyor.' : 'Doğum tarihin yalnızca yaşına göre hediye göstermek için kullanılır, kimseye gösterilmez.'}
      </p>
      <button id="setupAgainBtn" class="small-btn" style="width:100%; margin-top:12px;">
        <i class="fa-solid fa-sliders"></i> Hesap kurulumunu güncelle
      </button>
      <hr style="margin: 1rem 0; border-color: var(--glass-border);">
      <h3 style="margin-bottom:0.5rem;"><i class="fa-solid fa-lock"></i> Şifre Değiştir</h3>
      <div class="profile-field"><input id="oldPass" type="password" placeholder="Mevcut şifre" autocomplete="current-password"></div>
      <div class="profile-field"><input id="newPass" type="password" placeholder="Yeni şifre" autocomplete="new-password"></div>
      <button id="changePassBtn" class="small-btn">Şifreyi Güncelle</button>
      <div style="margin-top: 20px; display: flex; gap: 10px; justify-content: center;">
        <button id="saveSettingsBtn">Kaydet</button>
        <button onclick="showContent('status')"><i class="fa-solid fa-arrow-left"></i> Geri</button>
      </div>
    </div>
  `;
  document.getElementById('langSelect').value = currentUser.language || 'tr';
  document.getElementById('statusSelect').value = currentUser.status || 'Online';
  document.getElementById('birthDateInput').value = currentUser.birthDate || '';
  document.getElementById('changeAvatarBtn').addEventListener('click', () => document.getElementById('avatarUpload').click());
  document.getElementById('avatarUpload').addEventListener('change', uploadAvatar);
  document.getElementById('changePassBtn').addEventListener('click', changePassword);
  document.getElementById('saveSettingsBtn').addEventListener('click', saveProfileSettings);
  document.getElementById('setupAgainBtn').addEventListener('click', () => {
    hesapKurulumAc(currentUser, true);
  });
}

async function uploadAvatar(event) {
  const file = event.target.files[0];
  if (!file) return;
  const izinli = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  if (!izinli.includes(file.type)) {
    alert('Sadece PNG, JPEG, WEBP veya GIF yükleyebilirsin.');
    event.target.value = '';
    return;
  }
  if (file.size > 2 * 1024 * 1024) return alert('Dosya çok büyük (max 2MB)');
  const reader = new FileReader();
  reader.onload = async (e) => {
    const base64 = e.target.result;
    currentUser.icon = base64;
    await apiPost(`${API}/api/profile`, {
      language: currentUser.language,
      status: currentUser.status,
      minecraftJava: currentUser.minecraftJava,
      minecraftBedrock: currentUser.minecraftBedrock,
      birthDate: currentUser.birthDate,
      icon: base64
    }, { 'Authorization': `Bearer ${token}` }, 'PUT');
    const pa = document.getElementById('profileAvatar');
    if (pa) pa.src = base64;
    const ta = document.querySelector('.user-area .profile-icon');
    if (ta) ta.src = base64;
  };
  reader.readAsDataURL(file);
}

async function changePassword() {
  const oldPass = document.getElementById('oldPass').value;
  const newPass = document.getElementById('newPass').value;
  if (!oldPass || !newPass) return alert('Lütfen alanları doldurun');
  const data = await apiPost(`${API}/api/password`, { oldPassword: oldPass, newPassword: newPass }, { 'Authorization': `Bearer ${token}` }, 'PUT');
  if (data.error) { showToast(data.error); return; }
  showToast('Şifre değiştirildi.');
}

async function saveProfileSettings() {
  const language = document.getElementById('langSelect').value;
  const status = document.getElementById('statusSelect').value;
  const java = document.getElementById('minecraftJavaInput').value.trim();
  const bedrock = document.getElementById('minecraftBedrockInput').value.trim();
  const dogum = document.getElementById('birthDateInput').value;

  if (java && !/^[A-Za-z0-9_]{3,16}$/.test(java)) return alert('Java adı 3-16 karakter olmalı (harf, rakam, alt çizgi).');
  if (bedrock && !/^[\p{L}\p{N} _.-]{2,20}$/u.test(bedrock)) return alert('Bedrock adı 2-20 karakter olabilir.');
  if (dogum && dogum > bugunTarih()) return alert('Doğum tarihi gelecekte olamaz.');

  const govde = { language, status, minecraftJava: java, minecraftBedrock: bedrock };
  if (dogum) govde.birthDate = dogum;
  // Kurulum alanları tamamlandıysa hesap artık "kurulmuş" sayılır.
  if (dogum && (java || bedrock)) govde.setupCompleted = true;

  const data = await apiPost(`${API}/api/profile`, govde, { 'Authorization': `Bearer ${token}` }, 'PUT');
  if (data.error) { showToast(data.error); return; }
  if (data.success) {
    currentUser.language = language;
    currentUser.status = status;
    currentUser.minecraftJava = java;
    currentUser.minecraftBedrock = bedrock;
    if (dogum) currentUser.birthDate = dogum;
    if (typeof data.isChild === 'boolean') currentUser.isChild = data.isChild;
    if (typeof data.setupCompleted === 'boolean') currentUser.setupCompleted = data.setupCompleted;
    setLang(language);
    renderUI();
    showContent('status');
  } else alert(data.error || 'Hata');
}

function closeModal() {
  const modal = document.getElementById('modal');
  modal.classList.add('hidden');
  modal.classList.remove('auth-full');
  const body = document.getElementById('modalBody');
  if (body) body.innerHTML = '';
  if (typeof setActiveNav === 'function') setActiveNav(aktifBolum);
}
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('notificationsEnabled');
  token = null;
  currentUser = null;
  location.reload();
}
function setLang(lang) { currentLang = lang; localStorage.setItem('lang', lang); renderUI(); }
