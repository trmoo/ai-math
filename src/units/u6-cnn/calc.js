/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 6단원 합성곱 계산 모음 — DOM 을 쓰지 않아 node 시험에서 그대로 부른다.
// 1차원·2차원 합성곱, 풀링, 소벨, 토플리츠 행렬, 합성곱 신경망 크기·매개변수 계산, 손으로 설계한 도형 분류기.

/** 출력 크기 = ⌊(n + 2p − k) / s⌋ + 1 */
export const outSize = (n, k, p = 0, s = 1) => Math.floor((n + 2 * p - k) / s) + 1;

/**
 * 1차원 교차상관(cross-correlation) — 커널을 뒤집지 않고 그대로 미끄러뜨려 곱해 더한다.
 * pad 칸만큼 양쪽에 0 을 붙이고 stride 칸씩 건너뛴다.
 */
export function corr1d(x, k, pad = 0, stride = 1) {
  const xp = [...new Array(pad).fill(0), ...x, ...new Array(pad).fill(0)];
  const n = outSize(x.length, k.length, pad, stride), out = [];
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k.length; j++) s += xp[i * stride + j] * k[j]; out.push(s); }
  return out;
}
/** 1차원 합성곱 (x*k)[i] = Σ x[i−j]·k[j] — 커널을 뒤집어서 교차상관을 한 것과 같다 */
export function conv1d(x, k, pad = 0, stride = 1) { return corr1d(x, k.slice().reverse(), pad, stride); }

/** 2차원 교차상관(딥러닝에서 말하는 「합성곱」). img: 행렬, ker: 행렬 */
export function corr2d(img, ker, pad = 0, stride = 1) {
  const H = img.length, W = img[0].length, kh = ker.length, kw = ker[0].length;
  const oh = outSize(H, kh, pad, stride), ow = outSize(W, kw, pad, stride);
  const out = Array.from({ length: Math.max(0, oh) }, () => new Array(Math.max(0, ow)).fill(0));
  for (let i = 0; i < oh; i++) for (let j = 0; j < ow; j++) {
    let s = 0;
    for (let a = 0; a < kh; a++) for (let b = 0; b < kw; b++) {
      const y = i * stride + a - pad, x = j * stride + b - pad;
      if (y >= 0 && y < H && x >= 0 && x < W) s += img[y][x] * ker[a][b];
    }
    out[i][j] = s;
  }
  return out;
}
/** 한 칸의 계산 과정 — 창 안의 값, 곱, 합. (i, j) 는 출력 칸 번호 */
export function windowAt(img, ker, i, j, pad = 0, stride = 1) {
  const H = img.length, W = img[0].length, vals = [], prods = [];
  let sum = 0;
  for (let a = 0; a < ker.length; a++) { const rv = [], rp = []; for (let b = 0; b < ker[0].length; b++) {
    const y = i * stride + a - pad, x = j * stride + b - pad;
    const v = y >= 0 && y < H && x >= 0 && x < W ? img[y][x] : 0;
    rv.push(v); rp.push(v * ker[a][b]); sum += v * ker[a][b];
  } vals.push(rv); prods.push(rp); }
  return { vals, prods, sum };
}
/** 2차원 진짜 합성곱 = 커널을 상하좌우로 뒤집은 교차상관 */
export function conv2d(img, ker, pad = 0, stride = 1) { return corr2d(img, ker.slice().reverse().map((r) => r.slice().reverse()), pad, stride); }

/** 풀링. mode: 'max' | 'avg'. 패딩 없음 */
export function pool2d(img, size = 2, stride = size, mode = 'max') {
  const H = img.length, W = img[0].length, oh = outSize(H, size, 0, stride), ow = outSize(W, size, 0, stride);
  const out = Array.from({ length: Math.max(0, oh) }, () => new Array(Math.max(0, ow)).fill(0));
  for (let i = 0; i < oh; i++) for (let j = 0; j < ow; j++) {
    let m = -Infinity, s = 0;
    for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) { const v = img[i * stride + a][j * stride + b]; if (v > m) m = v; s += v; }
    out[i][j] = mode === 'max' ? m : s / (size * size);
  }
  return out;
}

