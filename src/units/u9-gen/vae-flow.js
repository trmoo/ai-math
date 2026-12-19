/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 9-5 변수 변환과 변분 오토인코더 아이디어 — 분포를 함수로 구겨 넣으면 밀도는 |f′| 로 나뉜다(정규화 흐름). 압축한 잠재 변수에서 새 점 만들기(VAE).
import { h, p, b, em, say, card, lab, slider, toggle, button, readouts, formula, quiz, note, deeper } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt, rng, normalPdf, mean } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { flowF, flowDF, flowInv, flowDensity, det2x2, makeTilted, reconError, pcaAngle, klNormal } from './calc.js';
import { histogram } from '../u8-nlp/calc.js';

export default {
  id: 'vae-flow', title: '변수 변환과 변분 오토인코더 아이디어', emoji: '🔀',
  summary: '쉬운 분포(정규 분포)를 함수로 구겨서 복잡한 분포를 만들고(흐름), 데이터를 작은 잠재 코드로 압축했다 되살려요(VAE).',
  render(root) {
    /* ───── 카드 1: 1차원 변수 변환 ───── */
    let s = 1.0, m = 1.0, a = 1.8, z0 = 0.8, 눈금 = true;
    const sS = slider({ label: '늘이는 정도 s', min: 0.5, max: 2.5, step: 0.05, value: s, fmt: (v) => fmt(v, 2), color: '#4ea8de', onInput: (v) => { s = v; 보정(); 갱신1(); } });
    const sM = slider({ label: '옮기는 정도 m', min: -2, max: 3, step: 0.1, value: m, fmt: (v) => fmt(v, 1), color: '#2ec4a0', onInput: (v) => { m = v; 갱신1(); } });
    const sA = slider({ label: '구부리는 정도 a (tanh)', min: -0.4, max: 3.5, step: 0.05, value: a, fmt: (v) => fmt(v, 2), color: '#ff6f91', onInput: (v) => { a = v; 보정(); 갱신1(); } });
    const sZ = slider({ label: '살펴볼 z 의 위치', min: -2.8, max: 2.8, step: 0.05, value: z0, fmt: (v) => fmt(v, 2), color: '#f6bd16', onInput: (v) => { z0 = v; 갱신1(); } });
    const t눈금 = toggle({ label: '같은 확률 조각(Δz=0.5) 칠하기', value: 눈금, onChange: (v) => { 눈금 = v; 갱신1(); } });
    function 보정() { if (s + a < 0.15) { a = 0.15 - s; sA.set(a, false); } }  // s + a > 0 이어야 뒤집을 수 있다
    const 계기1 = readouts([{ key: 'pz', labelTex: 'p_z(z)', label: '(원래 밀도)', color: 색.sky }, { key: 'df', labelTex: '|f\'(z)|', label: '(늘어난 배율)', color: 색.pink }, { key: 'px', labelTex: 'p_x(x)=p_z/|f\'|', label: '(변환 뒤 밀도)', color: 색.mint }]);
    const 칸1 = h('div'), 칸함수 = h('div');
    const zs = (() => { const r = rng(2); return Array.from({ length: 5000 }, () => r.normal()); })();

    /* ───── 카드 1b: 2차원 선형 ───── */
    const A = [[1.4, 0.6], [0.2, 0.9]];
    const 행렬슬 = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([i, j]) => slider({ label: `A${i + 1}${j + 1}`, min: -2, max: 2, step: 0.1, value: A[i][j], fmt: (v) => fmt(v, 1), color: ['#ff6f91', '#8b7cf6', '#2ec4a0', '#4ea8de'][i * 2 + j], onInput: (v) => { A[i][j] = v; 갱신2(); } }));
    const 계기2 = readouts([{ key: 'det', labelTex: '\\det A', label: '(넓이 배율)', color: 색.pink }, { key: 'dens', label: '밀도는 이만큼 곱해져요 (1/|det|)', color: 색.mint }]);
    const 칸2 = h('div');
    const 점2 = (() => { const r = rng(5); return Array.from({ length: 160 }, () => [r.normal(), r.normal()]); })();

    /* ───── 카드 2: 오토인코더 ───── */
    const 데이터 = makeTilted(80, 35, 1.6, 0.32, 4), 평균점 = [mean(데이터.map((q) => q[0])), mean(데이터.map((q) => q[1]))];
    let θ = -40, σ인코더 = 0.15, β = 0.3, z = 1.0, 생성 = [], 학습 = null;
    const 최적 = (pcaAngle(데이터) * 180) / Math.PI;
    const sθ = slider({ labelTex: '\\theta', label: '인코더 방향(압축하는 직선의 각도)', min: -90, max: 90, step: 1, value: θ, fmt: (v) => v + '°', color: '#8b7cf6', onInput: (v) => { θ = v; 갱신3(); } });
    const sσ = slider({ labelTex: '\\sigma_q', label: '인코더의 잡음(코드를 흐릿하게)', min: 0.02, max: 1, step: 0.01, value: σ인코더, fmt: (v) => fmt(v, 2), color: '#ff8a5c', onInput: (v) => { σ인코더 = v; 갱신3(); } });
    const sβ = slider({ labelTex: '\\beta', label: 'KL 에 얼마나 신경 쓸까', min: 0, max: 1.5, step: 0.05, value: β, fmt: (v) => fmt(v, 2), color: '#f6bd16', onInput: (v) => { β = v; 갱신3(); } });
    const sZ3 = slider({ label: '잠재 코드 z 를 직접 고르기', min: -3, max: 3, step: 0.05, value: z, fmt: (v) => fmt(v, 2), color: '#ff6f91', onInput: (v) => { z = v; 갱신3(); } });
    const 계기3 = readouts([{ key: 'rec', label: '복원 오차(평균 제곱 거리)', color: 색.pink }, { key: 'kl', labelTex: 'KL', label: '(코드가 N(0,1) 과 다른 정도)', color: 색.mint }, { key: 'loss', label: '손실 = 복원 + β·KL', color: 색.lilac }]);
    const 칸3 = h('div'), 칸코드 = h('div');
    const b학습 = button('🚀 오차가 작아지게 스스로 방향 찾기', () => {
      if (학습) { 학습(); 학습 = null; return; }
      학습 = loop((dt) => { const 목표 = 최적, d = 목표 - θ; θ += Math.sign(d) * Math.min(Math.abs(d), 60 * dt + Math.abs(d) * 0.06); sθ.set(θ, false); 갱신3(); if (Math.abs(목표 - θ) < 0.2) { 학습 = null; return false; } });
    }, { kind: 'pink' });
    const b생성 = button('✨ 새 점 만들기(z ~ N(0,1))', () => { const r = rng(Date.now() % 100000), 각 = (θ * Math.PI) / 180, 수직 = [-Math.sin(각), Math.cos(각)], sp = 투영표준편차(), 잔 = Math.sqrt(reconError(데이터, 각)); for (let i = 0; i < 20; i++) { const zz = r.normal(), n1 = r.normal() * 잔; 생성.push([평균점[0] + sp * zz * Math.cos(각) + n1 * 수직[0], 평균점[1] + sp * zz * Math.sin(각) + n1 * 수직[1]]); } 그림3.redraw(); }, { kind: 'mint' });
    const b지움 = button('🧹 지우기', () => { 생성 = []; 그림3.redraw(); }, { kind: 'ghost' });
    function 투영표준편차() { const 각 = (θ * Math.PI) / 180; const ps = 데이터.map(([x, y]) => (x - 평균점[0]) * Math.cos(각) + (y - 평균점[1]) * Math.sin(각)); return Math.sqrt(mean(ps.map((v) => v * v))) || 1e-6; }

    root.append(
      say(p('생성 모델의 큰 고민: ', b('복잡한 분포'), '에서 어떻게 뽑을까요? 두 가지 영리한 방법이 있어요. 하나는 ', em('쉬운 분포(정규 분포)에서 뽑은 값을 함수로 구겨 넣는'), ' 방법 — ', b('변수 변환 / 정규화 흐름'), '. 다른 하나는 데이터를 ', em('작은 숫자 몇 개(잠재 코드)로 압축했다가 되살리는'), ' 방법 — ', b('오토인코더'), '예요.')),
      card({ title: '실험실 1: 분포를 함수로 구겨 넣기 (1차원)', emoji: '🔀', tag: '직접 해 보기' },
        p('파란 종은 z ~ N(0,1) 이에요. 이 z 를 함수 ', b('x = f(z) = s·z + m + a·tanh(z)'), ' 에 넣으면 x 가 나와요. 분홍 곡선이 x 의 밀도예요(막대는 실제로 5000개를 변환해 모은 것 — 곡선과 같죠!).'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sS.el, sM.el, sA.el, sZ.el, t눈금.el), 계기1.el, 칸1, 칸함수)),
      note('idea', p('칠한 조각들은 z 쪽에서 ', b('폭 0.5 로 모두 같고'), ', 그래서 같은 확률(넓이)을 가져요. f 가 가파른 곳에서는 조각이 ', em('옆으로 늘어나서'), ' 같은 넓이를 유지하려면 ', b('키가 낮아져야'), ' 해요. 그래서 밀도가 p_z/|f′| 로 나뉘는 거예요. a 를 올려 보세요 — z=0 근처가 가팔라져서 분홍 봉우리가 납작해지고 양옆으로 어깨가 생겨요.')),
      formula({ title: '수식 해부: 변수 변환 공식',
        tex: String.raw`\textcolor{#8b7cf6}{p_x(x)} = \textcolor{#4ea8de}{p_z\big(f^{-1}(x)\big)}\,\left|\frac{d f^{-1}}{dx}\right| = \frac{\textcolor{#4ea8de}{p_z(z)}}{\textcolor{#ff6f91}{\left|f'(z)\right|}}\Bigg|_{z=f^{-1}(x)},\qquad \text{2차원: } p_x(\mathbf{x}) = \frac{p_z(\mathbf{z})}{\textcolor{#ff6f91}{|\det J_f(\mathbf{z})|}}`,
        read: 'x 의 밀도는 z 의 밀도를 f 의 미분(늘어난 배율)의 절댓값으로 나눈 것. 2차원에서는 야코비 행렬의 행렬식으로 나눈다.',
        legend: [
          { sym: 'p_z(z)', color: '#4ea8de', text: '쉬운 분포(보통 표준 정규) — 뽑기도 쉽고 밀도도 바로 계산된다' },
          { sym: '|f\'(z)|', color: '#ff6f91', text: '늘어난 배율(야코비안) — 작은 구간이 f 를 지나며 몇 배로 늘어나는가. 클수록 밀도는 묽어진다' },
          { sym: '\\det J_f', color: '#f6bd16', text: '2차원 이상의 배율: 부피(넓이)가 늘어난 비율. 2단원의 행렬식!(6단원 선형 변환의 넓이 배율)' },
          { sym: 'f^{-1}', color: '#8b7cf6', text: 'f 의 되돌림 — 뒤집을 수 있어야 해서 f 는 단조(한쪽으로만 증가/감소)여야 한다' },
        ],
        note: '정규화 흐름(normalizing flow)은 이런 뒤집을 수 있는 함수 f 를 여러 겹 쌓고, 데이터의 로그 가능도 ln p_x 를 위 공식으로 정확히 계산해 f 를 학습해요. 학습한 f 로 z 를 변환하면 새 데이터가 생성돼요. (조건: f 가 뒤집히고 야코비안 계산이 쉬워야 해요.)' }),
      card({ title: '실험실 1-2: 2차원에서는 「넓이」가 배율', emoji: '🟦', tag: '행렬' },
        p('2×2 행렬 A 로 파란 점(z, 정규 분포)을 x = A z 로 보내요. 격자가 평행사변형이 되고, 넓이가 |det A| 배가 돼요. 점들은 그만큼 퍼져 밀도는 1/|det A| 배로 묽어져요(행렬식이 음수면 뒤집힘).'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } }, ...행렬슬.map((x) => x.el)), 계기2.el, 칸2)),
      card({ title: '실험실 2: 오토인코더 — 2차원을 1개의 코드로 압축', emoji: '🗜️', tag: '3D 아닌 2D' },
        p('회색 점은 2차원 데이터예요. 인코더는 점을 한 직선에 ', b('정사영'), '해 숫자 하나(코드 z)로 압축하고, 디코더는 그 숫자로 직선 위의 점을 되살려요. 분홍 연결선이 ', b('복원 오차'), '예요. 방향 θ 를 돌려 보세요!'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sθ.el, b학습, sσ.el, sβ.el, sZ3.el, h('div', { class: 'btn-row' }, b생성, b지움)), 계기3.el, 칸3, 칸코드)),
      note('try', p('θ 를 데이터가 길게 퍼진 방향(약 35° 근처)에 맞추면 복원 오차가 가장 작아져요 — 이게 주성분 분석(6단원)이에요. 이제 「잠재 코드 z 를 직접 고르기」로 z 를 움직이면 ', b('디코더가 직선 위의 새 점'), '을 만들어요. 「새 점 만들기」는 z 를 N(0,1) 에서 뽑고 디코더 + 약간의 잡음으로 점을 만들어요 — 이것이 ', b('생성'), '이에요!')),
      formula({ title: '수식 해부: VAE 의 목적 함수(ELBO)',
        tex: String.raw`\mathcal{L} = \underbrace{\textcolor{#ff6f91}{\mathbb{E}_{q(z\mid x)}\big[\ln p(x\mid z)\big]}}_{\text{복원 — 코드에서 데이터를 잘 되살리나}} \;-\; \textcolor{#2ec4a0}{\beta}\;\underbrace{\textcolor{#2ec4a0}{D_{\mathrm{KL}}\big(q(z\mid x)\,\|\,p(z)\big)}}_{\text{코드가 N(0,1) 에 가깝나}},\quad D_{\mathrm{KL}}\!\big(\mathcal N(\mu,\sigma^2)\,\|\,\mathcal N(0,1)\big)=\tfrac12\big(\mu^2+\sigma^2-1-\ln\sigma^2\big)`,
        read: '목적 함수는, 코드로부터 데이터를 복원하는 로그 가능도의 기댓값에서, 코드 분포와 표준 정규 분포의 KL 발산에 베타를 곱한 것을 뺀 것. 정규 분포끼리의 KL 은 닫힌 식으로 계산된다.',
        legend: [
          { sym: 'q(z\\mid x)', color: '#8b7cf6', text: '인코더 — 데이터 x 를 「평균 μ, 퍼짐 σ 인 정규 분포」 코드로. 슬라이더 σ_q 가 이 σ' },
          { sym: '\\mathbb{E}[\\ln p(x\\mid z)]', color: '#ff6f91', text: '복원 항 — 디코더가 z 로 x 를 얼마나 잘 되살리나(위 그림에서는 복원 오차의 음수)' },
          { sym: 'D_{\\mathrm{KL}}', color: '#2ec4a0', text: 'KL 발산 — 두 분포가 다른 정도(같으면 0). 코드를 N(0,1) 근처에 모아야, 나중에 아무 z~N(0,1) 을 뽑아도 그럴듯한 데이터가 나온다' },
          { sym: '\\beta', color: '#2ec4a0', text: '두 목표의 비중. β=1 이 표준 VAE, 더 크면(β-VAE) 코드를 더 정리하는 대신 복원이 흐려짐' },
        ],
        note: '인코더 잡음 σ_q 를 키우면 KL 은 작아지지만(코드가 N(0,1) 에 가까워짐) 복원이 흐려져요. 이 줄다리기가 VAE 의 핵심이에요. 이 식은 「데이터의 로그 가능도의 하한(Evidence Lower Bound)」이라서 이름이 ELBO 예요.' }),
      deeper('VAE 는 왜 「변분」일까? 그리고 흐름과의 차이',
        p('우리가 진짜 키우고 싶은 건 데이터의 로그 가능도 ln p(x) 인데, p(x) = ∫ p(x|z) p(z) dz 는 적분이 안 풀려요(추적 불가능). 그래서 어려운 사후 분포 p(z|x) 대신 계산 쉬운 정규 분포 q(z|x) 로 ', b('근사'), '(변분 근사)하고, 그 근사에서 나오는 하한 ELBO 를 대신 키워요.'),
        p('반대로 위의 흐름은 f 가 뒤집히므로 p(x)를 ', b('정확히'), ' 계산할 수 있어요(추적 가능). 대신 함수 형태에 제약(뒤집힘·야코비안)이 있어요. VAE 는 자유로운 신경망을 쓰되 하한을 키우고, 흐름은 정확한 대신 제약이 있다는 맞바꿈이에요.'),
        p('생성 흐름(복원 → 새로 만든 점)은 위 실험에서 「디코더 + 잡음」으로 구현했어요. 진짜 VAE 의 디코더는 신경망이고 데이터는 이미지 같은 고차원이에요.')),
      quiz('u9-vae', [
        { q: '변수 변환 x = f(z) 로 밀도가 바뀔 때 f 의 기울기 |f′| 가 큰 곳의 p_x 는?', options: ['작아진다(옆으로 늘어나 묽어진다)', '커진다', '변하지 않는다', '0 이 된다'], answer: 0, explain: 'p_x = p_z / |f′|. 같은 확률이 더 넓게 퍼지니 밀도가 낮아요.' },
        { q: '행렬 A 로 2차원 점들을 변환하면 넓이는 몇 배가 될까요?', options: ['|det A| 배', 'A 의 대각 합 배', '항상 1 배', 'A 의 원소 최댓값 배'], answer: 0, explain: '행렬식의 절댓값이 넓이(부피) 배율이에요.' },
        { q: 'VAE 에서 KL 항이 하는 일은?', options: ['잠재 코드의 분포를 N(0,1) 근처로 모아 새 z 를 뽑아도 그럴듯하게 만든다', '복원 오차를 0 으로 만든다', '데이터를 늘린다', '인코더를 지운다'], answer: 0, explain: 'z 를 표준 정규에서 뽑아 디코더에 넣어 생성할 수 있도록 코드 공간을 정돈해요.' },
      ]),
    );

    // 그림 1: 밀도
    const 그림1 = plot(칸1, { height: 300, xmin: -6, xmax: 8, ymin: 0, ymax: 0.6, xlabel: 'x (또는 z)', ylabel: '밀도' });
    그림1.render = () => {
      const lo = flowF(-3.6, s, m, a), hi = flowF(3.6, s, m, a), 폭 = hi - lo, L = Math.min(lo, -3.6) - 0.3, H = Math.max(hi, 3.6) + 0.3;
      const px = (x) => flowDensity(x, s, m, a), 상한 = Math.max(0.45, ...Array.from({ length: 80 }, (_, i) => px(lo + (폭 * i) / 79))) * 1.12;
      그림1.setRange({ xmin: L, xmax: H, ymin: 0, ymax: 상한 }); 그림1.clear(); 그림1.axes();
      const bins = 60, w = (H - L) / bins, xsv = zs.map((q) => flowF(q, s, m, a)), c = histogram(xsv, bins, L, H);
      그림1.bars(c.map((_, i) => L + w * (i + 0.5)), c.map((v) => v / (xsv.length * w)), w, { color: '#d9d2ea', alpha: 0.7 });
      if (눈금) for (let k = -6; k < 6; k++) {
        const za = k * 0.5, zb = za + 0.5, col = k % 2 ? '#ffe0a8' : '#ffc4d3';
        그림1.area((z) => normalPdf(z), za, zb, { color: col, alpha: 0.75 });
        const xa = flowF(za, s, m, a), xb = flowF(zb, s, m, a); 그림1.area((x) => px(x), xa, xb, { color: col, alpha: 0.75 });
      }
      그림1.fn(normalPdf, { color: 색.sky, width: 3 }); 그림1.fn(px, { color: 색.pink, width: 4, n: 500 });
      const x0 = flowF(z0, s, m, a); 그림1.seg(z0, 0, z0, normalPdf(z0), { color: '#f6bd16', width: 3, dash: [5, 4] }); 그림1.seg(x0, 0, x0, px(x0), { color: '#f6bd16', width: 3, dash: [5, 4] });
      그림1.points([[z0, normalPdf(z0)], [x0, px(x0)]], { color: '#f6bd16', r: 7 });
      그림1.text(L + (H - L) * 0.12, 상한 * 0.93, '파랑: z 의 밀도   분홍: x = f(z) 의 밀도', { size: 13, color: '#5a5278', align: 'left' });
      계기1.set('pz', fmt(normalPdf(z0), 3)); 계기1.set('df', fmt(flowDF(z0, s, a), 3)); 계기1.set('px', fmt(px(x0), 3));
    };
    const 함수그림 = plot(칸함수, { height: 250, xmin: -3.5, xmax: 3.5, ymin: -6, ymax: 8, xlabel: 'z', ylabel: 'x = f(z)' });
    함수그림.render = () => {
      const lo = flowF(-3.5, s, m, a), hi = flowF(3.5, s, m, a); 함수그림.setRange({ xmin: -3.5, xmax: 3.5, ymin: Math.min(lo, -3.5) - 0.5, ymax: Math.max(hi, 3.5) + 0.5 }); 함수그림.clear(); 함수그림.axes();
      함수그림.fn((z) => z, { color: '#c9c2dd', width: 2, dash: [5, 5] }); 함수그림.fn((z) => flowF(z, s, m, a), { color: 색.pink, width: 4 });
      const x0 = flowF(z0, s, m, a), d = flowDF(z0, s, a); 함수그림.seg(z0 - 1, x0 - d, z0 + 1, x0 + d, { color: '#f6bd16', width: 3 }); 함수그림.points([[z0, x0]], { color: '#f6bd16', r: 7 });
      함수그림.text(-3.3, 함수그림.o.ymax * 0.85, '분홍: f(z)   노랑 접선의 기울기 = |f′(z)|   점선: x = z', { size: 12, align: 'left', color: '#5a5278' });
    };
    function 갱신1() { 그림1.redraw(); 함수그림.redraw(); }

    // 그림 2: 2차원 선형
    const 그림2 = plot(칸2, { height: 340, xmin: -6, xmax: 6, ymin: -5, ymax: 5, equal: true, pad: { l: 14, r: 14, t: 10, b: 14 } });
    그림2.render = () => {
      그림2.clear(); 그림2.axes({ grid: true, xticks: false, yticks: false });
      const T = ([x, y]) => [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y];
      for (let k = -3; k <= 3; k++) { 그림2.seg(k, -3, k, 3, { color: '#c8dff2', width: 1 }); 그림2.seg(-3, k, 3, k, { color: '#c8dff2', width: 1 }); const a1 = T([k, -3]), a2 = T([k, 3]), b1 = T([-3, k]), b2 = T([3, k]); 그림2.seg(a1[0], a1[1], a2[0], a2[1], { color: '#f4b5c6', width: 1.4 }); 그림2.seg(b1[0], b1[1], b2[0], b2[1], { color: '#f4b5c6', width: 1.4 }); }
      const 단위 = [[0, 0], [1, 0], [1, 1], [0, 1]], 변 = 단위.map(T);
      그림2.poly(단위, { fill: 색.sky, alpha: 0.5, stroke: '#2b7fb8', width: 2.5 }); 그림2.poly(변, { fill: 색.pink, alpha: 0.4, stroke: '#d6406a', width: 2.5 });
      그림2.points(점2, { color: '#7db8e0', r: 3, stroke: false, alpha: 0.8 }); 그림2.points(점2.map(T), { color: '#ff8fab', r: 3, stroke: false, alpha: 0.8 });
      const d = det2x2(A); 계기2.set('det', fmt(d, 2)); 계기2.set('dens', Math.abs(d) < 0.05 ? '무한대(납작해짐)' : fmt(1 / Math.abs(d), 2) + ' 배');
      그림2.text(-5.8, 4.4, '파랑: 처음(단위 정사각형·점들)   분홍: A 로 보낸 뒤', { size: 12, align: 'left', color: '#5a5278' });
    };
    function 갱신2() { 그림2.redraw(); }

    // 그림 3: 오토인코더
    const 그림3 = plot(칸3, { height: 360, xmin: -5, xmax: 5, ymin: -4, ymax: 4, equal: true, pad: { l: 14, r: 14, t: 10, b: 14 } });
    그림3.render = () => {
      const 각 = (θ * Math.PI) / 180, c = Math.cos(각), sn = Math.sin(각), sp = 투영표준편차();
      그림3.clear(); 그림3.axes({ xticks: false, yticks: false });
      그림3.seg(평균점[0] - 8 * c, 평균점[1] - 8 * sn, 평균점[0] + 8 * c, 평균점[1] + 8 * sn, { color: '#8b7cf6', width: 3 });
      데이터.forEach(([x, y]) => { const t = (x - 평균점[0]) * c + (y - 평균점[1]) * sn, rx = 평균점[0] + t * c, ry = 평균점[1] + t * sn; 그림3.seg(x, y, rx, ry, { color: '#ffb3c6', width: 1.6 }); });
      그림3.points(데이터, { color: '#8e86ab', r: 4, stroke: '#fff' });
      그림3.points(데이터.map(([x, y]) => { const t = (x - 평균점[0]) * c + (y - 평균점[1]) * sn; return [평균점[0] + t * c, 평균점[1] + t * sn]; }), { color: '#ff6f91', r: 3.5, stroke: false });
      그림3.points(생성, { color: '#f6bd16', r: 5, stroke: '#fff' });
      const zx = 평균점[0] + sp * z * c, zy = 평균점[1] + sp * z * sn; 그림3.points([[zx, zy]], { color: '#fff', r: 9, stroke: '#d6406a', strokeWidth: 4 }); 그림3.text(zx, zy + 0.5, 'z=' + fmt(z, 1), { size: 13, bold: true, color: '#d6406a' });
      그림3.text(-4.8, 3.5, '회색: 데이터   분홍 점·선: 복원과 오차   보라 직선: 코드가 놓이는 곳   노랑: 생성한 점', { size: 12, align: 'left', color: '#5a5278' });
    };
    const 그림코드 = plot(칸코드, { height: 190, xmin: -4, xmax: 4, ymin: 0, ymax: 0.6, xlabel: '코드 z (표준화)', ylabel: '밀도' });
    그림코드.render = () => {
      const 각 = (θ * Math.PI) / 180, sp = 투영표준편차(), 코드 = 데이터.map(([x, y]) => ((x - 평균점[0]) * Math.cos(각) + (y - 평균점[1]) * Math.sin(각)) / sp);
      const bins = 24, lo = -4, hi = 4, w = (hi - lo) / bins, cn = histogram(코드, bins, lo, hi); 그림코드.setRange({ xmin: lo, xmax: hi, ymin: 0, ymax: 0.7 }); 그림코드.clear(); 그림코드.axes();
      그림코드.bars(cn.map((_, i) => lo + w * (i + 0.5)), cn.map((v) => v / (코드.length * w)), w, { color: 색.lilac });
      그림코드.fn(normalPdf, { color: 색.mint, width: 3, dash: [6, 4] }); 그림코드.text(-3.8, 0.62, '보라 막대: 데이터의 코드   초록 점선: 목표 N(0,1)', { size: 12, align: 'left', color: '#5a5278' });
    };
    function 갱신3() {
      const 각 = (θ * Math.PI) / 180, sp = 투영표준편차(), rec = reconError(데이터, 각) + sp * sp * σ인코더 * σ인코더;
      const 코드 = 데이터.map(([x, y]) => ((x - 평균점[0]) * Math.cos(각) + (y - 평균점[1]) * Math.sin(각)) / sp), kl = mean(코드.map((c) => klNormal(c, σ인코더)));
      계기3.set('rec', fmt(rec, 3)); 계기3.set('kl', fmt(kl, 3)); 계기3.set('loss', fmt(rec + β * kl, 3)); 그림3.redraw(); 그림코드.redraw();
    }
    갱신1(); 갱신2(); 갱신3();
  },
};
