/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 2단원 계산 시험 — 알려진 정답과 대조
import { test, ok, near } from './harness.mjs';
import { fitLine, mse, mseGrad, gdPath, logLoss, logisticGrad, boundary1D, knn, gini, bestSplit, buildTree, predictTree, buildForest, predictForest, confusion, metricsOf, rocPoints, aucOf, crossEntropy, softmaxLoss, softmaxStep } from '../src/units/u2-fit/calc.js';
import { softmax } from '../src/lib/math.js';

test('최소제곱 — 완전한 직선이면 오차 0', () => { const xs = [0, 1, 2, 3], ys = [1, 3, 5, 7]; const f = fitLine(xs, ys); near(f.a, 2, 1e-12); near(f.b, 1, 1e-12); near(mse(xs, ys, f.a, f.b), 0, 1e-20); });
test('최소제곱 — 손 계산 예제(1,2),(2,3),(3,5)', () => { const f = fitLine([1, 2, 3], [2, 3, 5]); near(f.a, 1.5, 1e-12); near(f.b, 1 / 3, 1e-12); near(mse([1, 2, 3], [2, 3, 5], f.a, f.b), 1 / 18, 1e-12); });
test('최적 직선의 기울기(편미분)는 0', () => { const xs = [1, 2, 4, 5, 7], ys = [2, 2.5, 5, 4.5, 8]; const f = fitLine(xs, ys); const g = mseGrad(xs, ys, f.a, f.b); near(g[0], 0, 1e-10); near(g[1], 0, 1e-10); });
test('경사하강법이 닫힌 해로 수렴', () => { const xs = [0, 1, 2, 3, 4], ys = [1.1, 2.9, 5.2, 7.1, 8.8]; const f = fitLine(xs, ys); const path = gdPath(xs, ys, -1, 4, 0.05, 3000); const e = path[path.length - 1]; near(e[0], f.a, 1e-4); near(e[1], f.b, 1e-3); ok(mse(xs, ys, e[0], e[1]) <= mse(xs, ys, -1, 4)); });
test('학습률이 너무 크면 발산', () => { const xs = [0, 1, 2, 3, 4], ys = [1, 3, 5, 7, 9]; const p = gdPath(xs, ys, 0, 0, 0.5, 30); ok(mse(xs, ys, ...p[30]) > mse(xs, ys, ...p[0]) * 10); });
test('로그 손실 — w=0,b=0 이면 ln2', () => near(logLoss([[1], [2]], [0, 1], [0], 0), Math.LN2, 1e-12));
test('로그 손실의 기울기 = 평균((예측−정답)·x)', () => { const g = logisticGrad([[2]], [1], [0], 0); near(g.gw[0], (0.5 - 1) * 2, 1e-12); near(g.gb, -0.5, 1e-12); });
test('로지스틱 경계 x = −b/w', () => near(boundary1D(2, -7), 3.5, 1e-12));
test('소프트맥스 교차 엔트로피', () => near(crossEntropy(softmax([2, 1, 0]), 0), -Math.log(Math.exp(2) / (Math.exp(2) + Math.exp(1) + 1)), 1e-12));
test('KNN 다수결', () => { const pts = [[0, 0], [0.1, 0], [0, 0.1], [3, 3], [3.1, 3]], lab = [0, 0, 0, 1, 1]; const r = knn(pts, lab, [0.05, 0.05], 3, 2); near(r.probs[0], 1, 1e-12); const r2 = knn(pts, lab, [2, 2], 5, 2); near(r2.probs[0], 0.6, 1e-12); });
test('지니 불순도', () => { near(gini([5, 5]), 0.5, 1e-12); near(gini([10, 0]), 0, 1e-12); near(gini([1, 1, 1, 1]), 0.75, 1e-12); });
test('결정 트리 — 한 번 쪼개 완벽 분리', () => { const pts = [[-2, 0], [-1, 1], [1, -1], [2, 0]], lab = [0, 0, 1, 1]; const s = bestSplit(pts, lab, [0, 1, 2, 3], 2); ok(s.feat === 0); near(s.thr, 0, 1e-12); near(s.gain, 0.5, 1e-12); const t = buildTree(pts, lab, 2, { maxDepth: 3 }); near(predictTree(t, [-5, 0])[0], 1, 1e-12); near(predictTree(t, [5, 0])[1], 1, 1e-12); });
test('깊이가 깊어야 풀리는 문제 — 가운데만 1 인 줄', () => { const pts = [-3, -2, 0, 1, 3, 4].map((x) => [x, 0]), lab = [0, 0, 1, 1, 0, 0]; const acc = (t) => pts.filter((p, i) => { const q = predictTree(t, p); return q.indexOf(Math.max(...q)) === lab[i]; }).length; ok(acc(buildTree(pts, lab, 2, { maxDepth: 1 })) < 6); ok(acc(buildTree(pts, lab, 2, { maxDepth: 2 })) === 6); });
test('포레스트 확률의 합 = 1', () => { const pts = [[-2, 0], [-1, 1], [1, -1], [2, 0], [0.2, 0.3], [-0.4, 2]], lab = [0, 0, 1, 1, 1, 0]; const f = buildForest(pts, lab, 2, 15, { maxDepth: 3, seed: 4 }); const p = predictForest(f, [0.3, 0.1], 2); near(p[0] + p[1], 1, 1e-12); });
test('혼동 행렬 — 임계값 아주 크면 전부 음성', () => { const c = confusion({ sep: 2, prev: 0.1, thr: 99 }); near(c.TP, 0, 1e-9); near(c.FP, 0, 1e-9); near(metricsOf(c).accuracy, 0.9, 1e-9); });
test('정확도의 함정 — 양성 1% 면 전부 음성이라 해도 99%', () => { const m = metricsOf(confusion({ sep: 2, prev: 0.01, thr: 99 })); near(m.accuracy, 0.99, 1e-9); near(m.recall, 0, 1e-12); });
test('지표 손 계산: TP40 FP10 FN20 TN30', () => { const m = metricsOf({ TP: 40, FP: 10, FN: 20, TN: 30 }); near(m.accuracy, 0.7, 1e-12); near(m.precision, 0.8, 1e-12); near(m.recall, 2 / 3, 1e-12); near(m.f1, 2 * 0.8 * (2 / 3) / (0.8 + 2 / 3), 1e-12); });
test('AUC — 같은 분포면 0.5, 정규 분리도 d 면 Φ(d/√2)', () => { near(aucOf(rocPoints(0)), 0.5, 2e-3); near(aucOf(rocPoints(2)), 0.92135, 2e-3); });
test('소프트맥스 회귀 — 가중치 0 이면 손실 ln3, 학습하면 줄어든다', () => {
  const X = [[-2, 0], [-1.5, 0.5], [2, 0], [1.5, -0.5], [0, 2], [0.3, 1.8]], y = [0, 0, 1, 1, 2, 2];
  let W = [[0, 0], [0, 0], [0, 0]], bi = [0, 0, 0];
  near(softmaxLoss(X, y, W, bi), Math.log(3), 1e-12);
  for (let i = 0; i < 400; i++) { const s = softmaxStep(X, y, W, bi, 0.5); W = s.W; bi = s.bias; }
  ok(softmaxLoss(X, y, W, bi) < 0.2);
});
