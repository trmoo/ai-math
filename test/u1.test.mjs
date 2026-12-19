/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 공용 수학(lib/math.js)과 1단원 계산 시험
import { test, ok, near } from './harness.mjs';
import { rng, mean, std, softmax, svd, lowRank, eigSym, matmul, transpose, normalCdf, normalPdf, linearFit, fmt } from '../src/lib/math.js';
import { polyFit, biNormal, twoPropZ } from '../src/units/u1-data/calc.js';

test('같은 씨앗이면 같은 난수', () => { const a = rng(3), b = rng(3); for (let i = 0; i < 5; i++) near(a.rand(), b.rand(), 0); });
test('정규 난수 평균·표준편차', () => { const r = rng(1); const xs = Array.from({ length: 20000 }, () => r.normal(5, 2)); near(mean(xs), 5, 0.05); near(std(xs), 2, 0.05); });
test('소프트맥스 합 1 · 순서 보존', () => { const s = softmax([1, 2, 3]); near(s.reduce((a, b) => a + b, 0), 1, 1e-12); ok(s[2] > s[1] && s[1] > s[0]); near(s[2], 0.665241, 1e-5); });
test('정규 누적 분포 68-95-99.7', () => { near(normalCdf(1) - normalCdf(-1), 0.6827, 1e-3); near(normalCdf(1.96) - normalCdf(-1.96), 0.95, 1e-3); near(normalCdf(3) - normalCdf(-3), 0.9973, 1e-3); });
test('정규 밀도 꼭대기', () => near(normalPdf(0), 1 / Math.sqrt(2 * Math.PI), 1e-12));
test('특이값 분해로 원래 행렬 복원', () => {
  const A = [[3, 1, 2], [1, 4, 0], [2, 0, 5], [1, 1, 1]];
  const d = svd(A); const B = lowRank(d, 3);
  A.forEach((row, i) => row.forEach((v, j) => near(B[i][j], v, 1e-8)));
  ok(d.S[0] >= d.S[1] && d.S[1] >= d.S[2], '내림차순');
});
test('넓은 행렬도 특이값 분해', () => { const A = [[1, 2, 3, 4], [2, 0, 1, 1]]; const B = lowRank(svd(A), 2); A.forEach((r, i) => r.forEach((v, j) => near(B[i][j], v, 1e-8))); });
test('대칭 행렬 고유값', () => { const e = eigSym([[2, 1], [1, 2]]); near(e.values[0], 3, 1e-9); near(e.values[1], 1, 1e-9); });
test('최소제곱 직선', () => { const f = linearFit([0, 1, 2, 3], [1, 3, 5, 7]); near(f.a, 2, 1e-12); near(f.b, 1, 1e-12); });
test('fmt 음수 기호', () => { ok(fmt(-1.5, 1) === '−1.5'); ok(fmt(2.0, 2) === '2'); ok(fmt(-0.0001, 2) === '0'); });
test('다항식 맞추기 — 포물선 정확 복원', () => { const xs = [-1, -0.5, 0, 0.5, 1]; const w = polyFit(xs, xs.map((x) => 2 - x + 3 * x * x), 2); near(w[0], 2, 1e-9); near(w[1], -1, 1e-9); near(w[2], 3, 1e-9); });
test('이변량 정규 부피 1', () => { let s = 0; const h = 0.05; for (let x = -6; x <= 6; x += h) for (let y = -6; y <= 6; y += h) s += biNormal(x, y, 1.2, 0.8, 0.6) * h * h; near(s, 1, 1e-3); });
test('두 비율 z 검정', () => { const t = twoPropZ(100, 1000, 130, 1000); ok(t.z > 2 && t.z < 2.2, 'z=' + t.z); ok(t.pval < 0.05); near(twoPropZ(50, 500, 50, 500).z, 0, 1e-12); });
