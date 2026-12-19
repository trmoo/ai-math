/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 7-2 행렬 곱셈을 보는 세 가지 방법 — 행·열 내적 / 열의 조합 / 외적(1계수 층)의 합. 세 번째가 SVD 의 씨앗이다.
import { h, p, b, em, say, card, lab, segmented, slider, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { 색, 팔레트 } from '../../lib/plot.js';
import { fmt, matmul } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { rowColTerms, colCombo, outerLayers, addMats } from './calc.js';
import { matTable } from '../u6-cnn/view.js';

const 연분홍 = '#ffe0ea', 연하늘 = '#dff0fc', 연초록 = '#d9f7ee', 연노랑 = '#fff3c4';
const 층색 = ['#ff6f91', '#4ea8de', '#2ec4a0'], 층연 = ['#ffe0ea', '#dff0fc', '#d9f7ee'];

export default {
  id: 'matmul', title: '행렬 곱셈을 보는 세 가지 방법', emoji: '✖️',
  summary: '같은 곱셈 A·B 를 「내적」「열의 조합」「층 쌓기」 세 가지 눈으로 봐요. 마지막 눈이 특이값 분해로 이어져요.',
  render(root) {
    let A = [[1, 2, 0], [3, -1, 2]], B = [[2, 1], [0, 3], [1, -1]], 보기 = 'dot', 단계 = 0, 재생중 = null;
    const 입력 = (M, 기록) => M.map((row, i) => row.map((v, j) => h('input', { type: 'number', step: '1', value: String(v), style: { width: '56px', padding: '5px', borderRadius: '8px', border: '2px solid #e1d9f2', fontWeight: '700', textAlign: 'center', fontSize: '15px' }, onInput: (e) => { const x = parseFloat(e.target.value); M[i][j] = Number.isFinite(x) ? x : 0; 갱신(); } })));
    const 입력A = 입력(A), 입력B = 입력(B);
    const 격자 = (inp) => h('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${inp[0].length}, auto)`, gap: '4px' } }, inp.flat());
    const 칠하기 = (inp, 색함수) => inp.forEach((row, i) => row.forEach((el, j) => { const c = 색함수(i, j); el.style.background = c || '#fff'; el.style.borderColor = c ? 'rgba(0,0,0,.25)' : '#e1d9f2'; }));
    const 부분칸 = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' } });
    const 식칸 = h('div', { style: { fontSize: '16px', fontWeight: 600, lineHeight: 1.9, background: '#fff8e6', border: '2px solid #ffe7a8', borderRadius: '14px', padding: '12px 16px', fontVariantNumeric: 'tabular-nums' } });
    const 칸C = h('div'), 슬라이더칸 = h('div');
    const 계기 = readouts([{ key: 'step', label: '지금 단계', color: 색.lilac }, { key: 'out', label: '이 단계에서 나온 것', color: 색.mint }]);

    const 최대 = () => (보기 === 'dot' ? 4 : 보기 === 'col' ? 2 : 3);
    function 슬라이더만들기() {
      단계 = Math.min(단계, 최대() - 1);
      const s = slider({ label: '단계', min: 0, max: 최대() - 1, step: 1, value: 단계, fmt: (v) => `${v + 1} / ${최대()}`, color: 색.lilac, onInput: (v) => { 단계 = v; 갱신(); } });
      fill(슬라이더칸, s.el);
    }
    const s보기 = segmented({ label: '보는 방법', options: [{ value: 'dot', label: '① 행·열 내적' }, { value: 'col', label: '② 열의 조합' }, { value: 'outer', label: '③ 층(외적) 쌓기' }], value: 보기, onChange: (v) => { 보기 = v; 단계 = 0; 슬라이더만들기(); 갱신(); } });
    const 재생단추 = button('▶ 자동으로 한 단계씩', () => {
      if (재생중) { 재생중(); 재생중 = null; 재생단추.textContent = '▶ 자동으로 한 단계씩'; return; }
      단계 = -1; let 누적 = 1; 재생단추.textContent = '⏸ 멈추기';
      재생중 = loop((dt) => { 누적 += dt; if (누적 > 0.9) { 누적 = 0; 단계++; if (단계 >= 최대()) { 단계 = 최대() - 1; 재생단추.textContent = '▶ 자동으로 한 단계씩'; 재생중 = null; 슬라이더만들기(); 갱신(); return false; } 슬라이더만들기(); 갱신(); } });
    }, { kind: 'primary' });
    const 이전 = button('◀', () => { 단계 = Math.max(0, 단계 - 1); 슬라이더만들기(); 갱신(); }, { kind: 'ghost' }), 다음 = button('▶', () => { 단계 = Math.min(최대() - 1, 단계 + 1); 슬라이더만들기(); 갱신(); }, { kind: 'ghost' });
    const 무작위 = button('🎲 숫자 새로', () => { const r = () => Math.floor(Math.random() * 7) - 3; A.forEach((row, i) => row.forEach((_, j) => { A[i][j] = r(); 입력A[i][j].value = A[i][j]; })); B.forEach((row, i) => row.forEach((_, j) => { B[i][j] = r(); 입력B[i][j].value = B[i][j]; })); 갱신(); }, { kind: 'ghost' });

    root.append(
      say(p('✖️ 행렬 곱 A·B 는 보통 「A 의 행과 B 의 열을 마주 곱해 더한다」고 배우죠(내적). 그런데 같은 결과를 ', b('전혀 다른 두 가지 눈'), '으로도 볼 수 있어요.'),
        p('특히 세 번째 — 곱셈을 ', em('「얇은 층(1계수 행렬)」 여러 장을 쌓은 것'), '으로 보는 눈이 이번 단원 주인공 특이값 분해(SVD)의 출발점이에요. 숫자를 마음대로 고쳐 보며 세 방법의 결과가 늘 같은지 확인해요.')),
      card({ title: '실험실: 같은 곱셈, 세 가지 눈', emoji: '👀', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s보기.el, h('div', { class: 'btn-row' }, 이전, 다음, 재생단추, 무작위), 슬라이더칸, 계기.el),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' } },
            h('div', {}, h('div', { style: { fontWeight: 800, color: '#6a4c93', textAlign: 'center' } }, 'A (2×3)'), 격자(입력A)), h('div', { style: { fontSize: '26px', fontWeight: 800 } }, '×'),
            h('div', {}, h('div', { style: { fontWeight: 800, color: '#6a4c93', textAlign: 'center' } }, 'B (3×2)'), 격자(입력B)), h('div', { style: { fontSize: '26px', fontWeight: 800 } }, '='),
            h('div', {}, h('div', { style: { fontWeight: 800, color: '#6a4c93', textAlign: 'center' } }, 'C = AB (2×2)'), 칸C)),
          부분칸, 식칸)),
      note('idea', p('① 내적: C 의 ', b('한 칸'), '을 만들 때 행과 열의 곱을 더해요. ② 열의 조합: C 의 ', b('한 열'), '은 A 의 열들을 B 의 숫자만큼씩 섞은 것. ③ 층 쌓기: C 는 (A 의 k 번째 열 × B 의 k 번째 행)이라는 ', b('1계수 층'), ' 여러 장의 합. 세 방법은 완전히 같은 결과예요!')),
      formula({ title: '수식 해부: 곱셈을 보는 세 가지 식',
        tex: String.raw`C_{\textcolor{#ff6f91}{i}\textcolor{#4ea8de}{j}} = \sum_{\textcolor{#8b7cf6}{k}} A_{\textcolor{#ff6f91}{i}\textcolor{#8b7cf6}{k}}B_{\textcolor{#8b7cf6}{k}\textcolor{#4ea8de}{j}} \qquad \mathbf{c}_{\textcolor{#4ea8de}{j}} = \sum_{\textcolor{#8b7cf6}{k}} B_{\textcolor{#8b7cf6}{k}\textcolor{#4ea8de}{j}}\;\mathbf{a}_{\textcolor{#8b7cf6}{k}} \qquad C = \sum_{\textcolor{#8b7cf6}{k}} \mathbf{a}_{\textcolor{#8b7cf6}{k}}\,\mathbf{b}_{\textcolor{#8b7cf6}{k}}^{\top}`,
        read: '왼쪽부터: ① 한 칸 = 행과 열을 마주 곱해 합 ② 한 열 = A 의 열들을 B 의 숫자로 섞은 것 ③ 전체 = (A 의 k 열)×(B 의 k 행)을 k 마다 더한 것.',
        legend: [
          { sym: 'k', color: '#8b7cf6', text: 'A 의 열 번호이자 B 의 행 번호(가운데 맞닿는 크기 3)' },
          { sym: 'i,\\ j', color: '#ff6f91', text: '결과 C 의 행 i, 열 j — 첫째 식에서만 직접 나온다' },
          { sym: '\\mathbf{a}_k', color: '#8b7cf6', text: 'A 의 k 번째 열(세로 벡터)' },
          { sym: '\\mathbf{b}_k^{\\top}', color: '#8b7cf6', text: 'B 의 k 번째 행(가로 벡터). 세로×가로 = 행렬이 되는 곱을 외적이라 한다' },
        ],
        note: '세로 벡터와 가로 벡터를 곱하면 모든 행이 한 줄의 배수(또는 모든 열이 한 열의 배수)인 행렬 — 「계수(rank)가 1」인 행렬이 돼요. 그림으로 칠하면 가로·세로 줄무늬 한 장이에요. 특이값 분해는 어떤 행렬이든 이런 줄무늬 층의 합으로 쪼개고 「가장 중요한 층부터」 정렬해요.' }),
      deeper('왜 세 번째 눈이 중요할까?',
        p('층마다 k 가 하나씩이고, 각 층은 ', b('숫자 몇 개(열 하나 + 행 하나)만으로'), ' 이루어진 단순한 행렬이에요. 큰 행렬을 층 몇 장으로 근사하면 저장할 숫자가 확 줄어요. 사진 한 장(수만 칸)을 층 몇 개(수백 개 숫자)로 압축할 수 있는 이유예요.'),
        p('특이값 분해 A = U Σ Vᵀ 는 곱셈 ③ 을 거꾸로 한 것 — A 를 σ₁u₁v₁ᵀ + σ₂u₂v₂ᵀ + … 로 쪼개요. 여기서 u, v 는 길이 1 이고 서로 수직이며 σ 는 「층의 중요도」예요.')),
      quiz('u7-matmul', [
        { q: 'A 가 2×3, B 가 3×2 일 때 AB 의 크기는?', options: ['2×2', '3×3', '2×3', '곱할 수 없다'], answer: 0, explain: '가운데 3 이 맞닿고 바깥 2×2 가 남아요.' },
        { q: 'AB 의 (1행 2열) 값은 어떻게 구하나?', options: ['A 의 1행과 B 의 2열을 마주 곱해 더한다', 'A 의 2열과 B 의 1행을 곱한다', 'A 와 B 의 (1,2) 칸을 곱한다', 'A 의 모든 칸과 B 의 모든 칸을 곱한다'], answer: 0, explain: '내적: 행 i 와 열 j.' },
        { q: '「열의 조합」 눈에서 C 의 j 번째 열은?', options: ['A 의 열들을 B 의 j 번째 열 숫자만큼씩 섞은 것', 'B 의 열들을 A 의 숫자로 섞은 것', 'A 의 j 번째 열 그대로', 'B 의 j 번째 행'], answer: 0, explain: 'C[:,j] = Σ B[k][j]·A[:,k].' },
        { q: '세로 벡터(3×1)와 가로 벡터(1×3)를 곱한 3×3 행렬의 계수(rank)는?', options: ['1', '3', '0', '2'], answer: 0, explain: '모든 행이 가로 벡터의 배수라 독립인 줄이 하나뿐이에요.' },
      ]),
    );

    function 갱신() {
      단계 = Math.max(0, 단계); const C = matmul(A, B), 층 = outerLayers(A, B);
      fill(칸C, 보기 === 'dot' ? matTable(C.map((r, i) => r.map((v, j) => (i * 2 + j <= 단계 ? v : null))), { hi: (i, j) => (i * 2 + j === 단계 ? 연초록 : null), size: 17 })
        : 보기 === 'col' ? matTable(C.map((r, i) => r.map((v, j) => (j <= 단계 ? v : null))), { hi: (i, j) => (j === 단계 ? 연초록 : null), size: 17 })
          : matTable(addMats(층.slice(0, 단계 + 1)), { hi: () => 연초록, size: 17 }));
      if (보기 === 'dot') {
        const i = Math.floor(단계 / 2), j = 단계 % 2, t = rowColTerms(A, B, i, j);
        칠하기(입력A, (r) => (r === i ? 연분홍 : null)); 칠하기(입력B, (_, c) => (c === j ? 연하늘 : null));
        fill(부분칸, h('div', { style: { color: '#6a4c93', fontWeight: 700 } }, `A 의 ${i + 1}행 · B 의 ${j + 1}열 → C 의 (${i + 1}, ${j + 1}) 칸`));
        fill(식칸, h('div', {}, t.terms.map((x, k) => [k ? ' + ' : '', h('span', { style: { color: '#c2306a' } }, fmt(x.a, 0)), '×', h('span', { style: { color: '#1f6fa5' } }, `(${fmt(x.b, 0)})`)]), ' = ', h('b', { style: { color: '#1f9d7a', fontSize: '20px' } }, fmt(t.sum, 0))));
        계기.set('step', `${단계 + 1} / 4 (C 의 한 칸)`); 계기.set('out', fmt(t.sum, 0));
      } else if (보기 === 'col') {
        const j = 단계, cc = colCombo(A, B, j);
        칠하기(입력A, (_, c) => 층연[c]); 칠하기(입력B, (r, c) => (c === j ? 층연[r] : null));
        fill(부분칸, h('div', { style: { color: '#6a4c93', fontWeight: 700 } }, `C 의 ${j + 1}번째 열 = A 의 세 열을 B 의 ${j + 1}번째 열 숫자(${cc.coefs.map((v) => fmt(v, 0)).join(', ')})만큼씩 섞은 것`));
        fill(식칸, h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
          cc.cols.map((col, k) => [k ? '+' : null, h('span', { style: { color: 층색[k], fontWeight: 800 } }, `(${fmt(cc.coefs[k], 0)}) ×`), matTable(col.map((v) => [v]), { fmt: (v) => fmt(v, 0), hi: () => 층연[k], size: 15 })]),
          '=', matTable(cc.result.map((v) => [v]), { fmt: (v) => fmt(v, 0), hi: () => 연초록, size: 15 })));
        계기.set('step', `${단계 + 1} / 2 (C 의 한 열)`); 계기.set('out', `(${cc.result.map((v) => fmt(v, 0)).join(', ')})`);
      } else {
        const k = 단계;
        칠하기(입력A, (_, c) => (c === k ? 층연[k] : null)); 칠하기(입력B, (r) => (r === k ? 층연[k] : null));
        fill(부분칸, h('div', { style: { color: '#6a4c93', fontWeight: 700 } }, `A 의 ${k + 1}번째 열 × B 의 ${k + 1}번째 행 = 1계수 층 ${k + 1}`));
        fill(식칸, h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
          층.slice(0, k + 1).map((L, q) => [q ? '+' : null, h('div', { style: { textAlign: 'center' } }, h('div', { style: { fontSize: '12px', fontWeight: 800, color: 층색[q] } }, `층 ${q + 1}`), matTable(L, { fmt: (v) => fmt(v, 0), hi: () => 층연[q], size: 15 }))]),
          '=', h('div', { style: { textAlign: 'center' } }, h('div', { style: { fontSize: '12px', fontWeight: 800, color: '#1f9d7a' } }, k === 2 ? '합 = C ✔' : '지금까지의 합'), matTable(addMats(층.slice(0, k + 1)), { fmt: (v) => fmt(v, 0), hi: () => 연초록, size: 15 }))));
        계기.set('step', `${k + 1} / 3 (층 ${k + 1}장)`); 계기.set('out', k === 2 ? '모든 층을 더하면 C' : `층 ${k + 1} 까지 합`);
      }
    }
    슬라이더만들기(); 갱신();
  },
};
