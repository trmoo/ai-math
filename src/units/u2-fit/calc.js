/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 2단원 계산 함수 — DOM 을 쓰지 않아 node 시험(test/u2.test.mjs)에서 그대로 부른다.
import { sigmoid, softmax, normalCdf, rng } from '../../lib/math.js';

/* ───────── 선형 회귀 ───────── */
/** 최소제곱 직선 y = a x + b (닫힌 꼴 해) */
export function fitLine(xs, ys) {
  const n = xs.length; if (n === 0) return { a: 0, b: 0 };
  const mx = xs.reduce((s, v) => s + v, 0) / n, my = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); }
  const a = sxx > 1e-12 ? sxy / sxx : 0;
  return { a, b: my - a * mx };
}
/** 평균제곱오차 */
export function mse(xs, ys, a, b) {
  if (!xs.length) return 0;
  let s = 0; for (let i = 0; i < xs.length; i++) s += (ys[i] - (a * xs[i] + b)) ** 2;
  return s / xs.length;
}
/** MSE 를 a, b 로 편미분한 기울기 벡터 */
export function mseGrad(xs, ys, a, b) {
  const n = xs.length; let ga = 0, gb = 0;
  for (let i = 0; i < n; i++) { const e = a * xs[i] + b - ys[i]; ga += 2 * e * xs[i] / n; gb += 2 * e / n; }
  return [ga, gb];
}
/** 경사하강법 한 걸음 */
export function gdStep(xs, ys, a, b, lr) { const [ga, gb] = mseGrad(xs, ys, a, b); return [a - lr * ga, b - lr * gb]; }
/** 경사하강법 경로(처음 점 포함) */
export function gdPath(xs, ys, a0, b0, lr, steps) {
  const path = [[a0, b0]]; let a = a0, b = b0;
  for (let i = 0; i < steps; i++) { [a, b] = gdStep(xs, ys, a, b, lr); path.push([a, b]); }
  return path;
}

/* ───────── 로지스틱 회귀 ───────── */
/** 로그 손실(교차 엔트로피 평균). X 는 행마다 특징 배열 */
export function logLoss(X, y, w, b) {
  let s = 0; const eps = 1e-12;
  for (let i = 0; i < X.length; i++) {
    const z = X[i].reduce((t, v, j) => t + v * w[j], b);
    const q = Math.min(1 - eps, Math.max(eps, sigmoid(z)));
    s += y[i] ? -Math.log(q) : -Math.log(1 - q);
  }
  return s / X.length;
}
/** 로그 손실의 기울기 — 예쁘게도 (예측 − 정답) × 입력 의 평균 */
export function logisticGrad(X, y, w, b) {
  const n = X.length, gw = w.map(() => 0); let gb = 0;
  for (let i = 0; i < n; i++) {
    const z = X[i].reduce((t, v, j) => t + v * w[j], b), e = sigmoid(z) - y[i];
    for (let j = 0; j < w.length; j++) gw[j] += e * X[i][j] / n;
    gb += e / n;
  }
  return { gw, gb };
}
export function logisticStep(X, y, w, b, lr) {
  const { gw, gb } = logisticGrad(X, y, w, b);
  return { w: w.map((v, j) => v - lr * gw[j]), b: b - lr * gb };
}
/** 확률이 0.5 가 되는 경계(1차원): x = −b/w */
export const boundary1D = (w, b) => (Math.abs(w) < 1e-9 ? NaN : -b / w);

/* ───────── 소프트맥스 회귀 ───────── */
/** 클래스별 점수 s_k = W_k·x + b_k */
export function linearScores(W, bias, x) { return W.map((row, k) => row.reduce((t, v, j) => t + v * x[j], bias[k])); }
/** 교차 엔트로피(정답 클래스 k 의 −log p) */
export const crossEntropy = (probs, k) => -Math.log(Math.max(1e-12, probs[k]));

