/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 3-5 그래프 이론의 시작: 쾨니히스베르크의 다리 — 한붓그리기가 되는 조건(홀수 차수)과, 큰 그래프를 훑는 BFS·비용 감각.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill, toast } from '../../lib/ui.js';
import { plot, 색, 팔레트 } from '../../lib/plot.js';
import { rng, fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { eulerCheck, countEulerTrails, bfs, neighbors, completeEdges } from './calc.js';

const 이름 = ['섬 K', '북쪽 강둑', '남쪽 강둑', '섬 L'];
const 위치 = [{ x: 3.1, y: 3.2 }, { x: 5.2, y: 5.4 }, { x: 5.2, y: 1.0 }, { x: 7.4, y: 3.2 }];
const 처음다리 = [[0, 1], [0, 1], [0, 2], [0, 2], [0, 3], [1, 3], [2, 3]];

export default {
  id: 'konigsberg', title: '그래프 이론의 시작: 쾨니히스베르크의 다리', emoji: '🌉',
  summary: '「다리 일곱 개를 한 번씩만 건너 산책할 수 있을까?」 — 그래프 이론이 태어난 문제와, 큰 그래프를 다루는 비용 감각.',
  render(root) {
    /* ── 오일러 ── */
    let 다리 = 처음다리.map((e) => [...e]), 모드 = 'walk', 현재 = -1, 쓴다리 = [], 경로 = [], 대기 = -1, 시도결과 = null;
    const m모드 = segmented({ label: '도구', options: [{ value: 'walk', label: '🚶 산책해 보기' }, { value: 'build', label: '🔨 다리 허물기 · 놓기' }], value: 모드, onChange: (v) => { 모드 = v; 대기 = -1; 걷기리셋(); } });
    const 상태 = h('div', { style: { padding: '10px 14px', borderRadius: '14px', background: '#f4f2fb', fontWeight: 700, minHeight: '24px' } });
    const 계기 = readouts([{ key: 'used', label: '건넌 다리 / 전체', color: 색.pink }, { key: 'odd', label: '홀수 차수 땅의 수', color: 색.coral }, { key: 'ans', label: '한붓 산책', color: 색.mint }]);
    const 칸그림 = h('div'), 칸차수 = h('div'), 칸시도 = h('div');

    /* ── BFS ── */
    const r = rng(8);
    const 만들기 = () => {
      for (let seed = 1; seed < 60; seed++) {
        const rr = rng(seed * 13), N = 24, pos = Array.from({ length: N }, () => ({ x: 0.7 + rr.rand() * 8.6, y: 0.6 + rr.rand() * 5.2 })), E = [];
        for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y) < 2.0) E.push([i, j]);
        const t = bfs(N, E, 0); if (t.order.length === N) return { pos, E };
      }
      return { pos: [], E: [] };
    };
    const 큰 = 만들기(), NB = 큰.pos.length;
    let 시작 = 0, 큐 = [0], 방문 = new Set([0]), 거리 = new Array(NB).fill(-1), 현재u = -1, 확인간선 = 0, 부모 = new Array(NB).fill(-1), 자동 = false, 누적 = 0;
    거리[0] = 0;
    const 단추B = button('▶ 자동 탐색', () => { 자동 = !자동; 단추B.textContent = 자동 ? '⏸ 멈추기' : '▶ 자동 탐색'; }, { kind: 'primary' });
    const 계기B = readouts([{ key: 'vis', label: '방문한 노드', color: 색.sky }, { key: 'chk', label: '확인한 엣지(양쪽 끝)', color: 색.pink }, { key: 'q', label: '큐에서 기다리는 노드', color: 색.mint }, { key: 'lay', label: '지금까지 가장 먼 거리', color: 색.lilac }]);
    const 칸B = h('div'), 칸큐 = h('div');
    let 규모 = 100;
    const s규모 = slider({ label: '사람(노드) 수 n', min: 2, max: 1000000, step: 1, value: 100, fmt: (v) => v.toLocaleString(), color: '#8b7cf6', onInput: (v) => { 규모 = Math.round(v); 비용(); } });
    const 칸비용 = h('div');

    root.append(
      say(p('🌉 18세기 쾨니히스베르크에는 강과 섬 때문에 땅이 넷으로 나뉘고, 그 사이에 ', b('다리가 일곱 개'), ' 있었어요. 사람들의 질문: ', em('「일곱 다리를 ', b('모두 한 번씩만'), ' 건너서 산책할 수 있을까?」')),
        p('수학자 오일러가 이 문제를 땅 = ', b('노드'), ', 다리 = ', b('엣지'), '로 단순화한 그림으로 풀었고, 이것이 ', b('그래프 이론의 시작'), '이 되었어요.')),
      card({ title: '실험실 1: 직접 산책해 보기', emoji: '🚶', tag: '직접 해 보기' },
        p('①  먼저 ', b('출발할 땅'), '(원)을 누르고, ② 건너고 싶은 ', b('다리(선)'), '를 차례로 눌러요. 건넌 다리는 번호가 붙고 색이 바뀌어요. 모든 다리를 한 번씩만 건너면 성공!'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, m모드.el, 상태, h('div', { class: 'btn-row' }, button('↩ 한 걸음 취소', 취소, { kind: 'ghost' }), button('🔄 처음부터', 걷기리셋, { kind: 'ghost' }), button('🌉 원래 7개 다리로', () => { 다리 = 처음다리.map((e) => [...e]); 걷기리셋(); }, { kind: 'mint' }))), 계기.el, 칸그림)),
      card({ title: '컴퓨터가 모든 길을 다 시도하게 하면?', emoji: '🤖', tag: '무작정 탐색' },
        p('사람은 해 보다 지치지만, 컴퓨터는 가능한 모든 산책 경로를 ', b('전부'), ' 시험해 볼 수 있어요. 그래도 이 방법은 다리가 늘면 경우의 수가 폭발해요.'),
        button('🤖 모든 경우 시도하기', 모두시도, { kind: 'pink' }), 칸시도),
      card({ title: '오일러의 발견: 땅마다 다리가 몇 개 닿는가(차수)', emoji: '🔢', tag: '차수의 홀짝' }, 칸차수),
      note('idea', p('산책 중 어떤 땅을 ', b('지나가려면'), ' 들어오는 다리와 나가는 다리가 짝으로 필요해요. 그래서 중간에 지나는 땅은 다리가 ', b('짝수 개'), '여야 해요. 홀수 개 닿는 땅은 ', em('출발점이나 도착점'), '일 수밖에 없는데, 출발·도착은 많아야 둘이죠!')),
      formula({ title: '수식 해부: 오일러 경로의 조건',
        tex: String.raw`\textcolor{#ff6f91}{\#\{\,v:\ d(v)\ \text{홀수}\,\}}\in\{0,\ 2\}\ \ \text{그리고 연결됨}\ \Longleftrightarrow\ \text{모든 엣지를 한 번씩 지나는 길이 있다},\qquad \textcolor{#4ea8de}{\sum_{v}d(v)}=2\textcolor{#8b7cf6}{|E|}`,
        read: '차수가 홀수인 노드의 수가 0 개 또는 2 개이고 전부 이어져 있다면, 모든 엣지를 한 번씩만 지나는 길이 존재한다. 차수의 합은 엣지 수의 2 배.',
        legend: [
          { sym: 'd(v)', color: '#ff6f91', text: '노드 v 의 차수 — 그 땅에 닿는 다리 수' },
          { sym: '0\\ \\text{개}', color: '#2ec4a0', text: '홀수 점이 하나도 없으면 아무 데서나 출발해 제자리로 돌아오는 「오일러 회로」' },
          { sym: '2\\ \\text{개}', color: '#f6bd16', text: '홀수 점이 둘이면 한 홀수 점에서 출발해 다른 홀수 점에서 끝나는 「오일러 경로」' },
          { sym: '\\sum d(v)=2|E|', color: '#4ea8de', text: '엣지 하나는 양 끝 노드의 차수를 1 씩 올리므로 합은 항상 짝수 → 홀수 점의 수는 늘 짝수 개(악수 정리)' },
        ],
        note: '쾨니히스베르크는 네 땅의 차수가 5, 3, 3, 3 — 홀수 점이 4 개라서 불가능! 위 실험실에서 다리 하나를 허물어(「다리 허물기」 도구) 가능하게 만들어 보세요.' }),
      card({ title: '그래프가 커지면? 훑는 법(BFS)과 드는 비용', emoji: '🌐', tag: '시뮬레이션' },
        p('그래프 알고리즘의 가장 기본은 ', b('너비 우선 탐색(BFS)'), ' — 출발 노드에서 가까운 순서(한 걸음, 두 걸음, …)로 퍼져 나가요. 큐(줄 서기)에 이웃을 넣고 앞에서부터 꺼내요. ', b('노드를 눌러'), ' 출발점을 바꿔 보세요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, h('div', { class: 'btn-row' }, button('👣 한 노드 처리', () => bfs한걸음(), { kind: 'mint' }), 단추B, button('↩ 다시', () => bfs초기(시작), { kind: 'ghost' })), p('큐(대기줄):'), 칸큐), 계기B.el, 칸B)),
      note('fact', p(b('BFS 가 한 일'), ': 노드 하나를 처리할 때 그 노드의 이웃 목록을 한 번씩 훑어요. 전체로 보면 노드 V 개 + 엣지 E 개를 각각 한 번씩만 만지므로 ', b('시간 ≈ V + E'), '(빅오로 O(V+E)). 그래서 수십억 노드의 SNS 에서도 가능해요.')),
      card({ title: '비용 감각: 「서로 다 아는 사이」라면?', emoji: '💸', tag: '규모 슬라이더' },
        p('n 명이 서로 모두 이어진다면 엣지는 n(n−1)/2 개, 인접 행렬 칸은 n² 개예요. 현실의 SNS 는 친구가 수백 명뿐이라 대부분의 칸이 0 인 ', b('희소 그래프'), '라서, 이웃 목록으로 저장해야 해요.'),
        s규모.el, 칸비용),
      deeper('9장의 나머지 — 그래프 알고리즘에서 자주 만나는 것들',
        p('최단 경로(다익스트라: 가중치가 있는 BFS), 최소 신장 트리(전부 잇는 가장 싼 길), 연결 요소·사이클 찾기, 그래프 색칠, 네트워크 흐름, 그리고 이 단원에서 본 페이지랭크·랜덤 워크·GNN. 모두 「노드와 엣지」라는 같은 그릇에서 출발해요. 어떤 문제는 쉽게(다항 시간), 어떤 문제는 아주 어렵게(경우의 수 폭발) 풀리는데, 그 차이를 다루는 것이 10단원의 복잡도 이야기예요.')),
      quiz('u3-konigsberg', [
        { q: '쾨니히스베르크 다리 문제에서 한붓 산책이 불가능한 이유는?', options: ['차수가 홀수인 땅이 4 개나 있어서', '다리가 너무 많아서', '강이 너무 넓어서', '섬이 하나라서'], answer: 0, explain: '출발점과 도착점 말고는 홀수 차수인 땅이 있을 수 없어요(최대 2 개).' },
        { q: '어떤 그래프의 차수가 모두 짝수이고 연결되어 있다면?', options: ['출발점으로 되돌아오는 오일러 회로가 있다', '한붓 산책은 불가능', '엣지가 홀수 개다', '노드가 짝수 개다'], answer: 0, explain: '모든 땅이 짝수라면 들어간 만큼 나올 수 있어요.' },
        { q: '노드 1000 개, 엣지 5000 개인 그래프를 BFS 로 훑는 대략의 작업량은?', options: ['약 6000 (V+E)', '약 1000²', '약 2⁵⁰⁰⁰', '약 5000²'], answer: 0, explain: 'BFS 는 노드와 엣지를 한 번씩만 처리하는 O(V+E).' },
        { q: '엣지가 3 개인 무방향 그래프에서 모든 노드의 차수를 더하면?', options: ['6', '3', '9', '알 수 없다'], answer: 0, explain: '엣지 하나가 차수를 2 씩 올리니 합 = 2|E| = 6.' },
      ]),
    );

    /* ── 오일러 그림 ── */
    const 그림 = plot(칸그림, { height: 380, xmin: 0, xmax: 10.4, ymin: 0, ymax: 6.4, pad: { l: 6, r: 6, t: 6, b: 6 } });
    const 짝지음 = () => 다리.map(([a, c], k) => { const 같은 = 다리.map((e, q) => [e, q]).filter(([e]) => (e[0] === a && e[1] === c) || (e[0] === c && e[1] === a)).map(([, q]) => q); return { 개수: 같은.length, 순번: 같은.indexOf(k) }; });
    const 점 = (k, t) => {
      const [a, c] = 다리[k], A = [그림.X(위치[a].x), 그림.Y(위치[a].y)], B = [그림.X(위치[c].x), 그림.Y(위치[c].y)], { 개수, 순번 } = 짝지음()[k];
      const off = 개수 === 1 ? 0 : (순번 - (개수 - 1) / 2) * 70, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const C = [(A[0] + B[0]) / 2 + nx * off, (A[1] + B[1]) / 2 + ny * off];
      return [(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1]];
    };
    그림.render = () => {
      const ctx = 그림.ctx; 그림.clear('#eaf6fd');
      const 검 = eulerCheck(4, 다리);
      다리.forEach((e, k) => {
        const 쓴 = 쓴다리.includes(k); ctx.save(); ctx.lineCap = 'round';
        ctx.strokeStyle = '#7a5b3a'; ctx.lineWidth = 쓴 ? 9 : 7; ctx.globalAlpha = 쓴 ? 0.35 : 1; ctx.beginPath(); const s = 점(k, 0); ctx.moveTo(s[0], s[1]);
        for (let i = 1; i <= 24; i++) { const q = 점(k, i / 24); ctx.lineTo(q[0], q[1]); } ctx.stroke();
        if (쓴) { ctx.globalAlpha = 1; ctx.strokeStyle = 색.pink; ctx.lineWidth = 5; ctx.stroke(); }
        ctx.restore();
        if (쓴) { const m = 점(k, 0.5); 그림.text(m[0], m[1], String(쓴다리.indexOf(k) + 1), { px: true, bold: true, color: '#fff', bg: 색.pink, size: 14 }); }
      });
      위치.forEach((q, i) => {
        const 홀 = 검.deg[i] % 2 === 1;
        그림.points([{ x: q.x, y: q.y, color: i === 현재 ? '#f6bd16' : '#b9e3a8', r: 34 }]);
        if (i === 대기) 그림.circle(q.x, q.y, 0.6, { stroke: '#2ec4a0', width: 4 });
        그림.text(q.x, q.y + 0.08, 이름[i], { bold: true, size: 13 }); 그림.text(q.x, q.y - 0.36, `다리 ${검.deg[i]}`, { size: 12, color: 홀 ? '#d6336c' : '#1b8a6f', bold: true });
      });
      const 남 = 다리.length - 쓴다리.length;
      계기.set('used', `${쓴다리.length} / ${다리.length}`); 계기.set('odd', 검.odd.length + ' 곳'); 계기.set('ans', 검.path ? (검.circuit ? '가능(출발점으로 돌아옴)' : '가능(끝이 다른 곳)') : '불가능');
    };
    그림.onPointer({
      down(x, y, e) {
        const px = 그림.X(x), py = 그림.Y(y), 노 = 그림.nearest(위치, x, y, 38);
        let 다 = -1, best = 12;
        다리.forEach((_, k) => { for (let i = 0; i <= 30; i++) { const q = 점(k, i / 30), d = Math.hypot(q[0] - px, q[1] - py); if (d < best) { best = d; 다 = k; } } });
        if (모드 === 'build') {
          if (노 >= 0 && !(다 >= 0 && best < 8)) { if (대기 < 0) 대기 = 노; else { if (대기 !== 노) { 다리.push([대기, 노]); } 대기 = -1; 걷기리셋(); return; } 전부(); return; }
          if (다 >= 0) { 다리.splice(다, 1); 대기 = -1; 걷기리셋(); }
          return;
        }
        if (현재 < 0) { if (노 >= 0) { 현재 = 노; 경로 = [노]; 문구(); 전부(); } else 상태.textContent = '먼저 출발할 땅(초록 원)을 눌러 주세요.'; return; }
        if (다 < 0) return;
        if (쓴다리.includes(다)) { toast('이미 건넌 다리예요!'); return; }
        const [a, c] = 다리[다]; if (a !== 현재 && c !== 현재) { toast('지금 서 있는 땅에 닿은 다리를 눌러야 해요.'); return; }
        쓴다리.push(다); 현재 = a === 현재 ? c : a; 경로.push(현재); 문구(); 전부();
      },
    });
    function 문구() {
      if (현재 < 0) { 상태.textContent = '🚶 출발할 땅(초록 원)을 누르세요.'; return; }
      const 남은 = 다리.length - 쓴다리.length, 길 = 경로.map((i) => 이름[i].replace('쪽 강둑', '').replace('섬 ', '')).join(' → ');
      const 갈수있음 = 다리.some(([a, c], k) => !쓴다리.includes(k) && (a === 현재 || c === 현재));
      상태.textContent = 남은 === 0 ? `🎉 성공! 모든 다리를 한 번씩 건넜어요. (${길})` : !갈수있음 ? `😵 막다른 길! 남은 다리 ${남은}개에 닿지 못해요. [한 걸음 취소]로 되돌아가 보세요. (${길})` : `지금 위치: ${이름[현재]} · 남은 다리 ${남은}개 (${길})`;
    }
    function 취소() { if (!쓴다리.length) return; 쓴다리.pop(); 경로.pop(); 현재 = 경로[경로.length - 1]; 문구(); 전부(); }
    function 걷기리셋() { 현재 = -1; 쓴다리 = []; 경로 = []; 시도결과 = null; 문구(); 전부(); if (모드 === 'build') 상태.textContent = '🔨 다리를 누르면 허물어지고, 땅 둘을 차례로 누르면 새 다리가 놓여요.'; }
    function 모두시도() { 시도결과 = countEulerTrails(4, 다리); 전부(); }
    function 차수표() {
      const 검 = eulerCheck(4, 다리);
      fill(칸차수, h('table', { style: { borderCollapse: 'collapse', margin: '0 auto' } },
        h('tr', {}, ...['땅', '닿은 다리 수(차수)', '홀짝'].map((t) => h('th', { style: { padding: '6px 14px' } }, t))),
        ...이름.map((nm, i) => h('tr', {}, h('td', { style: { padding: '6px 14px', fontWeight: 700 } }, nm), h('td', { style: { padding: '6px 14px', textAlign: 'center', fontWeight: 800, fontSize: '1.2em' } }, 검.deg[i]), h('td', { style: { padding: '6px 14px', textAlign: 'center', color: 검.deg[i] % 2 ? '#d6336c' : '#1b8a6f', fontWeight: 800 } }, 검.deg[i] % 2 ? '홀수' : '짝수')))),
        h('p', { style: { textAlign: 'center', fontWeight: 800 } }, `홀수 땅 ${검.odd.length} 개 → ` + (!검.connected ? '땅들이 서로 끊겨 있어요 → 불가능' : 검.circuit ? '모두 짝수 → 어디서 출발해도 제자리로 돌아오는 산책 가능!' : 검.path ? '홀수 땅이 정확히 2 개 → 두 홀수 땅 중 한 곳에서 출발해 다른 곳에서 끝나는 산책 가능!' : '홀수 땅이 너무 많아요 → 한붓 산책 불가능')));
      fill(칸시도, 시도결과 ? h('p', { style: { fontWeight: 700 } }, `컴퓨터가 ${시도결과.explored.toLocaleString()}번 걸어 보고 조건을 만족하는 산책 ${시도결과.trails.toLocaleString()}가지를 찾았어요.` + (시도결과.trails === 0 ? ' 😵 하나도 없어요 — 차수의 홀짝으로 계산하면 걸어 보지 않고도 바로 알 수 있죠!' : ' (같은 길도 출발점·방향이 다르면 따로 세요)')) : null);
    }

    /* ── BFS 그림 ── */
    const 그림B = plot(칸B, { height: 360, xmin: 0, xmax: 10, ymin: 0, ymax: 6.4, pad: { l: 6, r: 6, t: 6, b: 6 } });
    function bfs초기(s) { 시작 = s; 큐 = [s]; 방문 = new Set([s]); 거리 = new Array(NB).fill(-1); 거리[s] = 0; 부모 = new Array(NB).fill(-1); 현재u = -1; 확인간선 = 0; 전부B(); }
    function bfs한걸음() {
      if (!큐.length) { 자동 = false; 단추B.textContent = '▶ 자동 탐색'; return; }
      const u = 큐.shift(); 현재u = u; const nb = neighbors(NB, 큰.E);
      for (const v of nb[u]) { 확인간선++; if (!방문.has(v)) { 방문.add(v); 거리[v] = 거리[u] + 1; 부모[v] = u; 큐.push(v); } }
      전부B();
    }
    그림B.render = () => {
      그림B.clear();
      큰.E.forEach(([a, c]) => { const 트리 = 부모[a] === c || 부모[c] === a; 그림B.seg(큰.pos[a].x, 큰.pos[a].y, 큰.pos[c].x, 큰.pos[c].y, { color: 트리 ? '#8b7cf6' : '#d9d5e8', width: 트리 ? 3.5 : 1.5 }); });
      그림B.points(큰.pos.map((q, i) => ({ x: q.x, y: q.y, color: 거리[i] < 0 ? '#e6e3f0' : 팔레트[거리[i] % 팔레트.length], r: i === 시작 ? 13 : i === 현재u ? 12 : 9 })));
      큰.pos.forEach((q, i) => { if (거리[i] >= 0) 그림B.text(q.x, q.y, String(거리[i]), { size: 11, bold: true, color: '#fff' }); });
      if (현재u >= 0) 그림B.circle(큰.pos[현재u].x, 큰.pos[현재u].y, 0.28, { stroke: '#f6bd16', width: 3 });
      그림B.text(0.2, 6.1, '노드 안의 숫자 = 출발점에서의 걸음 수(색 = 층)', { align: 'left', size: 12 });
    };
    그림B.onPointer({ down(x, y) { const i = 그림B.nearest(큰.pos, x, y, 20); if (i >= 0) { 자동 = false; 단추B.textContent = '▶ 자동 탐색'; bfs초기(i); } } });
    function 전부B() {
      그림B.redraw();
      계기B.set('vis', `${방문.size} / ${NB}`); 계기B.set('chk', 확인간선); 계기B.set('q', 큐.length); 계기B.set('lay', Math.max(...거리));
      fill(칸큐, h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', minHeight: '32px' } }, ...(큐.length ? 큐.map((v) => h('span', { style: { padding: '4px 10px', borderRadius: '12px', background: 팔레트[거리[v] % 팔레트.length], color: '#fff', fontWeight: 800 } }, v)) : [h('span', { style: { opacity: 0.7 } }, '(비었어요 — 탐색 끝!)')])));
    }
    function 비용() {
      const n = 규모, E = completeEdges(n), 칸 = n * n, 희소 = n * 200;
      const 행 = (a, c, d) => h('tr', {}, h('td', { style: { padding: '5px 12px' } }, a), h('td', { style: { padding: '5px 12px', textAlign: 'right', fontWeight: 800 } }, c), h('td', { style: { padding: '5px 12px', opacity: 0.8 } }, d));
      fill(칸비용, h('table', { style: { borderCollapse: 'collapse', margin: '0 auto' } },
        행('모두가 서로 친구일 때 엣지 수 n(n−1)/2', E.toLocaleString(), '≈ n²/2 로 폭발'), 행('인접 행렬의 칸 수 n²', 칸.toLocaleString(), '칸 하나에 1 바이트라 해도…'), 행('실제 SNS(1인당 친구 200명) 엣지 ≈ 100n', Math.round(희소 / 2).toLocaleString(), '훨씬 적다 → 이웃 목록 저장'), 행('BFS 작업량 ≈ V + E (희소)', (n + Math.round(희소 / 2)).toLocaleString(), '엣지에 비례해 늘어난다')),
        p(칸 > 1e9 ? `⚠ 인접 행렬은 약 ${fmt(칸 / 1e9, 1)}기가 칸 — 보통 컴퓨터의 메모리를 넘어요!` : '지금 규모는 행렬로도 버틸 만해요. 슬라이더를 오른쪽 끝(100만)까지 밀어 보세요.'));
    }
    function 전부() { 그림.redraw(); 차수표(); }
    loop((dt) => { if (!자동) return; 누적 += dt; if (누적 > 0.45) { 누적 = 0; if (!큐.length) { 자동 = false; 단추B.textContent = '▶ 자동 탐색'; } else bfs한걸음(); } });
    걷기리셋(); 비용(); 전부B();
  },
};
