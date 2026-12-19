/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 2-1 선형 회귀 — 점을 끌고, 직선을 맞추고, 「오차의 제곱」을 정사각형 넓이로 눈에 보이게 한다.
import { h, p, b, em, say, card, lab, slider, segmented, readouts, formula, quiz, note, deeper, button, toggle } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt, clamp } from '../../lib/math.js';
import { fitLine, mse } from './calc.js';

export default {
  id: 'regression', title: '선형 회귀', emoji: '📏',
  summary: '점들 사이를 지나는 「가장 알맞은 직선」은 어떻게 고를까? 오차의 제곱을 가장 작게 만드는 직선!',
  render(root) {
    const r = rng(11);
    let 점 = Array.from({ length: 9 }, (_, i) => { const x = 0.8 + i + r.normal(0, 0.25); return [x, clamp(0.7 * x + 1.2 + r.normal(0, 0.9), 0.3, 9.7)]; });
    let a = 0.2, bb = 6, 최적보기 = false, 제곱보기 = true, 지우기 = false, 끌기 = -1;
    const xs = () => 점.map((q) => q[0]), ys = () => 점.map((q) => q[1]);

    const sA = slider({ labelTex: 'a', label: '기울기', min: -2, max: 3, step: 0.01, value: a, fmt: (v) => fmt(v, 2), color: '#ff6f91', onInput: (v) => { a = v; 갱신(); } });
    const sB = slider({ labelTex: 'b', label: '절편(y 축과 만나는 높이)', min: -4, max: 10, step: 0.01, value: bb, fmt: (v) => fmt(v, 2), color: '#2ec4a0', onInput: (v) => { bb = v; 갱신(); } });
    const t최적 = toggle({ label: '최적 직선 보기(최소제곱)', value: false, onChange: (v) => { 최적보기 = v; 갱신(); } });
    const t제곱 = toggle({ label: '오차의 제곱(정사각형) 보기', value: true, onChange: (v) => { 제곱보기 = v; 갱신(); } });
    const 모드 = segmented({ options: [{ value: 'move', label: '✋ 끌기 · 빈 곳 눌러 추가' }, { value: 'del', label: '🗑 점 지우기' }], value: 'move', onChange: (v) => { 지우기 = v === 'del'; } });
    const 맞추기 = button('🎯 내 직선을 최적 직선으로', () => { const f = fitLine(xs(), ys()); sA.set(clamp(f.a, -2, 3)); sB.set(clamp(f.b, -4, 10)); }, { kind: 'mint' });
    const 다시 = button('🎲 점 새로 뿌리기', () => { 점 = Array.from({ length: 9 }, (_, i) => { const x = 0.8 + i + r.normal(0, 0.25); return [x, clamp(0.5 * x + 2 + r.normal(0, 1.4), 0.3, 9.7)]; }); 갱신(); }, { kind: 'ghost' });
    const 계기 = readouts([{ key: 'mine', label: '내 직선의 MSE', color: 색.pink }, { key: 'best', label: '최적 직선의 MSE', color: 색.mint }, { key: 'n', label: '점 개수 n', color: 색.sky }, { key: 'eq', label: '최적 직선', color: 색.lilac }]);
    const 칸1 = h('div'), 칸2 = h('div');

    root.append(
      say(p('🔍 점들이 흩어져 있어요. 이 점들을 대표하는 ', b('직선 하나'), '를 긋는다면 어디가 좋을까요? 눈대중으로도 되지만, AI 는 「좋음」을 ', em('숫자(오차)'), '로 재서 가장 좋은 직선을 ', b('스스로 찾아요'), '.'),
        p('이게 바로 ', b('선형 회귀'), ' — 숫자 값을 예측하는 가장 기본 모델이에요. (예: 공부 시간 → 점수)')),
      card({ title: '실험실: 직선을 직접 그어 보자', emoji: '📏', tag: '끌어서 조작' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sA.el, sB.el, 모드.el, t제곱.el, t최적.el, 맞추기, 다시), 계기.el, 칸1)),
      note('try', p('① 직선 슬라이더로 정사각형들의 ', b('합이 가장 작아지는'), ' 곳을 찾아 보세요. ② 점을 하나 멀리 끌어 보면 직선이 얼마나 끌려가는지(= 이상한 점 하나의 힘!) 알 수 있어요. ③ 빈 곳을 눌러 점을 추가해 보세요.')),
      card({ title: '잔차 그림: 직선이 얼마나 빗나갔나', emoji: '📉' },
        p('각 점에서 직선까지의 세로 거리(잔차 = 실제 − 예측)예요. 막대가 0 위·아래로 고르게 흩어지면 좋은 직선! 한쪽으로 쏠리면 직선이 알맞지 않다는 신호예요.'), 칸2),
      formula({ title: '수식 해부: 직선과 평균제곱오차(MSE)',
        tex: String.raw`\hat{y} = \textcolor{#ff6f91}{a}\,x + \textcolor{#2ec4a0}{b}, \qquad \mathrm{MSE} = \textcolor{#8b7cf6}{\frac{1}{n}}\sum_{i=1}^{n}\bigl(\textcolor{#4ea8de}{y_i} - \textcolor{#f6bd16}{\hat{y}_i}\bigr)^{\textcolor{#ff8a5c}{2}}`,
        read: '예측값 y-hat 은 a 곱하기 x 더하기 b. MSE 는 n 분의 1 곱하기 (실제 y 빼기 예측 y-hat) 의 제곱의 합.',
        legend: [
          { sym: 'a', color: '#ff6f91', text: '기울기 — x 가 1 늘 때 예측이 얼마나 오르나' },
          { sym: 'b', color: '#2ec4a0', text: '절편 — x = 0 일 때의 예측값(직선의 시작 높이)' },
          { sym: 'y_i', color: '#4ea8de', text: '실제 값(점의 높이)' },
          { sym: '\\hat{y}_i', color: '#f6bd16', text: '직선이 낸 예측값(같은 x 에서 직선의 높이)' },
          { sym: '2', color: '#ff8a5c', text: '제곱 — 오차를 정사각형 넓이로 만든다. 부호가 사라지고 큰 오차는 훨씬 크게 혼난다' },
          { sym: '\\tfrac{1}{n}', color: '#8b7cf6', text: '평균 — 점이 몇 개든 비교할 수 있게 나눈다' },
        ],
        note: '그림의 정사각형 한 변 = 한 점의 오차 길이, 넓이 = 오차². MSE 는 이 정사각형 넓이들의 평균이에요.' }),
      formula({ title: '수식 해부: 최소제곱 직선의 답',
        tex: String.raw`\textcolor{#ff6f91}{a} = \frac{\sum (x_i-\bar{x})(y_i-\bar{y})}{\sum (x_i-\bar{x})^2}, \qquad \textcolor{#2ec4a0}{b} = \bar{y} - \textcolor{#ff6f91}{a}\,\bar{x}`,
        read: 'a 는 (x 편차 × y 편차)의 합 나누기 x 편차 제곱의 합. b 는 y 평균 빼기 a 곱하기 x 평균.',
        legend: [
          { sym: '\\bar{x},\\ \\bar{y}', color: '#4ea8de', text: 'x 와 y 의 평균 — 최적 직선은 늘 점들의 「무게중심」 (x̄, ȳ) 를 지난다' },
          { sym: '(x_i-\\bar{x})(y_i-\\bar{y})', color: '#ff6f91', text: 'x 와 y 가 함께 평균보다 클 때 +, 엇갈리면 − → 합이 크면 기울기가 가파르다' },
          { sym: '(x_i-\\bar{x})^2', color: '#8b7cf6', text: 'x 가 얼마나 퍼져 있나(분산의 재료)' },
        ],
        note: '이 식은 MSE 를 a, b 로 미분해서 0 으로 놓고 푼 결과예요. 다음 레슨에서 이걸 「컴퓨터가 조금씩 걸어서」 찾는 방법과 비교해 봐요.' }),
      deeper('왜 절댓값이 아니라 제곱일까?',
        p('오차의 크기를 재려면 절댓값(MAE)도 쓸 수 있어요. 그런데 제곱은 ', b('매끄러운 곡선'), '이라 미분이 쉽고, 답이 위 공식처럼 ', b('깔끔하게 한 번에'), ' 나와요. 대신 이상한 점 하나(이상치)에 크게 흔들려요. 직접 점을 멀리 끌어 보면 알 수 있어요.')),
      quiz('u2-regression', [
        { q: '최소제곱 직선은 무엇을 가장 작게 만드는 직선일까요?', options: ['오차(실제−예측)의 제곱 평균', '점을 가장 많이 지나는 것', '기울기', '오차의 합(부호 포함)'], answer: 0, explain: '부호가 있는 오차의 합은 +와 −가 상쇄되어 0 이 될 수 있어서 제곱을 써요.' },
        { q: '최소제곱 직선이 반드시 지나는 점은?', options: ['(x 평균, y 평균)', '(0, 0)', '가장 왼쪽 점', '가장 위의 점'], answer: 0, explain: 'b = ȳ − a·x̄ 이므로 x = x̄ 일 때 ŷ = ȳ.' },
        { q: '점 하나를 아주 멀리 옮기면 최적 직선은?', options: ['그 점 쪽으로 크게 끌려간다', '변하지 않는다', '항상 수평이 된다', '사라진다'], answer: 0, explain: '제곱은 큰 오차를 더 크게 반영하기 때문에 이상치에 민감해요.' },
      ]),
    );

    const g1 = plot(칸1, { height: 380, xmin: 0, xmax: 10, ymin: 0, ymax: 10, xlabel: 'x (입력)', ylabel: 'y (실제)' });
    const g2 = plot(칸2, { height: 200, xmin: 0, xmax: 10, ymin: -4, ymax: 4, xlabel: 'x', ylabel: '잔차' });
    function 갱신() { g1.redraw(); g2.redraw(); }
    g1.render = () => {
      g1.clear(); g1.axes();
      const pxX = g1.X(1) - g1.X(0), pxY = g1.Y(0) - g1.Y(1);
      if (제곱보기) 점.forEach(([x, y]) => { const e = y - (a * x + bb), s = Math.abs(e) * pxY / pxX; g1.rect(x, Math.min(y, a * x + bb), s, Math.abs(e), { fill: 색.coral, alpha: 0.28, stroke: 색.coral, width: 1 }); });
      점.forEach(([x, y]) => g1.seg(x, y, x, a * x + bb, { color: 색.coral, width: 2 }));
      if (최적보기 && 점.length >= 2) { const f = fitLine(xs(), ys()); g1.fn((x) => f.a * x + f.b, { color: 색.mint, width: 4 }); }
      g1.fn((x) => a * x + bb, { color: 색.pink, width: 3.5 });
      g1.points(점, { color: 색.sky, r: 7 });
      const m = mse(xs(), ys(), a, bb), f = fitLine(xs(), ys());
      계기.set('mine', fmt(m, 3)); 계기.set('best', fmt(mse(xs(), ys(), f.a, f.b), 3)); 계기.set('n', 점.length);
      계기.set('eq', `y = ${fmt(f.a, 2)}x ${f.b < 0 ? '−' : '+'} ${fmt(Math.abs(f.b), 2)}`);
    };
    g2.render = () => {
      g2.clear(); g2.axes();
      g2.seg(0, 0, 10, 0, { color: 색.ink, width: 1.5 });
      점.forEach(([x, y]) => { const e = y - (a * x + bb); g2.seg(x, 0, x, clamp(e, -4, 4), { color: e >= 0 ? 색.mint : 색.coral, width: 3 }); });
      g2.points(점.map(([x, y]) => [x, clamp(y - (a * x + bb), -4, 4)]), { color: 색.grape, r: 5 });
    };
    g1.onPointer({
      down(x, y) {
        const i = g1.nearest(점, x, y, 16);
        if (지우기) { if (i >= 0 && 점.length > 2) { 점.splice(i, 1); 갱신(); } return; }
        if (i >= 0) 끌기 = i; else { 점.push([clamp(x, 0.1, 9.9), clamp(y, 0.1, 9.9)]); 끌기 = 점.length - 1; 갱신(); }
      },
      move(x, y, e, 누름) { if (누름 && 끌기 >= 0) { 점[끌기] = [clamp(x, 0.1, 9.9), clamp(y, 0.1, 9.9)]; 갱신(); } },
      up() { 끌기 = -1; },
    });
  },
};
