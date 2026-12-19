/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 1-4 균등 분포와 정규 분포 — μ·σ 를 움직이고, 구간 넓이(확률)를 칠하고, 중심극한정리로 종이 「생겨나는」 것을 본다.
import { h, p, b, em, say, card, lab, slider, segmented, readouts, formula, quiz, note, deeper, button } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt, normalPdf, normalCdf } from '../../lib/math.js';

export default {
  id: 'normal', title: '균등 분포와 정규 분포', emoji: '🔔',
  summary: '가장 공평한 분포와 가장 유명한 분포. 그리고 종 모양이 어디서 오는지까지!',
  render(root) {
    /* ── 실험실 1: 모양 바꾸기 ── */
    let 종류 = 'normal', mu = 0, sig = 1, a = -1, bb = 1;
    const 계기 = readouts([{ key: 'prob', label: '칠한 넓이 = 확률', color: 색.pink }, { key: 'mean', label: '평균', color: 색.sky }, { key: 'sd', label: '표준편차', color: 색.mint }]);
    const pdf = (x) => 종류 === 'normal' ? normalPdf(x, mu, sig) : (x >= mu - sig * Math.sqrt(3) && x <= mu + sig * Math.sqrt(3) ? 1 / (2 * sig * Math.sqrt(3)) : 0);
    const cdf = (x) => 종류 === 'normal' ? normalCdf((x - mu) / sig) : Math.max(0, Math.min(1, (x - (mu - sig * Math.sqrt(3))) / (2 * sig * Math.sqrt(3))));
    const s종류 = segmented({ label: '분포', options: [{ value: 'normal', label: '🔔 정규 분포' }, { value: 'uniform', label: '▬ 균등 분포' }], value: 종류, onChange: (v) => { 종류 = v; 그림.redraw(); } });
    const sMu = slider({ labelTex: '\\mu', label: '평균(가운데)', min: -3, max: 3, step: 0.1, value: mu, fmt: (v) => fmt(v, 1), color: '#4ea8de', onInput: (v) => { mu = v; 그림.redraw(); } });
    const sSig = slider({ labelTex: '\\sigma', label: '표준편차(퍼짐)', min: 0.3, max: 2.5, step: 0.05, value: sig, fmt: (v) => fmt(v, 2), color: '#2ec4a0', onInput: (v) => { sig = v; 그림.redraw(); } });
    const sA = slider({ label: '구간 시작 a', min: -6, max: 6, step: 0.1, value: a, fmt: (v) => fmt(v, 1), color: '#ff6f91', onInput: (v) => { a = v; 그림.redraw(); } });
    const sB = slider({ label: '구간 끝 b', min: -6, max: 6, step: 0.1, value: bb, fmt: (v) => fmt(v, 1), color: '#ff6f91', onInput: (v) => { bb = v; 그림.redraw(); } });
    const 규칙단추 = (k) => button(`μ±${k}σ`, () => { sA.set(mu - k * sig, false); sB.set(mu + k * sig, false); a = mu - k * sig; bb = mu + k * sig; 그림.redraw(); }, { kind: 'ghost' });
    const 칸1 = h('div');

    /* ── 실험실 2: 중심극한정리 ── */
    let 더할개수 = 1, 표본 = [];
    const r = rng(5);
    const 계기2 = readouts([{ key: 'n', label: '모은 평균값', color: 색.sky }, { key: 'k', label: '한 번에 더한 균등 난수', color: 색.lilac }]);
    const sK = slider({ label: '몇 개를 더해 평균 낼까?', min: 1, max: 30, step: 1, value: 1, color: 색.lilac, onInput: (v) => { 더할개수 = v; 표본 = []; 그림2.redraw(); } });
    const 뽑기 = (n) => { for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < 더할개수; k++) s += r.rand(); 표본.push(s / 더할개수); } 그림2.redraw(); };
    const 칸2 = h('div');

    root.append(
      say(p('🎯 ', b('균등 분포'), '는 「어느 값이나 똑같이 나올 수 있다」는, 가장 공평한 분포예요. 컴퓨터 난수(0~1)가 바로 이것!'),
        p('🔔 ', b('정규 분포'), '는 가운데가 볼록한 종 모양이에요. 키, 시험 점수, 측정 오차… 자연에서 ', em('셀 수 없이 자주'), ' 나타나요. 왜 그렇게 흔할까요? 아래 두 번째 실험실에 답이 있어요!')),
      card({ title: '실험실 1: 종을 움직여 보기', emoji: '🔔', tag: '매개변수 조절' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s종류.el, sMu.el, sSig.el, sA.el, sB.el,
          h('div', { class: 'btn-row' }, 규칙단추(1), 규칙단추(2), 규칙단추(3))), 계기.el, 칸1)),
      note('idea', p('정규 분포에서 μ±1σ 는 약 ', b('68%'), ', μ±2σ 는 ', b('95%'), ', μ±3σ 는 ', b('99.7%'), '. 평균과 표준편차가 무엇이든 늘 같아요! (68-95-99.7 규칙)')),
      formula({ title: '수식 해부: 정규 분포의 확률 밀도 함수',
        tex: String.raw`f(x) = \textcolor{#8b7cf6}{\frac{1}{\sigma\sqrt{2\pi}}}\; e^{-\frac{(x-\textcolor{#4ea8de}{\mu})^2}{2\textcolor{#2ec4a0}{\sigma}^2}}`,
        read: 'f(x) 는 시그마 루트 2파이 분의 1 곱하기, e 의 마이너스 (x−뮤)² 나누기 2시그마² 제곱.',
        legend: [
          { sym: '\\mu', color: '#4ea8de', text: '뮤(평균) — 종의 꼭대기 위치. x=μ 일 때 지수가 0 이라 가장 높다' },
          { sym: '\\sigma', color: '#2ec4a0', text: '시그마(표준편차) — 종의 폭. 클수록 납작하고 넓다' },
          { sym: '(x-\\mu)^2', color: '#ff6f91', text: '평균에서 멀어질수록 커진다 → 앞에 마이너스가 있으니 확률 밀도는 급히 줄어든다' },
          { sym: '\\frac{1}{\\sigma\\sqrt{2\\pi}}', color: '#8b7cf6', text: '전체 넓이를 정확히 1 로 맞추는 「키 맞춤 숫자」' },
          { sym: 'e', color: '#3a3550', text: '자연상수 2.718… — 지수 함수의 밑' },
        ],
        note: 'σ 를 키우면 종이 넓어지는데, 넓이가 1 로 유지되어야 하니 앞의 숫자가 작아져서 키는 낮아져요. 슬라이더로 확인해 보세요.' }),
      card({ title: '실험실 2: 종 모양은 어디서 올까? (중심극한정리)', emoji: '🪄', tag: '시뮬레이션' },
        p('0~1 균등 난수(납작한 직사각형 분포!) 몇 개를 더해 평균을 내는 일을 여러 번 해요. 더하는 개수를 늘려 보세요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sK.el,
          button('평균 100개 모으기', () => 뽑기(100), { kind: 'primary' }), button('평균 5,000개 모으기', () => 뽑기(5000), { kind: 'pink' }), button('🧹 비우기', () => { 표본 = []; 그림2.redraw(); }, { kind: 'ghost' })),
          계기2.el, 칸2)),
      note('fact', p(b('중심극한정리'), ': 서로 독립인 작은 효과가 ', b('많이 더해지면'), ' 원래 분포가 무엇이든 합(평균)은 정규 분포에 가까워져요. 키는 수많은 유전자·영양·환경 효과의 합이라 종 모양이 되는 거예요.')),
      deeper('평균의 퍼짐은 얼마나 줄어들까?',
        p('0~1 균등 난수 하나의 표준편차는 1/√12 ≈ 0.289 예요. n 개를 평균 내면 표준편차가 ', b('1/√n'), ' 배로 줄어요. 30개면 0.289/√30 ≈ 0.053 — 그래서 막대가 0.5 근처에 뾰족하게 모여요.'),
        p('여론 조사에서 「표본을 4배 늘려야 오차가 절반으로 준다」고 하는 이유도 이 √n 때문이에요.')),
      quiz('u1-normal', [
        { q: '정규 분포에서 σ(표준편차)를 키우면?', options: ['종이 넓고 낮아진다', '종이 오른쪽으로 옮겨 간다', '종이 좁고 높아진다', '아무 변화 없다'], answer: 0, explain: '넓이 1 을 지키며 폭이 넓어지니 높이는 낮아져요.' },
        { q: '평균 170, 표준편차 6 인 키 분포에서 164~176cm 사이 사람은 대략?', options: ['68%', '95%', '50%', '99.7%'], answer: 0, explain: '164~176 은 μ±1σ 구간 → 약 68%.' },
        { q: '균등 난수 여러 개의 평균을 모으면 종 모양이 되는 현상의 이름은?', options: ['중심극한정리', '큰수의 법칙', '피타고라스 정리', '베이즈 정리'], answer: 0, explain: '더할수록 정규 분포에 가까워져요.' },
      ]),
    );

    const 그림 = plot(칸1, { height: 340, xmin: -6, xmax: 6, ymin: 0, ymax: 0.9, xlabel: 'x', ylabel: 'f(x)' });
    그림.render = () => {
      const 위 = Math.max(0.5, pdf(mu) * 1.2);
      그림.setRange({ xmin: -6, xmax: 6, ymin: 0, ymax: 위 });
      그림.clear(); 그림.axes();
      const lo = Math.min(a, bb), hi = Math.max(a, bb);
      그림.area(pdf, lo, hi, { color: 색.pink, alpha: 0.35 });
      그림.fn(pdf, { color: 색.grape, width: 4, n: 600 });
      그림.seg(mu, 0, mu, pdf(mu), { color: '#4ea8de', width: 2, dash: [5, 4] });
      그림.text(mu, pdf(mu) + 위 * 0.05, 'μ', { color: '#4ea8de', bold: true, size: 16 });
      if (종류 === 'normal') { 그림.seg(mu, pdf(mu + sig), mu + sig, pdf(mu + sig), { color: '#2ec4a0', width: 3 }); 그림.text(mu + sig / 2, pdf(mu + sig) + 위 * 0.04, 'σ', { color: '#2ec4a0', bold: true, size: 15 }); }
      계기.set('prob', fmt((cdf(hi) - cdf(lo)) * 100, 1) + '%');
      계기.set('mean', fmt(mu, 2)); 계기.set('sd', fmt(sig, 2));
    };
    const 그림2 = plot(칸2, { height: 300, xmin: 0, xmax: 1, ymin: 0, ymax: 5, xlabel: '평균값', ylabel: '밀도' });
    그림2.render = () => {
      const 구간 = 40, w = 1 / 구간, 도수 = new Array(구간).fill(0);
      for (const x of 표본) 도수[Math.min(구간 - 1, Math.floor(x / w))]++;
      const 높이 = 도수.map((c) => c / (Math.max(1, 표본.length) * w));
      const s = 1 / Math.sqrt(12 * 더할개수);
      그림2.setRange({ xmin: 0, xmax: 1, ymin: 0, ymax: Math.max(normalPdf(0.5, 0.5, s), ...높이) * 1.15 });
      그림2.clear(); 그림2.axes();
      그림2.bars(도수.map((_, i) => w * (i + 0.5)), 높이, w, { color: 색.lilac });
      if (더할개수 > 1) 그림2.fn((x) => normalPdf(x, 0.5, s), { color: 색.pink, width: 3, dash: [6, 4] });
      계기2.set('n', 표본.length.toLocaleString() + '개'); 계기2.set('k', 더할개수 + '개');
    };
  },
};
