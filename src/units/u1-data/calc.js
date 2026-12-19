/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 1단원 계산 함수 — DOM 을 쓰지 않아 node 시험(test/u1.test.mjs)에서 그대로 부른다.
import { transpose, matmul, matvec, normalCdf } from '../../lib/math.js';

/** 다항식 최소제곱 — 정규 방정식 (XᵀX) w = Xᵀy 를 가우스 소거로 푼다 */
export function polyFit(xs, ys, deg) {
  const X = xs.map((x) => Array.from({ length: deg + 1 }, (_, k) => x ** k));
  const Xt = transpose(X), A = matmul(Xt, X), v = matvec(Xt, ys);
  const n = A.length, M = A.map((r, i) => [...r, v[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    [M[c], M[piv]] = [M[piv], M[c]];
    if (Math.abs(M[c][c]) < 1e-12) continue;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => (Math.abs(r[i]) < 1e-12 ? 0 : r[n] / r[i]));
}

/** 표준화된 이변량 정규 밀도 f(x, y) — 평균 0, 표준편차 sx, sy, 상관 ρ */
export function biNormal(x, y, sx, sy, rho) {
  const zx = x / sx, zy = y / sy, q = 1 - rho * rho;
  return Math.exp(-(zx * zx - 2 * rho * zx * zy + zy * zy) / (2 * q)) / (2 * Math.PI * sx * sy * Math.sqrt(q));
}

/** 두 비율의 z 검정 — 돌려주는 값: { z, pval(양쪽) } */
export function twoPropZ(cA, nA, cB, nB) {
  const pA = cA / nA, pB = cB / nB, pp = (cA + cB) / (nA + nB);
  const se = Math.sqrt(pp * (1 - pp) * (1 / nA + 1 / nB));
  const z = se > 0 ? (pB - pA) / se : 0;
  return { z, pval: 2 * (1 - normalCdf(Math.abs(z))) };
}
