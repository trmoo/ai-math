/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 5단원 계산 함수 — 활성화·뉴런·신경망(역전파)·손실·경사 하강법 풍경·정규화·순열 중요도. DOM 을 쓰지 않아 node 시험(test/u5.test.mjs)에서 그대로 부른다.
import { rng, sigmoid, dot } from '../../lib/math.js';

/* ───────── 활성화 함수 ───────── */
export const 활성 = {
  step: { 이름: '계단', f: (z) => (z >= 0 ? 1 : 0), d: () => 0 },
  sigmoid: { 이름: '시그모이드', f: sigmoid, d: (z) => { const s = sigmoid(z); return s * (1 - s); } },
  relu: { 이름: 'ReLU', f: (z) => (z > 0 ? z : 0), d: (z) => (z > 0 ? 1 : 0) },
  tanh: { 이름: 'tanh', f: Math.tanh, d: (z) => 1 - Math.tanh(z) ** 2 },
  linear: { 이름: '없음(그대로)', f: (z) => z, d: () => 1 },
};

/** 뉴런 하나: 가중합 z = w·x + b, 출력 a = 활성화(z) */
export function neuron(w, x, b, act) { const z = dot(w, x) + b; return { z, a: 활성[act].f(z) }; }

/** 논리 게이트 (0,0),(0,1),(1,0),(1,1) 순서의 정답 */
export const 게이트 = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], XOR: [0, 1, 1, 0], NAND: [1, 1, 1, 0] };
export const 게이트점 = [[0, 0], [0, 1], [1, 0], [1, 1]];
/** 직선 하나(w1·x1 + w2·x2 + b ≥ 0 이면 1)로 맞힐 수 있는 가장 많은 점 수 — 가중치를 격자로 모두 훑는다 */
export function bestLine(targets) {
  let best = { correct: -1, w1: 0, w2: 0, b: 0 };
  for (let w1 = -4; w1 <= 4; w1 += 0.5) for (let w2 = -4; w2 <= 4; w2 += 0.5) for (let b = -4; b <= 4; b += 0.25) {
    let c = 0; 게이트점.forEach(([x1, x2], i) => { if ((w1 * x1 + w2 * x2 + b >= 0 ? 1 : 0) === targets[i]) c++; });
    if (c > best.correct) best = { correct: c, w1, w2, b };
  }
  return best;
}

/* ───────── 신경망 (완전 연결, 출력은 시그모이드) ───────── */
export function createNet(sizes, act = 'tanh', seed = 1) {
  const r = rng(seed), W = [], B = [];
  for (let l = 0; l < sizes.length - 1; l++) {
    const fin = sizes[l], fout = sizes[l + 1], s = act === 'relu' ? Math.sqrt(2 / fin) : Math.sqrt(1.4 / fin);
    W.push(Array.from({ length: fout }, () => Array.from({ length: fin }, () => r.normal() * s)));
    B.push(new Array(fout).fill(0));
  }
  return { sizes: sizes.slice(), act, W, B };
}
/** 앞으로 계산: 층마다의 가중합 Z, 출력 A (A[0] 은 입력) */
export function forward(net, x) {
  const L = net.W.length, Z = [], A = [x], f = 활성[net.act].f;
  let a = x;
  for (let l = 0; l < L; l++) {
    const z = net.W[l].map((row, i) => dot(row, a) + net.B[l][i]);
    Z.push(z); a = l === L - 1 ? z.map(sigmoid) : z.map(f); A.push(a);
  }
  return { Z, A, out: a[0] };
}
const 한계 = (p) => Math.min(1 - 1e-12, Math.max(1e-12, p));
export const bce = (p, y) => -(y * Math.log(한계(p)) + (1 - y) * Math.log(1 - 한계(p)));
export function lossOf(net, X, Y) { let s = 0; for (let i = 0; i < X.length; i++) s += bce(forward(net, X[i]).out, Y[i]); return s / X.length; }
export function accuracy(net, X, Y) { let c = 0; for (let i = 0; i < X.length; i++) if ((forward(net, X[i]).out >= 0.5 ? 1 : 0) === Y[i]) c++; return c / X.length; }
/** 역전파: 평균 이진 교차 엔트로피 손실의 기울기. 돌려주는 값 { dW, dB, loss } */
export function gradients(net, X, Y) {
  const L = net.W.length, df = 활성[net.act].d;
  const dW = net.W.map((M) => M.map((row) => row.map(() => 0))), dB = net.B.map((v) => v.map(() => 0));
  let loss = 0;
  for (let s = 0; s < X.length; s++) {
    const { Z, A, out } = forward(net, X[s]); loss += bce(out, Y[s]);
    let delta = [out - Y[s]];                         // 시그모이드 + 교차 엔트로피 → 출력 오차가 (p − y) 로 깔끔해진다
    for (let l = L - 1; l >= 0; l--) {
      for (let i = 0; i < delta.length; i++) { dB[l][i] += delta[i]; for (let j = 0; j < A[l].length; j++) dW[l][i][j] += delta[i] * A[l][j]; }
      if (l > 0) { const nd = new Array(A[l].length).fill(0); for (let j = 0; j < nd.length; j++) { let t = 0; for (let i = 0; i < delta.length; i++) t += net.W[l][i][j] * delta[i]; nd[j] = t * df(Z[l - 1][j]); } delta = nd; }
    }
  }
  const n = X.length;
  for (let l = 0; l < L; l++) { dB[l] = dB[l].map((v) => v / n); dW[l] = dW[l].map((row) => row.map((v) => v / n)); }
  return { dW, dB, loss: loss / n };
}
/** 한 번 갱신(미니배치) */
export function sgdStep(net, X, Y, lr) {
  const { dW, dB, loss } = gradients(net, X, Y);
  for (let l = 0; l < net.W.length; l++) { for (let i = 0; i < net.W[l].length; i++) { net.B[l][i] -= lr * dB[l][i]; for (let j = 0; j < net.W[l][i].length; j++) net.W[l][i][j] -= lr * dW[l][i][j]; } }
  return loss;
}
/** 한 에포크(데이터를 섞어 미니배치로 한 바퀴) */
export function trainEpoch(net, X, Y, lr, batch, r) {
  const idx = r.shuffle(X.map((_, i) => i));
  for (let s = 0; s < idx.length; s += batch) { const ids = idx.slice(s, s + batch); sgdStep(net, ids.map((i) => X[i]), ids.map((i) => Y[i]), lr); }
}

