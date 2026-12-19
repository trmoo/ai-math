/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 3단원 계산 함수 — 그래프·페이지랭크·랜덤 워크·메시지 전달·베이즈 네트워크·오일러 경로. DOM 을 쓰지 않는다.
import { zeros, matmul, matvec } from '../../lib/math.js';

/** 인접 행렬. edges = [[i,j],…]. 무방향이면 대칭, 같은 간선을 겹쳐 적으면 개수만큼 센다 */
export function adjacency(n, edges, directed = false) {
  const A = zeros(n, n);
  for (const [i, j] of edges) { A[i][j] += 1; if (!directed && i !== j) A[j][i] += 1; }
  return A;
}
/** 차수: 무방향은 이웃 수, 방향은 들어오는(in)·나가는(out) 수 */
export function degrees(n, edges, directed = false) {
  const A = adjacency(n, edges, directed);
  const out = A.map((r) => r.reduce((s, v) => s + v, 0));
  const inn = Array.from({ length: n }, (_, j) => A.reduce((s, r) => s + r[j], 0));
  return { out, inn, deg: directed ? out.map((v, i) => v + inn[i]) : out };
}
/** 이웃 목록 (방향 그래프면 나가는 쪽) */
export function neighbors(n, edges, directed = false) {
  const nb = Array.from({ length: n }, () => []);
  for (const [i, j] of edges) { nb[i].push(j); if (!directed) nb[j].push(i); }
  return nb;
}

/* ── 페이지랭크 ── */
/** 한 번 갱신: PR'(j) = (1−d)/N + d·Σ_{i→j} PR(i)/L(i)  (나가는 링크가 없는 쪽의 몫은 모두에게 똑같이 나눈다) */
export function pageRankStep(n, edges, pr, d) {
  const nb = neighbors(n, edges, true), next = new Array(n).fill((1 - d) / n);
  let 막다른 = 0;
  for (let i = 0; i < n; i++) {
    if (!nb[i].length) { 막다른 += pr[i]; continue; }
    for (const j of nb[i]) next[j] += d * pr[i] / nb[i].length;
  }
  return next.map((v) => v + d * 막다른 / n);
}
export function pageRank(n, edges, d = 0.85, iters = 200) {
  let pr = new Array(n).fill(1 / n);
  for (let t = 0; t < iters; t++) pr = pageRankStep(n, edges, pr, d);
  return pr;
}
/** 무작위 서퍼 한 걸음: 확률 d 로 링크를 따라가고(막다른 곳이면 순간이동), 1−d 로 아무 페이지로 순간이동 */
export function surferStep(n, nb, cur, d, rand) {
  if (nb[cur].length && rand() < d) return nb[cur][Math.min(nb[cur].length - 1, Math.floor(rand() * nb[cur].length))];
  return Math.min(n - 1, Math.floor(rand() * n));
}

/* ── 랜덤 워크와 메시지 전달 ── */
export function walkStep(nb, cur, rand) { const L = nb[cur]; return L.length ? L[Math.min(L.length - 1, Math.floor(rand() * L.length))] : cur; }
/** 연결된 무방향 그래프에서 랜덤 워크의 장기 방문 비율 = 차수/(2·간선 수) */
export function stationaryUndirected(n, edges) { const { deg } = degrees(n, edges); const s = deg.reduce((a, v) => a + v, 0); return deg.map((v) => v / s); }
/** 이웃 평균 행렬 Â = D⁻¹(A+I) (selfLoop=false 면 D⁻¹A) */
export function normalizedAdj(n, edges, selfLoop = true) {
  const A = adjacency(n, edges, false);
  return A.map((row, i) => { const r = row.map((v, j) => v + (selfLoop && i === j ? 1 : 0)); const s = r.reduce((a, v) => a + v, 0) || 1; return r.map((v) => v / s); });
}
export const messagePass = (Ahat, hv) => matvec(Ahat, hv);
/** 메시지 전달이 수렴하는 값(selfLoop 포함 시 차수+1 가중 평균) */
export function messageLimit(n, edges, hv) { const { deg } = degrees(n, edges); const w = deg.map((v) => v + 1), s = w.reduce((a, v) => a + v, 0); return hv.reduce((a, v, i) => a + v * w[i] / s, 0); }
export { matmul };

