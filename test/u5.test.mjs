/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 5단원 계산 시험 — 알려진 정답·수치 미분 대조
import { test, ok, near } from './harness.mjs';
import { 활성, neuron, bestLine, 게이트, createNet, forward, gradients, lossOf, accuracy, trainEpoch, makeData, features, 표면, gdStep,
  backprop1, loss1, numGrad, mse1, mseGradZ, ceGradZ, bce, ridgePoly, polyEval, rmse, makeCurve, makeHouses, fitLinear, permutationImportance, solve } from '../src/units/u5-nn/calc.js';
import { rng } from '../src/lib/math.js';

test('활성화 함수 값', () => { near(활성.sigmoid.f(0), 0.5, 1e-12); near(활성.relu.f(-3), 0, 0); near(활성.relu.f(2.5), 2.5, 0); near(활성.tanh.f(0), 0, 1e-12); near(활성.step.f(-0.1), 0, 0); near(활성.sigmoid.d(0), 0.25, 1e-12); });
test('뉴런: AND 가중치(1,1,−1.5)', () => { const o = (a, b) => neuron([1, 1], [a, b], -1.5, 'step').a; ok(o(0, 0) === 0 && o(0, 1) === 0 && o(1, 0) === 0 && o(1, 1) === 1); near(neuron([2, -1], [3, 4], 0.5, 'relu').z, 2.5, 1e-12); });
test('직선 하나로: AND·OR 은 4점, XOR 은 3점이 한계', () => { near(bestLine(게이트.AND).correct, 4, 0); near(bestLine(게이트.OR).correct, 4, 0); near(bestLine(게이트.XOR).correct, 3, 0); });
test('역전파 기울기 = 수치 미분 (신경망 전체)', () => {
  for (const act of ['tanh', 'sigmoid', 'relu']) {
    const net = createNet([2, 3, 2, 1], act, 5); net.B.forEach((v, l) => v.forEach((_, i) => { net.B[l][i] = 0.07 * (i + l + 1); })); const d = makeData('xor', 12, 0.05, 3), g = gradients(net, d.X, d.Y);
    for (const [l, i, j] of [[0, 0, 0], [0, 2, 1], [1, 1, 2], [2, 0, 1]]) {
      const h = 1e-6, w0 = net.W[l][i][j]; net.W[l][i][j] = w0 + h; const a = lossOf(net, d.X, d.Y); net.W[l][i][j] = w0 - h; const b = lossOf(net, d.X, d.Y); net.W[l][i][j] = w0;
      near(g.dW[l][i][j], (a - b) / (2 * h), 1e-5, act + ` W${l}[${i}][${j}]`);
    }
    const h = 1e-6, b0 = net.B[1][1]; net.B[1][1] = b0 + h; const a = lossOf(net, d.X, d.Y); net.B[1][1] = b0 - h; const b = lossOf(net, d.X, d.Y); net.B[1][1] = b0; near(g.dB[1][1], (a - b) / (2 * h), 1e-5, act + ' 편향');
  }
});
test('학습: 두 덩이는 잘 가르고 XOR 는 은닉층으로 푼다', () => {
  const r = rng(1), a = makeData('blobs', 120, 0, 2), n1 = createNet([2, 1], 'tanh', 2);
  for (let e = 0; e < 150; e++) trainEpoch(n1, a.X, a.Y, 0.3, 10, r); ok(accuracy(n1, a.X, a.Y) > 0.95, '덩이 ' + accuracy(n1, a.X, a.Y));
  const d = makeData('xor', 160, 0.03, 4), n2 = createNet([2, 4, 1], 'tanh', 7), l0 = lossOf(n2, d.X, d.Y);
  for (let e = 0; e < 400; e++) trainEpoch(n2, d.X, d.Y, 0.3, 10, r); ok(lossOf(n2, d.X, d.Y) < l0 * 0.5); ok(accuracy(n2, d.X, d.Y) > 0.9, 'XOR ' + accuracy(n2, d.X, d.Y));
  const n3 = createNet([2, 1], 'tanh', 7); for (let e = 0; e < 300; e++) trainEpoch(n3, d.X, d.Y, 0.3, 10, r); ok(accuracy(n3, d.X, d.Y) < 0.75, '은닉층 없이 XOR 는 불가 ' + accuracy(n3, d.X, d.Y));
});
test('원 데이터는 제곱 피처로 직선 분리', () => { const r = rng(2), d = makeData('circle', 160, 0.02, 5), X = d.X.map((p) => features(p, { x1sq: true, x2sq: true })), n = createNet([2, 1], 'tanh', 3); for (let e = 0; e < 250; e++) trainEpoch(n, X, d.Y, 0.5, 10, r); ok(accuracy(n, X, d.Y) > 0.95, String(accuracy(n, X, d.Y))); });
test('경사 하강: 그릇은 원점, 학습률이 너무 크면 발산, 모멘텀은 빨리 가속', () => {
  const S = 표면.bowl; let s = { x: 2, y: -1, vx: 0, vy: 0 }; for (let i = 0; i < 100; i++) s = gdStep(s, S.grad, 0.5, 0); near(s.x, 0, 1e-6);
  s = { x: 2, y: -1, vx: 0, vy: 0 }; for (let i = 0; i < 40; i++) s = gdStep(s, S.grad, 3.6, 0); ok(Math.abs(s.x) > 100, '발산');
  const 걸음 = (beta) => { let t = { x: -2.6, y: 0, vx: 0, vy: 0 }, n = 0; while (Math.abs(t.x) > 0.05 && n < 2000) { t = gdStep(t, 표면.valley.grad, 0.5, beta); n++; } return n; }; ok(걸음(0.8) < 걸음(0), `모멘텀 ${걸음(0.8)} < ${걸음(0)}`);
});
test('안장: y=0 이면 멈추고 조금만 어긋나도 미끄러진다', () => { const S = 표면.saddle; let a = { x: 2, y: 0, vx: 0, vy: 0 }, b = { x: 2, y: 0.01, vx: 0, vy: 0 }; for (let i = 0; i < 400; i++) { a = gdStep(a, S.grad, 0.3, 0); b = gdStep(b, S.grad, 0.3, 0); } ok(Math.abs(a.y) < 1e-9); ok(Math.abs(b.y) > 1.5, 'y=' + b.y); });
test('역전파 한 개: 연쇄 법칙 = 수치 미분', () => { const P = { w: 0.7, x: 1.5, b: -0.3, y: 1 }, g = backprop1(P); for (const [k, v] of [['w', g.dL_dw], ['b', g.dL_db], ['x', g.dL_dx]]) near(v, numGrad(P, k, 1e-6), 1e-8, k); near(g.L, loss1(P), 1e-15); near(g.dL_dz, g.dL_da * g.a * (1 - g.a), 1e-15); });
test('손실: 확신 있는 오답은 MSE 보다 교차 엔트로피가 훨씬 크다', () => { near(bce(0.5, 1), Math.LN2, 1e-12); ok(bce(0.01, 1) > 4.5); near(mse1(0.01, 1), 0.9801, 1e-12); ok(Math.abs(ceGradZ(-5, 1)) > 0.99); ok(Math.abs(mseGradZ(-5, 1)) < 0.02, '기울기 소실'); });
test('릿지 다항식: λ=0 은 정확 복원, λ 가 크면 계수가 줄어든다', () => {
  const xs = [-1, -0.5, 0, 0.5, 1], w = ridgePoly(xs, xs.map((x) => 2 - x + 3 * x * x), 2, 0); near(w[0], 2, 1e-6); near(w[1], -1, 1e-6); near(w[2], 3, 1e-6);
  const d = makeCurve(12, 40, 0.15, 3), norm = (lam) => Math.hypot(...ridgePoly(d.train.xs, d.train.ys, 9, lam).slice(1)); ok(norm(0.1) < norm(0.001) && norm(10) < norm(0.1));
  const w11 = ridgePoly(d.train.xs, d.train.ys, 11, 0), w3 = ridgePoly(d.train.xs, d.train.ys, 3, 0);
  ok(rmse(w11, d.train.xs, d.train.ys) < rmse(w3, d.train.xs, d.train.ys), '차수를 올리면 훈련 오차는 줄어든다'); ok(rmse(w11, d.test.xs, d.test.ys) > 5 * rmse(w3, d.test.xs, d.test.ys), '외우면 새 자료에 약하다');
  const ex = Array.from({ length: 12 }, (_, i) => -1 + (2 * i) / 11), wi = ridgePoly(ex, ex.map((v) => Math.sin(4 * v) + v), 11, 0); ok(rmse(wi, ex, ex.map((v) => Math.sin(4 * v) + v)) < 1e-3, '고르게 놓인 12점에 11차 = 점을 모두 지난다');
});
test('순열 중요도: 쓸모없는 열은 거의 0, 핵심 열은 크다', () => {
  const H = makeHouses(300, 4), m = fitLinear(H.X, H.y), r = permutationImportance(m, H.X, H.y, 9, 10);
  ok(r.imp[0] > 30 * Math.max(r.imp[4], 1), `면적 ${r.imp[0]} vs 번호 ${r.imp[4]}`); ok(r.imp.every((v) => v > -1e3)); ok(Math.abs(m.w[1] - 12) < 1.5, '면적 계수 ≈ 12: ' + m.w[1]);
});
test('가우스 소거', () => { const w = solve([[2, 1], [1, 3]], [5, 10]); near(w[0], 1, 1e-12); near(w[1], 3, 1e-12); });
