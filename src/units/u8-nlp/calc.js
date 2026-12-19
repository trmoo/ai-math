/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 8단원 계산 모음 — 단어 세기·벡터화·임베딩·어텐션·시계열·금융 시뮬레이션. DOM 을 쓰지 않아 node 시험에서 그대로 부른다.
import { rng, dot, norm, cosine, softmax, mean, std, linearFit } from '../../lib/math.js';

/* ───────── 1. 단어 세기와 지프의 법칙 ───────── */

const 한글조사_긴것 = ['에서', '으로', '에게', '까지', '부터', '처럼', '보다'];
const 한글조사_짧은것 = ['은', '는', '을', '를', '가'];          // 거의 늘 조사로 쓰이는 글자
const 한글조사_조심 = ['이', '의', '에', '도', '로', '과', '와', '만'];  // 낱말 끝글자일 수도 있어 3글자 이상일 때만 뗀다
export const 불용어 = new Set(['그리고', '그런데', '하지만', '그래서', '그', '이', '저', '것', '수', '더', '또', '매우', '정말', '아주', '나']);

/** 아주 단순한 조사 떼기(규칙만 쓴 어림 — 진짜 형태소 분석기는 훨씬 정교하다) */
export function stripParticle(w) {
  for (const s of 한글조사_긴것) if (w.length >= s.length + 2 && w.endsWith(s)) return w.slice(0, -s.length);
  if (w.length >= 2 && 한글조사_짧은것.includes(w[w.length - 1])) return w.slice(0, -1);
  if (w.length >= 3 && 한글조사_조심.includes(w[w.length - 1])) return w.slice(0, -1);
  return w;
}

/** 글 → 낱말 목록. 띄어쓰기로 자르고 문장부호를 지운다. */
export function tokenize(text, { particles = false, stop = false } = {}) {
  let t = String(text).replace(/[.,!?…"'“”‘’()~·\-—:;]/g, ' ').split(/\s+/).filter(Boolean);
  if (particles) t = t.map(stripParticle);
  if (stop) t = t.filter((w) => !불용어.has(w));
  return t;
}

/** 낱말별 개수 — 많은 순(같으면 가나다순). [{w, c}] */
export function wordCounts(tokens) {
  const m = new Map();
  for (const w of tokens) m.set(w, (m.get(w) || 0) + 1);
  return [...m.entries()].map(([w, c]) => ({ w, c })).sort((a, b) => b.c - a.c || a.w.localeCompare(b.w, 'ko'));
}

/** 순위–빈도를 로그-로그로 맞춘 직선: log10 f = slope · log10 rank + intercept */
export function fitPower(counts, minRank = 1, maxRank = Infinity) {
  const xs = [], ys = [];
  counts.forEach(({ c }, i) => { const r = i + 1; if (r >= minRank && r <= maxRank && c > 0) { xs.push(Math.log10(r)); ys.push(Math.log10(c)); } });
  if (xs.length < 2) return { slope: 0, intercept: 0, r2: 0, n: xs.length };
  const { a, b } = linearFit(xs, ys);
  const my = mean(ys); let sst = 0, sse = 0;
  xs.forEach((x, i) => { sst += (ys[i] - my) ** 2; sse += (ys[i] - (a * x + b)) ** 2; });
  return { slope: a, intercept: b, r2: sst ? 1 - sse / sst : 1, n: xs.length };
}

const 음절 = ['가', '나', '다', '라', '마', '바', '사', '아', '자', '하', '고', '노', '도', '로', '모', '보', '소', '오', '조', '호', '구', '누', '두', '루', '무', '부', '수', '우', '주', '후'];
/** 만들어 낸 낱말 이름 — 번호 i → 「가나」 「나가」 … (뜻 없는 이름) */
export function fakeWord(i) { return 음절[i % 30] + 음절[Math.floor(i / 30) % 30] + (i >= 900 ? 음절[Math.floor(i / 900) % 30] : ''); }

/** 지프 꼴(확률 ∝ 1/k^s)에서 낱말 N 개를 뽑는다. 어휘 V 개. */
export function zipfTokens(V, N, s = 1, seed = 1) {
  const r = rng(seed);
  const w = Array.from({ length: V }, (_, k) => 1 / (k + 1) ** s);
  const tot = w.reduce((a, x) => a + x, 0);
  const cdf = []; let acc = 0;
  for (const x of w) { acc += x / tot; cdf.push(acc); }
  const out = [];
  for (let i = 0; i < N; i++) {
    const u = r.rand(); let lo = 0, hi = V - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] >= u) hi = mid; else lo = mid + 1; }
    out.push(fakeWord(lo));
  }
  return out;
}

