/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 7단원 행렬·특이값 분해 계산 모음 — DOM 을 쓰지 않아 node 시험에서 그대로 부른다.
// 2×2 변환(행렬식·고유벡터), 3×3 회전 보간, 회전만으로 이뤄진 SVD, 유사 역행렬, 주성분 분석, 저계수 근사, 소프트 임퓨트, 랜덤 SVD.
import { svd, eigSym, matmul, transpose, zeros, range, rng, det, dot, norm, lowRank } from '../../lib/math.js';

/* ───── 2×2 ───── */
export const det2 = (A) => A[0][0] * A[1][1] - A[0][1] * A[1][0];
export const apply2 = (A, [x, y]) => [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y];
/** (1−t)·I + t·A — 항등에서 A 까지 서서히 */
export const lerpMat2 = (A, t) => [[(1 - t) + t * A[0][0], t * A[0][1]], [t * A[1][0], (1 - t) + t * A[1][1]]];
/**
 * 2×2 행렬의 실수 고유값·고유벡터. 복소수면 null.
 * 돌려주는 값: { values: [λ1, λ2], vectors: [[vx,vy],…](길이 1~2, 정규화) }
 */
export function eig2(A) {
  const [[a, b], [c, d]] = A, tr = a + d, dt = a * d - b * c, disc = tr * tr - 4 * dt;
  if (disc < -1e-12) return null;
  const sq = Math.sqrt(Math.max(0, disc)), l1 = (tr + sq) / 2, l2 = (tr - sq) / 2;
  const unit = (v) => { const n = Math.hypot(v[0], v[1]); return [v[0] / n, v[1] / n]; };
  const vec = (l) => (Math.abs(b) > 1e-12 ? unit([b, l - a]) : Math.abs(c) > 1e-12 ? unit([l - d, c]) : Math.abs(l - a) < 1e-9 ? [1, 0] : [0, 1]);
  if (sq < 1e-9) {
    if (Math.abs(b) < 1e-12 && Math.abs(c) < 1e-12) return { values: [l1, l2], vectors: [[1, 0], [0, 1]] };   // 스칼라 행렬: 모든 방향
    return { values: [l1, l2], vectors: [vec(l1)] };                                                        // 기울이기: 방향이 하나뿐
  }
  return { values: [l1, l2], vectors: [vec(l1), vec(l2)] };
}

/** 프리셋 2×2 변환 */
export const MAT2 = {
  identity: { label: '항등(그대로)', A: [[1, 0], [0, 1]] },
  rotate: { label: '회전 40°', A: [[Math.cos(0.7), -Math.sin(0.7)], [Math.sin(0.7), Math.cos(0.7)]] },
  scale: { label: '늘이기(대각)', A: [[1.8, 0], [0, 0.6]] },
  shear: { label: '기울이기', A: [[1, 0.9], [0, 1]] },
  reflect: { label: '뒤집기(반사)', A: [[-1, 0], [0, 1]] },
  project: { label: '사영(납작하게)', A: [[1, 0], [0, 0]] },
  sym: { label: '대칭 행렬', A: [[1.5, 0.7], [0.7, 1.2]] },
};
/** 웃는 얼굴 — 좌표 목록(닫힌 곡선·눈·입) */
export function smileyShape() {
  const 원 = (cx, cy, r, n = 48) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n)]);
  const 입 = Array.from({ length: 21 }, (_, i) => { const t = Math.PI * (1.15 + (0.7 * i) / 20); return [0.5 * Math.cos(t), 0.5 * Math.sin(t) + 0.12]; });
  return { face: 원(0, 0, 1), eyeL: 원(-0.38, 0.35, 0.1, 16), eyeR: 원(0.38, 0.35, 0.1, 16), mouth: 입 };
}

