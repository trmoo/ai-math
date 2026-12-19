/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 1-3 이산 분포와 연속 분포 — 주사위 합(셀 수 있는 값)과 키(연속인 값)를 나란히 놓고 히스토그램 → 밀도 곡선으로 간다.
import { h, p, b, em, say, card, lab, slider, segmented, readouts, formula, quiz, note, deeper, button, cols } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { rng, fmt, mean, normalPdf } from '../../lib/math.js';

export default {
  id: 'discrete-continuous', title: '이산 분포와 연속 분포', emoji: '📶',
  summary: '셀 수 있는 값은 막대로, 연속인 값은 넓이로 확률을 읽어요.',
  render(root) {
    /* ── 왼쪽: 주사위 두 개의 합(이산) ── */
    let 굴린 = [], 개수 = 2;
    const r = rng(3);
    const 이론합 = (k) => { // 주사위 개수 개의 합이 k 일 확률 — 경우의 수를 직접 센다(동적 계획법)
      let 표 = [1]; for (let d = 0; d < 개수; d++) { const 새 = new Array(표.length + 6).fill(0); 표.forEach((c, s) => { for (let f = 1; f <= 6; f++) 새[s + f] += c; }); 표 = 새; }
      return (표[k] || 0) / 6 ** 개수;
    };
    const 이산계기 = readouts([{ key: 'n', label: '굴린 횟수', color: 색.sky }, { key: 'sum', label: '막대 높이의 합', color: 색.mint }]);
    const s개수 = segmented({ label: '주사위 개수', options: [{ value: 1, label: '1개' }, { value: 2, label: '2개' }, { value: 3, label: '3개' }], value: 2, onChange: (v) => { 개수 = v; 굴린 = []; 이산.redraw(); } });
    const 굴리기 = (n) => { for (let i = 0; i < n; i++) { let s = 0; for (let d = 0; d < 개수; d++) s += r.int(1, 6); 굴린.push(s); } 이산.redraw(); };

    /* ── 오른쪽: 키(연속) ── */
    let 키 = [], 구간 = 10, 밀도보기 = false;
    const 키뽑기 = (n) => { for (let i = 0; i < n; i++) 키.push(r.normal(170, 6)); 연속.redraw(); };
    const 연속계기 = readouts([{ key: 'n', label: '사람 수', color: 색.sky }, { key: 'area', label: '막대 넓이의 합', color: 색.mint }, { key: 'mean', label: '평균 키', color: 색.pink }]);
    const s구간 = slider({ label: '구간(막대) 개수', min: 3, max: 60, step: 1, value: 구간, color: 색.lilac, onInput: (v) => { 구간 = v; 연속.redraw(); } });
    const s보기 = segmented({ label: '세로축', options: [{ value: false, label: '도수(명)' }, { value: true, label: '밀도(넓이=1)' }], value: false, onChange: (v) => { 밀도보기 = v; 연속.redraw(); } });
    const 이산칸 = h('div'), 연속칸 = h('div');

    root.append(
      say(p('데이터 값에는 두 종류가 있어요. 주사위 눈·학생 수처럼 ', b('하나, 둘 셀 수 있는 값'), '(이산)과, 키·몸무게·시간처럼 ', b('사이사이에 끝없이 값이 있는'), '(연속) 값이에요.'),
        p('이산 값은 「합이 7 일 확률」처럼 한 점에 확률이 있지만, 연속 값은 ', em('「키가 정확히 170.000…cm 일 확률」이 0'), '이에요! 그래서 연속일 때는 「170~175cm 일 확률」처럼 ', b('구간의 넓이'), '로 확률을 말해요.')),
      card({ title: '실험실: 두 세계 나란히 보기', emoji: '⚖️', tag: '직접 해 보기' },
        cols(
          h('div', {}, h('h4', {}, '🎲 이산 — 주사위 눈의 합'), s개수.el,
            h('div', { class: 'btn-row', style: { margin: '10px 0' } }, button('1번 굴리기', () => 굴리기(1), { kind: 'ghost' }), button('100번', () => 굴리기(100), { kind: 'primary' }), button('1만 번', () => 굴리기(10000), { kind: 'pink' })),
            이산계기.el, 이산칸),
          h('div', {}, h('h4', {}, '📏 연속 — 학생 키'), s구간.el, s보기.el,
            h('div', { class: 'btn-row', style: { margin: '10px 0' } }, button('10명 재기', () => 키뽑기(10), { kind: 'ghost' }), button('500명', () => 키뽑기(500), { kind: 'primary' }), button('🧹', () => { 키 = []; 연속.redraw(); }, { kind: 'ghost' })),
            연속계기.el, 연속칸))),
      note('try', p('오른쪽에서 사람을 많이 재고, 세로축을 「밀도」로 바꾼 뒤 구간을 늘려 보세요. 막대 꼭대기가 분홍 곡선에 딱 붙어요. 이 곡선이 ', b('확률 밀도 함수'), '예요. 막대 넓이의 합은 언제나 1!')),
      formula({ title: '수식 해부: 이산은 「합」, 연속은 「넓이(적분)」',
        tex: String.raw`\underbrace{\sum_{k}\textcolor{#4ea8de}{P(X=k)} = 1}_{\text{이산: 막대 높이의 합}}\qquad\qquad \underbrace{\int_{-\infty}^{\infty}\textcolor{#ff6f91}{f(x)}\,dx = 1,\quad P(a\le X\le b)=\int_{\textcolor{#2ec4a0}{a}}^{\textcolor{#2ec4a0}{b}} \textcolor{#ff6f91}{f(x)}\,dx}_{\text{연속: 곡선 아래 넓이}}`,
        legend: [
          { sym: 'P(X=k)', color: '#4ea8de', text: '확률 질량 함수 — 값 k 가 나올 확률(막대 높이)' },
          { sym: 'f(x)', color: '#ff6f91', text: '확률 밀도 함수 — 높이 자체는 확률이 아니고 「빽빽한 정도」' },
          { sym: '\\int_a^b', color: '#2ec4a0', text: '적분 — a 부터 b 까지 곡선 아래 넓이를 잰다(고등학교 미적분)' },
          { sym: '\\sum', color: '#3a3550', text: '시그마 — 셀 수 있는 것들을 모두 더한다' },
        ],
        note: '적분이 아직 낯설다면 「아주 가는 막대들의 넓이를 모두 더한 것」이라고 생각하세요. 구간 슬라이더를 끝까지 올렸을 때의 모습이 바로 그거예요.' }),
      deeper('밀도의 높이가 1 보다 클 수도 있을까?',
        p('네! 밀도는 확률이 아니라 「1cm 당 확률」 같은 비율이라서, 값이 아주 좁은 곳에 몰려 있으면 높이가 1 을 넘을 수 있어요. 예를 들어 0~0.5 사이에 고르게 퍼진 균등 분포는 높이가 2 예요(넓이 = 0.5 × 2 = 1).')),
      quiz('u1-discrete', [
        { q: '다음 중 연속 데이터는?', options: ['100m 달리기 기록(초)', '한 반의 학생 수', '주사위 눈', '받은 문자 개수'], answer: 0, explain: '시간은 12.3초, 12.31초 … 사이사이에 값이 끝없이 있어요.' },
        { q: '연속 확률 변수 X 에 대해 P(X = 170) 은?', options: ['0', '1', 'f(170)', '알 수 없다'], answer: 0, explain: '한 점의 넓이는 0 이에요. 그래서 구간으로 물어요.' },
        { q: '확률 밀도 함수 f(x) 의 그래프 아래 전체 넓이는?', options: ['1', '0', '100', '평균'], answer: 0, explain: '모든 경우의 확률을 더하면 1.' },
        { q: '주사위 두 개의 합에서 가장 자주 나오는 값은?', options: ['7', '12', '2', '6과 8이 똑같이 가장 많다'], answer: 0, explain: '합이 7 이 되는 경우가 (1,6)…(6,1) 6가지로 가장 많아요. 확률 6/36.' },
      ]),
    );

    const 이산 = plot(이산칸, { height: 300, xmin: 0.5, xmax: 12.5, ymin: 0, ymax: 0.25, xlabel: '합', ylabel: '비율' });
    이산.render = () => {
      const lo = 개수, hi = 6 * 개수, ks = []; for (let k = lo; k <= hi; k++) ks.push(k);
      const 셈 = ks.map((k) => 굴린.filter((s) => s === k).length / Math.max(1, 굴린.length));
      const 이론 = ks.map(이론합);
      이산.setRange({ xmin: lo - 0.5, xmax: hi + 0.5, ymin: 0, ymax: Math.max(...이론, ...셈) * 1.2 });
      이산.clear(); 이산.axes();
      이산.bars(ks, 셈, 0.75, { color: 색.sky });
      이산.points(ks.map((k, i) => [k, 이론[i]]), { color: 색.pink, r: 5 });
      이산계기.set('n', 굴린.length.toLocaleString() + '번');
      이산계기.set('sum', fmt(셈.reduce((s, x) => s + x, 0), 3));
    };
    const 연속 = plot(연속칸, { height: 300, xmin: 145, xmax: 195, ymin: 0, ymax: 1, xlabel: '키(cm)', ylabel: '' });
    연속.render = () => {
      const lo = 145, hi = 195, w = (hi - lo) / 구간;
      const 도수 = new Array(구간).fill(0);
      for (const x of 키) { const i = Math.floor((x - lo) / w); if (i >= 0 && i < 구간) 도수[i]++; }
      const n = Math.max(1, 키.length);
      const 높이 = 도수.map((c) => (밀도보기 ? c / (n * w) : c));
      const 곡선최대 = 밀도보기 ? normalPdf(170, 170, 6) : normalPdf(170, 170, 6) * n * w;
      연속.o.ylabel = 밀도보기 ? '밀도' : '명';
      연속.setRange({ xmin: lo, xmax: hi, ymin: 0, ymax: Math.max(곡선최대, ...높이) * 1.15 || 1 });
      연속.clear(); 연속.axes();
      연속.bars(도수.map((_, i) => lo + w * (i + 0.5)), 높이, w, { color: 색.mint });
      if (키.length) 연속.fn((x) => normalPdf(x, 170, 6) * (밀도보기 ? 1 : n * w), { color: 색.pink, width: 3 });
      연속계기.set('n', 키.length + '명');
      연속계기.set('area', 밀도보기 ? fmt(높이.reduce((s, x) => s + x * w, 0), 3) : '(밀도에서 보기)');
      연속계기.set('mean', 키.length ? fmt(mean(키), 1) + 'cm' : '—');
    };
  },
};
