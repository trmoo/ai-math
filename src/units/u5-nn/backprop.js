/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 5-5 연쇄 법칙과 역전파 — 계산 그래프에서 값은 앞으로, 기울기는 뒤로 한 걸음씩. 수치 미분으로 검산한다.
import { h, p, b, em, say, card, lab, slider, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot } from '../../lib/plot.js';
import { fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { backprop1, loss1, numGrad } from './calc.js';
import { 조작판, 단추줄, 표 } from './parts.js';

const 마지막 = 10;
const 노드 = [
  { k: 'w', x: 1, y: 5, 이름: 'w', 앞: 0, 뒤: 10, 색: '#4ea8de' }, { k: 'x', x: 1, y: 3, 이름: 'x', 앞: 0, 뒤: 10, 색: '#4ea8de' },
  { k: 'b', x: 3.6, y: 1.5, 이름: 'b', 앞: 0, 뒤: 9, 색: '#4ea8de' }, { k: 'u', x: 3.6, y: 4, 이름: 'u = w·x', 앞: 1, 뒤: 9, 색: '#8b7cf6', 기호: '×' },
  { k: 'z', x: 6.2, y: 4, 이름: 'z = u + b', 앞: 2, 뒤: 8, 색: '#8b7cf6', 기호: '+' }, { k: 'a', x: 8.7, y: 4, 이름: 'a = σ(z)', 앞: 3, 뒤: 7, 색: '#8b7cf6', 기호: 'σ' },
  { k: 'y', x: 11, y: 1.5, 이름: 'y(정답)', 앞: 0, 뒤: 99, 색: '#2ec4a0' }, { k: 'd', x: 11, y: 4, 이름: 'd = a − y', 앞: 4, 뒤: 6, 색: '#8b7cf6', 기호: '−' },
  { k: 'L', x: 13.3, y: 4, 이름: 'L = d²', 앞: 5, 뒤: 6, 색: '#f6bd16', 기호: '²' },
];
const 선 = [['w', 'u', 1, null], ['x', 'u', 1, null], ['u', 'z', 2, 9], ['b', 'z', 2, 9], ['z', 'a', 3, 8], ['a', 'd', 4, 7], ['y', 'd', 4, 99], ['d', 'L', 5, 6]];
const 뒤선 = { u: { w: ['×x', 10], x: ['×w', 10] }, z: { u: ['×1', 9], b: ['×1', 9] }, a: { z: ['×a(1−a)', 8] }, d: { a: ['×1', 7] }, L: { d: ['2d', 6] } };

export default {
  id: 'backprop', title: '연쇄 법칙과 역전파', emoji: '🔁',
  summary: '여러 겹으로 이어진 계산의 기울기를, 뒤에서부터 곱해 오며 한 번에 구하는 방법.',
  render(root) {
    let P = { w: 0.8, x: 1.5, b: -0.5, y: 1 }, 단계 = 0, 재생 = false, 시계 = 0, 지수 = 6, 직전 = null;
    const 칸 = h('div'), 풀이 = h('div', { style: { background: '#faf7ff', border: '2px solid #efe8fb', borderRadius: '14px', padding: '10px 14px', minHeight: '52px', fontWeight: '700' } });
    const 슬 = (키, 라벨, 상, 하, 색, st = 0.05) => slider({ labelTex: 키, label: 라벨, min: 상, max: 하, step: st, value: P[키], fmt: (v) => fmt(v, 2), color: 색, onInput: (v) => { P[키] = v; 갱신(); } });
    const sW = 슬('w', '가중치', -3, 3, '#4ea8de'), sX = 슬('x', '입력', -2, 2, '#4ea8de'), sB = 슬('b', '편향', -3, 3, '#4ea8de'), sY = 슬('y', '정답', 0, 1, '#2ec4a0', 0.1);
    const sH = slider({ label: '수치 미분의 아주 작은 변화 h = 10^(−k)  → k', min: 1, max: 14, step: 1, value: 지수, fmt: (v) => `k=${v}  (h=1e−${v})`, color: '#ff8a5c', onInput: (v) => { 지수 = v; 검산갱신(); } });
    const sEta = slider({ labelTex: '\\eta', label: '학습률', min: 0.1, max: 5, step: 0.1, value: 1, fmt: (v) => fmt(v, 1), color: '#f6bd16' });
    const 칸검산 = h('div'), 학습글 = h('div', { style: { fontWeight: '800', color: '#6a4c93' } });
    const 계기 = readouts([{ key: 'step', label: '진행', color: '#4ea8de' }, { key: 'L', label: '손실 L', color: '#f6bd16' }, { key: 'gw', label: '∂L/∂w', color: '#ff6f91' }, { key: 'gb', label: '∂L/∂b', color: '#ff6f91' }]);
    loop((dt) => { if (!재생) return; 시계 += dt; if (시계 > 1.1) { 시계 = 0; if (단계 >= 마지막) 재생 = false; else { 단계++; 갱신(); } } });

    root.append(
      say(p('신경망의 손실은 「곱하고, 더하고, 시그모이드를 거치고, 빼고, 제곱하고…」 여러 겹의 함수예요. 이 손실을 가중치 w 로 미분하려면? 겹겹이 싸인 함수의 미분 — 바로 ', b('연쇄 법칙'), '(chain rule)이에요.'),
        p('역전파(backpropagation)는 연쇄 법칙을 ', em('뒤에서부터'), ' 차근차근 적용해서, 모든 가중치의 기울기를 단 한 번의 되돌아오기로 구하는 방법이에요. 신경망 학습의 심장이에요!')),
      card({ title: '실험실 1: 계산 그래프를 한 걸음씩', emoji: '🔁', tag: '시뮬레이션' },
        p('모델 하나: ', b('L = (σ(w·x + b) − y)²'), '. ▶ 로 한 걸음씩 가 보세요. 1~5 걸음은 ', b('파란 앞으로 계산'), '(값이 흘러감), 6~10 걸음은 ', b('분홍 뒤로 계산'), '(기울기가 되돌아옴)이에요.'),
        lab(조작판(sW.el, sX.el, sB.el, sY.el, 단추줄(button('⏮', () => { 단계 = 0; 재생 = false; 갱신(); }, { kind: 'ghost' }), button('◀', () => { 단계 = Math.max(0, 단계 - 1); 갱신(); }, { kind: 'ghost' }), button('▶ 다음 걸음', () => { 단계 = Math.min(마지막, 단계 + 1); 갱신(); }, { kind: 'primary' }), button('⏭', () => { 단계 = 마지막; 갱신(); }, { kind: 'ghost' }), button('⏯ 자동', () => { if (단계 >= 마지막) 단계 = 0; 재생 = !재생; 시계 = 1; 갱신(); }, { kind: 'mint' }))), 계기.el, 풀이, 칸)),
      note('idea', p('뒤로 계산할 때 각 칸에서 하는 일은 단 하나예요: ', b('(바로 뒤에서 넘어온 기울기) × (이 칸의 국소 미분)'), '. 국소 미분은 이 칸의 연산만 보고 알 수 있는 단순한 값이라(곱셈은 상대 값, 덧셈은 1…) 어떤 깊은 신경망도 같은 방식으로 풀려요.')),
      formula({ title: '수식 해부: 연쇄 법칙',
        tex: String.raw`\frac{\partial L}{\partial \textcolor{#4ea8de}{w}} = \textcolor{#f6bd16}{\frac{\partial L}{\partial d}}\cdot\textcolor{#ff6f91}{\frac{\partial d}{\partial a}}\cdot\textcolor{#8b7cf6}{\frac{\partial a}{\partial z}}\cdot\textcolor{#2ec4a0}{\frac{\partial z}{\partial u}}\cdot\textcolor{#ff8a5c}{\frac{\partial u}{\partial w}} = \textcolor{#f6bd16}{2d}\cdot\textcolor{#ff6f91}{1}\cdot\textcolor{#8b7cf6}{a(1-a)}\cdot\textcolor{#2ec4a0}{1}\cdot\textcolor{#ff8a5c}{x}`,
        read: 'L 을 w 로 미분한 값 = 길 위의 국소 미분들을 모두 곱한 것. 2d, 1, a(1−a), 1, x.',
        legend: [
          { sym: '\\frac{\\partial L}{\\partial d}=2d', color: '#f6bd16', text: 'L = d² 를 d 로 미분. 오차가 클수록 크다' },
          { sym: '\\frac{\\partial d}{\\partial a}=1', color: '#ff6f91', text: 'd = a − y 라서 a 가 1 오르면 d 도 1 오른다' },
          { sym: '\\frac{\\partial a}{\\partial z}=a(1-a)', color: '#8b7cf6', text: '시그모이드의 기울기. a 가 0 이나 1 에 가까우면 거의 0 — 기울기 소실의 원인' },
          { sym: '\\frac{\\partial z}{\\partial u}=1', color: '#2ec4a0', text: 'z = u + b 라서 1 (덧셈은 기울기를 그대로 보낸다)' },
          { sym: '\\frac{\\partial u}{\\partial w}=x', color: '#ff8a5c', text: 'u = w·x 라서 w 의 기울기는 x (곱셈은 상대 값을 곱한다)' },
        ],
        note: '앞에서부터 풀면 w, x, b 마다 따로 긴 곱을 계산해야 해요. 뒤에서부터 풀면 이미 구한 ∂L/∂z 를 b 와 w 가 함께 재사용해서 계산이 훨씬 절약돼요. 층이 수백 개여도 마찬가지예요.' }),
      card({ title: '실험실 2: 검산 — 연쇄 법칙 vs 수치 미분', emoji: '🧪', tag: '직접 해 보기' },
        p('기울기가 정말 맞는지 확인하는 방법이 있어요. 파라미터를 아주 조금(h) 위아래로 움직여 손실이 변하는 비율을 직접 재면 돼요. ', b('(L(w+h) − L(w−h)) / 2h'), '. h 를 줄이면 점점 정확해지다가, 너무 작으면 컴퓨터의 반올림 때문에 오히려 틀려져요!'),
        lab(조작판(sH.el), 칸검산)),
      card({ title: '실험실 3: 기울기대로 한 걸음 고치기', emoji: '🪜', tag: '직접 해 보기' },
        p('구한 기울기로 w 와 b 를 고치면 손실이 줄어드는지 확인해요: w ← w − η·∂L/∂w, b ← b − η·∂L/∂b.'),
        lab(조작판(sEta.el, 단추줄(button('🪜 한 걸음 고치기', () => {
          const g = backprop1(P), 전 = g.L; P.w = Math.max(-3, Math.min(3, P.w - sEta.get() * g.dL_dw)); P.b = Math.max(-3, Math.min(3, P.b - sEta.get() * g.dL_db));
          sW.set(P.w, false); sB.set(P.b, false); const 후 = loss1(P); fill(학습글, `손실 L: ${fmt(전, 4)} → ${fmt(후, 4)}  ${후 < 전 ? '✅ 줄었어요' : '⚠️ 늘었어요(너무 큰 걸음?)'}`); 갱신();
        }, { kind: 'primary' }), button('🔁 100번 반복', () => { for (let i = 0; i < 100; i++) { const g = backprop1(P); P.w = Math.max(-3, Math.min(3, P.w - sEta.get() * g.dL_dw)); P.b = Math.max(-3, Math.min(3, P.b - sEta.get() * g.dL_db)); } sW.set(P.w, false); sB.set(P.b, false); fill(학습글, `100번 고친 뒤 손실 L = ${fmt(loss1(P), 5)}`); 갱신(); }, { kind: 'pink' }))), 학습글)),
      deeper('역전파가 효율적인 이유',
        p('파라미터가 N 개일 때 수치 미분은 N 번 이상 앞으로 계산을 해야 해요(파라미터마다 두 번씩). 하지만 역전파는 앞으로 한 번 + 뒤로 한 번이면 ', b('모든 파라미터'), '의 기울기가 나와요. 수천만 개 가중치를 가진 모델을 학습할 수 있는 이유예요.'),
        p('PyTorch·TensorFlow 같은 도구는 이 계산 그래프를 자동으로 만들고 뒤로 미분해 줘요(자동 미분). 우리는 손실만 정의하면 돼요. 그래도 기울기가 어디서 오는지 알아야 「왜 학습이 안 되지?」(기울기 소실·폭발)를 이해할 수 있어요.'),
        p('시그모이드의 기울기 a(1−a) 는 최대 0.25 예요. 이 값을 층마다 곱하면 층이 깊을수록 앞쪽 기울기가 0 에 수렴해요. 그래서 깊은 신경망은 ReLU(기울기 1) 같은 함수를 많이 써요.')),
      quiz('u5-backprop', [
        { q: '$L=(\\sigma(wx+b)-y)^2$ 에서 $\\partial L/\\partial b$ 는 $\\partial L/\\partial z$ 와 어떤 관계일까요?', options: ['같다 (z = u + b 라서 ∂z/∂b = 1)', 'x 배다', 'w 배다', '무관하다'], answer: 0, explain: '덧셈 연산은 기울기를 그대로 전달해요.' },
        { q: '역전파에서 각 칸이 하는 계산은?', options: ['뒤에서 온 기울기에 그 칸의 국소 미분을 곱한다', '앞의 값을 모두 더한다', '값을 무작위로 바꾼다', '손실을 다시 계산한다'], answer: 0, explain: '연쇄 법칙 = 국소 미분들의 곱이에요.' },
        { q: '수치 미분에서 h 를 극단적으로 작게(예: 10⁻¹⁴) 하면?', options: ['반올림 오차 때문에 오히려 부정확해진다', '더 정확해진다', '항상 0 이 나온다', '아무 차이 없다'], answer: 0, explain: '거의 같은 두 손실의 차이를 구하면 유효숫자가 사라져요.' },
      ]),
    );

    function 갱신() {
      const g = backprop1(P), 값 = { w: P.w, x: P.x, b: P.b, y: P.y, u: g.u, z: g.z, a: g.a, d: g.d, L: g.L };
      const 기 = { w: g.dL_dw, x: g.dL_dx, b: g.dL_db, u: g.dL_du, z: g.dL_dz, a: g.dL_da, d: g.dL_dd, L: 1 };
      직전 = { g, 값, 기 };
      const T = [
        '👋 값이 아직 흐르기 전이에요. ▶ 를 눌러 시작해요. 입력 w, x, b, y 는 슬라이더로 바꿀 수 있어요.',
        `① u = w·x = ${fmt(P.w, 2)} × ${fmt(P.x, 2)} = ${fmt(g.u, 3)}`, `② z = u + b = ${fmt(g.u, 3)} + (${fmt(P.b, 2)}) = ${fmt(g.z, 3)}`, `③ a = σ(z) = 1/(1+e^(−${fmt(g.z, 3)})) = ${fmt(g.a, 3)}`, `④ d = a − y = ${fmt(g.a, 3)} − ${fmt(P.y, 1)} = ${fmt(g.d, 3)}`, `⑤ L = d² = ${fmt(g.d, 3)}² = ${fmt(g.L, 4)}   (앞으로 계산 끝!)`,
        `⑥ 뒤로 시작: ∂L/∂L = 1, ∂L/∂d = 2d = ${fmt(g.dL_dd, 3)}`, `⑦ ∂L/∂a = ∂L/∂d × 1 = ${fmt(g.dL_da, 3)}`, `⑧ ∂L/∂z = ∂L/∂a × a(1−a) = ${fmt(g.dL_da, 3)} × ${fmt(g.a * (1 - g.a), 3)} = ${fmt(g.dL_dz, 4)}`,
        `⑨ ∂L/∂u = ∂L/∂z × 1 = ${fmt(g.dL_du, 4)}  ,  ∂L/∂b = ∂L/∂z × 1 = ${fmt(g.dL_db, 4)}`, `⑩ ∂L/∂w = ∂L/∂u × x = ${fmt(g.dL_du, 4)} × ${fmt(P.x, 2)} = ${fmt(g.dL_dw, 4)} ,  ∂L/∂x = ∂L/∂u × w = ${fmt(g.dL_dx, 4)}`,
      ];
      fill(풀이, T[단계]);
      계기.set('step', `${단계} / ${마지막}`); 계기.set('L', 단계 >= 5 ? fmt(g.L, 4) : '—'); 계기.set('gw', 단계 >= 10 ? fmt(g.dL_dw, 4) : '—'); 계기.set('gb', 단계 >= 9 ? fmt(g.dL_db, 4) : '—');
      검산갱신(); 그림.redraw();
    }
    function 검산갱신() {
      const g = backprop1(P), hh = 10 ** -지수;
      const 줄 = [['w', g.dL_dw], ['b', g.dL_db], ['x', g.dL_dx]].map(([k, c]) => { const n = numGrad(P, k, hh); const e = Math.abs(c - n); return [h('b', {}, k), fmt(c, 8), fmt(n, 8), h('span', { style: { color: e < 1e-6 ? '#13866a' : e < 1e-3 ? '#a77700' : '#e0507a', fontWeight: '800' } }, e.toExponential(1))]; });
      fill(칸검산, 표(['파라미터', '연쇄 법칙(역전파)', '수치 미분', '차이'], 줄));
    }
    const 그림 = plot(칸, { height: 330, xmin: 0, xmax: 14.4, ymin: 0.2, ymax: 6, pad: { l: 4, r: 4, t: 4, b: 4 } });
    그림.render = () => {
      const g = 그림; g.clear('#fffdf8'); const N = Object.fromEntries(노드.map((n) => [n.k, n])), { 값, 기 } = 직전;
      for (const [a, c, 앞, 뒤] of 선) {
        const A = N[a], C = N[c];
        if (단계 >= 앞) g.arrow(A.x + 0.5, A.y, C.x - 0.55, C.y, { color: 단계 === 앞 ? '#4ea8de' : '#b9d9ee', width: 단계 === 앞 ? 5 : 3, head: 10 });
        else g.seg(A.x, A.y, C.x, C.y, { color: '#e6e0f2', width: 2, dash: [5, 5] });
        const 뒤정보 = 뒤선[c] && 뒤선[c][a];
        if (뒤정보 && 단계 >= 뒤정보[1]) {
          const 히 = 단계 === 뒤정보[1];
          g.arrow(C.x - 0.55, C.y - 0.28, A.x + 0.5, A.y - 0.28, { color: 히 ? '#ff6f91' : '#f7b8c8', width: 히 ? 5 : 3, head: 10 });
          g.text((A.x + C.x) / 2, (A.y + C.y) / 2 - 0.62, 뒤정보[0], { size: 12, bold: true, color: '#e0507a', bg: '#fff0f4' });
        }
      }
      for (const n of 노드) {
        const 앞보임 = 단계 >= n.앞, 뒤보임 = 단계 >= n.뒤 && n.k !== 'y';
        g.points([[n.x, n.y]], { color: 앞보임 ? n.색 : '#d6cfe6', r: 25, stroke: '#fff', strokeWidth: 3 });
        g.text(n.x, n.y, n.기호 || n.이름, { color: '#fff', bold: true, size: n.기호 ? 22 : 16 });
        g.text(n.x, n.y - 1.0, n.이름, { size: 11, bold: true, color: '#6f6884' });
        if (앞보임) g.text(n.x, n.y + 0.92, fmt(값[n.k], 3), { size: 14, bold: true, color: '#2a7fb8', bg: '#eaf5fd' });
        if (뒤보임) g.text(n.x, n.y + 1.45 > 5.85 ? n.y - 1.5 : n.y + 1.45, '∂L/∂ = ' + fmt(기[n.k], 3), { size: 12, bold: true, color: '#e0507a', bg: '#fff0f4' });
      }
    };
    갱신();
  },
};
