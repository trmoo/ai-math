/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 5-1 뉴런 하나 — 입력·가중치·편향·활성화 함수를 만져 보고, 직선 하나로 가르는 한계(XOR)를 확인한다.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill, cols } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt } from '../../lib/math.js';
import { 활성, 게이트, 게이트점, bestLine, clipLine, 섞기 } from './calc.js';
import { 조작판, 단추줄, 표 } from './parts.js';

export default {
  id: 'neuron', title: '뉴런 하나: 대뇌 피질에서 인공 뉴런으로', emoji: '🔌',
  summary: '입력 × 가중치를 모아 더하고, 활성화 함수로 「켤지 말지」 정하는 인공 뉴런의 모든 것.',
  render(root) {
    let x1 = 1, x2 = 1, w1 = 1, w2 = 1, bb = -1.5, act = 'step', 목표 = 'AND', 최선 = null;
    const 재그림 = () => { 그림도.redraw(); 그림활.redraw(); 그림결.redraw(); 계기갱신(); };
    const sX1 = slider({ labelTex: 'x_1', label: '입력 1', min: 0, max: 1, step: 0.05, value: x1, fmt: (v) => fmt(v, 2), color: '#4ea8de', onInput: (v) => { x1 = v; 재그림(); } });
    const sX2 = slider({ labelTex: 'x_2', label: '입력 2', min: 0, max: 1, step: 0.05, value: x2, fmt: (v) => fmt(v, 2), color: '#4ea8de', onInput: (v) => { x2 = v; 재그림(); } });
    const sW1 = slider({ labelTex: 'w_1', label: '가중치 1', min: -3, max: 3, step: 0.1, value: w1, fmt: (v) => fmt(v, 1), color: '#ff6f91', onInput: (v) => { w1 = v; 재그림(); } });
    const sW2 = slider({ labelTex: 'w_2', label: '가중치 2', min: -3, max: 3, step: 0.1, value: w2, fmt: (v) => fmt(v, 1), color: '#ff6f91', onInput: (v) => { w2 = v; 재그림(); } });
    const sB = slider({ labelTex: 'b', label: '편향(문턱)', min: -3, max: 3, step: 0.1, value: bb, fmt: (v) => fmt(v, 1), color: '#f6bd16', onInput: (v) => { bb = v; 재그림(); } });
    const s활 = segmented({ label: '활성화 함수 φ', options: Object.entries(활성).filter(([k]) => k !== 'linear').map(([k, v]) => ({ value: k, label: v.이름 })), value: act, onChange: (v) => { act = v; 재그림(); } });
    const s목 = segmented({ label: '맞혀야 할 정답표', options: ['AND', 'OR', 'NAND', 'XOR'].map((k) => ({ value: k, label: k })), value: 목표, onChange: (v) => { 목표 = v; 최선 = null; 재그림(); } });
    const 프리셋 = (이름, a, c, d) => button(이름, () => { act = 'step'; s활.set('step', false); sW1.set(a); w1 = a; sW2.set(c); w2 = c; sB.set(d); bb = d; 목표 = 이름 === 'AND 로 맞추기' ? 'AND' : 이름 === 'OR 로 맞추기' ? 'OR' : 'NAND'; s목.set(목표, false); 재그림(); }, { kind: 'ghost' });
    const 계기 = readouts([{ key: 'z', label: '가중합 z = w₁x₁+w₂x₂+b', color: '#ff6f91' }, { key: 'a', label: '출력 a = φ(z)', color: '#8b7cf6' }, { key: 'ok', label: '정답표 맞힌 점', color: '#2ec4a0' }, { key: 'best', label: '직선 하나로 가능한 최선', color: '#f6bd16' }]);
    const 칸도 = h('div'), 칸활 = h('div'), 칸결 = h('div');
    const 뉴런 = () => { const z = w1 * x1 + w2 * x2 + bb; return { z, a: 활성[act].f(z) }; };
    const 맞힘 = () => 게이트점.filter(([u, v], i) => (w1 * u + w2 * v + bb >= 0 ? 1 : 0) === 게이트[목표][i]).length;
    function 계기갱신() {
      const { z, a } = 뉴런();
      계기.set('z', fmt(z, 2)); 계기.set('a', fmt(a, 3)); 계기.set('ok', `${맞힘()} / 4`);
      계기.set('best', 최선 ? `${최선.correct} / 4` : '버튼을 눌러 보세요');
    }

    root.append(
      say(p('우리 뇌의 신경세포(뉴런)는 ', b('여러 신호를 받아 모아서'), ', 충분히 세면 다음 뉴런으로 신호를 보내요. 인공지능의 뉴런은 이것을 수학으로 아주 단순하게 흉내 낸 거예요.'),
        p('핵심은 딱 세 단계: ', em('① 입력에 가중치를 곱하고 ② 다 더한 뒤 편향을 더하고 ③ 활성화 함수에 통과'), '시키기!')),
      card({ title: '생물 뉴런 ↔ 인공 뉴런', emoji: '🧠' },
        표(['생물 뉴런', '인공 뉴런', '수식 속 기호'], [['수상돌기로 들어오는 신호', '입력', 'x'], ['시냅스의 연결 세기(강하거나 약함, 억제도 있음)', '가중치(음수면 억제)', 'w'], ['세포체에서 신호를 모음', '가중합 + 편향', 'z = Σwx + b'], ['신호가 문턱을 넘으면 발화', '활성화 함수', 'φ(z)'], ['축삭으로 신호를 내보냄', '출력', 'a']])),
      card({ title: '실험실 1: 뉴런을 직접 조립하기', emoji: '🔌', tag: '직접 해 보기' },
        p('슬라이더로 입력과 가중치를 바꾸면 선의 굵기와 색(분홍=양수, 파랑=음수)이 변하고 가중합 z 와 출력이 바로 바뀌어요. 활성화 함수도 바꿔 보세요.'),
        lab(조작판(sX1.el, sX2.el, sW1.el, sW2.el, sB.el, s활.el), 계기.el, 칸도)),
      card({ title: '실험실 2: 활성화 함수와 결정 직선', emoji: '📐', tag: '직접 해 보기' },
        p('왼쪽은 z 에 따라 출력이 어떻게 변하는지, 오른쪽은 (x₁, x₂) 평면에서 출력이 바뀌는 경계예요. 경계는 ', b('w₁x₁ + w₂x₂ + b = 0'), ' 이라는 직선이에요. 네 점은 논리 게이트의 입력 (0,0), (0,1), (1,0), (1,1) 이고, 색은 정답(파랑=1, 분홍=0)이에요.'),
        lab(조작판(s목.el, 단추줄(프리셋('AND 로 맞추기', 1, 1, -1.5), 프리셋('OR 로 맞추기', 1, 1, -0.5), 프리셋('NAND 로 맞추기', -1, -1, 1.5)),
          button('🔍 모든 직선 훑어 보기', () => { 최선 = bestLine(게이트[목표]); 계기갱신(); }, { kind: 'primary' }),
          button('✨ 찾은 최선으로 설정', () => { if (!최선) 최선 = bestLine(게이트[목표]); act = 'step'; s활.set('step', false); w1 = 최선.w1; w2 = 최선.w2; bb = 최선.b; sW1.set(w1, false); sW2.set(w2, false); sB.set(bb, false); 재그림(); }, { kind: 'pink' })),
          cols(칸활, 칸결))),
      note('warn', p(b('XOR(배타적 논리합)'), ' 를 골라 직선을 아무리 돌려 보세요. 네 점 중 ', b('3개까지만'), ' 맞힐 수 있어요. 파랑 두 점(0,1)(1,0)과 분홍 두 점(0,0)(1,1)이 대각선으로 엇갈려 있어 직선 하나로는 나눌 수 없거든요. 이 한계를 넘는 방법이 다음 레슨의 ', b('여러 층'), '이에요!')),
      formula({ title: '수식 해부: 인공 뉴런',
        tex: String.raw`\textcolor{#8b7cf6}{a} = \textcolor{#8b7cf6}{\varphi}\Big(\textcolor{#ff6f91}{w_1}\textcolor{#4ea8de}{x_1} + \textcolor{#ff6f91}{w_2}\textcolor{#4ea8de}{x_2} + \textcolor{#f6bd16}{b}\Big) = \textcolor{#8b7cf6}{\varphi}\big(\textcolor{#ff6f91}{\mathbf{w}}\cdot\textcolor{#4ea8de}{\mathbf{x}} + \textcolor{#f6bd16}{b}\big)`,
        read: '출력 a 는 활성화 함수 φ 에 (가중치 곱하기 입력의 합 더하기 편향)을 넣은 값.',
        legend: [
          { sym: 'x_1,\\ x_2', color: '#4ea8de', text: '입력 신호(슬라이더 1, 2). 그림에서 왼쪽의 파란 원' },
          { sym: 'w_1,\\ w_2', color: '#ff6f91', text: '가중치 — 그 입력이 얼마나 중요한지(크기)와 방향(부호)' },
          { sym: 'b', color: '#f6bd16', text: '편향 — 입력이 전부 0 이어도 더해지는 값. 「발화 문턱」을 옮긴다' },
          { sym: '\\varphi', color: '#8b7cf6', text: '활성화 함수(파이) — 가중합을 출력으로 바꿔 주는 비선형 장치' },
          { sym: '\\mathbf{w}\\cdot\\mathbf{x}', color: '#ff6f91', text: '벡터의 내적 — 입력이 많아져도 이렇게 한 번에 쓴다' },
        ],
        note: '가중합 z = 0 인 곳이 결정 경계예요. 가중치 벡터 w 는 이 직선에 수직이고, 편향 b 는 직선을 평행이동해요. 활성화 함수를 바꿔도 경계선 위치는 그대로이고 「경계 근처가 얼마나 부드러운가」만 달라져요.' }),
      deeper('활성화 함수가 왜 필요할까?',
        p('활성화 함수가 없으면(=그대로 내보내면) 뉴런을 몇 층 쌓아도 결국 「일차식의 일차식」이라 일차식 하나로 줄어요. 비선형 함수가 끼어 있어야 층을 쌓을수록 표현력이 늘어요.'),
        p('계단 함수는 미분이 거의 어디서나 0 이라 학습(경사 하강법)에 못 써요. 그래서 부드러운 시그모이드·tanh, 계산이 간단하고 기울기가 잘 흐르는 ReLU 가 널리 쓰여요.')),
      quiz('u5-neuron', [
        { q: '입력이 모두 0 일 때 뉴런의 출력을 결정하는 것은?', options: ['편향 b 와 활성화 함수', '가중치 w', '입력 x', '아무것도 없다'], answer: 0, explain: 'z = w·0 + b = b 이므로 φ(b) 가 출력이에요.' },
        { q: '결정 경계는 어떤 식을 만족하는 점들일까요?', options: ['$w_1x_1 + w_2x_2 + b = 0$', '$x_1 = x_2$', '$a = 1$', '$w_1 = w_2$'], answer: 0, explain: 'z = 0 인 곳에서 계단 함수가 0 → 1 로 바뀌어요.' },
        { q: '뉴런 하나(직선 하나)로 풀 수 없는 것은?', options: ['XOR', 'AND', 'OR', 'NAND'], answer: 0, explain: 'XOR 은 두 부류가 대각선으로 엇갈려 있어요.' },
        { q: '가중치가 음수이면?', options: ['그 입력이 클수록 가중합이 작아진다(억제)', '그 입력은 무시된다', '뉴런이 고장 난다', '출력이 항상 0'], answer: 0, explain: '음수 가중치 = 억제 신호예요.' },
      ]),
    );

    const 그림도 = plot(칸도, { height: 300, xmin: 0, xmax: 10, ymin: 0, ymax: 6, pad: { l: 6, r: 6, t: 6, b: 6 } });
    그림도.render = () => {
      const g = 그림도, { z, a } = 뉴런(); g.clear('#fffdf8');
      const 선 = (x, y, w, xv, 이름, xn) => {
        const 굵 = 1.5 + Math.min(5, Math.abs(w) * 2);
        g.seg(x, y, 4.5, 3, { color: w >= 0 ? '#ff6f91' : '#4ea8de', width: 굵 });
        g.text((x + 4.5) / 2 + 0.2, (y + 3) / 2 + (y > 3 ? 0.45 : -0.45), `${이름}=${fmt(w, 1)} × ${xn}=${fmt(xv, 2)} → ${fmt(w * xv, 2)}`, { size: 12, bold: true, color: '#3a3550', bg: '#fff' });
      };
      선(1, 4.6, w1, x1, 'w₁', 'x₁'); 선(1, 1.4, w2, x2, 'w₂', 'x₂');
      g.arrow(4.5, 0.4, 4.5, 2.35, { color: '#f6bd16', width: 3 }); g.text(5.6, 0.7, `편향 b=${fmt(bb, 1)}`, { color: '#a77700', bold: true, size: 12 });
      g.seg(4.5, 3, 7, 3, { color: '#8b7cf6', width: 4 }); g.seg(7, 3, 9, 3, { color: '#8b7cf6', width: 2 + 3 * Math.min(1, Math.abs(a)) });
      g.points([[1, 4.6], [1, 1.4]], { color: '#4ea8de', r: 24 }); g.text(1, 4.6, fmt(x1, 2), { color: '#fff', bold: true, size: 14 }); g.text(1, 1.4, fmt(x2, 2), { color: '#fff', bold: true, size: 14 });
      g.text(1, 5.5, '입력 x₁', { size: 12, bold: true }); g.text(1, 0.5, '입력 x₂', { size: 12, bold: true });
      g.points([[4.5, 3]], { color: '#ff8a5c', r: 30 }); g.text(4.5, 3.1, 'Σ', { color: '#fff', bold: true, size: 24 }); g.text(4.5, 2.65, fmt(z, 2), { color: '#fff', bold: true, size: 12 });
      g.points([[7, 3]], { color: '#8b7cf6', r: 26 }); g.text(7, 3.1, 'φ', { color: '#fff', bold: true, size: 22 }); g.text(7, 2.6, 활성[act].이름, { color: '#fff', size: 10, bold: true });
      g.points([[9, 3]], { color: '#2ec4a0', r: 24 }); g.text(9, 3, fmt(a, 2), { color: '#fff', bold: true, size: 14 }); g.text(9, 3.9, '출력 a', { size: 12, bold: true });
    };
    const 그림활 = plot(칸활, { height: 280, xmin: -6, xmax: 6, ymin: -1.3, ymax: 1.5, xlabel: 'z', ylabel: 'φ(z)' });
    그림활.render = () => {
      const g = 그림활, { z, a } = 뉴런(), 높 = act === 'relu' ? 6 : 1.5;
      g.setRange({ xmin: -6, xmax: 6, ymin: act === 'relu' ? -0.8 : -1.3, ymax: 높 });
      g.clear(); g.axes();
      g.fn(활성[act].f, { color: '#8b7cf6', width: 4, n: 400 });
      const zz = Math.max(-6, Math.min(6, z));
      g.seg(zz, 0, zz, a, { color: '#ff8a5c', width: 2, dash: [5, 4] }); g.seg(-6, a, zz, a, { color: '#2ec4a0', width: 2, dash: [5, 4] });
      g.points([[zz, a]], { color: '#ff6f91', r: 8 });
      g.text(0, 높 * 0.92, 활성[act].이름 + ' 함수', { color: '#6a4c93', bold: true, size: 14 });
    };
    const 그림결 = plot(칸결, { height: 280, xmin: -0.5, xmax: 1.5, ymin: -0.5, ymax: 1.5, equal: true, xlabel: 'x₁', ylabel: 'x₂' });
    그림결.render = () => {
      const g = 그림결, N = 36, M = [], f = 활성[act].f;
      for (let i = 0; i < N; i++) { const row = [], yy = 1.5 - (2 * (i + 0.5)) / N; for (let j = 0; j < N; j++) { const xx = -0.5 + (2 * (j + 0.5)) / N, a = f(w1 * xx + w2 * yy + bb); row.push(act === 'tanh' ? (a + 1) / 2 : act === 'relu' ? Math.min(1, a / 2) : a); } M.push(row); }
      g.clear(); g.heat(M, { x0: -0.5, x1: 1.5, y0: -0.5, y1: 1.5, map: (t) => 섞기('#ffd9e3', '#cde7fb', t) });
      g.axes({ grid: false });
      const L = clipLine(w1, w2, -bb, -0.5, 1.5, -0.5, 1.5);
      if (L) g.seg(L[0][0], L[0][1], L[1][0], L[1][1], { color: '#3a3550', width: 3 });
      게이트점.forEach(([u, v], i) => {
        const 정답 = 게이트[목표][i], 예측 = w1 * u + w2 * v + bb >= 0 ? 1 : 0;
        g.points([[u, v]], { color: 정답 ? '#4ea8de' : '#ff6f91', r: 12, stroke: 예측 === 정답 ? '#2ec4a0' : '#e0507a', strokeWidth: 4 });
        g.text(u, v, 예측 === 정답 ? '✓' : '✗', { color: '#fff', bold: true, size: 13 });
      });
      g.points([[x1, x2]], { color: '#f6bd16', r: 6 });
      g.text(0.5, 1.42, '초록 테두리 = 맞힘 · 빨간 테두리 = 틀림 · 노랑 점 = 지금 입력', { size: 11, color: '#3a3550' });
    };
    재그림();
  },
};
