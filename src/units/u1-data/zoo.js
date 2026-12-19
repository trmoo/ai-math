/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 1-6 자주 쓰는 분포 동물원 — 베르누이·이항·포아송·지수·정규를 골라 매개변수를 바꾸며 「어디에 쓰는지」와 함께 본다.
import { h, p, b, say, card, lab, slider, segmented, readouts, formula, quiz, note, fill, deeper } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt, normalPdf } from '../../lib/math.js';

const 계승 = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const C = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };

// 동물원 우리마다: 이름, 예시, 매개변수, 확률 함수, 평균·분산 공식, 수식
const 우리 = {
  bern: {
    name: '🪙 베르누이', ex: '한 번 던진 동전 앞면? 광고를 클릭했나? — 결과가 「예/아니오」 둘뿐인 한 번의 시도',
    params: [{ k: 'p', label: '성공 확률 p', min: 0, max: 1, step: 0.05, v: 0.3 }],
    discrete: true, xs: () => [0, 1], f: (x, P) => (x === 1 ? P.p : 1 - P.p),
    mean: (P) => P.p, vari: (P) => P.p * (1 - P.p),
    tex: String.raw`P(X=1)=\textcolor{#ff6f91}{p},\quad P(X=0)=1-\textcolor{#ff6f91}{p}`, mt: 'E[X]=p,\\ \\ V[X]=p(1-p)',
  },
  binom: {
    name: '🎯 이항', ex: '자유투 10번 중 성공 횟수, 문제 20개를 찍었을 때 맞힌 개수 — 베르누이를 n 번',
    params: [{ k: 'n', label: '시도 횟수 n', min: 1, max: 40, step: 1, v: 10 }, { k: 'p', label: '성공 확률 p', min: 0.05, max: 0.95, step: 0.05, v: 0.4 }],
    discrete: true, xs: (P) => Array.from({ length: P.n + 1 }, (_, k) => k), f: (k, P) => C(P.n, k) * P.p ** k * (1 - P.p) ** (P.n - k),
    mean: (P) => P.n * P.p, vari: (P) => P.n * P.p * (1 - P.p),
    tex: String.raw`P(X=k)=\binom{\textcolor{#4ea8de}{n}}{k}\textcolor{#ff6f91}{p}^k(1-\textcolor{#ff6f91}{p})^{n-k}`, mt: 'E[X]=np,\\ \\ V[X]=np(1-p)',
  },
  pois: {
    name: '📨 포아송', ex: '1시간에 오는 문자 수, 하루 교통사고 건수 — 「드물게, 무작위로」 일어나는 일의 개수',
    params: [{ k: 'lam', label: '평균 횟수 λ', min: 0.5, max: 20, step: 0.5, v: 4 }],
    discrete: true, xs: (P) => Array.from({ length: Math.ceil(P.lam * 2.2 + 8) }, (_, k) => k), f: (k, P) => Math.exp(-P.lam) * P.lam ** k / 계승(k),
    mean: (P) => P.lam, vari: (P) => P.lam,
    tex: String.raw`P(X=k)=\frac{\textcolor{#2ec4a0}{\lambda}^k e^{-\textcolor{#2ec4a0}{\lambda}}}{k!}`, mt: 'E[X]=\\lambda,\\ \\ V[X]=\\lambda',
  },
  expo: {
    name: '⏳ 지수', ex: '다음 버스가 올 때까지 기다리는 시간, 전구의 수명 — 「다음 사건까지 걸리는 시간」',
    params: [{ k: 'lam', label: '빈도 λ(1분에 평균 몇 번)', min: 0.2, max: 3, step: 0.1, v: 1 }],
    discrete: false, range: [0, 8], f: (x, P) => (x < 0 ? 0 : P.lam * Math.exp(-P.lam * x)),
    mean: (P) => 1 / P.lam, vari: (P) => 1 / P.lam ** 2,
    tex: String.raw`f(x)=\textcolor{#2ec4a0}{\lambda} e^{-\textcolor{#2ec4a0}{\lambda} x}\quad (x\ge 0)`, mt: 'E[X]=1/\\lambda,\\ \\ V[X]=1/\\lambda^2',
  },
  norm: {
    name: '🔔 정규', ex: '키, 측정 오차, 많은 것의 합 — 중심극한정리 덕분에 어디에나',
    params: [{ k: 'mu', label: '평균 μ', min: -3, max: 3, step: 0.1, v: 0 }, { k: 's', label: '표준편차 σ', min: 0.3, max: 2.5, step: 0.1, v: 1 }],
    discrete: false, range: [-6, 6], f: (x, P) => normalPdf(x, P.mu, P.s),
    mean: (P) => P.mu, vari: (P) => P.s ** 2,
    tex: String.raw`f(x)=\frac{1}{\sigma\sqrt{2\pi}}e^{-\frac{(x-\mu)^2}{2\sigma^2}}`, mt: 'E[X]=\\mu,\\ \\ V[X]=\\sigma^2',
  },
};

