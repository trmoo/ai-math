/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 7-1 행렬은 공간을 바꾸는 기계 — 2×2 행렬 숫자 네 개로 격자·웃는 얼굴이 어떻게 변하는지 보고, 행렬식(넓이 배율)과 고유벡터를 찾는다. 대각 행렬도.
import { h, p, b, em, say, card, lab, slider, button, readouts, formula, quiz, note, deeper, fill, tex } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { det2, eig2, lerpMat2, apply2, MAT2, smileyShape } from './calc.js';

const 열1 = '#4ea8de', 열2 = '#2ec4a0', 고유색 = '#8b7cf6';

export default {
  id: 'matrix-transform', title: '행렬은 공간을 바꾸는 기계', emoji: '🔮',
  summary: '행렬 곱하기는 「좌표 격자 전체를 돌리고·늘리고·기울이는」 일이에요. 숫자 네 개로 만들어 봐요.',
  render(root) {
    let A = [[1.4, 0.6], [-0.3, 1.1]], t = 1, 재생중 = null;
    const 도형 = smileyShape();
    const 칸 = h('div'), 식칸 = h('div'), 식칸2 = h('div');
    const 계기 = readouts([{ key: 'det', label: '행렬식(넓이 배율)', color: 색.pink }, { key: 'l1', label: '고유값 λ₁', color: 고유색 }, { key: 'l2', label: '고유값 λ₂', color: 고유색 }, { key: 'tr', label: '지금 t', color: 색.gray }]);
    const 해설 = h('div', { style: { fontSize: '14.5px', fontWeight: 600, color: '#6a4c93', lineHeight: 1.6 } });

    const 만들기 = (i, j, 라벨, 색깔) => slider({ label: 라벨, min: -2, max: 2, step: 0.05, value: A[i][j], fmt: (v) => fmt(v, 2), color: 색깔, onInput: (v) => { A[i][j] = v; 그리기(); } });
    const sA = 만들기(0, 0, 'a (왼쪽 위)', 열1), sB = 만들기(0, 1, 'b (오른쪽 위)', 열2), sC = 만들기(1, 0, 'c (왼쪽 아래)', 열1), sD = 만들기(1, 1, 'd (오른쪽 아래)', 열2);
    const sT = slider({ label: '변하는 정도 t (0 = 그대로, 1 = 완성)', min: 0, max: 1, step: 0.01, value: 1, fmt: (v) => fmt(v, 2), color: 색.lilac, onInput: (v) => { t = v; 그리기(); } });
    const 넣기 = (M) => { A = M.map((r) => r.slice()); sA.set(A[0][0], false); sB.set(A[0][1], false); sC.set(A[1][0], false); sD.set(A[1][1], false); 그리기(); };
    const 프리셋 = h('div', { class: 'btn-row' }, Object.entries(MAT2).filter(([k]) => k !== 'identity').map(([k, v]) => button(v.label, () => { 넣기(v.A); 해설.textContent = 설명[k]; 재생(); }, { kind: 'ghost' })));
    const 설명 = {
      rotate: '회전 행렬 — 모양과 크기는 그대로, 방향만 돌아요. 행렬식 = 1, 실수 고유벡터는 없어요(모든 방향이 돌아가니까).',
      scale: '대각 행렬 — x 축·y 축 방향으로만 늘이고 줄여요. 축 방향이 곧 고유벡터예요.',
      shear: '기울이기 — 위로 갈수록 오른쪽으로 밀려요. 넓이는 그대로(행렬식 1)인데 고유 방향은 x 축 하나뿐이에요.',
      reflect: '뒤집기 — 거울에 비춘 것처럼 좌우가 바뀌어요. 행렬식이 −1(방향이 뒤집힘 → 얼굴 색이 바뀌어요).',
      project: '사영 — y 방향을 납작하게 눌러 x 축 위로 떨어뜨려요. 행렬식 0, 되돌릴 수 없어요(정보가 사라짐).',
      sym: '대칭 행렬 — 서로 수직인 두 방향으로만 늘고 줄어요. (다음 레슨 SVD 의 씨앗!)',
    };
    const 재생 = () => {
      if (재생중) 재생중();
      t = 0; sT.set(0, false); let 누적 = 0;
      재생중 = loop((dt) => { 누적 += dt; t = Math.min(1, 누적 / 1.4); sT.set(t, false); 그리기(); if (t >= 1) { 재생중 = null; return false; } });
    };

    // 대각 행렬 카드
    let n = 3;
    const 대각칸 = h('div', { style: { overflowX: 'auto' } });
    const sN = slider({ label: '거듭제곱 n', min: 0, max: 8, step: 1, value: n, fmt: (v) => 'D^' + v, color: 색.coral, onInput: (v) => { n = v; 대각그리기(); } });

    root.append(
      say(p('🔮 행렬은 숫자 상자가 아니라 ', b('공간을 바꾸는 기계'), '예요. 2×2 행렬 하나를 곱하면 평면의 모든 점이 옮겨져서, 격자가 비틀리고 웃는 얼굴이 돌아가고 늘어나요.'),
        p('숫자 네 개 a, b, c, d 를 바꿔서 직접 느껴 보세요. 파란/초록 화살표는 ', b('기본 방향 (1,0) 과 (0,1) 이 어디로 가는지'), '를 보여 줘요 — 그게 행렬의 첫째·둘째 열이에요!')),
      card({ title: '실험실: 행렬로 평면 일그러뜨리기', emoji: '🔬', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
          h('div', {}, h('b', {}, '① 변환 고르기'), 프리셋), 해설, h('b', {}, '② 숫자 네 개를 직접'), sA.el, sB.el, sC.el, sD.el, sT.el,
          button('▶ 처음(그대로)부터 변하는 모습 보기', 재생, { kind: 'primary' })), 계기.el, 식칸, 칸)),
      note('try', p('① 화살표 끝의 ◯ 를 ', b('마우스로 끌어'), ' 보세요 — 열이 바뀌며 행렬이 바뀌어요. ② 「뒤집기」를 고르면 행렬식이 ', b('음수'), '가 되고 칠한 정사각형의 색이 바뀌어요(방향이 뒤집힘). ③ 「사영」은 행렬식이 0 — 평면이 직선으로 납작해져서 되돌릴 수 없어요.')),
      formula({ title: '수식 해부: 행렬을 곱한다는 것',
        tex: String.raw`\begin{bmatrix}x'\\ y'\end{bmatrix} = \begin{bmatrix}\textcolor{#4ea8de}{a} & \textcolor{#2ec4a0}{b}\\ \textcolor{#4ea8de}{c} & \textcolor{#2ec4a0}{d}\end{bmatrix}\begin{bmatrix}x\\ y\end{bmatrix} = x\begin{bmatrix}\textcolor{#4ea8de}{a}\\ \textcolor{#4ea8de}{c}\end{bmatrix} + y\begin{bmatrix}\textcolor{#2ec4a0}{b}\\ \textcolor{#2ec4a0}{d}\end{bmatrix}`,
        read: '점 (x, y) 에 행렬을 곱하면, 첫째 열 (a, c) 를 x 번, 둘째 열 (b, d) 를 y 번 더한 곳으로 가요.',
        legend: [
          { sym: '\\begin{bmatrix}a\\\\ c\\end{bmatrix}', color: '#4ea8de', text: '첫째 열 — 기본 방향 (1, 0) 이 도착하는 곳(파란 화살표)' },
          { sym: '\\begin{bmatrix}b\\\\ d\\end{bmatrix}', color: '#2ec4a0', text: '둘째 열 — 기본 방향 (0, 1) 이 도착하는 곳(초록 화살표)' },
          { sym: 'x,\\ y', color: '#3a3550', text: '원래 점의 좌표 — 새 점은 두 화살표를 x 배, y 배 해서 이어 붙인 위치' },
        ],
        note: '격자 한 칸 한 칸이 두 화살표가 만드는 평행사변형으로 바뀌는 것을 보세요. 이게 「선형 변환」: 직선은 직선으로, 원점은 원점에 그대로, 평행선은 평행선으로.' }),
      card({ title: '행렬식과 고유벡터', emoji: '📐', tag: '관찰' },
        p('분홍(또는 주황) 정사각형은 원래 한 변이 1 인 칸이에요. 변환 뒤 이 칸의 ', b('넓이'), '가 곧 ', em('행렬식'), '의 절댓값이에요. 보라 점선은 ', em('고유벡터'), ' 방향 — 변환해도 ', b('방향이 안 바뀌고 길이만'), ' 배(고유값 λ)가 되는 특별한 직선이에요.'), 식칸2),
      formula({ title: '수식 해부: 행렬식과 고유벡터',
        tex: String.raw`\textcolor{#ff6f91}{\det A} = \textcolor{#4ea8de}{a}\textcolor{#2ec4a0}{d} - \textcolor{#2ec4a0}{b}\textcolor{#4ea8de}{c}, \qquad A\,\textcolor{#8b7cf6}{\mathbf{v}} = \textcolor{#f6bd16}{\lambda}\,\textcolor{#8b7cf6}{\mathbf{v}}`,
        read: '행렬식은 ad 빼기 bc. 고유벡터 v 는 A 를 곱해도 v 의 방향 그대로이고, 길이만 λ 배가 되는 벡터.',
        legend: [
          { sym: 'ad-bc', color: '#ff6f91', text: '평행사변형(두 열이 만드는 도형)의 부호 있는 넓이. 0 이면 납작해짐, 음수면 뒤집힘' },
          { sym: '\\mathbf{v}', color: '#8b7cf6', text: '고유벡터 — 방향이 유지되는 특별한 방향(보라 점선)' },
          { sym: '\\lambda', color: '#f6bd16', text: '고유값 — 그 방향으로 늘어나는 배율. 음수면 반대로 뒤집힌 채 늘어난다' },
        ],
        note: '고유값 두 개의 곱 λ₁·λ₂ 가 행렬식과 같아요(위 계기판에서 확인해 보세요). 회전 행렬처럼 모든 방향이 돌아가면 실수 고유벡터가 없어요.' }),
      card({ title: '대각 행렬: 가장 다루기 쉬운 변환', emoji: '🧮', tag: '6.2' },
        p('대각 행렬은 대각선 밖이 모두 0 인 행렬이에요. 축 방향으로만 늘이고 줄일 뿐 ', b('비틀지 않아요'), '. 그래서 곱하기가 아주 쉬워요 — 각 숫자를 따로 거듭제곱하면 되니까요. 「대각 행렬」 단추로 맞춘 뒤 거듭제곱 n 을 키워 보세요.'),
        h('div', { class: 'btn-row' }, button('대각 행렬로 만들기 (b = c = 0)', () => { A[0][1] = 0; A[1][0] = 0; sB.set(0, false); sC.set(0, false); 그리기(); 대각그리기(); }, { kind: 'mint' })),
        sN.el, 대각칸),
      deeper('일반 행렬을 대각 행렬로 바꿀 수 있을까? — 고유값 분해와 SVD 예고',
        p('대칭 행렬 S 는 항상 서로 수직인 고유벡터를 가져서 ', b('S = Q Λ Qᵀ'), ' (돌리고 · 축 따라 늘이고 · 되돌리기)로 쓸 수 있어요. 마지막 「대칭 행렬」 단추를 눌러 보세요 — 보라 점선 두 개가 서로 수직이에요.'),
        p('하지만 「기울이기」나 직사각형 행렬은 이게 안 돼요. 그래서 ', b('어떤 행렬이든'), ' 「돌리고–늘이고–돌리고」로 쪼개는 방법이 필요하고, 그것이 다음 레슨들의 ', em('특이값 분해(SVD)'), '예요.')),
      quiz('u7-matrix-transform', [
        { q: '행렬 [[2,0],[0,3]] 이 격자의 넓이를 바꾸는 배율(행렬식)은?', options: ['6', '5', '1', '0'], answer: 0, explain: 'ad − bc = 2·3 − 0 = 6. 가로 2배, 세로 3배.' },
        { q: '행렬 [[1,2],[2,4]] 의 행렬식과 의미는?', options: ['0 — 평면이 직선으로 납작해진다', '4 — 넓이가 4배', '−2 — 뒤집힌다', '1 — 변화 없음'], answer: 0, explain: 'ad − bc = 4 − 4 = 0. 두 열이 같은 방향이라 평면이 한 직선으로 눌려요.' },
        { q: '행렬의 첫째 열 (a, c) 가 뜻하는 것은?', options: ['(1, 0) 이 옮겨 가는 곳', '(0, 1) 이 옮겨 가는 곳', '행렬식', '고유값'], answer: 0, explain: 'A·(1,0) = (a, c) 이니까요.' },
        { q: '행렬식이 음수이면 도형은 어떻게 되는가?', options: ['좌우(방향)가 뒤집힌다', '무조건 작아진다', '사라진다', '회전하지 않는다'], answer: 0, explain: '음수 = 거울에 비친 것처럼 방향이 뒤집힌 변환(넓이는 절댓값만큼).' },
      ]),
    );

    // 그림
    const g = plot(칸, { height: 440, xmin: -4.5, xmax: 4.5, ymin: -4.5, ymax: 4.5, equal: true, pad: { l: 30, r: 10, t: 10, b: 28 } });
    const M = () => lerpMat2(A, t);
    const 옮김 = (Mt, pts) => pts.map((q) => apply2(Mt, q));
    g.render = () => {
      const Mt = M(), d = det2(Mt), eg = eig2(A);
      g.clear(); g.axes({ grid: false, xticks: true, yticks: true });
      for (let k = -8; k <= 8; k++) {            // 일그러진 격자
        const 굵게 = k === 0;
        const a1 = apply2(Mt, [k, -8]), a2 = apply2(Mt, [k, 8]), b1 = apply2(Mt, [-8, k]), b2 = apply2(Mt, [8, k]);
        g.seg(a1[0], a1[1], a2[0], a2[1], { color: 굵게 ? '#b7aecb' : '#d9cff0', width: 굵게 ? 2 : 1 });
        g.seg(b1[0], b1[1], b2[0], b2[1], { color: 굵게 ? '#b7aecb' : '#d9cff0', width: 굵게 ? 2 : 1 });
      }
      if (eg) eg.vectors.forEach((v) => g.seg(-v[0] * 9, -v[1] * 9, v[0] * 9, v[1] * 9, { color: 고유색, width: 2, dash: [7, 5] }));
      g.poly(옮김(Mt, [[0, 0], [1, 0], [1, 1], [0, 1]]), { fill: d < 0 ? '#f6bd16' : '#ff6f91', alpha: 0.38, stroke: d < 0 ? '#c99700' : '#ff6f91', width: 2 });
      const 선 = (pts, c, w = 3) => { const q = 옮김(Mt, pts); g.line(q.map((v) => v[0]), q.map((v) => v[1]), { color: c, width: w }); };
      선(도형.face, '#6a4c93', 3); 선(도형.eyeL, '#6a4c93', 3); 선(도형.eyeR, '#6a4c93', 3); 선(도형.mouth, d < 0 ? '#c2306a' : '#ff6f91', 4);
      g.arrow(0, 0, Mt[0][0], Mt[1][0], { color: 열1, width: 4 }); g.arrow(0, 0, Mt[0][1], Mt[1][1], { color: 열2, width: 4 });
      // 끌 수 있는 목표 점(완성 위치)
      g.points([[A[0][0], A[1][0]]], { color: '#ffffff', stroke: 열1, strokeWidth: 3, r: 9 }); g.points([[A[0][1], A[1][1]]], { color: '#ffffff', stroke: 열2, strokeWidth: 3, r: 9 });
      g.text(A[0][0] + 0.25, A[1][0] + 0.3, '(a, c)', { color: 열1, bold: true, size: 13 }); g.text(A[0][1] + 0.25, A[1][1] + 0.3, '(b, d)', { color: 열2, bold: true, size: 13 });
    };
    let 잡음 = -1;
    g.onPointer({
      down: (x, y) => { 잡음 = g.nearest([[A[0][0], A[1][0]], [A[0][1], A[1][1]]], x, y, 22); },
      move: (x, y, e, 눌림) => { if (!눌림 || 잡음 < 0) return; const v = (q) => Math.max(-3, Math.min(3, Math.round(q * 20) / 20)); if (잡음 === 0) { A[0][0] = v(x); A[1][0] = v(y); sA.set(A[0][0], false); sC.set(A[1][0], false); } else { A[0][1] = v(x); A[1][1] = v(y); sB.set(A[0][1], false); sD.set(A[1][1], false); } 그리기(); },
      up: () => { 잡음 = -1; },
    });
    function 그리기() {
      g.redraw();
      const d = det2(M()), eg = eig2(A);
      계기.set('det', fmt(d, 2)); 계기.set('tr', fmt(t, 2));
      계기.set('l1', eg ? fmt(1 + t * (eg.values[0] - 1), 2) : '복소수'); 계기.set('l2', eg ? fmt(1 + t * (eg.values[1] - 1), 2) : '복소수');
      fill(식칸, tex(String.raw`M = \begin{bmatrix}\textcolor{#4ea8de}{${fmt(M()[0][0], 2)}} & \textcolor{#2ec4a0}{${fmt(M()[0][1], 2)}}\\ \textcolor{#4ea8de}{${fmt(M()[1][0], 2)}} & \textcolor{#2ec4a0}{${fmt(M()[1][1], 2)}}\end{bmatrix}, \quad \det M = \textcolor{#ff6f91}{${fmt(d, 2)}}`, true));
      fill(식칸2, h('div', { style: { fontSize: '15px', fontWeight: 600, lineHeight: 1.7, color: '#3a3550' } },
        d > 1e-9 ? `넓이가 ${fmt(Math.abs(d), 2)} 배 (${Math.abs(d) > 1 ? '커짐' : Math.abs(d) < 1 ? '작아짐' : '그대로'}) · 방향은 유지돼요.` : d < -1e-9 ? `넓이가 ${fmt(Math.abs(d), 2)} 배 · 방향이 뒤집혔어요(행렬식이 음수).` : '행렬식이 0 — 평면이 직선(또는 점)으로 납작해졌어요. 이런 행렬은 되돌릴 수 없어요(역행렬 없음).',
        h('br'), eg ? (eg.vectors.length === 2 ? `고유 방향 ${eg.vectors.map((v, i) => `(${fmt(v[0], 2)}, ${fmt(v[1], 2)}) 배율 ${fmt(eg.values[i], 2)}`).join('  /  ')}` : `고유 방향이 하나뿐이에요: (${fmt(eg.vectors[0][0], 2)}, ${fmt(eg.vectors[0][1], 2)}), 배율 ${fmt(eg.values[0], 2)}`) : '실수 고유벡터가 없어요(모든 방향이 돌아가는 회전 같은 변환).'));
      대각그리기();
    }
    function 대각그리기() {
      const 대각 = Math.abs(A[0][1]) < 1e-9 && Math.abs(A[1][0]) < 1e-9, D = (v) => fmt(v ** n, 3);
      fill(대각칸, 대각 ? tex(String.raw`D^{${n}} = \begin{bmatrix}${fmt(A[0][0], 2)} & 0\\ 0 & ${fmt(A[1][1], 2)}\end{bmatrix}^{${n}} = \begin{bmatrix}\textcolor{#4ea8de}{${D(A[0][0])}} & 0\\ 0 & \textcolor{#2ec4a0}{${D(A[1][1])}}\end{bmatrix}`, true)
        : h('div', { style: { color: '#c2306a', fontWeight: 700 } }, '지금 행렬은 대각 행렬이 아니에요(b 나 c 가 0 이 아니에요). 위의 버튼으로 b = c = 0 으로 만들어 보세요. 대각이 아니면 거듭제곱은 행렬 곱을 n 번 해야 해서 훨씬 번거로워요.'));
    }
    그리기();
  },
};
