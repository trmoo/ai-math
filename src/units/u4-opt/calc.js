/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 4단원 계산 함수 — 복잡도·선형 계획법·경사 하강법·최단 경로·외판원 문제. DOM 을 쓰지 않아 node 시험(test/u4.test.mjs)에서 그대로 부른다.

import { rng } from '../../lib/math.js';

/* ───────── 복잡도 ───────── */
export const factorial = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };

/** 입력 크기 n 일 때 각 복잡도 클래스의 연산 횟수 */
export function growth(n) {
  const L = Math.log2(Math.max(n, 1));
  return { c: 1, log: L, n, nlog: n * L, n2: n * n, exp: 2 ** n, fact: factorial(n) };
}

/** 지수 표기 — 1.2×10^7 꼴 */
export function sci(x) {
  if (x < 1e5) return String(Math.round(x * 100) / 100).replace(/\.0+$/, '');
  const e = Math.floor(Math.log10(x)), m = x / 10 ** e;
  return `${m.toFixed(1)}×10^${e}`;
}

/** 초 → 사람이 읽는 시간 */
export function humanTime(sec) {
  if (sec < 1e-3) return `${Math.round(sec * 1e6)}µs`;
  if (sec < 1) return `${(sec * 1000).toFixed(1).replace(/\.0$/, '')}ms`;
  if (sec < 60) return `${sec.toFixed(1).replace(/\.0$/, '')}초`;
  if (sec < 3600) return `${(sec / 60).toFixed(1).replace(/\.0$/, '')}분`;
  if (sec < 86400) return `${(sec / 3600).toFixed(1).replace(/\.0$/, '')}시간`;
  const 년 = sec / 31557600;
  if (sec < 86400 * 365) return `${(sec / 86400).toFixed(1).replace(/\.0$/, '')}일`;
  if (년 < 1e4) return `${년.toFixed(1).replace(/\.0$/, '')}년`;
  if (년 < 1.38e10) return `${sci(년)}년`;
  return `우주 나이의 ${sci(년 / 1.38e10)}배`;
}

/** 순차 탐색: 앞에서부터 하나씩 본 칸 번호 목록 */
export function linearSearchTrace(arr, target) {
  const t = [];
  for (let i = 0; i < arr.length; i++) { t.push(i); if (arr[i] === target) break; }
  return t;
}
/** 이분 탐색(정렬된 배열): 매번 {lo, hi, mid} 를 기록 */
export function binarySearchTrace(arr, target) {
  let lo = 0, hi = arr.length - 1; const t = [];
  while (lo <= hi) {
    const mid = (lo + hi) >> 1; t.push({ lo, hi, mid });
    if (arr[mid] === target) break;
    if (arr[mid] < target) lo = mid + 1; else hi = mid - 1;
  }
  return t;
}
/** 거품 정렬: 비교 한 번마다 {a: 그때의 배열, hi:[비교한 두 칸], swap} */
export function bubbleSortTrace(arr) {
  const a = arr.slice(), fr = [];
  for (let i = 0; i < a.length - 1; i++) for (let j = 0; j < a.length - 1 - i; j++) {
    const swap = a[j] > a[j + 1];
    if (swap) [a[j], a[j + 1]] = [a[j + 1], a[j]];
    fr.push({ a: a.slice(), hi: [j, j + 1], swap });
  }
  return fr;
}
/** 병합 정렬: 비교 한 번마다 그 시점의 배열(합치는 중인 구간 포함)을 기록 */
export function mergeSortTrace(arr) {
  const a = arr.slice(), fr = [];
  function sort(lo, hi) {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1; sort(lo, mid); sort(mid, hi);
    const L = a.slice(lo, mid), R = a.slice(mid, hi), 합 = []; let i = 0, j = 0;
    while (i < L.length && j < R.length) {
      const 보기 = [...a.slice(0, lo), ...합, ...L.slice(i), ...R.slice(j), ...a.slice(hi)];
      fr.push({ a: 보기, hi: [lo + 합.length, lo + 합.length + (L.length - i)] });
      if (L[i] <= R[j]) 합.push(L[i++]); else 합.push(R[j++]);
    }
    const 끝 = [...합, ...L.slice(i), ...R.slice(j)];
    for (let k = 0; k < 끝.length; k++) a[lo + k] = 끝[k];
  }
  sort(0, a.length);
  if (fr.length) fr.push({ a: a.slice(), hi: [] }); // 마지막 완성 모습(비교 횟수에는 안 센다)
  return fr;
}

