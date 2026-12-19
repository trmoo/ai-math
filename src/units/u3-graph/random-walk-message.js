/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 3-3 랜덤 워크와 메시지 전달 — 그래프 위를 걷는 법(방문 빈도)과 이웃끼리 값을 섞는 법(GNN 의 핵심)을 본다.
import { h, p, b, em, say, card, lab, slider, toggle, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색, 팔레트 } from '../../lib/plot.js';
import { rng, fmt, variance } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { neighbors, walkStep, stationaryUndirected, normalizedAdj, messagePass, messageLimit, toggleEdge, degrees } from './calc.js';
import { drawGraph, 글자 } from './view.js';

export default {
  id: 'random-walk-message', title: '랜덤 워크와 메시지 전달', emoji: '🚶',
  summary: '그래프 위를 무작정 걷기, 그리고 이웃끼리 값을 섞기. 그래프 신경망(GNN)의 출발점이에요.',
  render(root) {
    const n = 8;
    const 노드 = [{ x: 1.4, y: 4.8 }, { x: 3.2, y: 5.4 }, { x: 2.0, y: 2.6 }, { x: 4.2, y: 3.2 }, { x: 6.0, y: 3.2 }, { x: 8.0, y: 5.4 }, { x: 7.4, y: 1.8 }, { x: 8.9, y: 3.6 }];
    let 간선 = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [3, 4], [4, 5], [4, 6], [5, 6], [5, 7], [6, 7]];
    const r = rng(2024);

    /* ── 랜덤 워크 ── */
    let 위치 = 0, 방문 = new Array(n).fill(0), 총 = 0, 자동1 = false, 누적1 = 0, 속도 = 4, 대기 = -1;
    const sV = slider({ label: '걷는 속도(초당 걸음)', min: 1, max: 15, step: 1, value: 속도, fmt: (v) => v + '걸음', color: '#ff6f91', onInput: (v) => { 속도 = v; } });
    const 단추1 = button('▶ 걷기 시작', () => { 자동1 = !자동1; 단추1.textContent = 자동1 ? '⏸ 멈추기' : '▶ 걷기 시작'; }, { kind: 'primary' });
    const 계기1 = readouts([{ key: 'tot', label: '걸은 횟수', color: 색.sky }, { key: 'now', label: '지금 있는 곳', color: 색.pink }, { key: 'err', label: '이론값과 차이(최대)', color: 색.coral }]);
    const 칸그림1 = h('div'), 칸막대1 = h('div');

    /* ── 메시지 전달 ── */
    let 값 = [1, 1, 1, 1, 0, 0, 0, 0], 값0 = 값.slice(), 이력 = [값.slice()], 자기포함 = true, 자동2 = false, 누적2 = 0;
    const t자기 = toggle({ label: '자기 자신의 값도 함께 평균 내기(Â = D⁻¹(A+I))', value: true, onChange: (v) => { 자기포함 = v; 되돌리기(); } });
    const 단추2 = button('▶ 자동 섞기', () => { 자동2 = !자동2; 단추2.textContent = 자동2 ? '⏸ 멈추기' : '▶ 자동 섞기'; }, { kind: 'primary' });
    const 계기2 = readouts([{ key: 'step', label: '섞은 횟수 k', color: 색.sky }, { key: 'spread', label: '값들의 퍼짐(분산)', color: 색.coral }, { key: 'lim', label: '결국 모일 값', color: 색.mint }]);
    const 칸그림2 = h('div'), 칸이력 = h('div'), 칸행렬 = h('div');

    root.append(
      say(p('🚶 그래프 위에서 눈을 감고 걷는다고 해 봐요. 매 걸음 ', b('지금 노드와 이어진 이웃 중 하나'), '를 무작위로 골라 이동해요. 이게 ', b('랜덤 워크'), '예요. 오래 걸으면 어떤 노드를 더 자주 방문하게 될까요?'),
        p('그리고 한 가지 더 — 노드들이 ', b('이웃에게 자기 값을 보내고, 받은 값들을 평균'), '내는 일을 반복하면? 그 결과로 노드는 ', em('주변 정보를 아는 노드'), '가 돼요. 이게 ', b('그래프 신경망(GNN)'), ' 의 「메시지 전달」이에요.')),
      card({ title: '실험실 1: 랜덤 워크 — 어디를 자주 들를까?', emoji: '🚶', tag: '시뮬레이션' },
        p('두 무리(A~D, E~H)가 다리 하나(D–E)로 이어진 그래프예요. 두 노드를 차례로 눌러 링크를 바꿀 수도 있어요. 막대는 방문 비율, 검정 점은 이론값 ', b('차수 ÷ (엣지 수의 2배)'), '예요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sV.el, h('div', { class: 'btn-row' }, 단추1, button('⏩ 2000걸음', () => { for (let i = 0; i < 2000; i++) 걸음(false); 전부(); }, { kind: 'pink' }), button('↩ 처음으로', 걷기리셋, { kind: 'ghost' }))), 계기1.el, h('div', { class: 'cols' }, 칸그림1, 칸막대1))),
      note('idea', p('걸음 수를 늘리면 방문 비율이 ', b('차수에 비례'), '하는 값으로 수렴해요 — 친구가 많은 노드를 더 자주 지나가니까요. 이 비율을 ', b('정상 분포(stationary distribution)'), '라 하고, 페이지랭크 서퍼 실험과 같은 원리예요.')),
      formula({ title: '수식 해부: 랜덤 워크의 정상 분포',
        tex: String.raw`\textcolor{#4ea8de}{P_{ij}}=\frac{A_{ij}}{\textcolor{#2ec4a0}{d_i}},\qquad \boldsymbol{\pi}^{\top}P=\boldsymbol{\pi}^{\top}\ \Longrightarrow\ \textcolor{#ff6f91}{\pi_i}=\frac{\textcolor{#2ec4a0}{d_i}}{2\textcolor{#8b7cf6}{|E|}}`,
        read: '전이 확률 P_ij 는 인접 행렬 A_ij 나누기 i 의 차수. 한 걸음 후에도 안 변하는 분포 π 는, 각 노드의 차수 나누기 엣지 수의 2배.',
        legend: [
          { sym: 'P_{ij}', color: '#4ea8de', text: 'i 에서 j 로 한 걸음 갈 확률 — i 의 이웃 d_i 명 가운데 하나를 똑같은 확률로' },
          { sym: 'd_i', color: '#2ec4a0', text: '노드 i 의 차수(이웃 수)' },
          { sym: '|E|', color: '#8b7cf6', text: '엣지의 총 수. 차수의 합이 2|E| 라서 π 의 합이 1 이 된다' },
          { sym: '\\pi_i', color: '#ff6f91', text: '오래 걸었을 때 i 에 머문 시간의 비율' },
        ],
        note: '확인: 노드 i 로 들어오는 양 Σⱼ πⱼ·(1/dⱼ) = Σ_{j∈이웃(i)} 1/(2|E|) = dᵢ/(2|E|) = πᵢ. 들어오는 양과 나가는 양이 같아서 더 이상 안 변해요.' }),
      card({ title: '실험실 2: 메시지 전달 — 이웃끼리 값 섞기', emoji: '📨', tag: '시뮬레이션' },
        p('각 노드가 값(0~1)을 가지고 있어요. 왼쪽 무리(A~D)는 처음에 1(「소문을 들었어요」), 오른쪽은 0. 「한 번 섞기」를 누르면 모든 노드가 ', b('자기와 이웃의 값을 평균'), '으로 바꿔요. ', b('노드를 눌러'), ' 값을 0 ↔ 1 로 바꿀 수도 있어요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, t자기.el, h('div', { class: 'btn-row' }, button('👣 한 번 섞기', () => 섞기(), { kind: 'mint' }), button('⏩ 10번', () => { for (let i = 0; i < 10; i++) 섞기(false); 전부2(); }, { kind: 'pink' }), 단추2), h('div', { class: 'btn-row' }, button('🎲 무작위 값', () => { 값 = 값.map(() => Math.round(r.rand() * 10) / 10); 값0 = 값.slice(); 이력 = [값.slice()]; 전부2(); }, { kind: 'ghost' }), button('↩ 되돌리기', 되돌리기, { kind: 'ghost' }))), 계기2.el, 칸그림2),
        h('div', { class: 'cols' }, h('div', {}, p(b('값이 퍼지는 모습')), 칸이력), h('div', {}, p(b('섞는 규칙 행렬 Â (한 줄 = 한 노드가 받는 비율)')), 칸행렬))),
      note('warn', p(b('과잉 평활화(over-smoothing)'), ': 너무 여러 번 섞으면 모든 노드의 값이 똑같아져 노드를 ', em('구별할 수 없게'), ' 돼요. 그래서 GNN 은 보통 2~3 층만 쌓아요. 위에서 「섞은 횟수」를 20 이상으로 늘리고 분산이 0 에 가까워지는 걸 확인해 보세요.')),
      formula({ title: '수식 해부: 메시지 전달(이웃 평균)',
        tex: String.raw`\textcolor{#ff6f91}{h_i'}=\frac{1}{\textcolor{#2ec4a0}{d_i+1}}\sum_{j\in\mathcal{N}(i)\cup\{i\}}\textcolor{#4ea8de}{h_j}\quad\Longleftrightarrow\quad \textcolor{#ff6f91}{\mathbf{h}'}=\textcolor{#8b7cf6}{\hat{A}}\,\mathbf{h},\ \ \textcolor{#8b7cf6}{\hat{A}}=\tilde{D}^{-1}(A+I)`,
        read: '새 값 h_i 프라임은, 자기와 이웃들의 값을 모두 더해 (차수+1) 로 나눈 평균. 행렬로는 h 프라임 = A-hat 곱하기 h, A-hat 은 (A 더하기 단위행렬)을 차수로 나눈 것.',
        legend: [
          { sym: 'h_j', color: '#4ea8de', text: '이웃 j 가 보낸 메시지(그 노드의 값 또는 피처 벡터)' },
          { sym: 'd_i+1', color: '#2ec4a0', text: '이웃 수 + 자기 자신 — 평균을 내기 위한 나누는 수' },
          { sym: '\\hat{A}', color: '#8b7cf6', text: '「평균 내는 규칙」을 담은 행렬. 각 행의 합이 1 이라 값이 커지거나 줄어들지 않고 섞이기만 한다' },
          { sym: '\\mathbf{h}\'', color: '#ff6f91', text: '한 번 섞은 뒤의 모든 노드의 값(벡터)' },
        ],
        note: '이 곱셈을 k 번 하면 h⁽ᵏ⁾ = Âᵏ h, 즉 k 걸음 떨어진 이웃의 정보까지 모여요. 실제 GNN 은 여기에 학습되는 가중치 W 와 활성화 함수를 더해 H′ = σ(Â H W) 로 써요(피처가 벡터일 때).' }),
      deeper('랜덤 워크와 메시지 전달은 같은 계산?',
        p('D⁻¹A 는 랜덤 워크의 전이 행렬 P 와 같아요. 즉 「이웃 평균」은 「확률 분포를 한 걸음 걷게 하는 것」과 수학적으로 거의 같은 연산이에요(행렬 곱의 방향만 다름). 그래서 오래 섞으면 값이 정상 분포의 가중 평균(차수가 큰 노드의 값을 더 반영)으로 수렴해요. 위의 「결국 모일 값」이 바로 그 가중 평균이에요.')),
      quiz('u3-random-walk-message', [
        { q: '연결된 무방향 그래프에서 랜덤 워크를 오래 하면 방문 비율은?', options: ['노드의 차수에 비례한다', '모든 노드가 똑같다', '번호가 큰 노드가 많다', '정해지지 않는다'], answer: 0, explain: '친구가 많은 노드는 지나가는 길목이 많아 더 자주 들러요: πᵢ = dᵢ/2|E|.' },
        { q: '메시지 전달을 너무 많이 반복하면 생기는 문제는?', options: ['모든 노드의 값이 비슷해져 구별이 어려워진다', '값이 무한대가 된다', '그래프가 끊어진다', '아무 문제 없다'], answer: 0, explain: '이를 과잉 평활화라 불러요.' },
        { q: 'Â 의 각 행의 합은?', options: ['1', '노드의 차수', '0', '노드 수'], answer: 0, explain: '평균(비율의 합 1)이라서 값의 전체 크기가 유지돼요.' },
        { q: '메시지 전달을 k 번 하면 한 노드는 최대 몇 걸음 떨어진 노드의 정보까지 받을 수 있나요?', options: ['k 걸음', '1 걸음', '2k 걸음', '무한히 먼 곳'], answer: 0, explain: '한 번에 이웃(1걸음)씩 퍼지므로 k 번이면 k 걸음.' },
      ]),
    );

    /* ── 그림들 ── */
    const 그림1 = plot(칸그림1, { height: 320, xmin: 0, xmax: 10, ymin: 0.4, ymax: 6.4, pad: { l: 6, r: 6, t: 6, b: 6 } });
    그림1.render = () => { 그림1.clear(); drawGraph(그림1, 노드, 간선, { r: (i) => 18 + Math.sqrt(방문[i] / Math.max(1, 총)) * 40, fill: (i) => 팔레트[i % 8], label: 글자, outline: (i) => (i === 위치 ? '#f6bd16' : i === 대기 ? '#2ec4a0' : null), edgeWidth: () => 2.4 }); };
    그림1.onPointer({ down(x, y) { const i = 그림1.nearest(노드, x, y, 28); if (i < 0) { 대기 = -1; 전부(); return; } if (대기 < 0) 대기 = i; else { if (대기 !== i) { 간선 = toggleEdge(간선, 대기, i, false); 걷기리셋(); 되돌리기(); } 대기 = -1; } 전부(); } });
    const 막대1 = plot(칸막대1, { height: 320, xmin: -0.6, xmax: 7.6, ymin: 0, ymax: 0.3, xlabel: '', ylabel: '방문 비율', pad: { l: 44, r: 8, t: 12, b: 32 } });
    막대1.render = () => {
      막대1.clear(); 막대1.axes({ xticks: [], yticks: [0, 0.1, 0.2, 0.3] });
      const f = 방문.map((v) => v / Math.max(1, 총)), st = 간선.length ? stationaryUndirected(n, 간선) : new Array(n).fill(1 / n);
      막대1.bars(f.map((_, i) => i), f, 0.6, { colors: 팔레트.slice(0, 8) }); 막대1.points(st.map((v, i) => ({ x: i, y: v, color: '#3a3550', r: 5 })));
      f.forEach((v, i) => 막대1.text(i, -0.02, 글자(i), { bold: true }));
      계기1.set('tot', 총.toLocaleString()); 계기1.set('now', 글자(위치)); 계기1.set('err', 총 ? fmt(Math.max(...f.map((v, i) => Math.abs(v - st[i]))) * 100, 1) + '%p' : '—');
    };
    const 그림2 = plot(칸그림2, { height: 300, xmin: 0, xmax: 10, ymin: 0.4, ymax: 6.4, pad: { l: 6, r: 6, t: 6, b: 6 } });
    const 칠 = (v) => { const t = Math.max(0, Math.min(1, v)); return `rgb(${Math.round(255 - 21 * t)},${Math.round(255 - 144 * t)},${Math.round(255 - 110 * t)})`; };
    그림2.render = () => { 그림2.clear(); drawGraph(그림2, 노드, 간선, { r: () => 26, fill: (i) => 칠(값[i]), label: (i) => `${글자(i)} ${fmt(값[i], 2)}`, labelColor: () => '#3a3550', edgeWidth: () => 2.4 }); };
    그림2.onPointer({ down(x, y) { const i = 그림2.nearest(노드, x, y, 30); if (i >= 0) { 값[i] = 값[i] > 0.5 ? 0 : 1; 값0 = 값.slice(); 이력 = [값.slice()]; 전부2(); } } });
    const 이력그림 = plot(칸이력, { height: 240, xmin: 0, xmax: 20, ymin: -0.05, ymax: 1.05, xlabel: '섞은 횟수 k', ylabel: '값' });
    이력그림.render = () => {
      const T = Math.max(20, 이력.length - 1); 이력그림.setRange({ xmin: 0, xmax: T, ymin: -0.05, ymax: 1.05 }); 이력그림.clear(); 이력그림.axes();
      const lim = messageLimit(n, 간선, 값0); if (자기포함) 이력그림.seg(0, lim, T, lim, { color: 색.mint, width: 2, dash: [6, 4] });
      for (let i = 0; i < n; i++) 이력그림.line(이력.map((_, t) => t), 이력.map((v) => v[i]), { color: 팔레트[i % 8], width: 2.5 });
    };

    function 걸음(그리기 = true) { 위치 = walkStep(neighbors(n, 간선), 위치, () => r.rand()); 방문[위치]++; 총++; if (그리기) 전부(); }
    function 걷기리셋() { 위치 = 0; 방문 = new Array(n).fill(0); 총 = 0; 전부(); }
    function 섞기(그리기 = true) { 값 = messagePass(normalizedAdj(n, 간선, 자기포함), 값); 이력.push(값.slice()); if (그리기) 전부2(); }
    function 되돌리기() { 값 = [1, 1, 1, 1, 0, 0, 0, 0]; 값0 = 값.slice(); 이력 = [값.slice()]; 전부2(); }
    function 행렬표() {
      const Ah = normalizedAdj(n, 간선, 자기포함);
      const 칸스타일 = (v) => ({ width: '34px', height: '28px', textAlign: 'center', borderRadius: '6px', background: v ? `rgba(139,124,246,${0.12 + 0.75 * v})` : '#f4f2fb', color: v ? '#2d2650' : '#c4bfd8', fontWeight: 700 });
      const 머리 = h('tr', {}, h('th'), ...노드.map((_, j) => h('th', {}, 글자(j))));
      const 줄 = Ah.map((row, i) => h('tr', {}, h('th', {}, 글자(i)), ...row.map((v) => h('td', { style: 칸스타일(v) }, v ? fmt(v, 2) : '·'))));
      fill(칸행렬, h('div', { style: { overflowX: 'auto' } }, h('table', { style: { borderCollapse: 'separate', borderSpacing: '2px', margin: '0 auto', fontSize: '.78em' } }, 머리, ...줄)));
    }
    function 전부() { 그림1.redraw(); 막대1.redraw(); 전부2(); }
    function 전부2() {
      그림2.redraw(); 이력그림.redraw(); 행렬표();
      계기2.set('step', 이력.length - 1); 계기2.set('spread', fmt(variance(값), 4)); 계기2.set('lim', 자기포함 ? fmt(messageLimit(n, 간선, 값0), 3) : '(자기 포함 시 계산)');
    }
    loop((dt) => {
      if (자동1) { 누적1 += dt; const c = 1 / 속도; while (누적1 > c) { 누적1 -= c; 걸음(false); } 그림1.redraw(); 막대1.redraw(); }
      if (자동2) { 누적2 += dt; if (누적2 > 0.6) { 누적2 = 0; 섞기(); } }
    });
    전부();
  },
};