/* ── 베이즈 네트워크: 비(R) → 스프링클러(S), 비·스프링클러 → 젖은 잔디(W) ── */
export const BN0 = { pR: 0.2, pS_R: 0.01, pS_nR: 0.4, pW: { TT: 0.99, TF: 0.9, FT: 0.8, FF: 0.0 } };   // pW[S R]: 스프링클러·비 켜짐 여부
export function bnJoint(bn, r, s, w) {
  const pr = r ? bn.pR : 1 - bn.pR;
  const ps = (r ? bn.pS_R : bn.pS_nR), pS = s ? ps : 1 - ps;
  const pw = bn.pW[(s ? 'T' : 'F') + (r ? 'T' : 'F')], pW = w ? pw : 1 - pw;
  return pr * pS * pW;
}
/** P(query=참 | evidence) — 모든 경우를 나열(열거)해서 계산. evidence 는 { R?, S?, W? } 의 true/false */
export function bnPosterior(bn, query, evidence = {}) {
  let num = 0, den = 0;
  for (const r of [true, false]) for (const s of [true, false]) for (const w of [true, false]) {
    const v = { R: r, S: s, W: w };
    if (Object.keys(evidence).some((k) => v[k] !== evidence[k])) continue;
    const pj = bnJoint(bn, r, s, w); den += pj; if (v[query]) num += pj;
  }
  return den > 0 ? num / den : NaN;
}

/* ── 오일러 경로 · BFS ── */
export function eulerCheck(n, edges) {
  const { deg } = degrees(n, edges);
  const odd = deg.map((v, i) => (v % 2 ? i : -1)).filter((i) => i >= 0);
  const used = new Set(); edges.forEach(([i, j]) => { used.add(i); used.add(j); });
  const start = [...used][0]; const seen = new Set(start === undefined ? [] : [start]); const nb = neighbors(n, edges);
  const stack = start === undefined ? [] : [start];
  while (stack.length) { const u = stack.pop(); for (const v of nb[u]) if (!seen.has(v)) { seen.add(v); stack.push(v); } }
  const connected = [...used].every((v) => seen.has(v));
  return { odd, deg, connected, circuit: connected && odd.length === 0, path: connected && (odd.length === 0 || odd.length === 2) };
}
export function bfs(n, edges, start) {
  const nb = neighbors(n, edges), dist = new Array(n).fill(-1), parent = new Array(n).fill(-1), order = [start];
  dist[start] = 0;
  for (let q = 0; q < order.length; q++) { const u = order[q]; for (const v of nb[u]) if (dist[v] < 0) { dist[v] = dist[u] + 1; parent[v] = u; order.push(v); } }
  return { order, dist, parent };
}
export const completeEdges = (n) => n * (n - 1) / 2;

/* ── 간선 편집 도우미 ── */
export const hasEdge = (edges, i, j, directed) => edges.some(([a, c]) => (a === i && c === j) || (!directed && a === j && c === i));
/** 간선 (i→j) 이 있으면 지우고 없으면 더한다. 새 배열을 돌려준다 */
export function toggleEdge(edges, i, j, directed) {
  if (i === j) return edges;
  return hasEdge(edges, i, j, directed) ? edges.filter(([a, c]) => !((a === i && c === j) || (!directed && a === j && c === i))) : [...edges, [i, j]];
}
/** 노드 하나를 지우고 번호를 당긴다 */
export function removeNode(edges, k) { return edges.filter(([a, c]) => a !== k && c !== k).map(([a, c]) => [a > k ? a - 1 : a, c > k ? c - 1 : c]); }

/** 개입 do(S=s): 스프링클러를 억지로 켜면(끄면) 비 → 스프링클러 화살표가 끊긴다. W 를 관찰했을 때 비의 확률 */
export function bnDoRain(bn, s, w) {
  let num = 0, den = 0;
  for (const r of [true, false]) {
    const pw = bn.pW[(s ? 'T' : 'F') + (r ? 'T' : 'F')], pwv = w ? pw : 1 - pw, v = (r ? bn.pR : 1 - bn.pR) * pwv;
    den += v; if (r) num += v;
  }
  return den > 0 ? num / den : NaN;
}

/** 간선을 모두 정확히 한 번씩 지나는 길(오일러 트레일)을 전부 세어 본다 — 컴퓨터식 「모든 경우 시도」 */
export function countEulerTrails(n, edges) {
  const m = edges.length, used = new Array(m).fill(false); let trails = 0, explored = 0;
  const go = (u, cnt) => {
    explored++;
    if (cnt === m) { trails++; return; }
    for (let k = 0; k < m; k++) {
      if (used[k]) continue;
      const [a, c] = edges[k]; let v = -1; if (a === u) v = c; else if (c === u) v = a;
      if (v < 0) continue;
      used[k] = true; go(v, cnt + 1); used[k] = false;
    }
  };
  if (m === 0) return { trails: 0, explored: 0 };
  for (let s = 0; s < n; s++) go(s, 0);
  return { trails, explored };
}