/* ───── 3×3 회전과 SVD ───── */
export const eye = (n) => range(n).map((i) => range(n).map((j) => (i === j ? 1 : 0)));
/** 회전 행렬 R 의 t 제곱(0→단위, 1→R) — 로드리게스 공식. 애니메이션에서 「절반만 돌리기」에 쓴다 */
export function rotPow(R, t) {
  const tr = R[0][0] + R[1][1] + R[2][2], c = Math.max(-1, Math.min(1, (tr - 1) / 2)), th = Math.acos(c), sn = Math.sin(th);
  if (th < 1e-9) return eye(3);
  let ax;
  if (sn > 1e-6) ax = [R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]].map((v) => v / (2 * sn));
  else {                                        // 거의 180° — 축은 (R+I)/2 = n nᵀ 의 열
    const M = R.map((r, i) => r.map((v, j) => (v + (i === j ? 1 : 0)) / 2)), i = [0, 1, 2].sort((a, b) => M[b][b] - M[a][a])[0];
    const col = M.map((r) => r[i]), n = norm(col); ax = col.map((v) => v / n);
  }
  const [x, y, z] = ax, K = [[0, -z, y], [z, 0, -x], [-y, x, 0]], K2 = matmul(K, K), s = Math.sin(t * th), q = 1 - Math.cos(t * th);
  return eye(3).map((r, i) => r.map((v, j) => v + s * K[i][j] + q * K2[i][j]));
}
/** 영벡터 열을 다른 열과 직교인 단위벡터로 채워 정규직교 기저를 완성 */
function 기저완성(U) {
  const m = U.length, n = U[0].length, cols = range(n).map((j) => U.map((r) => r[j]));
  for (let j = 0; j < n; j++) if (norm(cols[j]) < 0.5) {
    for (let e = 0; e < m; e++) {
      const v = new Array(m).fill(0); v[e] = 1;
      for (let q = 0; q < n; q++) if (q !== j && norm(cols[q]) > 0.5) { const d = dot(v, cols[q]); for (let t = 0; t < m; t++) v[t] -= d * cols[q][t]; }
      if (norm(v) > 0.3) { const nn = norm(v); cols[j] = v.map((x) => x / nn); break; }
    }
  }
  return U.map((_, i) => cols.map((c) => c[i]));
}
/**
 * 3×3 행렬의 SVD 를 「U, V 가 둘 다 진짜 회전(행렬식 +1)」이 되도록 다듬는다. A = U·diag(S)·Vᵀ.
 * 행렬식이 음수인 A 는 마지막 특이값이 음수가 되어(뒤집기를 늘이기에 흡수) 애니메이션이 자연스러워진다.
 */
export function svdRot(A) {
  const d = svd(A);
  let U = 기저완성(d.U), V = d.V.map((r) => r.slice()), S = d.S.slice();
  const 열뒤집기 = (M, j) => M.forEach((r) => { r[j] = -r[j]; });
  if (det(V) < 0) { 열뒤집기(V, 2); 열뒤집기(U, 2); }
  if (det(U) < 0) { 열뒤집기(U, 2); S[2] = -S[2]; }
  return { U, S, V };
}
export const matFromSvd = ({ U, S, V }) => matmul(matmul(U, S.map((s, i) => range(S.length).map((j) => (i === j ? s : 0)))), transpose(V));

/** 유사 역행렬 A⁺ = V Σ⁺ Uᵀ (특이값이 거의 0 이면 그 자리는 0 으로 둔다) */
export function pinv(A, tol = 1e-9) {
  const { U, S, V } = svd(A), cut = tol * Math.max(1, S[0]);
  const m = A.length, n = A[0].length, P = zeros(n, m);
  for (let t = 0; t < S.length; t++) if (S[t] > cut) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) P[i][j] += (V[i][t] * U[j][t]) / S[t];
  return P;
}

/* ───── 행렬 곱셈 세 가지 눈 ───── */
/** (i, j) 칸 = 행 i · 열 j — 항별 곱 목록과 합 */
export function rowColTerms(A, B, i, j) { const t = A[i].map((a, k) => ({ a, b: B[k][j], v: a * B[k][j] })); return { terms: t, sum: t.reduce((s, x) => s + x.v, 0) }; }
/** 열 조합: C 의 j 번째 열 = Σ_k B[k][j] · (A 의 k 번째 열) */
export function colCombo(A, B, j) { return { coefs: B.map((r) => r[j]), cols: range(A[0].length).map((k) => A.map((r) => r[k])), result: A.map((_, i) => A[i].reduce((s, a, k) => s + a * B[k][j], 0)) }; }
/** 외적의 합: C = Σ_k (A 의 k 번째 열) (B 의 k 번째 행) — 층(rank-1 행렬) 목록 */
export function outerLayers(A, B) { return range(A[0].length).map((k) => A.map((r) => B[k].map((b) => r[k] * b))); }
export const addMats = (Ms) => (Ms.length ? Ms.reduce((S, M) => S.map((r, i) => r.map((v, j) => v + M[i][j]))) : [[0, 0], [0, 0]]);

/* ───── 낮은 계수 근사(사진 압축) ───── */
/** 저장해야 할 숫자 비율 k(m+n+1) / (m·n) */
export const storageRatio = (m, n, k) => (k * (m + n + 1)) / (m * n);
/** 계수 k 근사의 제곱합 오차 = 버린 특이값의 제곱합(에카르트–영) */
export const tailEnergy = (S, k) => S.slice(k).reduce((s, v) => s + v * v, 0);
export const energyRatio = (S, k) => { const t = S.reduce((s, v) => s + v * v, 0); return t ? 1 - tailEnergy(S, k) / t : 1; };
/** k 번째 층 σ_k u_k v_kᵀ (0 부터) */
export function svdLayer({ U, S, V }, k) { return U.map((r) => V.map((v) => r[k] * S[k] * v[k])); }

