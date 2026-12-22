/* Sonset sound. Every sound on the site is made here, by arithmetic, when a visitor turns Sound on:
   no recordings, no library, nothing downloaded and nothing licensed. It runs in a worker so the page never waits for it.
   The same file runs in node (tools/sound-check.js), which measures each sound and writes it to a file.

   cues(rate) gives { cues: { name: [variant, ...] }, ir: [left, right], wet }, bed() gives the music as [left, right].
   Every sound is set to a measured loudness: what repeats is quiet, what happens once may speak. */
(function (root, make) {
  var api = make();
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.SonsetSound = api;
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
    root.onmessage = function (e) {
      var m = e.data, move = [];
      var k = api.cues(m.rate);
      Object.keys(k.cues).forEach(function (n) { k.cues[n].forEach(function (v) { if (move.indexOf(v[0].buffer) < 0) move.push(v[0].buffer, v[1].buffer); }); });
      move.push(k.ir[0].buffer, k.ir[1].buffer);
      root.postMessage({ part: 'cues', cues: k.cues, ir: k.ir, wet: k.wet }, move);
      var b = api.bed();
      root.postMessage({ part: 'bed', bed: b, rate: api.BED_RATE }, [b[0].buffer, b[1].buffer]);
    };
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PI2 = Math.PI * 2;
  var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  var dB = function (x) { return Math.pow(10, x / 20); };
  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ---------- building blocks ---------- */
  function Pad(rate, sec, seed) {
    this.rate = rate; this.n = Math.ceil(rate * sec);
    this.L = new Float32Array(this.n); this.R = new Float32Array(this.n);
    this.rnd = rng(seed || 1);
  }
  /* one decaying partial, computed by recursion: cheap and exact */
  Pad.prototype.ring = function (at, f, amp, tau, pan, soft) {
    if (f > this.rate * 0.45 || amp === 0) return this;
    var i0 = Math.max(0, Math.round(at * this.rate)), w = PI2 * f / this.rate, r = Math.exp(-1 / (tau * this.rate));
    var len = Math.min(this.n - i0, Math.ceil(tau * this.rate * 7)), up = Math.max(8, (soft || 0.0004) * this.rate);
    var y1 = -Math.sin(w) / r, y2 = -Math.sin(2 * w) / (r * r), c = 2 * Math.cos(w) * r, rr = r * r;
    var p = (pan || 0) * Math.PI / 4 + Math.PI / 4, gl = Math.cos(p) * amp, gr = Math.sin(p) * amp, L = this.L, R = this.R;
    for (var i = 0; i < len; i++) {
      var y = c * y1 - rr * y2; y2 = y1; y1 = y;
      var e = i < up ? 0.5 - 0.5 * Math.cos(Math.PI * i / up) : 1;
      L[i0 + i] += y * e * gl; R[i0 + i] += y * e * gr;
    }
    return this;
  };
  /* filtered noise with a moving centre: o = { at, dur, f0, f1, q, amp, up (share of dur spent rising), pan, wide, pow } */
  Pad.prototype.air = function (o) {
    var i0 = Math.round((o.at || 0) * this.rate), len = Math.min(this.n - i0, Math.round(o.dur * this.rate));
    var k = 1 / (o.q || 1), up = o.up === undefined ? 0.3 : o.up, pow = o.pow || 2, wide = o.wide || 0, p = (o.pan || 0) * Math.PI / 4 + Math.PI / 4;
    var gl = Math.cos(p) * o.amp, gr = Math.sin(p) * o.amp, a1 = 0, a2 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < len; i++) {
      var x = i / len, f = o.f0 * Math.pow((o.f1 || o.f0) / o.f0, x), g = Math.tan(Math.PI * Math.min(f, this.rate * 0.45) / this.rate), d = 1 / (1 + g * (g + k));
      var e = x < up ? 0.5 - 0.5 * Math.cos(Math.PI * x / up) : Math.pow(0.5 + 0.5 * Math.cos(Math.PI * (x - up) / (1 - up)), pow);
      var n1 = this.rnd() * 2 - 1, n2 = this.rnd() * 2 - 1;
      var h = d * (n1 - a2 - (g + k) * a1), b = g * h + a1; a1 = g * h + b; a2 += 2 * g * b;
      var h2 = d * (n2 - b2 - (g + k) * b1), c = g * h2 + b1; b1 = g * h2 + c; b2 += 2 * g * c;
      var l = b * k, r = (l * (1 - wide) + c * k * wide);
      this.L[i0 + i] += l * e * gl; this.R[i0 + i] += r * e * gr;
    }
    return this;
  };
  /* a tiny burst of noise: the moment two hard things touch */
  Pad.prototype.tap = function (at, f, q, amp, ms, pan) { return this.air({ at: at, dur: ms / 1000, f0: f, f1: f * 0.8, q: q, amp: amp, up: 0.06, pan: pan, pow: 3 }); };

  /* loudness the way broadcasters weigh it, over the loudest tenth of a second */
  function biquad(x, c) {
    var y = new Float32Array(x.length), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (var i = 0; i < x.length; i++) { var v = c[0] * x[i] + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
    return y;
  }
  function kcoef(rate) {
    var A = Math.pow(10, 4 / 40), w = PI2 * 1681 / rate, c = Math.cos(w), al = Math.sin(w) / (2 * 0.707), s = 2 * Math.sqrt(A) * al, a0 = (A + 1) - (A - 1) * c + s;
    var shelf = [A * ((A + 1) + (A - 1) * c + s) / a0, -2 * A * ((A - 1) + (A + 1) * c) / a0, A * ((A + 1) + (A - 1) * c - s) / a0, 2 * ((A - 1) - (A + 1) * c) / a0, ((A + 1) - (A - 1) * c - s) / a0];
    w = PI2 * 38 / rate; c = Math.cos(w); al = Math.sin(w) / (2 * 0.5); a0 = 1 + al;
    return [shelf, [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - al) / a0]];
  }
  function loud(ch, rate, whole) {
    var k = kcoef(rate), win = Math.round(rate * 0.1), hop = Math.round(rate * 0.01), e = null;
    ch.forEach(function (x) { var y = biquad(biquad(x, k[0]), k[1]); if (!e) e = new Float64Array(y.length + 1); var a = 0; for (var i = 0; i < y.length; i++) { a += y[i] * y[i]; e[i + 1] += a; } });
    var n = e.length - 1;
    if (whole) return 10 * Math.log10(e[n] / n + 1e-14);
    var best = 0;
    for (var i = 0; i < n; i += hop) { var v = (e[Math.min(n, i + win)] - e[i]) / win; if (v > best) best = v; }
    return 10 * Math.log10(best + 1e-14);
  }
  /* cut the silent end, land on zero, set the loudness */
  Pad.prototype.done = function (target) {
    var L = this.L, R = this.R, rate = this.rate, g = dB(target - loud([L, R], rate)), last = 0, i, top = 0;
    for (i = 0; i < L.length; i++) top = Math.max(top, Math.abs(L[i]), Math.abs(R[i]));
    top *= g * 0.0022;
    for (i = 0; i < L.length; i++) { L[i] *= g; R[i] *= g; if (Math.abs(L[i]) > top || Math.abs(R[i]) > top) last = i; }
    var n = Math.min(L.length, last + 64), f = n > rate * 1.2 ? Math.min(Math.round(n * 0.45), Math.round(rate * 1.3)) : Math.min(n >> 1, Math.round(rate * (n > rate * 0.4 ? 0.16 : 0.008)));
    L = L.slice(0, n); R = R.slice(0, n);
    for (i = 0; i < f; i++) { var q = 0.5 - 0.5 * Math.cos(Math.PI * i / f); L[n - 1 - i] *= q; R[n - 1 - i] *= q; }
    L[0] = 0; R[0] = 0;
    return [L, R];
  };

  /* the room every sound shares: dense decaying noise, the top fading before the bottom */
  function room(rate, t60, pre, bright, seed) {
    var n = Math.round(rate * (t60 * 1.05 + pre)), p0 = Math.round(rate * pre), out = [];
    for (var ch = 0; ch < 2; ch++) {
      var r = rng(seed + ch * 7919), h = new Float32Array(n), lo = 0, md = 0, e = 0, i;
      var cl = 1 - Math.exp(-PI2 * 420 / rate), cm = 1 - Math.exp(-PI2 * bright / rate), dl = 6.91 / (t60 * rate), dm = dl * 1.25, dh = dl * 2.8, hp = 0;
      for (i = p0; i < n; i++) {
        var x = r() * 2 - 1, t = i - p0; lo += cl * (x - lo); md += cm * (x - md);
        var v = lo * 1.1 * Math.exp(-dl * t) + (md - lo) * Math.exp(-dm * t) + (x - md) * 0.22 * Math.exp(-dh * t);
        hp += 0.012 * (v - hp); v -= hp;
        v *= t < rate * 0.004 ? t / (rate * 0.004) : 1;
        if (n - i < rate * 0.02) v *= (n - i) / (rate * 0.02);
        h[i] = v; e += v * v;
      }
      var g = 1 / Math.sqrt(e); for (i = 0; i < n; i++) h[i] *= g;
      out.push(h);
    }
    return out;
  }

  /* loudness by job: what repeats is quiet, what happens once may speak */
  var LV = { hover: -46, row: -41, press: -36, check: -35, uncheck: -38, select: -35, section: -34, open: -34, close: -36, forward: -34, back: -36, error: -34, on: -31, off: -34, send: -32, success: -29 };

  /* ---------- the touches: air and glass ---------- */
  function glass(p, at, midi, amp, tau, pan) {
    var f = hz(midi), j = 1 + (p.rnd() - 0.5) * 0.0012;
    p.ring(at, f * j, amp, tau, (pan || 0) - 0.3, 0.0022); p.ring(at, f * 1.0021, amp * 0.55, tau * 1.2, (pan || 0) * -1 + 0.4, 0.004);
    p.ring(at, f * 2.004, amp * 0.20, tau * 0.45, pan, 0.0015); p.ring(at, f * 3.93, amp * 0.13, tau * 0.18, pan, 0.0008); p.ring(at, f * 6.71, amp * 0.05, tau * 0.07, pan);
    return p.air({ at: at, dur: 0.05, f0: 8200, f1: 5200, q: 0.7, amp: amp * 1.1, up: 0.08, pan: pan, wide: 0.5 });
  }
  var PENT = [81, 83, 86, 88, 90, 93, 95, 98, 100]; /* D major, the five notes that sit on every chord underneath */
  function airy(rate) {
    var P = function (sec, seed) { return new Pad(rate, sec, seed); }, c = {}, o;
    c.hover = [0, 1, 2, 3].map(function (n) { return P(0.09, 201 + n).air({ dur: 0.075, f0: 6400 + n * 600, f1: 8200 + n * 500, q: 1.4, amp: 1, up: 0.35, wide: 0.4 }).done(LV.hover); });
    c.row = [0, 1, 2, 3, 4].map(function (n) { var p = P(0.5, 211 + n); p.air({ dur: 0.05, f0: 7600, f1: 5200, q: 1.1, amp: 0.8, up: 0.15, wide: 0.4 }); glass(p, 0.002, PENT[2 + n % 4], 0.22, 0.06, (n % 3 - 1) * 0.3); return p.done(LV.row); });
    c.press = [0, 1, 2].map(function (n) { var p = P(0.3, 221 + n); p.tap(0.001, 3900, 0.8, 1.2, 5, 0); glass(p, 0.001, 81 + [0, 2, 5][n], 0.4, 0.045, 0); return p.done(LV.press); });
    c.check = PENT.map(function (m, n) { return glass(P(1.1, 231 + n), 0.001, m, 1, 0.17, (n - 4) * 0.07).done(LV.check); });
    c.uncheck = PENT.map(function (m, n) { var p = glass(P(0.3, 241 + n), 0.001, m - 12, 1, 0.04, 0); return p.air({ dur: 0.09, f0: 5200, f1: 2600, q: 1, amp: 0.3, up: 0.1, wide: 0.4 }).done(LV.uncheck); });
    c.select = c.check.slice(2, 6);
    c.section = [[81, 88], [83, 90], [78, 86], [81, 93], [74, 81, 86, 90]].map(function (ch, n) { var p = P(2.4, 251 + n); p.air({ dur: 0.6, f0: 1500, f1: 6800, q: 0.9, amp: 0.5, up: 0.6, wide: 0.8 }); ch.forEach(function (m, k) { glass(p, 0.17 + k * 0.085, m, 0.8 - k * 0.12, 0.42, k ? 0.35 : -0.35); }); return p.done(LV.section); });
    o = P(1.5, 261); o.air({ dur: 0.62, f0: 900, f1: 7600, q: 0.8, amp: 0.8, up: 0.7, wide: 0.8 }); glass(o, 0.36, 90, 0.35, 0.25, 0); c.open = [o.done(LV.open)];
    o = P(1.3, 262); o.air({ dur: 0.55, f0: 6800, f1: 700, q: 0.8, amp: 0.8, up: 0.25, wide: 0.8 }); glass(o, 0.02, 83, 0.3, 0.2, 0); c.close = [o.done(LV.close)];
    c.forward = [[81, 86], [83, 88], [86, 90], [88, 93]].map(function (ch, n) { var p = P(1.6, 271 + n); p.air({ dur: 0.2, f0: 3000, f1: 8200, q: 1, amp: 0.6, up: 0.5, wide: 0.6 }); glass(p, 0.02, ch[0], 0.8, 0.2, -0.3); glass(p, 0.105, ch[1], 0.8, 0.28, 0.3); return p.done(LV.forward); });
    o = P(1.3, 275); glass(o, 0.001, 86, 0.7, 0.18, 0.3); glass(o, 0.09, 81, 0.8, 0.22, -0.3); c.back = [o.done(LV.back)];
    o = P(0.8, 281); [0.001, 0.15].forEach(function (t) { glass(o, t, 64, 0.9, 0.055, 0); glass(o, t, 57, 0.5, 0.06, 0); }); c.error = [o.done(LV.error)];
    o = P(2.6, 291); o.air({ dur: 0.7, f0: 1100, f1: 7200, q: 0.8, amp: 0.6, up: 0.6, wide: 0.8 }); glass(o, 0.18, 81, 0.7, 0.4, -0.3); glass(o, 0.30, 86, 0.8, 0.5, 0.3); c.on = [o.done(LV.on)];
    o = P(1.8, 292); o.air({ dur: 0.7, f0: 6200, f1: 600, q: 0.8, amp: 0.3, up: 0.2, wide: 0.8 }); glass(o, 0.001, 86, 0.6, 0.25, 0.3); glass(o, 0.12, 81, 0.7, 0.35, -0.3); c.off = [o.done(LV.off)];
    o = P(1.8, 301); o.air({ dur: 1.0, f0: 700, f1: 9000, q: 0.8, amp: 0.8, up: 0.75, wide: 0.9 }); glass(o, 0.02, 81, 0.4, 0.3, 0); c.send = [o.done(LV.send)];
    o = P(3.6, 302); [74, 81, 86, 90, 93].forEach(function (m, k) { glass(o, 0.001 + k * 0.095, m, 0.8 - k * 0.06, 0.62, (k - 2) * 0.25); }); o.air({ dur: 1.1, f0: 2200, f1: 8800, q: 0.8, amp: 0.1, up: 0.5, wide: 0.9 }); c.success = [o.done(LV.success)];
    return { cues: c, ir: room(rate, 2.3, 0.018, 3800, 9), wet: 0.42 };
  }

  /* ---------- the quiet music underneath. It is exactly 2^20 samples long, so the room can be added in a circle and the loop has no seam ---------- */
  var BED_RATE = 22050, BED_N = 1 << 20;
  function fft(re, im, inv) {
    var n = re.length, i, j = 0, k, l, t;
    for (i = 1; i < n; i++) { var b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (l = 2; l <= n; l <<= 1) {
      var h = l >> 1, a = (inv ? PI2 : -PI2) / l, cs = new Float64Array(h), sn = new Float64Array(h);
      for (k = 0; k < h; k++) { cs[k] = Math.cos(a * k); sn[k] = Math.sin(a * k); }
      for (i = 0; i < n; i += l) for (k = 0; k < h; k++) {
        var p = i + k, q = p + h, x = re[q] * cs[k] - im[q] * sn[k], y = re[q] * sn[k] + im[q] * cs[k];
        re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y;
      }
    }
    if (inv) for (i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  /* both channels at once: left is carried in the real part, right in the imaginary part */
  function roomInCircle(L, R, ir, wet) {
    var n = L.length, re = new Float64Array(n), im = new Float64Array(n), hr = new Float64Array(n), hi = new Float64Array(n), i;
    for (i = 0; i < n; i++) { re[i] = L[i]; im[i] = R[i]; }
    for (i = 0; i < ir[0].length; i++) { hr[i] = ir[0][i]; hi[i] = ir[1][i]; }
    fft(re, im); fft(hr, hi);
    for (i = 0; i <= n >> 1; i++) {
      var j = (n - i) % n; /* i and its mirror are worked out together, so the answer can go back where the question was */
      var lr = (re[i] + re[j]) / 2, li = (im[i] - im[j]) / 2, rr = (im[i] + im[j]) / 2, ri = (re[j] - re[i]) / 2;
      var ar = (hr[i] + hr[j]) / 2, ai = (hi[i] - hi[j]) / 2, br = (hi[i] + hi[j]) / 2, bi = (hr[j] - hr[i]) / 2;
      var xr = lr * ar - li * ai, xi = lr * ai + li * ar, yr = rr * br - ri * bi, yi = rr * bi + ri * br;
      re[i] = xr - yi; im[i] = xi + yr; re[j] = xr + yi; im[j] = yr - xi;
    }
    fft(re, im, true);
    for (i = 0; i < n; i++) { L[i] += re[i] * wet; R[i] += im[i] * wet; }
  }
  function table(slope, top) { var t = new Float32Array(2049); for (var n = 1; n <= top; n++) for (var i = 0; i < 2049; i++) t[i] += Math.sin(PI2 * n * i / 2048) / Math.pow(n, slope); return t; }
  function music() {
    var rate = BED_RATE, N = BED_N, L = new Float32Array(N), R = new Float32Array(N), r = rng(77), i, k;
    var dark = table(2.3, 8), open = table(1.25, 14), beats = 64, beat = N / beats; /* 80.7 beats a minute, 4 bars a chord */
    var chords = [[38, 50, 57, 61, 64, 66], [35, 47, 54, 57, 62, 64], [43, 50, 55, 59, 62, 66], [33, 45, 52, 57, 59, 64]];
    var q = N / 4, over = Math.round(rate * 4.2);
    chords.forEach(function (ch, c) {
      ch.forEach(function (m, v) {
        for (var s = 0; s < (v ? 3 : 1); s++) {
          var f = hz(m) * (v ? 1 + (s - 1) * 0.0021 + (r() - 0.5) * 0.0008 : 1), ph = r() * 2048, inc = f * 2048 / rate, pan = v ? (s - 1) * 0.75 + (r() - 0.5) * 0.3 : 0;
          var pl = Math.cos((pan + 1) * Math.PI / 4), pr = Math.sin((pan + 1) * Math.PI / 4), len = q + over, st = c * q - (over >> 1), amp = v > 1 ? 0.115 * (v > 3 ? 0.85 : 1) : v ? 0.07 : 0.13, lw = PI2 * (0.07 + r() * 0.06) / rate, lp = r() * PI2;
          for (i = 0; i < len; i++) {
            var e = i < over ? 0.5 - 0.5 * Math.cos(Math.PI * i / over) : i > len - over ? 0.5 - 0.5 * Math.cos(Math.PI * (len - i) / over) : 1;
            ph += inc * (1 + 0.0009 * Math.sin(lw * i * 3 + lp)); if (ph >= 2048) ph -= 2048;
            var a = ph | 0, w = ph - a, d = dark[a] + (dark[a + 1] - dark[a]) * w, x = d;
            if (v) { var br = 0.16 + 0.14 * Math.sin(lw * i + lp); x = d * (1 - br) + (open[a] + (open[a + 1] - open[a]) * w) * br; }
            x *= e * amp; var o = st + i; o = o < 0 ? o + N : o >= N ? o - N : o; L[o] += x * pl; R[o] += x * pr;
          }
        }
      });
      /* a slow, uneven pattern of soft plucks, each answered twice by an echo on the other side */
      var up = [ch[3] + 12, ch[4] + 12, ch[5] + 12, ch[2] + 12, ch[4] + 12, ch[3] + 24, ch[5] + 12];
      [0, 1.5, 3, 5.5, 7, 8.5, 11, 12.5, 14].forEach(function (b, n) {
        if ((c === 1 && n === 3) || (c === 3 && n === 5)) return;
        var p = new Pad(rate, 1.7, 900 + c * 20 + n), m = up[(n * 3 + c) % up.length], vel = 0.10 * (0.7 + 0.5 * r());
        p.ring(0.002, hz(m), vel, 0.26, 0, 0.005); p.ring(0.002, hz(m) * 2.002, vel * 0.30, 0.11, 0, 0.004); p.ring(0.002, hz(m) * 3.01, vel * 0.12, 0.05, 0, 0.003);
        for (k = 0; k < 4; k++) {
          var at = Math.round((c * 16 + b + k * 0.75) * beat), g = Math.pow(0.46, k), pn = (k % 2 ? 0.7 : -0.35) * (n % 2 ? -1 : 1), a = Math.cos((pn + 1) * Math.PI / 4) * g, z = Math.sin((pn + 1) * Math.PI / 4) * g;
          for (i = 0; i < p.n; i++) { var o = (at + i) % N; L[o] += p.L[i] * 1.41 * a; R[o] += p.L[i] * 1.41 * z; }
        }
      });
    });
    roomInCircle(L, R, room(rate, 3.4, 0.03, 2400, 21), 0.75);
    /* a breath of air so silence between notes is never digital */
    for (k = 0; k < 2; k++) { var X = k ? R : L, s1 = 0, s2 = 0, y = 0; for (i = -2000; i < N; i++) { var z0 = r() * 2 - 1; s1 += 0.35 * (z0 - s1); s2 += 0.05 * (s1 - s2); y = s1 - s2; if (i >= 0) X[i] += y * 0.0016 * Math.min(1, i / 4000, (N - i) / 4000) ; } }
    var g = dB(-37 - loud([L, R], rate, true)); for (i = 0; i < N; i++) { L[i] *= g; R[i] *= g; }
    return [L, R];
  }

  return { BED_RATE: BED_RATE, cues: airy, bed: music, loud: loud, fft: fft };
});
