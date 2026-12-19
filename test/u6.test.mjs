/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 6단원 합성곱 계산 시험 — 손으로 계산한 정답과 대조
import { test, ok, near } from './harness.mjs';
import { outSize, corr1d, conv1d, corr2d, conv2d, pool2d, toeplitz1d, gaussian1d, gaussian2d, sobelMag, makeImage, shiftImage, relDiff, cnnShapes, classifyShape, shapeImage, SHAPE_CLASSES, windowAt, KERNELS_2D, kernelSum } from '../src/units/u6-cnn/calc.js';

test('출력 크기 공식', () => { ok(outSize(5, 3) === 3); ok(outSize(5, 3, 1) === 5); ok(outSize(7, 3, 0, 2) === 3); ok(outSize(28, 5, 0, 1) === 24); ok(outSize(8, 3, 1, 2) === 4); });
test('1차원 교차상관 정답', () => { const r = corr1d([1, 2, 3, 4, 5], [1, 0, -1]); ok(r.join() === '-2,-2,-2'); });
test('1차원 합성곱은 커널을 뒤집는다', () => {
  ok(conv1d([1, 2, 3, 4, 5], [1, 0, -1]).join() === '2,2,2');
  ok(conv1d([1, 2, 3], [1, 2, 3], 2).join() === '1,4,10,12,9');   // (1,2,3)*(1,2,3) 전체 합성곱
});
test('이동평균은 직선을 그대로 둔다', () => { const r = corr1d([1, 2, 3, 4, 5, 6], [1 / 3, 1 / 3, 1 / 3]); r.forEach((v, i) => near(v, i + 2, 1e-12)); });
test('2차원 합성곱 — 손계산', () => {
  const img = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  const r = corr2d(img, [[1, 0], [0, -1]]);
  ok(r[0].join() === '-4,-4' && r[1].join() === '-4,-4');
  near(corr2d(img, [[0, 0, 0], [0, 1, 0], [0, 0, 0]], 1)[2][2], 9, 1e-12);       // 항등 + 패딩 → 그대로
  ok(corr2d(img, [[1, 1, 1], [1, 1, 1], [1, 1, 1]])[0][0] === 45);
});
test('가로 경계 필터는 세로로 변하는 곳에서 반응', () => {
  const img = Array.from({ length: 6 }, (_, i) => new Array(6).fill(i < 3 ? 0 : 1));
  const r = corr2d(img, KERNELS_2D.edgeH.k);
  ok(r[1][0] === 4 && r[0][0] === 0 && r[3][0] === 0, JSON.stringify(r));
});
test('창 안 곱의 합 = 합성곱 한 칸', () => {
  const img = makeImage(8, 'face'), k = KERNELS_2D.sharpen.k, full = corr2d(img, k, 1, 2);
  const w = windowAt(img, k, 1, 2, 1, 2); near(w.sum, full[1][2], 1e-12);
});
test('풀링 정답', () => {
  const m = [[1, 3, 2, 0], [4, 2, 1, 1], [0, 0, 5, 6], [1, 2, 7, 8]];
  ok(pool2d(m, 2, 2, 'max').flat().join() === '4,2,2,8');
  ok(pool2d(m, 2, 2, 'avg').flat().join() === '2.5,1,0.75,6.5');
  ok(pool2d(m, 2, 1, 'max').length === 3);
});
test('토플리츠 행렬 곱 = 교차상관', () => {
  const x = [3, 1, 4, 1, 5, 9], k = [2, -1, 3], T = toeplitz1d(k, x.length), y = corr1d(x, k);
  ok(T.length === 4 && T[0].length === 6);
  T.forEach((row, i) => near(row.reduce((s, v, j) => s + v * x[j], 0), y[i], 1e-12));
});
test('가우시안 커널 합 1 · 대칭', () => { const g = gaussian1d(5, 1); near(g.reduce((a, b) => a + b, 0), 1, 1e-12); near(g[0], g[4], 1e-12); near(gaussian2d(5, 1).flat().reduce((a, b) => a + b, 0), 1, 1e-12); });
test('이진 경계에서 소벨 크기', () => { const img = Array.from({ length: 6 }, () => [0, 0, 0, 1, 1, 1]); const m = sobelMag(img); near(m[3][2], 4, 1e-12); near(m[3][0], 0, 1e-12); });
test('합성곱은 선형 · 이동해도 같은 모양', () => {
  const a = makeImage(10, 'house'), k = KERNELS_2D.blur.k;
  near(kernelSum(k), 1, 1e-12);
  const s = shiftImage(a, 1, 0), ra = corr2d(a, k, 1), rs = corr2d(s, k, 1);
  near(rs[5][5], ra[5][4], 1e-12);        // 입력을 한 칸 옮기면 출력도 한 칸 옮겨진다
  ok(relDiff(a, s) > 0);
});
test('합성곱 신경망 크기·매개변수(LeNet 모양)', () => {
  const r = cnnShapes({ inH: 28, inC: 1, f1: 6, k1: 5, s1: 1, same1: false, f2: 16, k2: 5, s2: 1, same2: false, units: 120, classes: 10 });
  const L = r.layers;
  ok(L[1].h === 24 && L[1].params === 156 && L[2].h === 12);
  ok(L[3].h === 8 && L[3].params === 2416 && L[4].h === 4);
  ok(L[5].params === (4 * 4 * 16 + 1) * 120 && L[6].params === 1210);
  ok(r.valid);
  ok(!cnnShapes({ inH: 8, inC: 1, f1: 4, k1: 5, s1: 2, same1: false, f2: 4, k2: 5, s2: 1, same2: false, units: 8, classes: 3 }).valid);
});
test('손으로 만든 필터가 네 도형을 맞춘다', () => {
  ['v', 'h', 'plus', 'x'].forEach((k, i) => { const r = classifyShape(shapeImage(12, k)); ok(r.best === i, `${k} → ${SHAPE_CLASSES[r.best]} ${r.probs.map((p) => p.toFixed(2))}`); near(r.probs.reduce((a, b) => a + b, 0), 1, 1e-12); });
  ok(classifyShape(shapeImage(12, 'v')).probs[0] > 0.9);
});
test('2차원 진짜 합성곱은 비대칭 커널에서 교차상관과 다르다', () => {
  const img = [[0, 0, 0], [0, 1, 0], [0, 0, 0]], k = [[1, 2, 0], [0, 0, 0], [0, 0, 3]];
  ok(corr2d(img, k, 1)[0][0] === 3 && conv2d(img, k, 1)[0][0] === 1);
});
