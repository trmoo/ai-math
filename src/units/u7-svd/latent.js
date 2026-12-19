/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 7-6 소셜 미디어와 잠재 의미 분석 — 빠진 평점을 낮은 계수 SVD 로 채워 추천하고, 단어×문서 표에서 「숨은 주제」를 찾는다.
import { h, p, b, em, say, card, lab, slider, segmented, toggle, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색, 팔레트, colorMap } from '../../lib/plot.js';
import { fmt, svd, cosine } from '../../lib/math.js';
import { softImpute, ratingData, rmseOn, lsaData, lsaEmbed } from './calc.js';

const 평점색 = colorMap(1, 5, '#fff4d6', '#ff9d5c'), 빈도색 = colorMap(0, 3, '#ffffff', '#6fb7e8');
const 셀 = (글, o = {}) => h('td', { style: { textAlign: 'center', padding: '5px 7px', minWidth: '40px', fontWeight: '700', fontSize: '14px', borderRadius: '8px', background: o.bg || '#f6f2fb', border: o.border || '2px solid transparent', color: o.color || '#3a3550', lineHeight: 1.15 } }, 글, o.sub ? h('div', { style: { fontSize: '10.5px', fontWeight: 600, color: '#8a82a3' } }, o.sub) : null);
const 머리 = (글, 가로) => h('th', { style: { padding: '4px 6px', fontSize: '12.5px', color: '#6a4c93', fontWeight: 800, textAlign: 가로 ? 'center' : 'right', whiteSpace: 'nowrap', maxWidth: '82px', overflow: 'hidden', textOverflow: 'ellipsis' } }, 글);