/* ───────── 2차원 데이터셋과 입력 피처 ───────── */
export function makeData(kind, n, noise, seed) {
  const r = rng(seed), X = [], Y = [];
  const 흔들 = () => r.normal() * noise;
  for (let i = 0; i < n; i++) {
    const y = i % 2;
    if (kind === 'circle') { const rad = y ? r.rand() * 0.45 : 0.7 + r.rand() * 0.25, t = r.rand() * 2 * Math.PI; X.push([rad * Math.cos(t) + 흔들(), rad * Math.sin(t) + 흔들()]); Y.push(y); }
    else if (kind === 'xor') { const sx = r.rand() < 0.5 ? -1 : 1, sy = y ? sx : -sx; X.push([sx * (0.1 + r.rand() * 0.85) + 흔들(), sy * (0.1 + r.rand() * 0.85) + 흔들()]); Y.push(y); }
    else if (kind === 'spiral') { const t = (Math.floor(i / 2) / (n / 2)), rad = 0.08 + t * 0.85, th = t * 3 * Math.PI + (y ? Math.PI : 0); X.push([rad * Math.cos(th) + 흔들(), rad * Math.sin(th) + 흔들()]); Y.push(y); }
    else { const c = y ? 0.5 : -0.5; X.push([c + r.normal() * 0.22 + 흔들(), c + r.normal() * 0.22 + 흔들()]); Y.push(y); }
  }
  return { X, Y };
}
export const 피처이름 = { x1: 'x₁', x2: 'x₂', x1sq: 'x₁²', x2sq: 'x₂²', x1x2: 'x₁x₂', sin1: 'sin x₁', sin2: 'sin x₂' };
export function features(pt, set) {
  const [a, b] = pt, out = [];
  if (set.x1) out.push(a); if (set.x2) out.push(b); if (set.x1sq) out.push(a * a); if (set.x2sq) out.push(b * b);
  if (set.x1x2) out.push(a * b); if (set.sin1) out.push(Math.sin(3 * a)); if (set.sin2) out.push(Math.sin(3 * b));
  return out;
}