/* ───── 주성분 분석 ───── */
export function meanVec(P) { const d = P[0].length; return range(d).map((j) => P.reduce((s, p) => s + p[j], 0) / P.length); }
/** 공분산(÷n) 과 고유분해. 돌려주는 값: { mean, cov, values, vectors } (vectors[i] = i 번째 주성분 방향) */
export function pca(P) {
  const mu = meanVec(P), d = mu.length, n = P.length;
  const cov = zeros(d, d);
  for (const p of P) for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) cov[i][j] += ((p[i] - mu[i]) * (p[j] - mu[j])) / n;
  const e = eigSym(cov);
  return { mean: mu, cov, values: e.values, vectors: e.vectors };
}
/** 2차원 점들을 각도 θ 방향 직선에 정사영했을 때의 분산 */
export function projVar2(P, theta) {
  const mu = meanVec(P), c = Math.cos(theta), s = Math.sin(theta);
  return P.reduce((acc, p) => { const t = (p[0] - mu[0]) * c + (p[1] - mu[1]) * s; return acc + t * t; }, 0) / P.length;
}
export const totalVar = (P) => { const mu = meanVec(P); return P.reduce((a, p) => a + p.reduce((s, v, j) => s + (v - mu[j]) ** 2, 0), 0) / P.length; };

/** 지어낸 2차원 점구름: 기울기 angle(라디안), 길이 sx, 폭 sy */
export function cloud2d(seed, n, sx, sy, angle) {
  const r = rng(seed), c = Math.cos(angle), s = Math.sin(angle);
  return Array.from({ length: n }, () => { const a = r.normal(0, sx), b = r.normal(0, sy); return [a * c - b * s + 3, a * s + b * c + 2]; });
}
/**
 * 지어낸 학생 60명(세 모둠)의 3가지 특징(공부 시간·수학·과학, 표준화된 값).
 * 실제로는 2차원 평면에 모여 있고 세 번째 방향으로는 거의 퍼지지 않게 설계했다.
 */
export function studentData(seed = 21) {
  const r = rng(seed);
  const u1 = [0.6, 0.55, 0.58], u2 = [-0.7, 0.71, 0.05], u3 = [0.38, 0.43, -0.82];
  const 정규화 = (v) => { const n = norm(v); return v.map((x) => x / n); };
  const [e1, e2, e3] = [u1, u2, u3].map(정규화);
  const 중심 = [[-1.7, 0.3], [1.4, 1.2], [0.5, -1.5]], 이름 = ['A 모둠', 'B 모둠', 'C 모둠'], pts = [], grp = [];
  중심.forEach((c, g) => { for (let i = 0; i < 20; i++) {
    const a = c[0] + r.normal(0, 0.55), b = c[1] + r.normal(0, 0.5), z = r.normal(0, 0.12);
    pts.push(range(3).map((k) => a * e1[k] + b * e2[k] + z * e3[k] + 0)); grp.push(g);
  } });
  return { points: pts, groups: grp, names: 이름, features: ['공부 시간', '수학', '과학'] };
}

/* ───── 추천(소프트 임퓨트)과 잠재 의미 분석 ───── */
/**
 * 빠진 칸 채우기 — 빠진 칸을 평균으로 시작해 「계수 k 근사로 다시 만들기 → 빠진 칸만 새 값으로」를 반복한다.
 * M: 행렬, mask[i][j] = true 면 관측된 값. 돌려주는 값: 채워진 전체 행렬(관측 칸은 원래 값 유지).
 */
