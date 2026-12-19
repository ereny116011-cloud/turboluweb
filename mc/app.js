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
// Avatar adresi: sadece yerel yol veya http(s)/data:image kabul et.
function safeImageSrc(value) {
  const v = String(value || '').trim();
  if (!v) return DEFAULT_AVATAR;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(v)) return v;
  if (/^(https?:\/\/|\/|\.{0,2}\/)/i.test(v)) return v;
  return DEFAULT_AVATAR;
}
// Market ürününün adına göre dekoratif ikon seçer. Yalnızca sabit Font Awesome
// sınıf adları döner; ürün adı hiçbir zaman sınıfa gömülmez.
function urunIkonu(ad) {
  const n = String(ad || '').toLowerCase();
  if (/(kılıç|kilic|sword|balta|bıçak|bicak|hançer|hancer)/.test(n)) return 'fa-khanda';
  if (/(zırh|zirh|armor|kalkan|shield|kask|miğfer|migfer)/.test(n)) return 'fa-shield-halved';
  if (/(vip|üyelik|uyelik|rank|rütbe|rutbe|premium|abone)/.test(n)) return 'fa-crown';
  if (/(elmas|diamond|gem|mücevher|mucevher|kristal)/.test(n)) return 'fa-gem';
  if (/(altın|altin|gold|para|puan|coin|jeton)/.test(n)) return 'fa-coins';
  if (/(kit|paket|sandık|sandik|kutu|box)/.test(n)) return 'fa-box-open';
  if (/(uçuş|ucus|fly|kanat|wing|ejder|dragon)/.test(n)) return 'fa-feather';
  if (/(ev|home|arsa|plot|bölge|bolge|şehir|sehir)/.test(n)) return 'fa-house';
  if (/(yiyecek|yemek|food|ekmek|elma|apple)/.test(n)) return 'fa-apple-whole';
  if (/(iksir|potion|büyü|buyu|enchant|tılsım|tilsim)/.test(n)) return 'fa-flask';
  return 'fa-cube';
}
const VAPID_PUBLIC_KEY = 'BD3kAyCW2OpZmM7SzNSEeANMtFNDXUiFP3ZDpgOfeRv78S3Igz4qOxZZubXBo1kXaj_9Q53lwKghx0PIIsRsaXk';
const DEFAULT_AVATAR = 'crpr.png';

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

// ========== TOAST BİLDİRİMİ ==========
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
let token = localStorage.getItem('token') || sessionStorage.getItem('token') || null;

/* "Beni hatırla" açıksa token 30 gün localStorage'da, kapalıysa yalnızca
   sekme ömrü boyunca sessionStorage'da tutulur. */
function tokenKaydet(yeniToken, hatirla = true) {
  token = yeniToken;
  try {
    if (hatirla) {
      localStorage.setItem('token', yeniToken);
      sessionStorage.removeItem('token');
    } else {
      sessionStorage.setItem('token', yeniToken);
      localStorage.removeItem('token');
    }
  } catch (_) { /* yoksay */ }
}
function tokenTemizle() {
  try {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
  } catch (_) { /* yoksay */ }
}
let statusInterval = null;
let aktifBolum = 'status';
let notificationPreferences;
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
window.buy = buy;
window.completeRequest = completeRequest;
window.rejectRequest = rejectRequest;
window.deleteAnnouncement = deleteAnnouncement;
window.deleteNews = deleteNews;
window.deleteCampaign = deleteCampaign;
window.deleteItem = deleteItem;
window.openAuthModal = openAuthModal;
window.openForgotPasswordModal = openForgotPasswordModal;
window.openManageModal = openManageModal;
window.closeModal = closeModal;
window.logout = logout;
window.requestNotificationPermission = requestNotificationPermission;
window.toggleTheme = toggleTheme;
window.submitAdmin = submitAdmin;

// ========== ORTAK METİN YARDIMCILARI ==========
const DURUM_ETIKET = { pending: 'Bekliyor', completed: 'Tamamlandı', rejected: 'Reddedildi', approved: 'Onaylandı' };

// Talep durumunu hem okunur metne hem de renk sınıfına çevirir.
function durumBilgi(status) {
  const anahtar = String(status || '').toLowerCase();
  return {
    etiket: DURUM_ETIKET[anahtar] || (status ? String(status) : '—'),
    sinif: DURUM_ETIKET[anahtar] ? 'is-' + anahtar : ''
  };
}

function tarihMetni(value) {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function tarihSaatMetni(value) {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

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

// ========== IP ==========
const SUNUCU_ADRESI = 'turbolu.mcsh.gg';
const ALTERNATIF_ADRES = '51.195.5.85:10558';
const DURUM_URL = 'https://api.mcstatus.io/v2/status/java/' + encodeURIComponent(SUNUCU_ADRESI);

async function kopyalaIP() {
  try {
    await navigator.clipboard.writeText(SUNUCU_ADRESI);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = SUNUCU_ADRESI;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
  showToast('Sunucu adresi kopyalandı');
  const bilgi = document.getElementById('alt-ip-info');
  if (bilgi) bilgi.textContent = 'Panoya kopyalandı. Açmazsa alternatif adresi dene.';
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
    showToast('Tarayıcın bildirimleri desteklemiyor.'); return null;
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') { showToast('Bildirim izni verilmedi.'); return null; }
  const registration = await navigator.serviceWorker.register('/mc/sw.js');
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: await urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
  });
  const subData = subscription.toJSON();
  await fetch(`${API}/api/notification/subscribe`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: subData, preferences: notificationPreferences, isAdmin: currentUser?.isAdmin || false })
  });
  return subscription;
}
async function requestNotificationPermission() {
  if (!token) return showToast('Bildirimler için önce giriş yapmalısın.');
  const result = await subscribeToPush();
  if (result) { localStorage.setItem('notificationsEnabled', 'true'); showToast('Bildirimler açıldı'); }
}

