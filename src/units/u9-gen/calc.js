/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 9단원 계산 모음 — 가우시안 혼합(EM)·최대 가능도·n-그램·마르코프·변수 변환·오토인코더·GAN·확산 모델. DOM 을 쓰지 않는다.
import { rng, mean, sigmoid, normalPdf, eigSym } from '../../lib/math.js';

/* ───────── 1. 2차원 가우시안과 혼합 ───────── */

const det2 = (S) => S[0][0] * S[1][1] - S[0][1] * S[0][1];
/** 2차원 정규 분포 로그 밀도 */
export function logGauss2D(x, mu, S) {
  const d = det2(S), dx = x[0] - mu[0], dy = x[1] - mu[1];
  const q = (S[1][1] * dx * dx - 2 * S[0][1] * dx * dy + S[0][0] * dy * dy) / d;
  return -Math.log(2 * Math.PI) - 0.5 * Math.log(d) - 0.5 * q;
}
/** 2차원 정규 난수 하나(촐레스키 분해) */
export function sampleGauss2D(mu, S, r) {
  const l11 = Math.sqrt(S[0][0]), l21 = S[0][1] / l11, l22 = Math.sqrt(Math.max(1e-12, S[1][1] - l21 * l21));
  const z0 = r.normal(), z1 = r.normal();
  return [mu[0] + l11 * z0, mu[1] + l21 * z0 + l22 * z1];
}
/** 점들의 평균과 공분산(최대 가능도 추정: n 으로 나눈다) */
export function fitGaussian2D(pts) {
  const n = pts.length, mx = mean(pts.map((p) => p[0])), my = mean(pts.map((p) => p[1]));
  let a = 0, b = 0, c = 0;
  for (const [x, y] of pts) { a += (x - mx) ** 2; b += (x - mx) * (y - my); c += (y - my) ** 2; }
  return { mu: [mx, my], cov: [[a / n + 1e-6, b / n], [b / n, c / n + 1e-6]] };
}
/** 혼합 분포에서 n 개 뽑기. comps = [{ w, mu, cov }] */
export function sampleMixture(comps, n, r) {
  const tot = comps.reduce((s, c) => s + c.w, 0), out = [];
  for (let i = 0; i < n; i++) {
    let u = r.rand() * tot, k = 0;
    while (k < comps.length - 1 && u > comps[k].w) { u -= comps[k].w; k++; }
    out.push(sampleGauss2D(comps[k].mu, comps[k].cov, r));
  }
  return out;
}
export function logLikMixture(data, comps) {
  let s = 0;
  for (const x of data) { let t = 0; for (const c of comps) t += c.w * Math.exp(logGauss2D(x, c.mu, c.cov)); s += Math.log(Math.max(t, 1e-300)); }
  return s;
}
export function mixturePdf(x, comps) { let t = 0; for (const c of comps) t += c.w * Math.exp(logGauss2D(x, c.mu, c.cov)); return t; }
/** EM 알고리즘 한 걸음: E(책임도 계산) → M(평균·공분산·비율 다시 맞추기) */
export function emStep(data, comps) {
  const n = data.length, K = comps.length;
  const g = data.map((x) => { const l = comps.map((c) => c.w * Math.exp(logGauss2D(x, c.mu, c.cov))); const s = l.reduce((a, v) => a + v, 0) || 1e-300; return l.map((v) => v / s); });
  return comps.map((_, k) => {
    let Nk = 0, mx = 0, my = 0;
    for (let i = 0; i < n; i++) { Nk += g[i][k]; mx += g[i][k] * data[i][0]; my += g[i][k] * data[i][1]; }
    Nk = Math.max(Nk, 1e-9); mx /= Nk; my /= Nk;
    let a = 0, b = 0, c = 0;
    for (let i = 0; i < n; i++) { const dx = data[i][0] - mx, dy = data[i][1] - my, w = g[i][k]; a += w * dx * dx; b += w * dx * dy; c += w * dy * dy; }
    return { w: Nk / n, mu: [mx, my], cov: [[a / Nk + 0.01, b / Nk], [b / Nk, c / Nk + 0.01]] };
  });
}
/** 처음 평균을 데이터에서 멀리 떨어진 점으로(k-means++ 비슷) */
export function initMixture(data, K, seed = 1) {
  const r = rng(seed), mus = [data[r.int(0, data.length - 1)]];
  while (mus.length < K) {
    const d2 = data.map((x) => Math.min(...mus.map((m) => (x[0] - m[0]) ** 2 + (x[1] - m[1]) ** 2)));
    const tot = d2.reduce((a, v) => a + v, 0); let u = r.rand() * tot, i = 0;
    while (i < data.length - 1 && u > d2[i]) { u -= d2[i]; i++; }
    mus.push(data[i]);
  }
  return mus.map((mu) => ({ w: 1 / K, mu: mu.slice(), cov: [[1, 0], [0, 1]] }));
}
/** 타원(공분산의 1 표준편차 선)을 그릴 점들 */
export function ellipsePoints(mu, S, k = 1, n = 60) {
  const { values, vectors } = eigSym(S), pts = [];
  for (let i = 0; i <= n; i++) {
    const t = (2 * Math.PI * i) / n, a = k * Math.sqrt(Math.max(values[0], 0)) * Math.cos(t), b = k * Math.sqrt(Math.max(values[1], 0)) * Math.sin(t);
    pts.push([mu[0] + a * vectors[0][0] + b * vectors[1][0], mu[1] + a * vectors[0][1] + b * vectors[1][1]]);
  }
  return pts;
}