/* ───────── 선형 계획법 ───────── */
/** 제약 {a, b, r}: a·x + b·y ≤ r. (x ≥ 0, y ≥ 0 은 자동으로 더한다) */
export function feasibleVertices(cons) {
  const L = [...cons, { a: -1, b: 0, r: 0 }, { a: 0, b: -1, r: 0 }];
  const ok = (x, y) => L.every((c) => c.a * x + c.b * y <= c.r + 1e-9);
  const V = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const d = L[i].a * L[j].b - L[j].a * L[i].b;
    if (Math.abs(d) < 1e-12) continue;
    const x = (L[i].r * L[j].b - L[j].r * L[i].b) / d, y = (L[i].a * L[j].r - L[j].a * L[i].r) / d;
    if (ok(x, y) && !V.some(([u, v]) => Math.abs(u - x) < 1e-7 && Math.abs(v - y) < 1e-7)) V.push([x, y]);
  }
  if (!V.length) return V;
  const cx = V.reduce((s, v) => s + v[0], 0) / V.length, cy = V.reduce((s, v) => s + v[1], 0) / V.length;
  return V.sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
}
/** 목적함수 px·x + py·y 최대화 — 꼭짓점 중 가장 큰 것 */
export function lpSolve(px, py, cons) {
  const V = feasibleVertices(cons);
  let best = null;
  for (const v of V) { const z = px * v[0] + py * v[1]; if (!best || z > best.z + 1e-12) best = { x: v[0], y: v[1], z }; }
  return { best, vertices: V };
}
/** 직선 a·x + b·y = c 를 상자 [x0,x1]×[y0,y1] 안으로 자른 두 끝점(없으면 null) */
export function clipLine(a, b, c, x0, x1, y0, y1) {
  const P = [];
  const add = (x, y) => { if (x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9 && !P.some(([u, v]) => Math.abs(u - x) < 1e-7 && Math.abs(v - y) < 1e-7)) P.push([x, y]); };
  if (Math.abs(b) > 1e-12) { add(x0, (c - a * x0) / b); add(x1, (c - a * x1) / b); }
  if (Math.abs(a) > 1e-12) { add((c - b * y0) / a, y0); add((c - b * y1) / a, y1); }
  return P.length >= 2 ? [P[0], P[1]] : null;
}

/* ───────── 경사 하강법 (볼록·비볼록 풍경) ───────── */
export const 풍경1 = {
  bowl: { name: '볼록 그릇', f: (x) => 0.5 * (x - 1) ** 2 - 1, df: (x) => x - 1 },
  bumpy: { name: '울퉁불퉁', f: (x) => 0.1 * x * x + 1.2 * Math.sin(1.6 * x), df: (x) => 0.2 * x + 1.92 * Math.cos(1.6 * x) },
};
export function gd1d(df, x0, lr, maxSteps = 600) {
  const trail = [x0]; let x = x0;
  for (let i = 0; i < maxSteps; i++) { const g = df(x); if (Math.abs(g) < 1e-4) break; x -= lr * g; trail.push(x); if (Math.abs(x) > 50) break; }
  return trail;
}
export function globalMin1d(f, a, b, n = 20000) {
  let bx = a, bf = Infinity;
  for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n, v = f(x); if (v < bf) { bf = v; bx = x; } }
  return { x: bx, f: bf };
}
export const 풍경2 = {
  bowl: { name: '볼록 그릇', f: (x, y) => 0.25 * (x * x + y * y), grad: (x, y) => [0.5 * x, 0.5 * y] },
  bumpy: {
    name: '울퉁불퉁', f: (x, y) => 0.12 * (x * x + y * y) + 0.7 * Math.sin(1.7 * x) * Math.sin(1.7 * y),
    grad: (x, y) => [0.24 * x + 0.7 * 1.7 * Math.cos(1.7 * x) * Math.sin(1.7 * y), 0.24 * y + 0.7 * 1.7 * Math.sin(1.7 * x) * Math.cos(1.7 * y)],
  },
};
export function gd2d(grad, p0, lr, maxSteps = 800) {
  const trail = [p0.slice()]; let [x, y] = p0;
  for (let i = 0; i < maxSteps; i++) {
    const [gx, gy] = grad(x, y);
    if (Math.hypot(gx, gy) < 1e-3) break;
    x -= lr * gx; y -= lr * gy; trail.push([x, y]);
    if (Math.abs(x) > 20 || Math.abs(y) > 20) break;
  }
  return trail;
}
export function globalMin2d(f, r, n = 300) {
  let best = { x: 0, y: 0, f: Infinity };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const x = -r + (2 * r * i) / n, y = -r + (2 * r * j) / n, v = f(x, y);
    if (v < best.f) best = { x, y, f: v };
  }
  return best;
}

