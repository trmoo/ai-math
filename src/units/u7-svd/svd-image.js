/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 7-4 사진 압축 — 64×64 그림을 특이값 몇 개만으로 다시 그리고(낮은 계수 근사), 저장량·오차·층(1계수 행렬)을 본다. 랜덤 SVD 도 맛보기.
import { h, p, b, em, say, card, lab, slider, segmented, toggle, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색, grayMap, divergingMap } from '../../lib/plot.js';
import { rng, fmt, svd, lowRank, matmul } from '../../lib/math.js';
import { makeImage } from '../u6-cnn/calc.js';
import { storageRatio, tailEnergy, energyRatio, svdLayer, randomizedSvd } from './calc.js';
import { heatCanvas } from '../u6-cnn/view.js';

const N = 64;
const 그림목록 = [['house', '🏠 집 풍경'], ['face', '😊 얼굴'], ['noisy', '🏠 잡음 낀 집'], ['random', '🎲 무작위 무늬']];
function 만들기(kind) {
  if (kind === 'noisy') { const r = rng(9); return makeImage(N, 'house').map((row) => row.map((v) => Math.max(0, Math.min(1, v + r.normal(0, 0.08))))); }
  if (kind === 'random') { const r = rng(3); return Array.from({ length: N }, () => Array.from({ length: N }, () => r.rand())); }
  return makeImage(N, kind);
}

