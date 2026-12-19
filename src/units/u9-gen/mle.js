/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 9-2 최대 가능도 추정 — 「이 데이터가 가장 그럴듯하게 나오는」 μ·σ 를 찾는다. 3D 로그 가능도 곡면에서 산을 오르기.
import { h, p, b, em, say, card, lab, slider, button, readouts, formula, quiz, note, deeper } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { scene3d } from '../../lib/three3d.js';
import { fmt, rng, normalPdf } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { logLik, mleNormal, ascendStep } from './calc.js';

export default {
  id: 'mle', title: '최대 가능도 추정', emoji: '⛰️',
  summary: '데이터를 가장 그럴듯하게 만들어 내는 분포의 모수(μ, σ)를 찾아요. 그건 「가능도의 산」의 꼭대기를 오르는 일!',
  render(root) {
    const r = rng(14);
    let xs = Array.from({ length: 8 }, () => r.normal(3, 1.4));
    let mu = 5.5, sig = 2.8, 등산 = null, 흔적 = [];
    const sMu = slider({ labelTex: '\\mu', label: '분포의 가운데', min: -2, max: 8, step: 0.05, value: mu, fmt: (v) => fmt(v, 2), color: '#4ea8de', onInput: (v) => { mu = v; 흔적 = []; 갱신(); } });
    const sSig = slider({ labelTex: '\\sigma', label: '분포의 퍼짐', min: 0.4, max: 4, step: 0.05, value: sig, fmt: (v) => fmt(v, 2), color: '#2ec4a0', onInput: (v) => { sig = v; 흔적 = []; 갱신(); } });
    const 계기 = readouts([{ key: 'll', labelTex: '\\ell(\\mu,\\sigma)', label: '(지금의 로그 가능도)', color: 색.pink }, { key: 'max', labelTex: '\\ell_{\\max}', label: '(꼭대기 높이)', color: 색.mint }, { key: 'gap', label: '꼭대기까지 남은 높이', color: 색.lilac }, { key: 'mle', label: 'MLE (μ̂, σ̂)', color: 색.sky }]);
    const 칸밀도 = h('div'), 칸막대 = h('div'), 칸3d = h('div');
    const b등산 = button('🧗 가능도 산 자동으로 오르기', () => {
      if (등산) { 등산(); 등산 = null; b등산.textContent = '🧗 가능도 산 자동으로 오르기'; return; }
      b등산.textContent = '⏸ 멈추기'; 흔적 = [[mu, sig]]; let n = 0, t0 = 0;
      등산 = loop((dt, t) => { if (t - t0 < 0.05) return; t0 = t; const s = ascendStep(xs, mu, sig, 0.35); mu = Math.min(8, Math.max(-2, s.mu)); sig = Math.min(4, Math.max(0.4, s.sigma)); sMu.set(mu, false); sSig.set(sig, false); 흔적.push([mu, sig]); 갱신(); if (++n > 120) { 등산 = null; b등산.textContent = '🧗 가능도 산 자동으로 오르기'; return false; } });
    }, { kind: 'pink' });
    const b정답 = button('🎯 계산식 정답으로 점프', () => { const m = mleNormal(xs); mu = m.mu; sig = m.sigma; sMu.set(mu, false); sSig.set(sig, false); 흔적 = []; 갱신(); }, { kind: 'mint' });
    const b데이터 = button('🎲 데이터 다시 뽑기', () => { const rr = rng(Date.now() % 9973); xs = Array.from({ length: 8 }, () => rr.normal(1 + rr.rand() * 4, 0.8 + rr.rand() * 1.5)); 흔적 = []; 곡면갱신(); 갱신(); }, { kind: 'ghost' });
    const b처음 = button('↺ 처음 자리로', () => { mu = 5.5; sig = 2.8; sMu.set(mu, false); sSig.set(sig, false); 흔적 = []; 갱신(); }, { kind: 'ghost' });

    root.append(
      say(p('어떤 분포에서 나온 데이터 8개가 있어요. 그런데 그 분포의 ', b('평균 μ 와 퍼짐 σ'), '는 몰라요. 어떻게 알아낼까요?'),
        p('아이디어: ', em('이 데이터가 가장 「그럴듯하게」 나오는 μ, σ 를 고르자!'), ' 이걸 ', b('최대 가능도 추정(MLE)'), '이라고 해요. 인공지능이 학습하는 거의 모든 손실 함수의 뿌리예요.')),
      card({ title: '실험실 1: 데이터에 맞는 종 모양 찾기', emoji: '🔔', tag: '직접 해 보기' },
        p('파란 점 8개가 데이터예요(끌어서 옮길 수 있어요!). μ, σ 슬라이더로 종(분포)을 움직여 보세요. 각 점에서 위로 뻗은 ', b('분홍 막대'), '의 높이가 그 점의 ', em('가능도'), '(그 값이 나올 밀도)예요. 막대가 모두 높으면 데이터를 잘 설명하는 거예요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sMu.el, sSig.el, h('div', { class: 'btn-row' }, b정답, b처음), b데이터), 계기.el, 칸밀도)),
      card({ title: '점마다의 로그 가능도 ln p(xᵢ)', emoji: '📉', tag: '막대' },
        p('막대(가능도)를 모두 ', b('곱하면'), ' 아주 작은 수가 돼요. 그래서 ', b('로그'), '를 씌워 ', b('더해요'), '(곱셈 → 덧셈). 아래 막대는 점마다의 ln p 이고, 이 막대들의 합이 ℓ 이에요. 점이 종에서 멀수록 막대가 아래로 길어져요.'),
        칸막대),
      formula({ title: '수식 해부: 정규 분포의 로그 가능도와 MLE',
        tex: String.raw`\textcolor{#ff6f91}{\ell(\mu,\sigma)} = \sum_{i=1}^{n}\ln \mathcal{N}(x_i\mid\textcolor{#4ea8de}{\mu},\textcolor{#2ec4a0}{\sigma}) = -n\ln\textcolor{#2ec4a0}{\sigma} - \tfrac{n}{2}\ln 2\pi - \frac{\sum_i (x_i-\textcolor{#4ea8de}{\mu})^2}{2\textcolor{#2ec4a0}{\sigma}^2}, \qquad \textcolor{#4ea8de}{\hat\mu}=\bar{x},\ \ \textcolor{#2ec4a0}{\hat\sigma}^2=\frac1n\sum_i (x_i-\bar x)^2`,
        read: '로그 가능도 엘은 각 점의 로그 정규 밀도를 모두 더한 것이고, 이것을 최대로 만드는 뮤는 표본 평균, 시그마 제곱은 편차 제곱의 평균.',
        legend: [
          { sym: '\\ell', color: '#ff6f91', text: '로그 가능도 — 클수록 데이터를 잘 설명한다. 3D 곡면의 높이' },
          { sym: '\\mu', color: '#4ea8de', text: '분포의 가운데. 데이터의 평균 x̄ 일 때 최대' },
          { sym: '\\sigma', color: '#2ec4a0', text: '분포의 퍼짐. 데이터가 흩어진 정도(편차 제곱의 평균의 제곱근)일 때 최대' },
          { sym: '-\\dfrac{\\sum (x_i-\\mu)^2}{2\\sigma^2}', color: '#f6bd16', text: '점이 가운데에서 멀수록 커지는 벌점 — 이 항이 MSE(오차 제곱합)와 똑같은 모양!' },
          { sym: '-n\\ln\\sigma', color: '#8b7cf6', text: 'σ 를 무작정 키우면 곡선이 낮아지므로 생기는 벌점. 위 항과 균형을 이룬다' },
        ],
        note: '정규 분포(σ 고정)의 MLE 는 「오차 제곱합을 최소화」하는 것과 같아요. 그래서 선형 회귀의 최소제곱이 사실은 「정규 오차를 가정한 최대 가능도 추정」이에요! 신경망 손실(크로스 엔트로피)도 같은 원리예요.' }),
      card({ title: '실험실 2: 로그 가능도의 3D 산', emoji: '🏔️', tag: '3D' },
        p('가로 두 축이 (μ, σ), 높이가 ℓ(μ, σ) 예요. 분홍 공이 지금 슬라이더가 가리키는 자리, 노란 별이 꼭대기(MLE)예요. 「자동으로 오르기」를 누르면 기울기(미분)가 가리키는 쪽으로 한 걸음씩 올라가는 ', b('경사 상승'), '을 볼 수 있어요. (학습 = 이 산을 오르는 일, 손실로 보면 산을 뒤집어 내려가는 경사 하강!)'),
        h('div', { class: 'btn-row' }, b등산), 칸3d),
      note('idea', p('산은 ', b('하나의 봉우리'), '만 있는 둥근 모양이라, 어디서 시작해도 오르다 보면 같은 꼭대기에 도착해요. 자료를 끌어 바꾸면 산 모양과 꼭대기 위치가 함께 변해요. 꼭대기의 μ 는 항상 점들의 평균이에요 — 직접 확인해 보세요.')),
      deeper('왜 곱하지 않고 로그를 씌워 더할까?',
        p('독립인 데이터의 가능도는 각 점의 밀도를 ', b('곱한'), ' 것이에요: L = p(x₁)·p(x₂)·…·p(xₙ). 점이 1000개면 0.1 정도의 수를 1000번 곱해 10⁻¹⁰⁰⁰ — 컴퓨터가 0 으로 착각해요(언더플로).'),
        p('로그는 증가 함수라서 L 의 꼭대기와 ln L 의 꼭대기가 같은 자리이고, 곱셈이 덧셈으로 바뀌어 미분도 쉬워져요. 그래서 모든 학습 알고리즘이 「로그 가능도」를 써요. 음수 부호를 붙여 「음의 로그 가능도(NLL)」로 쓰면 그게 손실 함수가 돼요.'),
        p('미분 ∂ℓ/∂μ = Σ(xᵢ−μ)/σ² = 0 을 풀면 μ = x̄ 가 나와요 — 「미분이 0 인 곳 = 꼭대기」(4단원).')),
      quiz('u9-mle', [
        { q: '정규 분포에서 μ 의 최대 가능도 추정값은?', options: ['데이터의 표본 평균', '데이터의 최댓값', '데이터의 중앙값(항상)', '0'], answer: 0, explain: '∂ℓ/∂μ = Σ(xᵢ−μ)/σ² = 0 이면 μ = x̄.' },
        { q: '가능도를 직접 곱하지 않고 로그를 씌워 더하는 이유가 아닌 것은?', options: ['로그를 씌우면 꼭대기 위치가 바뀌어서', '매우 작은 수를 곱해 0 이 되는 문제를 피하려고', '곱셈이 덧셈이 되어 미분이 쉬워서', '로그는 증가 함수라 최댓값 위치가 같아서'], answer: 0, explain: '로그는 증가 함수라서 꼭대기 위치는 그대로예요. 바뀐다는 말이 틀렸어요.' },
        { q: '분포의 퍼짐 σ 를 데이터에 비해 너무 크게 잡으면 로그 가능도는?', options: ['낮아진다(점마다 밀도가 낮아져서)', '높아진다', '변하지 않는다', '음수가 아니게 된다'], answer: 0, explain: 'σ 가 너무 크면 종이 납작해서 모든 점의 밀도가 낮아져요(−n ln σ 도 커져 벌점).' },
      ]),
    );

    const 밀도 = plot(칸밀도, { height: 300, xmin: -3, xmax: 9, ymin: 0, ymax: 1, xlabel: 'x', ylabel: '밀도' });
    밀도.render = () => {
      밀도.setRange({ xmin: -3, xmax: 9, ymin: -0.04, ymax: Math.max(0.75, normalPdf(0, 0, sig) * 1.1) }); 밀도.clear(); 밀도.axes();
      밀도.area((x) => normalPdf(x, mu, sig), -3, 9, { color: 색.sky, alpha: 0.18 });
      밀도.fn((x) => normalPdf(x, mu, sig), { color: 색.grape, width: 4, n: 400 });
      xs.forEach((x) => 밀도.seg(x, 0, x, normalPdf(x, mu, sig), { color: 색.pink, width: 6, alpha: 0.85 }));
      밀도.points(xs.map((x) => [x, 0]), { color: 색.sky, r: 8 });
      const m = mleNormal(xs); 밀도.seg(m.mu, 0, m.mu, 0.04, { color: '#f6bd16', width: 4 });
    };
    밀도.onPointer({ down(x, y) { 잡음 = 밀도.nearest(xs.map((v) => [v, 0]), x, y, 22); }, move(x, y, e, 눌림) { if (!눌림 || 잡음 < 0) return; xs[잡음] = Math.max(-1, Math.min(7, x)); 흔적 = []; 곡면갱신(); 갱신(); }, up() { 잡음 = -1; } });
    let 잡음 = -1;
    const 막대 = plot(칸막대, { height: 230, xmin: 0, xmax: 9, ymin: -8, ymax: 0.5, xlabel: '점 번호', ylabel: 'ln p(xᵢ)' });
    막대.render = () => {
      const ls = xs.map((x) => Math.log(Math.max(1e-300, normalPdf(x, mu, sig))));
      막대.setRange({ xmin: 0.3, xmax: 8.7, ymin: Math.min(-1, ...ls) * 1.15, ymax: 0.6 }); 막대.clear(); 막대.axes({ xticks: false });
      막대.bars(ls.map((_, i) => i + 1), ls, 0.6, { color: 색.pink });
      ls.forEach((v, i) => { 막대.text(i + 1, v < -0.8 ? v + 0.0 : 0.25, fmt(v, 1), { size: 11, base: v < -0.8 ? 'top' : 'middle', color: '#3a3550' }); 막대.text(i + 1, 막대.invY(막대.H - 막대.o.pad.b + 14), String(i + 1), { size: 11, px: false, color: '#7c7491' }); });
      막대.text(8.7, 막대.o.ymin * 0.5, `합 ℓ = ${fmt(ls.reduce((a, v) => a + v, 0), 2)}`, { size: 14, bold: true, color: '#d6406a', align: 'right' });
    };

    // 3D 곡면: 안쪽 좌표 (u,v) ∈ [−3,3]² ↔ μ = 3 + u·5/3, σ = 2.2 + v·0.6
    const uv = (m, s) => [((m - 3) * 3) / 5, (s - 2.2) / 0.6];
    let 최대엘 = 0; const 높이 = (m, s) => Math.max(0, 6 + (logLik(xs, m, s) - 최대엘) / 5);
    const S = scene3d(칸3d, { height: 430, camera: [6.6, -7.2, 5.4], target: [0, 0, 2] });
    S.grid(7, 14); S.axes(3.6, { labels: ['μ', 'σ', 'ℓ'] });
    최대엘 = (() => { const m = mleNormal(xs); return logLik(xs, m.mu, m.sigma); })();
    const 면 = S.surface((u, v) => 높이(3 + (u * 5) / 3, 2.2 + v * 0.6), { range: 3, n: 56, opacity: 0.93 });
    const 공 = S.ball([0, 0, 0], { color: 0xff6f91, r: 0.17 }), 별 = S.ball([0, 0, 0], { color: 0xffd23f, r: 0.2 });
    const 길 = S.line([[0, 0, 0], [0, 0, 0]], { color: 0x3a3550 });
    function 곡면갱신() { const m = mleNormal(xs); 최대엘 = logLik(xs, m.mu, m.sigma); 면.update((u, v) => 높이(3 + (u * 5) / 3, 2.2 + v * 0.6)); }
    function 갱신() {
      const m = mleNormal(xs), l = logLik(xs, mu, sig);
      계기.set('ll', fmt(l, 2)); 계기.set('max', fmt(최대엘, 2)); 계기.set('gap', fmt(최대엘 - l, 2)); 계기.set('mle', `(${fmt(m.mu, 2)}, ${fmt(m.sigma, 2)})`);
      const [u, v] = uv(Math.min(8, Math.max(-2, mu)), Math.min(4, Math.max(0.4, sig))); 공.position.set(u, v, 높이(mu, sig) + 0.18);
      const [u2, v2] = uv(m.mu, m.sigma); 별.position.set(u2, v2, 높이(m.mu, m.sigma) + 0.22);
      길.setPoints(흔적.length > 1 ? 흔적.map(([a, c]) => { const [x1, y1] = uv(a, c); return [x1, y1, 높이(a, c) + 0.2]; }) : [[0, 0, -9], [0, 0, -9.01]]);
      밀도.redraw(); 막대.redraw();
    }
    갱신();
  },
};