/* ───────── 2. 최대 가능도 추정(1차원 정규) ───────── */

export const logLik = (xs, mu, sigma) => xs.reduce((s, x) => s + (-0.5 * Math.log(2 * Math.PI) - Math.log(sigma) - (x - mu) ** 2 / (2 * sigma * sigma)), 0);
/** ∂ℓ/∂μ, ∂ℓ/∂σ */
export function gradLogLik(xs, mu, sigma) {
  let gm = 0, gs = 0;
  for (const x of xs) { gm += (x - mu) / (sigma * sigma); gs += (x - mu) ** 2 / sigma ** 3 - 1 / sigma; }
  return [gm, gs];
}
/** 닫힌 식 해: μ̂ = 표본 평균, σ̂ = √(편차 제곱의 평균) */
export function mleNormal(xs) { const m = mean(xs); return { mu: m, sigma: Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) }; }
/** 가능도를 키우는 쪽으로 한 걸음(경사 상승). 걸음 크기는 σ² 로 보정해 안정적으로 */
export function ascendStep(xs, mu, sigma, lr = 0.25) {
  const n = xs.length, [gm, gs] = gradLogLik(xs, mu, sigma);
  return { mu: mu + (lr * sigma * sigma * gm) / n, sigma: Math.max(0.05, sigma + (lr * sigma * sigma * gs) / (2 * n)) };
}

/* ───────── 3. n-그램 언어 모델(글자 단위) ───────── */

/** 글자 n-그램 세기: 앞의 (n−1)글자 → 다음 글자 개수 */
export function buildNgram(text, n) {
  const chars = [...text], M = new Map();
  for (let i = n - 1; i < chars.length; i++) {
    const ctx = chars.slice(i - n + 1, i).join(''), ch = chars[i];
    if (!M.has(ctx)) M.set(ctx, new Map());
    const m = M.get(ctx); m.set(ch, (m.get(ch) || 0) + 1);
  }
  return M;
}
/** 문맥 뒤에 올 글자의 확률. 모르는 문맥이면 한 글자씩 줄여서 찾는다(백오프). 온도 T: p ∝ count^(1/T) */
export function nextProbs(model, n, context, T = 1) {
  const chars = [...context];
  for (let len = Math.min(n - 1, chars.length); len >= 0; len--) {
    const ctx = chars.slice(chars.length - len).join('');
    // 모델은 길이 n−1 문맥만 갖고 있으므로, 짧은 문맥은 접두 일치로 합쳐 센다
    const 합 = new Map();
    if (len === n - 1) { const m = model.get(ctx); if (m) for (const [ch, c] of m) 합.set(ch, c); }
    else for (const [k, m] of model) if (k.endsWith(ctx)) for (const [ch, c] of m) 합.set(ch, (합.get(ch) || 0) + c);
    if (합.size) {
      const arr = [...합.entries()].map(([ch, c]) => ({ ch, c, w: c ** (1 / Math.max(T, 0.03)) }));
      const tot = arr.reduce((s, x) => s + x.w, 0), cnt = arr.reduce((s, x) => s + x.c, 0);
      return { probs: arr.map((x) => ({ ch: x.ch, c: x.c, p: x.w / tot })).sort((a, b) => b.p - a.p || b.c - a.c), used: len, count: cnt };
    }
  }
  return { probs: [], used: 0, count: 0 };
}
export const entropy = (ps) => -ps.reduce((s, x) => s + (x.p > 0 ? x.p * Math.log2(x.p) : 0), 0);
export function sampleProbs(probs, r) { let u = r.rand(); for (const x of probs) { if ((u -= x.p) <= 0) return x.ch; } return probs.length ? probs[probs.length - 1].ch : ''; }

