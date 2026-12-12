(function () {
  'use strict';

  const API = 'https://shrill-salad-a498.ereny116011.workers.dev';
  const GATEWAY = window.TURBOLU_GATEWAY_URL || API;
  const RELEASES_ENABLED = window.TURBOLU_RELEASES_ENABLED === true;
  const token = () => {
    try {
      return localStorage.getItem('token') || sessionStorage.getItem('token') || '';
    } catch (_) { return ''; }
  };
  const tokenKaydet = (yeniToken, hatirla) => {
    try {
      if (hatirla) {
        localStorage.setItem('token', yeniToken);
        sessionStorage.removeItem('token');
      } else {
        sessionStorage.setItem('token', yeniToken);
        tokenTemizle();
      }
    } catch (_) { /* yoksay */ }
  };
  const tokenTemizle = () => {
    try {
      tokenTemizle();
      sessionStorage.removeItem('token');
    } catch (_) { /* yoksay */ }
  };
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/site-account.css?v=10';
  document.head.appendChild(style);

  const authStyle = document.createElement('link');
  authStyle.rel = 'stylesheet';
  authStyle.href = '/auth.css?v=9';
  document.head.appendChild(authStyle);

  if (!window.TurboluAuthVisual) {
    const visual = document.createElement('script');
    visual.src = '/auth-visual.js?v=7';
    document.head.appendChild(visual);
  }

  const widget = document.createElement('aside');
  widget.className = 'site-account';
  widget.setAttribute('aria-label', 'Hesap');
  const accountHost = document.querySelector('.site-header .header-inner') ||
    document.querySelector('.navbar') || document.querySelector('.app-header .header-inner');
  (accountHost || document.body).appendChild(widget);
  if (document.querySelector('#userArea') || location.pathname.startsWith('/panel/')) {
    widget.hidden = true;
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'site-account-dialog auth-modal';
  dialog.setAttribute('aria-labelledby', 'site-account-title');
  dialog.innerHTML = `
    <form method="dialog" class="site-account-close-form"><button class="site-account-close" aria-label="Kapat">×</button></form>
    <div class="auth-page">
      <section class="auth-panel">
        <a class="auth-brand" href="/">
          <img src="/mc/crpr.webp" alt="" width="34" height="34">
          <span>Turbolu Studios</span>
        </a>
        <div class="auth-form-wrap">
          <header class="auth-head">
            <p class="auth-kicker">Turbolu Hesabı</p>
            <h2 id="site-account-title">Turbolu hesabına giriş yap</h2>
            <p class="site-account-hint">MC, Bedrock ve Turbolu Studios hesabınla devam et.</p>
          </header>
          <div class="glass-card auth-card">
            <form id="site-account-form">
              <label for="site-account-username">Kullanıcı adı</label>
              <input id="site-account-username" name="username" autocomplete="username"
                     maxlength="20" minlength="3" autocapitalize="none" autocorrect="off" spellcheck="false" required>
              <label for="site-account-email" class="site-account-email-label" hidden>E-posta</label>
              <input id="site-account-email" name="email" type="email" autocomplete="email"
                     inputmode="email" autocapitalize="none" spellcheck="false" hidden>
              <label for="site-account-password">Parola</label>
              <input id="site-account-password" name="password" type="password" autocomplete="current-password" required>
              <label class="remember-row" id="site-account-remember-row"><input type="checkbox" id="site-account-remember" class="remember-switch" checked><span class="remember-track" aria-hidden="true"></span><span>Beni hatırla <small>30 gün açık kalsın</small></span></label>
              <p class="site-account-error" role="status" aria-live="polite"></p>
              <button class="site-account-submit" type="submit">Giriş yap</button>
            </form>
            <div data-oauth-mount></div>
            <p class="auth-links"><button type="button" class="site-account-switch">Hesabın yok mu? Kaydol</button></p>
            <p class="auth-links"><a class="site-account-forgot" href="/sifremi-unuttum.html">Parolamı unuttum</a></p>
          </div>
        </div>
      </section>
      <aside class="auth-visual" aria-hidden="true">
        <canvas></canvas>
        <div class="auth-visual-copy">
          <p class="auth-visual-kicker">Turbolu Studios</p>
          <p>Java ve Bedrock sunucuları, tek hesap.</p>
        </div>
      </aside>
    </div>`;
  document.body.appendChild(dialog);

  function loadOAuth() {
    if (window.TurboluOAuth) { window.TurboluOAuth.mountAll(dialog); return; }
    const existing = document.querySelector('script[data-turbolu-oauth]');
    if (existing) return;
    const script = document.createElement('script');
    script.src = '/oauth.js?v=4';
    script.dataset.turboluOauth = '1';
    script.onload = () => { if (window.TurboluOAuth) window.TurboluOAuth.mountAll(dialog); };
    document.head.appendChild(script);
  }
  loadOAuth();

  /* ------------------------------------------------------------------ */
  /* Hesap kurulumu: Minecraft adları + doğum tarihi                    */
  /* ------------------------------------------------------------------ */

  const setupDialog = document.createElement('dialog');
  setupDialog.className = 'site-account-dialog auth-modal';
  setupDialog.setAttribute('aria-labelledby', 'site-setup-title');
  setupDialog.innerHTML = `
    <form method="dialog" class="site-account-close-form"><button class="site-account-close" aria-label="Kapat">×</button></form>
    <div class="auth-page">
      <section class="auth-panel">
        <a class="auth-brand" href="/">
          <img src="/mc/crpr.webp" alt="" width="34" height="34">
          <span>Turbolu Studios</span>
        </a>
        <div class="auth-form-wrap">
          <header class="auth-head">
            <p class="auth-kicker">Turbolu Hesabı</p>
            <h2 id="site-setup-title" class="auth-title">Hesabını tamamla</h2>
            <p class="site-account-hint">Minecraft kullanıcı adlarını ve doğum tarihini gir. Doğum tarihin yalnızca yaşına göre hediye göstermek için kullanılır, kimseye gösterilmez.</p>
          </header>
          <div class="glass-card auth-card">
            <form id="site-setup-form" novalidate>
              <label for="site-setup-java">Java sürümü Minecraft adın</label>
              <input id="site-setup-java" name="minecraftJava" autocomplete="off" spellcheck="false"
                     maxlength="16" placeholder="Örn. TurboluMC">
              <label for="site-setup-bedrock">Bedrock sürümü oyuncu adın</label>
              <input id="site-setup-bedrock" name="minecraftBedrock" autocomplete="off" spellcheck="false"
                     maxlength="20" placeholder="Örn. TurboluMC">
              <label for="site-setup-birth">Doğum tarihi</label>
              <input id="site-setup-birth" name="birthDate" type="date" required>
              <p class="site-account-error" role="status" aria-live="polite"></p>
              <button type="submit" class="site-account-submit">Kaydet</button>
            </form>
            <p class="auth-links"><button type="button" class="site-account-switch" id="site-setup-skip">Şimdilik geç</button></p>
          </div>
        </div>
      </section>
      <aside class="auth-visual" aria-hidden="true">
        <canvas></canvas>
        <div class="auth-visual-copy">
          <p class="auth-visual-kicker">Turbolu Studios</p>
          <p>Adlarını tamamla, maceraya hemen başla.</p>
        </div>
      </aside>
    </div>`;
  document.body.appendChild(setupDialog);

  const JAVA_ADI = /^[A-Za-z0-9_]{3,16}$/;
  const BEDROCK_ADI = /^[\p{L}\p{N} _.-]{2,20}$/u;

  function bugun() {
    const simdi = new Date();
    const ay = String(simdi.getMonth() + 1).padStart(2, '0');
    const gun = String(simdi.getDate()).padStart(2, '0');
    return `${simdi.getFullYear()}-${ay}-${gun}`;
  }

  function setupAc(profil) {
    if (!token()) return;
    if (setupDialog.open) return;
    lastSetupProfile = profil || null;
    const form = setupDialog.querySelector('#site-setup-form');
    form.reset();
    setupDialog.querySelector('#site-setup-java').value = (profil && profil.minecraftJava) || '';
    setupDialog.querySelector('#site-setup-bedrock').value = (profil && profil.minecraftBedrock) || '';
    setupDialog.querySelector('#site-setup-birth').value = (profil && profil.birthDate) || '';
    setupDialog.querySelector('#site-setup-birth').max = bugun();
    setupDialog.querySelector('.site-account-error').textContent = '';
    setupDialog.showModal();
    setTimeout(() => setupDialog.querySelector('#site-setup-java').focus(), 60);
  }

  /* Kurulum tamamlanmamış hesaplar için ekranı aç.
     Kullanıcı "şimdilik geç" dediyse aynı hesap için bir daha zorlanmaz;
     profil sayfasından yeniden açılabilir. */
  function setupGerekliMi(profil) {
    if (!profil || profil.error) return;
    if (profil.setupCompleted !== false) return;
    const ad = String(profil.username || '');
    try {
      if (localStorage.getItem('turboluSetupSkipped') === ad) return;
    } catch (_) { /* yoksay */ }
    setupAc(profil);
  }

  setupDialog.querySelector('#site-setup-skip').addEventListener('click', () => {
    try {
      const prof = lastSetupProfile || currentUser;
      if (prof && prof.username) {
        localStorage.setItem('turboluSetupSkipped', prof.username);
      }
    } catch (_) { /* yoksay */ }
    setupDialog.close();
  });

  setupDialog.querySelector('#site-setup-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const hata = setupDialog.querySelector('.site-account-error');
    const gonder = setupDialog.querySelector('.site-account-submit');
    hata.textContent = '';

    const java = setupDialog.querySelector('#site-setup-java').value.trim();
    const bedrock = setupDialog.querySelector('#site-setup-bedrock').value.trim();
    const dogum = setupDialog.querySelector('#site-setup-birth').value;

    if (!java && !bedrock) { hata.textContent = 'En az bir Minecraft kullanıcı adı gerekli.'; return; }
    if (java && !JAVA_ADI.test(java)) { hata.textContent = 'Java adı 3-16 karakter olmalı (harf, rakam, alt çizgi).'; return; }
    if (bedrock && !BEDROCK_ADI.test(bedrock)) { hata.textContent = 'Bedrock adı 2-20 karakter olabilir.'; return; }
    if (!dogum) { hata.textContent = 'Doğum tarihini seç.'; return; }
    if (dogum > bugun()) { hata.textContent = 'Doğum tarihi gelecekte olamaz.'; return; }

    gonder.disabled = true;
    const eskiMetin = gonder.textContent;
    gonder.textContent = 'Kaydediliyor…';
    try {
      const response = await fetch(`${API}/api/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          minecraftJava: java,
          minecraftBedrock: bedrock,
          birthDate: dogum,
          setupCompleted: true
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.error) throw new Error(data.error || 'Kurulum kaydedilemedi.');
      setupDialog.close();
      try { localStorage.removeItem('turboluSetupSkipped'); } catch (_) { /* yoksay */ }
      window.dispatchEvent(new CustomEvent('turbolu:setup-complete', { detail: data }));
    } catch (err) {
      hata.textContent = err.message || 'Kurulum kaydedilemedi.';
      gonder.disabled = false;
      gonder.textContent = eskiMetin;
    }
  });

  /* ------------------------------------------------------------------ */
  /* Hesap ayarları: profil kapsülüne basınca açılır                    */
  /* ------------------------------------------------------------------ */

  const settingsDialog = document.createElement('dialog');
  settingsDialog.className = 'site-account-dialog site-settings-dialog';
  settingsDialog.setAttribute('aria-labelledby', 'site-settings-title');
  settingsDialog.innerHTML = `
    <form method="dialog" class="site-account-close-form"><button class="site-account-close" aria-label="Kapat">×</button></form>
    <header class="site-settings-head">
      <span class="site-settings-avatar"></span>
      <div class="site-settings-id">
        <p class="site-settings-kicker">Turbolu Hesabı</p>
        <h2 id="site-settings-title">Hesap ayarları</h2>
        <p class="site-settings-user"></p>
      </div>
    </header>
    <dl class="site-settings-list">
      <div><dt>E-posta</dt><dd data-field="email"></dd></div>
      <div><dt>Java adı</dt><dd data-field="java"></dd></div>
      <div><dt>Bedrock adı</dt><dd data-field="bedrock"></dd></div>
      <div><dt>Hesap türü</dt><dd data-field="kind"></dd></div>
    </dl>
    <div class="site-settings-actions">
      <a class="site-settings-link" href="/mc/">Oyuncu paneli</a>
      <button class="site-settings-logout" type="button">Çıkış yap</button>
    </div>
    <section class="site-settings-danger">
      <h3>Hesabı sil</h3>
      <p>Hesabın, sıralama puanların, market taleplerin ve sosyal giriş bağlantıların kalıcı olarak silinir. Bu işlem geri alınamaz.</p>
      <button class="site-settings-danger-open" type="button">Hesabımı sil</button>
      <div class="site-settings-confirm" hidden>
        <label for="site-settings-confirm-input">Onaylamak için kullanıcı adını yaz: <strong class="site-settings-confirm-name"></strong></label>
        <input id="site-settings-confirm-input" autocomplete="off" autocapitalize="none" spellcheck="false">
        <p class="site-account-error" role="status" aria-live="polite"></p>
        <button class="site-settings-delete" type="button">Hesabı kalıcı olarak sil</button>
      </div>
    </section>`;
  document.body.appendChild(settingsDialog);

  function sunucudaCikis() {
    const t = token();
    if (!t) return Promise.resolve();
    return fetch(API + '/api/logout', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + t },
      keepalive: true
    }).catch(function () { /* yoksay */ });
  }

  function ayarlariDoldur(profile) {
    const u = profile || {};
    const avatarHost = settingsDialog.querySelector('.site-settings-avatar');
    if (avatarHost) avatarHost.innerHTML = avatarMarkup(u);
    const yaz = (alan, deger) => {
      const el = settingsDialog.querySelector(`[data-field="${alan}"]`);
      if (el) el.textContent = deger;
    };
    yaz('email', u.email || 'Tanımlı değil');
    yaz('java', u.minecraftJava || 'Tanımlı değil');
    yaz('bedrock', u.minecraftBedrock || 'Tanımlı değil');
    yaz('kind', u.isAdmin ? 'Yönetici' : u.isChild ? 'Çocuk hesabı' : 'Standart hesap');
    const ad = settingsDialog.querySelector('.site-settings-user');
    if (ad) ad.textContent = u.username ? `@${u.username}` : '';
    settingsDialog.querySelector('.site-settings-confirm-name').textContent = u.username || '';

    // Silme onayı her açılışta sıfırlanır.
    settingsDialog.querySelector('.site-settings-confirm').hidden = true;
    settingsDialog.querySelector('.site-settings-danger-open').hidden = false;
    settingsDialog.querySelector('.site-settings-danger-open').disabled = false;
    const onayGirdi = settingsDialog.querySelector('#site-settings-confirm-input');
    onayGirdi.value = '';
    settingsDialog.querySelector('.site-settings-confirm .site-account-error').textContent = '';
    const silBtn = settingsDialog.querySelector('.site-settings-delete');
    silBtn.disabled = false;
    silBtn.textContent = 'Hesabı kalıcı olarak sil';
  }

  function ayarlariAc() {
    if (!currentUser) return;
    ayarlariDoldur(currentUser);
    if (!settingsDialog.open) settingsDialog.showModal();
  }

  settingsDialog.querySelector('.site-settings-danger-open').addEventListener('click', function () {
    settingsDialog.querySelector('.site-settings-confirm').hidden = false;
    this.hidden = true;
    settingsDialog.querySelector('#site-settings-confirm-input').focus();
  });

  settingsDialog.querySelector('.site-settings-logout').addEventListener('click', async function () {
    await sunucudaCikis();
    tokenTemizle();
    localStorage.removeItem('user');
    try { sessionStorage.removeItem('user'); } catch (_) { /* yoksay */ }
    localStorage.removeItem('turboluSetupSkipped');
    location.reload();
  });

  settingsDialog.querySelector('.site-settings-delete').addEventListener('click', async function () {
    if (!currentUser) return;
    const hata = settingsDialog.querySelector('.site-settings-confirm .site-account-error');
    const girdi = settingsDialog.querySelector('#site-settings-confirm-input');
    hata.textContent = '';
    if (girdi.value.trim().toLowerCase() !== String(currentUser.username || '').toLowerCase()) {
      hata.textContent = 'Kullanıcı adı eşleşmiyor.';
      return;
    }

    const btn = this;
    btn.disabled = true;
    btn.textContent = 'Siliniyor…';
    try {
      const response = await fetch(`${API}/api/account/delete`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirm: girdi.value.trim(),
          password: settingsDialog.querySelector('#site-settings-delete-password')?.value || ''
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.error) throw new Error(data.error || 'Hesap silinemedi.');
      tokenTemizle();
      localStorage.removeItem('user');
    try { sessionStorage.removeItem('user'); } catch (_) { /* yoksay */ }
      localStorage.removeItem('turboluSetupSkipped');
      settingsDialog.close();
      location.reload();
    } catch (err) {
      hata.textContent = err.message || 'Hesap silinemedi.';
      btn.disabled = false;
      btn.textContent = 'Hesabı kalıcı olarak sil';
    }
  });

  const releaseDialog = document.createElement('dialog');
  releaseDialog.className = 'site-release-dialog';
  releaseDialog.setAttribute('aria-labelledby', 'site-release-title');
  releaseDialog.innerHTML = `
    <button class="site-release-close" type="button" aria-label="Sürüm notunu kapat">×</button>
    <p class="site-release-kicker">TURBOLU TIKLA · YENİ SÜRÜM</p>
    <p class="site-release-version"></p>
    <h2 id="site-release-title"></h2>
    <div class="site-release-notes"></div>
    <button class="site-release-confirm" type="button">Anladım</button>`;
  document.body.appendChild(releaseDialog);

  let registerMode = false;
  let currentUser = null;
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);

  /* setupAc ile açılan kurulum dialogunda "şimdilik geç" tıklandığında
     kullanıcı adını bilmek için son açılan profili sakla. currentUser
     henüz çözülmemiş olabilir (MC/Bedrock dış çağrısı gibi). */
  let lastSetupProfile = null;

  async function getProfile() {
    if (!token()) return null;
    try {
      const response = await fetch(`${API}/api/profile`, { headers: { Authorization: `Bearer ${token()}` } });
      if (response.status === 401 || response.status === 403) {
        // Geçersiz/eski oturum: kullanıcıyı temizle ki giriş düğmeleri görünsün.
        tokenTemizle();
        localStorage.removeItem('user');
    try { sessionStorage.removeItem('user'); } catch (_) { /* yoksay */ }
        return null;
      }
      if (!response.ok) return null;
      return await response.json();
    } catch (_) { return null; }
  }

  function updateDialogMode() {
    dialog.querySelector('#site-account-title').textContent = registerMode ? 'Turbolu hesabı oluştur' : 'Turbolu hesabına giriş yap';
    dialog.querySelector('.site-account-submit').textContent = registerMode ? 'Kaydol' : 'Giriş yap';
    dialog.querySelector('.site-account-switch').textContent = registerMode ? 'Zaten hesabın var mı? Giriş yap' : 'Hesabın yok mu? Kaydol';
    dialog.querySelector('.site-account-email-label').hidden = !registerMode;
    dialog.querySelector('#site-account-email').hidden = !registerMode;
    dialog.querySelector('#site-account-email').required = registerMode;
    dialog.querySelector('#site-account-password').autocomplete = registerMode ? 'new-password' : 'current-password';
    const rememberRow = dialog.querySelector('#site-account-remember-row');
    if (rememberRow) rememberRow.hidden = registerMode;
  }

  function openDialog(mode) {
    registerMode = mode === 'register';
    const form = dialog.querySelector('#site-account-form');
    form.reset();
    dialog.querySelector('.site-account-error').textContent = '';
    dialog.querySelector('.site-account-submit').disabled = false;
    updateDialogMode();
    if (!dialog.open) dialog.showModal();
    setTimeout(() => dialog.querySelector('#site-account-username').focus(), 60);
  }

  /* Profil görseli: yalnızca küçük base64 görsel veya izinli sağlayıcı adresi. */
  function safeIconSrc(value) {
    const icon = String(value == null ? '' : value).trim();
    if (!icon) return '';
    if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(icon)) return icon;
    try {
      const parsed = new URL(icon);
      if (parsed.protocol !== 'https:') return '';
      const hosts = ['turboluweb.wasmer.app', 'shrill-salad-a498.ereny116011.workers.dev',
        'avatars.githubusercontent.com', 'lh3.googleusercontent.com', 'graph.microsoft.com'];
      return hosts.includes(parsed.hostname.toLowerCase()) ? parsed.href : '';
    } catch (_) {
      return '';
    }
  }

  function avatarMarkup(profile) {
    const icon = safeIconSrc(profile && profile.icon);
    if (icon) {
      return `<span class="site-account-avatar has-image"><img src="${esc(icon)}" alt="" width="26" height="26" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>`;
    }
    const initial = esc((String((profile && profile.username) || '').trim().charAt(0) || '?').toUpperCase());
    return `<span class="site-account-avatar" aria-hidden="true">${initial}</span>`;
  }

  function renderAccount(profile) {
    currentUser = profile || null;
    const username = profile && profile.username;
    widget.innerHTML = username
      ? `<button class="site-account-user" type="button" aria-haspopup="dialog" aria-label="Hesap ayarları">${avatarMarkup(profile)}<span class="site-account-name">${esc(username)}</span></button>${profile.isAdmin ? '<a class="site-account-admin" href="/panel/">Yönetim</a>' : ''}<button class="site-account-logout" type="button">Çıkış</button>`
      : '<button class="site-account-open" type="button" data-account-mode="login">Giriş yap</button><button class="site-account-open" type="button" data-account-mode="register">Kaydol</button>';
    const logout = widget.querySelector('.site-account-logout');
    if (logout) logout.addEventListener('click', async () => {
      await sunucudaCikis();
      tokenTemizle();
      localStorage.removeItem('user');
    try { sessionStorage.removeItem('user'); } catch (_) { /* yoksay */ }
      localStorage.removeItem('turboluSetupSkipped');
      location.reload();
    });
    const kullanici = widget.querySelector('.site-account-user');
    if (kullanici) kullanici.addEventListener('click', ayarlariAc);
    widget.querySelectorAll('.site-account-open').forEach(open => open.addEventListener('click', () => {
      openDialog(open.dataset.accountMode);
    }));
  }

  dialog.querySelector('.site-account-switch').addEventListener('click', event => {
    registerMode = !registerMode;
    dialog.querySelector('.site-account-error').textContent = '';
    dialog.querySelector('#site-account-email').value = '';
    updateDialogMode();
    event.currentTarget.blur();
  });

  dialog.querySelector('#site-account-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const error = dialog.querySelector('.site-account-error');
    const submit = dialog.querySelector('.site-account-submit');
    if (submit.disabled) return;

    const username = String(form.get('username') || '').trim().replace(/\s+/g, ' ');
    const password = String(form.get('password') || '');
    const email = String(form.get('email') || '').trim();

    error.textContent = '';
    if (!username) { error.textContent = 'Kullanıcı adı gerekli.'; return; }
    if ([...username].length < 3) { error.textContent = 'Kullanıcı adı en az 3 karakter olmalı.'; return; }
    if (!password) { error.textContent = 'Parola gerekli.'; return; }

    submit.disabled = true;
    const eskiEtiket = submit.textContent;
    submit.textContent = registerMode ? 'Kaydediliyor…' : 'Giriş yapılıyor…';
    try {
      const mode = registerMode ? 'register' : 'login';
      const response = await fetch(`${API}/api/${mode}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerMode
          ? { username, password, email, platform: 'all', remember: true }
          : { username, password, remember: dialog.querySelector('#site-account-remember')?.checked !== false })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.error) throw new Error(data.error || 'İşlem tamamlanamadı.');
      const hatirla = registerMode ||
        dialog.querySelector('#site-account-remember')?.checked !== false;
      tokenKaydet(data.token, hatirla);
      const { token: _token, ...kullaniciBilgisi } = data;
      try {
        (hatirla ? localStorage : sessionStorage)
          .setItem('user', JSON.stringify(kullaniciBilgisi));
        (hatirla ? sessionStorage : localStorage).removeItem('user');
      } catch (_) { /* yoksay */ }
      dialog.close();
      location.reload();
    } catch (err) {
      error.textContent = err.message || 'Sunucuya ulaşılamadı.';
      submit.disabled = false;
      submit.textContent = eskiEtiket;
    }
  });

  async function showReleaseNotes() {
    if (!GATEWAY || !RELEASES_ENABLED) return;
    try {
      const response = await fetch(`${GATEWAY}/api/releases/latest`);
      if (!response.ok) return;
      const release = await response.json();
      if (!release.version || localStorage.getItem('dismissedReleaseVersion') === release.version) return;
      releaseDialog.querySelector('.site-release-version').textContent = `Sürüm ${release.version}`;
      releaseDialog.querySelector('#site-release-title').textContent = release.title || 'Yenilikler';
      releaseDialog.querySelector('.site-release-notes').textContent = release.notes || '';
      const close = () => {
        localStorage.setItem('dismissedReleaseVersion', release.version);
        releaseDialog.close();
      };
      releaseDialog.querySelector('.site-release-close').onclick = close;
      releaseDialog.querySelector('.site-release-confirm').onclick = close;
      releaseDialog.addEventListener('cancel', () => localStorage.setItem('dismissedReleaseVersion', release.version), { once: true });
      releaseDialog.showModal();
    } catch (_) { /* Sürüm notu servisi kullanılamıyorsa sayfa normal çalışır. */ }
  }

  /* Dış sayfalar (MC, Bedrock) da kurulum ekranını tetikleyebilsin. */
  window.TurboluSetup = { open: setupAc, check: setupGerekliMi };

  getProfile().then((profile) => {
    renderAccount(profile);
    setupGerekliMi(profile);
  });
  showReleaseNotes();
})();
