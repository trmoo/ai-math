/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 6-1 1차원 합성곱 — 잡음 낀 신호 위로 작은 창(커널)을 한 칸씩 밀며 「곱해서 더하기」. 이동평균·차분·가우시안, 합성곱 vs 교차상관.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { corr1d } from './calc.js';

const 신호색 = '#4ea8de', 커널색 = '#ff6f91', 출력색 = '#2ec4a0', 합색 = '#f6bd16';
const 프리셋 = {
  avg: { label: '이동평균', k: [1 / 3, 1 / 3, 1 / 3], desc: '세 칸을 고르게 섞어요 → 들쭉날쭉이 매끈해져요.' },
  gauss: { label: '가우시안', k: [0.25, 0.5, 0.25], desc: '가운데에 더 큰 몫을 줘요 → 부드럽게 다듬어요.' },
  diff: { label: '차분(변화 찾기)', k: [-1, 0, 1], desc: '오른쪽 − 왼쪽 → 값이 올라가면 +, 내려가면 −. 급변하는 곳에서 커져요.' },
  shift: { label: '한 칸 밀기', k: [0, 0, 1], desc: '오른쪽 값만 가져와요 → 신호가 통째로 한 칸 밀려요.' },
  sharp: { label: '선명하게', k: [-0.5, 2, -0.5], desc: '가운데는 키우고 이웃은 빼요 → 뾰족해져요.' },
};

