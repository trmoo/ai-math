/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 8-2 문서를 벡터로 — 낱말 개수(BoW)·TF-IDF 행렬을 만들고, 코사인 유사도로 「비슷한 문장」을 찾는다. 3D 낱말 공간 포함.
import { h, p, b, em, say, card, lab, slider, segmented, toggle, readouts, formula, quiz, note, deeper, fill, cols } from '../../lib/ui.js';
import { plot, 색, 팔레트, colorMap } from '../../lib/plot.js';
import { scene3d } from '../../lib/three3d.js';
import { fmt, dot, norm, cosine } from '../../lib/math.js';
import { tokenize, buildVocab, bowMatrix, tfidfMatrix, idfVector, cosineMatrix } from './calc.js';

const 기본문장 = ['고양이는 생선을 좋아해요', '강아지는 고기를 좋아해요', '고양이는 낮잠을 자요', '강아지는 산책을 좋아해요', '나는 어제 영화를 봤어요', '친구도 어제 영화를 봤어요'];

export default {
  id: 'vectors', title: '문서를 벡터로: BoW·TF-IDF·코사인', emoji: '🧮',
  summary: '컴퓨터는 글을 못 읽어요. 낱말을 세어 숫자 줄(벡터)로 바꾸고, 두 벡터의 「각도」로 닮은 정도를 재요.',
  render(root) {
    let 문장 = 기본문장.slice(), 방식 = 'bow', 선택 = 0, 셋 = [0, 1, 2];
    const 상자들 = 문장.map((s, i) => { const t = h('input', { type: 'text', style: { flex: 1, font: 'inherit', fontSize: '14px', padding: '6px 10px', borderRadius: '10px', border: '2px solid #e6dcf7', background: '#fffdf8', minWidth: 0 } }); t.value = s; t.addEventListener('input', () => { 문장[i] = t.value; 갱신(); }); return h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, h('b', { style: { color: 팔레트[i], width: '28px' } }, 'D' + (i + 1)), t); });
    const s방식 = segmented({ label: '숫자 매기는 법', options: [{ value: 'bow', label: '🎒 BoW(개수)' }, { value: 'tfidf', label: '⚖️ TF-IDF(희귀할수록 가중)' }], value: 방식, onChange: (v) => { 방식 = v; 갱신(); } });
    const 행렬칸 = h('div', { style: { overflowX: 'auto' } }), 열지도칸 = h('div'), 두벡터칸 = h('div'), 삼차칸 = h('div');
    const 계기 = readouts([{ key: 'V', label: '낱말 수(벡터 길이)', color: 색.sky }, { key: 'best', label: '가장 닮은 두 문장', color: 색.pink }]);
    let M = [], 어휘 = [], C = [], idf = [];

    function 갱신() {
      const 토큰들 = 문장.map((s) => tokenize(s, { particles: true }));
      어휘 = buildVocab(토큰들);
      const B = bowMatrix(토큰들, 어휘.length ? 어휘 : ['']); idf = idfVector(B);
      M = 방식 === 'bow' ? B : tfidfMatrix(B);
      C = cosineMatrix(M.map((r) => (r.some((x) => x) ? r : r.map(() => 0))));
      let 최고 = -1, 쌍 = '—';
      for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) if (C[i][j] > 최고 + 1e-12) { 최고 = C[i][j]; 쌍 = `D${i + 1} ↔ D${j + 1} (${fmt(C[i][j], 2)})`; }
      계기.set('V', 어휘.length + '개'); 계기.set('best', 쌍);
      표그리기(); 열지도.redraw(); 셋갱신(); 선택칸갱신();
    }
    function 표그리기() {
      const 최대 = Math.max(1e-9, ...M.flat());
      const 색칸 = colorMap(0, 최대, '#ffffff', '#8bc7f0');
      const th = (t, st = {}) => h('th', { style: { padding: '3px 6px', fontSize: '12px', background: '#f3edff', whiteSpace: 'nowrap', ...st } }, t);
      const td = (v, 배경) => h('td', { style: { padding: '3px 6px', textAlign: 'center', fontSize: '12px', background: 배경, borderBottom: '1px solid #f0eaf8', minWidth: '34px' } }, v);
      fill(행렬칸, h('table', { style: { borderCollapse: 'collapse', margin: '0 auto' } },
        h('tr', {}, th(''), 어휘.map((w) => th(w))),
        M.map((row, i) => h('tr', {}, th('D' + (i + 1), { color: 팔레트[i] }), row.map((v) => td(v === 0 ? '·' : (방식 === 'bow' ? v : fmt(v, 2)), 색칸(v)))))));
    }
    function 선택칸갱신() { 두벡터갱신(); }

    // 코사인 열지도
    const 열지도 = plot(열지도칸, { height: 330, pad: { l: 34, r: 10, t: 24, b: 8 }, xmin: 0, xmax: 6, ymin: 0, ymax: 6 });
    열지도.render = () => {
      열지도.clear(); const n = 문장.length;
      열지도.heat(C.slice().map((r) => r), { x0: 0, x1: n, y0: 0, y1: n, map: colorMap(0, 1, '#ffffff', '#ff6f91') });
      for (let i = 0; i < n; i++) {
        열지도.text(i + 0.5, n + 0.35, 'D' + (i + 1), { size: 12, color: 팔레트[i], bold: true });
        열지도.text(-0.4, n - i - 0.5, 'D' + (i + 1), { size: 12, color: 팔레트[i], bold: true });
        for (let j = 0; j < n; j++) 열지도.text(j + 0.5, n - i - 0.5, fmt(C[i][j], 2), { size: 12, color: C[i][j] > 0.6 ? '#fff' : '#3a3550' });
      }
    };
    열지도.setRange({ xmin: -0.8, xmax: 문장.length, ymin: 0, ymax: 문장.length + 0.7 });

    /* 두 벡터 끌기 데모 */
    let A = [3, 1.2], B = [1.2, 3];
    const 계기2 = readouts([{ key: 'ang', label: '두 벡터 사이 각 θ', color: 색.lilac }, { key: 'cos', labelTex: '\\cos\\theta', label: '(코사인 유사도)', color: 색.pink }, { key: 'dot', label: '내적 a·b', color: 색.mint }]);
    const 두 = plot(두벡터칸, { height: 330, xmin: -4, xmax: 4, ymin: -4, ymax: 4, equal: true, pad: { l: 20, r: 20, t: 14, b: 20 } });
    function 두벡터갱신() { 두.redraw(); }
    두.render = () => {
      두.clear(); 두.axes({ xticks: false, yticks: false });
      const 각a = Math.atan2(A[1], A[0]), 각b = Math.atan2(B[1], B[0]);
      let d = 각b - 각a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      const pts = []; for (let t = 0; t <= 1.001; t += 0.05) pts.push([0.9 * Math.cos(각a + d * t), 0.9 * Math.sin(각a + d * t)]);
      두.line(pts.map((q) => q[0]), pts.map((q) => q[1]), { color: 색.lilac, width: 3 });
      두.arrow(0, 0, A[0], A[1], { color: 색.sky, width: 4 }); 두.arrow(0, 0, B[0], B[1], { color: 색.pink, width: 4 });
      두.points([A, B], { r: 9, color: 색.ink }); 두.text(A[0], A[1] + 0.35, 'a', { color: 색.sky, bold: true, size: 16 }); 두.text(B[0], B[1] + 0.35, 'b', { color: 색.pink, bold: true, size: 16 });
      const m = 각a + d / 2; 두.text(1.35 * Math.cos(m), 1.35 * Math.sin(m), 'θ', { color: 색.lilac, bold: true, size: 17 });
      const c = cosine(A, B); 계기2.set('ang', fmt(Math.abs(d) * 180 / Math.PI, 1) + '°'); 계기2.set('cos', fmt(c, 3)); 계기2.set('dot', fmt(dot(A, B), 2));
    };
    let 잡음 = -1;
    두.onPointer({ down(x, y) { 잡음 = 두.nearest([A, B], x, y, 26); }, move(x, y, e, 눌림) { if (!눌림 || 잡음 < 0) return; const v = [Math.max(-3.8, Math.min(3.8, x)), Math.max(-3.8, Math.min(3.8, y))]; if (잡음 === 0) A = v; else B = v; 두.redraw(); }, up() { 잡음 = -1; } });

    /* 3D 낱말 공간 */
    const 선택들 = [0, 1, 2].map((k) => { const sel = h('select', { style: { font: 'inherit', padding: '4px 8px', borderRadius: '8px', border: '2px solid #e6dcf7' }, onChange: () => { 셋[k] = Number(sel.value); 셋갱신(); } }); return sel; });
    const s3 = { s: null, 화살: [], 이름: [] };
    function 셋갱신() {
      선택들.forEach((sel, k) => { if (sel.options.length !== 어휘.length) { fill(sel, 어휘.map((w, i) => h('option', { value: i }, w))); } sel.value = String(Math.min(셋[k], Math.max(0, 어휘.length - 1))); 셋[k] = Number(sel.value); });
      if (!s3.s) return;
      s3.화살.forEach((a, i) => { const v = 셋.map((j) => (M[i] ? M[i][j] || 0 : 0)); a.set([0, 0, 0], v); });
      s3.이름.forEach((l, i) => { const v = 셋.map((j) => (M[i] ? M[i][j] || 0 : 0)); l.position.set(v[0] * 1.08, v[1] * 1.08, v[2] * 1.08 + 0.15); });
    }

    root.append(
      say(p('컴퓨터는 「고양이는 생선을 좋아해요」를 읽을 줄 몰라요. 그래서 문장을 ', b('숫자 줄(벡터)'), '로 바꿔요. 가장 쉬운 방법은 ', b('낱말 가방(Bag of Words)'), ': 문장에 어떤 낱말이 몇 번 들어 있는지 세는 거예요.'),
        p('그다음 두 문장이 ', em('얼마나 닮았나'), '를 어떻게 잴까요? 숫자 줄을 화살표로 보고 ', b('두 화살표 사이의 각도'), '를 재면 돼요!')),
      card({ title: '실험실 1: 문장을 숫자 표로', emoji: '🧮', tag: '직접 해 보기' },
        p('아래 문장을 마음대로 고쳐 보세요. 표의 한 줄이 문서 하나의 벡터예요(진할수록 큰 값).'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } }, s방식.el, 상자들), 계기.el, 행렬칸)),
      note('idea', p(b('TF-IDF'), '는 「모든 문서에 나오는 흔한 말(예: 좋아해요)」은 덜, 「몇 문서에만 나오는 특별한 말(예: 영화)」은 더 크게 쳐 줘요. 버튼으로 바꿔 보며 표의 색이 어떻게 달라지는지 봐요.')),
      card({ title: '실험실 2: 닮은 정도 지도(코사인 유사도)', emoji: '🗺️', tag: '히트맵' },
        p('모든 문장 쌍의 코사인 유사도예요. 1 에 가까울수록(분홍) 닮았고, 0(흰색)이면 겹치는 낱말이 없어요.'), 열지도칸),
      card({ title: '실험실 3: 각도가 곧 닮은 정도', emoji: '📐', tag: '끌기' },
        p('파란 점(a)과 분홍 점(b)을 마우스로 끌어 보세요. 방향이 같으면 θ=0°, cos θ=1. 수직이면 cos θ=0. 반대면 −1. ', b('길이는 상관없고 방향만'), ' 본다는 점이 핵심이에요(문서가 길어도 같은 내용이면 닮은 문서).'),
        lab(h('div', {}, p('두 벡터를 끌어 보세요 👉')), 계기2.el, 두벡터칸)),
      formula({ title: '수식 해부: 코사인 유사도',
        tex: String.raw`\cos\theta = \frac{\textcolor{#2ec4a0}{\mathbf{a}\cdot\mathbf{b}}}{\textcolor{#4ea8de}{\lVert\mathbf{a}\rVert}\,\textcolor{#ff6f91}{\lVert\mathbf{b}\rVert}} = \frac{\textcolor{#2ec4a0}{\sum_i a_i b_i}}{\sqrt{\sum_i a_i^2}\,\sqrt{\sum_i b_i^2}}`,
        read: '코사인 세타는 a 와 b 의 내적을, a 의 길이와 b 의 길이의 곱으로 나눈 것.',
        legend: [
          { sym: '\\mathbf{a}\\cdot\\mathbf{b}', color: '#2ec4a0', text: '내적 — 같은 자리 숫자끼리 곱해 모두 더한다. 같은 낱말이 같이 많이 나올수록 커진다' },
          { sym: '\\lVert\\mathbf{a}\\rVert', color: '#4ea8de', text: 'a 의 길이(노름) = √(a₁²+a₂²+…). 나눠 주면 문서 길이의 영향이 사라진다' },
          { sym: '\\theta', color: '#8b7cf6', text: '두 벡터 사이의 각. θ=0° 면 cos=1(같은 방향), 90° 면 0(겹치는 낱말 없음)' },
        ],
        note: '낱말 개수는 음수가 없어서 BoW·TF-IDF 벡터의 코사인은 늘 0~1 이에요. 반면 다음 레슨의 임베딩은 음수도 있어서 −1~1 까지 가요.' }),
      card({ title: '실험실 4: 낱말 3개로 만든 3D 공간', emoji: '🧊', tag: '3D' },
        p('어휘 중 낱말 3개를 축으로 골라, 문서를 3D 화살표로 그려요. 두 화살표 사이가 좁을수록 닮은 문서예요. 실제 벡터는 낱말 수만큼(수천~수만) 차원이지만, 원리는 같아요.'),
        h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '8px' } }, h('span', { style: { color: '#ff6f91', fontWeight: 700 } }, 'x 축'), 선택들[0], h('span', { style: { color: '#2ec4a0', fontWeight: 700 } }, 'y 축'), 선택들[1], h('span', { style: { color: '#4ea8de', fontWeight: 700 } }, 'z 축'), 선택들[2]),
        삼차칸),
      deeper('왜 하필 코사인일까? 거리와 비교',
        p('두 벡터의 ', b('유클리드 거리'), '(화살표 끝점 사이 거리)도 쓸 수 있어요. 하지만 같은 내용의 글을 두 번 이어 붙이면(길이 2배) 벡터가 2배로 길어져 거리가 멀어져 버려요. 코사인은 방향만 보니 이런 영향을 받지 않아요.'),
        p('또 한계도 있어요. BoW 는 ', b('낱말의 순서와 뜻'), '을 몰라요. 「고양이가 쥐를 잡았다」와 「쥐가 고양이를 잡았다」는 같은 벡터! 그리고 「강아지」와 「개」처럼 뜻이 비슷해도 서로 다른 낱말이면 겹침 0. 이 한계를 넘는 것이 다음 레슨의 ', b('임베딩'), '이에요.')),
      quiz('u8-vectors', [
        { q: '두 문서 벡터 사이의 각이 90° 일 때 코사인 유사도는?', options: ['0', '1', '−1', '0.5'], answer: 0, explain: 'cos 90° = 0. 겹치는 낱말이 하나도 없다는 뜻이에요.' },
        { q: 'TF-IDF 에서 모든 문서에 나오는 낱말(예: 조사 같은 흔한 말)의 가중치는?', options: ['상대적으로 작다', '가장 크다', '0 이 아니라 무한대', '문서 길이와 같다'], answer: 0, explain: 'idf 는 그 낱말이 나온 문서 수가 많을수록 작아져요.' },
        { q: '문서 A 를 똑같이 두 번 이어 붙인 문서 B(벡터가 2배). 코사인 유사도 cos(A, B) 는?', options: ['1', '2', '0.5', '0'], answer: 0, explain: '방향이 같아 cos θ = 1. 길이는 코사인에 영향을 주지 않아요.' },
      ]),
    );

    // 3D 장면 만들기
    const s = scene3d(삼차칸, { height: 360, camera: [4.2, -4.8, 3.6], target: [0.8, 0.8, 0.8] });
    s.grid(8, 16); s.axes(3.2, { labels: ['x', 'y', 'z'] });
    s3.s = s;
    s3.화살 = 문장.map((_, i) => s.arrow([0, 0, 0], [0, 0, 0], { color: 팔레트[i] }));
    s3.이름 = 문장.map((_, i) => { const l = s.label('D' + (i + 1), [0, 0, 0], { color: 팔레트[i] }); s.add(l); return l; });
    갱신();
    셋 = ['좋아해요', '고양이', '영화'].map((w) => Math.max(0, 어휘.indexOf(w))); 셋갱신();
  },
};