export default {
  id: 'latent', title: '소셜 미디어와 잠재 의미 분석', emoji: '💬',
  summary: '행렬의 빈칸을 「숨은 취향·주제」로 메꿔 추천해요. 영화 평점과 단어×문서 표에서 같은 SVD 가 일해요.',
  render(root) {
    let 모드 = 'movie', k = 2, 고른사람 = 0, 정답공개 = true;
    const 영화 = ratingData(4), 어휘 = lsaData();
    const 캐시 = {};
    const 채운 = (kk) => (캐시[kk] ||= softImpute(영화.rated, 영화.mask, kk));
    const 표칸 = h('div', { style: { overflowX: 'auto' } }), 표칸2 = h('div', { style: { overflowX: 'auto' } }), 추천칸 = h('div'), 그래프칸 = h('div'), 오차칸 = h('div'), 설명칸 = h('div', { style: { fontSize: '14.5px', fontWeight: 600, color: '#6a4c93', lineHeight: 1.7 } });
    const 계기 = readouts([{ key: 'a', label: '', color: 색.pink }, { key: 'b', label: '', color: 색.mint }, { key: 'c', label: '', color: 색.lilac }]);
    const 계기라벨 = {};

    const s모드 = segmented({ label: '자료', options: [{ value: 'movie', label: '🎬 영화 평점(추천)' }, { value: 'lsa', label: '📰 단어×문서(LSA)' }], value: 모드, onChange: (v) => { 모드 = v; k = v === 'lsa' ? 2 : 2; sK.set(k, false); 그리기(); } });
    const sK = slider({ label: '숨은 요인의 개수 k', min: 1, max: 4, step: 1, value: k, fmt: (v) => v + '개', color: 색.pink, onInput: (v) => { k = v; 그리기(); } });
    const t정답 = toggle({ label: '지워진 칸의 진짜 값 보여 주기(채점용)', value: true, onChange: (v) => { 정답공개 = v; 그리기(); } });
    const 사람단추 = h('div', { class: 'btn-row' }, 영화.users.map((n, i) => button(n, () => { 고른사람 = i; 그리기(); }, { kind: 'ghost' })));
    const 단어단추 = h('div', { class: 'btn-row' }, 어휘.words.map((n, i) => button(n, () => { 고른사람 = i; 그리기(); }, { kind: 'ghost' })));
    const 사람칸 = h('div'), 모드칸 = h('div');

    root.append(
      say(p('💬 소셜 미디어·쇼핑·영상 앱은 「당신이 좋아할 만한 것」을 어떻게 알까요? 사람×작품 평점표는 ', b('빈칸투성이'), '예요. 그런데 취향에는 「액션파/로맨스파」 같은 ', em('숨은 요인'), '이 몇 개뿐이라서, 표를 ', b('낮은 계수 SVD'), '로 근사하면 빈칸을 그럴듯하게 채울 수 있어요.'),
        p('같은 아이디어를 글에 쓰면 ', b('잠재 의미 분석(LSA)'), '이에요. 「로켓」과 「우주선」이 한 문서에 안 같이 나와도, 같은 주제 안에서 비슷하게 쓰이면 가까운 단어로 잡혀요.')),
      card({ title: '실험실: 숨은 요인으로 표 채우기', emoji: '🔬', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s모드.el, sK.el, 모드칸, 설명칸), 계기.el, 표칸, 표칸2)),
      card({ title: '숨은 요인 지도: 가까운 것끼리는 비슷해요', emoji: '🗺️', tag: '2차원 지도' }, 그래프칸, 사람칸, 추천칸),
      card({ title: 'k 에 따른 정확도', emoji: '📉', tag: '관찰' }, 오차칸),
      note('idea', p(b('k 가 너무 작으면'), ' 취향이 뭉뚱그려져 틀리고(과소적합), ', b('너무 크면'), ' 관측된 칸의 잡음까지 외워 빈칸을 엉뚱하게 채워요(과적합). 영화 자료는 진짜 숨은 요인이 2개(액션·로맨스)라서 k = 2 에서 오차가 가장 작아요 — 정말인지 슬라이더로 확인해 보세요!')),
      formula({ title: '수식 해부: 숨은 요인으로 점수 예측',
        tex: String.raw`\textcolor{#ff6f91}{\hat r_{ui}} \;\approx\; \textcolor{#f6bd16}{\mu} + \sum_{f=1}^{\textcolor{#8b7cf6}{k}} \textcolor{#4ea8de}{p_{uf}}\;\textcolor{#2ec4a0}{q_{if}} \qquad\text{(}\;R-\mu \approx \underbrace{U_k\Sigma_k}_{\text{사람}}\,\underbrace{V_k^{\top}}_{\text{작품}}\text{)}`,
        read: '사람 u 가 작품 i 에 줄 점수는, 평균 μ 에 「사람의 요인 점수 p 와 작품의 요인 점수 q 를 마주 곱해 더한 값」을 더한 것.',
        legend: [
          { sym: 'p_{uf}', color: '#4ea8de', text: '사람 u 가 요인 f 를 얼마나 좋아하는가(지도에서 사람 점의 좌표)' },
          { sym: 'q_{if}', color: '#2ec4a0', text: '작품 i 가 요인 f 를 얼마나 가졌는가(지도에서 작품 점의 좌표)' },
          { sym: '\\mu', color: '#f6bd16', text: '전체 평균 점수 — 이것을 빼고 요인을 따져 「평균보다 얼마나 더/덜」만 모델링' },
          { sym: 'k', color: '#8b7cf6', text: '숨은 요인의 개수(= 남기는 특이값의 개수)' },
          { sym: '\\hat r_{ui}', color: '#ff6f91', text: '예측 점수. 빈칸을 채우는 값' },
        ],
        note: '사람과 작품이 지도에서 같은 방향에 있으면 마주 곱한 합이 커서 높은 점수, 반대 방향이면 낮은 점수예요. 내적 = 취향의 일치도! 빈칸은 「관측된 칸으로 낮은 계수 근사를 만들고 → 빈칸만 근사값으로 바꾸고 → 다시 근사」를 반복해(소프트 임퓨트) 채워요.' }),
      formula({ title: '수식 해부: 잠재 공간에서 단어 사이의 가까움(코사인 유사도)',
        tex: String.raw`\cos\theta_{ab} = \frac{\textcolor{#4ea8de}{\mathbf{a}}\cdot\textcolor{#2ec4a0}{\mathbf{b}}}{\textcolor{#4ea8de}{\|\mathbf{a}\|}\,\textcolor{#2ec4a0}{\|\mathbf{b}\|}} \qquad \mathbf{a},\ \mathbf{b} = \text{단어를 } k\text{차원 잠재 좌표로 바꾼 벡터}`,
        read: '두 벡터의 내적을 각각의 길이로 나눈 값 — 두 방향이 이루는 각의 코사인.',
        legend: [
          { sym: '\\mathbf{a}\\cdot\\mathbf{b}', color: '#8b7cf6', text: '내적 — 같은 방향일수록 크다' },
          { sym: '\\|\\mathbf{a}\\|', color: '#4ea8de', text: '벡터의 길이 — 나눠서 글자 수(단어 빈도)의 영향을 없앤다' },
          { sym: '\\cos\\theta', color: '#ff6f91', text: '1 에 가까우면 같은 주제, 0 이면 무관, 음수면 반대' },
        ],
        note: '원래 표(행 = 단어)의 줄끼리 코사인을 구하면 「같은 문서에 함께 나온 단어」만 비슷하다고 나와요. 잠재 좌표에서는 같은 문서에 안 나와도 같은 주제 단어들과 이어져 있으면 비슷하게 나와요.' }),
      deeper('6.13·6.15 더 큰 세계: 소셜 미디어와 랜덤 SVD',
        p('실제 서비스는 사람 수천만 명 × 작품 수백만 개의 표예요. 이 행렬은 99.9% 가 빈칸이라 「관측된 칸만」 맞추도록 사람·작품 좌표를 학습해요(행렬 분해 추천). 같은 방식으로 SNS 친구 관계표나 단어×문서 표를 낮은 차원 좌표로 바꾸면, 비슷한 사람·글끼리 가까운 지도가 돼요.'),
        p('이런 거대한 행렬에서 정확한 SVD 는 너무 느려서 ', b('랜덤 SVD'), '를 써요: 무작위 행렬을 곱해 「그림자」(작은 행렬)를 만들고 그것만 정확히 분해하는 요령이에요. 앞 레슨 「사진 압축」의 더 깊이 상자에서 속도 차이를 직접 봤죠?'),
        p('LSA 는 신경망 임베딩(7단원 이후의 단어 벡터)의 조상 격이에요. 지금은 대부분 신경망이 대신하지만 「숨은 의미 축을 선형대수로 뽑는다」는 발상은 그대로예요.')),
      quiz('u7-latent', [
        { q: '추천 시스템에서 낮은 계수 근사를 쓰는 까닭은?', options: ['취향이 몇 개의 숨은 요인으로 설명된다고 보고 빈칸을 채우려고', '표를 더 크게 만들려고', '모든 값을 0 으로 만들려고', '사람 이름을 지우려고'], answer: 0, explain: '요인 수가 적다는 가정이 빈칸을 추측하는 단서가 돼요.' },
        { q: '지도에서 어떤 사람 점과 어떤 영화 점이 같은 방향에 있다면 예측 점수는?', options: ['높다', '낮다', '0 이다', '알 수 없다'], answer: 0, explain: '두 벡터의 내적(방향 일치도)이 크면 높은 점수예요.' },
        { q: 'k 를 지나치게 크게 하면 생기는 문제는?', options: ['관측된 칸의 잡음까지 외워 빈칸을 엉뚱하게 채운다(과적합)', '빈칸을 하나도 못 채운다', '계산이 안 된다', '항상 정확해진다'], answer: 0, explain: '요인이 많으면 모델이 우연한 점수까지 따라가요.' },
        { q: 'LSA 로 「로켓」과 「우주선」이 같은 문서에 함께 안 나와도 비슷하다고 판단할 수 있는 까닭은?', options: ['둘 다 같은 주제의 다른 단어들과 함께 나오기 때문에 잠재 공간에서 가까워진다', '글자 모양이 비슷해서', '사전에 같은 뜻이라고 적혀 있어서', '무작위여서'], answer: 0, explain: 'SVD 가 같이 쓰이는 패턴을 묶어 「숨은 주제 축」을 만들기 때문이에요.' },
      ]),
    );

    const g = plot(그래프칸, { height: 360, xmin: -3, xmax: 3, ymin: -3, ymax: 3, equal: true, pad: { l: 10, r: 10, t: 10, b: 10 } });
    let 그림점 = [];
    g.render = () => {
      g.clear();
      const 범위 = Math.max(1.2, ...그림점.flatMap((q) => [Math.abs(q.x), Math.abs(q.y)])) * 1.35;
      g.setRange({ xmin: -범위, xmax: 범위, ymin: -범위, ymax: 범위 });
      g.seg(-범위, 0, 범위, 0, { color: '#d9cff0', width: 1.5 }); g.seg(0, -범위, 0, 범위, { color: '#d9cff0', width: 1.5 });
      g.text(범위 * 0.9, 범위 * 0.07, '요인 1', { color: '#9a93ad', size: 12 }); g.text(범위 * 0.06, 범위 * 0.93, '요인 2', { color: '#9a93ad', size: 12, align: 'left' });
      for (const q of 그림점) {
        const 선택 = q.sel;
        g.points([q], { color: q.color, r: q.type === 'a' ? (선택 ? 11 : 8) : (선택 ? 11 : 8), stroke: 선택 ? '#3a3550' : '#fff', strokeWidth: 선택 ? 3 : 1.5 });
        g.text(q.x, q.y + 범위 * 0.07, q.name, { color: q.type === 'a' ? '#1f6fa5' : '#c2306a', bold: true, size: 12 });
      }
    };

    function 영화그리기() {
      const F = 채운(k), { users, items, rated, truth, mask } = 영화;
      const 숨음 = (i, j) => !mask[i][j], 오차 = (kk) => rmseOn(채운(kk), truth, 숨음);
      fill(모드칸, p('사람 8명이 영화 6편에 점수(1~5)를 매겼어요. 점수가 가려진 ', b('?'), ' 칸이 11개 있어요. 이 칸을 숨은 요인 ', b(k + '개'), '로 채웁니다.'), t정답.el);
      계기라벨.a = '가려진 칸 오차(RMSE)'; 계기라벨.b = '관측 칸 수'; 계기라벨.c = '가장 좋은 k';
      const 최고 = [1, 2, 3, 4].map((kk) => [kk, 오차(kk)]).sort((x, y) => x[1] - y[1])[0][0];
      계기.set('a', fmt(오차(k), 3)); 계기.set('b', mask.flat().filter(Boolean).length + ' / ' + mask.flat().length); 계기.set('c', 'k = ' + 최고);
      라벨바꾸기(['가려진 칸 오차(RMSE)', '관측 칸 수', '이 자료에서 가장 좋은 k']);
      fill(표칸, h('table', { style: { borderCollapse: 'separate', borderSpacing: '3px' } },
        h('tr', {}, h('th'), items.map((n) => 머리(n, true))),
        users.map((u, i) => h('tr', {}, 머리(u), items.map((_, j) => {
          if (mask[i][j]) return 셀(fmt(rated[i][j], 1), { bg: 평점색(rated[i][j]) });
          return 셀(fmt(F[i][j], 1), { bg: '#d6f7ec', border: '2px dashed #2ec4a0', color: '#12795c', sub: 정답공개 ? '진짜 ' + fmt(truth[i][j], 1) : '예측' });
        })))));
      fill(표칸2, h('div', { style: { fontSize: '13px', color: '#6a4c93', fontWeight: 600 } }, '주황 칸 = 사람이 준 점수(진한 주황일수록 높은 점수) · 초록 점선 칸 = 숨은 요인으로 채운 예측'));
      // 지도 점
      const mu = F.flat().reduce((a, c) => a + c, 0) / F.flat().length, Fc = F.map((r) => r.map((v) => v - mu)), d = svd(Fc), sq = d.S.map((v) => Math.sqrt(v));
      const 부호 = d.U[0][0] < 0 ? -1 : 1;
      그림점 = [
        ...users.map((n, i) => ({ x: 부호 * d.U[i][0] * sq[0], y: 부호 * d.U[i][1] * sq[1], name: n, type: 'a', color: '#4ea8de', sel: i === 고른사람 })),
        ...items.map((n, j) => ({ x: 부호 * d.V[j][0] * sq[0], y: 부호 * d.V[j][1] * sq[1], name: n, type: 'b', color: '#ff6f91', sel: false })),
      ];
      fill(설명칸, `지도에서 파란 점은 사람, 분홍 점은 영화예요. 사람 점이 영화 점과 같은 방향이면 그 영화를 좋아해요. (지도는 채워진 표의 상위 2개 요인으로 그렸어요.)`);
      fill(사람칸, h('b', {}, '사람을 골라 보세요'), 사람단추);
      const 순위 = items.map((n, j) => ({ n, v: F[고른사람][j], 봄: mask[고른사람][j] })).sort((a, c) => c.v - a.v);
      fill(추천칸, h('div', { style: { marginTop: '8px' } }, h('div', { style: { fontWeight: 800, color: '#6a4c93', marginBottom: '4px' } }, `${users[고른사람]} 님의 영화 순위(예측 또는 실제 점수)`),
        순위.map((r) => h('div', { style: { display: 'flex', gap: '8px', fontSize: '14.5px', fontWeight: 600, padding: '2px 0', alignItems: 'center' } }, h('span', { style: { width: '150px' } }, r.n), h('div', { style: { flex: '1 1 0', background: '#f1edf8', borderRadius: '8px', height: '14px', maxWidth: '240px', overflow: 'hidden' } }, h('div', { style: { width: ((r.v - 1) / 4) * 100 + '%', height: '100%', background: r.봄 ? '#ff9d5c' : '#2ec4a0' } })), h('span', { style: { width: '120px', color: r.봄 ? '#8a82a3' : '#12795c' } }, `${fmt(r.v, 1)} ${r.봄 ? '(본 영화)' : '← 안 본 영화! 추천 후보'}`)))));
      // 오차 막대
      const gk = 오차그래프 || (오차그래프 = plot(오차칸, { height: 210, xmin: 0.4, xmax: 4.6, ymin: 0, ymax: 1, xlabel: '숨은 요인 개수 k', ylabel: '가려진 칸 오차' }));
      gk.render = () => {
        const es = [1, 2, 3, 4].map(오차);
        gk.setRange({ xmin: 0.4, xmax: 4.6, ymin: 0, ymax: Math.max(...es) * 1.2 });
        gk.clear(); gk.axes({ xfmt: (v) => (Number.isInteger(v) ? 'k=' + v : '') });
        gk.bars([1, 2, 3, 4], es, 0.55, { colors: [1, 2, 3, 4].map((q) => (q === k ? '#ff6f91' : '#cfc5e3')) });
        es.forEach((v, i) => gk.text(i + 1, v + gk.o.ymax * 0.06, fmt(v, 2), { bold: true, size: 12 }));
      };
      gk.redraw();
    }
    let 오차그래프 = null;
    function 라벨바꾸기(ls) { const els = 계기.el.querySelectorAll('.readout-label'); ls.forEach((t, i) => { if (els[i]) els[i].textContent = t; }); }

    function 글그리기() {
      const { words, docs, C } = 어휘, kk = Math.min(k, 6), E = lsaEmbed(C, kk), d = svd(C);
      const 복원 = C.map((_, i) => C[0].map((__, j) => d.S.slice(0, kk).reduce((s, sv, t) => s + sv * d.U[i][t] * d.V[j][t], 0)));
      fill(모드칸, p('지어낸 글 6편(우주 4, 빵 2)에서 단어 8개가 나온 횟수예요. 표를 숨은 주제 ', b(kk + '개'), '로 다시 쓰면 어떻게 달라질까요?'));
      fill(표칸, h('div', { style: { fontWeight: 800, color: '#6a4c93', marginBottom: '2px' } }, '원래 표(나온 횟수)'), h('table', { style: { borderCollapse: 'separate', borderSpacing: '3px' } },
        h('tr', {}, h('th'), docs.map((n) => 머리(n, true))), words.map((w, i) => h('tr', {}, 머리(w), docs.map((_, j) => 셀(String(C[i][j]), { bg: 빈도색(C[i][j]) }))))));
      fill(표칸2, h('div', { style: { fontWeight: 800, color: '#6a4c93', margin: '8px 0 2px' } }, `주제 ${kk}개로 다시 쓴 표 (원래 0 이었는데 값이 생긴 칸 = 분홍 테두리)`), h('table', { style: { borderCollapse: 'separate', borderSpacing: '3px' } },
        h('tr', {}, h('th'), docs.map((n) => 머리(n, true))), words.map((w, i) => h('tr', {}, 머리(w), docs.map((_, j) => 셀(fmt(복원[i][j], 1), { bg: 빈도색(Math.max(0, 복원[i][j])), border: C[i][j] === 0 && 복원[i][j] > 0.4 ? '2px solid #ff6f91' : null }))))));
      const 오차 = Math.sqrt(C.flat().reduce((s, v, t) => s + (v - 복원[Math.floor(t / 6)][t % 6]) ** 2, 0) / 48);
      계기.set('a', fmt(오차, 3)); 계기.set('b', fmt(d.S.slice(0, kk).reduce((s, v) => s + v * v, 0) / d.S.reduce((s, v) => s + v * v, 0) * 100, 1) + '%'); 계기.set('c', words[고른사람 % words.length]);
      라벨바꾸기(['복원 오차(RMS)', '남긴 정보(에너지)', '고른 단어']);
      const sx = (v) => (v[0] || 0), sy = (v) => (v[1] || 0), 부호 = sx(E.words[0]) < 0 ? -1 : 1;
      그림점 = [
        ...words.map((n, i) => ({ x: 부호 * sx(E.words[i]) / 2.2, y: 부호 * sy(E.words[i]) / 2.2, name: n, type: 'a', color: i < 4 ? '#4ea8de' : '#f6bd16', sel: i === 고른사람 })),
        ...docs.map((n, j) => ({ x: 부호 * sx(E.docs[j]) / 2.2, y: 부호 * sy(E.docs[j]) / 2.2, name: n, type: 'b', color: j < 4 ? '#8b7cf6' : '#ff8a5c', sel: false })),
      ];
      fill(설명칸, '파랑·노랑 점 = 단어(우주·빵 주제), 보라·주황 점 = 문서. 같은 주제는 같은 쪽에 모여요. 단어를 골라 가까운 단어를 찾아보세요. (k=1 이면 한 줄 위에만 놓여요.)');
      fill(사람칸, h('b', {}, '단어를 골라 보세요'), 단어단추);
      const w0 = 고른사람 % words.length, 순 = words.map((n, i) => ({ n, 잠재: cosine(E.words[w0], E.words[i]) || 0, 원래: cosine(C[w0], C[i]) || 0 })).filter((_, i) => i !== w0).sort((a, c) => c.잠재 - a.잠재);
      fill(추천칸, h('div', { style: { marginTop: '8px' } }, h('div', { style: { fontWeight: 800, color: '#6a4c93', marginBottom: '4px' } }, `「${words[w0]}」 와 가까운 단어 (코사인 유사도)`),
        h('table', { style: { borderCollapse: 'collapse', fontSize: '14.5px', fontWeight: 600 } }, h('tr', { style: { color: '#6a4c93' } }, h('th', { style: { padding: '3px 10px', textAlign: 'left' } }, '단어'), h('th', { style: { padding: '3px 10px' } }, '원래 표의 줄끼리'), h('th', { style: { padding: '3px 10px' } }, `잠재 공간(k=${kk})`)),
          순.map((r) => h('tr', { style: { borderTop: '1px solid #ece6f5' } }, h('td', { style: { padding: '3px 10px' } }, r.n), h('td', { style: { padding: '3px 10px', textAlign: 'center' } }, fmt(r.원래, 2)), h('td', { style: { padding: '3px 10px', textAlign: 'center', color: r.잠재 > 0.8 ? '#12795c' : r.잠재 < 0.3 ? '#c2306a' : '#3a3550' } }, fmt(r.잠재, 2)))))));
      fill(오차칸, h('div', { style: { fontSize: '14.5px', fontWeight: 600, color: '#6a4c93', lineHeight: 1.7 } }, 'k = 2 로 하면 「우주」 단어끼리 코사인이 1 에 가깝고 「빵」 단어와는 0 근처로 갈려요. k 를 키울수록 원래 표에 가까워지지만(오차↓) 숨은 주제의 깔끔함은 사라져요.'));
    }
    function 그리기() {
      if (모드 === 'movie') { sK.el.style.display = ''; 영화그리기(); } else 글그리기();
      if (모드 === 'movie') 고른사람 = Math.min(고른사람, 영화.users.length - 1);
      g.redraw();
    }
    // 모드가 바뀔 때 사람/단어 단추 전환은 칸을 다시 채우는 것으로 처리 + 오차 그래프는 영화 모드에서만 사용
    그리기();
  },
};
