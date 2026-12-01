/* Giriş sayfalarının sağ panelindeki akışkan ışık perdesi.
   Düşük çözünürlüklü bir tampon hesaplanır, büyütülerek yumuşak bir aura elde edilir.
   Yalnızca transform benzeri çizim işi yapar; DOM'u değiştirmez. */
(function () {
  'use strict';

  var canvas = document.querySelector('.auth-visual canvas');
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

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

  var zaman = 0;
  var sonCizim = 0;
  var raf = 0;
  var hareket = window.matchMedia('(prefers-reduced-motion: reduce)');

  function acikMi() {
    return document.documentElement.classList.contains('light');
  }

  function boyutla() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    var rect = canvas.getBoundingClientRect();
    var g = Math.max(1, Math.round(rect.width * dpr));
    var y = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== g || canvas.height !== y) {
      canvas.width = g;
      canvas.height = y;
    }
  }

  function kareCiz() {
    var p = acikMi() ? paletler.acik : paletler.koyu;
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
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(buf, 0, 0, canvas.width, canvas.height);
  }

  function dongu(simdi) {
    raf = window.requestAnimationFrame(dongu);
    if (document.hidden) return;
    if (simdi - sonCizim < 33) return;
    sonCizim = simdi;
    zaman = (simdi / 1000) % 400;
    boyutla();
    kareCiz();
  }

  function baslat() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    boyutla();
    if (hareket.matches) {
      kareCiz();
      return;
    }
    raf = window.requestAnimationFrame(dongu);
  }

  window.addEventListener('resize', function () {
    if (hareket.matches) {
      boyutla();
      kareCiz();
    }
  });

  if (hareket.addEventListener) {
    hareket.addEventListener('change', baslat);
  } else if (hareket.addListener) {
    hareket.addListener(baslat);
  }

  /* Tema değişirse paleti yeniden uygula. */
  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (hareket.matches) {
        boyutla();
        kareCiz();
      }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  baslat();
})();
