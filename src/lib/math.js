/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 공용 수학 함수 모음 — 난수, 통계, 벡터·행렬, 특이값 분해까지. DOM 을 쓰지 않아 node 시험에서 그대로 부른다.

/** 씨앗이 있는 난수(같은 씨앗이면 같은 결과 — 실험을 다시 해 볼 수 있다). mulberry32 */
export function rng(seed = 1) {
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let 남은정규 = null;
  // 박스-뮬러 변환: 균등 난수 두 개 → 정규 난수 두 개
  const normal = (mu = 0, sigma = 1) => {
    if (남은정규 !== null) { const z = 남은정규; 남은정규 = null; return mu + sigma * z; }
    let u = 0, v = 0;
    while (u === 0) u = rand();
    v = rand();
    const r = Math.sqrt(-2 * Math.log(u));
    남은정규 = r * Math.sin(2 * Math.PI * v);
    return mu + sigma * r * Math.cos(2 * Math.PI * v);
  };
  const int = (a, b) => a + Math.floor(rand() * (b - a + 1));   // a 이상 b 이하 정수
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { rand, normal, int, pick, shuffle };
}

export const sum = (a) => a.reduce((s, x) => s + x, 0);
export const mean = (a) => (a.length ? sum(a) / a.length : 0);
export function variance(a) { const m = mean(a); return a.length ? sum(a.map((x) => (x - m) ** 2)) / a.length : 0; }
export const std = (a) => Math.sqrt(variance(a));
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => (n === 1 ? a : a + ((b - a) * i) / (n - 1)));
export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const sigmoid = (z) => 1 / (1 + Math.exp(-z));

/** 소프트맥스 — 큰 값을 빼고 계산해 넘침(overflow)을 막는다. T 는 온도 */
export function softmax(z, T = 1) {
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp((v - m) / T));
  const s = sum(e);
  return e.map((v) => v / s);
}

/** 정규 분포 확률 밀도 함수 */
export const normalPdf = (x, mu = 0, s = 1) => Math.exp(-((x - mu) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));

/** 표준 정규 누적 분포(근사, 오차 1e-7 수준) */
export function normalCdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp(-x * x / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x > 0 ? 1 - p : p;
}

/** 숫자를 보기 좋게 — 소수 d 자리, 뒤의 0 은 지움 */
export function fmt(x, d = 2) {
  if (!isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '—';
  const s = Number(x).toFixed(d);
  const t = d > 0 ? s.replace(/\.?0+$/, '') : s;
  return t === '-0' ? '0' : t.replace('-', '−');
}

/* ───── 벡터 · 행렬 (배열의 배열) ───── */
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const norm = (a) => Math.sqrt(dot(a, a));
export const zeros = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
export const transpose = (A) => A[0].map((_, j) => A.map((row) => row[j]));
export function matmul(A, B) {
  const r = A.length, c = B[0].length, n = B.length, C = zeros(r, c);
  for (let i = 0; i < r; i++) for (let k = 0; k < n; k++) { const a = A[i][k]; if (a) for (let j = 0; j < c; j++) C[i][j] += a * B[k][j]; }
  return C;
}
export const matvec = (A, v) => A.map((row) => dot(row, v));
export const cosine = (a, b) => { const n = norm(a) * norm(b); return n ? dot(a, b) / n : 0; };

/**
 * 대칭 행렬의 고유값 분해 — 야코비 회전법.
 * 돌려주는 값: { values: [...내림차순], vectors: [[열벡터들]] } (vectors[i] 가 i 번째 고유벡터)
 */
export function eigSym(S, 반복 = 100) {
  const n = S.length;
  const A = S.map((r) => r.slice());
  const V = range(n).map((i) => range(n).map((j) => (i === j ? 1 : 0)));
  for (let 회 = 0; 회 < 반복; 회++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] ** 2;
    if (off < 1e-20) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-15) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) {
        const akp = A[k][p], akq = A[k][q];
        A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < n; k++) {
        const apk = A[p][k], aqk = A[q][k];
        A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < n; k++) {
        const vkp = V[k][p], vkq = V[k][q];
        V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq;
      }
    }
  }
  const 차례 = range(n).sort((i, j) => A[j][j] - A[i][i]);
  return { values: 차례.map((i) => A[i][i]), vectors: 차례.map((i) => V.map((row) => row[i])) };
}

/**
 * 특이값 분해 A = U Σ Vᵀ — 한쪽 야코비(one-sided Jacobi) 방식.
 * A 는 m×n. 돌려주는 값: { U: m×k, S: [k], V: n×k } (k = min(m,n), 특이값 내림차순)
 */
export function svd(A0, 반복 = 60) {
  let A = A0, 뒤집음 = false;
  if (A0.length < A0[0].length) { A = transpose(A0); 뒤집음 = true; }   // 행이 열보다 많게 맞춘다
  const m = A.length, n = A[0].length;
  const U = A.map((r) => r.slice());
  const V = range(n).map((i) => range(n).map((j) => (i === j ? 1 : 0)));
  for (let 회 = 0; 회 < 반복; 회++) {
    let 바뀜 = 0;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      let a = 0, b = 0, c = 0;
      for (let i = 0; i < m; i++) { a += U[i][p] ** 2; b += U[i][q] ** 2; c += U[i][p] * U[i][q]; }
      if (Math.abs(c) <= 1e-12 * Math.sqrt(a * b) || c === 0) continue;
      바뀜++;
      const z = (b - a) / (2 * c);
      const t = Math.sign(z || 1) / (Math.abs(z) + Math.sqrt(1 + z * z));
      const cs = 1 / Math.sqrt(1 + t * t), sn = cs * t;
      for (let i = 0; i < m; i++) { const x = U[i][p], y = U[i][q]; U[i][p] = cs * x - sn * y; U[i][q] = sn * x + cs * y; }
      for (let i = 0; i < n; i++) { const x = V[i][p], y = V[i][q]; V[i][p] = cs * x - sn * y; V[i][q] = sn * x + cs * y; }
    }
    if (!바뀜) break;
  }
  const S = range(n).map((j) => Math.sqrt(U.reduce((s, r) => s + r[j] ** 2, 0)));
  const 차례 = range(n).sort((i, j) => S[j] - S[i]);
  const Us = U.map((r) => 차례.map((j) => (S[j] > 1e-12 ? r[j] / S[j] : 0)));
  const Vs = V.map((r) => 차례.map((j) => r[j]));
  const Ss = 차례.map((j) => S[j]);
  return 뒤집음 ? { U: Vs, S: Ss, V: Us } : { U: Us, S: Ss, V: Vs };
}

/** 특이값 k 개만으로 다시 만든 행렬(낮은 계수 근사) */
export function lowRank({ U, S, V }, k) {
  const m = U.length, n = V.length, B = zeros(m, n);
  for (let t = 0; t < k && t < S.length; t++)
    for (let i = 0; i < m; i++) { const a = U[i][t] * S[t]; if (a) for (let j = 0; j < n; j++) B[i][j] += a * V[j][t]; }
  return B;
}

/** 최소제곱 직선 y = a x + b */
export function linearFit(xs, ys) {
  const mx = mean(xs), my = mean(ys);
  let sxy = 0, sxx = 0;
  for (let i = 0; i < xs.length; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  const a = sxx ? sxy / sxx : 0;
  return { a, b: my - a * mx };
}

/** 2×2 · 3×3 행렬식 */
export function det(M) {
  if (M.length === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
  return M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
}
