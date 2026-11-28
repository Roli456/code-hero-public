/*
 * Hero-Grafik: zeichnet den Helden (Bob-Frisur, Tunika, Gürtel, Stiefel) in beliebiger Grösse.
 * Wird vom Spiel (Spielfeld), von der Hero-Wahl, vom Hauptmenü und von der Urkunde benutzt.
 *
 *   HeroArt.draw(ctx, cx, cy, s, state, look, opts)   zeichnet den Helden, s = Kachelgrösse (Held ~ 0.8 * s hoch)
 *   HeroArt.paint(canvas, look, opts)                 zeichnet ein Porträt in ein <canvas>
 *
 * look  = { shirt: '#rrggbb', hair: '#rrggbb' }
 * state = { facing: 'up'|'down'|'left'|'right', moving, phase, mode: 'idle'|'hit'|'dead'|'win', t, jump }
 */
window.HeroArt = (function () {
  'use strict';

  var SHIRTS = [
    { c: '#39B2B9', n: 'Türkis' },
    { c: '#A64D85', n: 'Beere' },
    { c: '#97D700', n: 'Limette' },
    { c: '#3F6FC0', n: 'Blau' },
    { c: '#E07C14', n: 'Orange' }
  ];
  var HAIRS = [
    { c: '#5A3417', n: 'Braun' },
    { c: '#D9B04A', n: 'Blond' },
    { c: '#241F1D', n: 'Schwarz' },
    { c: '#B5432A', n: 'Rot' },
    { c: '#7C4DD0', n: 'Violett' }
  ];
  var DEFAULT_LOOK = { shirt: SHIRTS[0].c, hair: HAIRS[0].c };

  var SKIN = '#F2C9A0', BLUSH = 'rgba(232,120,120,.30)', LEG = '#1F2A47', BOOT = '#5A3A1E', BELT = '#3A2A1C', GOLD = '#E0B020';

  function hex(c) {
    var m = /^#?([0-9a-f]{6})$/i.exec(c || '');
    var n = m ? parseInt(m[1], 16) : 0x888888;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  // mischt Farbe a mit Farbe b (t = 0..1)
  function mix(a, b, t) {
    var x = hex(a), y = hex(b);
    return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(x[i] + (y[i] - x[i]) * t); }).join(',') + ')';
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

  function draw(ctx, cx, cy, s, h, look, opts) {
    h = h || {};
    look = look || DEFAULT_LOOK;
    opts = opts || {};
    var u = s / 64, f = h.facing || 'down', back = f === 'up', side = f === 'left' || f === 'right';
    var dir = f === 'left' ? -1 : 1;
    var shirt = look.shirt || DEFAULT_LOOK.shirt, hair = look.hair || DEFAULT_LOOK.hair;
    var swing = h.moving ? Math.sin(h.phase || 0) : 0;
    var jump = (h.jump || 0) * s;

    ctx.save();
    ctx.translate(cx, cy - jump + 1 * u);

    // Schatten
    if (opts.shadow !== false) {
      ctx.fillStyle = opts.shadowColor || 'rgba(0,0,0,.38)';
      ctx.beginPath(); ctx.ellipse(0, 24.5 * u + jump, Math.max(4 * u, (14.5 - jump / s * 18) * u), 3.4 * u, 0, 0, 7); ctx.fill();
    }

    if (h.mode === 'dead') {
      var k = Math.min(1, (h.t || 0) * 2.5);
      ctx.rotate(k * (Math.PI / 2) * (dir || 1));
      ctx.translate(0, k * 8 * u);
      ctx.globalAlpha = 1 - 0.25 * (h.t || 0);
    }
    if (h.mode === 'hit') ctx.globalAlpha = 0.85;

    // ---- Beine und Stiefel
    var lx = side ? [-3.6, 3.6] : [-4.4, 4.4];
    var sx = side ? swing * 3.2 * u : 0, sy = side ? 0 : swing * 2.2 * u;
    [-1, 1].forEach(function (i) {
      var px = lx[i < 0 ? 0 : 1] * u + (side ? i * sx : 0), py = (side ? Math.max(0, -i * swing) * 1.6 * u : -i * sy);
      ctx.fillStyle = LEG;
      rr(ctx, px - 2.8 * u, 14 * u + py, 5.6 * u, 6 * u, 1.5 * u); ctx.fill();
      ctx.fillStyle = BOOT;
      rr(ctx, px - 3.9 * u + (side ? dir * 0.8 * u : 0), 19 * u + py, 7.8 * u, 5.6 * u, 2.6 * u); ctx.fill();
    });

    // ---- Schwert (nur für Urkunde / Porträt), hinter dem Körper
    function sword() {
      ctx.save();
      ctx.translate(12.5 * u, 4.5 * u); ctx.rotate(0.32);
      var bl = ctx.createLinearGradient(-2 * u, 0, 2 * u, 0);
      bl.addColorStop(0, '#F4F6FB'); bl.addColorStop(1, '#8F9AB4');
      ctx.fillStyle = bl;
      ctx.beginPath(); ctx.moveTo(-1.9 * u, 0); ctx.lineTo(-1.9 * u, -22 * u); ctx.lineTo(0, -26 * u); ctx.lineTo(1.9 * u, -22 * u); ctx.lineTo(1.9 * u, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(19,41,75,.35)'; ctx.lineWidth = Math.max(0.5, 0.5 * u); ctx.stroke();
      ctx.fillStyle = GOLD; ctx.fillRect(-5 * u, -1 * u, 10 * u, 2.6 * u);
      ctx.fillStyle = '#7A4B22'; ctx.fillRect(-1.3 * u, 1.6 * u, 2.6 * u, 5 * u);
      ctx.restore();
    }

    // ---- Körper (Tunika)
    var tw = side ? 9.2 : 11.2;
    var bg = ctx.createLinearGradient(0, -2 * u, 0, 17 * u);
    bg.addColorStop(0, mix(shirt, '#FFFFFF', 0.10)); bg.addColorStop(1, mix(shirt, '#000000', 0.14));
    rr(ctx, -tw * u, -2 * u, tw * 2 * u, 18 * u, 6.5 * u);
    ctx.fillStyle = bg; ctx.fill();
    // Gürtel
    ctx.save();
    rr(ctx, -tw * u, -2 * u, tw * 2 * u, 18 * u, 6.5 * u); ctx.clip();
    ctx.fillStyle = BELT; ctx.fillRect(-tw * u, 8.8 * u, tw * 2 * u, 3.6 * u);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-tw * u, 12.4 * u, tw * 2 * u, 4 * u);
    ctx.restore();
    if (!back) { ctx.fillStyle = GOLD; ctx.fillRect((side ? dir * 2 : 0) * u - 2.2 * u, 8.8 * u, 4.4 * u, 3.6 * u); }

    // ---- Hand (vorne)
    if (!back) {
      var hxp = side ? dir * (tw - 0.5) : 12.1, hyp = 6.2 + (h.moving ? -swing * 1.2 : 0);
      if (opts.sword && !side) sword();
      ctx.fillStyle = SKIN;
      ctx.beginPath(); ctx.arc(hxp * u, hyp * u, 2.8 * u, 0, 7); ctx.fill();
    }

    // ---- Kopf
    var hx = side ? dir * 2.4 * u : 0;
    var hairTop = -13.5 * u;
    // Gesicht (verdeckt von hinten)
    if (!back) {
      ctx.fillStyle = SKIN;
      ctx.fillRect(hx - 9.6 * u, -16 * u, 19.2 * u, 9 * u);
      ctx.beginPath(); ctx.ellipse(hx, -7.4 * u, 9.6 * u, 7.8 * u, 0, 0, 7); ctx.fill();
    }
    // Haare
    var hg = ctx.createLinearGradient(0, -28 * u, 0, -6 * u);
    hg.addColorStop(0, mix(hair, '#FFFFFF', 0.12)); hg.addColorStop(1, mix(hair, '#000000', 0.08));
    ctx.fillStyle = hg;
    if (back) {
      ctx.beginPath();
      ctx.arc(0, hairTop, 13.8 * u, Math.PI, 0);
      ctx.lineTo(13.8 * u, -4 * u); ctx.quadraticCurveTo(13.8 * u, -0.5 * u, 10 * u, -0.5 * u);
      ctx.lineTo(-10 * u, -0.5 * u); ctx.quadraticCurveTo(-13.8 * u, -0.5 * u, -13.8 * u, -4 * u);
      ctx.closePath(); ctx.fill();
    } else {
      // Bob mit geradem Pony; hinten (im Profil) etwas länger
      var wl = side ? (dir > 0 ? 6.6 : 3.4) : 4.9, wr = side ? (dir > 0 ? 3.4 : 6.6) : 4.9;
      var xl = hx - 13.8 * u, xr = hx + 13.8 * u, il = xl + wl * u, ir = xr - wr * u;
      ctx.beginPath();
      ctx.moveTo(xl, -6.3 * u);
      ctx.lineTo(xl, hairTop);
      ctx.arc(hx, hairTop, 13.8 * u, Math.PI, 0);
      ctx.lineTo(xr, -6.3 * u);
      ctx.quadraticCurveTo(xr, -3.6 * u, xr - 2.4 * u, -3.6 * u);
      ctx.lineTo(ir + 2 * u * 0, -3.6 * u);
      ctx.lineTo(ir, -6.3 * u);
      ctx.lineTo(ir, -15.4 * u);
      ctx.lineTo(il, -15.4 * u);
      ctx.lineTo(il, -6.3 * u);
      ctx.lineTo(xl + 2.4 * u, -3.6 * u);
      ctx.quadraticCurveTo(xl, -3.6 * u, xl, -6.3 * u);
      ctx.closePath(); ctx.fill();
      // Gesicht
      var ex = side ? [dir * 1.2, dir * 7.4] : [-4.5, 4.5];
      ctx.fillStyle = BLUSH;
      (side ? [dir * 7.6] : [-7.4, 7.4]).forEach(function (bx) { ctx.beginPath(); ctx.arc(hx + bx * u, -6.4 * u, 2.7 * u, 0, 7); ctx.fill(); });
      if (h.mode === 'dead') {
        ctx.strokeStyle = '#1B1E2A'; ctx.lineWidth = 1.5 * u; ctx.lineCap = 'round';
        ex.forEach(function (x) {
          var X = hx + x * u, Y = -10.4 * u;
          ctx.beginPath(); ctx.moveTo(X - 1.8 * u, Y - 1.8 * u); ctx.lineTo(X + 1.8 * u, Y + 1.8 * u); ctx.moveTo(X + 1.8 * u, Y - 1.8 * u); ctx.lineTo(X - 1.8 * u, Y + 1.8 * u); ctx.stroke();
        });
      } else {
        ex.forEach(function (x, i) {
          var X = hx + x * u, rad = (side && i === 0) ? 1.5 * u : 1.9 * u;
          ctx.fillStyle = '#1B1E2A'; ctx.beginPath(); ctx.arc(X, -10.4 * u, rad, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(X + 0.6 * u, -11 * u, 0.6 * u, 0, 7); ctx.fill();
        });
      }
      // Mund
      ctx.strokeStyle = '#7A3E2C'; ctx.lineWidth = Math.max(0.8, 0.9 * u); ctx.lineCap = 'round';
      var mx = hx + (side ? dir * 4.2 * u : 0);
      ctx.beginPath();
      if (h.mode === 'dead') { ctx.moveTo(mx - 1.6 * u, -3.4 * u); ctx.quadraticCurveTo(mx, -4.8 * u, mx + 1.6 * u, -3.4 * u); }
      else { ctx.moveTo(mx - 1.8 * u, -4.6 * u); ctx.quadraticCurveTo(mx, -3 * u, mx + 1.8 * u, -4.6 * u); }
      ctx.stroke();
    }

    if (opts.sword && back) sword();
    ctx.restore();
  }

  // Porträt in ein Canvas zeichnen (Grösse = CSS-Pixel, scharf auf Retina)
  function paint(canvas, look, opts) {
    opts = opts || {};
    var size = opts.size || 96, dpr = window.devicePixelRatio || 1;
    canvas.style.width = size + 'px'; canvas.style.height = size + 'px';
    canvas.width = Math.round(size * dpr); canvas.height = Math.round(size * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    if (opts.glow) {
      var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(57,178,185,.35)'); g.addColorStop(0.7, 'rgba(46,95,163,.18)'); g.addColorStop(1, 'rgba(46,95,163,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    }
    draw(ctx, size / 2, size / 2, size * 1.12, { facing: opts.facing || 'down', moving: false, mode: 'idle', jump: 0, phase: 0, t: 0 }, look, opts);
  }

  return { SHIRTS: SHIRTS, HAIRS: HAIRS, DEFAULT_LOOK: DEFAULT_LOOK, draw: draw, paint: paint };
})();
