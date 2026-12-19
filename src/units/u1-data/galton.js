/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 1-1 실제 데이터와 시뮬레이션 데이터 — 골턴 보드(구슬 판)를 직접 돌려 데이터를 「만들어」 본다.
import { h, p, b, em, say, card, lab, slider, button, readouts, formula, quiz, note, deeper, segmented } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';

/** 이항 계수 nCk */
function C(n, k) { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; }

export default {
  id: 'galton', title: '실제 데이터 vs 시뮬레이션 데이터', emoji: '🎲',
  summary: '데이터는 「재서」 얻기도 하고, 규칙을 정해 컴퓨터로 「만들어」 얻기도 해요.',
  render(root) {
    let 줄 = 10, 확률 = 0.5, 구슬 = [], 칸 = new Array(11).fill(0), 떨어진 = 0, 속도 = 3;
    const r = rng(2026);
    const 계기 = readouts([
      { key: 'n', label: '떨어진 구슬', color: 색.sky },
      { key: 'mean', label: '평균 칸(실험)', color: 색.pink },
      { key: 'theory', label: '평균 칸(이론 n·p)', color: 색.mint },
    ]);
    function 초기화() { 칸 = new Array(줄 + 1).fill(0); 구슬 = []; 떨어진 = 0; }
    const s줄 = slider({ label: '못의 줄 수 n', min: 4, max: 16, step: 1, value: 줄, color: 색.lilac, onInput: (v) => { 줄 = v; 초기화(); } });
    const s확률 = slider({ label: '오른쪽으로 튈 확률 p', min: 0.1, max: 0.9, step: 0.05, value: 확률, fmt: (v) => fmt(v, 2), color: 색.pink, onInput: (v) => { 확률 = v; 초기화(); } });
    const s속도 = segmented({ label: '떨어뜨리는 빠르기', options: [{ value: 1, label: '🐢 천천히' }, { value: 3, label: '🐇 보통' }, { value: 20, label: '🚀 빠르게' }], value: 3, onChange: (v) => { 속도 = v; } });
    let 켜짐 = true;
    const 멈춤단추 = button('⏸ 멈추기', () => { 켜짐 = !켜짐; 멈춤단추.textContent = 켜짐 ? '⏸ 멈추기' : '▶ 다시 떨어뜨리기'; }, { kind: 'pink' });
    const 판칸 = h('div'), 막대칸 = h('div');

    root.append(
      say(p('AI 를 가르치려면 데이터가 필요해요. 데이터를 얻는 길은 두 가지예요.'),
        p('📏 ', b('실제 데이터'), ' — 키를 재고, 설문을 하고, 센서로 온도를 기록해 얻은 것. 진짜 세상의 모습이지만 모으기 힘들고 잡음·빠진 값이 많아요.'),
        p('💻 ', b('시뮬레이션 데이터'), ' — 「규칙(수학 모델)」을 정해 놓고 컴퓨터가 난수로 만든 것. 얼마든지 많이, 싸게, 위험 없이 만들 수 있지만 ', em('규칙이 틀리면 데이터도 틀려요'), '.')),
      card({ title: '골턴 보드 시뮬레이터', emoji: '🔮', tag: '시뮬레이션' },
        p('구슬이 못에 부딪힐 때마다 확률 p 로 오른쪽, 1−p 로 왼쪽으로 튀어요. 규칙은 이것 하나뿐인데… 쌓인 모양을 보세요!'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s줄.el, s확률.el, s속도.el, 멈춤단추, button('🧹 비우기', 초기화, { kind: 'ghost' })),
          계기.el, h('div', { class: 'cols' }, 판칸, 막대칸))),
      note('idea', p('확률 p 를 0.5 에서 0.8 로 바꾸면 산이 오른쪽으로 옮겨 가요. 줄을 늘리면 산이 더 매끈한 ', b('종 모양'), '이 돼요 — 이게 다음 시간에 볼 ', b('정규 분포'), '의 정체예요!')),
      formula({ title: '수식 해부: 구슬이 k 번째 칸에 떨어질 확률(이항 분포)',
        tex: String.raw`P(X = \textcolor{#ff6f91}{k}) = \textcolor{#8b7cf6}{\binom{n}{k}}\,\textcolor{#2ec4a0}{p^{k}}\,\textcolor{#4ea8de}{(1-p)^{\,n-k}}`,
        read: 'n 번 중 k 번 오른쪽으로 갈 확률 = (그런 길의 수) × (오른쪽 k 번 확률) × (왼쪽 n−k 번 확률)',
        legend: [
          { sym: 'k', color: '#ff6f91', text: '오른쪽으로 튄 횟수 = 도착한 칸 번호(0부터)' },
          { sym: '\\binom{n}{k}', color: '#8b7cf6', text: 'n 번 중 k 번을 고르는 경우의 수 — 같은 칸으로 가는 길이 이만큼 많다' },
          { sym: 'p^k', color: '#2ec4a0', text: '오른쪽으로 k 번 연달아 튈 확률(곱의 법칙)' },
          { sym: '(1-p)^{n-k}', color: '#4ea8de', text: '나머지 n−k 번은 왼쪽' },
        ],
        note: '평균 칸 = n·p, 퍼진 정도(분산) = n·p·(1−p). 막대 그래프의 분홍 점선이 이 식으로 구한 「이론값」이에요. 구슬이 많아질수록 실험 막대가 이론 점선에 붙어요 — 이것이 큰수의 법칙!' }),
      card({ title: '데이터는 어디서 얻나요?', emoji: '🧺' },
        h('div', { class: 'cols' },
          note('fact', p(b('공공 데이터'), ' — 공공데이터포털, 통계청(KOSIS), 기상청 날씨 자료처럼 나라가 공개한 것.')),
          note('fact', p(b('공개 데이터셋'), ' — 손글씨 숫자(MNIST), 붓꽃(Iris)처럼 연구용으로 널리 쓰이는 것.')),
          note('fact', p(b('직접 수집'), ' — 설문, 센서, 실험. 개인정보 동의와 저작권을 꼭 확인!')),
          note('fact', p(b('시뮬레이션'), ' — 자율주행차는 사고 장면을 실제로 만들 수 없으니 가상 도로에서 데이터를 만들어 배워요.'))),
        deeper('시뮬레이션과 AI 는 어떻게 함께 일할까?',
          p('기상 예보는 대기의 움직임을 미분방정식(물리 법칙)으로 시뮬레이션해요. 그런데 계산이 너무 무거워서, 요즘은 「시뮬레이션 결과를 흉내 내는 AI」를 학습시켜 몇 분 걸리던 계산을 몇 초로 줄이기도 해요.'),
          p('반대로 AI 가 「실제 데이터」에서 배운 규칙을 시뮬레이터에 넣어 더 진짜 같은 가상 세계를 만들기도 해요. 둘은 경쟁자가 아니라 짝꿍이에요.'))),
      quiz('u1-galton', [
        { q: '골턴 보드의 구슬 데이터는 어떤 데이터일까?', options: ['시뮬레이션 데이터', '실제로 잰 데이터', '개인정보 데이터', '텍스트 데이터'], answer: 0, explain: '「확률 p 로 오른쪽」이라는 규칙으로 컴퓨터가 만들었으니 시뮬레이션 데이터예요.' },
        { q: '줄 수 n=10, p=0.5 일 때 평균 칸 번호는?', options: ['5', '10', '0.5', '2.5'], answer: 0, explain: '평균 = n·p = 10 × 0.5 = 5' },
        { q: '시뮬레이션 데이터의 가장 큰 약점은?', options: ['규칙(모델)이 틀리면 데이터도 틀린다', '항상 양이 너무 적다', '컴퓨터가 읽을 수 없다', '모으는 데 사람이 꼭 필요하다'], answer: 0, explain: '쓰레기 규칙을 넣으면 쓰레기 데이터가 나와요(Garbage in, garbage out).' },
      ]),
    );

    // 왼쪽: 구슬 판 그림
    const 판 = plot(판칸, { height: 380, xmin: -1, xmax: 1, ymin: -0.1, ymax: 1.05, pad: { l: 6, r: 6, t: 6, b: 6 } });
    판.render = () => {
      판.clear('#fffaf3');
      const 간격 = 1.6 / (줄 + 1);
      for (let i = 0; i < 줄; i++) for (let j = 0; j <= i; j++) 판.points([[(j - i / 2) * 간격, 1 - (i + 1) / (줄 + 1)]], { color: '#c9bfe0', r: 3, stroke: false });
      const 최대 = Math.max(1, ...칸);
      칸.forEach((c, k) => 판.rect((k - 줄 / 2) * 간격 - 간격 * 0.4, -0.08, 간격 * 0.8, (c / 최대) * 0.2, { fill: 색.sky, alpha: 0.6 }));
      판.points(구슬.map((g) => [g.x, g.y]), { color: 색.pink, r: 5 });
    };
    // 오른쪽: 막대(실험) + 점선(이론)
    const 막대 = plot(막대칸, { height: 380, xmin: -0.5, xmax: 줄 + 0.5, ymin: 0, ymax: 0.4, xlabel: '칸 k', ylabel: '비율' });
    막대.render = () => {
      막대.setRange({ xmin: -0.5, xmax: 줄 + 0.5, ymin: 0, ymax: Math.max(0.12, ...칸.map((c) => c / Math.max(1, 떨어진)), C(줄, Math.round(줄 * 확률)) * 확률 ** Math.round(줄 * 확률) * (1 - 확률) ** (줄 - Math.round(줄 * 확률))) * 1.2 });
      막대.clear(); 막대.axes();
      막대.bars(칸.map((_, k) => k), 칸.map((c) => c / Math.max(1, 떨어진)), 0.8, { color: 색.sky });
      const 이론 = 칸.map((_, k) => C(줄, k) * 확률 ** k * (1 - 확률) ** (줄 - k));
      막대.line(칸.map((_, k) => k), 이론, { color: 색.pink, width: 3, dash: [6, 5] });
      막대.points(칸.map((_, k) => [k, 이론[k]]), { color: 색.pink, r: 4 });
      const 평균 = 떨어진 ? 칸.reduce((s, c, k) => s + c * k, 0) / 떨어진 : 0;
      계기.set('n', 떨어진 + '개'); 계기.set('mean', 떨어진 ? fmt(평균, 2) : '—'); 계기.set('theory', fmt(줄 * 확률, 2));
    };

    // 구슬 움직이기: 한 줄 내려갈 때마다 확률 p 로 오른쪽
    let 쌓임 = 0;
    loop((dt) => {
      if (!켜짐) return;
      const 간격 = 1.6 / (줄 + 1);
      쌓임 += dt * 속도 * 4;
      while (쌓임 > 1) { 쌓임 -= 1; 구슬.push({ x: 0, y: 1, 줄: 0, 오른: 0, 목표x: 0 }); }
      for (const g of 구슬) {
        g.y -= dt * (0.9 + 속도 * 0.25);
        const 지난줄 = Math.floor((1 - g.y) * (줄 + 1));
        while (g.줄 < Math.min(지난줄, 줄)) { g.줄++; if (r.rand() < 확률) g.오른++; g.목표x = (g.오른 - g.줄 / 2) * 간격; }
        g.x += (g.목표x - g.x) * Math.min(1, dt * 12);
      }
      const 남음 = [];
      for (const g of 구슬) { if (g.y < 0.05) { 칸[g.오른]++; 떨어진++; } else 남음.push(g); }
      구슬 = 남음;
      판.render(); 막대.render();
    });
  },
};