/* ───────── 4. 마르코프 체인 ───────── */

/** 분포 한 걸음: π' = π P */
export function stepDist(pi, P) { return P[0].map((_, j) => pi.reduce((s, v, i) => s + v * P[i][j], 0)); }
/** 멱 반복으로 정상 분포 구하기 */
export function stationary(P, iters = 5000) {
  let pi = P.map(() => 1 / P.length);
  for (let t = 0; t < iters; t++) { const nx = stepDist(pi, P); const d = nx.reduce((s, v, i) => s + Math.abs(v - pi[i]), 0); pi = nx; if (d < 1e-13) break; }
  return pi;
}
/** 전이 확률표를 따라 걷기 */
export function walk(P, start, n, r) {
  const path = [start]; let s = start;
  for (let t = 0; t < n; t++) { let u = r.rand(), j = 0; while (j < P[s].length - 1 && u > P[s][j]) { u -= P[s][j]; j++; } s = j; path.push(s); }
  return path;
}
/** 시작 분포에서 정상 분포와의 차이(전체 변동 거리)가 eps 아래가 되는 걸음 수 */
export function mixingTime(P, start, eps = 0.01, max = 500) {
  const st = stationary(P); let pi = P.map((_, i) => (i === start ? 1 : 0));
  for (let t = 0; t <= max; t++) { const tv = 0.5 * pi.reduce((s, v, i) => s + Math.abs(v - st[i]), 0); if (tv < eps) return t; pi = stepDist(pi, P); }
  return Infinity;
}

/* ───────── 5. 변수 변환과 오토인코더 ───────── */

/** 뒤집을 수 있는 함수: x = s·z + m + a·tanh(z) (s + a > 0 이면 단조 증가) */
export const flowF = (z, s, m, a) => s * z + m + a * Math.tanh(z);
export const flowDF = (z, s, a) => s + a * (1 - Math.tanh(z) ** 2);
export function flowInv(x, s, m, a) { let lo = -40, hi = 40; for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (flowF(mid, s, m, a) < x) lo = mid; else hi = mid; } return (lo + hi) / 2; }
/** 변환 뒤 밀도: p_x(x) = p_z(z) / |f'(z)|, z = f⁻¹(x) */
export function flowDensity(x, s, m, a) { const z = flowInv(x, s, m, a); return normalPdf(z) / Math.abs(flowDF(z, s, a)); }
export const det2x2 = (A) => A[0][0] * A[1][1] - A[0][1] * A[1][0];

