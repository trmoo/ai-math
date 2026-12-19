/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 3단원 계산 시험 — 그래프 알고리즘을 알려진 정답과 대조
import { test, ok, near } from './harness.mjs';
import { rng } from '../src/lib/math.js';
import { adjacency, degrees, neighbors, pageRank, pageRankStep, surferStep, walkStep, stationaryUndirected, normalizedAdj, messagePass, messageLimit, BN0, bnJoint, bnPosterior, eulerCheck, bfs, completeEdges, toggleEdge, removeNode, bnDoRain, countEulerTrails } from '../src/units/u3-graph/calc.js';

test('인접 행렬 — 방향/무방향', () => { const A = adjacency(3, [[0, 1], [1, 2]]); ok(A[0][1] === 1 && A[1][0] === 1 && A[2][1] === 1 && A[0][2] === 0); const D = adjacency(3, [[0, 1], [1, 2]], true); ok(D[0][1] === 1 && D[1][0] === 0); });
test('차수의 합 = 간선 수의 2배(악수 정리)', () => { const e = [[0, 1], [0, 2], [1, 2], [2, 3]]; const { deg } = degrees(4, e); near(deg.reduce((a, b) => a + b, 0), 2 * e.length, 0); ok(deg[2] === 3); });
test('A² 의 (i,j) = 길이 2 인 걷기 수', () => { const e = [[0, 1], [1, 2], [0, 2]]; const A = adjacency(3, e); let s = 0; for (let k = 0; k < 3; k++) s += A[0][k] * A[k][1]; near(s, 1, 0); });
test('페이지랭크 — 순환 그래프는 모두 같다', () => { const pr = pageRank(3, [[0, 1], [1, 2], [2, 0]], 0.85); pr.forEach((v) => near(v, 1 / 3, 1e-9)); });
test('페이지랭크 — 합 1, 고정점 방정식 만족', () => { const e = [[0, 1], [0, 2], [1, 2], [2, 0], [3, 2]]; const pr = pageRank(4, e, 0.85, 500); near(pr.reduce((a, b) => a + b, 0), 1, 1e-9); const nx = pageRankStep(4, e, pr, 0.85); nx.forEach((v, i) => near(v, pr[i], 1e-9)); ok(pr[2] > pr[0] && pr[0] > pr[3]); });
test('페이지랭크 — 아무도 가리키지 않는 쪽은 (1−d)/N 바닥값(막다른 길 없을 때)', () => { const e = [[0, 1], [1, 0], [2, 0]]; const pr = pageRank(3, e, 0.85, 400); near(pr[2], 0.15 / 3, 1e-9); });
test('무작위 서퍼의 방문 비율이 페이지랭크와 가깝다', () => { const e = [[0, 1], [1, 2], [2, 0], [2, 1], [3, 2]], n = 4, nb = neighbors(n, e, true), r = rng(7), cnt = new Array(n).fill(0); let cur = 0; const T = 200000; for (let t = 0; t < T; t++) { cur = surferStep(n, nb, cur, 0.85, () => r.rand()); cnt[cur]++; } const pr = pageRank(n, e, 0.85); cnt.forEach((c, i) => near(c / T, pr[i], 0.01)); });
test('랜덤 워크 장기 방문 비율 = 차수/2m', () => { const e = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [3, 4]], n = 5, nb = neighbors(n, e), r = rng(3), cnt = new Array(n).fill(0); let cur = 0; const T = 300000; for (let t = 0; t < T; t++) { cur = walkStep(nb, cur, () => r.rand()); cnt[cur]++; } const st = stationaryUndirected(n, e); cnt.forEach((c, i) => near(c / T, st[i], 0.01)); });
test('메시지 전달 — 행의 합 1, 많이 반복하면 가중 평균으로 수렴', () => { const e = [[0, 1], [1, 2], [2, 3], [3, 4], [1, 3]], n = 5, Â = normalizedAdj(n, e, true); Â.forEach((r) => near(r.reduce((a, b) => a + b, 0), 1, 1e-12)); let hv = [1, 0, 0, 0, 0]; const lim = messageLimit(n, e, hv); for (let t = 0; t < 400; t++) hv = messagePass(Â, hv); hv.forEach((v) => near(v, lim, 1e-6)); });
test('베이즈 네트워크 — 결합 확률의 합 1', () => { let s = 0; for (const r of [true, false]) for (const x of [true, false]) for (const w of [true, false]) s += bnJoint(BN0, r, x, w); near(s, 1, 1e-12); });
test('베이즈 네트워크 — 잔디가 젖었을 때 비의 확률 0.3577', () => { near(bnPosterior(BN0, 'R', { W: true }), 0.3577, 5e-4); near(bnPosterior(BN0, 'S', { W: true }), 0.6471, 5e-4); });
test('설명 효과(explaining away) — 스프링클러가 켜졌다는 걸 알면 비의 확률이 내려간다', () => { const a = bnPosterior(BN0, 'R', { W: true }), c = bnPosterior(BN0, 'R', { W: true, S: true }); ok(c < a, `${c} < ${a}`); near(c, 0.00198 / (0.00198 + 0.288), 1e-9); });
test('쾨니히스베르크 — 홀수 차수 4개라 오일러 경로 없음', () => { const K = [[0, 1], [0, 1], [0, 2], [0, 2], [0, 3], [1, 3], [2, 3]]; const r = eulerCheck(4, K); ok(r.odd.length === 4 && !r.path && !r.circuit); const r2 = eulerCheck(4, K.slice(1)); ok(r2.odd.length === 2 && r2.path && !r2.circuit); });
test('오일러 — 사각형은 회로, 끊긴 그래프는 불가', () => { ok(eulerCheck(4, [[0, 1], [1, 2], [2, 3], [3, 0]]).circuit); ok(!eulerCheck(4, [[0, 1], [2, 3]]).path); });
test('BFS — 사슬과 최단 거리', () => { const r = bfs(5, [[0, 1], [1, 2], [2, 3], [0, 4], [4, 3]], 0); ok(r.dist.join() === '0,1,2,2,1'); ok(r.order[0] === 0 && r.order.length === 5); });
test('완전 그래프 간선 수', () => { near(completeEdges(10), 45, 0); near(completeEdges(1000), 499500, 0); });
test('간선 토글·노드 삭제', () => {
  let e = toggleEdge([], 0, 1, false); ok(e.length === 1); e = toggleEdge(e, 1, 0, false); ok(e.length === 0);
  e = toggleEdge([], 0, 1, true); e = toggleEdge(e, 1, 0, true); ok(e.length === 2);
  const r = removeNode([[0, 1], [1, 2], [2, 3]], 1); ok(JSON.stringify(r) === '[[1,2]]');
});
test('관찰 vs 개입 — 스프링클러를 관찰하면 비 확률이 크게 내려가지만, 억지로 켜면 비와 무관', () => {
  const 관찰 = bnPosterior(BN0, 'R', { W: true, S: true }), 개입 = bnDoRain(BN0, true, true);
  near(개입, 0.2 * 0.99 / (0.2 * 0.99 + 0.8 * 0.9), 1e-12); ok(개입 > 관찰 * 10);
});
test('모든 경우 시도 — 쾨니히스베르크는 0 가지, 사각형은 8 가지', () => {
  const K = [[0, 1], [0, 1], [0, 2], [0, 2], [0, 3], [1, 3], [2, 3]];
  ok(countEulerTrails(4, K).trails === 0); ok(countEulerTrails(4, [[0, 1], [1, 2], [2, 3], [3, 0]]).trails === 8);
  ok(countEulerTrails(4, K.slice(1)).trails > 0);
});
