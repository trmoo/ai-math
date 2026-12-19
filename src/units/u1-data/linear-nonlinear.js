/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 1-2 수학 모델: 선형과 비선형 — 같은 데이터에 직선·포물선·삼차곡선을 맞춰 보고 「잘 맞는 모양」을 고른다.
import { h, p, b, em, say, card, lab, slider, segmented, readouts, formula, quiz, note, deeper, button } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt, mean } from '../../lib/math.js';
import { polyFit } from './calc.js';

const 값 = (w, x) => w.reduce((s, c, k) => s + c * x ** k, 0);

const 데이터종류 = {
  line: { name: '📈 아이스크림 판매(기온)', f: (x) => 1.5 * x + 2, xl: '기온', yl: '판매' },
  curve: { name: '⚾ 던진 공의 높이(시간)', f: (x) => -0.45 * (x - 5) ** 2 + 12, xl: '시간', yl: '높이' },
  wave: { name: '🌊 하루 기온 변화(시각)', f: (x) => 6 + 4 * Math.sin((x - 2) * 0.62), xl: '시각', yl: '기온' },
};

export default {
  id: 'linear-nonlinear', title: '수학 모델: 선형과 비선형', emoji: '📏',
  summary: '데이터 뒤에 숨은 규칙의 「모양」을 고르는 일 — 직선일까, 곡선일까?',
  render(root) {
    let 종류 = 'curve', 차수 = 1, 잡음 = 1, 점 = [];
    function 만들기() {
      const r = rng(11 + Math.round(잡음 * 10));
      const f = 데이터종류[종류].f;
      점 = Array.from({ length: 24 }, (_, i) => { const x = 0.3 + (i / 23) * 9.4; return [x, f(x) + r.normal(0, 잡음)]; });
    }
    만들기();
    const 계기 = readouts([{ key: 'mse', label: '평균 제곱 오차', color: 색.pink }, { key: 'eq', label: '맞춘 식', color: 색.lilac }]);
    const s데이터 = segmented({ label: '데이터 고르기', options: Object.entries(데이터종류).map(([k, v]) => ({ value: k, label: v.name })), value: 종류, onChange: (v) => { 종류 = v; 만들기(); 그림.redraw(); } });
    const s모델 = segmented({ label: '모델 모양', options: [{ value: 1, label: '직선(1차)' }, { value: 2, label: '포물선(2차)' }, { value: 3, label: '3차 곡선' }, { value: 9, label: '9차 곡선 😵' }], value: 1, onChange: (v) => { 차수 = v; 그림.redraw(); } });
    const s잡음 = slider({ label: '잡음(측정 오차)', min: 0, max: 3, step: 0.1, value: 잡음, fmt: (v) => fmt(v, 1), color: 색.coral, onInput: (v) => { 잡음 = v; 만들기(); 그림.redraw(); } });
    const 칸 = h('div');
    root.append(
      say(p('수학 모델은 「데이터를 만들어 내는 규칙」을 식으로 쓴 거예요. 가장 단순한 것은 ', b('선형(직선)'), ' 모델 — 입력이 1 늘면 출력이 늘 같은 만큼 늘어요.'),
        p('하지만 세상은 꼭 직선이 아니에요. 던진 공은 포물선, 하루 기온은 물결. 이런 걸 ', b('비선형'), ' 모델이라 불러요. ', em('데이터에 맞는 모양을 고르는 것'), '이 모델링의 첫걸음!')),
      card({ title: '실험실: 모양 맞추기', emoji: '🧩', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s데이터.el, s모델.el, s잡음.el,
          button('🎲 새 데이터', () => { 잡음 += 0.0001; 만들기(); 그림.redraw(); }, { kind: 'ghost' })), 계기.el, 칸)),
      note('try', p('「던진 공」 데이터에 직선을 맞추면 오차가 커요. 포물선으로 바꿔 보세요. 그럼 9차 곡선은 더 좋을까요? 오차는 작아지지만 곡선이 ', b('점 사이에서 미친 듯이 출렁'), '거려요. 이걸 ', b('과적합'), '이라고 해요(5단원에서 다시 만나요).')),
      formula({ title: '수식 해부: 선형 모델과 비선형 모델',
        tex: String.raw`\underbrace{y = \textcolor{#ff6f91}{a}x + \textcolor{#4ea8de}{b}}_{\text{선형(직선)}}\qquad \underbrace{y = \textcolor{#ff6f91}{a}x^2 + \textcolor{#8b7cf6}{b}x + \textcolor{#4ea8de}{c}}_{\text{비선형(포물선)}}\qquad \underbrace{y = A\sin(\omega x)+ d}_{\text{비선형(물결)}}`,
        legend: [
          { sym: 'a, b, c', color: '#ff6f91', text: '매개변수(계수) — 데이터를 보고 정하는 「손잡이」' },
          { sym: 'x^2', color: '#8b7cf6', text: '입력을 제곱 — 곡선이 휘게 만드는 부분' },
          { sym: '\\sin', color: '#4ea8de', text: '삼각함수 — 주기적으로 오르내리는 데이터' },
        ],
        note: '「선형」은 그래프가 직선이라는 뜻이에요. 직선은 계산이 쉽고 해석도 쉽지만, 휘어진 관계는 담지 못해요. 신경망은 직선 여러 개를 꺾어 이어 붙여 아무 곡선이나 흉내 내요.' }),
      deeper('왜 포물선 맞추기도 「선형 회귀」라 부를까?',
        p('y = ax² + bx + c 는 x 에 대해서는 곡선이지만, ', b('매개변수 a, b, c 에 대해서는 일차식'), '이에요. 그래서 x² 를 새 입력처럼 보면 직선 맞추기와 똑같은 방법(정규 방정식)으로 풀려요. 이 앱도 그렇게 풀어요.'),
        p('반면 y = A·sin(ωx) 의 ω 처럼 매개변수가 함수 안쪽에 숨어 있으면 진짜 비선형이라, 경사 하강법 같은 반복 방법이 필요해요.')),
      quiz('u1-linear', [
        { q: '입력이 1 늘 때마다 출력이 늘 같은 양만큼 느는 모델은?', options: ['선형 모델', '비선형 모델', '확률 모델', '그래프 모델'], answer: 0, explain: '기울기가 일정 = 직선 = 선형.' },
        { q: '차수를 아주 높이면 학습 데이터 오차는 줄지만 새 데이터에서 엉망이 되는 현상은?', options: ['과적합', '정규화', '표준화', '샘플링'], answer: 0, explain: '데이터의 잡음까지 외워 버린 거예요.' },
        { q: '던진 공의 높이(시간에 따라)에 가장 알맞은 모델 모양은?', options: ['포물선(2차)', '직선(1차)', '상수(수평선)', '9차 곡선'], answer: 0, explain: '중력 때문에 높이는 시간의 2차식이에요.' },
      ]),
    );
    const 그림 = plot(칸, { height: 360, xmin: 0, xmax: 10, ymin: -2, ymax: 20 });
    그림.render = () => {
      const d = 데이터종류[종류];
      const ys = 점.map((q) => q[1]);
      그림.o.xlabel = d.xl; 그림.o.ylabel = d.yl;
      그림.setRange({ xmin: 0, xmax: 10, ymin: Math.min(0, ...ys) - 1, ymax: Math.max(...ys) + 2 });
      그림.clear(); 그림.axes();
      const T = (x) => (x - 5) / 5;                                  // x 를 −1~1 로 줄여 계산해야 9차에서도 안정
      const w = polyFit(점.map((q) => T(q[0])), ys, 차수);
      for (const [x, y] of 점) 그림.seg(x, y, x, 값(w, T(x)), { color: 색.pink, width: 1.5, dash: [3, 3], alpha: 0.7 });
      그림.fn((x) => 값(w, T(x)), { color: 색.lilac, width: 4 });
      그림.points(점, { color: 색.sky, r: 6 });
      계기.set('mse', fmt(mean(점.map(([x, y]) => (값(w, T(x)) - y) ** 2)), 2));
      // t = (x−5)/5 로 구한 계수를 x 의 계수로 되돌린다
      const [c0, c1, c2 = 0] = w;
      계기.set('eq', 차수 === 1 ? `y = ${fmt(c1 / 5, 2)}x + ${fmt(c0 - c1, 2)}` : 차수 === 2 ? `y = ${fmt(c2 / 25, 2)}x² + ${fmt(c1 / 5 - (10 * c2) / 25, 2)}x + ${fmt(c0 - c1 + c2, 1)}` : `${차수}차식(계수 ${차수 + 1}개)`);
    };
  },
};