export const relu2d = (M) => M.map((r) => r.map((v) => Math.max(0, v)));
/** 그림을 dx 칸(오른쪽 +) dy 칸(아래 +) 옮긴다. 빈 곳은 0 */
export function shiftImage(M, dx, dy = 0) {
  const H = M.length, W = M[0].length;
  return M.map((row, i) => row.map((_, j) => { const y = i - dy, x = j - dx; return y >= 0 && y < H && x >= 0 && x < W ? M[y][x] : 0; }));
}
/** 두 행렬이 얼마나 다른가 — 평균 절댓값 차이 ÷ 원래 평균 크기 */
export function relDiff(A, B) {
  let d = 0, s = 0;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < A[0].length; j++) { d += Math.abs(A[i][j] - B[i][j]); s += Math.abs(A[i][j]); }
  return s ? d / s : 0;
}

/* ───── 커널 모음 ───── */
export const SOBEL_X = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
export const SOBEL_Y = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];
export const KERNELS_2D = {
  identity: { label: '항등(그대로)', k: [[0, 0, 0], [0, 1, 0], [0, 0, 0]], note: '가운데만 1 — 아무것도 안 바꿔요.' },
  blur: { label: '흐리게(평균)', k: Array.from({ length: 3 }, () => [1 / 9, 1 / 9, 1 / 9]), note: '주변 9칸의 평균 — 뾰족한 것이 뭉개져요.' },
  sharpen: { label: '선명하게', k: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], note: '가운데는 키우고 이웃은 빼서 차이를 강조해요.' },
  edgeV: { label: '세로선 찾기', k: SOBEL_X, note: '왼쪽−오른쪽 차이 — 세로 경계에서 크게 반응해요.' },
  edgeH: { label: '가로선 찾기', k: SOBEL_Y, note: '위−아래 차이 — 가로 경계에서 크게 반응해요.' },
  emboss: { label: '양각(엠보스)', k: [[-2, -1, 0], [-1, 1, 1], [0, 1, 2]], note: '한쪽 방향 차이 — 돋을새김처럼 보여요.' },
  laplace: { label: '라플라시안', k: [[0, 1, 0], [1, -4, 1], [0, 1, 0]], note: '상하좌우 이웃의 합 − 4·가운데 — 방향 상관없이 윤곽.' },
};
/** 가우시안 1차원 커널(합이 1) */
export function gaussian1d(size = 5, sigma = 1) {
  const c = (size - 1) / 2, g = Array.from({ length: size }, (_, i) => Math.exp(-((i - c) ** 2) / (2 * sigma * sigma)));
  const s = g.reduce((a, b) => a + b, 0); return g.map((v) => v / s);
}
/** 가우시안 2차원 커널 — 1차원 둘의 바깥곱 */
export function gaussian2d(size = 5, sigma = 1) { const g = gaussian1d(size, sigma); return g.map((a) => g.map((b) => a * b)); }

/** 소벨 크기 √(gx²+gy²) — 같은 크기(패딩 1) */
export function sobelMag(img) {
  const gx = corr2d(img, SOBEL_X, 1), gy = corr2d(img, SOBEL_Y, 1);
  return gx.map((r, i) => r.map((v, j) => Math.hypot(v, gy[i][j])));
}
export const kernelSum = (k) => k.flat().reduce((a, b) => a + b, 0);

/** 토플리츠 행렬 — corr1d(x, k) = T·x (패딩 없음). (n−K+1) × n 행렬 */
export function toeplitz1d(k, n) {
  const rows = n - k.length + 1;
  return Array.from({ length: rows }, (_, i) => Array.from({ length: n }, (_, j) => (j >= i && j < i + k.length ? k[j - i] : 0)));
}