// ========== BAŞLAT ==========
document.addEventListener('DOMContentLoaded', async () => {
  initTheme();

  const footerYil = document.getElementById('footerYear');
  if (footerYil) footerYil.textContent = String(new Date().getFullYear());

  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('/mc/sw.js'); } catch (e) {}
  }

  // Profil önce yüklenir: içerik (çocuk hediyeleri, kurulum uyarısı) doğru
  // bilgiyle çizilsin.
  if (token) {
    try {
      const res = await fetch(`${API}/api/profile`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      currentUser = data;
    } catch (e) { logout(); }
  }

  try {
    const res = await fetch(`${API}/api/country`);
    const { tr } = await res.json();
    if (!localStorage.getItem('lang')) setLang(tr ? 'tr' : 'en'); else setLang(currentLang);
  } catch { setLang(currentLang); }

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

// Profil bilgilerini sunucudan yeniler (yaş, Minecraft adları, kurulum durumu).
async function profilYenile() {
  if (!token) return null;
  try {
    const res = await fetch(`${API}/api/profile`, { headers: { 'Authorization': `Bearer ${token}` } });
    const data = await res.json();
    if (data.error) return null;
    currentUser = data;
    return currentUser;
  } catch (e) { return null; }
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
      // Mobilde yatay kaydırılan menüde etkin sekme görünür kalsın.
      if (typeof btn.scrollIntoView === 'function') {
        btn.scrollIntoView({ inline: 'center', block: 'nearest' });
      }
    } else {
      btn.removeAttribute('aria-current');
    }
  });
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
      <button class="icon-btn is-danger" onclick="logout()" title="Çıkış yap" aria-label="Çıkış yap"><i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i></button>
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
  if (section !== 'status') content.innerHTML = '<div class="page narrow"><div class="panel"><p class="empty-note">Yükleniyor…</p></div></div>';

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