/* ───────── 최단 경로 (다익스트라) ───────── */
/** 단계 기록: 맨 앞은 출발 직후, 이후 한 걸음마다 {pick, dist, prev, done, updated} */
export function dijkstraSteps(n, edges, src) {
  const adj = Array.from({ length: n }, () => []);
  edges.forEach(([a, b, w], ei) => { adj[a].push([b, w, ei]); adj[b].push([a, w, ei]); });
  const dist = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = Array(n).fill(false);
  dist[src] = 0;
  const snap = (pick, updated) => ({ pick, dist: dist.slice(), prev: prev.slice(), done: done.slice(), updated });
  const steps = [snap(-1, [])];
  for (;;) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && isFinite(dist[i]) && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0) break;
    done[u] = true; const upd = [];
    for (const [v, w] of adj[u]) if (!done[v] && dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; upd.push(v); }
    steps.push(snap(u, upd));
  }
  return steps;
}
export function pathTo(prev, dst) {
  const P = []; let v = dst, guard = 0;
  while (v !== -1 && guard++ < 1000) { P.unshift(v); v = prev[v]; }
  return P;
}

/* ───────── 외판원 문제 ───────── */
export const d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export function tourLength(pts, order) {
  let s = 0; for (let i = 0; i < order.length; i++) s += d2(pts[order[i]], pts[order[(i + 1) % order.length]]);
  return s;
}
/** 전수조사: 0번 도시를 고정하고 나머지 (n−1)! 가지 순서를 모두 본다 */
export function bruteForce(pts) {
  const n = pts.length;
  if (n <= 3) { const o = [...Array(n).keys()]; return { order: o, length: tourLength(pts, o), count: n <= 1 ? 1 : factorial(n - 1) }; }
  let best = Infinity, bo = null, count = 0;
  const cur = [0], used = Array(n).fill(false); used[0] = true;
  (function go(len) {
    if (cur.length === n) { count++; const total = len + d2(pts[cur[n - 1]], pts[0]); if (total < best) { best = total; bo = cur.slice(); } return; }
    for (let v = 1; v < n; v++) if (!used[v]) {
      used[v] = true; cur.push(v);
      go(len + d2(pts[cur[cur.length - 2]], pts[v]));
      cur.pop(); used[v] = false;
    }
  })(0);
  return { order: bo, length: best, count };
}
/** 가장 가까운 도시부터 가는 욕심쟁이 방법 */
export function nearestNeighbor(pts, start = 0) {
  const n = pts.length, used = Array(n).fill(false), order = [start]; used[start] = true; let ops = 0;
  for (let k = 1; k < n; k++) {
    let bj = -1, bd = Infinity; const c = pts[order[order.length - 1]];
    for (let j = 0; j < n; j++) if (!used[j]) { ops++; const d = d2(c, pts[j]); if (d < bd) { bd = d; bj = j; } }
    used[bj] = true; order.push(bj);
  }
  return { order, ops, length: tourLength(pts, order) };
}
/** 2-opt: 교차하는 두 길을 풀어 주는 개선을 더 못할 때까지. steps 에는 고칠 때마다의 순서를 담는다 */
export function twoOpt(pts, order0) {
  const n = order0.length; let o = order0.slice(); const steps = [o.slice()]; let ops = 0, improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < n - 1 && !improved; i++) for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      ops++;
      const a = pts[o[i]], b = pts[o[i + 1]], c = pts[o[j]], d = pts[o[(j + 1) % n]];
      if (d2(a, c) + d2(b, d) - d2(a, b) - d2(c, d) < -1e-9) {
        o = [...o.slice(0, i + 1), ...o.slice(i + 1, j + 1).reverse(), ...o.slice(j + 1)];
        steps.push(o.slice()); improved = true; break;
      }
    }
  }
  return { order: o, steps, ops, length: tourLength(pts, o) };
}

/** 「공짜 점심은 없다」 실험: 같은 계산 예산(함수 계산 횟수)으로 세 방법의 평균 아쉬움(찾은 값 − 진짜 최솟값) */
export function compare1d(f, df, lo, hi, budget, lr, trials = 300, seed = 7) {
  const r = rng(seed), gm = globalMin1d(f, lo, hi, 4000).f;
  const cl = (x) => Math.max(lo, Math.min(hi, x));
  const 굴리기 = (x0, 걸음) => { let x = x0, best = f(x0); for (let i = 0; i < 걸음; i++) { x = cl(x - lr * df(x)); best = Math.min(best, f(x)); } return best; };
  let a = 0, c = 0, m = 0;
  for (let t = 0; t < trials; t++) {
    a += 굴리기(lo + r.rand() * (hi - lo), budget) - gm;
    let best = Infinity; for (let i = 0; i < budget; i++) best = Math.min(best, f(lo + r.rand() * (hi - lo)));
    c += best - gm;
    const k = 5; let bm = Infinity; for (let s = 0; s < k; s++) bm = Math.min(bm, 굴리기(lo + r.rand() * (hi - lo), Math.max(1, Math.floor(budget / k))));
    m += bm - gm;
  }
  return { gd: a / trials, random: c / trials, multi: m / trials };
}
