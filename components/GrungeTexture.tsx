"use client";

/**
 * Procedural grunge-dot texture generator — exact port of base44's
 * texture.worker "dots" algorithm (kind: grunge-cover-code, seed=7).
 *
 * Runs once on the client, generates a 512×512 canvas tile, converts it
 * to a data-URL, and sets it as `--kprc-weave-img` on <html>. This makes
 * the texture *generated* (not a static image file) and identical to
 * base44's runtime-generated blob on every page load.
 *
 * Deterministic: same seed → same pixels (FNV-1a hash: 7d232a6b).
 */

/* ── base44 texture.worker port (minified, kept compact) ── */
function P(t: number) {
  let s = t >>> 0;
  return () => {
    s = (s + 1831565813) >>> 0;
    let o = s;
    o = Math.imul(o ^ (o >>> 15), o | 1);
    o ^= o + Math.imul(o ^ (o >>> 7), o | 61);
    return ((o ^ (o >>> 14)) >>> 0) / 4294967296;
  };
}
function j(t: number, s: () => number) {
  const o = Math.max(1, Math.round(512 / t));
  const r = Float64Array.from({ length: o * o }, () => s() * 2 - 1);
  const e = (a: number, n: number) => r[(((n % o) + o) % o) * o + (((a % o) + o) % o)];
  return (a: number, n: number) => {
    const c = (a / 512) * o, f = (n / 512) * o;
    const l = Math.floor(c), h = Math.floor(f);
    const i = (c - l) * (c - l) * (3 - 2 * (c - l));
    const u = (f - h) * (f - h) * (3 - 2 * (f - h));
    const g = e(l, h) + (e(l + 1, h) - e(l, h)) * i;
    const E = e(l, h + 1) + (e(l + 1, h + 1) - e(l, h + 1)) * i;
    return g + (E - g) * u;
  };
}
const G = (t: number, s: number) => (((s % 512) + 512) % 512) * 512 + (((t % 512) + 512) % 512);
const C = (t: number, s: number): number => (s ? C(s, t % s) : Math.abs(t));
function X(t: number, s: number) {
  const o = 512 / t, r = (s * Math.PI) / 180;
  const e = o * Math.cos(r), a = o * Math.sin(r);
  let n = { m: Math.round(e), n: Math.round(a), err: Infinity };
  for (let f = -2; f <= 2; f++)
    for (let l = -2; l <= 2; l++) {
      const h = Math.round(e) + f, i = Math.round(a) + l;
      const u = Math.hypot(h - e, i - a);
      if (C(h, i) === 1 && u < n.err) n = { m: h, n: i, err: u };
    }
  const c = n.m * n.m + n.n * n.n;
  return { m: n.m, n: n.n, D: c, pitch: 512 / Math.sqrt(c) };
}
const x = 256, D = 4;
function Y(t: number, s: number) {
  const o = new Float32Array(x * x);
  for (let r = 0; r < x; r++)
    for (let e = 0; e < x; e++) {
      const a = (e / x) * D, n = (r / x) * D;
      o[r * x + e] = Math.exp(-((a ** t + n ** t) ** (s / t)));
    }
  return (r: number, e: number) => {
    const a = (r / D) * x, n = (e / D) * x;
    if (a >= x - 1 || n >= x - 1) return 0;
    const c = a | 0, f = n | 0;
    const l = a - c, h = n - f;
    const i = f * x + c;
    const u = o[i] + (o[i + 1] - o[i]) * l;
    const g = o[i + x] + (o[i + x + 1] - o[i + x]) * l;
    return u + (g - u) * h;
  };
}
function Z(t: Float32Array, s: any, o: () => number) {
  const r = Math.round(1.835008 * (s.spots / 100));
  const e = s.spotDepth / 100;
  const a = (n: number, c: number, f: number, l: number) => {
    const h = Math.ceil(f * 2.5);
    for (let i = -h; i <= h; i++)
      for (let u = -h; u <= h; u++) {
        const g = Math.round(n) + u, E = Math.round(c) + i;
        const I = Math.min(1, l * Math.exp(-((g - n) ** 2 + (E - c) ** 2) / (2 * f * f)));
        const M = G(g, E);
        t[M] -= (t[M] - 15) * I;
      }
  };
  for (let n = 0; n < r; n++) {
    const c = o() * 512, f = o() * 512;
    const l = Math.min(1, (0.55 + o() * 0.45) * e);
    a(c, f, 1.6 + o() * 1.8, 0.3 * l);
    const h = o() < 0.6 ? 1 : 2;
    for (let i = 0; i < h; i++) {
      const u = o() * Math.PI, g = 2 + o() * 6;
      const E = c + (o() - 0.5) * 3, I = f + (o() - 0.5) * 3;
      for (let M = -g / 2; M <= g / 2; M += 0.6)
        a(E + Math.cos(u) * M, I + Math.sin(u) * M, 0.8, 0.42 * l);
    }
  }
}
function H(t: any) {
  const o = P(t.seed);
  const { m: r, n: e, D: a, pitch: n } = X(t.pitch, t.angle);
  const c = t.variation / 100;
  const f = new Float32Array(a), l = new Float32Array(a), h = new Float32Array(a), i = new Float32Array(a);
  for (let d = 0; d < a; d++) {
    f[d] = (o() * 2 - 1) * t.jitter;
    l[d] = (o() * 2 - 1) * t.jitter;
    h[d] = 1 / ((t.size / 100) * n * 0.5 * (1 + (o() * 2 - 1) * c * 0.5));
    i[d] = t.depth * (1 + (o() * 2 - 1) * c);
  }
  const u = j(t.warpScale, o), g = j(t.warpScale, o);
  const E = j(96, o), I = j(32, o);
  const M = Y(2 + (t.squareness / 100) * 6, 2 + (t.hardness / 100) * 10);
  const y = new Float32Array(512 * 512);
  for (let d = 0; d < 512; d++)
    for (let T = 0; T < 512; T++) {
      const L = T + u(T, d) * t.warp, A = d + g(T, d) * t.warp;
      const m = (L * r + A * e) / 512, N = (A * r - L * e) / 512;
      const k = Math.floor(m), ht = Math.floor(N);
      let _ = 0;
      for (let q = 0; q <= 1; q++)
        for (let B = 0; B <= 1; B++) {
          const O = k + B, W = ht + q;
          const S = (((r * O - e * W) % a) + a) % a;
          const ft = Math.abs((m - O) * n - f[S]) * h[S];
          const it = Math.abs((N - W) * n - l[S]) * h[S];
          const V = i[S] * M(ft, it);
          if (V > _) _ = V;
        }
      y[d * 512 + T] = t.tone - _ + (E(T, d) * 0.7 + I(T, d) * 0.3) * t.mottle * 1.6;
    }
  Z(y, t, P(t.seed ^ 1594842895));
  const w = Float32Array.from({ length: 512 * 512 }, () => o() * 2 - 1);
  const p = new Float32Array(512 * 512);
  const b = (t.grain * 2.4) / 6;
  for (let d = 0; d < 512; d++) {
    const T = ((d + 512 - 1) % 512) * 512;
    const L = d * 512, A = ((d + 1) % 512) * 512;
    for (let m = 0; m < 512; m++) {
      const N = (m + 512 - 1) % 512, k = (m + 1) % 512;
      p[L + m] = y[L + m] + (w[L + m] * 2 + w[L + N] + w[L + k] + w[T + m] + w[A + m]) * b;
    }
  }
  return p;
}

