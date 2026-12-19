/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 9-7 확산 모델 — 점들에 잡음을 조금씩 섞어 모양을 지우고(앞으로), 점수(score)를 따라 잡음에서 모양을 되살린다(뒤로).
import { h, p, b, em, say, card, lab, slider, segmented, toggle, button, readouts, formula, quiz, note, deeper } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt, rng } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { shapePoints, schedule, forwardNoise, exactScore, reverseStep } from './calc.js';

export default {
  id: 'diffusion', title: '확산 모델', emoji: '🌫️',
  summary: '그림에 잡음을 조금씩 섞어 완전한 잡음으로 만들고, 그 과정을 거꾸로 되돌리는 법을 배우면 잡음에서 그림이 태어나요.',
  render(root) {
    const sch = schedule(100, 0.005, 0.12), T = sch.T;
    let 모양 = 'heart', 데이터 = shapePoints(모양, 300, 2), eps = (() => { const r = rng(3); return 데이터.map(() => [r.normal(), r.normal()]); })();
    let t = 0, 입자 = [], 역t = T, 재생 = null, 화살 = false, 속도 = 1;
    const s모양 = segmented({ label: '모양(데이터 분포)', options: [{ value: 'heart', label: '💗 하트' }, { value: 'star', label: '⭐ 별' }, { value: 'ring', label: '⭕ 고리' }], value: 모양, onChange: (v) => { 모양 = v; 데이터 = shapePoints(v, 300, 2); 입자 = []; 역t = T; 멈춤(); 갱신(); } });
    const sT = slider({ label: '앞으로: 잡음을 섞은 걸음 수 t', min: 0, max: T, step: 1, value: t, fmt: (v) => v + ' / ' + T, color: '#ff8a5c', onInput: (v) => { t = v; 갱신(); } });
    const s속도 = slider({ label: '되돌리기 속도', min: 1, max: 6, step: 1, value: 속도, fmt: (v) => v + '걸음/프레임', color: '#8b7cf6', onInput: (v) => { 속도 = v; } });
    const t화살 = toggle({ label: '점수(score) 화살표 보기 — 지금 걸음에서 「모양 쪽」을 가리키는 방향', value: 화살, onChange: (v) => { 화살 = v; 갱신(); } });
    const 계기 = readouts([{ key: 'ab', labelTex: '\\bar\\alpha_t', label: '(남은 신호 비율)', color: 색.sky }, { key: 'sig', labelTex: '\\sqrt{1-\\bar\\alpha_t}', label: '(잡음 크기)', color: 색.pink }, { key: 'snr', label: '신호 대 잡음비 ᾱ/(1−ᾱ)', color: 색.mint }, { key: 'rt', label: '되돌리기: 남은 걸음', color: 색.lilac }]);
    const 칸앞 = h('div'), 칸뒤 = h('div');
    function 멈춤() { if (재생) { 재생(); 재생 = null; b뒤.textContent = '🌱 잡음에서 모양 만들기'; } }
    const b뒤 = button('🌱 잡음에서 모양 만들기', () => {
      if (재생) { 멈춤(); return; }
      if (입자.length === 0 || 역t <= 0) { const r0 = rng(Date.now() % 100000); 입자 = Array.from({ length: 300 }, () => [r0.normal(), r0.normal()]); 역t = T; }
      b뒤.textContent = '⏸ 멈추기'; const r = rng(Date.now() % 7919), sub = 데이터.filter((_, i) => i % 2 === 0);
      재생 = loop(() => { for (let k = 0; k < 속도 && 역t > 0; k++) { 입자 = 입자.map((x) => reverseStep(x, 역t, sub, sch, r)); 역t--; } 갱신(); if (역t <= 0) { 재생 = null; b뒤.textContent = '🌱 다시 만들기'; return false; } });
    }, { kind: 'primary' });
    const b지움 = button('🧹 입자 지우기', () => { 멈춤(); 입자 = []; 역t = T; 갱신(); }, { kind: 'ghost' });

    function 갱신() {
      const ab = sch.abar[t]; 계기.set('ab', fmt(ab, 3)); 계기.set('sig', fmt(Math.sqrt(1 - ab), 3)); 계기.set('snr', ab >= 1 ? '∞' : fmt(ab / (1 - ab), 3)); 계기.set('rt', 입자.length ? String(역t) : '(시작 전)');
      앞.redraw(); 뒤.redraw();
    }

    root.append(
      say(p('요즘 이미지 생성 AI 의 대부분이 ', b('확산 모델'), '이에요. 아이디어는 신기할 만큼 단순해요: 사진에 잡음을 ', em('아주 조금씩'), ' 섞어 가면 결국 알아볼 수 없는 잡음이 되죠? 이 과정은 쉬워요. 그렇다면 ', b('거꾸로'), ' 한 걸음씩 잡음을 걷어내는 법을 배우면, 잡음에서 새 그림을 ', b('만들 수'), ' 있어요!'),
        p('여기서는 그림 대신 ', b('2차원 점 300개'), '가 만드는 모양(하트·별·고리)으로 해 볼게요.')),
      card({ title: '실험실 1: 앞으로 — 모양이 잡음에 묻히는 과정', emoji: '🌫️', tag: '직접 해 보기' },
        p('슬라이더 t 를 움직여 보세요. 각 점은 ', b('자기 몫의 무작위 잡음'), '을 가지고 있어서(고정), t 가 커질수록 원래 위치에서 잡음 쪽으로 이동해요. t=100 이 되면 모양은 완전히 사라지고 둥근 구름(표준 정규 분포)이 돼요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s모양.el, sT.el, t화살.el), 계기.el, 칸앞)),
      formula({ title: '수식 해부: 앞으로 가기 (잡음 더하기)',
        tex: String.raw`\textcolor{#ff8a5c}{\mathbf{x}_t}=\sqrt{\textcolor{#4ea8de}{\bar\alpha_t}}\;\textcolor{#2ec4a0}{\mathbf{x}_0}+\sqrt{1-\textcolor{#4ea8de}{\bar\alpha_t}}\;\textcolor{#ff6f91}{\boldsymbol\varepsilon},\quad \boldsymbol\varepsilon\sim\mathcal N(\mathbf 0,I),\qquad \textcolor{#4ea8de}{\bar\alpha_t}=\prod_{s=1}^{t}(1-\beta_s)`,
        read: 't 걸음 뒤의 점은, 원래 점에 루트 알파바를 곱한 것과, 무작위 잡음에 루트 (1 − 알파바)를 곱한 것의 합. 알파바는 (1−베타)를 t 번 곱한 것.',
        legend: [
          { sym: '\\mathbf x_0', color: '#2ec4a0', text: '원래 데이터 점(하트 위의 점)' },
          { sym: '\\boldsymbol\\varepsilon', color: '#ff6f91', text: '그 점이 가진 무작위 잡음(표준 정규 분포에서 한 번 뽑은 것)' },
          { sym: '\\bar\\alpha_t', color: '#4ea8de', text: '남은 신호 비율 — 1 에서 시작해 0 으로 줄어든다. 위 계기판 ᾱ. 줄어드는 속도는 β(잡음 일정)가 정한다(여기선 0.005 → 0.12)' },
          { sym: '\\mathbf x_t', color: '#ff8a5c', text: 't 걸음 뒤의 점. 신호와 잡음의 가중 평균 — 제곱을 합치면 1(√ᾱ²+√(1−ᾱ)²=1)이라 점들의 전체 크기가 안정적으로 유지된다' },
        ],
        note: '핵심은 「x₀ 에서 곧바로 x_t 를 한 번에 뽑을 수 있다」는 점이에요. 한 걸음씩 100번 섞지 않아도, 위 식 하나로 슬라이더 t 에 해당하는 점을 바로 만들어요. 훈련이 매우 효율적인 까닭이에요.' }),
      card({ title: '실험실 2: 뒤로 — 잡음에서 모양 만들기', emoji: '🌱', tag: '시뮬레이션' },
        p('이제 반대로, 모양을 모르는 상태에서 표준 정규 분포의 잡음 점 300개로 시작해요. 매 걸음 ', b('점수(score)'), ' — 「확률이 높은 쪽(모양이 있는 쪽)」을 가리키는 방향 — 를 따라 조금 옮기고, 약간의 새 잡음을 더해요. 100걸음을 거치면 점들이 하트 위에 자리 잡아요!'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, s속도.el, h('div', { class: 'btn-row' }, b뒤, b지움)), 칸뒤)),
      note('idea', p('점수 화살표를 켜 보세요(「앞으로」 그림). t 가 작을 땐 화살표가 모양 가까이에서 모양의 ', b('가장 가까운 곳'), '을 가리키고, t 가 크면 먼 곳의 점들까지 한꺼번에 가운데로 모으듯 가리켜요. 신경망은 이 화살표(점수) — 또는 같은 뜻의 「섞인 잡음 ε」 — 를 ', b('예측하는 법'), '을 훈련으로 배워요.')),
      formula({ title: '수식 해부: 거꾸로 가기 (점수 따라 잡음 걷어내기)',
        tex: String.raw`\textcolor{#ff8a5c}{\mathbf x_{t-1}}=\frac{1}{\sqrt{1-\beta_t}}\Big(\mathbf x_t+\textcolor{#8b7cf6}{\beta_t}\,\textcolor{#ff6f91}{\nabla_{\mathbf x}\ln p_t(\mathbf x_t)}\Big)+\textcolor{#2ec4a0}{\sigma_t}\,\mathbf z,\quad \mathbf z\sim\mathcal N(\mathbf 0,I),\qquad \textcolor{#ff6f91}{\nabla_{\mathbf x}\ln p_t}\approx-\frac{\boldsymbol\varepsilon_\theta(\mathbf x_t,t)}{\sqrt{1-\bar\alpha_t}}`,
        read: '한 걸음 되돌린 점은, 지금 점에 베타 곱하기 점수(로그 밀도의 기울기)를 더하고 규모를 맞춘 뒤, 작은 새 잡음을 더한 것. 점수는 신경망이 예측한 잡음 입실론으로 근사한다.',
        legend: [
          { sym: '\\nabla_{\\mathbf x}\\ln p_t', color: '#ff6f91', text: '점수(score) — 지금 위치에서 확률 밀도가 가장 가파르게 올라가는 방향(4단원 기울기의 확률 버전). 「더 그럴듯한 쪽」을 가리키는 나침반' },
          { sym: '\\beta_t', color: '#8b7cf6', text: '그 걸음의 잡음 양 — 나침반을 얼마나 따를지 정한다' },
          { sym: '\\sigma_t\\,\\mathbf z', color: '#2ec4a0', text: '새로 더하는 작은 잡음 — 이게 있어서 같은 시작에서도 매번 조금씩 다른 결과가 나온다(마지막 걸음에서는 더하지 않음)' },
          { sym: '\\boldsymbol\\varepsilon_\\theta', color: '#f6bd16', text: '신경망이 예측하는 「섞인 잡음」. 점수와 부호만 반대로 같은 정보. 실제 이미지 모델에서는 U-Net 이 이 역할' },
        ],
        note: '이 실험에서는 신경망 대신 훈련 점들로 정확히 계산한 점수를 써요(아래 「더 깊이」 참고). 실제 모델은 신경망이 이 점수(또는 ε)를 예측해요.' }),
      deeper('이 실험의 「정확한 점수」와 실제 모델의 차이, 그리고 다른 생성 모델들',
        p('이 화면은 점수를 신경망이 아니라 ', b('수식으로 정확히'), ' 계산했어요: 각 데이터 점 주변이 작은 종 모양이라 보고, 현재 점이 어느 점에 가까운지 가중치로 섞어요. 그래서 새로 만든 점이 훈련 점 근처에 ', b('그대로 찍히는'), '(외운) 경향이 있어요. 실제 모델은 신경망이 점수를 일반화해서 훈련에 없던 새 그림을 만들어요(그래서 훈련 데이터가 많이 필요해요).'),
        p('⚛️ ', b('8.12 고에너지 물리학 예: '), '입자 충돌 실험은 막대한 시뮬레이션이 필요해서, 생성 모델(GAN·확산 모델)로 「충돌 결과」를 빠르게 흉내 내는 연구가 있어요. 「그럴듯하기만 한」 가짜가 아니라 물리 법칙과 분포가 맞는지 통계로 검증하는 것이 중요해요.'),
        p('🧩 ', b('8.13~14 그 밖의 모델들: '), '흐름(앞 레슨), 자기회귀 모델(언어 모델)과 트랜스포머, 에너지 기반 모델, 그리고 이들을 합친 최신 모델들이 있어요. 모두 「데이터의 확률 분포를 배워서 거기서 뽑는다」는 같은 뿌리를 가졌어요.')),
      quiz('u9-diffusion', [
        { q: '확산 모델의 「앞으로 가기」 과정에서 t 가 커지면?', options: ['신호 비율 ᾱ 는 줄고 잡음 비율은 는다', '신호가 점점 선명해진다', '점이 사라진다', '아무 변화가 없다'], answer: 0, explain: 'x_t = √ᾱ x₀ + √(1−ᾱ) ε 에서 ᾱ 가 줄어요.' },
        { q: '「점수(score)」는 무엇을 가리키나요?', options: ['확률 밀도가 높아지는 방향(로그 밀도의 기울기)', '시험 점수', '손실 값', '점의 개수'], answer: 0, explain: '점수 = ∇ ln p(x). 더 그럴듯한 쪽을 가리켜요.' },
        { q: '되돌리기에서 매 걸음 새 잡음 σ z 를 더하는 이유는?', options: ['같은 시작에서도 다양한 결과가 나오게 하고 한 점에 뭉치는 것을 막으려고', '계산을 어렵게 하려고', '오류를 만들려고', '필요 없는 항이다'], answer: 0, explain: '무작위성이 있어서 확률 분포에서 「뽑는」 것이 돼요.' },
      ]),
    );

    const 앞 = plot(칸앞, { height: 360, xmin: -3.2, xmax: 3.2, ymin: -3.2, ymax: 3.2, equal: true, pad: { l: 12, r: 12, t: 10, b: 12 } });
    앞.render = () => {
      앞.clear(); 앞.axes({ xticks: false, yticks: false });
      const ab = sch.abar[t], pts = 데이터.map((x0, i) => forwardNoise(x0, eps[i], ab));
      if (화살 && t > 0) {
        for (let gx = -2.8; gx <= 2.81; gx += 0.7) for (let gy = -2.8; gy <= 2.81; gy += 0.7) {
          const sc = exactScore([gx, gy], 데이터.filter((_, i) => i % 3 === 0), ab), L = Math.hypot(sc[0], sc[1]) || 1, 길 = Math.min(0.5, 0.12 + L * 0.12);
          앞.arrow(gx, gy, gx + (sc[0] / L) * 길, gy + (sc[1] / L) * 길, { color: '#8b7cf6', width: 1.6, head: 6, alpha: 0.75 });
        }
      }
      앞.points(데이터, { color: '#e2dcef', r: 3, stroke: false });
      앞.points(pts, { color: t === 0 ? 색.pink : 색.coral, r: 4, stroke: '#fff', alpha: 0.9 });
      앞.text(-3.05, 2.9, `t = ${t}   ᾱ = ${fmt(ab, 3)}`, { size: 14, bold: true, align: 'left', color: '#5a5278' });
    };
    const 뒤 = plot(칸뒤, { height: 360, xmin: -3.2, xmax: 3.2, ymin: -3.2, ymax: 3.2, equal: true, pad: { l: 12, r: 12, t: 10, b: 12 } });
    뒤.render = () => {
      뒤.clear(); 뒤.axes({ xticks: false, yticks: false });
      뒤.points(데이터, { color: '#e2dcef', r: 3, stroke: false });
      뒤.points(입자, { color: 색.mint, r: 4.5, stroke: '#fff' });
      뒤.text(-3.05, 2.9, 입자.length ? `남은 걸음 ${역t}` : '「잡음에서 모양 만들기」를 눌러 보세요 (연회색 = 원래 모양)', { size: 14, bold: true, align: 'left', color: '#5a5278' });
    };
    갱신();
  },
};
