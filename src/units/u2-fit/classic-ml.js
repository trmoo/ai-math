/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 2-5 유명한 머신러닝 방법과 앙상블 — KNN · 결정 트리 · 랜덤 포레스트가 평면을 어떻게 나누는지 직접 본다.
import { h, p, b, em, say, card, lab, slider, readouts, formula, quiz, note, deeper, button, toggle } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt } from '../../lib/math.js';
import { knn, buildTree, predictTree, treeSplits, countLeaves, buildForest, predictForest } from './calc.js';

/** 반달 두 개가 맞물린 데이터(선으로는 못 가르는 모양) */
function 반달(seed, n, 잡음 = 0.34) {
  const r = rng(seed), P = [], L = [];
  for (let i = 0; i < n; i++) {
    const c = i % 2, t = r.rand() * Math.PI;
    P.push([(c ? 0.9 - 1.8 * Math.cos(t) : -0.9 + 1.8 * Math.cos(t)) + r.normal(0, 잡음), (c ? 0.6 - 1.5 * Math.sin(t) : -0.6 + 1.5 * Math.sin(t)) + r.normal(0, 잡음)]);
    L.push(c);
  }
  return { P, L };
}
const 칠 = (v) => `rgba(${Math.round(78 + 177 * v)},${Math.round(168 - 57 * v)},${Math.round(222 - 77 * v)},0.42)`;   // 0=하늘 1=분홍
const 정확도 = (f, P, L) => P.filter((q, i) => (f(q)[1] >= 0.5 ? 1 : 0) === L[i]).length / P.length;

