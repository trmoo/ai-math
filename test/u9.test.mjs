/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 9단원 계산 시험 — 알려진 정답과 대조
import { test, ok, near } from './harness.mjs';
import { rng, normalPdf, mean } from '../src/lib/math.js';
import { logGauss2D, sampleGauss2D, fitGaussian2D, sampleMixture, emStep, initMixture, logLikMixture, logLik, gradLogLik, mleNormal, ascendStep,
  buildNgram, nextProbs, entropy, stepDist, stationary, walk, mixingTime, flowF, flowInv, flowDensity, det2x2, makeTilted, reconError, pcaAngle, klNormal,
  ganInit, ganStep, ganD, shapePoints, schedule, forwardNoise, exactScore, reverseStep, bimodalTarget, metropolis } from '../src/units/u9-gen/calc.js';

test('2차원 정규 밀도: 표준이면 꼭대기 1/(2π)', () => near(Math.exp(logGauss2D([0, 0], [0, 0], [[1, 0], [0, 1]])), 1 / (2 * Math.PI), 1e-12));
test('2차원 정규 표본의 평균·공분산이 모수와 같다', () => {
  const r = rng(3), S = [[2, 0.9], [0.9, 1]], pts = Array.from({ length: 20000 }, () => sampleGauss2D([1, -2], S, r)), f = fitGaussian2D(pts);
  near(f.mu[0], 1, 0.05); near(f.mu[1], -2, 0.05); near(f.cov[0][0], 2, 0.1); near(f.cov[0][1], 0.9, 0.06); near(f.cov[1][1], 1, 0.06);
});
test('EM 은 가능도를 줄이지 않고 두 덩어리를 찾는다', () => {
  const r = rng(5), data = sampleMixture([{ w: 0.5, mu: [-3, 0], cov: [[0.4, 0], [0, 0.4]] }, { w: 0.5, mu: [3, 1], cov: [[0.4, 0], [0, 0.4]] }], 400, r);
  let comps = initMixture(data, 2, 2), prev = -Infinity;
  for (let i = 0; i < 25; i++) { comps = emStep(data, comps); const L = logLikMixture(data, comps); ok(L >= prev - 1e-6, '가능도 감소'); prev = L; }
  const xs = comps.map((c) => c.mu[0]).sort((a, b) => a - b); near(xs[0], -3, 0.2); near(xs[1], 3, 0.2); near(comps[0].w + comps[1].w, 1, 1e-9);
});
test('정규 MLE: 평균과 σ̂ 에서 기울기가 0', () => {
  const xs = [2, 3, 5, 7, 8], m = mleNormal(xs); near(m.mu, 5, 1e-12); near(m.sigma, Math.sqrt(26 / 5), 1e-12);
  const [gm, gs] = gradLogLik(xs, m.mu, m.sigma); near(gm, 0, 1e-9); near(gs, 0, 1e-9);
});
test('로그 가능도는 MLE 에서 최대', () => { const xs = [2, 3, 5, 7, 8], m = mleNormal(xs), L0 = logLik(xs, m.mu, m.sigma); ok(L0 > logLik(xs, m.mu + 0.3, m.sigma) && L0 > logLik(xs, m.mu, m.sigma * 1.2) && L0 > logLik(xs, m.mu, m.sigma * 0.8)); });
test('경사 상승은 MLE 로 수렴', () => { const xs = [1, 2, 4, 6, 7, 9]; let s = { mu: 0, sigma: 3 }; for (let i = 0; i < 400; i++) s = ascendStep(xs, s.mu, s.sigma); const m = mleNormal(xs); near(s.mu, m.mu, 0.02); near(s.sigma, m.sigma, 0.03); });
test('n-그램: 개수와 확률', () => {
  const M = buildNgram('abababac', 2), r = nextProbs(M, 2, 'a', 1);
  const pb = r.probs.find((x) => x.ch === 'b').p; near(pb, 3 / 4, 1e-12); ok(r.count === 4); ok(r.used === 1);
});
test('온도: 낮으면 가장 흔한 쪽으로 쏠리고 높으면 평평', () => {
  const M = buildNgram('abababac', 2), 낮 = nextProbs(M, 2, 'a', 0.1).probs[0].p, 높 = nextProbs(M, 2, 'a', 5).probs[0].p;
  ok(낮 > 0.99 && 높 < 0.65); ok(entropy(nextProbs(M, 2, 'a', 5).probs) > entropy(nextProbs(M, 2, 'a', 0.5).probs));
});
test('n-그램 백오프: 처음 보는 문맥도 답한다', () => { const M = buildNgram('abcabc', 3), r = nextProbs(M, 3, 'zz', 1); ok(r.probs.length > 0 && r.used === 0); });
test('마르코프: 두 상태 정상 분포 [5/6, 1/6]', () => { const pi = stationary([[0.9, 0.1], [0.5, 0.5]]); near(pi[0], 5 / 6, 1e-9); near(pi[1], 1 / 6, 1e-9); });
test('마르코프: 한 걸음 분포와 확률 보존', () => { const q = stepDist([1, 0, 0], [[0.5, 0.3, 0.2], [0.1, 0.8, 0.1], [0.3, 0.3, 0.4]]); near(q.reduce((a, b) => a + b, 0), 1, 1e-12); near(q[1], 0.3, 1e-12); });
test('마르코프: 오래 걸으면 방문 비율이 정상 분포에 가깝다', () => { const P = [[0.9, 0.1], [0.5, 0.5]], path = walk(P, 1, 40000, rng(2)); near(path.filter((s) => s === 0).length / path.length, 5 / 6, 0.02); ok(mixingTime(P, 1) > 0 && isFinite(mixingTime(P, 1))); });
test('변수 변환: 역함수와 밀도가 1 로 적분된다', () => {
  const s = 1.3, m = 0.5, a = 1.8; near(flowF(flowInv(2.2, s, m, a), s, m, a), 2.2, 1e-9);
  let area = 0; for (let x = -12; x <= 14; x += 0.01) area += flowDensity(x, s, m, a) * 0.01; near(area, 1, 2e-3);
  near(flowDensity(m, s, m, 0), normalPdf(0) / s, 1e-9);
});
test('행렬 변환의 넓이 배율 = 행렬식', () => near(det2x2([[2, 1], [0.5, 1.5]]), 2.5, 1e-12));
test('오토인코더: 주성분 방향이 복원 오차 최소', () => {
  const D = makeTilted(300, 35, 1.6, 0.3, 4), th = pcaAngle(D); near((th * 180) / Math.PI, 35, 4);
  ok(reconError(D, th) < reconError(D, th + 0.4) && reconError(D, th) < reconError(D, th - 0.4)); ok(reconError(D, th) < 0.2);
});
test('KL 발산: N(0,1) 과 같으면 0', () => { near(klNormal(0, 1), 0, 1e-12); near(klNormal(1, 1), 0.5, 1e-12); ok(klNormal(0, 2) > 0); });
test('GAN: 훈련하면 생성자 평균이 진짜 평균 근처로', () => {
  for (const seed of [1, 2]) { const st = ganInit(), cfg = { muR: 4, sigR: 1.2, bimodal: false, lrD: 0.05, lrG: 0.15, kD: 1, batch: 128 }, r = rng(seed); for (let i = 0; i < 2500; i++) ganStep(st, cfg, r); near(st.b, 4, 0.9); ok(st.a > 0.3 && st.a < 2.5); }
});
test('GAN: 판별자 D 는 0~1', () => { const st = ganInit(); ok(ganD(st, 3) >= 0 && ganD(st, 3) <= 1); near(ganD(st, 0), 0.5, 1e-12); });
test('확산: 앞으로 가기 — ᾱ=1 이면 그대로, 끝에는 잡음뿐', () => {
  const sch = schedule(100); near(sch.abar[0], 1, 0); ok(sch.abar[100] < 0.01); const x = forwardNoise([1, 2], [0.3, -0.4], 1); near(x[0], 1, 1e-12);
  const pts = shapePoints('heart', 400), r = rng(9), 끝 = pts.map((p) => forwardNoise(p, [r.normal(), r.normal()], sch.abar[100])); near(mean(끝.map((p) => p[0])), 0, 0.15);
});
test('확산: 정확한 점수는 데이터 쪽을 가리킨다', () => { const data = [[1, 1]], sc = exactScore([2, 2], data, 0.5); ok(sc[0] < 0 && sc[1] < 0); const sc2 = exactScore([0, 0], data, 0.5); ok(sc2[0] > 0); });
test('확산: 정확한 점수로 되돌리면 그림 근처에 도착', () => {
  const data = shapePoints('star', 200, 3), sch = schedule(100), r = rng(4); let ok수 = 0;
  for (let k = 0; k < 20; k++) { let x = [r.normal(), r.normal()]; for (let t = 100; t >= 1; t--) x = reverseStep(x, t, data, sch, r); const d = Math.min(...data.map((q) => Math.hypot(q[0] - x[0], q[1] - x[1]))); if (d < 0.25) ok수++; }
  ok(ok수 >= 17, '도착 ' + ok수);
});
test('메트로폴리스: 오래 돌리면 목표 분포의 두 봉우리 비율(60:40)', () => {
  const { xs, rate } = metropolis(bimodalTarget, 60000, 2.0, 0, rng(6)), 왼 = xs.filter((x) => x < 0.1).length / xs.length;
  near(왼, 0.6, 0.06); ok(rate > 0.1 && rate < 0.9);
});
