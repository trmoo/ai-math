/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 3-4 베이즈 네트워크와 인과관계 — 비·스프링클러·젖은 잔디. 모든 경우를 나열해 확률을 계산하고 「설명 효과」를 본다.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt } from '../../lib/math.js';
import { BN0, bnJoint, bnPosterior, bnDoRain } from './calc.js';
import { drawGraph } from './view.js';

const 변수 = [{ k: 'R', 이름: '비가 왔다', 이모: '🌧️', c: '#4ea8de' }, { k: 'S', 이름: '스프링클러가 켜졌다', 이모: '💦', c: '#2ec4a0' }, { k: 'W', 이름: '잔디가 젖었다', 이모: '🌱', c: '#8b7cf6' }];

export default {
  id: 'bayes-net', title: '베이즈 네트워크와 인과관계', emoji: '🌧️',
  summary: '원인과 결과를 화살표로 이은 확률 모델. 결과를 보고 원인을 거꾸로 추리해요.',
  render(root) {
    const bn = JSON.parse(JSON.stringify(BN0));
    const 증거 = { R: 'u', S: 'u', W: 't' };      // u 모름 · t 참 · f 거짓
    const 증거객체 = () => { const e = {}; for (const k of ['R', 'S', 'W']) if (증거[k] !== 'u') e[k] = 증거[k] === 't'; return e; };
    const 미 = (label, key, 구분, 위첨, color) => slider({ label, min: 0, max: 1, step: 0.01, value: 구분(), fmt: (v) => fmt(v * 100, 0) + '%', color, onInput: (v) => { 위첨(v); 전부(); } });
    const s1 = 미('비가 올 확률 P(비)', 'pR', () => bn.pR, (v) => { bn.pR = v; }, '#4ea8de');
    const s2 = 미('비 올 때 스프링클러가 켜질 확률', '', () => bn.pS_R, (v) => { bn.pS_R = v; }, '#2ec4a0');
    const s3 = 미('비가 안 올 때 스프링클러가 켜질 확률', '', () => bn.pS_nR, (v) => { bn.pS_nR = v; }, '#2ec4a0');
    const s4 = 미('스프링클러 ON · 비 ○ 일 때 잔디가 젖을 확률', '', () => bn.pW.TT, (v) => { bn.pW.TT = v; }, '#8b7cf6');
    const s5 = 미('스프링클러 ON · 비 ✕ 일 때 젖을 확률', '', () => bn.pW.TF, (v) => { bn.pW.TF = v; }, '#8b7cf6');
    const s6 = 미('스프링클러 OFF · 비 ○ 일 때 젖을 확률', '', () => bn.pW.FT, (v) => { bn.pW.FT = v; }, '#8b7cf6');
    const s7 = 미('스프링클러 OFF · 비 ✕ 일 때 젖을 확률', '', () => bn.pW.FF, (v) => { bn.pW.FF = v; }, '#8b7cf6');
    const 증거단추 = 변수.map((v) => segmented({ label: v.이모 + ' ' + v.이름, options: [{ value: 'u', label: '모름' }, { value: 't', label: '참(관찰함)' }, { value: 'f', label: '거짓(관찰함)' }], value: 증거[v.k], onChange: (x) => { 증거[v.k] = x; 전부(); } }));
    const 계기 = readouts([{ key: 'ev', label: '지금 알고 있는 사실 P(사실)', color: 색.sky }, { key: 'rain', label: 'P(비 | 사실)', color: '#4ea8de' }, { key: 'spr', label: 'P(스프링클러 | 사실)', color: '#2ec4a0' }, { key: 'wet', label: 'P(젖음 | 사실)', color: '#8b7cf6' }]);
    const 칸망 = h('div'), 칸막대 = h('div'), 칸표 = h('div'), 칸설명 = h('div'), 칸개입 = h('div');
    const 장면1 = button('🎬 ① 잔디가 젖은 걸 봤다', () => { 증거.R = 'u'; 증거.S = 'u'; 증거.W = 't'; 증거새로(); }, { kind: 'mint' });
    const 장면2 = button('🎬 ② 스프링클러가 켜져 있던 것도 알았다', () => { 증거.R = 'u'; 증거.S = 't'; 증거.W = 't'; 증거새로(); }, { kind: 'pink' });
    function 증거새로() { 증거단추.forEach((s, i) => s.set(증거[변수[i].k], false)); 전부(); }

    root.append(
      say(p('🌱 아침에 나가 보니 잔디가 흠뻑 젖어 있어요. ', b('왜'), ' 젖었을까요? 비가 왔을 수도, 스프링클러가 켜졌을 수도 있죠. 원인(비·스프링클러) → 결과(젖음) 를 화살표로 이어 그린 확률 그림이 ', b('베이즈 네트워크'), '예요.'),
        p('핵심 질문: ', em('결과를 보았을 때 원인이 무엇이었을 확률'), '은? 이걸 모든 경우를 나열해서 정확히 계산해 볼 거예요.')),
      card({ title: '실험실 1: 확률표를 바꾸고, 사실을 관찰하기', emoji: '🧩', tag: '직접 해 보기' },
        p('아래 슬라이더는 이 세상의 「규칙」(조건부 확률표)이에요. 오른쪽 위 그림에서 노드를 ', b('눌러서'), ' 사실을 관찰할 수도 있어요(모름 → 참 → 거짓). 노드의 색 진하기 = 그 일이 참일 확률.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, ...[s1, s2, s3, s4, s5, s6, s7].map((s) => s.el)),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, 칸망, ...증거단추.map((s) => s.el)))),
      card({ title: '정확한 계산: 모든 경우 나열하기', emoji: '🗂️', tag: '열거' },
        p('3 가지가 각각 참/거짓이면 경우는 2×2×2 = 8 가지. 각 경우의 확률은 ', b('P(비)·P(스프링클러|비)·P(젖음|스프링클러, 비)'), ' 를 곱해서 얻어요. 지금 알고 있는 사실과 맞지 않는 줄은 버리고(회색), 남은 줄을 합이 1 이 되게 ', b('다시 나누면'), ' 그게 바로 조건부 확률이에요.'),
        계기.el, 칸표, 칸막대),
      formula({ title: '수식 해부: 결합 확률의 분해와 베이즈 정리',
        tex: String.raw`\textcolor{#4ea8de}{P(R)}\,\textcolor{#2ec4a0}{P(S\mid R)}\,\textcolor{#8b7cf6}{P(W\mid S,R)}=P(R,S,W),\qquad P(R\mid W)=\frac{\sum_{S}P(R,S,W)}{\textcolor{#ff6f91}{\sum_{R,S}P(R,S,W)}}`,
        read: '결합 확률은 P(비) 곱하기 P(스프링클러 | 비) 곱하기 P(젖음 | 스프링클러, 비). P(비 | 젖음) 은 젖음과 일치하는 줄 중 비가 참인 줄의 합 나누기 젖음과 일치하는 모든 줄의 합.',
        legend: [
          { sym: 'P(R)', color: '#4ea8de', text: '아무것도 모를 때의 비 확률(사전 확률). 화살표를 받지 않는 노드는 이 값 하나로 끝' },
          { sym: 'P(S\\mid R)', color: '#2ec4a0', text: '부모(비)의 상태에 따른 스프링클러 확률 — 화살표 하나 = 조건 하나' },
          { sym: 'P(W\\mid S,R)', color: '#8b7cf6', text: '부모가 둘이면 경우가 4 가지(슬라이더 4개)' },
          { sym: '\\sum', color: '#ff6f91', text: '관찰한 사실과 맞는 모든 줄의 합 — 「정규화 상수」. 이걸로 나눠야 확률의 합이 1 이 된다' },
        ],
        note: '이 분해 덕분에 변수 n 개의 결합 확률표(2ⁿ 칸)를 훨씬 작은 표 몇 개로 줄일 수 있어요. 노드마다 「부모가 있을 때의 조건표」만 있으면 돼요.' }),
      card({ title: '설명 효과(explaining away): 한 원인을 알면 다른 원인은 덜 의심돼요', emoji: '🔍', tag: '핵심 발견' },
        p('버튼 ①→② 를 차례로 눌러 보세요. 같은 잔디인데, 스프링클러가 켜져 있었다는 걸 알고 나니 「비가 왔을 확률」이 ', b('뚝 떨어져요'), '. 스프링클러가 젖음을 이미 ', em('설명'), '해 주니까요.'),
        h('div', { class: 'btn-row' }, 장면1, 장면2), 칸설명),
      card({ title: '관찰 vs 개입 — 인과 그림이 다루는 것(do 연산)', emoji: '🕹️', tag: '인과관계' },
        p('「스프링클러가 켜져 있는 것을 ', b('보았다'), '」와 「내가 ', b('스프링클러를 켰다'), '」는 달라요! 내가 켜면 비와 상관없이 켜진 것이라, 비 → 스프링클러 화살표가 끊어져요(', b('do(S=참)'), '). 그러면 스프링클러는 비에 대한 단서가 못 돼요.'),
        칸개입),
      note('fact', p(b('인과 그림'), '은 화살표를 「원인 → 결과」로 해석하는 베이즈 네트워크예요. 화살표 방향을 정할 수 있어서 「개입하면 어떻게 될까?」(예: 이 약을 먹게 하면?) 같은 질문까지 다룰 수 있어요. 단순한 상관관계 분석으로는 이 구분이 안 돼요.')),
      deeper('노드가 많아지면? — 정확한 계산의 한계',
        p('변수가 30 개만 돼도 경우의 수가 2³⁰ ≈ 10억 개라 모두 나열하기 어려워요. 그래서 실제로는 화살표 구조를 이용한 효율적 알고리즘(변수 소거, 메시지 전달)이나 표본을 뽑아 근사하는 방법(마르코프 체인 몬테카를로)을 써요. 앞 레슨의 「메시지 전달」과 같은 계열이에요.')),
      quiz('u3-bayes-net', [
        { q: '잔디가 젖은 것을 관찰한 뒤, 「스프링클러가 켜져 있었다」는 사실까지 알게 되면 P(비) 는?', options: ['보통 내려간다(설명 효과)', '올라간다', '변화 없다', '0 이 된다'], answer: 0, explain: '젖음이 스프링클러로 이미 설명되어 비를 의심할 이유가 줄어요.' },
        { q: '베이즈 네트워크에서 결합 확률 P(R,S,W) 를 계산하는 방법은?', options: ['각 노드의 「부모가 주어졌을 때의 확률」을 모두 곱한다', '세 확률을 더한다', '가장 큰 값을 고른다', '평균을 낸다'], answer: 0, explain: 'P(R)·P(S|R)·P(W|S,R).' },
        { q: '「스프링클러를 내가 직접 켰다」(do) 와 「켜진 걸 보았다」의 차이는?', options: ['직접 켜면 비 → 스프링클러 화살표가 끊겨 비에 대한 단서가 되지 않는다', '차이가 없다', '직접 켜면 비가 온다', '관찰이 더 강력하다'], answer: 0, explain: '개입은 원인 관계를 바꾸어 놓는 행동이에요.' },
      ]),
    );

    /* ── 그림 ── */
    const 노드 = [{ x: 2, y: 4.5 }, { x: 8, y: 4.5 }, { x: 5, y: 1.2 }], 간선 = [[0, 1], [0, 2], [1, 2]];
    const 망 = plot(칸망, { height: 260, xmin: 0, xmax: 10, ymin: 0, ymax: 6, pad: { l: 6, r: 6, t: 6, b: 6 } });
    const 색칠 = (pr) => `rgb(${Math.round(255 - 177 * pr)},${Math.round(255 - 87 * pr)},${Math.round(255 - 33 * pr)})`;
    망.render = () => {
      망.clear();
      const e = 증거객체(), 사후 = ['R', 'S', 'W'].map((k) => (k in e ? (e[k] ? 1 : 0) : bnPosterior(bn, k, e)));
      drawGraph(망, 노드, 간선, { directed: true, r: () => 34, fill: (i) => 색칠(사후[i]), label: (i) => `${변수[i].이모} ${fmt(사후[i] * 100, 0)}%`, labelColor: () => '#3a3550', outline: (i) => (증거[변수[i].k] === 't' ? '#2ec4a0' : 증거[변수[i].k] === 'f' ? '#ff6f91' : null), edgeWidth: () => 3 });
      망.text(2, 3.4, '비', { size: 12 }); 망.text(8, 3.4, '스프링클러', { size: 12 }); 망.text(5, 0.25, '잔디가 젖음 (결과)', { size: 12 });
      망.text(5, 5.7, '초록 테두리 = 참 관찰 · 분홍 테두리 = 거짓 관찰', { size: 11, color: '#777' });
    };
    망.onPointer({ down(x, y) { const i = 망.nearest(노드, x, y, 40); if (i >= 0) { const k = 변수[i].k, nx = { u: 't', t: 'f', f: 'u' }[증거[k]]; 증거[k] = nx; 증거단추[i].set(nx, false); 전부(); } } });
    const 막대 = plot(칸막대, { height: 240, xmin: -0.6, xmax: 8.6, ymin: 0, ymax: 1.1, xlabel: '', ylabel: '확률', pad: { l: 44, r: 8, t: 12, b: 40 } });
    막대.render = () => {
      막대.clear(); 막대.axes({ xticks: [], yticks: [0, 0.5, 1] });
      const e = 증거객체();
      변수.forEach((v, i) => {
        const 앞 = bnPosterior(bn, v.k, {}), 뒤 = v.k in e ? (e[v.k] ? 1 : 0) : bnPosterior(bn, v.k, e), x = i * 3;
        막대.bars([x, x + 1], [앞, 뒤], 0.8, { colors: ['#cfcfe0', v.c] });
        막대.text(x, 앞 + 0.07, fmt(앞 * 100, 1) + '%', { size: 12 }); 막대.text(x + 1, 뒤 + 0.07, fmt(뒤 * 100, 1) + '%', { size: 12, bold: true, color: v.c });
        막대.text(x + 0.5, -0.1, v.이모 + ' ' + v.k + ' 참일 확률', { size: 12 });
      });
      막대.text(8.5, 1.02, '회색 = 사실을 알기 전 · 색깔 = 알고 난 뒤', { align: 'right', size: 12 });
    };
    function 표() {
      const e = 증거객체(), 줄들 = []; let 일치합 = 0;
      for (const r of [true, false]) for (const s of [true, false]) for (const w of [true, false]) {
        const v = { R: r, S: s, W: w }, 일치 = Object.keys(e).every((k) => v[k] === e[k]), pj = bnJoint(bn, r, s, w);
        if (일치) 일치합 += pj; 줄들.push({ r, s, w, pj, 일치 });
      }
      const O = (x) => (x ? '○' : '✕');
      fill(칸표, h('table', { style: { borderCollapse: 'collapse', width: '100%', textAlign: 'center' } },
        h('tr', { style: { background: '#f4f2fb' } }, ...['🌧️ 비', '💦 스프링클러', '🌱 젖음', '결합 확률', '사실과 맞는 줄만 정규화', ''].map((t) => h('th', { style: { padding: '5px 6px' } }, t))),
        ...줄들.map((z) => h('tr', { style: { opacity: z.일치 ? 1 : 0.35, background: z.일치 && z.r ? '#e8f4fc' : undefined } },
          h('td', {}, O(z.r)), h('td', {}, O(z.s)), h('td', {}, O(z.w)), h('td', {}, fmt(z.pj, 4)),
          h('td', { style: { fontWeight: 800 } }, z.일치 && 일치합 > 0 ? fmt(z.pj / 일치합 * 100, 1) + '%' : '—'),
          h('td', { style: { textAlign: 'left', width: '30%' } }, z.일치 && 일치합 > 0 ? h('div', { style: { height: '10px', width: Math.max(2, z.pj / 일치합 * 100) + '%', background: z.r ? '#4ea8de' : '#cfcfe0', borderRadius: '5px' } }) : null)))));
      계기.set('ev', Object.keys(e).length ? fmt(일치합, 4) : '1 (아무것도 모름)');
      ['R', 'S', 'W'].forEach((k, i) => 계기.set(['rain', 'spr', 'wet'][i], k in e ? (e[k] ? '100% (관찰)' : '0% (관찰)') : fmt(bnPosterior(bn, k, e) * 100, 1) + '%'));
    }
    function 설명() {
      const a = bnPosterior(bn, 'R', { W: true }), c = bnPosterior(bn, 'R', { W: true, S: true });
      const 큰 = (글, 값, c2) => h('div', { style: { flex: '1 1 220px', padding: '12px 16px', borderRadius: '16px', background: c2, textAlign: 'center' } }, h('div', { style: { fontSize: '.9em' } }, 글), h('div', { style: { fontSize: '2em', fontWeight: 800 } }, fmt(값 * 100, 1) + '%'));
      fill(칸설명, h('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap', margin: '8px 0' } }, 큰('P(비) — 아무것도 모를 때', bn.pR, '#eef0f6'), 큰('P(비 | 젖음)', a, '#e8f4fc'), 큰('P(비 | 젖음, 스프링클러 켜짐)', c, c < a ? '#dff7ef' : '#ffe9ef')),
        p(c < a - 1e-9 ? `스프링클러가 켜졌다는 사실이 젖음을 설명해 줘서 비의 확률이 ${fmt(a * 100, 1)}% → ${fmt(c * 100, 1)}% 로 내려갔어요.` : '지금 확률표에서는 설명 효과가 거의 보이지 않아요. 스프링클러가 켜질 확률 차이를 크게 해 보세요.'));
    }
    function 개입() {
      const 관 = bnPosterior(bn, 'R', { W: true, S: true }), 개 = bnDoRain(bn, true, true), 안 = bnPosterior(bn, 'R', { W: true });
      const 줄 = (이름, 값, c2) => h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', margin: '6px 0' } }, h('div', { style: { width: '270px', fontSize: '.92em' } }, 이름), h('div', { style: { flex: 1, background: '#f0eef8', borderRadius: '8px', height: '22px' } }, h('div', { style: { width: Math.max(1, 값 * 100) + '%', background: c2, height: '22px', borderRadius: '8px' } })), h('b', { style: { width: '60px' } }, fmt(값 * 100, 1) + '%'));
      fill(칸개입, 줄('P(비 | 젖음)  — 스프링클러 상태는 모름', 안, '#9ccdee'), 줄('P(비 | 젖음, 스프링클러 켜진 걸 관찰)', 관, '#4ea8de'), 줄('P(비 | 젖음, 내가 스프링클러를 켬 do)', 개, '#2c7fb8'),
        p('관찰은 비에 대한 단서를 주지만, 내가 켠 스프링클러는 단서가 못 돼요. 그래서 개입했을 때 비의 확률은 설명 효과가 사라진 값이에요.'));
    }
    function 전부() { 망.redraw(); 막대.redraw(); 표(); 설명(); 개입(); }
    전부();
  },
};