// Yönetim işlerini üst çubuğu doldurmadan tek menüde toplar.
function openManageModal() {
  const modal = document.getElementById('modal');
  const body = document.getElementById('modalBody');
  if (!modal || !body) return;
  modal.classList.remove('auth-full');
  body.innerHTML = `
    <div class="menu-panel">
      <div class="menu-head">
        <h3>Yönetim</h3>
        <button class="icon-btn" type="button" onclick="closeModal()" aria-label="Kapat"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
      </div>
      <p class="menu-sub">İçerik ve talepleri buradan yönet.</p>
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

// ========== SAYFALAR ==========
async function renderStatus() {
  const content = document.getElementById('content');
  content.innerHTML = `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Java Edition · Survival</p>
        <h1>Sakin bir dünya, <em>sağlam</em> bir topluluk.</h1>
        <p class="hero-lead">TurboluMC, Java Edition üzerinde kesintisiz oynanan bir survival sunucusu. Adresi kopyala, oyuna gir; gerisi kendiliğinden gelir.</p>
        <p class="hero-tags" aria-label="Sunucu özellikleri">
          <span class="hero-tag"><i class="fa-solid fa-leaf" aria-hidden="true"></i> Survival</span>
          <span class="hero-tag"><i class="fa-solid fa-gamepad" aria-hidden="true"></i> Java Edition</span>
          <span class="hero-tag"><i class="fa-solid fa-language" aria-hidden="true"></i> Türkçe topluluk</span>
        </p>
        <div class="connect">
          <p class="connect-label">Sunucu adresi</p>
          <div class="connect-row">
            <code class="connect-address">${SUNUCU_ADRESI}</code>
            <button class="copy-btn" type="button" onclick="kopyalaIP()"><i class="fa-regular fa-copy" aria-hidden="true"></i> Kopyala</button>
          </div>
          <p class="connect-note">Açılmazsa alternatif adres: <code>${ALTERNATIF_ADRES}</code></p>
          <p class="connect-feedback" id="alt-ip-info" role="status" aria-live="polite"></p>
        </div>
        <details class="howto">
          <summary>Nasıl bağlanırım?</summary>
          <ol>
            <li>Minecraft Java Edition'ı aç, <b>Çok Oyunculu</b> bölümüne geç.</li>
            <li><b>Sunucu Ekle</b>'ye tıkla ve adres alanına yukarıdaki adresi yapıştır.</li>
            <li>Listeden sunucuyu seçip <b>Katıl</b>'a bas. İlk girişte kaynak paketi indirilebilir.</li>
          </ol>
        </details>
      </div>
      <aside class="server-card" aria-label="Sunucu durumu">
        <div class="server-head">
          <span class="server-state is-loading" id="online-durum"><i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> Kontrol ediliyor</span>
          <button class="icon-btn server-refresh" type="button" onclick="updateStatus()" title="Durumu yenile" aria-label="Sunucu durumunu yenile"><i class="fa-solid fa-rotate" aria-hidden="true"></i></button>
        </div>
        <div class="server-players">
          <strong id="oyuncu-sayisi" aria-live="polite">— / —</strong>
          <span>oyuncu çevrimiçi</span>
        </div>
        <div class="player-bar" role="presentation"><span id="oyuncu-bar"></span></div>
        <div class="server-player-list" id="oyuncu-listesi" hidden aria-live="polite"></div>
        <div class="server-foot">
          <div class="server-row">
            <span><i class="fa-solid fa-code-branch" aria-hidden="true"></i> Sürüm</span>
            <b id="sunucu-surum">—</b>
          </div>
          <div class="server-row">
            <span><i class="fa-solid fa-server" aria-hidden="true"></i> Altyapı</span>
            <b>MCServerHost</b>
          </div>
          <div class="server-row">
            <span><i class="fa-regular fa-clock" aria-hidden="true"></i> Son kontrol</span>
            <b id="sunucu-guncelleme">—</b>
          </div>
        </div>
      </aside>
    </section>

    <section class="notes-strip" aria-label="Sunucu hakkında">
      <div class="note-item">
        <i class="fa-solid fa-gauge-high" aria-hidden="true"></i>
        <div><h3>Akıcı performans</h3><p>Donma ve lag olmadan, günlük yedeklerle oyna.</p></div>
      </div>
      <div class="note-item">
        <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
        <div><h3>Adil oyun</h3><p>Hileye ve haksız avantaja sıfır tolerans.</p></div>
      </div>
      <div class="note-item">
        <i class="fa-solid fa-users" aria-hidden="true"></i>
        <div><h3>Dost topluluk</h3><p>Türkçe oyuncular, etkinlikler ve ilgili yönetim.</p></div>
      </div>
    </section>

    <section class="section" id="duyuruBolumu">
      <div class="section-head">
        <div>
          <h2>Duyurular</h2>
          <p class="section-sub">Sunucudan son gelişmeler</p>
        </div>
        <button class="section-link" type="button" onclick="showContent('announcements')">Tümünü gör <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
      </div>
      <div class="panel" id="sonDuyurular"><p class="empty-note">Duyurular yükleniyor…</p></div>
    </section>

    ${currentUser && currentUser.isChild ? `
    <section class="glass-card gifts-card" id="cocuk-hediyeleri">
      <div class="section-head">
        <div><h2>Sana özel hediyeler</h2><p class="section-sub">Yaşına göre hazırlanan küçük sürprizler</p></div>
        <i class="fa-solid fa-gift section-icon" aria-hidden="true"></i>
      </div>
      <div id="cocukHediyeListesi"><p class="empty-note">Hediyeler yükleniyor…</p></div>
    </section>` : ''}
  `;
  updateStatus();
  if (statusInterval) clearInterval(statusInterval);
  statusInterval = setInterval(updateStatus, 15000);
  sonDuyurularYukle();
  cocukHediyeleriYukle();
}

// mcstatus.io ve mcsrvstat yanıtlarını tek biçime indirger.
function durumBilgisi(ham) {
  if (!ham || typeof ham.online !== 'boolean') return null;
  const oyuncular = ham.players || {};
  let surum = '';
  if (ham.version && typeof ham.version === 'object') {
    surum = ham.version.name_clean || ham.version.name_raw || '';
  } else if (typeof ham.version === 'string') {
    surum = ham.version;
  }
  const ornek = Array.isArray(oyuncular.list) ? oyuncular.list : [];
  const sample = ornek.map((o) => {
    if (!o) return '';
    const ad = o.name_clean || o.name || '';
    return ad ? String(ad) : '';
  }).filter(Boolean).slice(0, 12);

  return {
    online: ham.online,
    players: {
      online: Number(oyuncular.online) || 0,
      max: Number(oyuncular.max) || 0,
      sample
    },
    version: surum
  };
}

async function updateStatus() {
  const durumEl = document.getElementById('online-durum');
  const oyuncuEl = document.getElementById('oyuncu-sayisi');
  const surumEl = document.getElementById('sunucu-surum');
  const barEl = document.getElementById('oyuncu-bar');
  const guncellemeEl = document.getElementById('sunucu-guncelleme');
  const listeEl = document.getElementById('oyuncu-listesi');
  if (!durumEl) return;

  // Sunucu oyuncu adlarını paylaşıyorsa kısa bir çip listesi göster.
  const oyuncuListesiYaz = (adlar) => {
    if (!listeEl) return;
    if (!Array.isArray(adlar) || adlar.length === 0) {
      listeEl.hidden = true;
      listeEl.textContent = '';
      return;
    }
    listeEl.innerHTML = adlar.map((ad) => `<span class="server-player">${esc(String(ad))}</span>`).join('');
    listeEl.hidden = false;
  };

  const durumYaz = (sinif, metin) => {
    durumEl.className = 'server-state ' + sinif;
    durumEl.innerHTML = '<i class="fa-solid fa-circle" aria-hidden="true"></i> ' + metin;
  };
  const zamanYaz = () => {
    if (!guncellemeEl) return;
    guncellemeEl.textContent = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };
  // Durum servisi bazen "• Offline" gibi bir sürüm metni döndürür; bunu gösterme.
  const surumYaz = (deger) => {
    if (!surumEl) return;
    const temiz = String(deger || '').replace(/^[•\s]+/, '').trim();
    surumEl.textContent = temiz && /\d/.test(temiz) && !/offline|çevrimdışı/i.test(temiz) ? temiz : '—';
  };

  let timeoutId;
  try {
    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(DURUM_URL, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) throw new Error('Sunucu durumu alınamadı');
    const data = durumBilgisi(await res.json());
    if (!data) throw new Error('Sunucu durumu geçersiz');

    if (data.online) {
      durumYaz('is-online', 'Çevrimiçi');
      const online = data.players?.online || 0;
      const max = data.players?.max || '—';
      if (oyuncuEl) oyuncuEl.textContent = `${online} / ${max}`;
      surumYaz(data.version);
      if (barEl) barEl.style.width = (typeof max === 'number' && max > 0 ? Math.min(100, (online / max) * 100) : 0) + '%';
      oyuncuListesiYaz(data.players?.sample || []);
    } else {
      durumYaz('is-offline', 'Çevrimdışı');
      if (oyuncuEl) oyuncuEl.textContent = '— / —';
      surumYaz('');
      if (barEl) barEl.style.width = '0%';
      oyuncuListesiYaz([]);
    }
  } catch (e) {
    durumYaz('is-offline', 'Durum alınamıyor');
    if (oyuncuEl) oyuncuEl.textContent = '— / —';
    surumYaz('');
    if (barEl) barEl.style.width = '0%';
    oyuncuListesiYaz([]);
  } finally {
    clearTimeout(timeoutId);
    zamanYaz();
  }
}

// Ana sayfada son iki duyuruyu gösterir; içerik gelmezse bölüm sessiz kalır.
async function sonDuyurularYukle() {
  const hedef = document.getElementById('sonDuyurular');
  if (!hedef) return;
  const fetched = await apiGet(`${API}/api/announcements`);
  const liste = Array.isArray(fetched) ? fetched.slice(0, 2) : [];
  if (!liste.length) {
    hedef.innerHTML = '<p class="empty-note">Yeni bir duyuru yok. Sunucudaki gelişmeler burada görünecek.</p>';
    return;
  }
  hedef.innerHTML = liste.map(a => `
    <article class="feed-item">
      <time class="feed-date">${esc(tarihMetni(a.date))}</time>
      <div class="feed-body">
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.content)}</p>
      </div>
    </article>`).join('');
}

// Çocuk hesaplarına özel hediyeler.
async function cocukHediyeleriYukle() {
  const hedef = document.getElementById('cocukHediyeListesi');
  if (!hedef) return;
  const gifts = await apiGet(`${API}/api/child-gifts?platform=java`) || [];
  if (!Array.isArray(gifts) || gifts.length === 0) {
    hedef.innerHTML = '<p class="empty-note">Şimdilik yeni bir hediye yok. Seni bekleyen sürprizler olabilir.</p>';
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
  const fetched = await apiGet(`${API}/api/items`);
  const list = Array.isArray(fetched) ? fetched : [];
  const bakiye = currentUser ? Number(currentUser.balance) || 0 : 0;
  content.innerHTML = `
    <div class="page">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-store" aria-hidden="true"></i></span>
          <div>
            <h1>Market</h1>
            <p>Puanlarınla sunucu içi ayrıcalıklar al</p>
          </div>
        </div>
        <div class="page-actions">
          ${currentUser ? `<span class="balance-chip"><i class="fa-solid fa-coins" aria-hidden="true"></i> ${esc(bakiye)} puan</span>
            <button class="btn-quiet" type="button" onclick="showContent('inventory')"><i class="fa-solid fa-box" aria-hidden="true"></i> Taleplerim</button>` : ''}
        </div>
      </header>
      ${list.length ? `<div class="item-grid">${list.map(i => {
        const fiyat = Number(i.price) || 0;
        const eksik = currentUser && fiyat > bakiye ? fiyat - bakiye : 0;
        return `
        <article class="item-card">
          <div class="item-card-top">
            <span class="item-icon"><i class="fa-solid ${urunIkonu(i.name)}" aria-hidden="true"></i></span>
            <span class="item-price"><i class="fa-solid fa-coins" aria-hidden="true"></i> ${esc(fiyat)} puan</span>
          </div>
          <div>
            <h3>${esc(i.name)}</h3>
            ${eksik ? `<p class="item-missing">${esc(eksik)} puan daha gerekiyor</p>` : ''}
          </div>
          <button type="button" class="btn-quiet is-accent" onclick="buy('${safeId(i.id)}')"${eksik ? ' disabled' : ''}>
            <i class="fa-solid fa-cart-plus" aria-hidden="true"></i> ${currentUser ? 'Satın al' : 'Giriş yap ve al'}
          </button>
        </article>`; }).join('')}</div>`
        : '<div class="panel"><p class="empty-note">Market şu an biraz sakin. Yeni ürünler eklendiğinde burada görebilirsin.</p></div>'}
    </div>`;
}
async function buy(itemId) {
  if (!token) { showToast('Satın almak için giriş yapmalısın.'); return; }
  const data = await apiPost(`${API}/api/buy`, { itemId }, { 'Authorization': `Bearer ${token}` });
  if (data.error) { showToast(data.error); return; }
  showToast('Talep alındı. Yönetim onaylayınca hesabına eklenir.');
  currentUser.balance = data.new_balance;
  renderShop();
}

async function renderInventory() {
  const content = document.getElementById('content');
  if (!currentUser) { renderStatus(); return; }
  const list = await apiGet(`${API}/api/inventory`, { 'Authorization': `Bearer ${token}` }) || [];
  const kayitlar = Array.isArray(list) ? list : [];
  content.innerHTML = `
    <div class="page narrow">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-box" aria-hidden="true"></i></span>
          <div>
            <h1>Taleplerim</h1>
            <p>Marketten aldıklarının durumu</p>
          </div>
        </div>
        <div class="page-actions">
          <span class="status-badge">${kayitlar.length} talep</span>
          <button class="btn-quiet" type="button" onclick="showContent('shop')"><i class="fa-solid fa-store" aria-hidden="true"></i> Markete git</button>
        </div>
      </header>
      <div class="panel">
        ${kayitlar.length ? `<div class="list">${kayitlar.map(r => {
          const d = durumBilgi(r.status);
          return `
          <div class="inventory-item">
            <div class="inventory-item-info"><b>${esc(r.item)}</b><small>${esc(tarihSaatMetni(r.date))} · ${esc(r.price)} puan</small></div>
            <span class="status-badge ${d.sinif}">${esc(d.etiket)}</span>
          </div>`; }).join('')}</div>`
          : '<p class="empty-note">Henüz bir isteğin yok. Marketten beğendiğin bir şeyi seçince burada takip edebilirsin.</p>'}
      </div>
    </div>`;
}

async function renderRequests() {
  if (!currentUser?.isAdmin) return;
  const content = document.getElementById('content');
  const list = await apiGet(`${API}/api/admin/requests`, { 'Authorization': `Bearer ${token}` }) || [];
  const kayitlar = Array.isArray(list) ? list : [];
  const bekleyen = kayitlar.filter(r => r.status === 'pending').length;
  content.innerHTML = `
    <div class="page narrow">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-clipboard-list" aria-hidden="true"></i></span>
          <div>
            <h1>Talepler</h1>
            <p>Bekleyen market talepleri</p>
          </div>
        </div>
        <div class="page-actions">
          <span class="status-badge ${bekleyen ? 'is-pending' : ''}">${bekleyen ? bekleyen + ' bekliyor' : 'Bekleyen yok'}</span>
        </div>
      </header>
      <div class="panel">
        ${kayitlar.length ? `<div class="list">${kayitlar.map(r => {
          const d = durumBilgi(r.status);
          return `
          <div class="request-item">
            <div class="request-item-info">
              <b>${esc(r.user)}</b>
              <small>${esc(r.item)} · ${esc(r.price)} puan · ${esc(tarihSaatMetni(r.date))}</small>
            </div>
            <div class="request-item-actions">
              ${r.status === 'pending'
                ? `<button type="button" class="btn-quiet is-accent" onclick="completeRequest('${safeId(r.id)}')"><i class="fa-solid fa-check" aria-hidden="true"></i> Onayla</button>
                   <button type="button" class="btn-quiet is-danger" onclick="rejectRequest('${safeId(r.id)}')"><i class="fa-solid fa-xmark" aria-hidden="true"></i> Reddet</button>`
                : `<span class="status-badge ${d.sinif}">${esc(d.etiket)}</span>`}
            </div>
          </div>`; }).join('')}</div>`
          : '<p class="empty-note">Şimdilik bekleyen bir talep yok. Yeni istekler gelince burada görünecek.</p>'}
      </div>
    </div>`;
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
  content.innerHTML = '<div class="page narrow"><div class="panel"><p class="empty-note">Yükleniyor…</p></div></div>';
  const announcements = await apiGet(`${API}/api/announcements`) || [];
  const liste = Array.isArray(announcements) ? announcements : [];
  content.innerHTML = `
    <div class="page narrow">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-bullhorn" aria-hidden="true"></i></span>
          <div>
            <h1>Duyurular</h1>
            <p>Sunucudan son gelişmeler</p>
          </div>
        </div>
        <div class="page-actions"><span class="status-badge">${liste.length} duyuru</span></div>
      </header>
      <div class="panel">
        ${liste.length ? liste.map(a => `
          <article class="feed-item">
            <time class="feed-date">${esc(tarihMetni(a.date))}</time>
            <div class="feed-body"><h3>${esc(a.title)}</h3><p>${esc(a.content)}</p></div>
          </article>`).join('')
          : '<p class="empty-note">Yeni bir duyurumuz olduğunda burada paylaşacağız. Şimdilik keyfine bak.</p>'}
      </div>
    </div>`;
}

async function renderNews() {
  const content = document.getElementById('content');
  content.innerHTML = '<div class="page narrow"><div class="panel"><p class="empty-note">Yükleniyor…</p></div></div>';
  const news = await apiGet(`${API}/api/news`) || [];
  const liste = Array.isArray(news) ? news : [];
  content.innerHTML = `
    <div class="page narrow">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-newspaper" aria-hidden="true"></i></span>
          <div>
            <h1>Haberler</h1>
            <p>Sunucu ve topluluk haberleri</p>
          </div>
        </div>
        <div class="page-actions"><span class="status-badge">${liste.length} haber</span></div>
      </header>
      <div class="panel">
        ${liste.length ? liste.map(n => `
          <article class="feed-item">
            <time class="feed-date">${esc(tarihMetni(n.date))}</time>
            <div class="feed-body"><h3>${esc(n.title)}</h3><p>${esc(n.content)}</p></div>
          </article>`).join('')
          : '<p class="empty-note">Şu an paylaşacak yeni bir gelişme yok. Yeni haberler burada olacak.</p>'}
      </div>
    </div>`;
}

async function renderManageAnnouncements() {
  if (!currentUser?.isAdmin) return;
  const content = document.getElementById('content');
  const announcements = await apiGet(`${API}/api/announcements`) || [];
  const liste = Array.isArray(announcements) ? announcements : [];
  content.innerHTML = `
    <div class="page narrow">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-bullhorn" aria-hidden="true"></i></span>
          <div>
            <h1>Duyuru Yönet</h1>
            <p>${liste.length} duyuru yayında</p>
          </div>
        </div>
        <div class="page-actions">
          <button type="button" class="btn-quiet is-accent" onclick="showContent('addAnnouncement')"><i class="fa-solid fa-plus" aria-hidden="true"></i> Yeni duyuru</button>
        </div>
      </header>
      <div class="panel">
        ${liste.length ? `<div class="list">${liste.map(a => `
          <div class="manage-item">
            <div class="manage-item-info"><b>${esc(a.title)}</b><small>${esc(tarihMetni(a.date))}</small></div>
            <button type="button" class="icon-btn is-danger" title="Sil" aria-label="Duyuruyu sil" onclick="deleteAnnouncement('${safeId(a.id)}')"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
          </div>`).join('')}</div>`
          : '<p class="empty-note">Henüz yayınlanmış bir duyuru yok. Yeni bir duyuru ekleyerek başla.</p>'}
      </div>
    </div>`;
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
  const liste = Array.isArray(news) ? news : [];
  content.innerHTML = `
    <div class="page narrow">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-newspaper" aria-hidden="true"></i></span>
          <div>
            <h1>Haber Yönet</h1>
            <p>${liste.length} haber yayında</p>
          </div>
        </div>
        <div class="page-actions">
          <button type="button" class="btn-quiet is-accent" onclick="showContent('addNews')"><i class="fa-solid fa-plus" aria-hidden="true"></i> Yeni haber</button>
        </div>
      </header>
      <div class="panel">
        ${liste.length ? `<div class="list">${liste.map(n => `
          <div class="manage-item">
            <div class="manage-item-info"><b>${esc(n.title)}</b><small>${esc(tarihMetni(n.date))}</small></div>
            <button type="button" class="icon-btn is-danger" title="Sil" aria-label="Haberi sil" onclick="deleteNews('${safeId(n.id)}')"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
          </div>`).join('')}</div>`
          : '<p class="empty-note">Şu an listede haber yok. İlk gelişmeyi ekleyerek başla.</p>'}
      </div>
    </div>`;
}
async function deleteNews(id) {
  if (!confirm('Bu haberi silmek istediğinize emin misiniz?')) return;
  await apiPost(`${API}/api/admin/news`, { id }, { 'Authorization': `Bearer ${token}` }, 'DELETE');
  renderManageNews();
}

async function renderManageItems() {
  if (!currentUser?.isAdmin) return;
  const content = document.getElementById('content');
  const items = await apiGet(`${API}/api/items`, { 'Authorization': `Bearer ${token}` }) || [];
  const liste = Array.isArray(items) ? items : [];
  content.innerHTML = `
    <div class="page narrow">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-store" aria-hidden="true"></i></span>
          <div>
            <h1>Ürün Yönet</h1>
            <p>${liste.length} ürün markette</p>
          </div>
        </div>
        <div class="page-actions">
          <button type="button" class="btn-quiet is-accent" onclick="showContent('addItem')"><i class="fa-solid fa-plus" aria-hidden="true"></i> Yeni ürün</button>
        </div>
      </header>
      <div class="panel">
        ${liste.length ? `<div class="list">${liste.map(i => `
          <div class="manage-item">
            <div class="manage-item-info"><b>${esc(i.name)}</b><small>${esc(i.price)} puan${i.command ? ' · ' + esc(i.command) : ''}</small></div>
            <button type="button" class="icon-btn is-danger" title="Sil" aria-label="Ürünü sil" onclick="deleteItem('${safeId(i.id)}')"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
          </div>`).join('')}</div>`
          : '<p class="empty-note">Market ürünü yok. Yeni bir ürün ekleyerek başla.</p>'}
      </div>
    </div>`;
}
async function deleteItem(id) {
  if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return;
  await apiPost(`${API}/api/admin/item`, { id }, { 'Authorization': `Bearer ${token}` }, 'DELETE');
  renderManageItems();
}

async function renderCampaigns() {
  const campaigns = await apiGet(`${API}/api/campaigns`) || [];
  const liste = Array.isArray(campaigns) ? campaigns : [];
  const now = Date.now();
  const aktif = liste.filter(c => !(c.endDate && new Date(c.endDate).getTime() < now)).length;
  document.getElementById('content').innerHTML = `
    <div class="page">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-tags" aria-hidden="true"></i></span>
          <div>
            <h1>Kampanyalar</h1>
            <p>Süreli etkinlikler ve ödüller</p>
          </div>
        </div>
        <div class="page-actions">
          <span class="status-badge is-completed">${aktif} aktif</span>
          <span class="status-badge">${liste.length} toplam</span>
        </div>
      </header>
      ${liste.length ? `<div class="campaign-grid">${liste.map(c => {
        const expired = c.endDate && new Date(c.endDate).getTime() < now;
        return `
        <article class="campaign-card${expired ? ' is-expired' : ''}">
          <div class="campaign-top">
            <h3>${esc(c.title)}</h3>
            ${c.reward ? `<span class="reward-pill"><i class="fa-solid fa-gift" aria-hidden="true"></i> ${esc(c.reward)}</span>` : ''}
          </div>
          <p>${esc(c.description)}</p>
          <div class="campaign-foot">
            <span><i class="fa-regular fa-calendar" aria-hidden="true"></i> ${esc(c.endDate ? 'Bitiş: ' + tarihMetni(c.endDate) : 'Süresiz')}</span>
            ${expired ? '<span class="status-badge is-rejected">Süresi doldu</span>' : '<span class="status-badge is-completed">Devam ediyor</span>'}
          </div>
        </article>`; }).join('')}</div>`
        : '<div class="panel"><p class="empty-note">Şu an aktif bir kampanya yok. Yeni fırsatlar olursa burada duyuracağız.</p></div>'}
    </div>`;
}

async function renderManageCampaigns() {
  if (!currentUser?.isAdmin) return;
  const campaigns = await apiGet(`${API}/api/campaigns`) || [];
  const liste = Array.isArray(campaigns) ? campaigns : [];
  const now = Date.now();
  document.getElementById('content').innerHTML = `
    <div class="page narrow">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-tags" aria-hidden="true"></i></span>
          <div>
            <h1>Kampanya Yönet</h1>
            <p>${liste.length} kampanya kayıtlı</p>
          </div>
        </div>
        <div class="page-actions">
          <button type="button" class="btn-quiet is-accent" onclick="showContent('addCampaign')"><i class="fa-solid fa-plus" aria-hidden="true"></i> Yeni kampanya</button>
        </div>
      </header>
      <div class="panel">
        ${liste.length ? `<div class="list">${liste.map(c => {
          const expired = c.endDate && new Date(c.endDate).getTime() < now;
          return `
          <div class="manage-item">
            <div class="manage-item-info">
              <b>${esc(c.title)}</b>
              <small>${esc(c.description)} · ${esc(c.reward || 'Ödül yok')} · ${esc(c.endDate ? tarihMetni(c.endDate) : 'Süresiz')}${expired ? ' · süresi doldu' : ''}</small>
            </div>
            <button type="button" class="icon-btn is-danger" title="Sil" aria-label="Kampanyayı sil" onclick="deleteCampaign('${safeId(c.id)}')"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
          </div>`; }).join('')}</div>`
          : '<p class="empty-note">Henüz kampanya yok. İlk kampanyayı ekleyerek başla.</p>'}
      </div>
    </div>`;
}
async function deleteCampaign(id) {
  if (!confirm('Emin misiniz?')) return;
  await apiPost(`${API}/api/admin/campaign`, { id }, { 'Authorization': `Bearer ${token}` }, 'DELETE');
  renderManageCampaigns();
}

function renderAdminForm(type) {
  const basliklar = {
    announcement: ['Duyuru Ekle', 'Yayınlandığında Duyurular bölümünde görünür.', 'manageAnnouncements'],
    campaign: ['Kampanya Ekle', 'Süreli bir etkinlik ve ödül tanımla.', 'manageCampaigns'],
    news: ['Haber Ekle', 'Yayınlandığında Haberler bölümünde görünür.', 'manageNews'],
    item: ['Ürün Ekle', 'Yeni ürün market listesine eklenir.', 'manageItems']
  };
  const [baslik, alt, geri] = basliklar[type] || basliklar.announcement;

  let alanlar = '';
  if (type === 'announcement') {
    alanlar = `
      <label class="field"><span>Başlık</span><input id="title" maxlength="120" placeholder="Örn. Kış etkinliği başlıyor"></label>
      <label class="field"><span>İçerik</span><textarea id="adminContent" placeholder="Oyunculara duyurmak istediğin metni yaz"></textarea></label>`;
  } else if (type === 'campaign') {
    alanlar = `
      <label class="field"><span>Başlık</span><input id="title" maxlength="120" placeholder="Örn. Hafta sonu XP kampanyası"></label>
      <label class="field"><span>Açıklama</span><input id="description" maxlength="240" placeholder="Kampanyanın koşullarını kısaca anlat"></label>
      <div class="field-row">
        <label class="field"><span>Ödül</span><input id="reward" maxlength="80" placeholder="Örn. 2x XP"></label>
        <label class="field"><span>Bitiş tarihi</span><input id="endDate" type="datetime-local"></label>
      </div>`;
  } else if (type === 'news') {
    alanlar = `
      <label class="field"><span>Başlık</span><input id="title" maxlength="120" placeholder="Örn. Yeni survival haritası yayında"></label>
      <label class="field"><span>İçerik</span><textarea id="adminContent" placeholder="Haber metnini yaz"></textarea></label>`;
  } else if (type === 'item') {
    alanlar = `
      <label class="field"><span>Ürün adı</span><input id="itemName" maxlength="80" placeholder="Örn. VIP Üyelik (30 gün)"></label>
      <div class="field-row">
        <label class="field"><span>Fiyat (puan)</span><input id="itemPrice" type="number" min="0" step="1" placeholder="250"></label>
        <label class="field"><span>Sunucu komutu</span><input id="itemCommand" placeholder="Örn. lp user %player% parent add vip"></label>
      </div>`;
  }

  document.getElementById('content').innerHTML = `
    <div class="glass-card form-card">
      <div class="form-head">
        <h2>${baslik}</h2>
        <p class="section-sub">${alt}</p>
      </div>
      <div class="admin-form">${alanlar}</div>
      <div class="form-actions">
        <button type="button" class="btn-quiet" onclick="showContent('${geri}')">Vazgeç</button>
        <button type="button" class="btn-green" onclick="submitAdmin('${type}')">Yayınla</button>
      </div>
    </div>`;
}

async function submitAdmin(type) {
  let endpoint, body;
  const hedef = { announcement: 'manageAnnouncements', news: 'manageNews', campaign: 'manageCampaigns', item: 'manageItems' }[type];
  if (type === 'announcement') { endpoint = 'announcement'; body = { title: document.getElementById('title').value, content: document.getElementById('adminContent').value }; }
  else if (type === 'news') { endpoint = 'news'; body = { title: document.getElementById('title').value, content: document.getElementById('adminContent').value }; }
  else if (type === 'campaign') { endpoint = 'campaign'; body = { title: document.getElementById('title').value, description: document.getElementById('description').value, reward: document.getElementById('reward').value, endDate: document.getElementById('endDate')?.value || null }; }
  else if (type === 'item') {
    endpoint = 'item';
    const price = Number(document.getElementById('itemPrice').value);
    if (!Number.isFinite(price) || price < 0) { showToast('Geçerli bir puan fiyatı gir.'); return; }
    body = { name: document.getElementById('itemName').value, price, command: document.getElementById('itemCommand').value };
  }
  if (!body || !String(body.title || body.name || '').trim()) {
    showToast('Başlık alanı boş bırakılamaz.');
    return;
  }
  const data = await apiPost(`${API}/api/admin/${endpoint}`, body, { 'Authorization': `Bearer ${token}` });
  if (data.error) { showToast(data.error); return; }
  showToast('Yayınlandı.');
  if (hedef) showContent(hedef);
}

function openAuthModal(mode) {
  const modal = document.getElementById('modal');
  const body = document.getElementById('modalBody');
  if (!modal || !body) {
    window.location.href = mode === 'register' ? '/kayit.html' : '/mc/giris.html';
    return;
  }
  const isRegister = mode === 'register';
  modal.classList.add('auth-full');
  body.innerHTML = `
    <div class="auth-page">
      <section class="auth-panel">
        <button class="auth-close" id="cancelModal" type="button" aria-label="Kapat">×</button>
        <a class="auth-brand" href="/">
          <img src="/mc/crpr.webp" alt="" width="34" height="34">
          <span>TurboluMC</span>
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
            ${isRegister ? '' : `<label class="remember-row"><input type="checkbox" id="authRemember" class="remember-switch" checked><span class="remember-track" aria-hidden="true"></span><span>Beni hatırla <small>30 gün açık kalsın</small></span></label>`}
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
  if (!modal || !body) {
    window.location.href = '/sifremi-unuttum.html';
    return;
  }
  modal.classList.add('auth-full');
  body.innerHTML = `
    <div class="auth-page">
      <section class="auth-panel">
        <button class="auth-close" id="cancelForgot" type="button" aria-label="Kapat">×</button>
        <a class="auth-brand" href="/">
          <img src="/mc/crpr.webp" alt="" width="34" height="34">
          <span>TurboluMC</span>
        </a>
        <div class="auth-form-wrap">
          <header class="auth-head">
            <p class="auth-kicker">Turbolu Studios</p>
            <h2 class="auth-title">Şifremi Unuttum</h2>
            <p>Hesabına kayıtlı e-postayı yaz, sana sıfırlama bağlantısı gönderelim.</p>
          </header>
          <div class="glass-card auth-card">
            <input id="forgotEmail" type="email" placeholder="E-posta adresiniz" autocomplete="email">
            <p id="forgotMsg" class="auth-error" role="status" aria-live="polite"></p>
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
    const msg = document.getElementById('forgotMsg');
    const email = emailEl.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (msg) msg.textContent = 'Geçerli bir e-posta adresi gir.';
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Gönderiliyor…';
    try {
      const res = await fetch(`${API}/api/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json().catch(() => ({}));
      if (data.error) {
        if (msg) msg.textContent = data.error;
        btn.disabled = false;
        btn.textContent = 'Gönder';
        return;
      }
      if (msg) msg.textContent = data.message || 'Sıfırlama bağlantısı gönderildi.';
      btn.textContent = 'Gönderildi';
    } catch (_) {
      if (msg) msg.textContent = 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.';
      btn.disabled = false;
      btn.textContent = 'Gönder';
    }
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

  try {
    const res = await fetch(`${API}/api/${mode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mode === 'register'
        ? { username, password, email, remember: true }
        : { username, password, remember: document.getElementById('authRemember')?.checked !== false })
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok || data.error) {
      hata(data.error || 'İşlem tamamlanamadı. Lütfen tekrar dene.');
      return;
    }

    tokenKaydet(data.token, mode === 'register' ||
      document.getElementById('authRemember')?.checked !== false);
    token = data.token;
    currentUser = { username: data.username, balance: data.balance, isAdmin: data.isAdmin };
    closeModal();
    await profilYenile();
    renderUI();
    showContent('status');
    // Yeni hesaplarda kurulum ekranı açılır.
    if (currentUser && currentUser.setupCompleted === false) hesapKurulumAc(currentUser);
  } catch (_) {
    hata('Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.');
  } finally {
    authBusy = false;
    if (submit && document.body.contains(submit)) {
      submit.disabled = false;
      submit.textContent = mode === 'register' ? 'Kaydol' : 'Giriş';
    }
  }
}

async function renderProfile() {
  const content = document.getElementById('content');
  if (!currentUser) { renderStatus(); return; }
  content.innerHTML = `
    <div class="page narrow">
      <header class="page-head">
        <div class="page-title">
          <span class="page-icon"><i class="fa-solid fa-user" aria-hidden="true"></i></span>
          <div>
            <h1>Profil</h1>
            <p>Hesap bilgileri ve güvenlik ayarları</p>
          </div>
        </div>
        <div class="page-actions">
          <span class="status-badge ${currentUser.isChild ? 'is-pending' : ''}">${currentUser.isChild ? 'Çocuk hesabı' : 'Standart hesap'}</span>
        </div>
      </header>
      <div class="glass-card profile-card">
      <div class="profile-header">
        <img src="${esc(safeImageSrc(currentUser.icon))}" class="profile-avatar" id="profileAvatar" loading="lazy" alt="Profil fotoğrafı">
        <div class="profile-id">
          <h2>${esc(currentUser.username)}</h2>
          <p>${currentUser.minecraftJava ? 'Java: ' + esc(currentUser.minecraftJava) : 'Minecraft adı henüz eklenmedi'}</p>
        </div>
        <button id="changeAvatarBtn" class="btn-quiet" type="button"><i class="fa-solid fa-camera" aria-hidden="true"></i> Avatarı değiştir</button>
        <input type="file" id="avatarUpload" accept="image/*" style="display:none">
      </div>

      <div class="profile-grid">
        <label class="field"><span>Dil</span>
          <select id="langSelect"><option value="tr">Türkçe</option><option value="en">English</option></select>
        </label>
        <label class="field"><span>Durum</span>
          <select id="statusSelect"><option value="Online">Çevrimiçi</option><option value="Offline">Çevrimdışı</option></select>
        </label>
        <label class="field"><span>Java Minecraft adın</span>
          <input id="minecraftJavaInput" type="text" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Örn. TurboluMC" value="${esc(currentUser.minecraftJava || '')}">
        </label>
        <label class="field"><span>Bedrock oyuncu adın</span>
          <input id="minecraftBedrockInput" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="Örn. TurboluMC" value="${esc(currentUser.minecraftBedrock || '')}">
        </label>
        <label class="field"><span>Doğum tarihi</span>
          <input id="birthDateInput" type="date" max="${bugunTarih()}">
        </label>
      </div>
      <p class="profile-note">${currentUser.isChild
        ? 'Çocuk hesabısın; sana özel hediyeler ana sayfada görünüyor.'
        : 'Doğum tarihi yalnızca yaşa göre hediye göstermek için kullanılır, başka oyunculara gösterilmez.'}</p>

      <div class="form-actions">
        <button id="setupAgainBtn" class="btn-quiet" type="button"><i class="fa-solid fa-sliders" aria-hidden="true"></i> Hesap kurulumunu güncelle</button>
        <button id="saveSettingsBtn" class="btn-green" type="button">Değişiklikleri kaydet</button>
      </div>

      <div class="divider"></div>

      <section class="security-section" aria-labelledby="sifreBaslik">
        <h3 id="sifreBaslik">Şifre değiştir</h3>
        <div class="profile-grid">
          <label class="field"><span>Mevcut şifre</span>
            <input id="oldPass" type="password" placeholder="Mevcut şifren" autocomplete="current-password">
          </label>
          <label class="field"><span>Yeni şifre</span>
            <input id="newPass" type="password" placeholder="Yeni şifren" autocomplete="new-password">
          </label>
        </div>
        <div class="form-actions end">
          <button id="changePassBtn" class="btn-quiet" type="button">Şifreyi güncelle</button>
        </div>
      </section>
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
    showToast('Yalnızca PNG, JPEG, WEBP veya GIF yükleyebilirsin.');
    event.target.value = '';
    return;
  }
  if (file.size > 2 * 1024 * 1024) return showToast('Dosya çok büyük. En fazla 2 MB olabilir.');
  const reader = new FileReader();
  reader.onload = async (e) => {
    const base64 = e.target.result;
    currentUser.icon = base64;
    await fetch(`${API}/api/profile`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: currentUser.language,
        status: currentUser.status,
        minecraftJava: currentUser.minecraftJava,
        minecraftBedrock: currentUser.minecraftBedrock,
        birthDate: currentUser.birthDate,
        icon: base64
      })
    });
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
  if (!oldPass || !newPass) return showToast('Mevcut ve yeni şifreyi doldur.');
  const res = await fetch(`${API}/api/password`, {
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ oldPassword: oldPass, newPassword: newPass })
  });
  const data = await res.json().catch(() => ({}));
  if (data.success) {
    /* Parola değişimi eski oturumları iptal eder; yeni token saklanır. */
    if (data.token) tokenKaydet(data.token, Boolean(localStorage.getItem('token')));
    showToast('Şifre güncellendi.');
    const o = document.getElementById('oldPass');
    const n = document.getElementById('newPass');
    if (o) o.value = '';
    if (n) n.value = '';
  } else {
    showToast(data.error || 'Şifre değiştirilemedi.');
  }
}