/* ───────── 경사 하강법 풍경 ───────── */
export const 표면 = {
  bowl: { 이름: '🥣 그릇', f: (x, y) => 0.3 * (x * x + y * y), grad: (x, y) => [0.6 * x, 0.6 * y], start: [2.4, 1.8] },
  valley: { 이름: '🏞️ 긴 골짜기', f: (x, y) => 0.03 * x * x + 0.45 * y * y, grad: (x, y) => [0.06 * x, 0.9 * y], start: [-2.6, 1.6] },
  twoMin: { 이름: '⛰️ 구덩이 둘', f: (x, y) => 0.06 * (x * x - 4) ** 2 + 0.3 * y * y + 0.15 * x, grad: (x, y) => [0.24 * x * (x * x - 4) + 0.15, 0.6 * y], start: [0.6, 1.8] },
  saddle: { 이름: '🐴 안장', f: (x, y) => 0.25 * x * x - 0.3 * y * y + 0.04 * y ** 4, grad: (x, y) => [0.5 * x, -0.6 * y + 0.16 * y ** 3], start: [2.2, 0.15] },
};
/** 모멘텀 경사 하강 한 걸음: v ← βv − η∇f, θ ← θ + v */
export function gdStep(s, grad, lr, beta) {
  const [gx, gy] = grad(s.x, s.y);
  const vx = beta * s.vx - lr * gx, vy = beta * s.vy - lr * gy;
  return { x: s.x + vx, y: s.y + vy, vx, vy, g: Math.hypot(gx, gy) };
}

/* ───────── 역전파 (계산 그래프 한 개) ───────── */
/** L = (σ(w·x + b) − y)²  — 앞으로 값과 연쇄 법칙으로 구한 뒤로 기울기 */
export function backprop1({ w, x, b, y }) {
  const u = w * x, z = u + b, a = sigmoid(z), d = a - y, L = d * d;
  const dL_dd = 2 * d, dL_da = dL_dd, da_dz = a * (1 - a), dL_dz = dL_da * da_dz;
  return { u, z, a, d, L, dL_dL: 1, dL_dd, dL_da, da_dz, dL_dz, dL_du: dL_dz, dL_dw: dL_dz * x, dL_db: dL_dz, dL_dx: dL_dz * w };
}
export const loss1 = ({ w, x, b, y }) => (sigmoid(w * x + b) - y) ** 2;
/** 수치 미분(중앙 차분) */
export function numGrad(P, key, hh) { return (loss1({ ...P, [key]: P[key] + hh }) - loss1({ ...P, [key]: P[key] - hh })) / (2 * hh); }

/* ───────── 손실 함수 ───────── */
export const mse1 = (p, y) => (p - y) ** 2;
/** 시그모이드 출력 p = σ(z) 일 때 손실을 로짓 z 로 미분한 값 */
export const mseGradZ = (z, y) => { const p = sigmoid(z); return 2 * (p - y) * p * (1 - p); };
export const ceGradZ = (z, y) => sigmoid(z) - y;