/** 기울어진 타원 모양 2차원 데이터 */
export function makeTilted(n = 80, angleDeg = 35, major = 1.6, minor = 0.3, seed = 4, center = [0.4, 0.2]) {
  const r = rng(seed), a = (angleDeg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return Array.from({ length: n }, () => { const u = r.normal(0, major), v = r.normal(0, minor); return [center[0] + u * c - v * s, center[1] + u * s + v * c]; });
}
/** 방향 θ 로 한 직선에 정사영해서 복원했을 때의 평균 제곱 오차 */
export function reconError(data, angle) {
  const m = [mean(data.map((p) => p[0])), mean(data.map((p) => p[1]))], c = Math.cos(angle), s = Math.sin(angle);
  return mean(data.map(([x, y]) => { const dx = x - m[0], dy = y - m[1], z = dx * c + dy * s; return (dx - z * c) ** 2 + (dy - z * s) ** 2; }));
}
/** 오차가 가장 작은 방향(= 주성분 방향) */
export function pcaAngle(data) {
  const m = [mean(data.map((p) => p[0])), mean(data.map((p) => p[1]))];
  let a = 0, b = 0, c = 0; for (const [x, y] of data) { a += (x - m[0]) ** 2; b += (x - m[0]) * (y - m[1]); c += (y - m[1]) ** 2; }
  return 0.5 * Math.atan2(2 * b, a - c);
}
/** 1차원 정규 q = N(μ, σ²) 와 N(0,1) 사이의 KL 발산 */
export const klNormal = (mu, sigma) => 0.5 * (mu * mu + sigma * sigma - 1 - Math.log(sigma * sigma));

/* ───────── 6. 작은 1차원 GAN ───────── */

export function ganInit() { return { a: 0.6, b: -1.0, w2: 0, w1: 0, c: 0 }; }
const 로짓 = (st, x) => st.w2 * x * x + st.w1 * x + st.c;
export const ganD = (st, x) => sigmoid(로짓(st, x));
export function sampleReal(cfg, r) { return cfg.bimodal ? (r.rand() < 0.5 ? r.normal(cfg.muR - 2.2, cfg.sigR * 0.6) : r.normal(cfg.muR + 2.2, cfg.sigR * 0.6)) : r.normal(cfg.muR, cfg.sigR); }
/** GAN 훈련 한 걸음(판별자 kD 번 → 생성자 1번). 돌려주는 값: 손실 */
export function ganStep(st, cfg, r) {
  const B = cfg.batch || 64, eps = 1e-7; let lossD = 0, lossG = 0;
  for (let k = 0; k < (cfg.kD || 1); k++) {
    const g = [0, 0, 0]; lossD = 0;
    for (let i = 0; i < B; i++) {
      const xr = sampleReal(cfg, r), xf = st.a * r.normal() + st.b, pr = ganD(st, xr), pf = ganD(st, xf);
      g[0] += ((1 - pr) * xr * xr - pf * xf * xf) / B; g[1] += ((1 - pr) * xr - pf * xf) / B; g[2] += ((1 - pr) - pf) / B;
      lossD += (-Math.log(pr + eps) - Math.log(1 - pf + eps)) / B;
    }
    st.w2 += cfg.lrD * g[0]; st.w1 += cfg.lrD * g[1]; st.c += cfg.lrD * g[2];
    st.w2 = Math.max(-3, Math.min(3, st.w2));
  }
  let ga = 0, gb = 0; lossG = 0;
  for (let i = 0; i < B; i++) {
    const z = r.normal(), x = st.a * z + st.b, p = ganD(st, x), ds = 2 * st.w2 * x + st.w1;
    ga += ((1 - p) * ds * z) / B; gb += ((1 - p) * ds) / B; lossG += -Math.log(p + eps) / B;
  }
  st.a += cfg.lrG * ga; st.b += cfg.lrG * gb; st.a = Math.max(0.05, st.a);
  return { lossD, lossG };
}

/* ───────── 7. 확산 모델 ───────── */

/** 2차원 점구름 모양: heart · star · ring */
export function shapePoints(kind, n = 400, seed = 2) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / n + r.rand() * 0.02;
    if (kind === 'heart') {
      const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t), k = 0.78 + 0.22 * r.rand();
      out.push([(x / 10.5) * k, ((y - 2) / 10.5) * k + 0.05]);
    } else if (kind === 'star') {
      const seg = (t / (2 * Math.PI)) * 10, i0 = Math.floor(seg) % 10, f = seg - Math.floor(seg), r0 = i0 % 2 ? 0.55 : 1.5, r1 = (i0 + 1) % 2 ? 0.55 : 1.5;
      const a0 = (i0 * Math.PI) / 5 + Math.PI / 2, a1 = ((i0 + 1) * Math.PI) / 5 + Math.PI / 2;
      const k = 0.9 + 0.1 * r.rand();
      out.push([(r0 * Math.cos(a0) * (1 - f) + r1 * Math.cos(a1) * f) * k, (r0 * Math.sin(a0) * (1 - f) + r1 * Math.sin(a1) * f) * k]);
    } else {
      const R = i % 2 ? 1.5 : 0.8; out.push([R * Math.cos(t) + r.normal(0, 0.03), R * Math.sin(t) + r.normal(0, 0.03)]);
    }
  }
  return out;
}
/** 잡음 계획: 선형 β, ᾱ_t = ∏(1−β). 돌려주는 값 abar[0..T] (abar[0] = 1) */
export function schedule(T = 100, b0 = 0.005, b1 = 0.12) {
  const beta = Array.from({ length: T }, (_, i) => b0 + ((b1 - b0) * i) / (T - 1)), abar = [1];
  for (let i = 0; i < T; i++) abar.push(abar[i] * (1 - beta[i]));
  return { beta, abar, T };       // beta[t−1] 이 t 번째 걸음의 β_t
}
/** 앞으로 가기: x_t = √ᾱ x0 + √(1−ᾱ) ε */
export const forwardNoise = (x0, eps, ab) => [Math.sqrt(ab) * x0[0] + Math.sqrt(1 - ab) * eps[0], Math.sqrt(ab) * x0[1] + Math.sqrt(1 - ab) * eps[1]];
/** 잡음 낀 데이터 분포의 정확한 점수 ∇ log p_t(x) (데이터가 N 개 점이라 계산할 수 있다) */
export function exactScore(x, data, ab) {
  const sa = Math.sqrt(ab), s2 = 1 - ab; let mx = -Infinity;
  const lw = data.map((d) => { const v = -((x[0] - sa * d[0]) ** 2 + (x[1] - sa * d[1]) ** 2) / (2 * s2); if (v > mx) mx = v; return v; });
  let Z = 0, ax = 0, ay = 0;
  for (let i = 0; i < data.length; i++) { const w = Math.exp(lw[i] - mx); Z += w; ax += w * (sa * data[i][0] - x[0]); ay += w * (sa * data[i][1] - x[1]); }
  return [ax / Z / s2, ay / Z / s2];
}
/** 되돌아가기 한 걸음 t → t−1 (DDPM): x' = (x + β_t·score)/√α_t + √β̃_t·z */
export function reverseStep(x, t, data, sch, r) {
  const beta = sch.beta[t - 1], alpha = 1 - beta, sc = exactScore(x, data, sch.abar[t]);
  const mx = (x[0] + beta * sc[0]) / Math.sqrt(alpha), my = (x[1] + beta * sc[1]) / Math.sqrt(alpha);
  if (t === 1) return [mx, my];
  const vt = (beta * (1 - sch.abar[t - 1])) / (1 - sch.abar[t]), sd = Math.sqrt(vt);
  return [mx + sd * r.normal(), my + sd * r.normal()];
}

/* ───────── 8. 메트로폴리스 표본 추출(MCMC 맛보기) ───────── */

/** 두 봉우리 목표 분포(정규화 안 된 밀도) */
export const bimodalTarget = (x) => 0.6 * normalPdf(x, -2, 0.7) + 0.4 * normalPdf(x, 2.2, 0.9);
/** 메트로폴리스: x' = x + N(0, w²), 확률 min(1, p(x')/p(x)) 로 받아들인다 */
export function metropolis(target, n, w, x0, r) {
  const xs = []; let x = x0, acc = 0;
  for (let i = 0; i < n; i++) {
    const y = x + r.normal(0, w);
    if (r.rand() < Math.min(1, target(y) / Math.max(target(x), 1e-300))) { x = y; acc++; }
    xs.push(x);
  }
  return { xs, rate: acc / n };
}
