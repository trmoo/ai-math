/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 9-1 생성 모델: 결정론에서 확률로 — 「정답 하나」 함수 vs 「분포에서 뽑기」, 판별 vs 생성, 가우시안 혼합을 EM 으로 맞춰 새 점을 만든다.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper } from '../../lib/ui.js';
import { plot, 색, 팔레트, colorMap } from '../../lib/plot.js';
import { fmt, rng, linearFit, mean, std, normalPdf } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { fitGaussian2D, sampleGauss2D, sampleMixture, emStep, initMixture, logLikMixture, mixturePdf, logGauss2D, ellipsePoints } from './calc.js';

export default {
  id: 'why-generative', title: '생성 모델: 결정론에서 확률로', emoji: '🎲',
  summary: '「입력 → 정답 하나」가 아니라 「데이터가 나오는 규칙(분포)」을 배우면, 새 데이터를 만들어 낼 수 있어요.',
  render(root) {
    /* ───── 카드 1: 결정론 vs 확률 ───── */
    let 잡음 = 1.2, 방식 = 'prob', x0 = 2, 뽑힘 = [];
    const r1 = rng(21);
    const 자료 = Array.from({ length: 60 }, () => { const x = r1.rand() * 6 - 1; return [x, 0.8 * x + 1 + r1.normal(0, 1.2)]; });
    const 적합 = () => { const f = linearFit(자료.map((q) => q[0]), 자료.map((q) => q[1])); const e = 자료.map(([x, y]) => y - (f.a * x + f.b)); return { a: f.a, b: f.b, s: std(e) }; };
    const 모델 = 적합();
    const s방식 = segmented({ label: '모델의 종류', options: [{ value: 'det', label: '🎯 결정론: ŷ = f(x)' }, { value: 'prob', label: '🎲 확률: y ~ N(f(x), σ²)' }], value: 방식, onChange: (v) => { 방식 = v; 뽑힘 = []; 그림1.redraw(); 글갱신(); } });
    const sX = slider({ label: '입력 x 고르기', min: -1, max: 5, step: 0.1, value: x0, fmt: (v) => fmt(v, 1), color: '#4ea8de', onInput: (v) => { x0 = v; 뽑힘 = []; 그림1.redraw(); 글갱신(); } });
    const 계기1 = readouts([{ key: 'f', label: 'f(x) = 직선이 주는 값', color: 색.sky }, { key: 'sig', labelTex: '\\sigma', label: '(데이터가 직선 둘레에 퍼진 정도)', color: 색.pink }]);
    const 글1 = h('div', { style: { margin: '8px 0', fontSize: '14px', minHeight: '44px' } });
    const 칸1 = h('div');
    const 뽑기1 = button('🎲 이 x 에서 8번 출력받기', () => { const r = rng(Date.now() % 100000); 뽑힘 = Array.from({ length: 8 }, () => (방식 === 'det' ? 모델.a * x0 + 모델.b : r.normal(모델.a * x0 + 모델.b, 모델.s))); 그림1.redraw(); 글갱신(); }, { kind: 'pink' });
    function 글갱신() {
      if (!뽑힘.length) { 글1.textContent = '아래 버튼을 눌러 같은 입력을 여러 번 넣어 보세요.'; }
      else 글1.textContent = '출력: ' + 뽑힘.map((v) => fmt(v, 2)).join(', ') + (방식 === 'det' ? '  → 언제나 똑같아요(정답 하나).' : '  → 매번 달라요. 그래도 직선 근처에 모여요.');
      계기1.set('f', fmt(모델.a * x0 + 모델.b, 2)); 계기1.set('sig', fmt(모델.s, 2));
    }

    /* ───── 카드 2: 판별 vs 생성 ───── */
    let 거리 = 2.4, 퍼짐 = 1.0, 씨앗2 = 5, 보기 = 'disc', 새점 = [];
    let 클래스 = [];
    const s거리 = slider({ label: '두 그룹 사이 거리', min: 0.8, max: 4, step: 0.1, value: 거리, fmt: (v) => fmt(v, 1), color: '#8b7cf6', onInput: (v) => { 거리 = v; 데이터2(); } });
    const s퍼짐 = slider({ label: '그룹의 퍼짐', min: 0.4, max: 1.8, step: 0.05, value: 퍼짐, fmt: (v) => fmt(v, 2), color: '#2ec4a0', onInput: (v) => { 퍼짐 = v; 데이터2(); } });
    const s보기 = segmented({ label: '무엇을 배웠나?', options: [{ value: 'disc', label: '✂️ 판별: 경계만' }, { value: 'gen', label: '🎨 생성: 각 그룹의 분포' }], value: 보기, onChange: (v) => { 보기 = v; 그림2.redraw(); } });
    const 계기2 = readouts([{ key: 'acc', label: '분류 정확도(훈련 데이터)', color: 색.mint }, { key: 'new', label: '새로 만든 점', color: 색.pink }]);
    const b생성2 = button('✨ 생성! (분포에서 새 점 뽑기)', () => { if (보기 !== 'gen') { s보기.set('gen'); } const r = rng(Date.now() % 100000); for (const k of [0, 1]) for (let i = 0; i < 12; i++) 새점.push({ p: sampleGauss2D(적합2[k].mu, 적합2[k].cov, r), k }); 그림2.redraw(); }, { kind: 'pink' });
    const b지우기2 = button('🧹 새 점 지우기', () => { 새점 = []; 그림2.redraw(); }, { kind: 'ghost' });
    const b새데이터 = button('🎲 데이터 다시 뽑기', () => { 씨앗2++; 데이터2(); }, { kind: 'ghost' });
    let 적합2 = [];
    const 칸2 = h('div');
    function 데이터2() {
      const r = rng(씨앗2 * 7 + 1), 중심 = [[-거리 / 2, -거리 / 3], [거리 / 2, 거리 / 3]];
      클래스 = 중심.map((c) => Array.from({ length: 50 }, () => [c[0] + r.normal(0, 퍼짐), c[1] + r.normal(0, 퍼짐 * 0.8)]));
      적합2 = 클래스.map((pts) => fitGaussian2D(pts)); 새점 = [];
      let ok = 0; 클래스.forEach((pts, k) => pts.forEach((x) => { if ((사후(x) > 0.5 ? 0 : 1) === k) ok++; }));
      계기2.set('acc', fmt((ok / 100) * 100, 0) + '%'); 그림2.redraw();
    }
    function 사후(x) { const a = Math.exp(logGauss2D(x, 적합2[0].mu, 적합2[0].cov)), c = Math.exp(logGauss2D(x, 적합2[1].mu, 적합2[1].cov)); return a / (a + c + 1e-300); }

    /* ───── 카드 3: 가우시안 혼합 + EM ───── */
    let K = 3, 단계 = 0, 구성 = [], 새3 = [], 자동 = null;
    const 진짜 = [{ w: 0.4, mu: [-2.4, -1.2], cov: [[0.5, 0.2], [0.2, 0.4]] }, { w: 0.35, mu: [2.2, -1.6], cov: [[0.35, -0.15], [-0.15, 0.6]] }, { w: 0.25, mu: [0.2, 2.6], cov: [[0.7, 0.0], [0.0, 0.25]] }];
    const 자료3 = sampleMixture(진짜, 240, rng(8));
    const sK = slider({ label: '덩어리 개수 K', min: 1, max: 5, step: 1, value: K, fmt: (v) => v + '개', color: '#ff8a5c', onInput: (v) => { K = v; 리셋3(); } });
    const 계기3 = readouts([{ key: 'll', label: '로그 가능도(클수록 데이터를 잘 설명)', color: 색.pink }, { key: 'step', label: 'EM 걸음 수', color: 색.sky }, { key: 'new', label: '생성한 점', color: 색.mint }]);
    const 칸3 = h('div');
    function 리셋3() { if (자동) { 자동(); 자동 = null; } 구성 = initMixture(자료3, K, 11); 단계 = 0; 새3 = []; 갱신3(); }
    function 한걸음() { 구성 = emStep(자료3, 구성); 단계++; 갱신3(); }
    function 갱신3() { 계기3.set('ll', fmt(logLikMixture(자료3, 구성), 1)); 계기3.set('step', String(단계)); 계기3.set('new', String(새3.length)); 그림3.redraw(); }
    const b한걸음 = button('➡ EM 한 걸음', 한걸음, { kind: 'primary' });
    const b자동 = button('⏩ 수렴할 때까지', () => { if (자동) { 자동(); 자동 = null; return; } let n = 0, t0 = 0; 자동 = loop((dt, t) => { if (t - t0 > 0.18) { t0 = t; 한걸음(); n++; } if (n >= 40) { 자동 = null; return false; } }); }, { kind: 'mint' });
    const b생성3 = button('✨ 생성! 새 점 30개', () => { const r = rng(Date.now() % 100000); 새3.push(...sampleMixture(구성, 30, r)); 갱신3(); }, { kind: 'pink' });
    const b지우기3 = button('🧹 생성한 점 지우기', () => { 새3 = []; 갱신3(); }, { kind: 'ghost' });
    const b리셋3 = button('↺ 처음부터', 리셋3, { kind: 'ghost' });

    root.append(
      say(p('지금까지 배운 AI 는 대부분 ', b('「입력 → 정답 하나」'), ' 함수였어요(사진 → 고양이, 공부 시간 → 점수). 그런데 같은 입력에도 결과가 ', em('여러 가지로 나올 수 있다면'), '요? 이를테면 「고양이 그림을 그려 줘」에는 정답이 한 장이 아니죠.'),
        p('그래서 ', b('생성 모델'), '은 정답을 맞히는 대신, 데이터가 ', em('어떤 규칙(확률 분포)으로 만들어졌는지'), ' 배워요. 분포를 알면 거기서 새 데이터를 ', b('뽑을(샘플링)'), ' 수 있으니까요!')),
      card({ title: '실험실 1: 정답 하나 vs 분포에서 뽑기', emoji: '🎯', tag: '직접 해 보기' },
        p('점 60개는 「x → y」 데이터예요. 같은 x 를 넣어도 y 는 직선 둘레에서 조금씩 달라요. 두 종류의 모델을 비교해 봐요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s방식.el, sX.el, 뽑기1), 계기1.el, 글1, 칸1)),
      note('idea', p('결정론 모델은 「x=2 면 y=2.6」처럼 값 하나만 말해요. 확률 모델은 「y 는 2.6 근처에서 대략 ±1.2 흩어진다」고 ', b('분포 전체'), '를 말해요. 샘플링하면 매번 다른, 그러나 그럴듯한 값이 나와요. 이게 생성의 출발점이에요.')),
      card({ title: '실험실 2: 판별 모델 vs 생성 모델', emoji: '⚖️', tag: '2D' },
        p('두 그룹(분홍·파랑)의 점이 있어요. ', b('판별 모델'), '은 「어느 그룹이냐」를 가르는 선(배경색 경계)만 배우고, ', b('생성 모델'), '은 그룹마다 점이 어떻게 퍼져 있는지(타원)를 배워서 ', em('새 점도 만들 수'), ' 있어요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s보기.el, s거리.el, s퍼짐.el, b생성2, b지우기2, b새데이터), 계기2.el, 칸2)),
      formula({ title: '수식 해부: 판별 vs 생성, 그리고 베이즈',
        tex: String.raw`\underbrace{\textcolor{#ff6f91}{p(y\mid x)}}_{\text{판별: 입력 → 정답}} \quad\text{vs}\quad \underbrace{\textcolor{#4ea8de}{p(x,y)} = \textcolor{#2ec4a0}{p(y)}\,\textcolor{#8b7cf6}{p(x\mid y)}}_{\text{생성: 데이터가 만들어지는 과정}}, \qquad p(y\mid x)=\frac{p(y)\,p(x\mid y)}{p(x)}`,
        read: '판별 모델은 x 가 주어졌을 때 y 의 확률. 생성 모델은 x 와 y 의 결합 확률, 즉 y 의 확률 곱하기 y 일 때 x 의 확률. 베이즈 정리로 둘이 이어진다.',
        legend: [
          { sym: 'p(y\\mid x)', color: '#ff6f91', text: '조건부 확률 — 「이 점 x 는 어느 그룹 y 일까?」. 배경색의 분홍/파랑이 바로 이 값' },
          { sym: 'p(y)', color: '#2ec4a0', text: '각 그룹이 나올 비율(사전 확률)' },
          { sym: 'p(x\\mid y)', color: '#8b7cf6', text: '그룹 y 에서 점이 나오는 분포 — 화면의 타원. 이걸 알면 샘플링해서 새 점을 만든다' },
          { sym: 'p(x,y)', color: '#4ea8de', text: '결합 확률 — 1단원의 「확률의 산」! 생성 모델은 이 산 전체를 배운다' },
        ],
        note: '생성 모델은 베이즈 정리로 판별도 할 수 있어요(p(y|x) ∝ p(y)p(x|y)). 그래서 위 그림의 경계도 두 타원의 밀도를 비교해서 만들었어요. 반대로 판별 모델만으로는 새 점을 만들 수 없어요.' }),
      card({ title: '실험실 3: 분포를 배우고 새 점 만들기 (가우시안 혼합 + EM)', emoji: '🎨', tag: '시뮬레이션' },
        p('점 240개가 어떤 분포에서 나왔는지 모른다고 해 봐요. 「덩어리 K 개의 가우시안을 섞은 분포」라고 가정하고, ', b('EM 알고리즘'), '으로 맞춰요: ① 각 점이 어느 덩어리에서 나왔을지 추측(E) → ② 그 추측으로 덩어리의 중심·모양을 다시 계산(M) → 반복!'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sK.el, h('div', { class: 'btn-row' }, b한걸음, b자동), h('div', { class: 'btn-row' }, b생성3, b지우기3, b리셋3)), 계기3.el, 칸3)),
      formula({ title: '수식 해부: 가우시안 혼합 분포',
        tex: String.raw`p(\mathbf{x}) = \sum_{k=1}^{K} \textcolor{#ff8a5c}{\pi_k}\;\mathcal{N}\!\big(\mathbf{x}\mid \textcolor{#4ea8de}{\boldsymbol\mu_k},\,\textcolor{#2ec4a0}{\Sigma_k}\big)`,
        read: 'x 의 확률 밀도는, k 가 1 부터 K 까지, 파이 k 곱하기 평균 뮤 k 와 공분산 시그마 k 인 정규 분포의 밀도를 모두 더한 것.',
        legend: [
          { sym: '\\pi_k', color: '#ff8a5c', text: '섞는 비율 — k 번째 덩어리에서 점이 나올 확률(모두 더하면 1)' },
          { sym: '\\boldsymbol\\mu_k', color: '#4ea8de', text: 'k 번째 덩어리의 중심(평균) — 그림의 ● 위치' },
          { sym: '\\Sigma_k', color: '#2ec4a0', text: 'k 번째 덩어리의 퍼짐과 기울기(공분산) — 그림의 타원 모양. 1단원 상관계수의 일반형' },
          { sym: '\\mathcal{N}(\\cdot)', color: '#3a3550', text: '정규 분포의 밀도(1단원 「확률의 산」)' },
        ],
        note: '생성 과정이 두 단계예요: ① 주사위로 덩어리 k 를 정한다(확률 πₖ) → ② 그 덩어리의 정규 분포에서 점을 뽑는다. 「✨ 생성!」 단추가 정확히 이 두 단계를 해요.' }),
      note('try', p('K 를 1 로 두면 하나의 큰 타원으로 뭉뚱그려서 새 점이 덩어리 사이 빈 곳에도 찍혀요. K=3 으로 EM 을 돌리면 새 점이 진짜 덩어리 안에 떨어져요. K 가 너무 크면(5)? 로그 가능도는 올라가지만 「없는 덩어리」를 지어내는 과적합이 될 수 있어요.')),
      deeper('결정론에서 확률로 — 왜 생각을 바꿔야 할까?',
        p('세상의 많은 일은 정답이 하나가 아니에요. 같은 문장 뒤에 올 수 있는 말, 같은 스케치로 그릴 수 있는 그림, 같은 조건에서 나올 수 있는 실험 결과… 이런 문제에서 「평균」 하나만 출력하면 흐릿하고 재미없는 결과가 나와요.'),
        p('확률 모델은 「가능한 결과들의 분포」를 내놓고, 우리는 거기서 ', b('샘플링'), '해서 다양한 결과를 얻어요. 이어지는 레슨들이 이 생각을 다섯 가지 방법으로 구현해요: 최대 가능도(분포 맞추기) → 언어 모델 → 마르코프 → 변수 변환·VAE → GAN → 확산 모델.')),
      quiz('u9-why', [
        { q: '결정론 모델과 확률(생성) 모델의 가장 큰 차이는?', options: ['확률 모델은 같은 입력에도 매번 다른 출력을 샘플링할 수 있다', '결정론 모델이 더 복잡하다', '확률 모델은 데이터가 필요 없다', '차이가 없다'], answer: 0, explain: '확률 모델은 출력의 분포를 배우고, 거기서 뽑아요.' },
        { q: '「판별 모델」만으로는 할 수 없는 일은?', options: ['새로운 데이터 만들기', '두 그룹 구별하기', '선 긋기', '정확도 계산'], answer: 0, explain: '판별 모델은 p(y|x) 만 알고, x 가 어떻게 생겼는지(p(x))는 몰라요.' },
        { q: '가우시안 혼합에서 새 점을 뽑는 순서로 맞는 것은?', options: ['덩어리 k 를 비율 π 로 고른 뒤 그 정규 분포에서 뽑는다', '모든 점의 평균을 낸다', '가장 가까운 데이터 점을 복사한다', '무조건 중심에 찍는다'], answer: 0, explain: '혼합 분포의 생성 과정은 「주사위(k) → 정규 난수」 두 단계예요.' },
      ]),
    );

    const 그림1 = plot(칸1, { height: 320, xmin: -1.5, xmax: 5.5, ymin: -3, ymax: 7, xlabel: 'x', ylabel: 'y' });
    그림1.render = () => {
      그림1.clear(); 그림1.axes();
      if (방식 === 'prob') { const s = 모델.s; 그림1.poly([[-1.5, 모델.a * -1.5 + 모델.b + 2 * s], [5.5, 모델.a * 5.5 + 모델.b + 2 * s], [5.5, 모델.a * 5.5 + 모델.b - 2 * s], [-1.5, 모델.a * -1.5 + 모델.b - 2 * s]], { fill: 색.mint, alpha: 0.18 }); }
      그림1.points(자료, { color: '#c9c2dd', r: 4, stroke: false });
      그림1.fn((x) => 모델.a * x + 모델.b, { color: 색.sky, width: 4 });
      const y0 = 모델.a * x0 + 모델.b; 그림1.seg(x0, -3, x0, 7, { color: '#f6bd16', width: 2, dash: [5, 4] });
      if (방식 === 'prob') { const sc = 0.9; const ys = []; for (let i = 0; i <= 60; i++) ys.push(-3 + (10 * i) / 60); 그림1.line(ys.map((y) => x0 + sc * normalPdf(y, y0, 모델.s) * 2), ys, { color: 색.pink, width: 2.5 }); }
      뽑힘.forEach((v, i) => 그림1.points([[x0 + (방식 === 'det' ? 0 : 0.05 * ((i % 4) - 1.5)), v]], { color: 방식 === 'det' ? 색.sky : 색.pink, r: 7 }));
      그림1.points([[x0, y0]], { color: '#fff', r: 5, stroke: '#3a3550' });
    };
    const 그림2 = plot(칸2, { height: 340, xmin: -5, xmax: 5, ymin: -5, ymax: 5, equal: true, pad: { l: 14, r: 14, t: 10, b: 14 } });
    그림2.render = () => {
      그림2.clear();
      const N = 36, M = [];
      for (let i = 0; i < N; i++) { const row = [], y = 5 - (10 * (i + 0.5)) / N; for (let j = 0; j < N; j++) { const x = -5 + (10 * (j + 0.5)) / N; row.push(사후([x, y])); } M.push(row); }
      그림2.heat(M, { x0: -5, x1: 5, y0: -5, y1: 5, map: (v) => `rgba(${v > 0.5 ? '255,111,145' : '78,168,222'},${(0.12 + 0.45 * Math.abs(v - 0.5) * 2).toFixed(2)})` });
      그림2.axes({ grid: false, xticks: false, yticks: false });
      클래스.forEach((pts, k) => 그림2.points(pts, { color: k === 0 ? 색.pink : 색.sky, r: 4, stroke: '#fff' }));
      if (보기 === 'gen') 적합2.forEach((f, k) => { const e = ellipsePoints(f.mu, f.cov, 1.5); 그림2.line(e.map((q) => q[0]), e.map((q) => q[1]), { color: k === 0 ? '#d6406a' : '#2b7fb8', width: 3 }); 그림2.points([f.mu], { color: k === 0 ? '#d6406a' : '#2b7fb8', r: 6 }); });
      새점.forEach((q) => 그림2.points([q.p], { color: '#fff', r: 6, stroke: q.k === 0 ? '#d6406a' : '#2b7fb8', strokeWidth: 3 }));
      그림2.text(0, 4.5, 보기 === 'disc' ? '배경색 = 판별 모델이 아는 것(경계)' : '타원 = 생성 모델이 아는 것(분포) · 흰 동그라미 = 새로 만든 점', { size: 13, color: '#5a5278', bg: 'rgba(255,253,248,0.8)' });
      계기2.set('new', String(새점.length));
    };
    const 그림3 = plot(칸3, { height: 360, xmin: -5, xmax: 5, ymin: -4, ymax: 5, equal: true, pad: { l: 14, r: 14, t: 10, b: 14 } });
    그림3.render = () => {
      그림3.clear(); const N = 48, M = [];
      for (let i = 0; i < N; i++) { const row = [], y = 5 - (9 * (i + 0.5)) / N; for (let j = 0; j < N; j++) row.push(mixturePdf([-5 + (10 * (j + 0.5)) / N, y], 구성)); M.push(row); }
      const 최대 = Math.max(...M.flat(), 1e-9); 그림3.heat(M, { x0: -5, x1: 5, y0: -4, y1: 5, map: colorMap(0, 최대, '#fffdf8', '#ffd9a8') });
      그림3.axes({ grid: false, xticks: false, yticks: false });
      그림3.points(자료3, { color: '#8e86ab', r: 3, stroke: false, alpha: 0.8 });
      구성.forEach((c, k) => { const e = ellipsePoints(c.mu, c.cov, 1.5); 그림3.line(e.map((q) => q[0]), e.map((q) => q[1]), { color: 팔레트[(k + 1) % 8], width: 3.5 }); 그림3.points([c.mu], { color: 팔레트[(k + 1) % 8], r: 7 }); });
      그림3.points(새3, { color: '#ff8a5c', r: 4.5, stroke: '#fff' });
    };
    데이터2(); 리셋3(); 글갱신();
  },
};
