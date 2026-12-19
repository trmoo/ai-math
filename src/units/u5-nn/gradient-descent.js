/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 5-4 경사 하강법 3D — 손실 풍경 위에서 공을 굴리며 학습률·모멘텀을 만져 본다. 너무 크면 튕겨 나간다.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색, colorMap } from '../../lib/plot.js';
import { scene3d } from '../../lib/three3d.js';
import { fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { 표면, gdStep } from './calc.js';
import { 조작판, 단추줄 } from './parts.js';

const 한계설명 = { bowl: '약 3.3', valley: '약 2.2', twoMin: '약 1.0', saddle: '풍경이 안장이라 한계가 없어요(y 방향은 원래 불안정)' };

export default {
  id: 'gradient-descent', title: '경사 하강법 3D', emoji: '🎢',
  summary: '손실이 만드는 산과 골짜기에서 공을 굴려 최솟값을 찾아요. 학습률·모멘텀이 운명을 가른다!',
  render(root) {
    let 종 = 'bowl', lr = 0.5, beta = 0, sx = 표면.bowl.start[0], sy = 표면.bowl.start[1], 달림 = false, 누적 = 0;
    let st = { x: sx, y: sy, vx: 0, vy: 0, g: 0 }, 걸음수 = 0, 상태 = '출발 전', 자취 = [];
    const S = () => 표면[종];
    const s표면 = segmented({ label: '손실 풍경', options: Object.entries(표면).map(([k, v]) => ({ value: k, label: v.이름 })), value: 종, onChange: (v) => { 종 = v; [sx, sy] = 표면[v].start; sSx.set(sx, false); sSy.set(sy, false); 면.update(S().f); 열지도(); 처음(); } });
    const sLr = slider({ labelTex: '\\eta', label: '학습률', min: 0.01, max: 3.6, step: 0.01, value: lr, fmt: (v) => fmt(v, 2), color: '#f6bd16', onInput: (v) => { lr = v; 한계글(); } });
    const sBeta = slider({ labelTex: '\\beta', label: '모멘텀(관성)', min: 0, max: 0.98, step: 0.01, value: beta, fmt: (v) => fmt(v, 2), color: '#8b7cf6', onInput: (v) => { beta = v; } });
    const sSx = slider({ label: '시작 x', min: -3, max: 3, step: 0.05, value: sx, fmt: (v) => fmt(v, 2), color: '#ff6f91', onInput: (v) => { sx = v; 처음(); } });
    const sSy = slider({ label: '시작 y', min: -3, max: 3, step: 0.05, value: sy, fmt: (v) => fmt(v, 2), color: '#2ec4a0', onInput: (v) => { sy = v; 처음(); } });
    const 계기 = readouts([{ key: 'n', label: '걸음 수', color: '#4ea8de' }, { key: 'pos', label: '위치 (x, y)', color: '#ff6f91' }, { key: 'f', label: '손실 f', color: '#8b7cf6' }, { key: 'g', label: '기울기 크기 ‖∇f‖', color: '#f6bd16' }, { key: 'st', label: '상태', color: '#2ec4a0' }]);
    const 한계 = h('div', { style: { fontSize: '.9rem', color: '#6f6884' } });
    const 칸3 = h('div'), 칸2 = h('div');

    function 한계글() { fill(한계, '📏 이 풍경에서 학습률이 이것보다 크면 튕겨 나가요: ', h('b', {}, 한계설명[종])); }
    function 처음() { st = { x: sx, y: sy, vx: 0, vy: 0, g: 0 }; 걸음수 = 0; 상태 = '출발 전'; 자취 = [[sx, sy, S().f(sx, sy) + 0.08]]; 달림 = false; 그리기(); }
    function 한걸음() {
      if (상태 === '발산!' || 상태 === '수렴') return;
      const 다음 = gdStep(st, S().grad, lr, beta); 걸음수++;
      st = 다음;
      const f = S().f(st.x, st.y);
      if (!isFinite(f) || Math.abs(st.x) > 12 || Math.abs(st.y) > 12 || Math.abs(f) > 400) { 상태 = '발산!'; 달림 = false; }
      else if (st.g < 1e-3 && Math.hypot(st.vx, st.vy) < 1e-3) { 상태 = '수렴'; 달림 = false; }
      else 상태 = 달림 ? '내려가는 중' : '한 걸음 이동';
      자취.push([Math.max(-12, Math.min(12, st.x)), Math.max(-12, Math.min(12, st.y)), Math.max(-6, Math.min(8, f)) + 0.08]);
      if (자취.length > 700) 자취.shift();
      그리기();
    }
    loop((dt) => { if (!달림) return; 누적 += dt; if (누적 < 0.05) return; 누적 = 0; 한걸음(); });

    const 프리셋 = (이름, v) => button(이름, () => { sLr.set(v); 처음(); }, { kind: 'ghost' });
    root.append(
      say(p('산 속에서 안개 때문에 앞이 안 보여도, ', b('발밑의 경사'), '만 느끼면 내려갈 수 있죠? 손실 함수의 값을 「높이」로 보면 학습은 이 산에서 가장 낮은 곳을 찾아가는 일이고, 그 방법이 ', b('경사 하강법'), '이에요.'),
        p('매 걸음 ', em('기울기(가장 가파르게 오르는 방향)의 반대로 η(학습률)만큼'), ' 가요. η 와 관성(모멘텀)을 바꿔서 공이 어떻게 달라지는지 직접 봐요!')),
      card({ title: '실험실: 손실 풍경 위의 공', emoji: '🎢', tag: '3D' },
        p('▶ 를 눌러 굴려 보세요. 풍경을 바꾸고, 출발점·학습률·모멘텀을 바꾸며 실험해요. 분홍 공이 현재 위치, 선이 지나온 길이에요. 3D 그림은 끌어서 돌릴 수 있어요.'),
        lab(조작판(s표면.el, sSx.el, sSy.el, sLr.el, sBeta.el, 한계, 단추줄(프리셋('🐢 너무 작게', 0.03), 프리셋('👍 적당히', 0.7), 프리셋('🚀 너무 크게', 3.2)),
          단추줄(button('👣 한 걸음', 한걸음, { kind: 'primary' }), button('▶ 자동', () => { if (상태 === '발산!' || 상태 === '수렴') 처음(); 달림 = true; 누적 = 0.05; }, { kind: 'mint' }), button('⏸ 멈춤', () => { 달림 = false; }, { kind: 'ghost' }), button('↺ 처음으로', 처음, { kind: 'pink' }))), 계기.el, 칸3)),
      card({ title: '위에서 내려다본 지도', emoji: '🗺️' }, p('밝을수록 손실이 큰 곳이에요(등고선 지도처럼). 길이 지그재그면 학습률이 크거나 골짜기가 가늘다는 신호예요.'), 칸2),
      note('try', p('① 「긴 골짜기」에서 모멘텀을 0 으로 두고 굴리면 좌우로 지그재그하며 아주 느리게 내려가요. 모멘텀을 0.9 로 올려 보세요. ', br(), '② 「구덩이 둘」에서 시작 x 를 −1 ~ 1 사이에서 바꿔 어느 구덩이에 빠지는지 보세요. ', br(), '③ 「안장」에서 시작 y 를 정확히 0 으로 하면 어떻게 되나요? 0.15 면요?')),
      formula({ title: '수식 해부: 모멘텀이 있는 경사 하강법',
        tex: String.raw`\textcolor{#8b7cf6}{\mathbf{v}_{t+1}} = \textcolor{#8b7cf6}{\beta}\,\mathbf{v}_t - \textcolor{#f6bd16}{\eta}\,\textcolor{#4ea8de}{\nabla f(\boldsymbol\theta_t)},\qquad \textcolor{#ff6f91}{\boldsymbol\theta_{t+1}} = \textcolor{#ff6f91}{\boldsymbol\theta_t} + \mathbf{v}_{t+1}`,
        read: '새 속도 = β × 이전 속도 − η × 기울기. 새 위치 = 이전 위치 + 새 속도.',
        legend: [
          { sym: '\\boldsymbol\\theta', color: '#ff6f91', text: '공의 위치 (x, y) — 신경망에서는 모든 가중치와 편향' },
          { sym: '\\nabla f', color: '#4ea8de', text: '기울기 — 가장 가파르게 오르는 방향. 오른쪽 계기판의 ‖∇f‖ 는 그 크기' },
          { sym: '\\eta', color: '#f6bd16', text: '학습률 — 한 걸음의 크기. 너무 작으면 하염없이, 너무 크면 건너뛰며 발산' },
          { sym: '\\beta', color: '#8b7cf6', text: '모멘텀 계수 — 이전 속도를 얼마나 유지할까(0 이면 모멘텀 없음). 굴러가는 공의 관성' },
          { sym: '\\mathbf{v}', color: '#8b7cf6', text: '속도 — 지난 기울기들이 쌓인 평균적인 이동 방향' },
        ],
        note: 'β = 0 이면 θ ← θ − η∇f 로 가장 기본적인 경사 하강법이에요. β > 0 이면 같은 방향이 이어질 때 점점 빨라지고, 지그재그는 서로 상쇄돼요.' }),
      deeper('학습률이 너무 크면 왜 발산할까?',
        p('손실이 f = (c/2)x² 꼴인 가장 단순한 그릇일 때 한 걸음은 x ← (1 − ηc)x 예요. |1 − ηc| < 1 이면 줄어들어 수렴하지만, η > 2/c 이면 절댓값이 오히려 커져요. 매번 반대편으로 더 멀리 튕기는 거죠.'),
        p('그래서 가장 가파른 방향(곡률이 가장 큰 방향)이 학습률의 상한을 정하고, 가장 완만한 방향이 속도를 정해요. 긴 골짜기가 느린 이유예요. 실제 신경망에서는 Adam 같은 방법이 방향마다 걸음 크기를 알아서 조절해요.')),
      quiz('u5-gd', [
        { q: '경사 하강법에서 학습률 η 가 너무 크면?', options: ['최솟값을 건너뛰며 오히려 손실이 커질 수 있다', '항상 가장 빨리 수렴한다', '기울기가 0 이 된다', '아무 일도 없다'], answer: 0, explain: '한 걸음이 너무 커서 골짜기 반대편으로 튕겨 나가요.' },
        { q: '모멘텀의 효과로 알맞은 것은?', options: ['같은 방향이면 가속하고 지그재그를 줄여 준다', '학습률을 자동으로 0 으로 만든다', '볼록 함수만 풀 수 있게 한다', '기울기를 계산하지 않아도 된다'], answer: 0, explain: '지난 속도를 일부 유지해서 관성이 생겨요.' },
        { q: '기울기가 0 인 곳에서 공이 멈춘다면, 거기는 반드시 최솟값일까요?', options: ['아니다 — 안장점이나 지역 최솟값일 수 있다', '그렇다', '항상 전역 최솟값이다', '언제나 최댓값이다'], answer: 0, explain: '기울기 0 은 필요조건일 뿐이에요. 안장에서 y=0 이면 멈춰요.' },
        { q: '경사 하강법의 한 걸음은?', options: ['θ ← θ − η∇f(θ)', 'θ ← θ + η∇f(θ)', 'θ ← ∇f(θ)', 'θ ← θ/η'], answer: 0, explain: '내려가려면 기울기의 반대 방향(−)으로 가요.' },
      ]),
    );
    function br() { return h('br'); }

    /* ── 그림 만들기 ── */
    const s3 = scene3d(칸3, { height: 420, camera: [5.8, -6.2, 5.2] });
    s3.grid(6, 12); s3.axes(3, { labels: ['x', 'y', 'f'] });
    const 면 = s3.surface(S().f, { range: 3, n: 70, opacity: 0.88 });
    const 공 = s3.ball([sx, sy, S().f(sx, sy) + 0.08], { color: '#ff6f91', r: 0.13 });
    const 선 = s3.line([[sx, sy, 0]], { color: 0x3a3550 });
    const 시작점 = s3.ball([sx, sy, 0], { color: '#3a3550', r: 0.08 });
    let 열 = null;
    function 열지도() {
      const N = 56, M = []; let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < N; i++) { const row = [], yy = 3 - (6 * (i + 0.5)) / N; for (let j = 0; j < N; j++) { const v = S().f(-3 + (6 * (j + 0.5)) / N, yy); row.push(v); lo = Math.min(lo, v); hi = Math.max(hi, v); } M.push(row); }
      열 = { M, 칠: colorMap(lo, hi, '#fff7e6', '#8b7cf6') };
    }
    const 그림2 = plot(칸2, { height: 340, xmin: -3, xmax: 3, ymin: -3, ymax: 3, equal: true, xlabel: 'x', ylabel: 'y' });
    그림2.render = () => {
      const g = 그림2; g.clear(); g.heat(열.M, { x0: -3, x1: 3, y0: -3, y1: 3, map: 열.칠 }); g.axes({ grid: false });
      const xs = 자취.map((q) => q[0]), ys = 자취.map((q) => q[1]);
      g.line(xs, ys, { color: '#3a3550', width: 2.5 }); g.points(자취.length > 1 ? [자취[0]] : [], { color: '#3a3550', r: 6 });
      g.points([[Math.max(-3.4, Math.min(3.4, st.x)), Math.max(-3.4, Math.min(3.4, st.y))]], { color: '#ff6f91', r: 9 });
      if (상태 !== '발산!' && 상태 !== '수렴' && Math.abs(st.x) < 12 && Math.abs(st.y) < 12) { const [gx, gy] = S().grad(st.x, st.y), n = Math.hypot(gx, gy) || 1; g.arrow(st.x, st.y, st.x - (gx / n) * 0.7, st.y - (gy / n) * 0.7, { color: '#2ec4a0', width: 3 }); }
    };
    function 그리기() {
      const f = S().f(st.x, st.y), 보임 = (v) => Math.max(-12, Math.min(12, v));
      공.position.set(보임(st.x), 보임(st.y), Math.max(-6, Math.min(8, isFinite(f) ? f : 8)) + 0.08);
      선.setPoints(자취); 시작점.position.set(sx, sy, S().f(sx, sy) + 0.04);
      const [gx, gy] = S().grad(st.x, st.y);
      계기.set('n', String(걸음수)); 계기.set('pos', `(${fmt(st.x, 2)}, ${fmt(st.y, 2)})`); 계기.set('f', isFinite(f) && Math.abs(f) < 1e4 ? fmt(f, 3) : '∞'); 계기.set('g', fmt(Math.hypot(gx, gy), 3)); 계기.set('st', 상태);
      그림2.redraw();
    }
    열지도(); 한계글(); 처음();
  },
};
