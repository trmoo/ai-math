/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 7단원 행렬·특이값 분해 계산 시험 — 알려진 정답과 대조
import { test, ok, near } from './harness.mjs';
import { svd, lowRank, matmul, transpose, det, cosine } from '../src/lib/math.js';
import { det2, eig2, lerpMat2, rotPow, svdRot, matFromSvd, pinv, rowColTerms, colCombo, outerLayers, addMats, storageRatio, tailEnergy, energyRatio, pca, projVar2, totalVar, cloud2d, studentData, softImpute, ratingData, rmseOn, lsaData, lsaEmbed, randomizedSvd, eye } from '../src/units/u7-svd/calc.js';

const 가깝다 = (A, B, tol = 1e-8) => A.forEach((r, i) => r.forEach((v, j) => near(v, B[i][j], tol)));

test('2×2 행렬식과 고유값', () => {
  near(det2([[3, 1], [2, 4]]), 10, 1e-12);
  const e = eig2([[2, 1], [1, 2]]); near(e.values[0], 3, 1e-12); near(e.values[1], 1, 1e-12);
  near(Math.abs(e.vectors[0][0]), Math.SQRT1_2, 1e-9); near(Math.abs(e.vectors[0][1]), Math.SQRT1_2, 1e-9);
  ok(eig2([[0, -1], [1, 0]]) === null, '회전은 실수 고유값이 없다');
  ok(eig2([[1, 1], [0, 1]]).vectors.length === 1, '기울이기는 고유 방향이 하나');
});
test('고유벡터는 방향을 유지한다(Av = λv)', () => {
  const A = [[2, 1], [0.5, 3]], e = eig2(A);
  e.vectors.forEach((v, i) => { const Av = [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]]; near(Av[0], e.values[i] * v[0], 1e-9); near(Av[1], e.values[i] * v[1], 1e-9); });
});
test('항등에서 A 로 가는 보간의 행렬식', () => { near(det2(lerpMat2([[2, 0], [0, 4]], 0)), 1, 1e-12); near(det2(lerpMat2([[2, 0], [0, 4]], 1)), 8, 1e-12); near(det2(lerpMat2([[2, 0], [0, 4]], 0.5)), 1.5 * 2.5, 1e-12); });
test('회전 보간: R^t 를 두 번 곱하면 R', () => {
  const th = 1.1, R = [[Math.cos(th), -Math.sin(th), 0], [Math.sin(th), Math.cos(th), 0], [0, 0, 1]];
  const H = rotPow(R, 0.5); 가깝다(matmul(H, H), R, 1e-9); 가깝다(rotPow(R, 1), R, 1e-9); 가깝다(rotPow(R, 0), eye(3), 1e-12);
  const 반바퀴 = [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]; 가깝다(matmul(rotPow(반바퀴, 0.5), rotPow(반바퀴, 0.5)), 반바퀴, 1e-8);
});
test('SVD: U Σ Vᵀ 가 원래 행렬이고 U·V 는 회전', () => {
  [[[3, 1, 2], [0, 4, 1], [2, 2, 5]], [[1, 2, 0], [0, 1, 3], [4, 0, 1]], [[2, 0, 0], [0, 1, 0], [0, 0, -3]], [[1, 2, 3], [2, 4, 6], [1, 1, 1]]].forEach((A) => {
    const d = svdRot(A); 가깝다(matFromSvd(d), A, 1e-8);
    near(det(d.U), 1, 1e-8); near(det(d.V), 1, 1e-8); 가깝다(matmul(transpose(d.U), d.U), eye(3), 1e-8);
  });
});
test('특이값 제곱 = AᵀA 의 고유값', () => {
  const A = [[3, 1, 2], [0, 4, 1], [2, 2, 5]], S = svd(A).S, AtA = matmul(transpose(A), A);
  const tr = AtA[0][0] + AtA[1][1] + AtA[2][2]; near(S.reduce((s, v) => s + v * v, 0), tr, 1e-8);   // 고유값의 합 = 대각합
  near(S.reduce((p, v) => p * v, 1), Math.abs(det(A)), 1e-8);
});
test('유사 역행렬', () => {
  const A = [[1, 2], [3, 4], [5, 6]], P = pinv(A); 가깝다(matmul(P, A), eye(2), 1e-8);
  const B = [[1, 2], [2, 4]], Q = pinv(B); 가깝다(matmul(matmul(B, Q), B), B, 1e-8);   // 계수 부족 — A A⁺ A = A
  near(Q[0][0], 0.04, 1e-9);
});
test('행렬 곱 세 가지 눈이 같은 결과', () => {
  const A = [[1, 2, 3], [4, 5, 6]], B = [[1, 0], [2, 1], [0, 3]], C = matmul(A, B);
  near(rowColTerms(A, B, 1, 1).sum, C[1][1], 1e-12);
  [0, 1].forEach((j) => colCombo(A, B, j).result.forEach((v, i) => near(v, C[i][j], 1e-12)));
  가깝다(addMats(outerLayers(A, B)), C, 1e-12); ok(outerLayers(A, B).length === 3);
});
test('낮은 계수 근사 오차 = 버린 특이값의 제곱합', () => {
  const A = [[4, 0, 1, 2], [1, 3, 0, 1], [0, 2, 5, 1], [2, 1, 1, 6], [1, 0, 2, 2]], d = svd(A);
  [1, 2, 3].forEach((k) => { const B = lowRank(d, k); let e = 0; A.forEach((r, i) => r.forEach((v, j) => { e += (v - B[i][j]) ** 2; })); near(e, tailEnergy(d.S, k), 1e-8); });
  near(energyRatio(d.S, d.S.length), 1, 1e-12); near(storageRatio(64, 64, 8), (8 * 129) / 4096, 1e-12);
});
test('PCA: 분산이 가장 큰 방향', () => {
  const P = cloud2d(3, 400, 2, 0.5, 0.6), r = pca(P);
  ok(r.values[0] > 3 && r.values[1] < 0.4); near(Math.abs(Math.atan2(r.vectors[0][1], r.vectors[0][0])) % Math.PI, 0.6, 0.08);
  near(projVar2(P, Math.atan2(r.vectors[0][1], r.vectors[0][0])), r.values[0], 1e-9);
  near(projVar2(P, 0.2) + projVar2(P, 0.2 + Math.PI / 2), totalVar(P), 1e-9);   // 직교 두 방향 분산의 합은 전체 분산
  ok(Array.from({ length: 30 }, (_, i) => projVar2(P, (i * Math.PI) / 30)).every((v) => v <= r.values[0] + 1e-9));
});
test('학생 자료: 거의 평면에 있고 세 번째 성분은 작다', () => {
  const D = studentData(21), r = pca(D.points), tot = r.values.reduce((a, b) => a + b, 0);
  ok(D.points.length === 60 && r.values[2] / tot < 0.05, '3번째 성분 비율 ' + r.values[2] / tot); ok((r.values[0] + r.values[1]) / tot > 0.95);
});
test('추천: 계수 2 로 채운 값이 계수 1 보다 정확', () => {
  const D = ratingData(4), hidden = (i, j) => !D.mask[i][j];
  const r1 = rmseOn(softImpute(D.rated, D.mask, 1), D.truth, hidden), r2 = rmseOn(softImpute(D.rated, D.mask, 2), D.truth, hidden);
  ok(D.mask.flat().filter((v) => !v).length === 11); ok(r2 < r1 && r2 < 0.5, `k=1 ${r1} k=2 ${r2}`);
});
test('LSA: 같은 주제 단어가 잠재 공간에서 더 비슷', () => {
  const { words, C } = lsaData(), E = lsaEmbed(C, 2).words, i = (w) => words.indexOf(w);
  ok(cosine(E[i('로켓')], E[i('우주선')]) > 0.9 && cosine(E[i('로켓')], E[i('반죽')]) < 0.3 && cosine(E[i('반죽')], E[i('오븐')]) > 0.9);
});
test('랜덤 SVD 가 정확한 특이값에 가깝다', () => {
  const L = [], R = []; for (let i = 0; i < 80; i++) L.push([Math.sin(i / 7), Math.cos(i / 5), (i % 9) / 9]);
  for (let j = 0; j < 50; j++) R.push([Math.cos(j / 4), Math.sin(j / 6), (j % 7) / 7]);
  const A = matmul(L, transpose(R)), ex = svd(A).S, rd = randomizedSvd(A, 3, { seed: 3 }).S;
  [0, 1, 2].forEach((t) => near(rd[t], ex[t], 1e-6 * ex[0]));
});
