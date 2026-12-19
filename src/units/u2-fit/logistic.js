/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 2-3 로지스틱 회귀 — 직선 대신 S 자 곡선(시그모이드)으로 「합격할 확률」을 예측하고, 로그 손실로 채점한다.
import { h, p, b, em, say, card, lab, slider, readouts, formula, quiz, note, deeper, button, toggle } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt, sigmoid, clamp } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { logLoss, logisticStep } from './calc.js';

const HX = [0.8, 1.5, 2.1, 2.7, 3.3, 3.9, 4.4, 4.9, 5.5, 6.1, 6.6, 7.3, 8, 9];
const HY = [0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1];

export default {
  id: 'logistic', title: '로지스틱 회귀: 이항 분류', emoji: '🎚️',
  summary: '「합격 / 불합격」처럼 둘 중 하나를 맞히는 모델. 직선을 S 자 곡선으로 꺾어 확률로 만들어요.',
  render(root) {
    /* ── 1차원: 공부 시간 → 합격 ── */
    let w = 0.6, bb = -1, 문턱 = 0.5, 학습 = false, 걸음 = 0, 누적 = 0;
    const X1 = HX.map((x) => [x]);
    const sW = slider({ labelTex: 'w', label: '가중치(곡선의 가파름)', min: -1, max: 5, step: 0.01, value: w, fmt: (v) => fmt(v, 2), color: '#ff6f91', onInput: (v) => { w = v; g1.redraw(); } });
    const sB = slider({ labelTex: 'b', label: '편향(곡선을 좌우로 이동)', min: -20, max: 4, step: 0.05, value: bb, fmt: (v) => fmt(v, 2), color: '#2ec4a0', onInput: (v) => { bb = v; g1.redraw(); } });
    const sT = slider({ label: '합격이라 판정할 확률 기준', min: 0.1, max: 0.9, step: 0.05, value: 문턱, fmt: (v) => fmt(v, 2), color: '#f6bd16', onInput: (v) => { 문턱 = v; g1.redraw(); } });
    const 계기1 = readouts([{ key: 'loss', label: '로그 손실(낮을수록 좋음)', color: 색.coral }, { key: 'acc', label: '정확도', color: 색.mint }, { key: 'bd', label: '경계 x', color: 색.pink }, { key: 'st', label: '학습 걸음', color: 색.sky }]);
    const 학습단추 = button('▶ 경사하강으로 학습', () => { 학습 = !학습; 학습단추.textContent = 학습 ? '⏸ 멈추기' : '▶ 경사하강으로 학습'; }, { kind: 'primary' });
    const 칸1 = h('div');

    /* ── 2차원 ── */
    const r = rng(23);
    const P2 = [], L2 = [];
    for (let i = 0; i < 44; i++) { const c = i % 2; P2.push([r.normal(c ? 1 : -1, 1.0), r.normal(c ? 0.9 : -0.8, 1.0)]); L2.push(c); }
    let w1 = 0.3, w2 = -0.2, b2 = 0.1, 학습2 = false, 걸음2 = 0, 누적2 = 0;
    const s1 = slider({ labelTex: 'w_1', label: 'x₁ 의 가중치', min: -3, max: 3, step: 0.02, value: w1, fmt: (v) => fmt(v, 2), color: '#ff6f91', onInput: (v) => { w1 = v; g2.redraw(); } });
    const s2 = slider({ labelTex: 'w_2', label: 'x₂ 의 가중치', min: -3, max: 3, step: 0.02, value: w2, fmt: (v) => fmt(v, 2), color: '#8b7cf6', onInput: (v) => { w2 = v; g2.redraw(); } });
    const s3 = slider({ labelTex: 'b', label: '편향', min: -3, max: 3, step: 0.02, value: b2, fmt: (v) => fmt(v, 2), color: '#2ec4a0', onInput: (v) => { b2 = v; g2.redraw(); } });
    const 계기2 = readouts([{ key: 'loss', label: '로그 손실', color: 색.coral }, { key: 'acc', label: '정확도', color: 색.mint }, { key: 'st', label: '학습 걸음', color: 색.sky }]);
    const 학습단추2 = button('▶ 경계선 학습시키기', () => { 학습2 = !학습2; 학습단추2.textContent = 학습2 ? '⏸ 멈추기' : '▶ 경계선 학습시키기'; }, { kind: 'primary' });
    const 칸2 = h('div');

    const 상자 = (글, c) => h('div', { style: { padding: '10px 14px', borderRadius: '14px', background: c, fontWeight: 700, textAlign: 'center', minWidth: '92px' } }, 글);
    const 화살 = h('div', { style: { fontSize: '1.6em' } }, '➜');

    root.append(
      say(p('🎓 「공부 시간 → 합격 확률」을 예측해 볼까요? 합격은 1, 불합격은 0 인 점들에 직선을 맞추면 확률이 1 을 넘거나 음수가 되어 이상해져요.'),
        p('그래서 직선 값 ', em('wx + b'), ' 를 ', b('시그모이드(S 자 곡선)'), '에 통과시켜 0~1 사이 ', b('확률'), '로 바꿔요. 이게 ', b('로지스틱 회귀'), '! 이름은 회귀지만 하는 일은 ', b('분류'), '예요.')),
      card({ title: '실험실 1: 합격 확률 곡선 맞추기', emoji: '🎚️', tag: '매개변수 조절' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sW.el, sB.el, sT.el, h('div', { class: 'btn-row' }, 학습단추, button('↩ 처음으로', () => { sW.set(0.6); sB.set(-1); 걸음 = 0; }, { kind: 'ghost' }))), 계기1.el, 칸1)),
      note('try', p('① w 를 키우면 곡선이 ', b('가팔라져'), ' 「확실한 판단」이 돼요. ② b 를 바꾸면 곡선이 좌우로 이동(경계 이동). ③ 점이 곡선에서 멀리 틀렸을 때 손실이 얼마나 커지는지 보세요. ④ ▶ 를 눌러 컴퓨터가 스스로 w, b 를 찾는 모습을 봐요.')),
      formula({ title: '수식 해부: 시그모이드와 로그 손실',
        tex: String.raw`\textcolor{#4ea8de}{p} = \sigma(z) = \frac{1}{1+e^{-\textcolor{#8b7cf6}{z}}},\ \ \textcolor{#8b7cf6}{z}=\textcolor{#ff6f91}{w}x+\textcolor{#2ec4a0}{b}, \qquad L = -\frac{1}{n}\sum_i\Bigl[\textcolor{#f6bd16}{y_i}\ln \textcolor{#4ea8de}{p_i} + (1-\textcolor{#f6bd16}{y_i})\ln(1-\textcolor{#4ea8de}{p_i})\Bigr]`,
        read: 'p 는 1 나누기 (1 + e 의 마이너스 z 제곱), z = w x + b. 손실 L 은 마이너스 n 분의 1 곱하기 [y ln p + (1−y) ln(1−p)] 의 합.',
        legend: [
          { sym: 'z=wx+b', color: '#8b7cf6', text: '직선 값(로짓). 양수면 합격 쪽, 음수면 불합격 쪽, 0 이면 반반' },
          { sym: '\\sigma(z)', color: '#4ea8de', text: '시그모이드 — 어떤 실수든 0~1 확률로 눌러 담는다. z=0 일 때 정확히 0.5' },
          { sym: 'y_i', color: '#f6bd16', text: '정답(합격 1, 불합격 0)' },
          { sym: '\\ln p', color: '#ff8a5c', text: '정답이 1 인데 p 가 작으면 −ln p 가 아주 커진다 → 자신 있게 틀리면 큰 벌' },
        ],
        note: '정답이 1 이면 손실은 −ln p, 정답이 0 이면 −ln(1−p) 예요. 정답 쪽 확률을 높일수록 손실이 줄어요. 이 손실의 기울기가 (p − y)·x 로 아주 단순해서 경사하강법이 잘 돼요.' }),
      card({ title: '실험실 2: 특징이 두 개면? 평면을 가르는 경계선', emoji: '🧭', tag: '2차원 분류' },
        p('점들은 두 종류(분홍·하늘)예요. z = w₁x₁ + w₂x₂ + b 가 0 인 곳이 ', b('결정 경계(직선)'), '이고, 배경 색은 「분홍일 확률」이에요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s1.el, s2.el, s3.el, h('div', { class: 'btn-row' }, 학습단추2, button('🎲 점 새로 뿌리기', () => { for (let i = 0; i < P2.length; i++) { const c = i % 2; P2[i] = [r.normal(c ? 1 : -1, 1.0), r.normal(c ? 0.9 : -0.8, 1.0)]; } 걸음2 = 0; g2.redraw(); }, { kind: 'ghost' }))), 계기2.el, 칸2)),
      card({ title: '신경망의 마지막 층이 바로 이것', emoji: '🧠' },
        p('깊은 신경망은 사진·글에서 ', b('특징'), '을 뽑는 여러 층 뒤에 ', b('마지막 층 하나'), '를 두는데, 둘 중 하나를 고르는 문제라면 그 마지막 층이 정확히 위의 ', em('로지스틱 회귀'), '예요.'),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', margin: '8px 0' } },
          상자('🖼 입력', '#e8f4fc'), 화살, 상자('특징을 뽑는 층들', '#efeaff'), 화살, 상자('마지막 층 z = wx + b', '#ffe3ea'), 화살, 상자('σ(z) → 확률', '#dff7ef'))),
      deeper('왜 하필 시그모이드일까? — 오즈와 로짓',
        p('합격 확률이 p 이면 ', b('오즈'), ' = p/(1−p) (합격이 불합격보다 몇 배 더 날 법한가). 오즈에 로그를 씌운 ', b('로짓'), ' ln(p/(1−p)) 가 정확히 ', em('z = wx + b'), ' 라고 가정한 것이 로지스틱 회귀예요. 시그모이드는 로짓의 역함수죠. x 가 1 늘 때 오즈가 e^w 배가 된다는 해석도 가능해요.')),
      quiz('u2-logistic', [
        { q: '시그모이드 σ(z) 에서 z = 0 일 때 값은?', options: ['0.5', '0', '1', '무한대'], answer: 0, explain: '1/(1+e⁰) = 1/2. 그래서 z=0 인 곳이 결정 경계예요.' },
        { q: '정답이 1(합격)인데 모델이 p = 0.01 이라고 확신했다. 로그 손실은?', options: ['매우 크다(−ln 0.01 ≈ 4.6)', '0 에 가깝다', '음수다', '0.01'], answer: 0, explain: '자신 있게 틀릴수록 큰 벌을 받아요.' },
        { q: 'w 를 아주 크게 하면 시그모이드 곡선은?', options: ['계단 모양처럼 가팔라진다', '평평해진다', '아래로 뒤집힌다', '변화 없다'], answer: 0, explain: '작은 z 변화에도 확률이 0→1 로 급변해요.' },
        { q: '로지스틱 회귀의 결정 경계(2차원)는 어떤 모양일까요?', options: ['직선', '원', '포물선', '점 하나'], answer: 0, explain: 'w₁x₁+w₂x₂+b=0 은 직선이에요. 그래서 곡선 경계가 필요하면 신경망 같은 더 복잡한 모델이 필요해요.' },
      ]),
    );

    /* ── 그림 1 ── */
    const g1 = plot(칸1, { height: 340, xmin: 0, xmax: 10, ymin: -0.15, ymax: 1.15, xlabel: '공부 시간(시간)', ylabel: '합격 확률' });
    g1.render = () => {
      g1.clear(); g1.axes({ yticks: [0, 0.5, 1] });
      const f = (x) => sigmoid(w * x + bb);
      g1.seg(0, 문턱, 10, 문턱, { color: 색.lemon, width: 1.5, dash: [5, 4] });
      HX.forEach((x, i) => g1.seg(x, HY[i], x, f(x), { color: 색.coral, width: 2 }));
      g1.fn(f, { color: 색.sky, width: 4, n: 300 });
      const 맞음 = HX.map((x, i) => (f(x) >= 문턱 ? 1 : 0) === HY[i]);
      g1.points(HX.map((x, i) => ({ x, y: HY[i], color: HY[i] ? 색.pink : 색.lilac, r: 7 })));
      HX.forEach((x, i) => { if (!맞음[i]) g1.circle(x, HY[i], 0.28, { stroke: 색.coral, width: 2.5 }); });
      const xb = Math.abs(w) < 1e-9 ? NaN : (Math.log(문턱 / (1 - 문턱)) - bb) / w;
      if (isFinite(xb) && xb > 0 && xb < 10) { g1.seg(xb, -0.15, xb, 1.15, { color: 색.mint, width: 3 }); g1.text(xb, -0.08, 'x=' + fmt(xb, 1), { color: '#1b8a6f', bold: true, bg: 'rgba(255,255,255,.8)' }); }
      계기1.set('loss', fmt(logLoss(X1, HY, [w], bb), 3));
      계기1.set('acc', Math.round(맞음.filter(Boolean).length / HX.length * 100) + '%');
      계기1.set('bd', isFinite(xb) ? fmt(xb, 2) : '—'); 계기1.set('st', 걸음);
      g1.text(0.3, 1.08, '● 합격(1)', { color: 색.pink, align: 'left', bold: true }); g1.text(0.3, -0.08, '● 불합격(0)', { color: 색.lilac, align: 'left', bold: true });
    };

    /* ── 그림 2 ── */
    const g2 = plot(칸2, { height: 360, xmin: -3, xmax: 3, ymin: -3, ymax: 3, xlabel: 'x₁', ylabel: 'x₂', equal: true });
    g2.render = () => {
      g2.clear();
      const N = 34, M = [];
      for (let i = 0; i < N; i++) { const row = [], y = 3 - (6 * (i + 0.5)) / N; for (let j = 0; j < N; j++) row.push(sigmoid(w1 * (-3 + (6 * (j + 0.5)) / N) + w2 * y + b2)); M.push(row); }
      g2.heat(M, { x0: -3, x1: 3, y0: -3, y1: 3, map: (v) => `rgba(${Math.round(78 + 177 * v)},${Math.round(168 - 57 * v)},${Math.round(222 - 77 * v)},0.45)` });
      g2.axes({ grid: false });
      // 결정 경계 w1 x1 + w2 x2 + b = 0
      if (Math.abs(w2) > 1e-6) g2.seg(-3, (-b2 + 3 * w1) / w2, 3, (-b2 - 3 * w1) / w2, { color: 색.ink, width: 3 });
      else if (Math.abs(w1) > 1e-6) g2.seg(-b2 / w1, -3, -b2 / w1, 3, { color: 색.ink, width: 3 });
      g2.points(P2.map(([x, y], i) => ({ x, y, color: L2[i] ? 색.pink : 색.sky, r: 6 })));
      const X = P2.map((q) => [q[0], q[1]]);
      const ok = P2.filter((q, i) => (sigmoid(w1 * q[0] + w2 * q[1] + b2) >= 0.5 ? 1 : 0) === L2[i]).length;
      계기2.set('loss', fmt(logLoss(X, L2, [w1, w2], b2), 3)); 계기2.set('acc', Math.round(ok / P2.length * 100) + '%'); 계기2.set('st', 걸음2);
      g2.text(-2.9, 2.75, '배경: 분홍일 확률', { color: '#555', align: 'left', size: 12 });
    };

    loop((dt) => {
      if (학습) { 누적 += dt; while (누적 > 0.03) { 누적 -= 0.03; const s = logisticStep(X1, HY, [w], bb, 0.05); w = clamp(s.w[0], -1, 5); bb = clamp(s.b, -20, 4); 걸음++; sW.set(w, false); sB.set(bb, false); g1.redraw(); } }
      if (학습2) { 누적2 += dt; while (누적2 > 0.03) { 누적2 -= 0.03; const s = logisticStep(P2, L2, [w1, w2], b2, 0.15); w1 = clamp(s.w[0], -3, 3); w2 = clamp(s.w[1], -3, 3); b2 = clamp(s.b, -3, 3); 걸음2++; s1.set(w1, false); s2.set(w2, false); s3.set(b2, false); g2.redraw(); } }
    });
  },
};
