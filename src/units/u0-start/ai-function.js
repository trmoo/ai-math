/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 0-1 AI 는 거대한 함수다 — 데이터 · 함수 · 최적화 세 재료를 한 화면에서 만져 본다.
import { h, p, b, em, say, card, lab, slider, button, readouts, formula, quiz, note, fill } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, mean, fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';

export default {
  id: 'ai-function', title: 'AI는 거대한 함수다', emoji: '🤖',
  summary: '인공지능의 세 가지 재료 — 데이터, 함수, 최적화 — 를 한 번에 맛봐요.',
  render(root) {
    // 공부 시간(시간) → 점수 데이터: 진짜 규칙 y = 8x + 30 에 잡음을 섞었다
    const r = rng(7);
    const 데이터 = Array.from({ length: 14 }, () => { const x = 0.5 + r.rand() * 7; return [x, 8 * x + 30 + r.normal(0, 6)]; });
    let w = 2, bb = 60, 학습중 = null;

    const 손실 = () => mean(데이터.map(([x, y]) => (w * x + bb - y) ** 2));
    const 계기 = readouts([
      { key: 'eq', label: '지금 내 함수', color: 색.lilac },
      { key: 'loss', label: '평균 제곱 오차(손실)', color: 색.pink },
      { key: 'pred', label: '5시간 공부하면?', color: 색.mint },
    ]);
    const sw = slider({ label: '기울기 w', min: -5, max: 15, step: 0.1, value: w, fmt: (v) => fmt(v, 1), color: 색.lilac, onInput: (v) => { w = v; 그림.redraw(); } });
    const sb = slider({ label: '절편 b', min: 0, max: 100, step: 0.5, value: bb, fmt: (v) => fmt(v, 1), color: 색.sky, onInput: (v) => { bb = v; 그림.redraw(); } });

    // 경사 하강법 한 걸음 — 손실을 w, b 로 미분한 값의 반대쪽으로 조금 움직인다
    function 한걸음(lr = 0.01) {
      let gw = 0, gb = 0;
      for (const [x, y] of 데이터) { const e = w * x + bb - y; gw += 2 * e * x; gb += 2 * e; }
      gw /= 데이터.length; gb /= 데이터.length;
      w -= lr * gw; bb -= lr * gb * 8;      // b 쪽은 축척이 커서 조금 더 크게 움직인다
      sw.set(w, false); sb.set(bb, false); 그림.redraw();
    }
    const 학습단추 = button('🚀 AI 에게 맡기기(자동 학습)', () => {
      if (학습중) { 학습중(); 학습중 = null; 학습단추.textContent = '🚀 AI 에게 맡기기(자동 학습)'; return; }
      학습단추.textContent = '⏸ 멈추기';
      let n = 0;
      학습중 = loop(() => { 한걸음(); if (++n > 400) { 학습단추.textContent = '🚀 AI 에게 맡기기(자동 학습)'; 학습중 = null; return false; } });
    }, { kind: 'pink' });

    const 그림칸 = h('div');
    root.append(
      say(p('안녕하세요! 저는 ', b('매쓰봇'), '이에요. 🤖 인공지능(AI)이라고 하면 어려워 보이지만, 사실은 ',
        em('입력을 넣으면 출력을 내놓는 함수'), '예요. 사진 → 「고양이」, 문장 → 「다음 낱말」, 공부 시간 → 「예상 점수」 처럼요.'),
        p('그런데 그 함수를 사람이 직접 짜지 않고, ', b('데이터'), '를 보고 ', b('스스로 고치게'), ' 만드는 게 AI 의 핵심이에요.')),
      card({ title: '실험실: 공부 시간으로 점수 예측하기', emoji: '🧪', tag: '직접 해 보기' },
        p('점 14개는 친구들의 「공부 시간 → 시험 점수」 데이터예요. 직선 하나로 이 데이터를 설명해 봐요. 슬라이더를 움직여 ',
          b('손실(빨간 사각형들의 평균 넓이)'), '을 최대한 줄여 보세요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sw.el, sb.el, 학습단추,
          button('↺ 처음으로', () => { w = 2; bb = 60; sw.set(w, false); sb.set(bb, false); 그림.redraw(); }, { kind: 'ghost' })),
          계기.el, 그림칸)),
      card({ title: '세 가지 재료', emoji: '🧂' },
        h('div', { class: 'cols' },
          note('fact', p(b('① 데이터'), ' — 점 14개. 「정답이 붙은 예시」예요. 데이터가 적거나 치우치면 AI 도 치우쳐요. → 1단원')),
          note('fact', p(b('② 함수(모델)'), ' — 직선 ', h('span', { class: 'chip' }, 'ŷ = w·x + b'), '. 손잡이(매개변수) w, b 를 가진 기계예요. → 2·5단원')),
          note('fact', p(b('③ 최적화'), ' — 손실이 가장 작아지는 w, b 를 찾는 과정. 「AI 에게 맡기기」가 바로 경사 하강법이에요. → 4·5단원')))),
      formula({ title: '수식 해부: 예측과 손실', tex: String.raw`\textcolor{#8b7cf6}{\hat y} = \textcolor{#ff6f91}{w}\,x + \textcolor{#4ea8de}{b}, \qquad \textcolor{#2ec4a0}{L} = \frac{1}{n}\sum_{i=1}^{n}\left(\textcolor{#8b7cf6}{\hat y_i} - y_i\right)^2`,
        read: '와이 햇은 w 곱하기 x 더하기 b. 손실 L 은 (예측 − 정답)의 제곱을 모두 더해 n 으로 나눈 것.',
        legend: [
          { sym: '\\hat y', color: '#8b7cf6', text: '예측값 — 함수가 내놓는 답(모자 ^ 는 「추측한 값」 표시)' },
          { sym: 'w', color: '#ff6f91', text: '기울기(가중치) — 공부 1시간당 오르는 점수' },
          { sym: 'b', color: '#4ea8de', text: '절편(편향) — 공부를 0시간 했을 때의 예상 점수' },
          { sym: 'L', color: '#2ec4a0', text: '손실 — 예측이 얼마나 틀렸는지. 작을수록 좋다' },
          { sym: '\\sum', color: '#3a3550', text: '시그마 — i=1 부터 n 까지 모두 더하라는 뜻' },
        ],
        note: '왜 그냥 차이가 아니라 「제곱」일까요? 차이를 그대로 더하면 +10 과 −10 이 서로 지워져 0 이 되어 버리거든요. 제곱하면 늘 양수가 되고, 크게 틀린 것을 더 크게 벌줘요.' }),
      quiz('u0-func', [
        { q: 'AI 를 수학으로 보면 가장 가까운 것은?', options: ['입력을 받아 출력을 내는 함수', '정해진 답을 외워 둔 표', '무작위로 답을 고르는 주사위', '사람이 모든 규칙을 직접 쓴 목록'], answer: 0, explain: 'AI 모델은 입력 → 출력 함수이고, 그 함수의 매개변수를 데이터로 맞춰요.' },
        { q: '손실(평균 제곱 오차)이 0 에 가까울수록 의미하는 것은?', options: ['예측이 데이터와 잘 맞는다', '데이터가 적다', '기울기가 0 이다', '학습이 아직 시작되지 않았다'], answer: 0, explain: '손실은 「얼마나 틀렸나」의 평균이에요.' },
        { q: '「AI 에게 맡기기」 단추가 하는 일은?', options: ['손실이 줄어드는 쪽으로 w, b 를 조금씩 고친다', '데이터 점을 지운다', '정답을 외운다', 'w 를 무작위로 바꾼다'], answer: 0, explain: '바로 경사 하강법(5단원)이에요. 미분으로 「내리막 방향」을 알아내요.' },
      ]),
    );

    const 그림 = plot(그림칸, { height: 360, xmin: 0, xmax: 8, ymin: 0, ymax: 110, xlabel: '공부 시간(시간)', ylabel: '점수' });
    그림.render = () => {
      그림.clear(); 그림.axes();
      // 오차 사각형 — 한 변이 (예측 − 정답) 인 정사각형. 넓이의 평균이 곧 손실!
      const 비 = (그림.X(1) - 그림.X(0)) / (그림.Y(0) - 그림.Y(1));
      for (const [x, y] of 데이터) {
        const e = w * x + bb - y;
        그림.rect(x, Math.min(y, y + e), Math.abs(e) * 비, Math.abs(e), { fill: 색.pink, alpha: 0.13, stroke: 'rgba(255,111,145,.4)', width: 1 });
        그림.seg(x, y, x, w * x + bb, { color: 색.pink, width: 2, dash: [4, 4] });
      }
      그림.fn((x) => w * x + bb, { color: 색.lilac, width: 4 });
      그림.points(데이터, { color: 색.sky, r: 7 });
      그림.points([[5, w * 5 + bb]], { color: 색.mint, r: 8 });
      계기.set('eq', `ŷ = ${fmt(w, 2)}x + ${fmt(bb, 1)}`);
      계기.set('loss', fmt(손실(), 1));
      계기.set('pred', `${fmt(w * 5 + bb, 1)}점`);
    };
    // 그림을 눌러도 직선이 그 점을 지나가게(절편만 바꾼다) — 손으로 맞춰 보는 재미
    그림.onPointer({ down: (x, y) => { bb = Math.max(0, Math.min(100, y - w * x)); sb.set(bb, false); 그림.redraw(); }, move: (x, y, e, 누름) => { if (누름) { bb = Math.max(0, Math.min(100, y - w * x)); sb.set(bb, false); 그림.redraw(); } } });
  },
};