/* ───────── 2. BoW · TF-IDF · 코사인 ───────── */

/** 낱말 상자 만들기: 문서 목록(토큰 배열들) → 어휘(처음 나온 순) */
export function buildVocab(docs) {
  const seen = new Set(), vocab = [];
  for (const d of docs) for (const w of d) if (!seen.has(w)) { seen.add(w); vocab.push(w); }
  return vocab;
}
/** 낱말 개수 행렬(문서 × 낱말) */
export function bowMatrix(docs, vocab) {
  const idx = new Map(vocab.map((w, i) => [w, i]));
  return docs.map((d) => { const row = new Array(vocab.length).fill(0); for (const w of d) row[idx.get(w)]++; return row; });
}
/** idf = ln((1+N)/(1+df)) + 1  (df: 그 낱말이 나온 문서 수) */
export function idfVector(B) {
  const N = B.length;
  return B[0].map((_, j) => { let df = 0; for (const row of B) if (row[j] > 0) df++; return Math.log((1 + N) / (1 + df)) + 1; });
}
export function tfidfMatrix(B) { const idf = idfVector(B); return B.map((row) => row.map((c, j) => c * idf[j])); }
export function cosineMatrix(M) { return M.map((a) => M.map((b) => cosine(a, b))); }
export function angleDeg(a, b) { return (Math.acos(Math.max(-1, Math.min(1, cosine(a, b)))) * 180) / Math.PI; }

/* ───────── 3. 임베딩 ───────── */

/** 손으로 만든 3차원 「뜻 좌표」: [성별(남↔여), 생명(사물↔사람), 크기·힘] — 지어낸 값이에요 */
export const 임베딩표 = {
  왕: [-1.0, 1.5, 2.0], 여왕: [1.0, 1.5, 2.0], 남자: [-1.0, 1.5, 0.3], 여자: [1.0, 1.5, 0.3],
  소년: [-1.0, 1.5, -0.7], 소녀: [1.0, 1.5, -0.7], 아빠: [-1.0, 1.4, 0.9], 엄마: [1.0, 1.4, 0.9],
  고양이: [-0.1, 0.7, -0.5], 강아지: [0.1, 0.7, -0.3], 호랑이: [-0.3, 0.7, 1.3],
  자동차: [0, -1.0, 0.8], 버스: [0, -1.0, 1.3], 자전거: [0, -1.0, -0.2], 비행기: [0, -1.0, 1.8],
  사과: [0.05, -0.3, -0.6], 수박: [0, -0.3, -0.1], 딸기: [0.1, -0.3, -0.8], 장미: [0.4, -0.1, -0.5], 나무: [0, 0.1, 1.2],
};
/** 코사인으로 가까운 낱말 k 개. exclude 에 든 낱말은 뺀다. */
export function nearestWords(vec, table, exclude = [], k = 3) {
  return Object.entries(table).filter(([w]) => !exclude.includes(w)).map(([w, v]) => ({ w, cos: cosine(vec, v) })).sort((a, b) => b.cos - a.cos).slice(0, k);
}
/** 유추: A − B + C ≈ ?  (예: 왕 − 남자 + 여자 → 여왕) */
export function analogy(a, b, c, table = 임베딩표) {
  const vec = table[a].map((x, i) => x - table[b][i] + table[c][i]);
  return { vec, best: nearestWords(vec, table, [a, b, c], 3) };
}