/** 소프트맥스 회귀 평균 교차 엔트로피 */
export function softmaxLoss(X, y, W, bias) {
  let s = 0; for (let i = 0; i < X.length; i++) s += crossEntropy(softmax(linearScores(W, bias, X[i])), y[i]);
  return s / X.length;
}
/** 소프트맥스 회귀 경사하강 한 걸음 — 기울기는 (예측 확률 − 정답 원-핫) × 입력 의 평균 */
export function softmaxStep(X, y, W, bias, lr) {
  const n = X.length, gW = W.map((r) => r.map(() => 0)), gb = bias.map(() => 0);
  for (let i = 0; i < n; i++) {
    const pr = softmax(linearScores(W, bias, X[i]));
    for (let k = 0; k < W.length; k++) { const e = pr[k] - (y[i] === k ? 1 : 0); for (let j = 0; j < X[i].length; j++) gW[k][j] += e * X[i][j] / n; gb[k] += e / n; }
  }
  return { W: W.map((r, k) => r.map((v, j) => v - lr * gW[k][j])), bias: bias.map((v, k) => v - lr * gb[k]) };
}

/* ───────── KNN · 결정 트리 · 랜덤 포레스트 ───────── */
const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
/** k 최근접 이웃 — 이웃 번호와 클래스별 득표 비율 */
export function knn(pts, labels, q, k, nc) {
  const order = pts.map((p, i) => [d2(p, q), i]).sort((u, v) => u[0] - v[0] || u[1] - v[1]).slice(0, Math.min(k, pts.length));
  const probs = new Array(nc).fill(0);
  for (const [, i] of order) probs[labels[i]] += 1 / order.length;
  return { probs, idx: order.map((o) => o[1]) };
}
/** 지니 불순도 = 1 − Σ pₖ² */
export function gini(counts) { const n = counts.reduce((s, v) => s + v, 0); return n ? 1 - counts.reduce((s, c) => s + (c / n) ** 2, 0) : 0; }
const countOf = (labels, idxs, nc) => { const c = new Array(nc).fill(0); for (const i of idxs) c[labels[i]]++; return c; };
/** 주어진 특징들 가운데 지니 불순도를 가장 크게 줄이는 축 평행 분할 찾기 */
export function bestSplit(pts, labels, idxs, nc, feats = [0, 1]) {
  const parent = gini(countOf(labels, idxs, nc)); let best = null;
  for (const f of feats) {
    const order = [...idxs].sort((u, v) => pts[u][f] - pts[v][f]);
    const left = new Array(nc).fill(0), right = countOf(labels, idxs, nc), n = order.length;
    for (let t = 0; t < n - 1; t++) {
      const i = order[t]; left[labels[i]]++; right[labels[i]]--;
      const a = pts[i][f], c = pts[order[t + 1]][f];
      if (c - a < 1e-12) continue;
      const nl = t + 1, w = (nl * gini(left) + (n - nl) * gini(right)) / n, gain = parent - w;
      if (!best || gain > best.gain + 1e-12) best = { feat: f, thr: (a + c) / 2, gain };
    }
  }
  return best && best.gain > 1e-12 ? best : null;
}
/** 결정 트리 만들기. opts: { maxDepth, mtry(고려할 특징 수), rng, idxs } */
export function buildTree(pts, labels, nc, opts = {}, depth = 0, idxsIn) {
  const idxs = idxsIn || opts.idxs || pts.map((_, i) => i);
  const counts = countOf(labels, idxs, nc), n = idxs.length;
  const node = { probs: counts.map((c) => c / Math.max(1, n)), n, depth, gini: gini(counts) };
  if (depth >= (opts.maxDepth ?? 3) || node.gini < 1e-12 || n < 2) return node;
  let feats = [0, 1];
  if (opts.mtry && opts.mtry < 2 && opts.rng) feats = [opts.rng.rand() < 0.5 ? 0 : 1];
  let s = bestSplit(pts, labels, idxs, nc, feats);
  if (!s && feats.length < 2) s = bestSplit(pts, labels, idxs, nc, [0, 1]);
  if (!s) return node;
  const L = idxs.filter((i) => pts[i][s.feat] <= s.thr), R = idxs.filter((i) => pts[i][s.feat] > s.thr);
  node.feat = s.feat; node.thr = s.thr; node.gain = s.gain;
  node.left = buildTree(pts, labels, nc, opts, depth + 1, L); node.right = buildTree(pts, labels, nc, opts, depth + 1, R);
  return node;
}
export function predictTree(node, q) { while (node.left) node = q[node.feat] <= node.thr ? node.left : node.right; return node.probs; }
/** 트리가 그은 분할선(그림용): [{feat,thr,x0,x1,y0,y1,depth}] */
export function treeSplits(node, box = { x0: -3, x1: 3, y0: -3, y1: 3 }, out = []) {
  if (!node.left) return out;
  out.push({ feat: node.feat, thr: node.thr, ...box, depth: node.depth });
  if (node.feat === 0) { treeSplits(node.left, { ...box, x1: node.thr }, out); treeSplits(node.right, { ...box, x0: node.thr }, out); }
  else { treeSplits(node.left, { ...box, y1: node.thr }, out); treeSplits(node.right, { ...box, y0: node.thr }, out); }
  return out;
}
export const countLeaves = (node) => (node.left ? countLeaves(node.left) + countLeaves(node.right) : 1);
/** 랜덤 포레스트 — 부트스트랩(복원 추출) + 매 분할마다 무작위 특징 한 개 */
export function buildForest(pts, labels, nc, nTrees, { maxDepth = 4, mtry = 1, seed = 1, bootstrap = true } = {}) {
  const r = rng(seed), trees = [];
  for (let t = 0; t < nTrees; t++) {
    const idxs = bootstrap ? pts.map(() => r.int(0, pts.length - 1)) : pts.map((_, i) => i);
    trees.push(buildTree(pts, labels, nc, { maxDepth, mtry, rng: r, idxs }));
  }
  return trees;
}
export function predictForest(trees, q, nc) {
  const out = new Array(nc).fill(0);
  for (const t of trees) { const p = predictTree(t, q); for (let k = 0; k < nc; k++) out[k] += p[k] / trees.length; }
  return out;
}

