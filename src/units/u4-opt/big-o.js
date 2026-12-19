/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 4-1 복잡도와 빅오 표기법 — 성장 곡선, 「연산 1번 = 1µs」 시간표, 탐색·정렬 경주, 빅오 정의 실험.
import { h, p, b, em, say, card, lab, slider, segmented, button, toggle, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { growth, sci, humanTime, binarySearchTrace, bubbleSortTrace, mergeSortTrace } from './calc.js';
import { 조작판, 단추줄, 표, 범례 } from './parts.js';

const 곡선 = [
  { k: 'c', 이름: 'O(1)', 색: '#9a93ad' },
  { k: 'log', 이름: 'O(log n)', 색: '#2ec4a0' },
  { k: 'n', 이름: 'O(n)', 색: '#4ea8de' },
  { k: 'nlog', 이름: 'O(n log n)', 색: '#8b7cf6' },
  { k: 'n2', 이름: 'O(n²)', 색: '#f6bd16' },
  { k: 'exp', 이름: 'O(2ⁿ)', 색: '#ff8a5c' },
  { k: 'fact', 이름: 'O(n!)', 색: '#ff6f91' },
];

export default {
  id: 'big-o', title: '복잡도와 빅오 표기법', emoji: '⏱️',
  summary: '문제가 커질 때 계산이 얼마나 느려지는지를 한 눈에 — 알고리즘의 성적표.',
  render(root) {
    /* ── 실험실 1: 성장 곡선 ── */
    let 범위 = 12, 로그 = false;
    const sRange = slider({ label: 'n 의 범위(그래프 가로 끝)', min: 4, max: 40, step: 1, value: 범위, color: '#4ea8de', onInput: (v) => { 범위 = v; 그림1.redraw(); } });
    const tLog = toggle({ label: '세로축을 로그 눈금으로(10의 거듭제곱)', value: false, onChange: (v) => { 로그 = v; 그림1.redraw(); } });
    const 칸1 = h('div');

    /* ── 실험실 2: 시간표 ── */
    let n표 = 20, 연산초 = 1e-6;
    const sN = slider({ labelTex: 'n', label: '문제 크기', min: 1, max: 100, step: 1, value: n표, color: '#ff6f91', onInput: (v) => { n표 = v; 표그리기(); } });
    const s속도 = segmented({ label: '연산 1번이 걸리는 시간', options: [{ value: 1e-6, label: '1µs (백만분의 1초)' }, { value: 1e-9, label: '1ns (슈퍼 빠름)' }], value: 1e-6, onChange: (v) => { 연산초 = v; 표그리기(); } });
    const 칸표 = h('div');
    function 표그리기() {
      const g = growth(n표);
      fill(칸표, 표(['복잡도', '연산 횟수', '걸리는 시간'], 곡선.map((c) => {
        const ops = g[c.k], t = ops * 연산초;
        return [h('b', { style: { color: c.색 } }, c.이름), sci(ops), h('span', { style: { color: t > 3.15e7 ? '#e0507a' : t > 1 ? '#a77700' : '#13866a', fontWeight: '800' } }, humanTime(t))];
      })));
    }

    /* ── 실험실 3: 탐색 경주 ── */
    let k탐색 = 10, 경주시간 = -1;
    const 계기3 = readouts([{ key: 'n', label: '칸의 수 n', color: 색.sky }, { key: 'lin', label: '순차 탐색 비교 수', color: '#ff8a5c' }, { key: 'bin', label: '이분 탐색 비교 수', color: '#2ec4a0' }, { key: 'x', label: '필요한 비교 수의 배율', color: 색.lilac }]);
    const 막대 = (c) => h('div', { style: { height: '22px', width: '0%', background: c, borderRadius: '11px', transition: 'width .1s' } });
    const 선막대 = 막대('#ff8a5c'), 이막대 = 막대('#2ec4a0');
    const 틀 = (이름, m) => h('div', {}, h('div', { style: { fontWeight: '800', fontSize: '.9rem' } }, 이름), h('div', { style: { background: '#f3effa', borderRadius: '11px', overflow: 'hidden' } }, m));
    const sK = slider({ label: '칸의 수 n = 2의 몇 제곱?', min: 3, max: 20, step: 1, value: k탐색, fmt: (v) => `2^${v} = ${(2 ** v).toLocaleString()}`, color: '#2ec4a0', onInput: (v) => { k탐색 = v; 경주시간 = -1; 탐색준비(); } });
    let 이분횟수 = 1, n탐색 = 1;
    function 탐색준비() {
      n탐색 = 2 ** k탐색;
      const arr = Array.from({ length: n탐색 }, (_, i) => i * 2);
      이분횟수 = binarySearchTrace(arr, arr[n탐색 - 1]).length;          // 가장 나쁜 경우: 맨 끝 값을 찾는다
      선막대.style.width = '0%'; 이막대.style.width = '0%';
      계기3.set('n', n탐색.toLocaleString()); 계기3.set('lin', '0'); 계기3.set('bin', '0'); 계기3.set('x', '—');
    }
    loop((dt) => {
      if (경주시간 < 0) return;
      경주시간 += dt;
      const rate = n탐색 / 3;                    // 순차 탐색이 3초 만에 끝나는 속도로 둘 다 같은 속도로 비교한다
      const 선 = Math.min(n탐색, Math.floor(경주시간 * rate)), 이 = Math.min(이분횟수, Math.floor(경주시간 * rate));
      선막대.style.width = (100 * 선 / n탐색).toFixed(1) + '%'; 이막대.style.width = (100 * 이 / 이분횟수).toFixed(1) + '%';
      계기3.set('lin', 선.toLocaleString()); 계기3.set('bin', 이.toLocaleString());
      if (선 >= n탐색) { 계기3.set('x', '×' + Math.round(n탐색 / 이분횟수).toLocaleString()); 경주시간 = -1; }
    });

    /* ── 실험실 4: 정렬 경주 ── */
    let n정렬 = 16, 속도 = 12, 씨 = 3, 배열 = [], 거품 = [], 병합 = [], 진행 = 0, 달리는중 = false;
    const 계기4 = readouts([{ key: 'bub', label: '거품 정렬 비교', color: '#f6bd16' }, { key: 'mer', label: '병합 정렬 비교', color: '#8b7cf6' }, { key: 'need', label: '끝나려면', color: '#2ec4a0' }]);
    const sNs = slider({ label: '정렬할 개수', min: 6, max: 40, step: 1, value: n정렬, color: '#f6bd16', onInput: (v) => { n정렬 = v; 섞기(false); } });
    const sSp = slider({ label: '속도(비교 횟수/초)', min: 2, max: 150, step: 1, value: 속도, color: '#8b7cf6', onInput: (v) => { 속도 = v; } });
    const 칸거품 = h('div'), 칸병합 = h('div');
    function 섞기(시작) {
      const r = rng(씨++);
      배열 = r.shuffle(Array.from({ length: n정렬 }, (_, i) => i + 1));
      거품 = bubbleSortTrace(배열); 병합 = mergeSortTrace(배열); 진행 = 0; 달리는중 = 시작;
      계기4.set('need', `거품 ${거품.length}번 · 병합 ${병합.length - 1}번`);
      그림거품.redraw(); 그림병합.redraw();
    }
    loop((dt) => { if (!달리는중) return; 진행 += dt * 속도; 그림거품.redraw(); 그림병합.redraw(); if (진행 > Math.max(거품.length, 병합.length) + 1) 달리는중 = false; });
    function 막대그리기(g, 상태, 끝, 색칠) {
      g.setRange({ xmin: 0.3, xmax: n정렬 + 0.7, ymin: 0, ymax: n정렬 * 1.08 });
      g.clear(); g.axes({ grid: false, xticks: false, yticks: false });
      const a = 상태.a, 칠 = a.map((_, i) => (끝 ? '#2ec4a0' : 상태.hi.includes(i) ? '#ff6f91' : 색칠));
      g.bars(a.map((_, i) => i + 1), a, 0.8, { colors: 칠, alpha: 1 });
    }

    /* ── 실험실 5: 빅오 정의 ── */
    let c5 = 4, n05 = 8;
    const f5 = (n) => 3 * n * n + 5 * n + 20;
    const 계기5 = readouts([{ key: 'ok', label: 'n ≥ n₀ 에서 f ≤ c·n² ?', color: '#2ec4a0' }, { key: 'bad', label: '처음으로 어긋나는 n', color: '#ff6f91' }]);
    const sC = slider({ label: '상수 c', min: 1, max: 10, step: 0.5, value: c5, color: '#f6bd16', onInput: (v) => { c5 = v; 그림5.redraw(); } });
    const sN0 = slider({ labelTex: 'n_0', label: '시작점', min: 1, max: 30, step: 1, value: n05, color: '#2ec4a0', onInput: (v) => { n05 = v; 그림5.redraw(); } });
    const 칸5 = h('div');
    const 그림5 = { redraw: () => 그림5b && 그림5b.redraw() };
    let 그림5b = null;

    root.append(
      say(p('같은 문제를 푸는 방법이 여러 개일 때, 어느 쪽이 더 좋을까요? 「빨리 끝난다」를 ', b('초'), '로 재면 컴퓨터마다 달라서 공평하지 않아요.'),
        p('그래서 컴퓨터 과학자들은 ', em('문제 크기 n 이 커질 때 연산 횟수가 어떻게 늘어나는가'), '를 봐요. 이 성장 속도를 ', b('시간 복잡도'), ', 이를 간단히 적는 기호를 ', b('빅오(O) 표기법'), '이라고 불러요.')),
      card({ title: '실험실 1: 성장 곡선 7형제', emoji: '📈', tag: '직접 해 보기' },
        p('n 이 커질수록 곡선이 얼마나 빨리 치솟는지 보세요. 선형 눈금에서는 아래쪽 곡선들이 바닥에 붙어 보이니, 로그 눈금도 켜 보세요.'),
        lab(조작판(sRange.el, tLog.el, 범례(곡선.map((c) => [c.이름, c.색]))), 칸1)),
      note('idea', p('작은 n 에서는 어느 곡선이 위인지 헷갈려요. 하지만 n 이 충분히 커지면 순서가 ', b('언제나'), ' 1 < log n < n < n log n < n² < 2ⁿ < n! 로 정해져요. 빅오는 이 「충분히 큰 n」에서의 승부를 말해요.')),
      card({ title: '실험실 2: 「연산 한 번 = 1µs」이면 얼마나 걸릴까?', emoji: '⌛', tag: '직접 해 보기' },
        p('n 을 올려 보세요. n!과 2ⁿ 은 n 이 몇십만 되어도 우주의 나이보다 오래 걸려요. 숫자가 커지는 순간을 잡아 보세요!'),
        lab(조작판(sN.el, s속도.el), 칸표)),
      card({ title: '실험실 3: 순차 탐색 vs 이분 탐색 경주', emoji: '🏁', tag: '시뮬레이션' },
        p('정렬된 n 칸에서 ', b('맨 끝'), '에 있는 값을 찾는 가장 나쁜 경우예요. 순차 탐색은 앞에서부터 하나씩, 이분 탐색은 가운데를 보고 절반씩 버려요.'),
        lab(조작판(sK.el, 단추줄(button('🏁 경주 시작', () => { 탐색준비(); 경주시간 = 0; }, { kind: 'primary' }))), 계기3.el, 틀('🐢 순차 탐색 O(n)', 선막대), 틀('🐇 이분 탐색 O(log n)', 이막대))),
      card({ title: '실험실 4: 거품 정렬 vs 병합 정렬', emoji: '🫧', tag: '시뮬레이션' },
        p('같은 배열을 두 방법으로 동시에 정렬해요. 빨간 막대가 지금 비교 중인 두 칸이고, 다 끝나면 초록으로 바뀌어요. 개수를 늘리면 차이가 폭발해요.'),
        lab(조작판(sNs.el, sSp.el, 단추줄(button('🔀 섞고 출발', () => 섞기(true), { kind: 'pink' }), button('⏸ 멈춤/계속', () => { 달리는중 = !달리는중; }, { kind: 'ghost' }))), 계기4.el,
          h('div', { style: { fontWeight: '800' } }, '🫧 거품 정렬 — O(n²)'), 칸거품, h('div', { style: { fontWeight: '800' } }, '🧩 병합 정렬 — O(n log n)'), 칸병합)),
      formula({ title: '수식 해부: 빅오의 정의',
        tex: String.raw`f(n) = O\big(g(n)\big) \iff \exists\,\textcolor{#f6bd16}{c}>0,\ \textcolor{#2ec4a0}{n_0}\ :\ n \ge \textcolor{#2ec4a0}{n_0} \Rightarrow \textcolor{#ff6f91}{f(n)} \le \textcolor{#f6bd16}{c}\cdot\textcolor{#4ea8de}{g(n)}`,
        read: 'f 는 O(g) 이다 ⟺ 어떤 양수 c 와 n₀ 가 있어서, n 이 n₀ 이상이면 f(n) 은 c 곱하기 g(n) 이하이다.',
        legend: [
          { sym: 'f(n)', color: '#ff6f91', text: '알고리즘이 실제로 하는 연산 횟수(예: 3n²+5n+20)' },
          { sym: 'g(n)', color: '#4ea8de', text: '비교용 단순한 모양(예: n²)' },
          { sym: 'c', color: '#f6bd16', text: '상수 배수 — 컴퓨터가 두 배 느려도 상관없다는 뜻' },
          { sym: 'n_0', color: '#2ec4a0', text: '「충분히 큰 n」의 시작점 — 작은 n 에서의 들쭉날쭉은 무시' },
        ],
        note: '아래 실험실 5에서 c 와 n₀ 를 직접 골라 f ≤ c·g 가 성립하는지 확인해 봐요.' }),
      card({ title: '실험실 5: 정의를 눈으로 — 3n²+5n+20 은 왜 O(n²)?', emoji: '🔬', tag: '직접 해 보기' },
        p('분홍 곡선이 f(n) = 3n² + 5n + 20, 노랑 곡선이 c·n² 예요. n₀ 오른쪽에서 노랑이 분홍 위에 있으면 정의를 만족해요.'),
        lab(조작판(sC.el, sN0.el), 계기5.el, 칸5)),
      deeper('왜 상수와 작은 항을 버릴까?',
        p('n = 1000 일 때 3n²+5n+20 = 3,005,020 이고 3n² = 3,000,000 이에요. 작은 항은 0.2% 밖에 안 돼요. n 이 커질수록 가장 큰 항이 모든 걸 결정하니, ', b('가장 빨리 자라는 항만 남기고 계수도 버려서'), ' O(n²) 이라고 써요.'),
        p('다만 현실에서는 n 이 작을 때 상수가 중요해요. 빅오는 「큰 문제에서의 방향」을 알려 주는 나침반이지, 실제 시간표는 아니에요.')),
      note('fact', p('인공지능에서도 중요해요. 이미지 크기를 두 배로 키우면 어텐션(트랜스포머)의 계산은 약 ', b('네 배'), '로 늘어요(O(n²)). 그래서 긴 글을 처리하는 모델은 이 비용을 줄이는 연구를 해요.')),
      quiz('u4-bigo', [
        { q: '입력 크기 n 이 10배가 되면 연산이 약 100배가 되는 알고리즘은?', options: ['O(n²)', 'O(n)', 'O(log n)', 'O(2ⁿ)'], answer: 0, explain: 'n 이 10배 → n² 은 100배.' },
        { q: '정렬된 100만 개에서 이분 탐색이 최대 몇 번 비교할까요?', options: ['약 20번', '약 1,000번', '약 50만 번', '100만 번'], answer: 0, explain: '2²⁰ ≈ 100만이라 절반씩 20번 버리면 끝나요.' },
        { q: '$5n^2 + 100n + 7$ 의 빅오는?', options: ['$O(n^2)$', '$O(n)$', '$O(100n)$', '$O(5n^2+100n)$'], answer: 0, explain: '가장 빨리 자라는 항만 남기고 계수를 버려요.', hint: 'n 이 아주 커지면 어느 항이 이길까요?' },
        { q: '다음 중 n=60 에서 사실상 끝나지 않는 것은?', options: ['O(n!)', 'O(n log n)', 'O(n²)', 'O(n)'], answer: 0, explain: '60! 은 약 8×10⁸¹ — 우주 나이로도 모자라요.' },
      ]),
    );

    /* 그림 만들기(칸이 DOM 에 붙은 뒤) */
    const 그림1 = plot(칸1, { height: 320, xmin: 1, xmax: 범위, ymin: 0, ymax: 10, xlabel: 'n', ylabel: '연산 횟수' });
    그림1.render = () => {
      const g = 그림1, xs = Array.from({ length: 범위 }, (_, i) => i + 1);
      const 최대 = Math.max(...곡선.map((c) => growth(범위)[c.k]));
      if (로그) g.setRange({ xmin: 1, xmax: 범위, ymin: 0, ymax: Math.max(2, Math.log10(최대) * 1.06) });
      else g.setRange({ xmin: 1, xmax: 범위, ymin: 0, ymax: Math.max(10, 범위 * 4) });
      g.clear(); g.axes({ yfmt: (v) => (로그 ? '10^' + v : String(v)) });
      const ctx = g.ctx, pad = g.o.pad;
      ctx.save(); ctx.beginPath(); ctx.rect(pad.l, pad.t, g.W - pad.l - pad.r, g.H - pad.t - pad.b); ctx.clip();
      for (const c of 곡선) g.line(xs, xs.map((n) => { const v = growth(n)[c.k]; return 로그 ? Math.log10(Math.max(v, 1e-9)) : v; }), { color: c.색, width: 3.2 });
      ctx.restore();
    };
    const 그림거품 = plot(칸거품, { height: 190, pad: { l: 8, r: 8, t: 8, b: 8 } });
    const 그림병합 = plot(칸병합, { height: 190, pad: { l: 8, r: 8, t: 8, b: 8 } });
    그림거품.render = () => {
      const i = Math.min(Math.floor(진행), 거품.length), 끝 = i >= 거품.length;
      막대그리기(그림거품, i === 0 ? { a: 배열, hi: [] } : 거품[i - 1], 끝, '#f6bd16'); 계기4.set('bub', i + '번');
    };
    그림병합.render = () => {
      const i = Math.min(Math.floor(진행), 병합.length - 1), 끝 = i >= 병합.length - 1;
      막대그리기(그림병합, 병합[i], 끝, '#8b7cf6'); 계기4.set('mer', i + '번');
    };
    섞기(false); 탐색준비(); 표그리기();
    그림5b = plot(칸5, { height: 280, xmin: 0, xmax: 40, ymin: 0, ymax: 5000, xlabel: 'n', ylabel: '연산 횟수' });
    그림5b.render = () => {
      const g = 그림5b, M = 40; let 어긋남 = -1;
      for (let n = n05; n <= 400; n++) if (f5(n) > c5 * n * n) { 어긋남 = n; break; }
      g.setRange({ xmin: 0, xmax: M, ymin: 0, ymax: f5(M) * 1.1 });
      g.clear(); g.axes();
      g.rect(n05, 0, M - n05, f5(M) * 1.1, { fill: '#2ec4a0', alpha: 0.08 });
      g.fn((x) => c5 * x * x, { color: '#f6bd16', width: 3.5 });
      g.fn(f5, { color: '#ff6f91', width: 3.5 });
      g.seg(n05, 0, n05, f5(M) * 1.1, { color: '#2ec4a0', width: 2.5, dash: [6, 4] });
      g.text(n05, f5(M) * 1.04, 'n₀', { color: '#2ec4a0', bold: true, size: 15 });
      g.text(M * 0.75, f5(M * 0.75) + f5(M) * 0.07, 'f(n)', { color: '#ff6f91', bold: true });
      g.text(M * 0.5, c5 * M * M * 0.25 - f5(M) * 0.05, 'c·n²', { color: '#a77700', bold: true });
      계기5.set('ok', 어긋남 < 0 ? '⭕ 성립 (400까지 확인)' : '❌ 아직 아님');
      계기5.set('bad', 어긋남 < 0 ? '없음' : 'n = ' + 어긋남);
    };
    그림5b.redraw();
  },
};
