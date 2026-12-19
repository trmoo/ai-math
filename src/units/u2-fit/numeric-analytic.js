/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 2-2 분석적 방법 vs 수치적 방법 — 오차 곡면(그릇)의 바닥을 「공식으로 한 번에」 vs 「공이 굴러서」 찾는다.
import { h, p, b, em, say, card, lab, slider, readouts, formula, quiz, note, deeper, button, toast } from '../../lib/ui.js';
import { plot, 색, colorMap } from '../../lib/plot.js';
import { scene3d, THREE } from '../../lib/three3d.js';
import { fmt, clamp } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { fitLine, mse, mseGrad, gdStep } from './calc.js';

const XS = [0.3, 0.9, 1.5, 2.1, 2.8, 3.3, 3.9], YS = [1.9, 2.4, 3.6, 3.8, 5.2, 5.3, 6.4];
const ZS = 0.12, ZCLIP = 25;       // 3D 곡면 높이 배율, 높이 자르기

export default {
  id: 'numeric-analytic', title: '분석적 방법 vs 수치적 방법', emoji: '⛷️',
  summary: '최적의 a, b 를 공식으로 단번에 구할 수도, 경사를 따라 조금씩 내려가며 찾을 수도 있어요.',
  render(root) {
    const 정답 = fitLine(XS, YS);
    let a = -0.6, bb = 4.4, 걸음 = 0, 자동 = false, 학습률 = 0.05, 경로 = [[a, bb]], 시작 = [a, bb], 누적 = 0;
    const sLr = slider({ labelTex: '\\eta', label: '학습률(한 걸음의 크기)', min: 0.005, max: 0.2, step: 0.005, value: 학습률, fmt: (v) => fmt(v, 3), color: '#ff6f91', onInput: (v) => { 학습률 = v; } });
    const 계기 = readouts([{ key: 'step', label: '걸음 수', color: 색.sky }, { key: 'ab', label: '현재 (a, b)', color: 색.pink }, { key: 'mse', label: '지금 MSE', color: 색.coral }, { key: 'grad', label: '기울기 크기 |∇|', color: 색.lilac }, { key: 'ans', label: '공식의 답 (a*, b*)', color: 색.mint }]);
    const 자동단추 = button('▶ 자동으로 굴리기', () => { 자동 = !자동; 자동단추.textContent = 자동 ? '⏸ 멈추기' : '▶ 자동으로 굴리기'; }, { kind: 'primary' });
    const 칸3d = h('div'), 칸맵 = h('div'), 칸선 = h('div'), 칸손실 = h('div');
    const 손실기록 = [mse(XS, YS, a, bb)];

    function 한걸음() {
      [a, bb] = gdStep(XS, YS, a, bb, 학습률); 걸음++; 경로.push([a, bb]); 손실기록.push(mse(XS, YS, a, bb));
      if (!isFinite(a) || !isFinite(bb) || Math.abs(a) > 1e4 || Math.abs(bb) > 1e4) { 자동 = false; 자동단추.textContent = '▶ 자동으로 굴리기'; toast('💥 발산했어요! 학습률이 너무 커서 그릇 밖으로 튕겨 나갔어요.'); a = 시작[0]; bb = 시작[1]; 걸음 = 0; 경로 = [[a, bb]]; 손실기록.length = 0; 손실기록.push(mse(XS, YS, a, bb)); }
      그리기();
    }
    function 처음으로(pt) { if (pt) 시작 = pt; [a, bb] = 시작; 걸음 = 0; 경로 = [[a, bb]]; 손실기록.length = 0; 손실기록.push(mse(XS, YS, a, bb)); 그리기(); }

    root.append(
      say(p('1단원 레슨에서 최적 직선은 ', b('공식'), '으로 한 번에 구했어요(분석적 방법). 그런데 모델이 복잡해지면 그런 공식이 ', em('없거나'), ' 너무 계산이 커요. 그래서 AI 는 ', b('조금씩 걸어 내려가는'), ' 수치적 방법(경사하강법)을 주로 써요.'),
        p('기울기 a 와 절편 b 를 두 축으로, 높이를 MSE 로 하면 ', b('둥근 그릇'), ' 모양 곡면이 돼요. 그릇의 바닥이 최적의 (a, b)!')),
      card({ title: '실험실: 그릇의 바닥으로 공 굴리기', emoji: '🥣', tag: '3D · 시뮬레이션' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sLr.el, h('div', { class: 'btn-row' }, button('👣 한 걸음', 한걸음, { kind: 'mint' }), 자동단추), h('div', { class: 'btn-row' }, button('↩ 처음 위치로', () => 처음으로(), { kind: 'ghost' }), button('🎲 출발점 바꾸기', () => 처음으로([Math.random() * 3.6 - 0.8, Math.random() * 5.2 - 0.6]), { kind: 'ghost' }))),
          계기.el, 칸3d)),
      note('try', p('학습률을 ', b('0.005'), '(아주 작게)와 ', b('0.2'), '(크게)로 바꿔 자동으로 굴려 보세요. 너무 작으면 느리고, 너무 크면 그릇 벽을 튕겨 다니다 ', b('발산'), '해요. 아래 지도에서는 ', b('눌러서'), ' 출발점을 정할 수 있어요.')),
      card({ title: '위에서 내려다본 지도 + 데이터 + 손실 곡선', emoji: '🗺️', tag: '눌러서 출발점 정하기' },
        p('왼쪽: 그릇을 위에서 본 지도(보라 = 높은 곳, 하얀 곳 = 낮은 곳). 눌러서 출발점을 옮겨요. 가운데: 지금 직선(분홍)과 공식의 답(초록 점선). 오른쪽: 걸음마다 MSE 가 줄어드는 모습.'),
        h('div', { class: 'cols' }, 칸맵, 칸선, 칸손실)),
      formula({ title: '수식 해부: 경사하강법 한 걸음',
        tex: String.raw`\begin{pmatrix}\textcolor{#ff6f91}{a}\\ \textcolor{#2ec4a0}{b}\end{pmatrix}_{\text{새}} = \begin{pmatrix}\textcolor{#ff6f91}{a}\\ \textcolor{#2ec4a0}{b}\end{pmatrix}_{\text{옛}} - \textcolor{#f6bd16}{\eta}\,\textcolor{#8b7cf6}{\nabla}\mathrm{MSE}, \qquad \textcolor{#8b7cf6}{\nabla}\mathrm{MSE}=\Bigl(\tfrac{\partial\,\mathrm{MSE}}{\partial a},\ \tfrac{\partial\,\mathrm{MSE}}{\partial b}\Bigr)`,
        read: '새 (a, b) 는 옛 (a, b) 빼기 에타 곱하기 MSE 의 기울기(그레이디언트). 기울기는 각 변수로 편미분한 값을 모은 벡터.',
        legend: [
          { sym: '\\nabla\\mathrm{MSE}', color: '#8b7cf6', text: '그레이디언트 — 가장 가파르게 「올라가는」 방향. 그래서 마이너스를 붙여 반대(내리막)로 간다' },
          { sym: '\\eta', color: '#f6bd16', text: '학습률 — 내리막으로 한 번에 얼마나 걸을지. 작으면 느리고 크면 발산' },
          { sym: 'a,\\ b', color: '#ff6f91', text: '찾고 싶은 값(파라미터). 걸음마다 조금씩 고쳐 쓴다' },
        ],
        note: 'MSE 의 편미분: ∂MSE/∂a = (2/n)Σ(ŷᵢ−yᵢ)xᵢ , ∂MSE/∂b = (2/n)Σ(ŷᵢ−yᵢ). 오차에 입력을 곱해 평균 낸 것이에요.' }),
      formula({ title: '수식 해부: 정규 방정식(분석적 방법)',
        tex: String.raw`\textcolor{#2ec4a0}{\mathbf{w}^{*}} = \bigl(\textcolor{#4ea8de}{X^{\top}X}\bigr)^{-1}\textcolor{#4ea8de}{X^{\top}}\,\mathbf{y}, \qquad \mathbf{w}=\begin{pmatrix}a\\b\end{pmatrix},\ X=\begin{pmatrix}x_1&1\\ \vdots&\vdots\\ x_n&1\end{pmatrix}`,
        read: '최적의 w 는 (X 전치 X) 의 역행렬 곱하기 X 전치 곱하기 y.',
        legend: [
          { sym: 'X', color: '#4ea8de', text: '입력 행렬 — 맨 오른쪽 1 의 열은 절편 b 를 위한 것' },
          { sym: '\\mathbf{w}^{*}', color: '#2ec4a0', text: '그릇의 바닥 — MSE 의 기울기가 0 이 되는 지점. 위 실험실의 초록 공' },
        ],
        note: '그릇의 바닥에서는 기울기가 0 이므로 「기울기 = 0」 이라는 방정식을 풀면 한 번에 답이 나와요. 단, 역행렬 계산은 변수가 아주 많으면 너무 무거워요.' }),
      card({ title: '두 방법 비교', emoji: '⚖️' },
        h('div', { class: 'cols' },
          note('fact', p(b('분석적 방법'), ' (공식)'), p('✔ 한 번에 정확한 답'), p('✔ 학습률 걱정 없음'), p('✘ 공식이 있는 간단한 모델만'), p('✘ 변수가 많으면 역행렬이 너무 무거움')),
          note('idea', p(b('수치적 방법'), ' (경사하강법)'), p('✔ 복잡한 신경망에도 적용'), p('✔ 데이터를 조금씩 보며 계산 가능'), p('✘ 학습률·시작점 선택에 민감'), p('✘ 정확히가 아니라 「충분히 가깝게」')))),
      deeper('신경망의 그릇은 매끈하지 않다',
        p('선형 회귀의 그릇은 ', b('볼록'), '(바닥이 하나)이라 어디서 출발해도 같은 바닥에 가요. 하지만 신경망의 손실 곡면은 골짜기와 안장이 많은 울퉁불퉁한 땅이에요. 그래도 「기울기를 따라 내려간다」는 원리는 똑같이 써요(4단원에서 더 다뤄요).')),
      quiz('u2-numeric', [
        { q: '경사하강법이 파라미터를 고칠 때 그레이디언트에 마이너스를 붙이는 이유는?', options: ['그레이디언트는 올라가는 방향이라 반대로 가야 내려가므로', '값을 양수로 만들려고', '학습률을 줄이려고', '이유 없다'], answer: 0, explain: '손실을 줄이려면 가장 가파른 오르막의 반대 방향으로 걸어요.' },
        { q: '학습률을 지나치게 크게 하면 어떻게 될까요?', options: ['바닥을 건너뛰며 오히려 손실이 커지다 발산할 수 있다', '더 빠르고 정확해진다', '항상 한 번에 정답에 도착한다', '아무 일도 안 일어난다'], answer: 0, explain: '그릇의 반대편 벽으로 튕겨 가며 점점 더 높이 올라갈 수 있어요.' },
        { q: '손실 곡면의 바닥에서 기울기(그레이디언트)는?', options: ['0 에 가깝다', '가장 크다', '음수다', '정해지지 않는다'], answer: 0, explain: '평평해야 더 내려갈 곳이 없죠. 정규 방정식은 「기울기 = 0」 을 푼 것.' },
      ]),
    );

    /* ── 3D 그릇 ── */
    const s = scene3d(칸3d, { height: 420, camera: [6.5, -7.5, 5.5], target: [1, 2, 1] });
    s.grid(8, 16); s.axes(3, { labels: ['a 기울기', 'b 절편', 'MSE'] });
    s.surface((x, y) => mse(XS, YS, x, y), { xmin: -1, xmax: 3, ymin: -1, ymax: 5, n: 56, opacity: 0.85, zclip: ZCLIP, zscale: ZS });
    const z높이 = (A, B) => Math.min(mse(XS, YS, A, B), ZCLIP) * ZS;
    const 공 = s.ball([a, bb, z높이(a, bb) + 0.08], { color: '#ff6f91', r: 0.13 });
    const 정답공 = s.ball([정답.a, 정답.b, z높이(정답.a, 정답.b) + 0.08], { color: '#2ec4a0', r: 0.12 });
    s.add(s.label('공식의 답', [정답.a, 정답.b, z높이(정답.a, 정답.b) + 0.5], { color: '#2ec4a0', size: 0.5 }));
    const 길 = s.line([[a, bb, z높이(a, bb) + 0.1]], { color: 0xff6f91 });

    /* ── 2D 지도 ── */
    const 맵 = plot(칸맵, { height: 260, xmin: -1, xmax: 3, ymin: -1, ymax: 5, xlabel: 'a', ylabel: 'b' });
    const 격자 = (() => { const M = []; for (let i = 0; i < 44; i++) { const row = [], B = 5 - (6 * (i + 0.5)) / 44; for (let j = 0; j < 44; j++) row.push(Math.log(1 + mse(XS, YS, -1 + (4 * (j + 0.5)) / 44, B))); M.push(row); } return M; })();
    맵.render = () => {
      맵.clear(); 맵.heat(격자, { x0: -1, x1: 3, y0: -1, y1: 5, map: colorMap(0, Math.log(1 + 40), '#ffffff', '#8b7cf6') }); 맵.axes({ grid: false });
      맵.line(경로.map((q) => clamp(q[0], -1, 3)), 경로.map((q) => clamp(q[1], -1, 5)), { color: 색.pink, width: 2.5 });
      맵.points(경로.map((q) => [clamp(q[0], -1, 3), clamp(q[1], -1, 5)]), { color: 색.pink, r: 3 });
      맵.points([[정답.a, 정답.b]], { color: 색.mint, r: 8 });
      맵.points([[a, bb]].map((q) => [clamp(q[0], -1, 3), clamp(q[1], -1, 5)]), { color: 색.pink, r: 8 });
    };
    맵.onPointer({ down(x, y) { 처음으로([clamp(x, -1, 3), clamp(y, -1, 5)]); } });
    const 선 = plot(칸선, { height: 260, xmin: 0, xmax: 4.5, ymin: 0, ymax: 8, xlabel: 'x', ylabel: 'y' });
    선.render = () => { 선.clear(); 선.axes(); 선.fn((x) => 정답.a * x + 정답.b, { color: 색.mint, width: 3, dash: [6, 4] }); 선.fn((x) => a * x + bb, { color: 색.pink, width: 3.5 }); 선.points(XS.map((x, i) => [x, YS[i]]), { color: 색.sky, r: 6 }); };
    const 손실 = plot(칸손실, { height: 260, xmin: 0, xmax: 30, ymin: 0, ymax: 10, xlabel: '걸음', ylabel: 'MSE' });
    손실.render = () => {
      const n = Math.max(30, 손실기록.length), top = Math.max(1, Math.min(60, 손실기록[0])) * 1.1;
      손실.setRange({ xmin: 0, xmax: n, ymin: 0, ymax: top }); 손실.clear(); 손실.axes();
      손실.line(손실기록.map((_, i) => i), 손실기록.map((v) => Math.min(v, top)), { color: 색.coral, width: 3 });
      손실.seg(0, mse(XS, YS, 정답.a, 정답.b), n, mse(XS, YS, 정답.a, 정답.b), { color: 색.mint, width: 2, dash: [5, 4] });
    };

    function 그리기() {
      공.position.set(a, bb, z높이(a, bb) + 0.08);
      길.setPoints(경로.slice(-400).map(([A, B]) => [A, B, z높이(A, B) + 0.1]));
      const g = mseGrad(XS, YS, a, bb);
      계기.set('step', 걸음); 계기.set('ab', `(${fmt(a, 2)}, ${fmt(bb, 2)})`); 계기.set('mse', fmt(mse(XS, YS, a, bb), 3)); 계기.set('grad', fmt(Math.hypot(g[0], g[1]), 3));
      계기.set('ans', `(${fmt(정답.a, 2)}, ${fmt(정답.b, 2)})`);
      맵.redraw(); 선.redraw(); 손실.redraw();
    }
    그리기();
    loop((dt) => { if (!자동) return; 누적 += dt; while (누적 > 0.07) { 누적 -= 0.07; 한걸음(); } });
  },
};
