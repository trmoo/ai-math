/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 4단원 계산 시험 — 알려진 정답과 대조
import { test, ok, near } from './harness.mjs';
import { factorial, growth, humanTime, sci, linearSearchTrace, binarySearchTrace, bubbleSortTrace, mergeSortTrace,
  feasibleVertices, lpSolve, clipLine, 풍경1, 풍경2, gd1d, gd2d, globalMin1d, globalMin2d, compare1d, dijkstraSteps, pathTo,
  tourLength, bruteForce, nearestNeighbor, twoOpt } from '../src/units/u4-opt/calc.js';
import { rng } from '../src/lib/math.js';

test('팩토리얼·성장 비교', () => { near(factorial(5), 120, 0); const g = growth(16); near(g.log, 4, 1e-12); near(g.nlog, 64, 1e-12); near(g.n2, 256, 0); near(g.exp, 65536, 0); ok(growth(30).fact > growth(30).exp); });
test('걸리는 시간 글자', () => { ok(humanTime(1) === '1초', humanTime(1)); ok(humanTime(0.0005) === '500µs'); ok(humanTime(7200) === '2시간'); ok(humanTime(1e30).startsWith('우주 나이')); ok(sci(1.5e7) === '1.5×10^7'); });
test('순차·이분 탐색 횟수', () => { const a = Array.from({ length: 1024 }, (_, i) => i); ok(linearSearchTrace(a, 1023).length === 1024); ok(binarySearchTrace(a, 1023).length <= 11); ok(binarySearchTrace(a, 500).length <= 11); near(binarySearchTrace([1, 3, 5, 7], 7).length, 3, 0); });
test('거품 정렬: 정렬되고 비교 n(n-1)/2 번', () => { const r = rng(2); const a = r.shuffle(Array.from({ length: 20 }, (_, i) => i + 1)); const t = bubbleSortTrace(a); near(t.length, 190, 0); const last = t[t.length - 1].a; ok(last.every((v, i) => v === i + 1)); });
test('병합 정렬: 정렬되고 비교 ≤ n⌈log₂n⌉', () => { const r = rng(5); const a = r.shuffle(Array.from({ length: 32 }, (_, i) => i + 1)); const t = mergeSortTrace(a); ok(t.length - 1 <= 32 * 5, '비교 ' + (t.length - 1)); ok(t[t.length - 1].a.every((v, i) => v === i + 1)); ok(t.every((f) => [...f.a].sort((x, y) => x - y).every((v, i) => v === i + 1)), '중간 모습도 순열'); });
test('선형 계획: 알려진 정답 (3,1) z=11', () => { const C = [{ a: 1, b: 1, r: 4 }, { a: 1, b: 3, r: 6 }, { a: 1, b: 0, r: 3 }]; const { best, vertices } = lpSolve(3, 2, C); near(best.x, 3, 1e-9); near(best.y, 1, 1e-9); near(best.z, 11, 1e-9); near(vertices.length, 4, 0); });
test('가능 영역이 비면 꼭짓점 없음', () => { ok(feasibleVertices([{ a: 1, b: 1, r: -1 }]).length === 0); });
test('직선 자르기', () => { const s = clipLine(1, 1, 3, 0, 10, 0, 10); near(s[0][0] + s[0][1], 3, 1e-9); near(s[1][0] + s[1][1], 3, 1e-9); ok(clipLine(1, 1, 99, 0, 10, 0, 10) === null); });
test('볼록 그릇은 어디서든 바닥(x=1)으로', () => { for (const x0 of [-5, 0, 4, 5.5]) { const t = gd1d(풍경1.bowl.df, x0, 0.2); near(t[t.length - 1], 1, 1e-3); } });
test('울퉁불퉁은 시작점에 따라 다른 구덩이', () => { const gm = globalMin1d(풍경1.bumpy.f, -6, 6); const e = (x0) => { const t = gd1d(풍경1.bumpy.df, x0, 0.1); return t[t.length - 1]; }; near(e(-1.5), gm.x, 0.01); ok(Math.abs(e(3) - gm.x) > 2, '오른쪽 지역 최솟값'); });
test('2차원 경사 하강: 그릇은 원점, 울퉁불퉁은 기울기 0 에서 멈춤', () => { const t = gd2d(풍경2.bowl.grad, [2, -1.5], 0.5); const e = t[t.length - 1]; near(e[0], 0, 1e-2); near(e[1], 0, 1e-2); const b = 풍경2.bumpy, t2 = gd2d(b.grad, [1.2, 2], 0.2), e2 = t2[t2.length - 1]; ok(Math.hypot(...b.grad(e2[0], e2[1])) < 2e-3); const gm = globalMin2d(b.f, 3.2, 120); ok(gm.f <= b.f(e2[0], e2[1]) + 1e-9); });
test('공짜 점심: 볼록에서는 경사 하강이 무작위보다 낫다', () => { const q = compare1d(풍경1.bowl.f, 풍경1.bowl.df, -6, 6, 20, 0.3, 200, 3); ok(q.gd < q.random, JSON.stringify(q)); ok(q.random >= 0 && q.multi >= 0); const q2 = compare1d(풍경1.bumpy.f, 풍경1.bumpy.df, -6, 6, 20, 0.3, 200, 3); ok(q2.gd > q2.random, '울퉁불퉁에서는 한 곳 출발이 불리'); });
test('다익스트라: 알려진 최단 거리·경로', () => { const E = [[0, 1, 4], [0, 2, 2], [1, 2, 3], [1, 4, 6], [2, 3, 7], [2, 5, 8], [1, 3, 5], [3, 4, 2], [3, 5, 3], [3, 6, 5], [4, 6, 3], [5, 6, 5]]; const S = dijkstraSteps(7, E, 0), last = S[S.length - 1]; ok(last.dist.join() === '0,4,2,9,10,10,13', last.dist.join()); ok(pathTo(last.prev, 6).join('-') === '0-1-4-6'); near(S.length, 8, 0); });
test('다익스트라: 연결 안 된 곳은 무한대', () => { const S = dijkstraSteps(3, [[0, 1, 5]], 0); ok(S[S.length - 1].dist[2] === Infinity); });
test('외판원: 정사각형 네 점 최적 = 둘레 4', () => { const P = [[0, 0], [1, 1], [1, 0], [0, 1]]; const B = bruteForce(P); near(B.length, 4, 1e-9); near(B.count, 6, 0); near(tourLength(P, [0, 1, 2, 3]), 2 + 2 * Math.SQRT2, 1e-9); });
test('외판원: 2-opt 는 길이를 늘리지 않고, 전수조사 ≤ 어림', () => { const r = rng(8); for (let k = 0; k < 8; k++) { const P = Array.from({ length: 8 }, () => [r.rand() * 100, r.rand() * 100]); const nn = nearestNeighbor(P), o = twoOpt(P, [...Array(8).keys()]), o2 = twoOpt(P, nn.order), B = bruteForce(P); ok(o.length <= tourLength(P, [...Array(8).keys()]) + 1e-9); ok(o2.length <= nn.length + 1e-9); ok(B.length <= Math.min(o.length, o2.length, nn.length) + 1e-9); near(B.count, 5040, 0); } });
test('2-opt: 꼬인 정사각형을 풀어 준다', () => { const P = [[0, 0], [1, 1], [1, 0], [0, 1]]; const o = twoOpt(P, [0, 1, 2, 3]); near(o.length, 4, 1e-9); });
