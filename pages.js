/* ==========================================================================
   TURBOLU STUDIOS — ALT SAYFA ETKİLEŞİMLERİ
   Tema düğmesi, SSS araması ve galeri filtresi. Bağımlılık yoktur.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Tema ---------- */
  const themeBtn = document.getElementById('themeToggle');

  function temaDurumunuYaz() {
    if (!themeBtn) return;
    const acik = document.documentElement.classList.contains('light');
    const ikon = themeBtn.querySelector('i');
    if (ikon) ikon.className = acik ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    themeBtn.title = acik ? 'Koyu temaya geç' : 'Açık temaya geç';
    themeBtn.setAttribute('aria-label', themeBtn.title);
    themeBtn.setAttribute('aria-pressed', String(acik));
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      const acik = !document.documentElement.classList.contains('light');
      document.documentElement.classList.toggle('light', acik);
      document.documentElement.style.colorScheme = acik ? 'light' : 'dark';
      try { localStorage.setItem('theme', acik ? 'light' : 'dark'); } catch (e) { /* gizli mod */ }
      temaDurumunuYaz();
    });
    temaDurumunuYaz();
  }

  /* ---------- Yıl ---------- */
  document.querySelectorAll('[data-yil]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- SSS araması ---------- */
  const arama = document.getElementById('destekArama');
  if (arama) {
    const durum = document.getElementById('aramaDurum');
    const bos = document.getElementById('aramaBos');
    const bolumler = Array.prototype.slice.call(document.querySelectorAll('[data-faq-section]'));

    const filtrele = function () {
      const q = arama.value.trim().toLocaleLowerCase('tr-TR');
      let gorunen = 0;

      bolumler.forEach(function (bolum) {
        const kayitlar = Array.prototype.slice.call(bolum.querySelectorAll('.faq-item'));
        let bolumdeGorunen = 0;

        kayitlar.forEach(function (kayit) {
          const metin = (kayit.textContent || '').toLocaleLowerCase('tr-TR');
          const esles = !q || metin.indexOf(q) !== -1;
          kayit.hidden = !esles;
          if (esles) {
            bolumdeGorunen += 1;
            gorunen += 1;
          }
        });

        bolum.hidden = bolumdeGorunen === 0;
      });

      if (bos) bos.hidden = gorunen !== 0;
      if (durum) {
        durum.textContent = q
          ? gorunen + ' sonuç bulundu.'
          : 'Bir konu ara ya da aşağıdaki başlıklara göz at.';
      }
    };

    arama.addEventListener('input', filtrele);
    filtrele();
  }

  /* ---------- Galeri filtresi ---------- */
  const filtreDugmeleri = Array.prototype.slice.call(document.querySelectorAll('[data-gallery-filter]'));
  if (filtreDugmeleri.length) {
    const galeri = document.querySelector('[data-gallery-grid]');
    const kayitlar = galeri
      ? Array.prototype.slice.call(galeri.querySelectorAll('[data-category]'))
      : [];

    const uygula = function (filtre) {
      kayitlar.forEach(function (kayit) {
        const kategoriler = (kayit.getAttribute('data-category') || '').split(/\s+/);
        kayit.hidden = filtre !== 'all' && kategoriler.indexOf(filtre) === -1;
      });

      filtreDugmeleri.forEach(function (dugme) {
        dugme.setAttribute('aria-pressed', String(dugme.getAttribute('data-gallery-filter') === filtre));
      });
    };

    filtreDugmeleri.forEach(function (dugme) {
      dugme.addEventListener('click', function () {
        uygula(dugme.getAttribute('data-gallery-filter') || 'all');
      });
    });
  }
})();
