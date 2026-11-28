/*
 * Urkunde: wird als Bild auf ein <canvas> gezeichnet (A4 quer, 200 dpi) und kann als PDF gespeichert werden.
 * Das PDF wird ohne Bibliothek erzeugt (eine Seite A4 quer mit dem Bild der Urkunde).
 *
 *   Certificate.render(canvas, info) -> Promise      info = { name, game, shirt, hair, levels, done, year, awards, awardsTotal, date }
 *   Certificate.download(canvas, name)               speichert Urkunde-<Name>.pdf
 *
 * Texte und Farben der Urkunde: siehe CONFIG und render() weiter unten.
 */
window.Certificate = (function () {
  'use strict';

  var CONFIG = {
    event: 'Zukunftstag',          // kleiner Text oben rechts; leer lassen = nicht anzeigen
    game: 'Code-Hero',
    navy: '#13294B', teal: '#39B2B9', berry: '#A64D85', ink: '#0B1220', slate: '#5A7080',
    chips: ['Befehle', 'Parameter', 'Schleifen', 'Variablen', 'Funktionen']
  };
  var W = 2339, H = 1654;          // A4 quer bei 200 dpi
  var DW = 1123, DH = 794;         // Entwurfsgrösse (1 Einheit = ca. 1 CSS-Pixel bei 96 dpi)
  var FONT = 'Manrope, "Segoe UI", system-ui, Arial, sans-serif';

  var logoPromise = null;
  function loadLogo() {
    if (!logoPromise) {
      logoPromise = new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = (window.CODEHERO_ASSETS && window.CODEHERO_ASSETS.logoLight) || 'assets/logos/inpeek_logo.svg';
      });
    }
    return logoPromise;
  }
  function loadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['500 20px Manrope', '600 15px Manrope', '700 20px Manrope', '800 80px Manrope'].map(function (f) {
      return document.fonts.load(f).catch(function () {});
    }));
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  // Text mit Buchstabenabstand (ohne ctx.letterSpacing, das nicht überall geht)
  function spaced(ctx, text, x, y, gap, align) {
    var total = 0, i;
    for (i = 0; i < text.length; i++) total += ctx.measureText(text[i]).width + gap;
    total -= gap;
    var cx = align === 'right' ? x - total : (align === 'center' ? x - total / 2 : x);
    ctx.textAlign = 'left';
    for (i = 0; i < text.length; i++) { ctx.fillText(text[i], cx, y); cx += ctx.measureText(text[i]).width + gap; }
  }
  // Mehrere Textstücke (normal/fett) zentriert in einer Zeile
  function runs(ctx, parts, cx, y, size) {
    var total = 0;
    parts.forEach(function (p) { ctx.font = (p.b ? '800 ' : '500 ') + size + 'px ' + FONT; p.w = ctx.measureText(p.t).width; total += p.w; });
    var x = cx - total / 2;
    ctx.textAlign = 'left';
    parts.forEach(function (p) {
      ctx.font = (p.b ? '800 ' : '500 ') + size + 'px ' + FONT;
      ctx.fillStyle = p.b ? CONFIG.ink : '#2B3A52';
      ctx.fillText(p.t, x, y); x += p.w;
    });
  }

  function render(canvas, info) {
    return Promise.all([loadFonts(), loadLogo()]).then(function (res) {
      var logo = res[1];
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(W / DW, H / DH);
      ctx.textBaseline = 'alphabetic';
      var cx = DW / 2;

      // Rahmen
      ctx.fillStyle = CONFIG.navy; ctx.fillRect(0, 0, DW, DH);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(14, 14, DW - 28, DH - 28);
      ctx.strokeStyle = CONFIG.teal; ctx.lineWidth = 1.6; ctx.strokeRect(34, 34, DW - 68, DH - 68);

      // Logo und Anlass
      if (logo) { var lh = 54, lw = lh * 1717.9 / 547.2; ctx.drawImage(logo, 68, 58, lw, lh); }
      if (CONFIG.event) {
        // Anlass in Berry, Jahr zentriert darunter; Block bündig mit dem Logo (y 58 bis 112)
        ctx.fillStyle = CONFIG.berry; ctx.textAlign = 'center'; ctx.font = '800 32px ' + FONT;
        var ecx = DW - 68 - ctx.measureText(CONFIG.event).width / 2;
        ctx.fillText(CONFIG.event, ecx, 81.5);
        ctx.fillText(String(info.year || new Date().getFullYear()), ecx, 111.6);
      }

      // Titel
      var tsize = 68, title = 'Programmierer-Urkunde';
      ctx.fillStyle = CONFIG.navy; ctx.font = '800 ' + tsize + 'px ' + FONT; ctx.textAlign = 'center';
      while (ctx.measureText(title).width > 720 && tsize > 30) { tsize -= 2; ctx.font = '800 ' + tsize + 'px ' + FONT; }
      ctx.fillText(title, cx, 208);

      // Held mit Schwert
      HeroArt.draw(ctx, cx, 340, 196, { facing: 'down', moving: false, mode: 'idle', jump: 0, phase: 0, t: 0 },
        { shirt: info.shirt, hair: info.hair }, { sword: true, shadowColor: 'rgba(19,41,75,.16)' });

      // Name
      var name = info.name || 'Held', size = 56;
      ctx.font = '800 ' + size + 'px ' + FONT;
      while (ctx.measureText(name).width > 760 && size > 24) { size -= 2; ctx.font = '800 ' + size + 'px ' + FONT; }
      ctx.fillStyle = CONFIG.ink; ctx.textAlign = 'center';
      ctx.fillText(name, cx, 498);
      ctx.fillStyle = CONFIG.teal; ctx.fillRect(cx - 75, 516, 150, 4);

      // Text
      runs(ctx, [{ t: 'hat ' + (info.done != null ? info.done : info.levels) + ' von ' + info.levels + ' Levels im ' }, { t: info.game || CONFIG.game, b: true }, { t: ' gemeistert und dabei mit echtem' }], cx, 566, 22);
      runs(ctx, [{ t: 'JavaScript-Code programmiert.' }], cx, 597, 22);

      // Themen als Pillen
      ctx.font = '700 15px ' + FONT;
      var gap = 10, ph = 32, pad = 16, tot = -gap;
      var widths = CONFIG.chips.map(function (c) { var w = ctx.measureText(c).width + pad * 2; tot += w + gap; return w; });
      var x = cx - tot / 2, y = 628;
      CONFIG.chips.forEach(function (c, i) {
        ctx.fillStyle = CONFIG.navy; rr(ctx, x, y, widths[i], ph, ph / 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.font = '700 15px ' + FONT;
        ctx.fillText(c, x + widths[i] / 2, y + 21.5);
        x += widths[i] + gap;
      });

      // Auszeichnungen
      if (info.awardsTotal) {
        var label = info.awards + ' von ' + info.awardsTotal + ' Auszeichnungen';
        ctx.font = '700 17px ' + FONT;
        var lw2 = ctx.measureText(label).width, sx = cx - (lw2 + 26) / 2;
        ctx.fillStyle = '#F0B400'; ctx.font = '700 19px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('★', sx, 696);
        ctx.fillStyle = CONFIG.navy; ctx.font = '700 17px ' + FONT;
        ctx.fillText(label, sx + 26, 696);
      }

      // Datum
      ctx.fillStyle = CONFIG.slate; ctx.font = '500 16px ' + FONT; ctx.textAlign = 'center';
      ctx.fillText(info.date || '', cx, 740);
    });
  }

  // ---- PDF (eine Seite A4 quer, Bild als JPEG) ----
  function pdfFromJpeg(jpeg, wpx, hpx) {
    var PW = 841.89, PH = 595.28, enc = new TextEncoder(), parts = [], offsets = [], pos = 0;
    function put(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); pos += b.length; }
    function obj(n, body) { offsets[n] = pos; put(n + ' 0 obj\n' + body + '\nendobj\n'); }
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    offsets[4] = pos;
    put('4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + wpx + ' /Height ' + hpx + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n');
    put(jpeg); put('\nendstream\nendobj\n');
    var content = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
    obj(5, '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    var xref = pos, i;
    var xr = 'xref\n0 6\n0000000000 65535 f \n';
    for (i = 1; i <= 5; i++) xr += ('0000000000' + offsets[i]).slice(-10) + ' 00000 n \n';
    put(xr + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }

  function makePdf(canvas) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) { reject(new Error('Bild konnte nicht erzeugt werden')); return; }
        blob.arrayBuffer().then(function (buf) { resolve(pdfFromJpeg(new Uint8Array(buf), canvas.width, canvas.height)); }, reject);
      }, 'image/jpeg', 0.93);
    });
  }

  function download(canvas, name, suffix) {
    // Dateiname nur mit einfachen Zeichen (ä -> ae usw.), damit jeder Browser ihn übernimmt
    var safe = String(name || 'Held').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss');
    if (safe.normalize) safe = safe.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    safe = safe.replace(/[^A-Za-z0-9-]+/g, '_').replace(/^_+|_+$/g, '') || 'Held';
    return makePdf(canvas).then(function (blob) {
      var a = document.createElement('a'), url = URL.createObjectURL(blob);
      a.href = url; a.download = 'Urkunde-' + safe + (suffix ? '-' + suffix : '') + '.pdf';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
    });
  }

  return { render: render, makePdf: makePdf, download: download, CONFIG: CONFIG };
})();