/* ───────── 분류 성능 평가 ───────── */
/** 양성 N·prev 명, 음성 나머지. 음성 점수 ~ N(0,sdNeg), 양성 점수 ~ N(sep,sdPos). thr 보다 크면 「양성」 예측 */
export function confusion({ sep, sdPos = 1, sdNeg = 1, prev, thr, N = 1000 }) {
  const nPos = N * prev, nNeg = N - nPos;
  const TP = nPos * (1 - normalCdf((thr - sep) / sdPos)), FP = nNeg * (1 - normalCdf(thr / sdNeg));
  return { TP, FN: nPos - TP, FP, TN: nNeg - FP };
}
export function metricsOf({ TP, FP, FN, TN }) {
  const tot = TP + FP + FN + TN, div = (a, b) => (b > 1e-12 ? a / b : 0);
  const precision = div(TP, TP + FP), recall = div(TP, TP + FN);
  return { accuracy: div(TP + TN, tot), precision, recall, f1: div(2 * precision * recall, precision + recall), fpr: div(FP, FP + TN), specificity: div(TN, FP + TN) };
}
/** ROC 곡선 점들(fpr 오름차순) */
export function rocPoints(sep, sdPos = 1, sdNeg = 1, n = 240) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const thr = 7 + sep - ((14 + sep) * i) / n;       // 큰 값 → 작은 값
    pts.push({ thr, fpr: 1 - normalCdf(thr / sdNeg), tpr: 1 - normalCdf((thr - sep) / sdPos) });
  }
  return pts;
}
/** 사다리꼴 적분으로 AUC */
export function aucOf(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += (pts[i].fpr - pts[i - 1].fpr) * (pts[i].tpr + pts[i - 1].tpr) / 2; return s; }