export default {
  id: 'svd-image', title: '사진 압축: 특이값 몇 개면 충분할까', emoji: '🗜️',
  summary: '사진도 행렬이에요. 특이값 큰 것 몇 개만 남기고 나머지를 버려도 그림이 거의 그대로예요 — 압축의 원리!',
  render(root) {
    const 캐시 = {};
    let 종류 = 'house', k = 8, 로그 = false;
    const 자료 = () => (캐시[종류] ||= (() => { const A = 만들기(종류); return { A, d: svd(A) }; })());

    const 원본칸 = heatCanvas({ width: 260, label: '원본 64×64' }), 복원칸 = heatCanvas({ width: 260, label: '' }), 오차칸 = heatCanvas({ width: 260, label: '오차(원본 − 복원)' });
    const 복원제목 = h('div', { style: { fontSize: '13px', fontWeight: 700, color: '#6a4c93', textAlign: 'center', marginTop: '4px' } });
    복원칸.el.append(복원제목);
    const 그래프칸 = h('div'), 층칸 = h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap' } });
    const 계기 = readouts([{ key: 'ratio', label: '저장해야 할 숫자', color: 색.pink }, { key: 'energy', label: '남긴 정보(에너지)', color: 색.mint }, { key: 'err', label: '복원 오차(RMS)', color: 색.coral }, { key: 'pred', label: '버린 특이값으로 계산한 오차', color: 색.lilac }]);

    const s그림 = segmented({ label: '그림', options: 그림목록.map(([v, l]) => ({ value: v, label: l })), value: 종류, onChange: (v) => { 종류 = v; 그리기(); } });
    const sK = slider({ label: '남기는 특이값 개수 k', min: 1, max: N, step: 1, value: k, fmt: (v) => v + '개', color: 색.pink, onInput: (v) => { k = v; 그리기(); } });
    const 빠른 = h('div', { class: 'btn-row' }, [1, 3, 5, 10, 20, 40, 64].map((v) => button('k = ' + v, () => { k = v; sK.set(v, false); 그리기(); }, { kind: 'ghost' })));
    const t로그 = toggle({ label: '특이값 그래프를 로그 눈금으로', value: false, onChange: (v) => { 로그 = v; 그리기(); } });

    // 랜덤 SVD 맛보기
    const 랜덤결과 = h('div', { style: { fontSize: '14.5px', fontWeight: 600, lineHeight: 1.8 } }, '버튼을 눌러 보세요.');
    const 랜덤단추 = button('🎲 240×160 행렬에서 정확한 SVD vs 랜덤 SVD 겨루기', () => {
      const r = rng(5), m = 240, n = 160, L = Array.from({ length: m }, () => Array.from({ length: 5 }, () => r.normal())), R = Array.from({ length: 5 }, (_, q) => Array.from({ length: n }, () => r.normal() * (5 - q)));
      const A = matmul(L, R).map((row) => row.map((v) => v + r.normal(0, 0.3)));
      let t0 = performance.now(); const 정확 = svd(A).S.slice(0, 5), 시간1 = performance.now() - t0;
      t0 = performance.now(); const 랜덤 = randomizedSvd(A, 5, { seed: 2 }).S, 시간2 = performance.now() - t0;
      fill(랜덤결과, h('div', {}, `정확한 SVD: ${fmt(시간1, 0)} ms → σ₁~σ₅ = ${정확.map((v) => fmt(v, 2)).join(', ')}`), h('div', {}, `랜덤 SVD: ${fmt(시간2, 0)} ms → σ₁~σ₅ = ${랜덤.map((v) => fmt(v, 2)).join(', ')}`), h('div', { style: { color: '#6a4c93' } }, `속도 ${fmt(시간1 / Math.max(시간2, 0.1), 1)} 배 빠른데 값은 거의 같아요(최대 상대 오차 ${fmt(Math.max(...정확.map((v, i) => Math.abs(v - 랜덤[i]) / v)) * 100, 2)}%).`));
    }, { kind: 'mint' });

    root.append(
      say(p('🗜️ 사진은 숫자표(행렬)예요. 특이값 분해로 이 표를 ', b('중요한 순서대로 1계수 층'), '으로 쪼갰다고 해요. 앞의 층 몇 장만 겹쳐도 사진이 거의 그대로라면, 나머지 층은 저장하지 않아도 되겠죠?'),
        p('슬라이더로 ', em('k'), '(남기는 층 수)를 바꿔 보세요. 얼굴은 k = 5~10 만으로도 알아보겠고, 무작위 무늬는 아무리 늘려도 안 좋아져요 — 압축은 ', b('규칙이 있는 자료'), '에서만 통해요.')),
      card({ title: '실험실: 층을 k 장만 쌓기', emoji: '🔬', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s그림.el, sK.el, 빠른, t로그.el), 계기.el,
          h('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-start' } }, 원본칸.el, 복원칸.el, 오차칸.el))),
      card({ title: '특이값 그래프: 어디까지가 「중요한 층」일까', emoji: '📊', tag: '관찰' }, 그래프칸,
        note('idea', p('막대가 낮아지는 곳이 「더 이상 중요하지 않은 층」이에요. 분홍 막대(남긴 층)가 전체 높이를 거의 다 차지하면 k 를 더 늘릴 필요가 없어요. 「로그 눈금」으로 보면 아주 작은 특이값까지 보여요.'))),
      card({ title: '맨 앞 층 다섯 장 (σᵢ uᵢ vᵢᵀ)', emoji: '🥞', tag: '1계수 층' },
        p('첫 층은 그림의 「큰 덩어리 밝기 분포」, 다음 층들은 점점 세밀한 줄무늬를 더해요. 분홍/파랑은 층이 더하는(+) / 빼는(−) 밝기예요. 모든 층이 가로줄·세로줄 무늬(1계수)라서 곱하면 격자 무늬처럼 보여요.'), 층칸),
      formula({ title: '수식 해부: 낮은 계수 근사와 저장량',
        tex: String.raw`\textcolor{#ff6f91}{A_k} = \sum_{i=1}^{\textcolor{#8b7cf6}{k}} \textcolor{#f6bd16}{\sigma_i}\,\textcolor{#4ea8de}{\mathbf{u}_i}\,\textcolor{#2ec4a0}{\mathbf{v}_i^{\top}} \qquad \text{저장량} = \frac{\textcolor{#8b7cf6}{k}\,(\textcolor{#4ea8de}{m} + \textcolor{#2ec4a0}{n} + 1)}{\textcolor{#4ea8de}{m}\,\textcolor{#2ec4a0}{n}}`,
        read: '앞의 k 개 층만 더한 것이 근사 A_k. 저장할 숫자는 층마다 (m + n + 1)개(u 의 m 개, v 의 n 개, σ 하나)이니 전체 m×n 에 비해 k(m+n+1)/(mn) 만 있으면 돼요.',
        legend: [
          { sym: '\\sigma_i', color: '#f6bd16', text: 'i 번째 특이값 — 그 층의 중요도(밝기 기여의 세기). 내림차순이라 앞이 가장 중요' },
          { sym: '\\mathbf{u}_i', color: '#4ea8de', text: '세로 무늬(길이 m) — 층의 세로 방향 모양' },
          { sym: '\\mathbf{v}_i^{\\top}', color: '#2ec4a0', text: '가로 무늬(길이 n) — 층의 가로 방향 모양' },
          { sym: 'k', color: '#8b7cf6', text: '남기는 층의 수. 작을수록 압축이 크고 흐려진다' },
          { sym: 'm,\\ n', color: '#4ea8de', text: '그림의 세로·가로 칸 수(여기서는 64, 64)' },
        ],
        note: '64×64 그림의 칸은 4,096 개. k = 8 이면 8×129 = 1,032 개만 저장하면 돼서 약 25% 예요. 큰 사진일수록 (m+n)이 mn 보다 훨씬 작아서 압축 효과가 극적이에요.' }),
      formula({ title: '수식 해부: 버린 층의 크기가 곧 오차(에카르트–영)',
        tex: String.raw`\left\lVert A - A_k \right\rVert_F^{2} = \sum_{i=\textcolor{#8b7cf6}{k}+1}^{r} \textcolor{#f6bd16}{\sigma_i}^{2} \qquad\Rightarrow\qquad \text{RMS 오차} = \sqrt{\frac{\sum_{i>k}\sigma_i^2}{mn}}`,
        read: '오차(칸마다 차이의 제곱합)는 버린 특이값들의 제곱합과 정확히 같아요. 이만큼이 k 층 근사가 못 담은 정보예요.',
        legend: [
          { sym: '\\lVert\\cdot\\rVert_F', color: '#3a3550', text: '프로베니우스 노름 — 행렬 모든 칸을 제곱해 더하고 제곱근' },
          { sym: '\\sigma_i^2', color: '#f6bd16', text: '버린 층의 「에너지」. 큰 것부터 남겼으니 가능한 한 오차가 가장 작은 선택이다' },
        ],
        note: '어떤 방법으로 계수 k 인 행렬을 만들어도 원본에서 이보다 가까울 수 없어요. 위 계기판의 「복원 오차」와 「버린 특이값으로 계산한 오차」가 정말 같은 숫자인지 확인해 보세요!' }),
      deeper('6.15 랜덤 특이값 분해 — 큰 행렬을 빨리 쪼개는 요령',
        p('정확한 SVD 는 행렬이 크면(예: 사진 수만 장 × 수만 칸) 너무 오래 걸려요. 그런데 우리가 필요한 건 ', b('앞쪽 k 개'), '뿐이에요. 요령: ① n×(k+여유) 무작위 행렬 Ω 를 곱해 A 의 「그림자」 Y = AΩ 를 만들어요(열 공간을 무작위로 찍어 보는 것). ② Y 의 열을 직교화해 Q ③ 작아진 행렬 B = QᵀA 만 정확히 SVD ④ U = Q·U_B.'),
        p('무작위 방향이 열 공간의 중요한 방향을 거의 반드시 건드리니 앞 특이값이 거의 정확히 나와요. 직접 겨뤄 볼까요?'), 랜덤단추, 랜덤결과),
      quiz('u7-svd-image', [
        { q: '64×64 그림을 k = 8 인 층으로 저장할 때 저장해야 하는 숫자 개수는?', options: ['8 × 129 = 1,032', '8 × 64 = 512', '4,096', '8 × 4,096'], answer: 0, explain: '층마다 u(64개) + v(64개) + σ(1개) = 129.' },
        { q: '특이값 그래프에서 σ₁ 이 압도적으로 크고 나머지가 아주 작다면?', options: ['층 한두 장으로도 그림이 거의 복원된다', '압축이 불가능하다', '그림이 무작위 잡음이다', 'k 를 최대로 해야 한다'], answer: 0, explain: '에너지 대부분이 앞 층에 몰려 있다는 뜻이에요.' },
        { q: '무작위 무늬 그림은 왜 k 를 키워도 잘 안 좋아질까?', options: ['특이값이 고르게 퍼져 어느 층도 특별히 중요하지 않다', '무작위는 행렬이 아니라서', '컴퓨터가 계산하지 못해서', '모든 특이값이 0 이라서'], answer: 0, explain: '규칙(구조)이 없으면 특이값이 천천히 줄어들어 많은 층이 필요해요.' },
        { q: 'k 층 근사의 오차(제곱합)는 무엇과 같은가?', options: ['버린 특이값들의 제곱합', '남긴 특이값들의 합', '가장 큰 특이값', 'k 의 제곱'], answer: 0, explain: '에카르트–영 정리: Σ_{i>k} σ_i².' },
      ]),
    );

    const g = plot(그래프칸, { height: 260, xmin: 0, xmax: N + 1, ymin: 0, ymax: 40, xlabel: 'i (번째 특이값)', ylabel: 'σᵢ' });
    g.render = () => {
      const { d } = 자료(), S = d.S, v = 로그 ? S.map((x) => Math.log10(Math.max(x, 1e-3))) : S, lo = 로그 ? -3.2 : 0, hi = 로그 ? Math.log10(S[0]) + 0.3 : S[0] * 1.1;
      g.setRange({ xmin: 0, xmax: N + 1, ymin: lo, ymax: hi });
      g.clear(); g.axes({ yfmt: (y) => (로그 ? '10^' + Math.round(y) : String(Math.round(y * 10) / 10)) });
      g.bars(S.map((_, i) => i + 1), v, 0.8, { colors: S.map((_, i) => (i < k ? '#ff6f91' : '#cfc5e3')), base: lo });
      g.seg(k + 0.5, lo, k + 0.5, hi, { color: '#6a4c93', width: 2, dash: [6, 4] });
      g.text(Math.min(N - 8, k + 4), hi * 0.9 + lo * 0.1, `k = ${k}`, { color: '#6a4c93', bold: true, size: 14 });
    };
    function 그리기() {
      const { A, d } = 자료(), B = lowRank(d, k), m = N, 에러 = A.map((r, i) => r.map((v, j) => v - B[i][j]));
      let ss = 0; 에러.forEach((r) => r.forEach((v) => { ss += v * v; }));
      원본칸.draw(A, { map: grayMap(0, 1), grid: false });
      복원칸.draw(B, { map: grayMap(0, 1), grid: false });
      fill(복원제목, `계수 ${k} 근사로 복원`);
      오차칸.draw(에러, { map: divergingMap(0.5), grid: false });
      const 비 = storageRatio(m, m, k);
      계기.set('ratio', `${fmt(k * (2 * m + 1), 0)} / ${m * m} (${fmt(비 * 100, 0)}%)`);
      계기.set('energy', fmt(energyRatio(d.S, k) * 100, 2) + '%');
      계기.set('err', fmt(Math.sqrt(ss / (m * m)), 4));
      계기.set('pred', fmt(Math.sqrt(tailEnergy(d.S, k) / (m * m)), 4));
      g.redraw();
      fill(층칸, [0, 1, 2, 3, 4].map((i) => { const L = svdLayer(d, i), c = heatCanvas({ width: 150, minWidth: 100, label: `층 ${i + 1} (σ=${fmt(d.S[i], 1)})` }); c.draw(L, { map: divergingMap(Math.max(0.3, ...L.flat().map(Math.abs))), grid: false }); return c.el; }));
    }
    그리기();
  },
};