/* ───────── 과적합과 정규화 ───────── */
/** 가우스 소거로 A·w = v 풀기 */
export function solve(A, v) {
  const n = A.length, M = A.map((r, i) => [...r, v[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    [M[c], M[piv]] = [M[piv], M[c]];
    if (Math.abs(M[c][c]) < 1e-14) continue;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => (Math.abs(r[i]) < 1e-14 ? 0 : r[n] / r[i]));
}
/** 최소제곱 min‖Aw − b‖ — 수정 그람-슈미트(두 번) 로 QR 분해해서 푼다(정규 방정식보다 훨씬 안정적) */
export function lstsq(A, b) {
  const n = A.length, m = A[0].length, Q = [], R = Array.from({ length: m }, () => new Array(m).fill(0));
  for (let j = 0; j < m; j++) {
    let v = A.map((row) => row[j]);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < j; i++) { const c = Q[i].reduce((s, q, k) => s + q * v[k], 0); R[i][j] += c; v = v.map((x, k) => x - c * Q[i][k]); }
    const nv = Math.hypot(...v); R[j][j] = nv;
    Q.push(nv < 1e-12 ? new Array(n).fill(0) : v.map((x) => x / nv));
  }
  const y = Q.map((q) => q.reduce((s, x, k) => s + x * b[k], 0)), w = new Array(m).fill(0);
  for (let i = m - 1; i >= 0; i--) { let t = y[i]; for (let k = i + 1; k < m; k++) t -= R[i][k] * w[k]; w[i] = R[i][i] > 1e-12 ? t / R[i][i] : 0; }
  return w;
}
/** 다항식 + L2(릿지) 맞추기 — 편향(상수항)은 벌주지 않는다. 손실 = Σ(오차)² + λΣ(w_k)²  (k ≥ 1) */
export function ridgePoly(xs, ys, deg, lam) {
  const m = deg + 1, X = xs.map((x) => Array.from({ length: m }, (_, k) => x ** k)), s = Math.sqrt(lam + 1e-8);
  const 벌 = Array.from({ length: m - 1 }, (_, i) => Array.from({ length: m }, (_, j) => (j === i + 1 ? s : 0)));
  return lstsq([...X, ...벌], [...ys, ...new Array(m - 1).fill(0)]);
}
export const polyEval = (w, x) => w.reduce((s, c, k) => s + c * x ** k, 0);
export const rmse = (w, xs, ys) => Math.sqrt(xs.reduce((s, x, i) => s + (polyEval(w, x) - ys[i]) ** 2, 0) / xs.length);
export const 참곡선 = (x) => 0.8 * Math.sin(2.6 * x) + 0.2 * x;
export function makeCurve(nTrain, nTest, noise, seed) {
  const r = rng(seed), 뽑기 = (n) => { const xs = Array.from({ length: n }, () => r.rand() * 2 - 1).sort((a, b) => a - b); return { xs, ys: xs.map((x) => 참곡선(x) + r.normal() * noise) }; };
  return { train: 뽑기(nTrain), test: 뽑기(nTest) };
}

/* ───────── 피처 중요도 (순열 중요도) ───────── */
export const 집피처 = ['면적(㎡)', '방 수', '역까지 거리(km)', '건물 나이(년)', '집 번호'];
export function makeHouses(n, seed) {
  const r = rng(seed), X = [], y = [];
  for (let i = 0; i < n; i++) {
    const area = 25 + r.rand() * 90, rooms = Math.max(1, Math.min(5, Math.round(area / 28 + r.normal() * 0.6))), dist = 0.2 + r.rand() * 4.8, age = r.rand() * 40, num = Math.floor(1 + r.rand() * 99);
    X.push([area, rooms, dist, age, num]);
    y.push(12 * area + 40 * rooms - 70 * dist - 8 * age + 500 + r.normal() * 90);
  }
  return { X, y };
}
export function fitLinear(X, y) {
  const m = X[0].length + 1, D = X.map((x) => [1, ...x]);
  const A = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => D.reduce((s, row) => s + row[i] * row[j], 0) + (i === j ? 1e-8 : 0)));
  const v = Array.from({ length: m }, (_, i) => D.reduce((s, row, k) => s + row[i] * y[k], 0));
  const w = solve(A, v);
  return { w, predict: (x) => w[0] + x.reduce((s, xi, j) => s + w[j + 1] * xi, 0) };
}
export const mseOf = (model, X, y) => X.reduce((s, x, i) => s + (model.predict(x) - y[i]) ** 2, 0) / X.length;
/** 한 열을 섞은 자료 */
export function shuffleColumn(X, j, r) { const col = r.shuffle(X.map((x) => x[j])); return X.map((x, i) => x.map((v, k) => (k === j ? col[i] : v))); }
/** 순열 중요도: 한 열을 섞었을 때 늘어나는 평균 제곱 오차 */
export function permutationImportance(model, X, y, seed, repeats = 10) {
  const r = rng(seed), base = mseOf(model, X, y), imp = [], sd = [];
  for (let j = 0; j < X[0].length; j++) {
    const ds = []; for (let t = 0; t < repeats; t++) ds.push(mseOf(model, shuffleColumn(X, j, r), y) - base);
    const m = ds.reduce((a, c) => a + c, 0) / repeats; imp.push(m); sd.push(Math.sqrt(ds.reduce((a, c) => a + (c - m) ** 2, 0) / repeats));
  }
  return { base, imp, sd };
}

/** 직선 a·x + b·y = c 를 상자 [x0,x1]×[y0,y1] 안으로 자른 두 끝점(없으면 null) */
export function clipLine(a, b, c, x0, x1, y0, y1) {
  const P = [];
  const add = (x, y) => { if (x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9 && !P.some(([u, v]) => Math.abs(u - x) < 1e-7 && Math.abs(v - y) < 1e-7)) P.push([x, y]); };
  if (Math.abs(b) > 1e-12) { add(x0, (c - a * x0) / b); add(x1, (c - a * x1) / b); }
  if (Math.abs(a) > 1e-12) { add((c - b * y0) / a, y0); add((c - b * y1) / a, y1); }
  return P.length >= 2 ? [P[0], P[1]] : null;
}
/** 두 색(#rrggbb)을 t 비율로 섞는다 */
export function 섞기(c0, c1, t) {
  const f = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), a = f(c0), b = f(c1), u = Math.max(0, Math.min(1, t));
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * u)).join(',')})`;
}
