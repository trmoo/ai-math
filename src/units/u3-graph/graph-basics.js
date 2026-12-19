/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 3-1 그래프: 노드·엣지·피처 — 그림으로 그린 관계와 표(인접 행렬)가 늘 같은 것의 두 얼굴임을 직접 확인한다.
import { h, p, b, em, say, card, lab, slider, segmented, toggle, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색, 팔레트, colorMap } from '../../lib/plot.js';
import { fmt, matmul } from '../../lib/math.js';
import { adjacency, degrees, toggleEdge, removeNode } from './calc.js';
import { drawGraph, 글자, 노드찾기 } from './view.js';

export default {
  id: 'graph-basics', title: '그래프: 노드·엣지·피처', emoji: '🕸️',
  summary: '점(노드)과 선(엣지)으로 관계를 그리고, 같은 정보를 표(인접 행렬)로 적어 봐요.',
  render(root) {
    let 노드 = [{ x: 2, y: 4.2, f: 6 }, { x: 5, y: 5, f: 3 }, { x: 8, y: 4, f: 5 }, { x: 3.2, y: 1.6, f: 1 }, { x: 6.8, y: 1.5, f: 2 }];
    let 간선 = [[0, 1], [1, 2], [0, 3], [3, 4], [1, 4], [2, 4]];
    let 방향 = false, 모드 = 'move', 선택 = 0, 대기 = -1, 제곱 = false, 끌기 = -1;

    const m모드 = segmented({ label: '도구', options: [{ value: 'move', label: '✋ 옮기기·고르기' }, { value: 'node', label: '➕ 노드 놓기' }, { value: 'edge', label: '🔗 노드 둘 눌러 잇기' }, { value: 'del', label: '🗑 노드 지우기' }], value: 모드, onChange: (v) => { 모드 = v; 대기 = -1; 전부(); } });
    const t방향 = toggle({ label: '방향 있는 그래프(화살표)', value: false, onChange: (v) => { 방향 = v; 전부(); } });
    const t제곱 = toggle({ label: '표를 A 대신 A²(걸어서 2칸 가는 길의 수)로 보기', value: false, onChange: (v) => { 제곱 = v; 표그리기(); } });
    const sF = slider({ label: '고른 노드의 피처 값(하루 SNS 사용 시간)', min: 0, max: 8, step: 1, value: 노드[0].f, fmt: (v) => v + '시간', color: '#f6bd16', onInput: (v) => { if (노드[선택]) { 노드[선택].f = v; 전부(); } } });
    const 계기 = readouts([{ key: 'n', label: '노드 수 |V|', color: 색.sky }, { key: 'm', label: '엣지 수 |E|', color: 색.pink }, { key: 'sel', label: '고른 노드의 차수', color: 색.mint }, { key: 'dens', label: '연결 밀도', color: 색.lilac }]);
    const 칸그림 = h('div'), 칸표 = h('div'), 칸피처 = h('div');

    root.append(
      say(p('🌐 친구 관계, 지하철 노선, 웹 페이지의 링크… 세상엔 「무엇과 무엇이 이어져 있나」가 중요한 자료가 많아요. 이런 자료를 담는 그릇이 ', b('그래프'), '예요.'),
        p('그래프 = ', b('노드'), '(점, 사람·역·페이지) + ', b('엣지'), '(선, 관계) + 노드가 가진 값인 ', b('피처'), '. 아래 그림은 우리 반 친구들의 가상 SNS 예요.')),
      card({ title: '실험실: 그래프를 직접 그리고 표로 읽기', emoji: '🎨', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, m모드.el, t방향.el, sF.el, button('🧹 간선 모두 지우기', () => { 간선 = []; 전부(); }, { kind: 'ghost' })), 계기.el, 칸그림)),
      note('try', p('① 「🔗 잇기」 도구로 노드 둘을 차례로 눌러 보세요(다시 이으면 지워져요). ② 오른쪽 표의 ', b('칸을 눌러도'), ' 엣지가 생기고 사라져요. ③ 방향을 켜면 표가 비대칭이 돼요. ④ 노드를 눌러 고르면 그 줄·칸이 노랗게 칠해져요.')),
      card({ title: '같은 그래프의 두 얼굴: 인접 행렬', emoji: '🔢', tag: '그림 ⇄ 표' },
        p('노드가 n 개면 n × n 표를 만들어 「i 에서 j 로 가는 엣지가 있으면 1」을 적어요. 이 표를 ', b('인접 행렬 A'), '라 해요. 컴퓨터는 그림 대신 이 표(숫자)를 다뤄요.'),
        t제곱.el, 칸표),
      card({ title: '노드의 피처(특징)와 차수', emoji: '🏷️' },
        p('노드마다 숫자(피처)를 달 수 있어요. 아래는 노드 → 피처 값 X 와 차수예요. 3단원의 뒷 레슨(메시지 전달·GNN)에서 이 피처가 이웃끼리 섞여요.'), 칸피처),
      formula({ title: '수식 해부: 그래프와 인접 행렬',
        tex: String.raw`G=(\textcolor{#4ea8de}{V},\,\textcolor{#ff6f91}{E}),\qquad \textcolor{#8b7cf6}{A_{ij}}=\begin{cases}1 & (i\to j)\in E\\ 0 & \text{아니면}\end{cases},\qquad \textcolor{#2ec4a0}{d_i}=\sum_{j} A_{ij}`,
        read: 'G 는 노드 집합 V 와 엣지 집합 E. 인접 행렬의 i행 j열은 i 에서 j 로 가는 엣지가 있으면 1, 없으면 0. 차수 d_i 는 i 행의 합.',
        legend: [
          { sym: 'V', color: '#4ea8de', text: '노드(Vertex)의 집합 — 위 그림의 원들' },
          { sym: 'E', color: '#ff6f91', text: '엣지(Edge)의 집합 — 선(화살표)들' },
          { sym: 'A_{ij}', color: '#8b7cf6', text: '표의 한 칸. 무방향 그래프면 A_ij = A_ji (표가 대각선 기준 대칭)' },
          { sym: 'd_i', color: '#2ec4a0', text: '차수 — 노드 i 에 붙은 엣지 수(방향 그래프는 들어오는 수·나가는 수를 따로 센다)' },
        ],
        note: 'A² 의 (i, j) 칸은 「i 에서 j 까지 엣지 2개를 지나 걸어가는 방법의 수」예요. A^k 는 k 걸음! 위에서 A² 로 바꿔 직접 확인해 보세요.' }),
      deeper('인접 행렬 vs 인접 리스트',
        p('노드가 100만 개인 SNS 의 표는 100만 × 100만 = 1조 칸! 그런데 한 사람의 친구는 겨우 수백 명이라 칸 대부분이 0 이에요(희소). 그래서 큰 그래프는 「각 노드의 이웃 목록(인접 리스트)」으로 저장하는 게 효율적이에요. 하지만 수학적 분석(행렬 곱, 고윳값)은 인접 행렬이 편해요.')),
      quiz('u3-graph-basics', [
        { q: '무방향 그래프의 인접 행렬에 대해 맞는 것은?', options: ['대각선을 기준으로 대칭이다', '모든 칸이 1 이다', '항상 대각선만 1', '대칭일 수 없다'], answer: 0, explain: 'A 와 B 가 이어졌다면 B 와 A 도 이어졌으므로 A_ij = A_ji.' },
        { q: '노드 4 개, 엣지 3 개짜리 무방향 그래프의 인접 행렬 전체 합(모든 칸의 합)은?', options: ['6', '3', '12', '9'], answer: 0, explain: '엣지 하나가 표에 두 칸(ij 와 ji)을 채워 3×2=6. 이게 「차수의 합 = 엣지 수의 2배」예요.' },
        { q: 'A² 의 (i, j) 칸이 3 이라면?', options: ['i 에서 j 까지 엣지 두 개로 가는 길이 3 가지', 'i 와 j 가 3 번 이어짐', 'j 의 차수가 3', 'i 의 피처가 3'], answer: 0, explain: '행렬 곱 Σₖ A_ik A_kj 는 중간 정류장 k 를 거치는 길을 세요.' },
      ]),
    );

    const 그림 = plot(칸그림, { height: 380, xmin: 0, xmax: 10, ymin: 0, ymax: 6.4, pad: { l: 8, r: 8, t: 8, b: 8 } });
    function 그림그리기() {
      그림.clear();
      const dg = degrees(노드.length, 간선, 방향);
      drawGraph(그림, 노드, 간선, {
        directed: 방향, r: (i) => 18 + 노드[i].f * 2.2,
        fill: (i) => 팔레트[i % 팔레트.length], label: (i) => 글자(i),
        outline: (i) => (i === 선택 ? '#f6bd16' : i === 대기 ? '#2ec4a0' : null),
        edgeWidth: () => 3,
      });
      const n = 노드.length, m = 간선.length;
      계기.set('n', n); 계기.set('m', m); 계기.set('sel', 노드[선택] ? (방향 ? `들어옴 ${dg.inn[선택]} · 나감 ${dg.out[선택]}` : dg.deg[선택]) : '—');
      계기.set('dens', n > 1 ? fmt(m / (방향 ? n * (n - 1) : n * (n - 1) / 2) * 100, 0) + '%' : '—');
    }
    그림.render = 그림그리기;
    그림.onPointer({
      down(x, y) {
        const i = 노드찾기(그림, 노드, x, y, 28);
        if (모드 === 'node') { if (i < 0 && 노드.length < 10) { 노드.push({ x: Math.min(9.6, Math.max(0.4, x)), y: Math.min(6, Math.max(0.4, y)), f: 3 }); 선택 = 노드.length - 1; sF.set(3, false); 전부(); } return; }
        if (모드 === 'del') { if (i >= 0 && 노드.length > 1) { 노드.splice(i, 1); 간선 = removeNode(간선, i); 선택 = Math.min(선택, 노드.length - 1); 전부(); } return; }
        if (모드 === 'edge') { if (i < 0) { 대기 = -1; 전부(); return; } if (대기 < 0) 대기 = i; else { if (대기 !== i) 간선 = toggleEdge(간선, 대기, i, 방향); 대기 = -1; } 전부(); return; }
        if (i >= 0) { 선택 = i; 끌기 = i; sF.set(노드[i].f, false); 전부(); }
      },
      move(x, y, e, 누름) { if (누름 && 끌기 >= 0 && 모드 === 'move') { 노드[끌기].x = Math.min(9.6, Math.max(0.4, x)); 노드[끌기].y = Math.min(6, Math.max(0.4, y)); 그림.redraw(); } },
      up() { 끌기 = -1; },
    });

    function 표그리기() {
      const n = 노드.length, A0 = adjacency(n, 간선, 방향), A = 제곱 ? matmul(A0, A0) : A0;
      const 최대 = Math.max(1, ...A.flat());
      const 칸크기 = n > 7 ? '34px' : '42px';
      const 머리 = h('tr', {}, h('th'), ...노드.map((_, j) => h('th', { style: { color: j === 선택 ? '#c98e00' : undefined, padding: '2px 4px' } }, 글자(j))));
      const 줄들 = A.map((row, i) => h('tr', {}, h('th', { style: { color: i === 선택 ? '#c98e00' : undefined, padding: '2px 6px' } }, 글자(i)),
        ...row.map((v, j) => h('td', {
          style: { width: 칸크기, height: 칸크기, textAlign: 'center', fontWeight: 800, borderRadius: '8px', cursor: 제곱 ? 'default' : 'pointer', userSelect: 'none',
            background: i === 선택 || j === 선택 ? (v ? '#ffe9a8' : '#fff6d6') : v ? `rgba(139,124,246,${0.18 + 0.6 * v / 최대})` : '#f4f2fb', color: v ? '#3a3550' : '#b7b2cc' },
          onClick: () => { if (!제곱) { 간선 = toggleEdge(간선, i, j, 방향); 전부(); } },
        }, v)),
      ));
      fill(칸표, h('div', { style: { overflowX: 'auto' } }, h('table', { style: { borderCollapse: 'separate', borderSpacing: '3px', margin: '0 auto' } }, 머리, ...줄들)),
        h('p', { style: { textAlign: 'center', fontSize: '.9em', opacity: 0.8 } }, 제곱 ? 'A² : (i, j) 칸 = i 에서 j 로 엣지 2개를 걸어가는 방법의 수' : '1 = 엣지 있음 · 칸을 누르면 바뀌어요' + (방향 ? ' (i행 → j열 방향)' : ' (무방향이라 대칭으로 함께 바뀌어요)')));
    }
    function 피처그리기() {
      const dg = degrees(노드.length, 간선, 방향);
      const 행 = 노드.map((n, i) => h('tr', { style: { background: i === 선택 ? '#fff6d6' : undefined } },
        h('td', { style: { padding: '4px 10px', fontWeight: 800 } }, 글자(i)), h('td', { style: { padding: '4px 10px' } }, n.f + '시간'),
        h('td', { style: { padding: '4px 10px' } }, 방향 ? `${dg.inn[i]} / ${dg.out[i]}` : dg.deg[i]),
        h('td', { style: { padding: '4px 10px' } }, h('div', { style: { height: '12px', width: n.f * 14 + 'px', background: 색.pink, borderRadius: '6px' } }))));
      fill(칸피처, h('table', { style: { borderCollapse: 'collapse', margin: '0 auto' } }, h('tr', { style: { textAlign: 'left' } }, h('th', {}, '노드'), h('th', {}, '피처 x'), h('th', {}, 방향 ? '차수(들어옴/나감)' : '차수'), h('th', {}, '크기')), ...행));
    }
    function 전부() { 그림.redraw(); 표그리기(); 피처그리기(); }
    표그리기(); 피처그리기();
  },
};