/** 잡음 섞기(씨앗 난수 r 필요) */
export function addNoise(M, sigma, r) { return M.map((row) => row.map((v) => Math.max(0, Math.min(1, v + r.normal(0, sigma))))); }

/* ───── 그림 직접 그리기(바깥 파일 없이) — 값은 밝기 0(검정)~1(흰색) ───── */
const 조각 = {
  face(u, v) {
    const d = Math.hypot(u - 0.5, v - 0.5);
    if (d > 0.42) return 0.12;
    if (Math.hypot(u - 0.36, v - 0.4) < 0.055 || Math.hypot(u - 0.64, v - 0.4) < 0.055) return 0.1;
    const m = Math.hypot(u - 0.5, v - 0.52);       // 웃는 입 = 아래쪽 호
    if (m > 0.2 && m < 0.265 && v > 0.55) return 0.1;
    if (Math.hypot(u - 0.27, v - 0.58) < 0.05 || Math.hypot(u - 0.73, v - 0.58) < 0.05) return 0.55;  // 볼
    return 0.9;
  },
  house(u, v) {
    if (Math.hypot(u - 0.82, v - 0.17) < 0.09) return 1;                       // 해
    if (u > 0.38 && u < 0.48 && v > 0.62 && v < 0.85) return 0.18;              // 문
    if (u > 0.54 && u < 0.62 && v > 0.52 && v < 0.6) return 0.97;               // 창문
    if (v > 0.22 && v < 0.46 && Math.abs(u - 0.42) < ((v - 0.22) / 0.24) * 0.31) return 0.3;   // 지붕
    if (u > 0.15 && u < 0.69 && v >= 0.46 && v < 0.85) return 0.65;             // 벽
    if (u > 0.8 && u < 0.84 && v > 0.62 && v < 0.85) return 0.22;               // 나무줄기
    if (Math.hypot(u - 0.82, v - 0.56) < 0.11) return 0.42;                     // 나뭇잎
    if (v >= 0.85) return 0.4;                                                  // 땅
    return 0.85 - 0.2 * v;                                                      // 하늘
  },
  heart(u, v) {
    const x = (u - 0.5) * 3.1, y = (0.5 - v) * 3.1 + 0.2;
    return (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0 ? 0.95 : 0.1;
  },
  bars(u, v) { return Math.abs(u - 0.5) < 0.06 ? 1 : Math.abs(v - 0.5) < 0.06 ? 1 : (Math.floor(u * 8) % 2 ? 0.25 : 0.15); },
};
export const IMAGE_KINDS = Object.keys(조각);
/** n×n 그림. 각 칸을 잘게 쪼개 평균 내어(앤티앨리어싱) 부드럽게 */
export function makeImage(n, kind = 'face') {
  const f = 조각[kind] || 조각.face, ss = n <= 20 ? 4 : 3;
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
    let s = 0;
    for (let a = 0; a < ss; a++) for (let b = 0; b < ss; b++) s += f((j + (b + 0.5) / ss) / n, (i + (a + 0.5) / ss) / n);
    return s / (ss * ss);
  }));
}

/* ───── 합성곱 신경망의 크기와 매개변수 ───── */
/**
 * 구조 a = { inH, inC, f1, k1, s1, same1, f2, k2, s2, same2, units, classes }
 * 풀링은 2×2, 보폭 2 로 고정. 층마다 { name, type, h, w, c, params } 를 돌려준다. h<1 이면 valid=false.
 */
