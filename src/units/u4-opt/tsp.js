/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 4-5 외판원 문제와 어림 방법 — 도시를 찍고, 전수조사·가까운 곳부터·2-opt 개선을 견주어 본다.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot } from '../../lib/plot.js';
import { rng, fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { tourLength, bruteForce, nearestNeighbor, twoOpt, factorial, sci, humanTime } from './calc.js';
import { 조작판, 단추줄, 표 } from './parts.js';

const 한계 = 9;   // 이 개수까지는 실시간 전수조사 (8! = 40,320 가지)

export default {
  id: 'tsp', title: '외판원 문제와 어림 방법', emoji: '🚚',
  summary: '도시가 몇 개만 늘어도 경우의 수가 폭발해요. 그래서 「꽤 괜찮은 답」을 빨리 구하는 지혜가 필요해요.',
  render(root) {
    const r = rng(4);
    let 도시 = [], 보기 = 'opt', 시작 = 'click', 틀 = 0, 재생 = false, 시계 = 0, 끌기 = -1, 결과 = null, N = 8;
    const 무작위 = (n) => { 도시 = Array.from({ length: n }, () => [8 + r.rand() * 84, 8 + r.rand() * 84]); 계산(); };
    const sN = slider({ label: '무작위 도시 수', min: 4, max: 14, step: 1, value: N, color: '#4ea8de', onInput: (v) => { N = v; } });
    const s보기 = segmented({ label: '그림에 보여 줄 경로', options: [{ value: 'click', label: '1️⃣ 찍은 순서' }, { value: 'nn', label: '2️⃣ 가까운 곳부터' }, { value: 'opt', label: '3️⃣ 2-opt 개선' }, { value: 'brute', label: '🏆 전수조사(최적)' }], value: 보기, onChange: (v) => { 보기 = v; 그림.redraw(); } });
    const s시작 = segmented({ label: '2-opt 를 어디서 출발?', options: [{ value: 'click', label: '찍은 순서' }, { value: 'nn', label: '가까운 곳부터 결과' }], value: 시작, onChange: (v) => { 시작 = v; 계산(); } });
    const 계기 = readouts([{ key: 'n', label: '도시 수 n', color: '#4ea8de' }, { key: 'cnt', label: '가능한 경로 (n−1)!', color: '#ff6f91' }, { key: 'time', label: '1초에 10억 경로를 봐도', color: '#f6bd16' }]);
    const 칸 = h('div'), 칸표 = h('div'), 칸수 = h('div');
    const 글 = h('div', { style: { fontWeight: '700', color: '#6a4c93', minHeight: '24px' } });

    function 계산() {
      const n = 도시.length;
      if (n < 3) { 결과 = null; 갱신(); return; }
      const click = [...Array(n).keys()], nn = nearestNeighbor(도시, 0);
      const opt = twoOpt(도시, 시작 === 'click' ? click : nn.order);
      const brute = n <= 한계 ? bruteForce(도시) : null;
      결과 = { click, nn, opt, brute };
      틀 = Math.min(틀, opt.steps.length - 1);
      갱신();
    }
    function 갱신() {
      const n = 도시.length, 경로수 = n >= 1 ? factorial(Math.max(0, n - 1)) : 0;
      계기.set('n', String(n)); 계기.set('cnt', n > 1 ? sci(경로수) : '—'); 계기.set('time', n > 1 ? humanTime(경로수 / 1e9) : '—');
      if (!결과) { fill(칸표, p('도시를 3개 이상 찍어 보세요. 그래프 빈 곳을 누르면 도시가 생겨요.')); 그림.redraw(); return; }
      const 최적 = 결과.brute ? 결과.brute.length : null, 기준 = 최적 ?? Math.min(결과.nn.length, 결과.opt.length);
      const 줄 = [
        ['1️⃣ 찍은 순서 그대로', fmt(tourLength(도시, 결과.click), 1), 'n 번', 'click'],
        ['2️⃣ 가까운 곳부터(욕심쟁이)', fmt(결과.nn.length, 1), `거리 비교 ${결과.nn.ops}번`, 'nn'],
        ['3️⃣ 2-opt 개선', fmt(결과.opt.length, 1), `${결과.opt.steps.length - 1}번 고침 · 비교 ${결과.opt.ops}번`, 'opt'],
        ['🏆 전수조사', 결과.brute ? fmt(결과.brute.length, 1) : '불가능 😵', 결과.brute ? `경로 ${결과.brute.count.toLocaleString()}가지 검사` : `경로 ${sci(경로수)}가지`, 'brute'],
      ];
      fill(칸표, 표(['방법', '경로 길이', '한 일', `${최적 !== null ? '최적' : '가장 짧은 어림'}의 몇 배?`], 줄.map(([a, len, ops, k]) => [a, len, ops, k === 'brute' ? (결과.brute ? '1.00배' : '—') : (len === '—' ? '—' : fmt(parseFloat(len) / 기준, 2) + '배')]),
        { rowStyle: (i) => (줄[i][3] === 보기 ? { background: '#f3effa', fontWeight: '800' } : null) }));
      if (보기 === 'opt') fill(글, `🔧 2-opt: 처음부터 ${틀}번째 개선 — 길이 ${fmt(tourLength(도시, 결과.opt.steps[Math.min(틀, 결과.opt.steps.length - 1)]), 1)}`);
      else fill(글, '');
      그림.redraw();
    }
    loop((dt) => {
      if (!재생 || !결과) return; 시계 += dt;
      if (시계 > 0.7) { 시계 = 0; if (틀 >= 결과.opt.steps.length - 1) 재생 = false; else { 틀++; 갱신(); } }
    });

    // 경우의 수 폭발표
    const 폭발 = [5, 8, 10, 12, 15, 20, 25].map((n) => { const c = factorial(n - 1) / 2; return [h('b', {}, n + '개'), sci(c), humanTime(c / 1e9)]; });
    fill(칸수, 표(['도시 수', '서로 다른 경로 (n−1)!/2', '1초에 10억 경로를 검사해도 걸리는 시간'], 폭발));

    root.append(
      say(p('택배 기사님이 도시 n 곳을 ', b('한 번씩만'), ' 들르고 출발지로 돌아와야 해요. 어떤 순서로 가야 총 이동 거리가 가장 짧을까요? 이것이 유명한 ', b('외판원 문제(TSP)'), '예요.'),
        p('모든 순서를 다 해 보면 정답은 확실히 찾아요. 그런데 도시가 늘면 순서의 수가 ', em('팩토리얼'), '로 폭발해요. 직접 확인해 봐요!')),
      card({ title: '실험실: 도시를 찍고 세 가지 방법을 견주기', emoji: '🚚', tag: '직접 해 보기' },
        p('그래프의 빈 곳을 누르면 도시가 생기고, 도시를 끌면 옮겨져요. 도시를 ', b(한계 + '개'), ' 이하로 두면 전수조사도 해요(그 이상은 컴퓨터가 포기!).'),
        lab(조작판(sN.el, 단추줄(button('🎲 무작위로 만들기', () => 무작위(N), { kind: 'primary' }), button('⌫ 마지막 도시 지우기', () => { 도시.pop(); 계산(); }, { kind: 'ghost' }), button('🧹 모두 지우기', () => { 도시 = []; 계산(); }, { kind: 'ghost' })), s보기.el, s시작.el,
          단추줄(button('▶ 2-opt 개선 재생', () => { if (!결과) return; 보기 = 'opt'; s보기.set('opt', false); 틀 = 0; 재생 = true; 시계 = 0.6; 갱신(); }, { kind: 'pink' }), button('⏭ 한 번 고치기', () => { if (!결과) return; 보기 = 'opt'; s보기.set('opt', false); 틀 = Math.min(틀 + 1, 결과.opt.steps.length - 1); 갱신(); }, { kind: 'ghost' }))),
        계기.el, 글, 칸)),
      card({ title: '성적표', emoji: '📋' }, p('가까운 곳부터 가는 방법은 빠르지만 마지막에 멀리 돌아가는 경우가 많아요. 2-opt 는 얽힌(교차하는) 길을 풀어 줘서 대개 크게 좋아져요.'), 칸표),
      card({ title: '경우의 수 폭발', emoji: '💥' }, p('n 개 도시를 도는 서로 다른 경로(방향 무시)는 (n−1)!/2 가지예요. 컴퓨터가 1초에 10억 개를 검사한다고 쳐요.'), 칸수),
      note('idea', p('2-opt 는 ', b('「길 두 개를 골라 서로 이어 붙이는 방식을 바꿔 보고, 짧아지면 채택」'), '을 반복해요. 교차하는 두 길은 항상 풀어 주는 편이 더 짧아요(삼각형의 두 변의 합 > 나머지 한 변). 이렇게 지금 상태에서 조금씩 고쳐 나가는 방식을 ', b('지역 탐색'), '이라고 해요.')),
      formula({ title: '수식 해부: 경로 길이와 경우의 수',
        tex: String.raw`L(\pi)=\sum_{i=1}^{n}\textcolor{#4ea8de}{d}\big(\pi_i,\ \pi_{i+1}\big)\ \ (\pi_{n+1}=\pi_1),\qquad \textcolor{#ff6f91}{\frac{(n-1)!}{2}}\ \text{가지}`,
        read: '경로 길이는 이웃한 도시 사이 거리를 모두 더한 것(마지막에 출발지로 돌아옴). 가능한 경로의 수는 (n−1)! 나누기 2.',
        legend: [
          { sym: '\\pi', color: '#3a3550', text: '도시를 방문하는 순서(예: 3→1→4→2). 이 순서가 우리가 고르는 「변수」' },
          { sym: 'd(\\pi_i,\\pi_{i+1})', color: '#4ea8de', text: '두 도시 사이 직선거리 √((x₁−x₂)²+(y₁−y₂)²)' },
          { sym: '(n-1)!', color: '#ff6f91', text: '출발지를 고정하면 나머지 n−1 곳을 늘어놓는 방법의 수 — 팩토리얼이라 폭발한다' },
          { sym: '\\div 2', color: '#8b7cf6', text: '시계 방향과 반시계 방향은 길이가 같은 경로라 절반으로 센다' },
        ],
        note: 'n=10 이면 약 18만, n=20 이면 약 6×10¹⁶ 가지예요. 이런 문제를 「계산이 어려운 문제(NP-난해)」라고 불러요. 정답을 보장하는 빠른 방법이 아직 발견되지 않았어요.' }),
      deeper('어림 알고리즘은 얼마나 믿을 수 있나?',
        p('유클리드 평면에서는 최소 신장 트리를 이용해 최적의 약 1.5배 이내를 보장하는 방법(크리스토피데스)이 있어요. 실제 연구용 알고리즘(예: LKH)은 수만 개 도시도 최적에 아주 가깝게 풀어요.'),
        p('배송 경로, 반도체 회로 드릴 순서, DNA 조각 이어 붙이기 등 현실의 많은 문제가 외판원 문제의 변형이에요. 인공지능에서도 「완벽한 답 대신 괜찮은 답을 빨리」 는 가장 흔한 타협이에요.')),
      quiz('u4-tsp', [
        { q: '도시 6개를 도는 서로 다른 경로(방향 무시)는 몇 가지일까요?', options: ['60', '120', '720', '6'], answer: 0, explain: '(6−1)!/2 = 120/2 = 60.', hint: '(n−1)!/2 에 n=6 을 넣어요.' },
        { q: '「가까운 곳부터 가기」의 특징은?', options: ['빠르지만 최적이 아닐 수 있다', '항상 최적이다', '전수조사보다 느리다', '도시 수에 상관없이 불가능하다'], answer: 0, explain: '지금 눈앞의 이득만 보는 욕심쟁이 방법이라 마지막에 크게 손해 볼 수 있어요.' },
        { q: '2-opt 가 하는 일은?', options: ['두 길을 바꿔 이어 짧아지면 채택하는 것을 반복', '모든 순서를 검사', '도시를 하나씩 지움', '길을 무작위로 섞기만 함'], answer: 0, explain: '교차하는 길을 풀면 총 거리가 줄어요.' },
      ]),
    );

    const 그림 = plot(칸, { height: 430, xmin: 0, xmax: 100, ymin: 0, ymax: 100, equal: true, pad: { l: 8, r: 8, t: 8, b: 8 } });
    그림.render = () => {
      const g = 그림; g.clear('#fffdf8');
      g.rect(0, 0, 100, 100, { stroke: '#e3dbf3', width: 2 });
      const 순서 = !결과 ? null : 보기 === 'click' ? 결과.click : 보기 === 'nn' ? 결과.nn.order : 보기 === 'opt' ? 결과.opt.steps[Math.min(틀, 결과.opt.steps.length - 1)] : (결과.brute ? 결과.brute.order : null);
      const 칠 = { click: '#9a93ad', nn: '#4ea8de', opt: '#ff6f91', brute: '#2ec4a0' }[보기];
      if (순서) {
        for (let i = 0; i < 순서.length; i++) { const a = 도시[순서[i]], c = 도시[순서[(i + 1) % 순서.length]]; g.arrow(a[0], a[1], c[0], c[1], { color: 칠, width: 3.5, head: 9 }); }
        g.text(50, 96, `총 길이 ${fmt(tourLength(도시, 순서), 1)}`, { color: 칠, bold: true, size: 16 });
      } else if (보기 === 'brute' && 결과) g.text(50, 50, `도시가 ${한계}개를 넘어서 전수조사 불가 — (n−1)! = ${sci(factorial(도시.length - 1))}`, { color: '#e0507a', bold: true, size: 14 });
      도시.forEach(([x, y], i) => {
        g.points([[x, y]], { color: i === 0 ? '#ff8a5c' : '#6a4c93', r: 11, stroke: '#fff' });
        g.text(x, y, String(i + 1), { color: '#fff', bold: true, size: 12 });
      });
      if (!도시.length) g.text(50, 50, '👆 여기를 눌러 도시를 찍어 보세요', { color: '#9a93ad', bold: true, size: 16 });
    };
    그림.onPointer({
      down: (x, y) => {
        const k = 그림.nearest(도시, x, y, 16);
        if (k >= 0) 끌기 = k; else if (도시.length < 30 && x >= 0 && x <= 100 && y >= 0 && y <= 100) { 도시.push([x, y]); 계산(); }
      },
      move: (x, y, e, 누름) => { if (누름 && 끌기 >= 0) { 도시[끌기] = [Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y))]; 계산(); } },
      up: () => { 끌기 = -1; },
    });
    무작위(N);
  },
};
