/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 2-4 소프트맥스 회귀 — 여러 후보의 점수를 「합이 1 인 확률」로 바꾸고, 평면을 세 영역으로 가른다.
import { h, p, b, em, say, card, lab, slider, readouts, formula, quiz, note, deeper, button } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt, softmax, clamp } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { linearScores, softmaxLoss, softmaxStep } from './calc.js';

const 이름 = ['🐱 고양이', '🐶 강아지', '🐰 토끼', '🐦 새'];
const 이름색 = ['#ff6f91', '#4ea8de', '#2ec4a0', '#f6bd16'];

export default {
  id: 'softmax', title: '소프트맥스 회귀: 다항 분류', emoji: '🎛️',
  summary: '후보가 셋 이상일 때 점수를 확률로 바꾸는 소프트맥스. 온도로 「자신감」을 조절해요.',
  render(root) {
    /* ── 실험실 1: 로짓 → 확률 ── */
    const z = [2, 1, 0.2, -1]; let T = 1;
    const 슬 = z.map((v, i) => slider({ label: 이름[i] + ' 점수', labelTex: `z_${i + 1}`, min: -5, max: 5, step: 0.1, value: v, fmt: (x) => fmt(x, 1), color: 이름색[i], onInput: (x) => { z[i] = x; g1.redraw(); } }));
    const sT = slider({ labelTex: 'T', label: '온도(낮을수록 확신, 높을수록 우유부단)', min: 0.1, max: 5, step: 0.05, value: T, fmt: (x) => fmt(x, 2), color: '#8b7cf6', onInput: (x) => { T = x; g1.redraw(); } });
    const 계기1 = readouts([{ key: 'sum', label: '확률의 합', color: 색.mint }, { key: 'top', label: '1등 확률', color: 색.pink }, { key: 'ce', label: '정답=고양이일 때 손실 −ln p', color: 색.coral }]);
    const 칸1 = h('div');

    /* ── 실험실 2: 평면을 셋으로 ── */
    const r = rng(41);
    const 중심 = [[-1.4, -1.0], [1.5, -0.9], [0.1, 1.7]];
    let P = [], L = [];
    const 뿌리기 = () => { P = []; L = []; for (let i = 0; i < 45; i++) { const c = i % 3; P.push([r.normal(중심[c][0], 0.8), r.normal(중심[c][1], 0.8)]); L.push(c); } };
    뿌리기();
    let W = [[-1.2, -0.8], [1.2, -0.6], [0, 1.2]], bi = [0, 0, 0], 탐침 = [0.5, 0.3], 끌기 = -1, 학습 = false, 걸음 = 0, 누적 = 0;
    const 편향슬 = [0, 1, 2].map((k) => slider({ labelTex: `b_${k + 1}`, label: 이름[k] + ' 편향', min: -2, max: 2, step: 0.05, value: 0, fmt: (x) => fmt(x, 2), color: 이름색[k], onInput: (x) => { bi[k] = x; g2.redraw(); } }));
    const 학습단추 = button('▶ 경사하강으로 학습', () => { 학습 = !학습; 학습단추.textContent = 학습 ? '⏸ 멈추기' : '▶ 경사하강으로 학습'; }, { kind: 'primary' });
    const 계기2 = readouts([{ key: 'p0', label: '🐱 탐침 위치의 확률', color: 이름색[0] }, { key: 'p1', label: '🐶', color: 이름색[1] }, { key: 'p2', label: '🐰', color: 이름색[2] }, { key: 'loss', label: '교차 엔트로피 손실', color: 색.coral }, { key: 'acc', label: '정확도', color: 색.mint }]);
    const 칸2 = h('div');

    root.append(
      say(p('🐱🐶🐰🐦 사진이 고양이인지 강아지인지 토끼인지 새인지 ', b('여럿 중 하나'), '를 맞히려면? 모델은 먼저 후보마다 ', em('점수(로짓)'), '를 내요. 하지만 점수는 −3, 5.2 처럼 제멋대로라 확률로 쓰기 곤란하죠.'),
        p(b('소프트맥스'), '는 점수를 「모두 0 이상이고 합이 1」인 ', b('확률'), '로 바꿔 주는 함수예요. 그리고 이걸 쓰는 분류기가 ', b('소프트맥스 회귀'), '예요.')),
      card({ title: '실험실 1: 점수를 확률로', emoji: '🎛️', tag: '매개변수 조절' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, ...슬.map((s) => s.el), sT.el,
          h('div', { class: 'btn-row' }, button('모든 점수 +3', () => 슬.forEach((s, i) => { z[i] = clamp(z[i] + 3, -5, 5); s.set(z[i], false); }) || g1.redraw(), { kind: 'ghost' }), button('초기화', () => { [2, 1, 0.2, -1].forEach((v, i) => { z[i] = v; 슬[i].set(v, false); }); T = 1; sT.set(1, false); g1.redraw(); }, { kind: 'ghost' }))), 계기1.el, 칸1)),
      note('try', p('① ', b('T 를 0.1'), ' 로 낮추면 1등이 거의 100% — 「확신」. ', b('T 를 5'), ' 로 올리면 모두 비슷 — 「모르겠어요」. ② 모든 점수에 같은 수를 더해도(+3) 확률이 ', b('그대로'), '예요! 소프트맥스는 점수 사이의 ', em('차이'), '만 봐요.')),
      formula({ title: '수식 해부: 소프트맥스',
        tex: String.raw`p_k = \frac{e^{\,\textcolor{#ff6f91}{z_k}/\textcolor{#8b7cf6}{T}}}{\textcolor{#2ec4a0}{\sum_{j} e^{\,z_j/T}}}, \qquad \textcolor{#ff6f91}{z_k} = \textcolor{#4ea8de}{\mathbf{w}_k}\!\cdot\mathbf{x} + b_k`,
        read: 'k 번째 클래스 확률 p_k 는 e 의 (z_k 나누기 T) 제곱 나누기 모든 클래스의 같은 값의 합.',
        legend: [
          { sym: 'z_k', color: '#ff6f91', text: 'k 번째 클래스의 점수(로짓). 입력 x 와 그 클래스 가중치 w_k 의 내적 + 편향' },
          { sym: 'e^{z}', color: '#f6bd16', text: '지수 — 어떤 점수든 양수로 만들고, 점수가 높을수록 훨씬 더 키운다(1등을 부각)' },
          { sym: '\\sum_j e^{z_j/T}', color: '#2ec4a0', text: '모든 후보의 e^점수를 더한 값으로 나눠 합을 정확히 1 로 맞춘다(정규화)' },
          { sym: 'T', color: '#8b7cf6', text: '온도 — 기본 1. 작으면 1등 몰아주기, 크면 평평하게(생성 AI 의 「창의성」 조절에도 쓰여요)' },
        ],
        note: '후보가 둘뿐이면 소프트맥스는 시그모이드와 똑같아져요. 즉 로지스틱 회귀는 소프트맥스 회귀의 가장 작은 경우예요.' }),
      deeper('왜 하필 지수(exp) 를 쓸까?',
        p('① 점수가 음수여도 확률은 ', b('항상 양수'), '가 돼요. ② 단순히 「점수 ÷ 합」이면 점수에 상수를 더하면 결과가 바뀌지만, 지수는 상수를 더해도 분자·분모에서 약분되어 ', b('차이만'), ' 남아요. ③ 미분했을 때 (p − 정답)처럼 깔끔해서 학습이 쉬워요. ④ 점수 차이가 크면 1등을 확실히 키워 줘요(soft + max).')),
      card({ title: '실험실 2: 평면을 세 영역으로 가르기', emoji: '🗺️', tag: '끌어서 조작 · 3클래스' },
        p('각 클래스에는 가중치 벡터 ', b('wₖ'), '(원 점이 화살 끝)가 있고, 점수는 sₖ = wₖ·x + bₖ 예요. ', b('화살 끝을 끌어서'), ' 영역이 어떻게 바뀌는지 보세요. 빈 곳을 누르면 그 위치의 확률을 재요(탐침). 배경색은 세 확률을 섞은 색이에요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, ...편향슬.map((s) => s.el),
          h('div', { class: 'btn-row' }, 학습단추, button('🎲 점 새로 뿌리기', () => { 뿌리기(); 걸음 = 0; g2.redraw(); }, { kind: 'ghost' }), button('↩ 가중치 처음으로', () => { W = [[-1.2, -0.8], [1.2, -0.6], [0, 1.2]]; bi = [0, 0, 0]; 편향슬.forEach((s) => s.set(0, false)); 걸음 = 0; g2.redraw(); }, { kind: 'ghost' }))), 계기2.el, 칸2)),
      note('idea', p('「▶ 학습」을 누르면 컴퓨터가 손실(교차 엔트로피)을 줄이도록 W 와 b 를 스스로 바꿔요. 각 영역의 경계는 ', b('직선'), '이고 세 직선이 한 점에서 만나는 것을 볼 수 있어요. 신경망의 마지막 층도 이런 구조예요.')),
      formula({ title: '수식 해부: 교차 엔트로피 손실(다항)',
        tex: String.raw`L = -\frac{1}{n}\sum_{i=1}^{n}\ln \textcolor{#4ea8de}{p_{i,\,y_i}}, \qquad \frac{\partial L}{\partial \textcolor{#ff6f91}{\mathbf{w}_k}} = \frac{1}{n}\sum_i \bigl(\textcolor{#4ea8de}{p_{i,k}} - \textcolor{#2ec4a0}{\mathbb{1}[y_i=k]}\bigr)\,\mathbf{x}_i`,
        read: '손실은 각 샘플에서 정답 클래스에 준 확률의 −ln 값의 평균. 기울기는 (예측 확률 빼기 정답 원-핫) 곱하기 입력 의 평균.',
        legend: [
          { sym: 'p_{i,y_i}', color: '#4ea8de', text: 'i 번째 샘플에서 모델이 정답 클래스에 준 확률. 높을수록 손실이 작다' },
          { sym: '\\mathbb{1}[y_i=k]', color: '#2ec4a0', text: '원-핫 정답: 정답 클래스면 1, 아니면 0' },
          { sym: 'p-\\mathbb{1}', color: '#ff6f91', text: '「예측 − 정답」 — 틀린 만큼 가중치를 고친다. 로지스틱 회귀의 (p − y) 와 똑같은 모양!' },
        ]}),
      quiz('u2-softmax', [
        { q: '소프트맥스의 출력(모든 클래스 확률)을 모두 더하면?', options: ['항상 1', '클래스 수', '0', '점수의 합'], answer: 0, explain: '분모가 모든 e^점수의 합이라서 합이 항상 1 이에요.' },
        { q: '모든 점수에 같은 수를 더하면 소프트맥스 결과는?', options: ['변하지 않는다', '모두 커진다', '모두 작아진다', '1등이 바뀐다'], answer: 0, explain: 'e^(z+c) = e^c·e^z 이므로 분자·분모에서 e^c 가 약분돼요.' },
        { q: '온도 T 를 아주 작게 하면 확률 분포는?', options: ['1등에 거의 몰린다', '완전히 균등해진다', '음수가 된다', '변화 없다'], answer: 0, explain: '점수 차이가 T 로 나눠 커지니 1등이 압도적으로 커져요.' },
        { q: '「신경망의 마지막 층」으로 소프트맥스를 쓰는 이유는?', options: ['출력을 클래스별 확률로 해석하려고', '파라미터를 없애려고', '속도를 높이려고', '이미지를 줄이려고'], answer: 0, explain: '여러 점수를 합 1 의 확률로 바꿔야 교차 엔트로피로 학습할 수 있어요.' },
      ]),
    );

    /* ── 그림 1 ── */
    const g1 = plot(칸1, { height: 300, xmin: -0.6, xmax: 3.6, ymin: 0, ymax: 1.05, xlabel: '', ylabel: '확률', pad: { l: 52, r: 12, t: 12, b: 36 } });
    g1.render = () => {
      g1.clear(); g1.axes({ xticks: [], yticks: [0, 0.25, 0.5, 0.75, 1] });
      const pr = softmax(z, T);
      g1.bars([0, 1, 2, 3], pr, 0.62, { colors: 이름색 });
      pr.forEach((v, i) => { g1.text(i, v + 0.045, fmt(v * 100, 1) + '%', { bold: true, color: 이름색[i], size: 14 }); g1.text(i, -0.05, 이름[i], { size: 13 }); });
      계기1.set('sum', fmt(pr.reduce((s, v) => s + v, 0), 3)); 계기1.set('top', fmt(Math.max(...pr) * 100, 1) + '%'); 계기1.set('ce', fmt(-Math.log(Math.max(1e-12, pr[0])), 3));
    };

    /* ── 그림 2 ── */
    const g2 = plot(칸2, { height: 400, xmin: -3, xmax: 3, ymin: -3, ymax: 3, xlabel: 'x₁', ylabel: 'x₂', equal: true });
    const 섞기 = (pr) => { let R = 0, G = 0, B = 0; const cs = [[255, 111, 145], [78, 168, 222], [46, 196, 160]]; pr.forEach((v, k) => { R += v * cs[k][0]; G += v * cs[k][1]; B += v * cs[k][2]; }); return `rgba(${R | 0},${G | 0},${B | 0},0.5)`; };
    g2.render = () => {
      g2.clear();
      const N = 34, M = [];
      for (let i = 0; i < N; i++) { const row = [], y = 3 - (6 * (i + 0.5)) / N; for (let j = 0; j < N; j++) row.push(softmax(linearScores(W, bi, [-3 + (6 * (j + 0.5)) / N, y]))); M.push(row); }
      g2.heat(M, { x0: -3, x1: 3, y0: -3, y1: 3, map: 섞기 });
      g2.axes({ grid: false });
      g2.points(P.map(([x, y], i) => ({ x, y, color: 이름색[L[i]], r: 6 })));
      W.forEach((w, k) => { g2.arrow(0, 0, w[0], w[1], { color: 이름색[k], width: 3 }); g2.points([[w[0], w[1]]], { color: 이름색[k], r: 9 }); g2.text(w[0], w[1] + 0.3, `w${k + 1}`, { bold: true, color: 이름색[k] }); });
      g2.points([탐침], { color: '#3a3550', r: 6 }); g2.text(탐침[0], 탐침[1] + 0.3, '탐침', { size: 11 });
      const pr = softmax(linearScores(W, bi, 탐침));
      pr.forEach((v, k) => 계기2.set('p' + k, fmt(v * 100, 1) + '%'));
      계기2.set('loss', fmt(softmaxLoss(P, L, W, bi), 3));
      const ok = P.filter((q, i) => { const s = linearScores(W, bi, q); return s.indexOf(Math.max(...s)) === L[i]; }).length;
      계기2.set('acc', Math.round(ok / P.length * 100) + '%');
    };
    g2.onPointer({
      down(x, y) { const tips = W.map((w) => [w[0], w[1]]); const i = g2.nearest(tips, x, y, 18); if (i >= 0) 끌기 = i; else { 탐침 = [x, y]; g2.redraw(); } },
      move(x, y, e, 누름) { if (누름 && 끌기 >= 0) { W[끌기] = [clamp(x, -3, 3), clamp(y, -3, 3)]; g2.redraw(); } },
      up() { 끌기 = -1; },
    });
    loop((dt) => { if (!학습) return; 누적 += dt; while (누적 > 0.03) { 누적 -= 0.03; const s = softmaxStep(P, L, W, bi, 0.4); W = s.W.map((w) => [clamp(w[0], -3, 3), clamp(w[1], -3, 3)]); bi = s.bias.map((v) => clamp(v, -2, 2)); bi.forEach((v, k) => 편향슬[k].set(v, false)); 걸음++; g2.redraw(); } });
  },
};