export function cnnShapes(a) {
  const L = [{ name: '입력', type: 'input', h: a.inH, w: a.inH, c: a.inC, params: 0 }];
  let h = a.inH, c = a.inC, ok = true;
  const conv = (name, f, k, s, same) => {
    const p = same ? Math.floor((k - 1) / 2) : 0;
    h = outSize(h, k, p, s); if (h < 1) ok = false;
    L.push({ name, type: 'conv', h, w: h, c: f, params: (k * k * c + 1) * f, k, s, p, cin: c });
    c = f;
  };
  const pool = (name) => { h = Math.floor(h / 2); if (h < 1) ok = false; L.push({ name, type: 'pool', h, w: h, c, params: 0 }); };
  conv('합성곱 1', a.f1, a.k1, a.s1, a.same1); pool('풀링 1');
  conv('합성곱 2', a.f2, a.k2, a.s2, a.same2); pool('풀링 2');
  const flat = Math.max(0, h) * Math.max(0, h) * c;
  L.push({ name: '펼치기+밀집', type: 'dense', h: 1, w: 1, c: a.units, params: (flat + 1) * a.units, flat });
  L.push({ name: '소프트맥스', type: 'softmax', h: 1, w: 1, c: a.classes, params: (a.units + 1) * a.classes });
  return { layers: L, valid: ok, total: L.reduce((s, l) => s + l.params, 0) };
}

/* ───── 손으로 설계한 도형 분류기 ───── 필터 4개 → ReLU → 최대 풀링 → 합 → 밀집 → 소프트맥스 */
export const SHAPE_FILTERS = [
  { name: '세로선 필터', color: '#4ea8de', k: [[-1, 2, -1], [-1, 2, -1], [-1, 2, -1]] },
  { name: '가로선 필터', color: '#ff6f91', k: [[-1, -1, -1], [2, 2, 2], [-1, -1, -1]] },
  { name: '／ 대각 필터', color: '#2ec4a0', k: [[-1, -1, 2], [-1, 2, -1], [2, -1, -1]] },
  { name: '＼ 대각 필터', color: '#f6bd16', k: [[2, -1, -1], [-1, 2, -1], [-1, -1, 2]] },
];
export const SHAPE_CLASSES = ['세로선 ｜', '가로선 ―', '더하기 ＋', '엑스 ✕'];
// 밀집층 가중치(행 = 부류, 열 = 필터 네 개). 더하기는 「세로·가로가 둘 다」일 때만 크다.
export const SHAPE_W = [[2, -3, -1, -1], [-3, 2, -1, -1], [0.8, 0.8, -1.5, -1.5], [-1.5, -1.5, 1.2, 1.2]];
/** 주어진 그림 한 장을 분류하고 중간 단계를 모두 돌려준다 */
export function classifyShape(img, T = 1) {
  const raw = SHAPE_FILTERS.map((f) => corr2d(img, f.k));
  const act = raw.map(relu2d);
  const pooled = act.map((m) => pool2d(m, 2, 2, 'max'));
  const feats = pooled.map((m) => m.flat().reduce((s, v) => s + v, 0) / 10);
  const scores = SHAPE_W.map((w) => w.reduce((s, x, i) => s + x * feats[i], 0));
  const m = Math.max(...scores), e = scores.map((s) => Math.exp((s - m) / T)), z = e.reduce((a, b) => a + b, 0);
  const probs = e.map((v) => v / z);
  const empty = img.flat().every((v) => v < 0.5);
  return { raw, act, pooled, feats, scores, probs, best: probs.indexOf(Math.max(...probs)), empty };
}
/** 본보기 도형(n×n, 흰 선 1 칸) */
export function shapeImage(n, kind) {
  const M = Array.from({ length: n }, () => new Array(n).fill(0)), c = Math.floor(n / 2), a = 1, b = n - 2;
  const set = (i, j) => { M[i][j] = 1; };
  if (kind === 'v' || kind === 'plus') for (let i = a; i <= b; i++) set(i, c);
  if (kind === 'h' || kind === 'plus') for (let j = a; j <= b; j++) set(c, j);
  if (kind === 'x') for (let i = a; i <= b; i++) { set(i, i); set(i, n - 1 - i); }
  return M;
}
