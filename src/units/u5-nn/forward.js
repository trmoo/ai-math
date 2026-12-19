/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 5-2 순방향 신경망(완전 연결) — 층마다 행렬 곱 + 활성화. 값이 흐르는 모습, 행렬 보기, 공간이 휘는 모습.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill, cols, tex } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt, rng } from '../../lib/math.js';
import { createNet, forward, 활성 } from './calc.js';
import { 조작판, 단추줄 } from './parts.js';

const X좌표 = [1.5, 5, 8.5];
const Y좌표 = (n) => Array.from({ length: n }, (_, i) => 3 + (i - (n - 1) / 2) * (n === 2 ? 2.2 : 2));
const 선거리 = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - (ax + t * dx), py - (ay + t * dy)); };

export default {
  id: 'forward', title: '순방향 신경망(완전 연결)', emoji: '🕸️',
  summary: '뉴런을 층층이 쌓으면 「행렬 곱 → 활성화」가 반복돼요. 값이 앞으로만 흐르는 가장 기본적인 신경망.',
  render(root) {
    let 시드 = 4, act = 'tanh', x1 = 0.8, x2 = -0.5, 선택 = { t: 'W', l: 0, i: 0, j: 0 };
    let net = createNet([2, 3, 2], act, 시드);
    const 순서 = () => forward(net, [x1, x2]);
    const s활 = segmented({ label: '은닉층 활성화', options: ['tanh', 'relu', 'sigmoid'].map((k) => ({ value: k, label: 활성[k].이름 })), value: act, onChange: (v) => { act = v; net.act = v; 갱신(); } });
    const sX1 = slider({ labelTex: 'x_1', label: '입력 1', min: -1.5, max: 1.5, step: 0.05, value: x1, fmt: (v) => fmt(v, 2), color: '#4ea8de', onInput: (v) => { x1 = v; 갱신(); } });
    const sX2 = slider({ labelTex: 'x_2', label: '입력 2', min: -1.5, max: 1.5, step: 0.05, value: x2, fmt: (v) => fmt(v, 2), color: '#4ea8de', onInput: (v) => { x2 = v; 갱신(); } });
    const 선택글 = h('div', { style: { fontWeight: '800', color: '#6a4c93' } });
    const sSel = slider({ label: '고른 값 바꾸기', min: -3, max: 3, step: 0.05, value: 0, fmt: (v) => fmt(v, 2), color: '#ff6f91', onInput: (v) => { if (선택.t === 'W') net.W[선택.l][선택.i][선택.j] = v; else net.B[선택.l][선택.i] = v; 갱신(); } });
    const 계기 = readouts([{ key: 'y1', label: '출력 y₁', color: '#2ec4a0' }, { key: 'y2', label: '출력 y₂', color: '#8b7cf6' }, { key: 'cnt', label: '학습할 수 있는 값(가중치+편향) 개수', color: '#f6bd16' }]);
    const 칸도 = h('div'), 칸행렬 = h('div');

    /* 공간 휘기 */
    let a11 = 1, a12 = 0.5, a21 = -0.5, a22 = 1, c1 = 0, c2 = 0, 휨 = 'tanh', 예시점 = false;
    const 슬 = (라벨, tx, v, set, lo = -2, hi = 2) => slider({ labelTex: tx, label: 라벨, min: lo, max: hi, step: 0.05, value: v, fmt: (q) => fmt(q, 2), color: '#ff6f91', onInput: (q) => { set(q); 격자갱신(); } });
    const sA11 = 슬('', 'w_{11}', a11, (q) => { a11 = q; }), sA12 = 슬('', 'w_{12}', a12, (q) => { a12 = q; }), sA21 = 슬('', 'w_{21}', a21, (q) => { a21 = q; }), sA22 = 슬('', 'w_{22}', a22, (q) => { a22 = q; });
    const sC1 = 슬('', 'b_1', c1, (q) => { c1 = q; }, -1.5, 1.5), sC2 = 슬('', 'b_2', c2, (q) => { c2 = q; }, -1.5, 1.5);
    const s휨 = segmented({ label: '활성화 φ', options: [{ value: 'linear', label: '없음' }, { value: 'tanh', label: 'tanh' }, { value: 'relu', label: 'ReLU' }, { value: 'sigmoid', label: '시그모이드' }], value: 휨, onChange: (v) => { 휨 = v; 격자갱신(); } });
    const 계기2 = readouts([{ key: 'det', label: '행렬이 넓이를 늘리는 배율 |det W|', color: '#ff6f91' }]);
    const 세팅 = (이름, v, 설명) => button(이름, () => { [a11, a12, a21, a22, c1, c2, 휨] = v; sA11.set(a11, false); sA12.set(a12, false); sA21.set(a21, false); sA22.set(a22, false); sC1.set(c1, false); sC2.set(c2, false); s휨.set(휨, false); 예시점 = 이름.startsWith('XOR'); 격자갱신(); 설명글.textContent = 설명; }, { kind: 'ghost' });
    const 설명글 = h('div', { style: { fontSize: '.92rem', color: '#6f6884', minHeight: '22px' } });
    const 칸입력 = h('div'), 칸출력 = h('div');
    const 사상 = (px, py) => { const z1 = a11 * px + a12 * py + c1, z2 = a21 * px + a22 * py + c2, f = 활성[휨].f; return [f(z1), f(z2)]; };

    root.append(
      say(p('뉴런 하나로는 XOR 도 못 풀었죠? 이제 뉴런을 ', b('층(layer)'), '으로 쌓아요. 가장 기본 구조는 이웃한 층의 ', em('모든 뉴런끼리 선으로 연결'), '된 ', b('완전 연결(밀집) 신경망'), ' 이에요. 값이 입력 → 은닉 → 출력으로 ', b('앞으로만'), ' 흘러서 ', b('순방향(feed-forward)'), ' 이라고도 해요.')),
      card({ title: '실험실 1: 2-3-2 신경망에 값 흘려보내기', emoji: '🕸️', tag: '직접 해 보기' },
        p('입력 슬라이더를 움직이면 값이 층을 따라 흘러 출력이 바뀌어요. 그림의 ', b('선(가중치)'), ' 이나 ', b('원(편향)'), ' 을 눌러 고르고, 슬라이더로 값을 바꿔 보세요. 분홍 선은 양수, 파랑 선은 음수 가중치, 굵을수록 절댓값이 커요.'),
        lab(조작판(sX1.el, sX2.el, s활.el, 선택글, sSel.el, 단추줄(button('🎲 가중치 새로 뽑기', () => { 시드++; net = createNet([2, 3, 2], act, 시드); 선택알림(); 갱신(); }, { kind: 'primary' }))), 계기.el, 칸도)),
      card({ title: '같은 계산을 행렬로 쓰기', emoji: '🧮' }, p('각 층의 계산은 「행렬 × 벡터 + 편향 → 활성화」 한 줄이에요. 위에서 움직인 값이 아래 행렬에 그대로 들어가 있어요.'), 칸행렬),
      formula({ title: '수식 해부: 한 층 = 행렬 곱 + 편향 + 활성화',
        tex: String.raw`\textcolor{#8b7cf6}{\mathbf{a}^{(l)}} = \textcolor{#8b7cf6}{\varphi}\Big(\textcolor{#ff6f91}{W^{(l)}}\,\textcolor{#4ea8de}{\mathbf{a}^{(l-1)}} + \textcolor{#f6bd16}{\mathbf{b}^{(l)}}\Big),\qquad \mathbf{a}^{(0)}=\mathbf{x},\quad \hat{\mathbf{y}} = \textcolor{#2ec4a0}{\sigma}\big(W^{(2)}\mathbf{a}^{(1)}+\mathbf{b}^{(2)}\big)`,
        read: 'l 번째 층의 출력은, 가중치 행렬 W 곱하기 앞 층의 출력, 더하기 편향 벡터를 활성화 함수에 통과시킨 것.',
        legend: [
          { sym: 'W^{(l)}', color: '#ff6f91', text: '가중치 행렬 — (이 층 뉴런 수) × (앞 층 뉴런 수). 2-3-2 에서 W¹ 은 3×2, W² 는 2×3' },
          { sym: '\\mathbf{a}^{(l-1)}', color: '#4ea8de', text: '앞 층이 내보낸 값들의 묶음(벡터). 맨 앞은 입력 x' },
          { sym: '\\mathbf{b}^{(l)}', color: '#f6bd16', text: '편향 벡터 — 뉴런마다 하나씩' },
          { sym: '\\varphi', color: '#8b7cf6', text: '은닉층 활성화(tanh·ReLU 등). 뉴런마다 따로, 같은 함수를 적용' },
          { sym: '\\sigma', color: '#2ec4a0', text: '출력층의 시그모이드 — 0~1 사이 확률처럼 만든다' },
        ],
        note: '행렬 곱 한 번이 이 층의 모든 가중합을 한꺼번에 계산해요. 그래서 컴퓨터(GPU)가 신경망을 빠르게 계산할 수 있어요.' }),
      card({ title: '실험실 2: 층은 공간을 휘고 접는다', emoji: '🌀', tag: '직접 해 보기' },
        p('2→2 층 하나가 평면 위의 격자(왼쪽)를 어떻게 바꾸는지 봐요. 활성화 함수가 「없음」이면 격자는 기울고 늘어나기만 하지만(선형 변환), tanh·ReLU 가 있으면 ', b('휘거나 접혀요'), '. 이 휘어짐 덕분에 직선으로 못 가르던 것이 갈라져요.'),
        lab(조작판(cols(sA11.el, sA12.el), cols(sA21.el, sA22.el), cols(sC1.el, sC2.el), s휨.el,
          단추줄(세팅('기울이기(선형)', [1, 0.6, 0, 1, 0, 0, 'linear'], '활성화가 없으면 격자는 평행사변형으로 기울기만 해요 — 직선은 직선으로 남아요.'), 세팅('휘기(tanh)', [1.4, 0.4, -0.4, 1.4, 0, 0, 'tanh'], 'tanh 가 끝을 눌러 격자가 베개 모양으로 휘어요.'), 세팅('접기(ReLU)', [1, 0, 0, 1, 0.5, 0.5, 'relu'], 'ReLU 는 음수 부분을 0 으로 눌러 격자를 접어요 — 접힌 선이 생겨요.'), 세팅('XOR 풀기(ReLU)', [1, 1, 1, 1, 0, -1, 'relu'], 'XOR 의 점 네 개: 파랑 (0,1) 과 (1,0) 이 한 점으로 모이고, 분홍 (0,0)·(1,1) 은 그 점에서 떨어져 직선 하나로 가를 수 있게 돼요!')), 설명글), 계기2.el, cols(칸입력, 칸출력))),
      note('idea', p('층을 여러 번 쌓으면 「휘고 접는」 일을 거듭해서, 아무리 얽힌 자료도 마지막 층에서는 직선 하나로 가를 수 있게 펴 줘요. 딥러닝이 하는 일의 핵심 그림이에요. 또 「은닉층」이 중요한 이유는 입력(보이는 것)도 출력(보이는 것)도 아닌 중간 표현을 스스로 만들기 때문이에요.')),
      deeper('가중치 개수 세기',
        p('입력 n, 은닉 m, 출력 k 인 신경망의 학습 대상은 가중치 n·m + m·k, 편향 m + k 개예요. 2-3-2 는 (6+6) + (3+2) = 17 개. 입력이 28×28 = 784 픽셀인 이미지를 은닉 100 개에 연결하면 첫 층만 78,500 개! 그래서 이미지에는 연결을 아끼는 합성곱(6단원)을 써요.'),
        p('또한 은닉층 활성화를 ', b('모두 없애면'), ' W²(W¹x+b¹)+b² = (W²W¹)x + (W²b¹+b²) 라서 층이 몇 개여도 한 층짜리와 같아져요.')),
      quiz('u5-forward', [
        { q: '입력 2개, 은닉 3개인 층의 가중치 행렬 W 의 크기는?', options: ['3 × 2', '2 × 3', '3 × 3', '2 × 2'], answer: 0, explain: '(뉴런 수) × (앞 층 뉴런 수) = 3 × 2 로, W·x 가 길이 3 의 벡터가 돼요.' },
        { q: '2-3-2 신경망에서 학습할 값(가중치+편향)은 모두 몇 개일까요?', options: ['17', '12', '10', '5'], answer: 0, explain: '가중치 6+6, 편향 3+2 = 17.' },
        { q: '은닉층의 활성화 함수를 모두 없애면(항등 함수) 신경망은?', options: ['층이 몇 개여도 일차식 하나와 같다', '더 강력해진다', '학습이 불가능하다', '출력이 항상 0'], answer: 0, explain: '행렬끼리 곱하면 하나의 행렬이 되니까요.' },
      ]),
    );

    function 선택알림() { 선택 = { t: 'W', l: 0, i: 0, j: 0 }; }
    function 갱신() {
      const f = 순서(), 좌 = 선택.t === 'W' ? net.W[선택.l][선택.i][선택.j] : net.B[선택.l][선택.i];
      fill(선택글, 선택.t === 'W' ? `✏️ 고른 값: 가중치 W${선택.l + 1}[${선택.i + 1},${선택.j + 1}] ( ${선택.l === 0 ? '입력' : '은닉'}${선택.j + 1} → ${선택.l === 0 ? '은닉' : '출력'}${선택.i + 1} )` : `✏️ 고른 값: 편향 b${선택.l + 1}[${선택.i + 1}] ( ${선택.l === 0 ? '은닉' : '출력'}${선택.i + 1} )`);
      sSel.set(Math.max(-3, Math.min(3, 좌)), false);
      계기.set('y1', fmt(f.A[2][0], 3)); 계기.set('y2', fmt(f.A[2][1], 3)); 계기.set('cnt', String(net.W.reduce((s, M) => s + M.length * M[0].length, 0) + net.B.reduce((s, v) => s + v.length, 0)));
      // 행렬 보기
      const 행렬 = (M) => String.raw`\begin{bmatrix}` + M.map((r) => r.map((v) => fmt(v, 2)).join('&')).join(String.raw`\\`) + String.raw`\end{bmatrix}`;
      const 열 = (v) => 행렬(v.map((q) => [q]));
      const 이름 = ['\\varphi', '\\sigma'];
      fill(칸행렬, ...[0, 1].map((l) => h('div', { style: { overflowX: 'auto' } }, tex(String.raw`\textcolor{#8b7cf6}{\mathbf{a}^{(${l + 1})}} = ${이름[l]}\Big(\textcolor{#ff6f91}{${행렬(net.W[l])}}\textcolor{#4ea8de}{${열(f.A[l])}} + \textcolor{#f6bd16}{${열(net.B[l])}}\Big) = \textcolor{#8b7cf6}{${열(f.A[l + 1])}}`, true))));
      그림도.redraw();
    }
    const 그림도 = plot(칸도, { height: 360, xmin: 0, xmax: 10, ymin: 0, ymax: 6, pad: { l: 6, r: 6, t: 6, b: 6 } });
    그림도.render = () => {
      const g = 그림도, f = 순서(), 크기 = net.sizes, 위 = 크기.map(Y좌표);
      g.clear('#fffdf8');
      for (let l = 0; l < 2; l++) for (let i = 0; i < 크기[l + 1]; i++) for (let j = 0; j < 크기[l]; j++) {
        const w = net.W[l][i][j], 고름 = 선택.t === 'W' && 선택.l === l && 선택.i === i && 선택.j === j;
        const [ax, ay, bx, by] = [X좌표[l], 위[l][j], X좌표[l + 1], 위[l + 1][i]];
        g.seg(ax, ay, bx, by, { color: 고름 ? '#f6bd16' : w >= 0 ? '#ff6f91' : '#4ea8de', width: 1 + Math.min(7, Math.abs(w) * 2.6) + (고름 ? 2 : 0), alpha: 고름 ? 1 : 0.75 });
        const t = 0.3 + 0.07 * i; g.text(ax + (bx - ax) * t, ay + (by - ay) * t, fmt(w, 2), { size: 11, bold: true, bg: '#fff', color: '#3a3550' });
      }
      const 라벨 = ['입력층', '은닉층', '출력층'];
      for (let l = 0; l < 3; l++) {
        g.text(X좌표[l], 5.75, 라벨[l], { size: 13, bold: true, color: '#6a4c93' });
        for (let i = 0; i < 크기[l]; i++) {
          const a = f.A[l][i], 고름 = 선택.t === 'B' && 선택.l === l - 1 && 선택.i === i;
          const t = Math.max(0, Math.min(1, l === 0 ? 0.55 : l === 2 ? a : act === 'relu' ? a / 2 : act === 'sigmoid' ? a : (a + 1) / 2));
          g.points([[X좌표[l], 위[l][i]]], { color: l === 0 ? '#4ea8de' : l === 2 ? '#2ec4a0' : '#8b7cf6', r: 25, stroke: 고름 ? '#f6bd16' : '#fff', strokeWidth: 고름 ? 6 : 2, alpha: 0.35 + 0.65 * t });
          g.text(X좌표[l], 위[l][i], fmt(a, 2), { color: '#fff', bold: true, size: 14 });
          if (l > 0) g.text(X좌표[l], 위[l][i] - 0.62, 'b=' + fmt(net.B[l - 1][i], 2), { size: 10, color: '#a77700', bold: true });
        }
      }
    };
    그림도.onPointer({
      down: (x, y) => {
        const 크기 = net.sizes, 위 = 크기.map(Y좌표);
        for (let l = 1; l < 3; l++) for (let i = 0; i < 크기[l]; i++) if (Math.hypot(x - X좌표[l], y - 위[l][i]) < 0.55) { 선택 = { t: 'B', l: l - 1, i }; 갱신(); return; }
        let 최고 = null, 거리 = 0.28;
        for (let l = 0; l < 2; l++) for (let i = 0; i < 크기[l + 1]; i++) for (let j = 0; j < 크기[l]; j++) { const d = 선거리(x, y, X좌표[l], 위[l][j], X좌표[l + 1], 위[l + 1][i]); if (d < 거리) { 거리 = d; 최고 = { t: 'W', l, i, j }; } }
        if (최고) { 선택 = 최고; 갱신(); }
      },
    });

    /* 격자 변환 그림 */
    const 그림입 = plot(칸입력, { height: 300, xmin: -2.2, xmax: 2.2, ymin: -2.2, ymax: 2.2, equal: true, xlabel: '입력 공간' });
    const 그림출 = plot(칸출력, { height: 300, xmin: -3, xmax: 3, ymin: -3, ymax: 3, equal: true, xlabel: '층을 지난 뒤의 공간' });
    const 선들 = [];
    for (let k = -4; k <= 4; k++) { const v = k * 0.5; 선들.push({ 방향: 'v', v, 색: '#ff6f91' }, { 방향: 'h', v, 색: '#4ea8de' }); }
    const 굵기 = (l) => (Math.abs(l.v) < 1e-9 ? 3.5 : 1.8);
    const XOR점 = [[0, 0, '#ff6f91'], [1, 1, '#ff6f91'], [0, 1, '#4ea8de'], [1, 0, '#4ea8de']];
    그림입.render = () => {
      const g = 그림입; g.clear(); g.axes({ grid: false });
      for (const l of 선들) { const t = Array.from({ length: 41 }, (_, i) => -2 + (4 * i) / 40); g.line(l.방향 === 'v' ? t.map(() => l.v) : t, l.방향 === 'v' ? t : t.map(() => l.v), { color: l.색, width: 굵기(l), alpha: 0.8 }); }
      if (예시점) for (const [x, y, c] of XOR점) g.points([[x, y]], { color: c, r: 9 });
    };
    그림출.render = () => {
      const g = 그림출; let lo = Infinity, hi = -Infinity;
      for (const [px, py] of [[-2, -2], [2, 2], [-2, 2], [2, -2], [0, 0]]) for (const q of 사상(px, py)) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
      const m = Math.max(1.2, Math.abs(lo), Math.abs(hi)) * 1.1; g.setRange({ xmin: -m, xmax: m, ymin: -m, ymax: m });
      g.clear(); g.axes({ grid: false });
      for (const l of 선들) { const t = Array.from({ length: 81 }, (_, i) => -2 + (4 * i) / 80), P = t.map((s) => 사상(l.방향 === 'v' ? l.v : s, l.방향 === 'v' ? s : l.v)); g.line(P.map((q) => q[0]), P.map((q) => q[1]), { color: l.색, width: 굵기(l), alpha: 0.85 }); }
      if (예시점) for (const [x, y, c] of XOR점) { const q = 사상(x, y); g.points([q], { color: c, r: 9 }); }
    };
    function 격자갱신() { 그림입.redraw(); 그림출.redraw(); 계기2.set('det', fmt(Math.abs(a11 * a22 - a12 * a21), 2) + (휨 === 'linear' ? '' : ' (활성화가 있으면 곳마다 달라요)')); }
    갱신(); 격자갱신();
  },
};
