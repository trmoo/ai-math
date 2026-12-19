/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 8-6 금융 인공지능 맛보기 — 가상의 주가(랜덤 워크)를 만들고, 이동 평균 전략이 운인지 실력인지 수백 번 시험해 본다. (교육용 · 투자 조언 아님)
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt, normalPdf, mean, std } from '../../lib/math.js';
import { gbmPath, logReturns, sma, crossoverEquity, buyHoldEquity, maxDrawdown, annualVol, monteCarlo, histogram } from './calc.js';

export default {
  id: 'finance', title: '금융 인공지능 맛보기', emoji: '💹',
  summary: '가상의 주가를 만들어 수익률의 모양을 보고, 「이동 평균 전략」이 실력인지 운인지 수백 번 시험해요. (교육용)',
  render(root) {
    let mu = 0.05, sig = 0.25, 일수 = 504, 씨앗 = 5, 단기 = 20, 장기 = 60;
    let P = [], R = [], 전략 = [], 보유 = [];
    const sMu = slider({ labelTex: '\\mu', label: '연 기대수익률(드리프트)', min: -0.3, max: 0.4, step: 0.01, value: mu, fmt: (v) => fmt(v * 100, 0) + '%', color: '#2ec4a0', onInput: (v) => { mu = v; 갱신(); } });
    const sSig = slider({ labelTex: '\\sigma', label: '연 변동성(출렁임)', min: 0.05, max: 0.8, step: 0.01, value: sig, fmt: (v) => fmt(v * 100, 0) + '%', color: '#ff6f91', onInput: (v) => { sig = v; 갱신(); } });
    const sDays = slider({ label: '기간(거래일)', min: 126, max: 1008, step: 42, value: 일수, fmt: (v) => v + '일(약 ' + fmt(v / 252, 1) + '년)', color: '#4ea8de', onInput: (v) => { 일수 = v; 갱신(); } });
    const sS = slider({ label: '단기 이동 평균선(일)', min: 3, max: 50, step: 1, value: 단기, fmt: (v) => v + '일', color: '#f6bd16', onInput: (v) => { 단기 = Math.min(v, 장기 - 1); 갱신(); } });
    const sL = slider({ label: '장기 이동 평균선(일)', min: 10, max: 200, step: 1, value: 장기, fmt: (v) => v + '일', color: '#8b7cf6', onInput: (v) => { 장기 = Math.max(v, 단기 + 1); 갱신(); } });
    const b새경로 = button('🎲 새 가상 주가 뽑기', () => { 씨앗++; 갱신(); }, { kind: 'pink' });
    const 계기 = readouts([{ key: 'last', label: '마지막 가격(처음 100)', color: 색.sky }, { key: 'vol', label: '실현 변동성(연)', color: 색.pink }, { key: 'mdd', label: '최대 낙폭(가장 크게 떨어진 비율)', color: 색.coral }, { key: 'cmp', label: '전략 vs 사놓고 기다리기', color: 색.lilac }]);
    const 가격칸 = h('div'), 자산칸 = h('div'), 분포칸 = h('div'), 몬테칸 = h('div');
    const 계기2 = readouts([{ key: 'mean', label: '하루 수익률 평균', color: 색.mint }, { key: 'sd', label: '하루 수익률 표준편차', color: 색.pink }]);
    const 계기3 = readouts([{ key: 'beat', label: '전략이 이긴 비율', color: 색.pink }, { key: 'ms', label: '전략의 평균 마지막 값', color: 색.lilac }, { key: 'mh', label: '사놓고 기다리기 평균', color: 색.sky }, { key: 'lucky', label: '전략이 10% 넘게 이긴 가상 세계', color: 색.mint }]);
    let 몬테 = null;

    function 갱신() {
      P = gbmPath(일수, mu, sig, 씨앗); R = logReturns(P);
      전략 = crossoverEquity(P, 단기, 장기); 보유 = buyHoldEquity(P);
      계기.set('last', fmt(P[P.length - 1], 1)); 계기.set('vol', fmt(annualVol(R) * 100, 0) + '%'); 계기.set('mdd', fmt(maxDrawdown(P.map((v) => v / P[0])) * 100, 0) + '%');
      const a = 전략[일수] - 1, c = 보유[일수] - 1; 계기.set('cmp', `${fmt(a * 100, 0)}% vs ${fmt(c * 100, 0)}%`);
      계기2.set('mean', fmt(mean(R) * 100, 3) + '%'); 계기2.set('sd', fmt(std(R) * 100, 2) + '%');
      가격그림.redraw(); 자산그림.redraw(); 분포그림.redraw();
    }
    function 시험하기() {
      몬테 = monteCarlo(300, 504, mu, sig, 단기, 장기, 씨앗);
      const d = 몬테.strat.map((s, i) => s - 몬테.hold[i]);
      계기3.set('beat', fmt(몬테.beat * 100, 0) + '%'); 계기3.set('ms', fmt(mean(몬테.strat), 2) + '배'); 계기3.set('mh', fmt(mean(몬테.hold), 2) + '배');
      계기3.set('lucky', d.filter((v) => v > 0.1).length + ' / 300');
      몬테그림.redraw();
    }

    root.append(
      note('warn', p(b('교육용 시뮬레이션이에요. 투자 조언이 아니에요.'), ' 여기 나오는 가격은 모두 난수로 ', em('지어낸 가상의 가격'), '이고, 실제 어떤 주식·코인과도 관계없어요. 이 레슨은 「수학과 AI 가 금융 데이터를 어떻게 다루나」와 「우연에 속지 않는 법」을 배우는 시간이에요.')),
      say(p('주가는 ', b('내일 오를지 내릴지 모르는'), ' 값이에요. 가장 단순한 수학 모델은 「매일 조금씩, 무작위로 흔들린다」는 ', b('랜덤 워크'), '예요. 평균적으로 오르는 힘(μ)과 흔들림의 크기(σ) 두 숫자만 있으면 그럴듯한 가상 주가를 만들 수 있어요.'),
        p('그다음 질문: 「이동 평균선이 교차하면 사라」 같은 ', b('규칙(전략)'), '이 정말 돈을 벌어 줄까요, 아니면 ', em('운이 좋았던'), ' 걸까요? 수백 개의 가상 세계에서 시험해 봐요.')),
      card({ title: '실험실 1: 가상 주가 만들기', emoji: '📈', tag: '매개변수 조절' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sMu.el, sSig.el, sDays.el, b새경로), 계기.el, 가격칸, 자산칸),
        p('위 그림: 가격(파랑), 단기선(노랑), 장기선(보라). 아래 그림: 「단기선이 장기선 위에 있을 때만 사는」 전략(분홍)과 처음에 사서 그냥 들고 있기(파랑)의 자산 곡선이에요.')),
      card({ title: '이동 평균 교차 전략 설정', emoji: '⚙️', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sS.el, sL.el), h('div', {}, p('규칙: ', b('어제'), ' 단기선이 장기선보다 위면 오늘 주식을 갖고, 아니면 현금(수익 0)으로 있어요. 오늘 가격을 보고 오늘 결정하면 「미래를 엿보는 반칙」이라서 꼭 어제 신호를 써요.')))),
      card({ title: '실험실 2: 수익률의 모양', emoji: '🔔', tag: '분포' },
        p('하루 수익률(로그 수익률)을 막대그래프로 모으고, 같은 평균·표준편차의 정규 분포(분홍 선)를 겹쳤어요. 랜덤 워크 모델에서는 정확히 정규 분포가 돼요.'),
        lab(h('div', {}, p('σ 슬라이더(변동성)를 올리면 종이 넓어져요. 기간을 늘리면 막대가 매끈해져요.')), 계기2.el, 분포칸)),
      formula({ title: '수식 해부: 가상 주가(기하 브라운 운동)와 수익률',
        tex: String.raw`\textcolor{#4ea8de}{S_{t+1}} = S_t\,\exp\!\Big(\big(\textcolor{#2ec4a0}{\mu} - \tfrac{\textcolor{#ff6f91}{\sigma}^2}{2}\big)\Delta t + \textcolor{#ff6f91}{\sigma}\sqrt{\Delta t}\;\textcolor{#8b7cf6}{z_t}\Big), \quad r_t = \ln\frac{S_{t+1}}{S_t}`,
        read: '내일 가격은 오늘 가격에 e 의 (뮤 빼기 시그마 제곱의 절반) 곱하기 델타 t 더하기 시그마 루트 델타 t 곱하기 z 를 곱한 것. 로그 수익률 r 은 내일/오늘 가격의 자연로그.',
        legend: [
          { sym: '\\mu', color: '#2ec4a0', text: '드리프트 — 1년에 평균적으로 오르는 힘(연 수익률). 위 슬라이더의 초록' },
          { sym: '\\sigma', color: '#ff6f91', text: '변동성 — 1년 수익률이 흔들리는 크기(표준편차). 클수록 위험하고 출렁여요' },
          { sym: 'z_t', color: '#8b7cf6', text: '표준 정규 난수(평균 0, 분산 1) — 매일의 「운」. 서로 독립' },
          { sym: '\\Delta t', color: '#3a3550', text: '하루 = 1/252 년(1년 거래일 약 252일). √Δt 때문에 변동은 시간의 「제곱근」에 비례해 커진다' },
          { sym: 'r_t', color: '#4ea8de', text: '로그 수익률 — 더하면 기간 전체 수익률(곱셈이 덧셈으로!). 정규 분포로 다루기 편하다' },
        ],
        note: '−σ²/2 는 「평균적으로 오르는 정도」를 μ 로 맞추기 위한 보정이에요. 로그를 쓰면 수익률의 곱이 합이 되어서 정규 분포의 합·중심극한정리를 그대로 쓸 수 있어요.' }),
      card({ title: '실험실 3: 운인가 실력인가 — 가상 세계 300개', emoji: '🎰', tag: '시뮬레이션' },
        p('같은 μ, σ 로 가상 주가 300개를 만들고, 각각에서 전략과 「사놓고 기다리기」의 마지막 값(2년 뒤)을 비교해요. 한 세계에서 전략이 이겼다고 해서 전략이 좋다고 말할 수 있을까요?'),
        h('div', { class: 'btn-row' }, button('▶ 300개 세계에서 시험하기', 시험하기, { kind: 'primary' })), 계기3.el, 몬테칸,
        p('분홍 = 전략, 파랑 = 사놓고 기다리기의 「마지막 값(처음=1)」 분포예요. 두 분포가 거의 겹치면 전략은 평균적으로 특별하지 않다는 뜻이에요.')),
      note('idea', p('μ=0%(오르는 힘 없음)로 두고 시험해 보세요. 전략이 이긴 비율이 ', b('50% 근처'), '이고, 전략이 10% 넘게 이긴 세계도 꽤 많아요. 그 세계 하나만 보고 「이 전략이 맞다!」고 믿었다면 ', em('운에 속은 거예요'), '. 그래서 금융 AI 는 수많은 시뮬레이션·검증 데이터로 「우연이 아닌가」를 꼭 확인해요(4단원 정규화·교차 검증의 정신).')),
      deeper('실제 시장은 이렇게 얌전하지 않아요',
        p('랜덤 워크 모델은 시작점일 뿐이에요. 실제 수익률은 정규 분포보다 ', b('꼬리가 두꺼워서'), ' 아주 큰 폭락·폭등이 모델이 말하는 것보다 훨씬 자주 나와요. 또 변동성이 시간에 따라 변해서 출렁이는 시기가 한꺼번에 뭉쳐요(변동성 군집).'),
        p('금융 AI 는 이런 특징을 반영해 GARCH, 순환 신경망, 트랜스포머를 써요. 하지만 어떤 모델도 「내일의 가격」을 확실히 알려 주진 못해요. 시장에 새로운 정보가 계속 들어오고, 모두가 똑같은 예측을 쓰면 그 예측의 가치가 사라지기 때문이에요.'),
        p('이 앱의 숫자는 어떤 투자 판단의 근거로도 쓸 수 없어요. 실제 투자는 위험이 따르고, 필요하면 전문가와 상의해야 해요.')),
      quiz('u8-finance', [
        { q: '랜덤 워크로 만든 가상 주가에서 변동성 σ 를 키우면?', options: ['가격이 더 크게 출렁인다', '가격이 항상 오른다', '가격이 변하지 않는다', '수익률 평균이 0 이 된다'], answer: 0, explain: 'σ 는 하루하루 흔들리는 크기라서, 클수록 위아래로 크게 움직여요.' },
        { q: '한 번의 시험에서 전략이 사놓고 기다리기를 이겼다. 올바른 판단은?', options: ['운일 수도 있으니 여러 번(수백 개 세계) 시험해 본다', '전략이 확실히 좋다', '전략이 확실히 나쁘다', '주식을 무조건 산다'], answer: 0, explain: '한 번의 결과는 우연일 수 있어요. 반복 시험으로 이긴 비율·평균을 봐야 해요.' },
        { q: '전략에서 「어제의 신호」를 쓰는 까닭은?', options: ['오늘 가격을 보고 결정하면 미래를 엿보는 반칙이 되기 때문', '어제 가격이 더 정확해서', '계산이 쉬워서', '규칙이라서'], answer: 0, explain: '백테스트에서 아직 모르는 정보를 쓰면 성과가 부풀려져요(룩어헤드 편향).' },
      ]),
      note('warn', p('다시 한 번: 이 레슨의 가격·수익률·전략 성과는 모두 ', b('가상의 난수'), '이고 교육용이에요. 투자 권유나 조언이 아니에요.')),
    );

    const 가격그림 = plot(가격칸, { height: 260, xmin: 0, xmax: 504, ymin: 50, ymax: 200, xlabel: '거래일', ylabel: '가격' });
    가격그림.render = () => {
      const a = sma(P, 단기), c = sma(P, 장기), 모두 = P;
      가격그림.setRange({ xmin: 0, xmax: 일수, ymin: Math.min(...모두) * 0.95, ymax: Math.max(...모두) * 1.05 }); 가격그림.clear(); 가격그림.axes();
      const xs = P.map((_, i) => i);
      가격그림.line(xs, P, { color: 색.sky, width: 2.2 }); 가격그림.line(xs, a, { color: '#f6bd16', width: 2 }); 가격그림.line(xs, c, { color: '#8b7cf6', width: 2.4 });
    };
    const 자산그림 = plot(자산칸, { height: 230, xmin: 0, xmax: 504, ymin: 0, ymax: 3, xlabel: '거래일', ylabel: '자산(처음=1)' });
    자산그림.render = () => {
      const 모두 = [...전략, ...보유]; 자산그림.setRange({ xmin: 0, xmax: 일수, ymin: Math.min(...모두) * 0.9, ymax: Math.max(...모두) * 1.08 }); 자산그림.clear(); 자산그림.axes();
      const xs = 전략.map((_, i) => i); 자산그림.line(xs, 보유, { color: 색.sky, width: 2.4 }); 자산그림.line(xs, 전략, { color: 색.pink, width: 3 });
      자산그림.seg(0, 1, 일수, 1, { color: '#b9b1cf', dash: [5, 5], width: 1.5 });
    };
    const 분포그림 = plot(분포칸, { height: 260, xmin: -0.05, xmax: 0.05, ymin: 0, ymax: 40, xlabel: '하루 로그 수익률', ylabel: '밀도' });
    분포그림.render = () => {
      const m = mean(R), s = std(R), lo = m - 4 * s, hi = m + 4 * s, bins = 33, w = (hi - lo) / bins;
      const 개수 = histogram(R, bins, lo, hi), 높이 = 개수.map((c) => c / (R.length * w));
      분포그림.setRange({ xmin: lo, xmax: hi, ymin: 0, ymax: Math.max(normalPdf(m, m, s), ...높이) * 1.15 }); 분포그림.clear(); 분포그림.axes({ xfmt: (v) => fmt(v * 100, 1) + '%' });
      분포그림.bars(개수.map((_, i) => lo + w * (i + 0.5)), 높이, w, { color: 색.sky });
      분포그림.fn((x) => normalPdf(x, m, s), { color: 색.pink, width: 3, dash: [6, 4] });
    };
    const 몬테그림 = plot(몬테칸, { height: 260, xmin: 0, xmax: 3, ymin: 0, ymax: 60, xlabel: '2년 뒤 자산(처음=1)', ylabel: '세계 수' });
    몬테그림.render = () => {
      몬테그림.clear();
      if (!몬테) { 몬테그림.setRange({ xmin: 0, xmax: 3, ymin: 0, ymax: 60 }); 몬테그림.axes(); 몬테그림.text(1.5, 30, '위의 「시험하기」 버튼을 눌러 보세요', { size: 15, color: '#7c7491' }); return; }
      const 모두 = [...몬테.strat, ...몬테.hold], lo = 0, hi = Math.min(4, Math.max(...모두) * 1.02), bins = 26, w = (hi - lo) / bins;
      const a = histogram(몬테.strat, bins, lo, hi), c = histogram(몬테.hold, bins, lo, hi), xs = a.map((_, i) => lo + w * (i + 0.5));
      몬테그림.setRange({ xmin: lo, xmax: hi, ymin: 0, ymax: Math.max(...a, ...c) * 1.2 }); 몬테그림.axes();
      몬테그림.bars(xs, c, w, { color: 색.sky, alpha: 0.6 }); 몬테그림.bars(xs, a, w * 0.6, { color: 색.pink, alpha: 0.75 });
      몬테그림.seg(1, 0, 1, 몬테그림.o.ymax, { color: '#7c7491', dash: [5, 5], width: 1.5 });
    };
    갱신(); 시험하기();
  },
};