/* ───────── 4. 어텐션 ───────── */

/** 어텐션: 점수 = q·k (/√d), 가중치 = softmax(점수), 출력 = Σ 가중치·v */
export function attentionRow(q, K, V, scale = true) {
  const d = q.length;
  const scores = K.map((k) => dot(q, k) / (scale ? Math.sqrt(d) : 1));
  const weights = softmax(scores);
  const out = V[0].map((_, j) => weights.reduce((s, w, i) => s + w * V[i][j], 0));
  return { scores, weights, out };
}
export function attentionMatrix(Q, K, scale = true) { return Q.map((q) => attentionRow(q, K, K, scale).weights); }

/** 사인·코사인 위치 인코딩: PE(pos, 2i) = sin(pos/10000^(2i/d)), PE(pos, 2i+1) = cos(...) */
export function positionalEncoding(pos, dim, dModel) {
  const i = Math.floor(dim / 2), ang = pos / 10000 ** ((2 * i) / dModel);
  return dim % 2 === 0 ? Math.sin(ang) : Math.cos(ang);
}

/* ───────── 5. 시계열 ───────── */

/** 추세 + 계절 + 잡음 */
export function makeSeries({ n = 120, trend = 0.05, amp = 2, period = 12, noise = 0.5, seed = 3, base = 10 } = {}) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, t) => base + trend * t + amp * Math.sin((2 * Math.PI * t) / period) + r.normal(0, noise));
}
/** 이동 평균. centered=true 면 가운데 맞춤, false 면 지금까지의 w 개(뒤쪽 창). 가장자리는 있는 만큼만 평균 */
export function movingAverage(x, w, centered = true) {
  return x.map((_, t) => {
    const a = centered ? t - Math.floor(w / 2) : t - w + 1, b = a + w - 1;
    let s = 0, c = 0;
    for (let i = Math.max(0, a); i <= Math.min(x.length - 1, b); i++) { s += x[i]; c++; }
    return s / c;
  });
}
/** 1차원 합성곱(같은 길이, 가장자리는 끝값 복제): y[t] = Σ_j k[j]·x[t + j − ⌊m/2⌋] */
export function conv1d(x, k) {
  const m = k.length, h = Math.floor(m / 2);
  return x.map((_, t) => { let s = 0; for (let j = 0; j < m; j++) { const i = Math.min(x.length - 1, Math.max(0, t + j - h)); s += k[j] * x[i]; } return s; });
}
/** 단순 순환 신경망 한 칸을 시간 순서로: h_t = tanh(w·h_{t−1} + u·x_t + b) */
export function rnnRun(xs, w, u, b = 0, h0 = 0) {
  const hs = []; let h = h0;
  for (const x of xs) { h = Math.tanh(w * h + u * x + b); hs.push(h); }
  return hs;
}
function 풀기(A, y) { // 가우스 소거법
  const n = y.length, M = A.map((r, i) => [...r, y[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-12) continue;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => (Math.abs(r[i]) < 1e-12 ? 0 : r[n] / r[i]));
}
/** 자기회귀 AR(p) 최소제곱: x_t ≈ c + a1·x_{t−1} + … + ap·x_{t−p}. 돌려주는 값 [c, a1, …, ap] */
export function arFit(x, p) {
  const rows = [], ys = [];
  for (let t = p; t < x.length; t++) { rows.push([1, ...Array.from({ length: p }, (_, j) => x[t - 1 - j])]); ys.push(x[t]); }
  const m = p + 1, A = Array.from({ length: m }, () => new Array(m).fill(0)), v = new Array(m).fill(0);
  rows.forEach((r, i) => { for (let a = 0; a < m; a++) { v[a] += r[a] * ys[i]; for (let b = 0; b < m; b++) A[a][b] += r[a] * r[b]; } });
  for (let a = 0; a < m; a++) A[a][a] += 1e-9;
  return 풀기(A, v);
}
/** 한 걸음 앞 예측(과거는 실제 값을 쓴다). method: naive · seasonal · ma · ar */
export function forecastOne(x, t, { method = 'naive', period = 12, w = 4, coef = null } = {}) {
  if (method === 'seasonal') return x[t - period];
  if (method === 'ma') { let s = 0; for (let i = 1; i <= w; i++) s += x[t - i]; return s / w; }
  if (method === 'ar') { let s = coef[0]; for (let j = 1; j < coef.length; j++) s += coef[j] * x[t - j]; return s; }
  return x[t - 1];
}
export function mse(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s / a.length; }

/* ───────── 6. 금융 시뮬레이션(가상의 가격만!) ───────── */

/** 기하 브라운 운동: 하루 로그수익률 = (μ − σ²/2)·dt + σ·√dt·z.  mu, sigma 는 연 단위, dt = 1/252 */
export function gbmPath(n, mu, sigma, seed = 1, S0 = 100) {
  const r = rng(seed), dt = 1 / 252, P = [S0];
  for (let t = 0; t < n; t++) P.push(P[t] * Math.exp((mu - (sigma * sigma) / 2) * dt + sigma * Math.sqrt(dt) * r.normal()));
  return P;
}
export function logReturns(P) { const out = []; for (let t = 1; t < P.length; t++) out.push(Math.log(P[t] / P[t - 1])); return out; }
/** 지금까지 w 개의 단순 이동 평균(모자라면 NaN) */
export function sma(P, w) {
  const out = new Array(P.length).fill(NaN); let s = 0;
  for (let t = 0; t < P.length; t++) { s += P[t]; if (t >= w) s -= P[t - w]; if (t >= w - 1) out[t] = s / w; }
  return out;
}
/** 이동 평균 교차 전략: 어제 단기선 > 장기선이면 오늘 보유(미래를 엿보지 않는다). 자산 곡선(처음 1) */
export function crossoverEquity(P, shortW, longW) {
  const a = sma(P, shortW), b = sma(P, longW), eq = [1];
  for (let t = 1; t < P.length; t++) {
    const hold = !isNaN(a[t - 1]) && !isNaN(b[t - 1]) && a[t - 1] > b[t - 1];
    eq.push(eq[t - 1] * (hold ? P[t] / P[t - 1] : 1));
  }
  return eq;
}
export const buyHoldEquity = (P) => P.map((p) => p / P[0]);
export function maxDrawdown(eq) { let peak = eq[0], dd = 0; for (const v of eq) { peak = Math.max(peak, v); dd = Math.max(dd, 1 - v / peak); } return dd; }
/** 연 환산 변동성: 로그수익률 표준편차 × √252 */
export const annualVol = (rets) => std(rets) * Math.sqrt(252);
/** 가상 경로 여러 개에서 전략 vs 사놓고 기다리기의 마지막 값 */
export function monteCarlo(nPaths, n, mu, sigma, shortW, longW, seed = 1) {
  const strat = [], hold = [];
  for (let i = 0; i < nPaths; i++) {
    const P = gbmPath(n, mu, sigma, seed * 100003 + i);
    strat.push(crossoverEquity(P, shortW, longW)[n]); hold.push(P[n] / P[0]);
  }
  return { strat, hold, beat: strat.filter((s, i) => s > hold[i]).length / nPaths };
}
/** 히스토그램: 개수 */
export function histogram(x, bins, lo, hi) {
  const c = new Array(bins).fill(0), w = (hi - lo) / bins;
  for (const v of x) { const i = Math.floor((v - lo) / w); if (i >= 0 && i < bins) c[i]++; }
  return c;
}
export { norm };