/* ── public API ── */
const PARAMS = {
  tone: 199, pitch: 3.8, angle: -14.4, size: 62,
  squareness: 30, hardness: 25, depth: 142,
  variation: 30, jitter: 0.15, warp: 0.7,
  warpScale: 384, grain: 16, mottle: 9,
  spots: 100, spotDepth: 100, seed: 7,
};

/**
 * Generates the 512×512 grunge-dot tile on a canvas and returns a data URL.
 * Falls back to the static PNG if canvas is unavailable (SSR, very old browsers).
 */
function generateGrungeDataURL(): string | null {
  try {
    const vals = H(PARAMS);
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const imageData = ctx.createImageData(512, 512);
    for (let r = 0; r < 512 * 512; r++) {
      const v = Math.max(0, Math.min(255, vals[r]));
      imageData.data[r * 4] = v;
      imageData.data[r * 4 + 1] = v;
      imageData.data[r * 4 + 2] = v;
      imageData.data[r * 4 + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

/**
 * One-shot client component: generates the grunge texture and injects it
 * as `--kprc-weave-img` on `<html>`. Deterministic — same output every load.
 */
export function GrungeTextureProvider() {
  if (typeof document === "undefined") return null;

  const url = generateGrungeDataURL();
  if (url) {
    document.documentElement.style.setProperty("--kprc-weave-img", `url("${url}")`);
  }

  return null;
}