export default {
  id: 'conv1d', title: '1차원 합성곱: 신호를 훑는 창문', emoji: '🪟',
  summary: '작은 창을 신호 위로 밀며 「곱해서 더하는」 것 — 합성곱의 가장 단순한 모습이에요.',
  render(root) {
    // 잡음 낀 기온 기록(지어낸 자료): 천천히 오르내리는 물결 + 12시 이후 갑자기 오르는 계단 + 잡음
    const r = rng(7), N = 24;
    const x = Array.from({ length: N }, (_, i) => Math.round((18 + 4 * Math.sin(i / 3.3) + (i >= 14 ? 5 : 0) + r.normal(0, 1.2)) * 10) / 10);
    let k = 프리셋.avg.k.slice(), 뒤집기 = false, 위치 = 0, 재생중 = null;
    const 출력수 = N - 2;
    const 계산 = () => corr1d(x, 뒤집기 ? k.slice().reverse() : k);

    const 계기 = readouts([{ key: 'pos', label: '창의 위치 i', color: 색.lilac }, { key: 'sum', label: '곱의 합 = 출력', color: 출력색 }, { key: 'ksum', label: '커널의 합', color: 커널색 }]);
    const 설명 = h('div', { class: 'note-mini', style: { fontSize: '14px', color: '#6a4c93', fontWeight: '600' } });
    const 식칸 = h('div', { style: { fontSize: '15px', lineHeight: '1.9', fontVariantNumeric: 'tabular-nums', background: '#fff8e6', borderRadius: '12px', padding: '10px 14px', border: '2px solid #ffe7a8' } });

    const kS = [0, 1, 2].map((q) => slider({ label: `커널 k[${q}]`, min: -2, max: 2, step: 0.05, value: k[q], fmt: (v) => fmt(v, 2), color: 커널색, onInput: (v) => { k[q] = v; 갱신(); } }));
    const 설정커널 = (arr, desc) => { k = arr.slice(); kS.forEach((s, q) => s.set(k[q], false)); 설명.textContent = desc || ''; 갱신(); };
    const 프리셋단추 = h('div', { class: 'btn-row' }, Object.entries(프리셋).map(([key, v]) => button(v.label, () => 설정커널(v.k, v.desc), { kind: 'ghost' })));
    const s방식 = segmented({ label: '계산 방식', options: [{ value: 'corr', label: '교차상관(그대로)' }, { value: 'conv', label: '합성곱(뒤집어서)' }], value: 'corr', onChange: (v) => { 뒤집기 = v === 'conv'; 갱신(); } });
    const sPos = slider({ label: '창 위치 i (직접 밀어 보기)', min: 0, max: 출력수 - 1, step: 1, value: 0, fmt: (v) => String(v), color: 색.lilac, onInput: (v) => { 위치 = v; 갱신(); } });
    const 재생단추 = button('▶ 자동으로 훑기', () => {
      if (재생중) { 재생중(); 재생중 = null; 재생단추.textContent = '▶ 자동으로 훑기'; return; }
      if (위치 >= 출력수 - 1) { 위치 = 0; sPos.set(0, false); }
      let 누적 = 0; 재생단추.textContent = '⏸ 멈추기';
      재생중 = loop((dt) => { 누적 += dt; if (누적 > 0.45) { 누적 = 0; 위치++; sPos.set(위치, false); 갱신(); if (위치 >= 출력수 - 1) { 재생단추.textContent = '▶ 자동으로 훑기'; 재생중 = null; return false; } } });
    }, { kind: 'primary' });

    const 칸1 = h('div'), 칸2 = h('div');
    root.append(
      say(p('🪟 ', b('합성곱'), '은 이름은 어렵지만 하는 일은 단순해요. 작은 숫자표(', em('커널'), ')를 신호 위에 얹고, ', b('겹친 칸끼리 곱해서 모두 더한'), ' 값을 한 칸 적어요. 그다음 한 칸 옆으로 밀고 또 반복!'),
        p('커널 숫자를 바꾸면 같은 신호에서 「매끈하게 만들기」「변화만 찾기」처럼 전혀 다른 일을 해요. 직접 바꿔 보세요.')),
      card({ title: '실험실: 창문을 밀며 곱해서 더하기', emoji: '🔬', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
          h('div', {}, h('b', {}, '① 커널 고르기'), 프리셋단추), 설명, ...kS.map((s) => s.el), s방식.el, sPos.el, 재생단추), 계기.el,
          h('div', { style: { fontWeight: 700, color: '#4ea8de', margin: '4px 0' } }, '↓ 입력 신호(하루 기온 기록, 잡음 포함)'), 칸1,
          식칸,
          h('div', { style: { fontWeight: 700, color: '#2ec4a0', margin: '4px 0' } }, '↓ 출력 신호(창이 지나간 자리까지 채워져요)'), 칸2)),
      note('idea', p('「이동평균」으로 두면 출력이 입력보다 ', b('매끈'), '해지고, 「차분」으로 두면 14시 근처 계단(급등)에서 출력이 ', b('불쑥'), ' 솟아요. 같은 신호, 다른 커널 → 다른 특징! 합성곱 신경망은 이 ', em('커널 숫자를 스스로 학습'), '해요.')),
      formula({ title: '수식 해부: 1차원 합성곱과 교차상관',
        tex: String.raw`\underbrace{\textcolor{#2ec4a0}{y[i]} = \sum_{\textcolor{#8b7cf6}{j}} \textcolor{#ff6f91}{k[j]}\;\textcolor{#4ea8de}{x[i+j]}}_{\text{교차상관}} \qquad\qquad \underbrace{(\textcolor{#4ea8de}{x} * \textcolor{#ff6f91}{k})[\textcolor{#2ec4a0}{i}] = \sum_{\textcolor{#8b7cf6}{j}} \textcolor{#4ea8de}{x[i-j]}\;\textcolor{#ff6f91}{k[j]}}_{\text{합성곱}}`,
        read: '교차상관: y[i] 는 j 를 돌며 k[j] 곱하기 x[i+j] 를 모두 더한 것. 합성곱은 x 의 번호가 i−j 로 거꾸로 가요.',
        legend: [
          { sym: 'x[\\,\\cdot\\,]', color: '#4ea8de', text: '입력 신호 — 창이 덮고 있는 값들' },
          { sym: 'k[j]', color: '#ff6f91', text: '커널(필터) — 창의 가중치. 이 숫자가 「무엇을 찾을지」를 정한다' },
          { sym: 'y[i]', color: '#2ec4a0', text: '출력 — i 번째 창에서 곱해서 더한 값 하나' },
          { sym: 'j', color: '#8b7cf6', text: '창 안의 칸 번호(0, 1, 2) — 이 번호를 바꿔 가며 더한다(Σ)' },
          { sym: 'i - j', color: '#f6bd16', text: '합성곱은 x 쪽 번호가 거꾸로(i−j) — 커널을 좌우로 뒤집어 놓은 것과 같다' },
        ],
        note: '딥러닝 라이브러리의 「합성곱 층」은 대개 위쪽 교차상관을 계산해요. 커널은 어차피 학습으로 정해지니 뒤집든 말든 결과가 같아서, 편하게 뒤집지 않아요. 위의 「계산 방식」을 바꿔 보면 대칭 커널(이동평균)은 결과가 같고, 비대칭 커널(차분·한 칸 밀기)은 부호나 방향이 반대가 돼요.' }),
      deeper('출력이 입력보다 짧아지는 까닭',
        p('길이 ', b('n'), ' 신호에 커널 길이 ', b('K'), ' 를 대면 창이 놓일 수 있는 자리가 ', b('n−K+1'), '개뿐이에요. 위에서는 24 − 3 + 1 = 22 칸! 양쪽 끝에 0 을 덧붙이는 ', b('패딩'), '을 하면 길이를 지킬 수 있어요(다음 레슨에서 2차원으로 해 봐요).'),
        p('또 하나: 합성곱은 「어느 자리에서나 같은 커널」을 써요. 신호를 한 칸 옮기면 출력도 똑같이 한 칸 옮겨질 뿐이에요(이동에 대한 등변성). 그래서 사진 어디에 고양이가 있든 같은 필터로 찾을 수 있어요.')),
      quiz('u6-conv1d', [
        { q: '길이 10 신호에 길이 3 커널을 패딩 없이 한 칸씩 밀면 출력 길이는?', options: ['8', '10', '7', '12'], answer: 0, explain: '10 − 3 + 1 = 8 이에요.' },
        { q: '커널이 [1/3, 1/3, 1/3] 이면 하는 일은?', options: ['세 칸의 평균(이동평균) — 매끈하게', '변화만 찾기', '신호를 한 칸 밀기', '값을 모두 0 으로 만들기'], answer: 0, explain: '세 값을 곱해 더하면 평균이에요.' },
        { q: '커널 [−1, 0, 1] 을 평평한 구간(값이 모두 같은 곳)에 대면 출력은?', options: ['0', '1', '−1', '값의 두 배'], answer: 0, explain: '−a + 0 + a = 0. 변하지 않는 곳은 0, 변하는 곳만 커져요.' },
        { q: '비대칭 커널에서 「합성곱」과 「교차상관」의 차이는?', options: ['합성곱은 커널을 좌우로 뒤집어서 계산한다', '둘은 항상 완전히 같다', '합성곱은 신호를 뒤집어 더하지 않는다', '교차상관은 곱하지 않는다'], answer: 0, explain: '합성곱 = 뒤집은 커널로 한 교차상관이에요.' },
      ]),
    );

    const g1 = plot(칸1, { height: 250, xmin: -0.8, xmax: N - 0.2, ymin: 10, ymax: 30, xlabel: '시각', ylabel: '입력 x' });
    const g2 = plot(칸2, { height: 230, xmin: -0.8, xmax: N - 0.2, ymin: -5, ymax: 5, xlabel: '시각(창 가운데)', ylabel: '출력 y' });
    function 갱신() { 식그리기(); g1.redraw(); g2.redraw(); }
    g1.render = () => {
      const lo = Math.min(...x), hi = Math.max(...x);
      g1.setRange({ xmin: -0.8, xmax: N - 0.2, ymin: lo - 2.5, ymax: hi + 3 });
      g1.clear(); g1.axes({ xfmt: (v) => (Number.isInteger(v) ? String(v) : '') });
      const i = 위치, ke = 뒤집기 ? k.slice().reverse() : k;
      g1.rect(i - 0.4, lo - 2.5, 2.8, hi - lo + 5.5, { fill: 합색, alpha: 0.22 });
      g1.line(x.map((_, t) => t), x, { color: 신호색, width: 2.5 });
      g1.points(x.map((v, t) => ({ x: t, y: v, color: t >= i && t < i + 3 ? 커널색 : 신호색, r: t >= i && t < i + 3 ? 7 : 4 })));
      for (let j = 0; j < 3; j++) g1.text(i + j, x[i + j] + 1.1, '×' + fmt(ke[j], 2), { color: 커널색, bold: true, size: 13 });
    };
    g2.render = () => {
      const 전체 = 계산(), lo = Math.min(...전체, 0), hi = Math.max(...전체, 0), 여유 = (hi - lo) * 0.18 + 0.5;
      g2.setRange({ xmin: -0.8, xmax: N - 0.2, ymin: lo - 여유, ymax: hi + 여유 });
      g2.clear(); g2.axes({ xfmt: (v) => (Number.isInteger(v) ? String(v) : '') });
      g2.line(전체.map((_, t) => t + 1), 전체, { color: '#cbd5e1', width: 2, dash: [5, 4] });
      const 지난 = 전체.slice(0, 위치 + 1);
      g2.line(지난.map((_, t) => t + 1), 지난, { color: 출력색, width: 3.5 });
      g2.points(지난.map((v, t) => ({ x: t + 1, y: v, r: t === 위치 ? 8 : 3.5, color: t === 위치 ? 합색 : 출력색 })));
      g2.seg(위치 + 1, 0, 위치 + 1, 전체[위치], { color: 합색, width: 2, dash: [3, 3] });
    };
    function 식그리기() {
      const ke = 뒤집기 ? k.slice().reverse() : k, i = 위치;
      const 항 = [0, 1, 2].map((j) => ({ a: x[i + j], w: ke[j], v: x[i + j] * ke[j] }));
      const 합 = 항.reduce((s, t) => s + t.v, 0);
      fill(식칸,
        h('div', {}, h('span', { style: { color: 합색, fontWeight: 800 } }, `창 ${i}~${i + 2}`), '  (', 뒤집기 ? '커널을 뒤집어 ' : '커널 그대로 ', '[', ke.map((v) => fmt(v, 2)).join(', '), '])'),
        h('div', {}, 항.map((t, j) => [j ? ' + ' : '', h('span', { style: { color: 신호색, fontWeight: 700 } }, fmt(t.a, 1)), '×', h('span', { style: { color: 커널색, fontWeight: 700 } }, fmt(t.w, 2))]),
          ' = ', h('span', { style: { color: 출력색, fontWeight: 800 } }, fmt(합, 2))));
      계기.set('pos', String(i)); 계기.set('sum', fmt(합, 2)); 계기.set('ksum', fmt(k.reduce((s, v) => s + v, 0), 2));
    }
    설명.textContent = 프리셋.avg.desc;
    식그리기();
  },
};
