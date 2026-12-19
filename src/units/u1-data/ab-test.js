/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 1-7 A/B 테스트 — 두 버전의 앱 버튼 중 어느 쪽이 더 잘 눌리는지, 「우연」과 「진짜 차이」를 가려낸다.
import { h, p, b, em, say, card, lab, slider, readouts, formula, quiz, note, deeper, button } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt, normalPdf } from '../../lib/math.js';
import { twoPropZ } from './calc.js';


export default {
  id: 'ab-test', title: 'A/B 테스트 — 우연일까, 진짜일까?', emoji: '🆎',
  summary: '두 버전을 나눠 보여 주고, 차이가 「진짜」인지 확률로 판단해요.',
  render(root) {
    let 진짜A = 0.10, 진짜B = 0.12, 방문 = 1000, 결과 = null, 반복기록 = [];
    const r = rng(42);
    const 이항 = (n, q) => { let c = 0; for (let i = 0; i < n; i++) if (r.rand() < q) c++; return c; };
    const 계기 = readouts([
      { key: 'a', label: 'A 클릭률(관측)', color: 색.sky }, { key: 'b', label: 'B 클릭률(관측)', color: 색.pink },
      { key: 'z', label: 'z 점수', color: 색.lilac }, { key: 'p', label: 'p-값', color: 색.mint },
    ]);
    const 판정 = h('div', { class: 'note note-idea' }, '▶ 실험하기를 눌러 보세요.');
    const sA = slider({ label: 'A 버튼의 진짜 클릭률', min: 0.02, max: 0.3, step: 0.005, value: 진짜A, fmt: (v) => fmt(v * 100, 1) + '%', color: '#4ea8de', onInput: (v) => { 진짜A = v; 반복기록 = []; } });
    const sB = slider({ label: 'B 버튼의 진짜 클릭률', min: 0.02, max: 0.3, step: 0.005, value: 진짜B, fmt: (v) => fmt(v * 100, 1) + '%', color: '#ff6f91', onInput: (v) => { 진짜B = v; 반복기록 = []; } });
    const sN = slider({ label: '버전마다 방문자 수', min: 50, max: 10000, step: 50, value: 방문, fmt: (v) => v.toLocaleString() + '명', color: '#8b7cf6', onInput: (v) => { 방문 = v; 반복기록 = []; } });
    function 한번() {
      const cA = 이항(방문, 진짜A), cB = 이항(방문, 진짜B);
      const t = twoPropZ(cA, 방문, cB, 방문);
      return { cA, cB, ...t };
    }
    function 실험() {
      결과 = 한번();
      계기.set('a', fmt((결과.cA / 방문) * 100, 2) + '%'); 계기.set('b', fmt((결과.cB / 방문) * 100, 2) + '%');
      계기.set('z', fmt(결과.z, 2)); 계기.set('p', fmt(결과.pval, 4));
      판정.className = 'note ' + (결과.pval < 0.05 ? 'note-fact' : 'note-warn');
      판정.textContent = 결과.pval < 0.05
        ? `✅ p-값 ${fmt(결과.pval, 4)} < 0.05 — 「차이가 없는데 우연히 이만큼 벌어졌을」 가능성이 5% 미만이에요. 차이가 있다고 판단해요.`
        : `🤷 p-값 ${fmt(결과.pval, 4)} ≥ 0.05 — 이 정도 차이는 우연으로도 흔히 생겨요. 차이가 있다고 말하기 어려워요.`;
      종.redraw();
    }
    function 백번() { 반복기록 = Array.from({ length: 200 }, 한번); 실험(); 막대.redraw(); }
    const 칸 = h('div'), 칸2 = h('div');
    root.append(
      say(p('쇼핑 앱이 「구매」 버튼을 파란색(A)에서 분홍색(B)으로 바꿀지 고민해요. 방문자를 무작위로 반씩 나눠 A, B 를 보여 주고 클릭률을 비교하는 것 — 이게 ', b('A/B 테스트'), '예요.'),
        p('그런데 B 가 10.5%, A 가 10.1% 라면 B 가 정말 더 좋은 걸까요? 동전을 100번 던져도 앞면이 꼭 50번 나오진 않듯이, ', em('우연'), '때문일 수도 있어요. 통계가 그 둘을 가려 줘요.')),
      card({ title: '실험실: 가상 A/B 테스트', emoji: '🧪', tag: '시뮬레이션' },
        p('신(神) 모드! 실제로는 아무도 모르는 「진짜 클릭률」을 여러분이 정해요. 그다음 방문자를 무작위로 보내 실험해요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sA.el, sB.el, sN.el,
          button('▶ 실험 한 번 하기', 실험, { kind: 'primary' }), button('🔁 같은 실험 200번 반복', 백번, { kind: 'pink' })),
          계기.el, 판정, 칸)),
      card({ title: '200번 반복하면 몇 번이나 「차이 있음」이 나올까?', emoji: '📊' },
        p('진짜로 차이가 있을 때 그걸 알아채는 비율을 ', b('검정력'), '이라 해요. 방문자 수를 50명 → 5,000명으로 바꾸며 비교해 보세요. A 와 B 를 똑같이 두면? 그래도 약 5% 는 「차이 있음」이 나와요(헛경보).'), 칸2),
      formula({ title: '수식 해부: 두 비율의 z 점수',
        tex: String.raw`z = \frac{\textcolor{#ff6f91}{\hat p_B} - \textcolor{#4ea8de}{\hat p_A}}{\sqrt{\textcolor{#8b7cf6}{\hat p}(1-\textcolor{#8b7cf6}{\hat p})\left(\frac{1}{\textcolor{#2ec4a0}{n_A}}+\frac{1}{\textcolor{#2ec4a0}{n_B}}\right)}}`,
        read: '(두 클릭률의 차이) 나누기 (그 차이가 우연으로 흔들리는 크기)',
        legend: [
          { sym: '\\hat p_A, \\hat p_B', color: '#ff6f91', text: '관측한 클릭률 — 클릭 수 ÷ 방문자 수' },
          { sym: '\\hat p', color: '#8b7cf6', text: 'A·B 를 합친 전체 클릭률 — 「차이가 없다」고 가정할 때의 공통 비율' },
          { sym: 'n_A, n_B', color: '#2ec4a0', text: '방문자 수 — 커질수록 분모가 작아져 작은 차이도 크게(확실하게) 보인다' },
          { sym: 'z', color: '#3a3550', text: '차이가 「우연의 흔들림」의 몇 배인가. |z| > 1.96 이면 p-값 < 0.05' },
        ],
        note: 'p-값 = 「진짜 차이가 0 인데도, 지금만큼 또는 더 큰 차이가 우연히 나올 확률」. 위 종 모양 그림에서 빨간 꼬리 넓이예요.' }),
      deeper('조심! p-값의 흔한 오해',
        p('❌ 「p = 0.03 이니 B 가 좋을 확률이 97%」 — 틀려요. p-값은 「차이가 없다고 가정했을 때」 이런 결과가 나올 확률이에요.'),
        p('❌ 결과를 보다가 마음에 들 때 실험을 멈추기 — 여러 번 들여다보면 헛경보가 늘어나요. 방문자 수를 미리 정해 두세요.'),
        p('✅ 통계적으로 「유의」해도 차이가 0.01% 처럼 작으면 실제로는 의미가 없을 수 있어요. 크기도 함께 보세요.')),
      quiz('u1-ab', [
        { q: 'A/B 테스트에서 방문자를 「무작위로」 나누는 이유는?', options: ['두 그룹이 버전 말고는 비슷하게 만들려고', '계산을 빠르게 하려고', '클릭률을 높이려고', '개인정보를 모으려고'], answer: 0, explain: '한쪽에만 단골이 몰리면 버튼 색 효과인지 사람 차이인지 모르니까요.' },
        { q: '방문자 수를 크게 늘리면 같은 차이에 대해 z 점수는?', options: ['커진다', '작아진다', '그대로다', '항상 0 이 된다'], answer: 0, explain: '분모(우연의 흔들림)가 작아지니까요.' },
        { q: 'A 와 B 의 진짜 클릭률이 같아도 「차이 있음(p<0.05)」이 나오는 비율은 약?', options: ['5%', '0%', '50%', '95%'], answer: 0, explain: '기준을 0.05 로 정했기 때문에 헛경보도 약 5% 생겨요.' },
      ]),
    );
    const 종 = plot(칸, { height: 260, xmin: -5, xmax: 5, ymin: 0, ymax: 0.45, xlabel: 'z', ylabel: '' });
    종.render = () => {
      종.clear(); 종.axes();
      종.area((x) => normalPdf(x), -5, -1.96, { color: 색.pink, alpha: 0.2 }); 종.area((x) => normalPdf(x), 1.96, 5, { color: 색.pink, alpha: 0.2 });
      종.fn((x) => normalPdf(x), { color: 색.grape, width: 3 });
      종.text(0, 0.43, '차이가 없을 때 z 가 나오는 분포', { color: 색.gray, size: 12 });
      if (결과) {
        const z = Math.max(-4.9, Math.min(4.9, 결과.z)), az = Math.abs(결과.z);
        if (az < 5) { 종.area((x) => normalPdf(x), az, 5, { color: '#ff3d6e', alpha: 0.55 }); 종.area((x) => normalPdf(x), -5, -az, { color: '#ff3d6e', alpha: 0.55 }); }
        종.seg(z, 0, z, 0.38, { color: 색.ink, width: 4 }); 종.text(z, 0.4, `우리 결과 z=${fmt(결과.z, 2)}`, { bold: true, bg: '#fff' });
      }
    };
    const 막대 = plot(칸2, { height: 240, xmin: -0.5, xmax: 1.5, ymin: 0, ymax: 1, ylabel: '비율' });
    막대.render = () => {
      막대.clear(); 막대.axes({ xticks: false });
      if (!반복기록.length) { 막대.text(0.5, 0.5, '「200번 반복」을 눌러 보세요', { color: 색.gray, size: 15 }); return; }
      const 유의 = 반복기록.filter((t) => t.pval < 0.05).length / 반복기록.length;
      막대.bars([0, 1], [유의, 1 - 유의], 0.6, { colors: [색.mint, 색.gray] });
      막대.text(0, 유의 + 0.05, `차이 있음 ${fmt(유의 * 100, 1)}%`, { bold: true });
      막대.text(1, 1 - 유의 + 0.05, `판단 보류 ${fmt((1 - 유의) * 100, 1)}%`, { bold: true });
    };
  },
};