export default {
  id: 'zoo', title: '자주 쓰는 분포 동물원', emoji: '🦁',
  summary: '데이터마다 어울리는 분포가 있어요. 우리(케이지)를 골라 구경해 봐요.',
  render(root) {
    let 고른 = 'pois'; let P = {};
    const 조작 = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
    const 설명 = h('div'), 식칸 = h('div');
    const 계기 = readouts([{ key: 'mean', label: '평균(기댓값)', color: 색.pink }, { key: 'var', label: '분산', color: 색.mint }, { key: 'sum', label: '전체 확률', color: 색.sky }]);
    const s우리 = segmented({ options: Object.entries(우리).map(([k, v]) => ({ value: k, label: v.name })), value: 고른, onChange: (v) => { 고른 = v; 준비(); } });
    function 준비() {
      const z = 우리[고른]; P = {};
      fill(조작, ...z.params.map((q) => { P[q.k] = q.v; return slider({ label: q.label, min: q.min, max: q.max, step: q.step, value: q.v, fmt: (v) => fmt(v, 2), color: 색.lilac, onInput: (v) => { P[q.k] = v; 그림.redraw(); } }).el; }));
      fill(설명, note('fact', p(b(z.name + ' 분포'), ' — ', z.ex)));
      fill(식칸, formula({ title: z.name + ' 분포의 식과 평균·분산', tex: z.tex + String.raw`\qquad\Rightarrow\qquad ` + z.mt,
        legend: [{ sym: 'E[X]', color: '#ff6f91', text: '기댓값(평균) — 오래 반복하면 얻는 평균값' }, { sym: 'V[X]', color: '#2ec4a0', text: '분산 — 평균에서 얼마나 퍼져 있는지(표준편차의 제곱)' }],
        note: '슬라이더를 움직이면서 오른쪽 계기판의 평균·분산이 이 식대로 바뀌는지 확인해 보세요.' }));
      그림.redraw();
    }
    const 칸 = h('div');
    root.append(
      say(p('데이터마다 「잘 어울리는 분포」가 정해져 있으면 정말 편해요. 매개변수 한두 개만 알면 데이터 전체의 모양을 말할 수 있거든요. 이걸 ', b('모수적 모델'), '이라고 해요.')),
      card({ title: '분포 동물원', emoji: '🎪', tag: '골라 보기' }, s우리.el, 설명,
        lab(조작, 계기.el, 칸)),
      식칸,
      note('idea', p('포아송에서 λ 를 크게(15 이상) 키워 보세요. 점점 ', b('정규 분포'), ' 처럼 좌우대칭 종 모양이 돼요. 이항도 n 이 크면 마찬가지! 많이 모이면 종이 된다 — 또 중심극한정리예요.')),
      card({ title: '분포의 여러 가지 의미', emoji: '🧭' },
        h('div', { class: 'cols' },
          note('fact', p(b('① 데이터의 모양'), ' — 「값들이 어디에 얼마나 몰려 있나」를 그린 그림.')),
          note('fact', p(b('② 모르는 것에 대한 믿음'), ' — 「내일 비 올 확률 70%」처럼 아직 모르는 일을 얼마나 믿는지.')),
          note('fact', p(b('③ 만들어 내는 기계'), ' — 분포를 알면 거기서 새 데이터를 뽑아 낼 수 있어요. 9단원 생성 모델의 출발점!'))),
        deeper('분산 공식은 어디서 왔을까? (이항 분포)',
          p('이항 = 베르누이 n 개의 합이에요. 베르누이 하나의 분산이 p(1−p) 이고, 서로 독립인 것들의 분산은 그냥 더해지니까 n 개를 더하면 np(1−p). 평균도 같은 이유로 np 예요.'))),
      quiz('u1-zoo', [
        { q: '「한 시간 동안 고객센터에 걸려 오는 전화 수」에 가장 어울리는 분포는?', options: ['포아송 분포', '균등 분포', '지수 분포', '베르누이 분포'], answer: 0, explain: '일정 시간 동안 무작위로 일어나는 사건의 「개수」→ 포아송.' },
        { q: '「다음 전화가 올 때까지 기다리는 시간」에 어울리는 분포는?', options: ['지수 분포', '포아송 분포', '이항 분포', '베르누이 분포'], answer: 0, explain: '개수가 아니라 「시간(연속)」 → 지수 분포. 포아송과 짝꿍이에요.' },
        { q: '포아송 분포의 특별한 성질은?', options: ['평균과 분산이 같다', '분산이 항상 0 이다', '음수 값이 나온다', '평균이 항상 1 이다'], answer: 0, explain: '둘 다 λ 예요.' },
      ]),
    );
    const 그림 = plot(칸, { height: 330, xmin: 0, xmax: 10, ymin: 0, ymax: 1, ylabel: '확률' });
    그림.render = () => {
      const z = 우리[고른];
      그림.clear();
      if (z.discrete) {
        const xs = z.xs(P), ys = xs.map((x) => z.f(x, P));
        그림.setRange({ xmin: xs[0] - 0.6, xmax: xs[xs.length - 1] + 0.6, ymin: 0, ymax: Math.max(...ys) * 1.2 || 1 });
        그림.clear(); 그림.axes();
        그림.bars(xs, ys, 0.7, { color: 색.sky });
        계기.set('sum', fmt(ys.reduce((s, y) => s + y, 0), 3));
      } else {
        const [lo, hi] = z.range; const 최대 = Math.max(...Array.from({ length: 200 }, (_, i) => z.f(lo + ((hi - lo) * i) / 199, P)));
        그림.setRange({ xmin: lo, xmax: hi, ymin: 0, ymax: 최대 * 1.2 });
        그림.clear(); 그림.axes();
        그림.area((x) => z.f(x, P), lo, hi, { color: 색.sky, alpha: 0.3 });
        그림.fn((x) => z.f(x, P), { color: 색.grape, width: 4, n: 500 });
        계기.set('sum', '1 (넓이)');
      }
      const m = z.mean(P);
      그림.seg(m, 0, m, 그림.o.ymax * 0.92, { color: 색.pink, width: 3, dash: [6, 4] });
      그림.text(m, 그림.o.ymax * 0.96, '평균', { color: 색.pink, bold: true });
      계기.set('mean', fmt(m, 3)); 계기.set('var', fmt(z.vari(P), 3));
    };
    준비();
  },
};