export function softImpute(M, mask, k, iters = 80) {
  let sum = 0, cnt = 0;
  M.forEach((r, i) => r.forEach((v, j) => { if (mask[i][j]) { sum += v; cnt++; } }));
  const mu = cnt ? sum / cnt : 0;
  let X = M.map((r, i) => r.map((v, j) => (mask[i][j] ? v - mu : 0)));
  for (let t = 0; t < iters; t++) {
    const L = lowRank(svd(X), k);
    X = M.map((r, i) => r.map((v, j) => (mask[i][j] ? v - mu : L[i][j])));
  }
  const L = lowRank(svd(X), k);
  return M.map((r, i) => r.map((v, j) => (mask[i][j] ? v : L[i][j] + mu)));
}
export function ratingData(seed = 4) {
  const r = rng(seed);
  const users = ['하늘', '모래', '달님', '보라', '구름', '나무', '바다', '별'];
  const taste = [[0.9, -0.3], [0.8, 0.1], [-0.2, 0.9], [-0.4, 0.8], [0.5, 0.5], [0.7, -0.6], [-0.7, 0.4], [0.1, 1.0]];
  const items = ['불꽃 추격', '은하 대전', '비 오는 날의 편지', '파리의 첫눈', '웃음 폭탄 작전', '바람의 정원'];
  const load = [[1.0, 0.0], [0.9, -0.1], [-0.1, 1.0], [0.1, 0.9], [0.6, 0.6], [0.4, 0.3]];
  const truth = taste.map((t) => load.map((l) => Math.max(1, Math.min(5, Math.round((3 + 1.6 * (t[0] * l[0] + t[1] * l[1])) * 10) / 10))));
  const rated = truth.map((row) => row.map((v) => Math.max(1, Math.min(5, Math.round((v + r.normal(0, 0.1)) * 10) / 10))));
  // 가려진 칸: 사용자마다 1~2 칸, 영화마다 최소 3명은 평가한 채로 둔다
  const mask = rated.map((row) => row.map(() => true));
  let hid = 0;
  while (hid < 11) { const i = r.int(0, 7), j = r.int(0, 5); if (!mask[i][j]) continue; if (mask[i].filter(Boolean).length <= 4) continue; if (mask.reduce((s, row) => s + (row[j] ? 1 : 0), 0) <= 5) continue; mask[i][j] = false; hid++; }
  return { users, items, rated, truth, mask, taste, load };
}
export const rmseOn = (A, B, sel) => { let s = 0, n = 0; A.forEach((r, i) => r.forEach((v, j) => { if (sel(i, j)) { s += (v - B[i][j]) ** 2; n++; } })); return Math.sqrt(s / Math.max(1, n)); };

/** 단어×문서 빈도표(지어낸 글 여섯 편) */
export function lsaData() {
  const words = ['로켓', '우주선', '별', '궤도', '반죽', '오븐', '설탕', '레시피'];
  const docs = ['우주 1', '우주 2', '우주 3', '우주 4', '빵 1', '빵 2'];
  const C = [
    [3, 0, 2, 0, 0, 0],
    [0, 3, 1, 2, 0, 0],
    [2, 2, 3, 1, 0, 1],
    [1, 1, 0, 3, 0, 0],
    [0, 0, 0, 0, 3, 2],
    [0, 0, 0, 1, 2, 3],
    [0, 0, 0, 0, 2, 1],
    [0, 1, 0, 0, 1, 3],
  ];
  return { words, docs, C };
}
/** 단어·문서를 k 차원 잠재 공간에 놓는다: 단어 = U_k Σ_k, 문서 = V_k Σ_k */
export function lsaEmbed(C, k) {
  const { U, S, V } = svd(C);
  return { words: U.map((r) => r.slice(0, k).map((v, t) => v * S[t])), docs: V.map((r) => r.slice(0, k).map((v, t) => v * S[t])), S };
}

/* ───── 랜덤 SVD ───── */
function 정규직교(Y) {          // 열에 대한 수정 그램–슈미트
  const m = Y.length, l = Y[0].length, cols = range(l).map((j) => Y.map((r) => r[j]));
  for (let j = 0; j < l; j++) {
    const 처음 = norm(cols[j]);
    for (let 번 = 0; 번 < 2; 번++) for (let q = 0; q < j; q++) { const d = dot(cols[j], cols[q]); for (let t = 0; t < m; t++) cols[j][t] -= d * cols[q][t]; }   // 두 번 하면 오차가 줄어든다
    const n = norm(cols[j]);
    cols[j] = n > 1e-9 * Math.max(1, 처음) ? cols[j].map((v) => v / n) : new Array(m).fill(0);   // 계수가 모자라 남는 열은 0
  }
  return Y.map((_, i) => cols.map((c) => c[i]));
}
/** 무작위 스케치로 상위 k 개 특이값을 빠르게 어림한다 (Halko 외 방식) */
export function randomizedSvd(A, k, { oversample = 5, power = 1, seed = 1 } = {}) {
  const r = rng(seed), n = A[0].length, l = Math.min(n, k + oversample);
  const Omega = Array.from({ length: n }, () => Array.from({ length: l }, () => r.normal()));
  let Y = matmul(A, Omega);
  for (let t = 0; t < power; t++) Y = matmul(A, matmul(transpose(A), 정규직교(Y)));
  const Q = 정규직교(Y), B = matmul(transpose(Q), A), { U, S, V } = svd(B);
  return { U: matmul(Q, U).map((row) => row.slice(0, k)), S: S.slice(0, k), V: V.map((row) => row.slice(0, k)) };
}
