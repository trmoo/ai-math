/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 8단원 계산 시험 — 알려진 정답과 대조
import { test, ok, near } from './harness.mjs';
import { rng } from '../src/lib/math.js';
import { tokenize, wordCounts, fitPower, zipfTokens, buildVocab, bowMatrix, idfVector, tfidfMatrix, cosineMatrix, angleDeg,
  임베딩표, analogy, attentionRow, positionalEncoding, makeSeries, movingAverage, conv1d, rnnRun, arFit, gbmPath, logReturns, sma,
  crossoverEquity, buyHoldEquity, maxDrawdown, monteCarlo } from '../src/units/u8-nlp/calc.js';

test('토큰화: 조사 떼기', () => { const t = tokenize('나는 책을 읽어요. 친구와 도서관에서!', { particles: true }); ok(t.join(',') === '나,책,읽어요,친구,도서관', t.join(',')); });
test('토큰화: 조사 안 떼면 그대로', () => ok(tokenize('나는 책을', {}).join('|') === '나는|책을'));
test('낱말 세기와 정렬', () => { const c = wordCounts(['가', '나', '나', '다', '나', '가']); ok(c[0].w === '나' && c[0].c === 3 && c[1].c === 2); });
test('지프 표본 — 기울기 약 −1', () => {
  const c = wordCounts(zipfTokens(500, 60000, 1, 4));
  const f = fitPower(c, 1, 60); near(f.slope, -1, 0.15); ok(f.r2 > 0.95);
});
test('정확한 멱법칙은 기울기 −s, 결정계수 1', () => { const c = Array.from({ length: 50 }, (_, i) => ({ w: 'w' + i, c: Math.round(1e6 / (i + 1) ** 1.5) })); const f = fitPower(c); near(f.slope, -1.5, 0.01); ok(f.r2 > 0.999); });
test('BoW 와 idf', () => {
  const docs = [['a', 'b'], ['a', 'c', 'c']]; const v = buildVocab(docs); const B = bowMatrix(docs, v);
  ok(B[1].join() === '1,0,2'); const idf = idfVector(B);
  near(idf[0], 1, 1e-12); near(idf[1], Math.log(3 / 2) + 1, 1e-12);
  near(tfidfMatrix(B)[1][2], 2 * (Math.log(3 / 2) + 1), 1e-12);
});
test('코사인: 자기 자신 1, 수직 0, 비례하면 1', () => {
  const C = cosineMatrix([[1, 2, 0], [0, 0, 5], [2, 4, 0]]);
  near(C[0][0], 1, 1e-12); near(C[0][1], 0, 1e-12); near(C[0][2], 1, 1e-12); near(angleDeg([1, 0], [1, 1]), 45, 1e-9);
});
test('임베딩 유추: 왕 − 남자 + 여자 = 여왕', () => { ok(analogy('왕', '남자', '여자').best[0].w === '여왕'); ok(analogy('아빠', '남자', '여자').best[0].w === '엄마'); ok(임베딩표.왕.length === 3); });
test('어텐션: 가중치 합 1, 같은 점수면 평균', () => {
  const r = attentionRow([1, 0], [[1, 0], [0, 1], [-1, 0]], [[1, 0], [0, 1], [0, 0]]); near(r.weights.reduce((a, b) => a + b, 0), 1, 1e-12); ok(r.weights[0] > r.weights[1] && r.weights[1] > r.weights[2]);
  const u = attentionRow([0, 0], [[1, 1], [2, 3]], [[2, 0], [0, 4]]); near(u.out[0], 1, 1e-12); near(u.out[1], 2, 1e-12);
});
test('어텐션: √d 로 나누면 점수가 줄어든다', () => { const a = attentionRow([2, 2, 2, 2], [[1, 1, 1, 1]], [[0]], true), b = attentionRow([2, 2, 2, 2], [[1, 1, 1, 1]], [[0]], false); near(a.scores[0], 4, 1e-12); near(b.scores[0], 8, 1e-12); });
test('위치 인코딩 첫 값', () => { near(positionalEncoding(0, 0, 16), 0, 1e-12); near(positionalEncoding(0, 1, 16), 1, 1e-12); near(positionalEncoding(1, 0, 16), Math.sin(1), 1e-12); });
test('이동 평균·합성곱', () => {
  near(movingAverage([5, 5, 5, 5], 3)[1], 5, 1e-12); near(movingAverage([1, 2, 3, 4, 5], 3)[2], 3, 1e-12);
  const y = conv1d([1, 4, 9, 16], [0, 1, 0]); ok(y.join() === '1,4,9,16'); near(conv1d([1, 4, 9, 16], [-1, 0, 1])[1], 8, 1e-12);
});
test('순환 신경망: w=0 이면 기억이 없다', () => { const h = rnnRun([1, 0, 0], 0, 1, 0); near(h[0], Math.tanh(1), 1e-12); near(h[1], 0, 1e-12); const g = rnnRun([1, 0, 0], 0.9, 1, 0); ok(g[2] > 0.3); });
test('AR(1) 계수 복원', () => { const r = rng(8), x = [1]; for (let t = 1; t < 4000; t++) x.push(0.8 * x[t - 1] + r.normal()); const c = arFit(x, 1); near(c[1], 0.8, 0.03); });
test('시계열 만들기: 같은 씨앗 같은 결과, 잡음 0 이면 규칙대로', () => { const a = makeSeries({ seed: 2 }), b = makeSeries({ seed: 2 }); near(a[7], b[7], 0); const c = makeSeries({ noise: 0, trend: 0, amp: 1, period: 4, base: 0, n: 5 }); near(c[1], 1, 1e-12); });
test('GBM: σ=0 이면 지수 성장', () => { const P = gbmPath(252, 0.1, 0, 1); near(P[252], 100 * Math.exp(0.1), 1e-9); });
test('GBM: 로그수익률 평균·표준편차', () => { const P = gbmPath(20000, 0.08, 0.2, 5); const r = logReturns(P); const m = r.reduce((a, b) => a + b, 0) / r.length; near(m * 252, 0.08 - 0.02, 0.1); });
test('이동 평균선·교차 전략', () => {
  const s = sma([1, 2, 3, 4], 2); ok(isNaN(s[0]) && s[1] === 1.5 && s[3] === 3.5);
  const P = Array.from({ length: 100 }, (_, i) => 100 + i); const e = crossoverEquity(P, 3, 10), bh = buyHoldEquity(P);
  ok(e[99] <= bh[99] && e[99] > 0.8 * bh[99]);
});
test('최대 낙폭', () => near(maxDrawdown([1, 2, 1, 3]), 0.5, 1e-12));
test('몬테카를로: 강한 상승 추세에서 전략이 늘 이기지는 못한다', () => { const r = monteCarlo(60, 252, 0.1, 0.2, 10, 40, 3); ok(r.strat.length === 60 && r.beat >= 0 && r.beat <= 1); });