async function saveProfileSettings() {
  const language = document.getElementById('langSelect').value;
  const status = document.getElementById('statusSelect').value;
  const java = document.getElementById('minecraftJavaInput').value.trim();
  const bedrock = document.getElementById('minecraftBedrockInput').value.trim();
  const dogum = document.getElementById('birthDateInput').value;

  if (java && !/^[A-Za-z0-9_]{3,16}$/.test(java)) return showToast('Java adı 3-16 karakter olmalı (harf, rakam, alt çizgi).');
  if (bedrock && !/^[\p{L}\p{N} _.-]{2,20}$/u.test(bedrock)) return showToast('Bedrock adı 2-20 karakter olabilir.');
  if (dogum && dogum > bugunTarih()) return showToast('Doğum tarihi gelecekte olamaz.');

  const govde = { language, status, minecraftJava: java, minecraftBedrock: bedrock };
  if (dogum) govde.birthDate = dogum;
  // Kurulum alanları tamamlandıysa hesap artık "kurulmuş" sayılır.
  if (dogum && (java || bedrock)) govde.setupCompleted = true;

  const res = await fetch(`${API}/api/profile`, {
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(govde)
  });
  const data = await res.json();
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
    showToast('Değişiklikler kaydedildi.');
    showContent('status');
  } else showToast(data.error || 'Değişiklikler kaydedilemedi.');
}

function closeModal() {
  const modal = document.getElementById('modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('auth-full');
  const body = document.getElementById('modalBody');
  if (body) body.innerHTML = '';
}
function logout() {
  const eskiToken = token;
  tokenTemizle();
  localStorage.removeItem('notificationsEnabled');
  token = null;
  currentUser = null;
  /* Oturum sunucuda da iptal edilir; istek başarısız olsa bile çıkış yapılır. */
  const bitir = () => location.reload();
  if (eskiToken) {
    fetch(`${API}/api/logout`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${eskiToken}` },
      keepalive: true
    }).then(bitir, bitir);
    setTimeout(bitir, 1500);
  } else {
    bitir();
  }
}
function setLang(lang) { currentLang = lang; localStorage.setItem('lang', lang); renderUI(); }
