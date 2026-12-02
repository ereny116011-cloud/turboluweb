/* Giriş ekranlarının sağ panelindeki akışkan ışık perdesi.
   Düşük çözünürlüklü tek bir tampon hesaplanır, her tuvale büyütülerek çizilir.
   Hem sayfa açılışında var olan hem de sonradan eklenen (modal) tuvalleri bulur.
   DOM'u değiştirmez; yalnızca çizim yapar. */
(function () {
  'use strict';

  if (window.TurboluAuthVisual) return;

  var BUF_W = 200;
  var BUF_H = 120;
  var buf = document.createElement('canvas');
  buf.width = BUF_W;
  buf.height = BUF_H;
  var bctx = buf.getContext('2d');
  var img = bctx.createImageData(BUF_W, BUF_H);
  var veri = img.data;

  var paletler = {
    koyu: { dusuk: [20, 96, 60], orta: [45, 212, 191], yuksek: [208, 255, 226], guc: 1 },
    acik: { dusuk: [22, 140, 76], orta: [13, 148, 136], yuksek: [224, 250, 237], guc: 0.68 }
  };

  var hareket = window.matchMedia('(prefers-reduced-motion: reduce)');
  var zaman = 0;
  var sonCizim = 0;
  var raf = 0;
  var tuvalListesi = [];

  function acikMi() {
    return document.documentElement.classList.contains('light');
  }

  function palet() {
    return acikMi() ? paletler.acik : paletler.koyu;
  }

  function boyutla(t) {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    var rect = t.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    var g = Math.max(1, Math.round(rect.width * dpr));
    var y = Math.max(1, Math.round(rect.height * dpr));
    if (t.canvas.width !== g || t.canvas.height !== y) {
      t.canvas.width = g;
      t.canvas.height = y;
    }
    return true;
  }

  function kareCiz() {
    if (!tuvalListesi.length) return;
    var p = palet();
    var t = zaman;

    for (var y = 0; y < BUF_H; y++) {
      var ny = y / (BUF_H - 1);

      /* Perde merkezleri yavaşça salınır. */
      var c1 = 0.50 + 0.26 * Math.sin(ny * 3.1 + t * 0.23) + 0.10 * Math.sin(ny * 7.3 - t * 0.41);
      var c2 = 0.72 + 0.20 * Math.sin(ny * 2.4 - t * 0.19 + 1.7) + 0.07 * Math.sin(ny * 9.1 + t * 0.53);
      var c3 = 0.30 + 0.18 * Math.sin(ny * 3.7 + t * 0.17 + 3.4);

      var dikey = 0.30 + 0.70 * Math.pow(1 - ny, 1.15);
      var titresim = 0.88 + 0.12 * Math.sin(ny * 34 + t * 2.1);

      for (var x = 0; x < BUF_W; x++) {
        var nx = x / (BUF_W - 1);

        var d1 = (nx - c1) / 0.115;
        var d2 = (nx - c2) / 0.09;
        var d3 = (nx - c3) / 0.13;

        var v = Math.exp(-d1 * d1) * 0.95 +
                Math.exp(-d2 * d2) * 0.62 +
                Math.exp(-d3 * d3) * 0.42;

        v *= dikey * titresim * (0.94 + 0.06 * Math.sin(nx * 22 - t * 1.6));

        /* Merkezde yumuşak parlama. */
        var mx = nx - 0.58;
        var my = ny - 0.30;
        v += 0.55 * Math.exp(-(mx * mx * 7 + my * my * 5));

        /* Kenarlara doğru karartma. */
        var ex = nx - 0.5;
        var ey = ny - 0.5;
        v *= Math.max(0, 1 - 0.6 * (ex * ex + ey * ey) * 1.9);
        if (v > 1) v = 1;

        var a = Math.pow(v, 0.8);
        var k = Math.min(1, v * 1.35);

        var r, g, b;
        if (k < 0.62) {
          var m1 = k / 0.62;
          r = p.dusuk[0] + (p.orta[0] - p.dusuk[0]) * m1;
          g = p.dusuk[1] + (p.orta[1] - p.dusuk[1]) * m1;
          b = p.dusuk[2] + (p.orta[2] - p.dusuk[2]) * m1;
        } else {
          var m2 = (k - 0.62) / 0.38;
          r = p.orta[0] + (p.yuksek[0] - p.orta[0]) * m2;
          g = p.orta[1] + (p.yuksek[1] - p.orta[1]) * m2;
          b = p.orta[2] + (p.yuksek[2] - p.orta[2]) * m2;
        }

        var i = (y * BUF_W + x) * 4;
        veri[i] = r;
        veri[i + 1] = g;
        veri[i + 2] = b;
        veri[i + 3] = Math.round(a * 235 * p.guc);
      }
    }

    bctx.putImageData(img, 0, 0);

    for (var j = tuvalListesi.length - 1; j >= 0; j--) {
      var item = tuvalListesi[j];
      if (!item.canvas.isConnected) {
        tuvalListesi.splice(j, 1);
        continue;
      }
      if (!boyutla(item)) continue;
      item.ctx.clearRect(0, 0, item.canvas.width, item.canvas.height);
      item.ctx.drawImage(buf, 0, 0, item.canvas.width, item.canvas.height);
    }
  }

  function dongu(simdi) {
    raf = window.requestAnimationFrame(dongu);
    if (document.hidden) return;
    if (simdi - sonCizim < 33) return;
    sonCizim = simdi;
    zaman = (simdi / 1000) % 400;
    kareCiz();
  }

  function tekKare() {
    kareCiz();
  }

  function baslat() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    if (!tuvalListesi.length) return;
    if (hareket.matches) {
      tekKare();
      return;
    }
    raf = window.requestAnimationFrame(dongu);
  }

  function tara(kok) {
    var kok_ = kok || document;
    if (!kok_.querySelectorAll) return;
    var bulunanlar = kok_.querySelectorAll('.auth-visual canvas, .site-vapor canvas');
    var eklendi = false;
    for (var i = 0; i < bulunanlar.length; i++) {
      var canvas = bulunanlar[i];
      if (canvas.dataset.turboluVisual) continue;
      if (!canvas.getContext) continue;
      var ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) continue;
      canvas.dataset.turboluVisual = '1';
      tuvalListesi.push({ canvas: canvas, ctx: ctx });
      eklendi = true;
    }
    if (eklendi) baslat();
  }

  function izle() {
    if (!window.MutationObserver) return;
    new MutationObserver(function (kayitlar) {
      for (var i = 0; i < kayitlar.length; i++) {
        var eklenenler = kayitlar[i].addedNodes;
        for (var j = 0; j < eklenenler.length; j++) {
          var dugum = eklenenler[j];
          if (dugum.nodeType !== 1) continue;
          if (dugum.matches && dugum.matches('.auth-visual canvas, .site-vapor canvas')) {
            tara(dugum.parentNode);
          } else if (dugum.querySelectorAll) {
            tara(dugum);
          }
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  window.addEventListener('resize', function () {
    if (hareket.matches) tekKare();
  });

  if (hareket.addEventListener) {
    hareket.addEventListener('change', baslat);
  } else if (hareket.addListener) {
    hareket.addListener(baslat);
  }

  /* Tema değişirse paleti yeniden uygula. */
  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (hareket.matches) tekKare();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  window.TurboluAuthVisual = { baslat: tara };

  /* Site geneli arka plan perdesi: giriş ekranındaki buhar/ışık efektinin
     sakin hali. Her sayfaya bir kez eklenir; yalnızca çizim yapar. */
  function arkaPlanKur() {
    if (window.TURBOLU_VAPOR_BG === false) return;
    if (!document.body) return;
    if (document.querySelector('.site-vapor')) return;
    var kap = document.createElement('div');
    kap.className = 'site-vapor';
    kap.setAttribute('aria-hidden', 'true');
    var tuval = document.createElement('canvas');
    kap.appendChild(tuval);
    document.body.insertBefore(kap, document.body.firstChild);
  }

  function hazir() {
    arkaPlanKur();
    tara(document);
    izle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hazir);
  } else {
    hazir();
  }
})();