export default {
  id: 'classic-ml', title: '유명한 머신러닝 방법과 앙상블', emoji: '🌳',
  summary: '이웃에게 물어보는 KNN, 질문을 이어 가는 결정 트리, 트리 여러 그루의 투표(앙상블).',
  render(root) {
    let 시드 = 5, { P, L } = 반달(시드, 70), 시험 = 반달(시드 + 1000, 200);
    const 새데이터 = () => { 시드++; ({ P, L } = 반달(시드, 70)); 시험 = 반달(시드 + 1000, 200); 질의 = [0, 0]; 전부(); };
    let 질의 = [0.2, 0.1];

    /* KNN */
    let k = 5;
    const sK = slider({ label: '이웃 수 k', labelTex: 'k', min: 1, max: 31, step: 1, value: k, fmt: (v) => v, color: '#ff6f91', onInput: (v) => { k = v; 그림K.redraw(); } });
    const 계기K = readouts([{ key: 'vote', label: '질의점 이웃 득표(하늘 : 분홍)', color: 색.pink }, { key: 'pred', label: '예측', color: 색.mint }, { key: 'acc', label: '시험 정확도', color: 색.sky }]);
    const 칸K = h('div');
    /* 트리 */
    let 깊이 = 3;
    const sD = slider({ label: '트리 깊이(질문의 층 수)', min: 0, max: 8, step: 1, value: 깊이, fmt: (v) => v, color: '#2ec4a0', onInput: (v) => { 깊이 = v; 그림T.redraw(); } });
    const 계기T = readouts([{ key: 'leaf', label: '잎(최종 칸) 수', color: 색.mint }, { key: 'tr', label: '훈련 정확도', color: 색.sky }, { key: 'te', label: '시험 정확도', color: 색.pink }, { key: 'root', label: '첫 질문', color: 색.lilac }]);
    const 칸T = h('div');
    /* 숲 */
    let 그루 = 15, 숲깊이 = 4, 부트 = true, 숲시드 = 1;
    const sN = slider({ label: '트리 수', min: 1, max: 61, step: 2, value: 그루, fmt: (v) => v, color: '#8b7cf6', onInput: (v) => { 그루 = v; 그림F.redraw(); } });
    const sFD = slider({ label: '각 트리의 깊이', min: 1, max: 8, step: 1, value: 숲깊이, fmt: (v) => v, color: '#2ec4a0', onInput: (v) => { 숲깊이 = v; 그림F.redraw(); } });
    const t부트 = toggle({ label: '부트스트랩(복원 추출)으로 트리마다 다른 데이터', value: true, onChange: (v) => { 부트 = v; 그림F.redraw(); } });
    const 계기F = readouts([{ key: 'tt', label: '트리 한 그루 시험 정확도', color: 색.sky }, { key: 'ft', label: '숲 시험 정확도', color: 색.pink }, { key: 'fr', label: '숲 훈련 정확도', color: 색.mint }]);
    const 칸F = h('div');

    root.append(
      say(p('2D 평면에 두 종류의 점(하늘 · 분홍)이 반달 모양으로 맞물려 있어요. ', b('직선 하나'), '로는 못 가르죠! 로지스틱 회귀의 한계예요. 그래서 오래전부터 쓰여 온 세 방법을 비교해 봐요.'),
        p('이 레슨의 점은 모두 컴퓨터가 지어낸 ', em('가상 데이터'), '예요. ', button('🎲 새 데이터', 새데이터, { kind: 'ghost' }))),
      card({ title: '방법 1: KNN — 가장 가까운 k 명에게 물어보기', emoji: '🏘️', tag: '눌러서 질의' },
        p('새 점이 오면 ', b('가까운 이웃 k 개'), '를 찾아 다수결로 정해요. 학습이라는 과정 없이 데이터를 그대로 기억해 두는 ', b('게으른 학습'), '이에요. 그림을 눌러 질의점(검정 ★)을 옮겨 보세요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sK.el), 계기K.el, 칸K)),
      note('try', p('k = 1 이면 경계가 점 하나하나에 끌려 ', b('구불구불'), '(과적합), k 가 너무 크면 ', b('뭉툭'), '(과소적합)해져요. 시험 정확도가 가장 높은 k 를 찾아 보세요.')),
      formula({ title: '수식 해부: KNN 의 거리와 투표',
        tex: String.raw`d(\mathbf{x},\mathbf{x}_i)=\sqrt{\textcolor{#ff6f91}{(x_1-x_{i1})^2}+\textcolor{#4ea8de}{(x_2-x_{i2})^2}}, \qquad \hat{y} = \operatorname*{arg\,max}_{c}\ \textcolor{#8b7cf6}{\sum_{i\in N_k(\mathbf{x})}} \mathbb{1}[y_i = c]`,
        read: '거리는 각 좌표 차이의 제곱을 더해 루트. 예측은 이웃 집합 N_k 안에서 클래스 c 표의 합이 가장 큰 c.',
        legend: [
          { sym: 'd', color: '#3a3550', text: '유클리드 거리 — 피타고라스 정리 그대로' },
          { sym: 'N_k(\\mathbf{x})', color: '#8b7cf6', text: '질의점에서 가장 가까운 k 개 점의 집합' },
          { sym: '\\mathbb{1}[y_i=c]', color: '#2ec4a0', text: 'i 번째 이웃이 클래스 c 면 1 (한 표)' },
        ],
        note: '⚠ 특징들의 단위가 다르면(키 cm 와 몸무게 kg 처럼) 거리 계산이 한쪽에 쏠려요. 그래서 KNN 전에는 보통 값의 범위를 맞추는 스케일링을 해요.' }),
      card({ title: '방법 2: 결정 트리 — 스무고개처럼 질문 이어 가기', emoji: '🌳', tag: '매개변수 조절' },
        p('「x₁ 이 0.1 보다 작은가?」 같은 ', b('예/아니오 질문'), '으로 평면을 직사각형 칸으로 나눠요. 질문은 ', b('지니 불순도'), '를 가장 많이 줄이는 것으로 골라요. 깊이를 늘릴수록 칸이 잘게 쪼개져요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sD.el), 계기T.el, 칸T)),
      note('warn', p('깊이를 끝까지 올리면 훈련 정확도는 100% 가 되지만 시험 정확도는 오히려 떨어질 수 있어요. 외워 버린 거예요(과적합).')),
      formula({ title: '수식 해부: 지니 불순도와 정보 이득',
        tex: String.raw`G=1-\textcolor{#ff6f91}{\sum_{c}} \textcolor{#4ea8de}{p_c}^{\,2}, \qquad \text{이득}= G_{\text{부모}} - \Bigl(\textcolor{#2ec4a0}{\tfrac{n_L}{n}}G_L+\textcolor{#8b7cf6}{\tfrac{n_R}{n}}G_R\Bigr)`,
        read: '지니는 1 빼기 각 클래스 비율의 제곱의 합. 이득은 부모의 불순도에서 쪼갠 뒤 두 칸의 불순도(크기로 가중평균)를 뺀 값.',
        legend: [
          { sym: 'p_c', color: '#4ea8de', text: '그 칸 안에서 클래스 c 의 비율. 한 종류만 있으면 p=1 → G=0(순수)' },
          { sym: 'G', color: '#ff6f91', text: '섞인 정도. 두 클래스가 반반이면 최대 0.5, 순수하면 0' },
          { sym: 'n_L/n,\\ n_R/n', color: '#2ec4a0', text: '왼쪽·오른쪽 칸에 들어간 점의 비율 — 큰 칸의 불순도에 더 큰 무게' },
        ],
        note: '트리는 모든 특징·모든 자를 위치를 훑어 「이득」이 가장 큰 질문을 고르고, 같은 일을 각 칸 안에서 되풀이해요(재귀).' }),
      card({ title: '방법 3: 앙상블(랜덤 포레스트) — 여러 트리의 투표', emoji: '🌲🌲', tag: '시뮬레이션' },
        p('트리 한 그루는 데이터가 조금만 바뀌어도 모양이 확 변해요(불안정). 그래서 ', b('데이터를 조금씩 다르게 뽑아'), '(부트스트랩) 트리를 여러 그루 키우고 ', b('다수결(평균)'), '로 정해요. 개별 오차가 서로 상쇄돼 경계가 ', b('부드럽고 안정적'), '이 돼요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sN.el, sFD.el, t부트.el, button('🎲 숲 다시 심기', () => { 숲시드++; 그림F.redraw(); }, { kind: 'mint' })), 계기F.el, 칸F)),
      note('idea', p('배경색이 진할수록 「트리들의 표가 한쪽으로 몰렸다」는 뜻이고 옅을수록 의견이 갈렸다는 뜻이에요. 트리를 1 → 61 그루로 늘리며 시험 정확도(처음 보는 점 200개)를 비교해 보세요. 깊은 트리 한 그루보다 숲이 보통 더 좋아요.')),
      formula({ title: '수식 해부: 앙상블의 평균',
        tex: String.raw`\hat{p}(c\mid\mathbf{x}) = \textcolor{#8b7cf6}{\frac{1}{B}}\sum_{b=1}^{\textcolor{#8b7cf6}{B}} \textcolor{#4ea8de}{p_b}(c\mid\mathbf{x}), \qquad \operatorname{Var}\!\Bigl(\overline{X}\Bigr)=\frac{\textcolor{#ff6f91}{\sigma^2}}{\textcolor{#8b7cf6}{B}}\ (\text{서로 독립일 때})`,
        read: '숲의 확률은 B 그루의 확률의 평균. 서로 독립인 B 개를 평균 내면 분산이 B 분의 시그마 제곱으로 줄어든다.',
        legend: [
          { sym: 'B', color: '#8b7cf6', text: '트리의 수' },
          { sym: 'p_b', color: '#4ea8de', text: 'b 번째 트리가 낸 클래스 확률' },
          { sym: '\\sigma^2/B', color: '#ff6f91', text: '트리의 흔들림(분산)이 B 배로 줄어드는 이유 — 단, 트리들이 서로 달라야(독립에 가까워야) 효과가 커요' },
        ],
        note: '트리마다 데이터(부트스트랩)와 질문 축을 무작위로 달리하는 이유가 「서로 다른 트리를 만들려고」예요. 모두 똑같은 트리라면 100 그루여도 한 그루와 같아요.' }),
      deeper('배깅 · 부스팅 — 앙상블의 두 갈래',
        p(b('배깅'), '(랜덤 포레스트): 트리를 ', em('병렬로'), ' 따로따로 키워 평균 — 분산을 줄여요.'),
        p(b('부스팅'), '(그레이디언트 부스팅 등): 트리를 ', em('차례로'), ' 키우되 앞 트리가 틀린 곳에 집중 — 편향을 줄여요. 표 형태 데이터에서는 지금도 최고 성능을 내는 경우가 많아요.')),
      quiz('u2-classic', [
        { q: 'KNN 에서 k = 1 일 때 가장 걱정되는 것은?', options: ['경계가 들쭉날쭉해지는 과적합', '계산이 불가능', '항상 틀린다', '확률이 음수가 된다'], answer: 0, explain: '가장 가까운 점 하나에 휘둘려 잡음(이상한 점)까지 따라가요.' },
        { q: '지니 불순도가 0 인 칸은?', options: ['한 종류의 점만 있는 칸', '두 종류가 반반인 칸', '점이 없는 칸 때문에 정의 불가', '가장 큰 칸'], answer: 0, explain: 'G = 1 − Σp² 에서 p = 1 이면 0 이에요.' },
        { q: '랜덤 포레스트가 한 그루 트리보다 보통 안정적인 이유는?', options: ['서로 다른 트리들의 오차가 평균에서 상쇄되므로', '트리가 하나라서', '계산량이 줄어서', '데이터를 외워서'], answer: 0, explain: '분산이 줄어드는 효과(앙상블)예요.' },
        { q: '결정 트리가 만드는 경계의 모양은?', options: ['축에 평행한 직선들(직사각형 칸)', '매끄러운 원', '대각선 하나', '점'], answer: 0, explain: '질문이 「x₁ ≤ 값」 꼴이라 좌표축에 평행한 선만 그려요.' },
      ]),
    );

    /* ── KNN 그림 ── */
    const 그림K = plot(칸K, { height: 400, xmin: -3, xmax: 3, ymin: -2.6, ymax: 2.6, xlabel: 'x₁', ylabel: 'x₂', equal: true });
    그림K.render = () => {
      그림K.clear();
      const N = 36, M = [];
      for (let i = 0; i < N; i++) { const row = [], y = 2.6 - (5.2 * (i + 0.5)) / N; for (let j = 0; j < N; j++) row.push(knn(P, L, [-3 + (6 * (j + 0.5)) / N, y], k, 2).probs[1]); M.push(row); }
      그림K.heat(M, { x0: -3, x1: 3, y0: -2.6, y1: 2.6, map: 칠 }); 그림K.axes({ grid: false });
      const r = knn(P, L, 질의, k, 2);
      r.idx.forEach((i) => 그림K.seg(질의[0], 질의[1], P[i][0], P[i][1], { color: 색.ink, width: 1.4, dash: [4, 3] }));
      그림K.points(P.map(([x, y], i) => ({ x, y, color: L[i] ? 색.pink : 색.sky, r: r.idx.includes(i) ? 8 : 5 })));
      그림K.points([질의], { color: '#3a3550', r: 9 }); 그림K.text(질의[0], 질의[1] + 0.28, '★ 질의', { bold: true, size: 12 });
      const v1 = Math.round(r.probs[1] * r.idx.length);
      계기K.set('vote', `${r.idx.length - v1} : ${v1}`); 계기K.set('pred', v1 * 2 > r.idx.length ? '분홍' : v1 * 2 < r.idx.length ? '하늘' : '동점');
      계기K.set('acc', Math.round(정확도((q) => knn(P, L, q, k, 2).probs, 시험.P, 시험.L) * 100) + '%');
    };
    그림K.onPointer({ down(x, y) { 질의 = [x, y]; 그림K.redraw(); }, move(x, y, e, 누름) { if (누름) { 질의 = [x, y]; 그림K.redraw(); } } });

    /* ── 트리 그림 ── */
    const 그림T = plot(칸T, { height: 400, xmin: -3, xmax: 3, ymin: -2.6, ymax: 2.6, xlabel: 'x₁', ylabel: 'x₂', equal: true });
    그림T.render = () => {
      const 트리 = buildTree(P, L, 2, { maxDepth: 깊이 });
      그림T.clear();
      const N = 40, M = [];
      for (let i = 0; i < N; i++) { const row = [], y = 2.6 - (5.2 * (i + 0.5)) / N; for (let j = 0; j < N; j++) row.push(predictTree(트리, [-3 + (6 * (j + 0.5)) / N, y])[1]); M.push(row); }
      그림T.heat(M, { x0: -3, x1: 3, y0: -2.6, y1: 2.6, map: 칠 }); 그림T.axes({ grid: false });
      for (const s of treeSplits(트리, { x0: -3, x1: 3, y0: -2.6, y1: 2.6 })) {
        const w = Math.max(1.2, 4.5 - s.depth * 0.8);
        if (s.feat === 0) 그림T.seg(s.thr, s.y0, s.thr, s.y1, { color: 색.ink, width: w }); else 그림T.seg(s.x0, s.thr, s.x1, s.thr, { color: 색.ink, width: w });
      }
      그림T.points(P.map(([x, y], i) => ({ x, y, color: L[i] ? 색.pink : 색.sky, r: 5 })));
      const f = (q) => predictTree(트리, q);
      계기T.set('leaf', countLeaves(트리)); 계기T.set('tr', Math.round(정확도(f, P, L) * 100) + '%'); 계기T.set('te', Math.round(정확도(f, 시험.P, 시험.L) * 100) + '%');
      계기T.set('root', 트리.left ? `x${트리.feat + 1} ≤ ${fmt(트리.thr, 2)}  (지니 ${fmt(트리.gini, 2)})` : '질문 없음');
    };

    /* ── 숲 그림 ── */
    const 그림F = plot(칸F, { height: 400, xmin: -3, xmax: 3, ymin: -2.6, ymax: 2.6, xlabel: 'x₁', ylabel: 'x₂', equal: true });
    그림F.render = () => {
      const 숲 = buildForest(P, L, 2, 그루, { maxDepth: 숲깊이, mtry: 1, seed: 숲시드 * 97 + 시드, bootstrap: 부트 });
      const 한그루 = buildTree(P, L, 2, { maxDepth: 숲깊이 });
      그림F.clear();
      const N = 36, M = [];
      for (let i = 0; i < N; i++) { const row = [], y = 2.6 - (5.2 * (i + 0.5)) / N; for (let j = 0; j < N; j++) row.push(predictForest(숲, [-3 + (6 * (j + 0.5)) / N, y], 2)[1]); M.push(row); }
      그림F.heat(M, { x0: -3, x1: 3, y0: -2.6, y1: 2.6, map: 칠 }); 그림F.axes({ grid: false });
      그림F.points(P.map(([x, y], i) => ({ x, y, color: L[i] ? 색.pink : 색.sky, r: 5 })));
      const pf = (q) => predictForest(숲, q, 2);
      계기F.set('tt', Math.round(정확도((q) => predictTree(한그루, q), 시험.P, 시험.L) * 100) + '%');
      계기F.set('ft', Math.round(정확도(pf, 시험.P, 시험.L) * 100) + '%'); 계기F.set('fr', Math.round(정확도(pf, P, L) * 100) + '%');
    };
    function 전부() { 그림K.redraw(); 그림T.redraw(); 그림F.redraw(); }
  },
};
