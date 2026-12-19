/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 8-5 시계열 — 합성곱 필터로 매끄럽게(1D CNN 의 뿌리), 순환 신경망(RNN)의 「기억」, 간단한 다음 값 예측.
import { h, p, b, em, say, card, lab, slider, segmented, toggle, button, readouts, formula, quiz, note, deeper, fill, tex } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt, mean } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { makeSeries, conv1d, rnnRun, arFit, forecastOne, mse } from './calc.js';

export default {
  id: 'timeseries', title: '시계열: 합성곱과 순환 신경망', emoji: '📈',
  summary: '시간 순서가 있는 데이터를 필터(합성곱)로 다듬고, 기억(순환)으로 이어 읽어 다음 값을 예측해요.',
  render(root) {
    /* ───── 데이터: 추세 + 계절 + 잡음 ───── */
    let 추세 = 0.06, 진폭 = 2.2, 주기 = 12, 잡음 = 0.7, 씨앗 = 3;
    let x = [];
    const 만들기 = () => { x = makeSeries({ n: 120, trend: 추세, amp: 진폭, period: 주기, noise: 잡음, seed: 씨앗 }); };
    const sT = slider({ label: '추세(점점 오르는 정도)', min: -0.1, max: 0.15, step: 0.01, value: 추세, fmt: (v) => fmt(v, 2), color: '#ff8a5c', onInput: (v) => { 추세 = v; 전부(); } });
    const sA = slider({ label: '계절 진폭(출렁임 크기)', min: 0, max: 4, step: 0.1, value: 진폭, fmt: (v) => fmt(v, 1), color: '#2ec4a0', onInput: (v) => { 진폭 = v; 전부(); } });
    const sP = slider({ label: '계절 주기(몇 칸마다 반복?)', min: 4, max: 30, step: 1, value: 주기, fmt: (v) => v + '칸', color: '#8b7cf6', onInput: (v) => { 주기 = v; 전부(); } });
    const sN = slider({ label: '잡음(들쭉날쭉)', min: 0, max: 2.5, step: 0.1, value: 잡음, fmt: (v) => fmt(v, 1), color: '#ff6f91', onInput: (v) => { 잡음 = v; 전부(); } });
    const b새잡음 = button('🎲 잡음 다시 뽑기', () => { 씨앗++; 전부(); }, { kind: 'ghost' });
    const 원본칸 = h('div');

    /* ───── 합성곱 필터 ───── */
    let 커널종류 = 'ma', 창 = 7, 위치 = 40; const 내커널 = [0.25, 0.5, 0.25];
    const s커널 = segmented({ label: '필터(커널) 종류', options: [{ value: 'ma', label: '🟦 이동 평균' }, { value: 'gauss', label: '🔔 가운데 가중' }, { value: 'diff', label: '↗ 변화량(차분)' }, { value: 'mine', label: '✍️ 내가 만든 3칸' }], value: 커널종류, onChange: (v) => { 커널종류 = v; 필터갱신(); } });
    const s창 = slider({ label: '창 크기 m', min: 3, max: 25, step: 2, value: 창, fmt: (v) => v + '칸', color: '#4ea8de', onInput: (v) => { 창 = v; 필터갱신(); } });
    const s내 = [0, 1, 2].map((k) => slider({ label: `내 커널 k${k + 1}`, min: -1, max: 1, step: 0.05, value: 내커널[k], fmt: (v) => fmt(v, 2), color: '#ff6f91', onInput: (v) => { 내커널[k] = v; 필터갱신(); } }));
    const s위치 = slider({ label: '창을 놓은 위치 t', min: 5, max: 114, step: 1, value: 위치, fmt: (v) => v, color: '#f6bd16', onInput: (v) => { 위치 = v; 필터갱신(); } });
    const 계기1 = readouts([{ key: 'calc', label: 'y[t] 계산', color: 색.pink }, { key: 'noise', label: '잡음 크기 변화(표준편차)', color: 색.mint }]);
    const 커널칸 = h('div'), 필터칸 = h('div');

    /* ───── RNN ───── */
    let 입력종류 = 'pulse', W = 0.8, U = 1.5, B0 = 0, 보임 = 40, 재생 = null;
    const s입력 = segmented({ label: '입력 x', options: [{ value: 'pulse', label: '⚡ 딱 한 번(t=3)' }, { value: 'step', label: '🪜 계속(t≥10)' }, { value: 'sine', label: '🌊 사인파' }], value: 입력종류, onChange: (v) => { 입력종류 = v; rnn갱신(); } });
    const sW = slider({ labelTex: 'w', label: '과거를 얼마나 기억?(되먹임)', min: -1.4, max: 1.4, step: 0.05, value: W, fmt: (v) => fmt(v, 2), color: '#4ea8de', onInput: (v) => { W = v; rnn갱신(); } });
    const sU = slider({ labelTex: 'u', label: '새 입력을 얼마나 받아들임?', min: 0, max: 3, step: 0.1, value: U, fmt: (v) => fmt(v, 1), color: '#ff6f91', onInput: (v) => { U = v; rnn갱신(); } });
    const sB = slider({ labelTex: 'b', label: '편향', min: -1, max: 1, step: 0.05, value: B0, fmt: (v) => fmt(v, 2), color: '#f6bd16', onInput: (v) => { B0 = v; rnn갱신(); } });
    const b재생 = button('▶ 시간 흐르게 하기', () => { 보임 = 0; if (재생) 재생(); 재생 = loop((dt) => { 보임 += dt * 8; if (보임 >= 40) { 보임 = 40; rnn그림.redraw(); return false; } rnn그림.redraw(); }); }, { kind: 'pink' });
    const 계기2 = readouts([{ key: 't', label: '지금 시각 t', color: 색.sky }, { key: 'h', labelTex: 'h_t', label: '(기억 상태)', color: 색.mint }, { key: 'half', label: '기억이 반으로 줄기까지', color: 색.pink }]);
    const rnn칸 = h('div');
    const rnn입력 = () => Array.from({ length: 40 }, (_, t) => (입력종류 === 'pulse' ? (t === 3 ? 1 : 0) : 입력종류 === 'step' ? (t >= 10 ? 1 : 0) : Math.sin((2 * Math.PI * t) / 12)));

    /* ───── 예측 ───── */
    let 방법 = 'ar', 차수 = 12, 이평 = 3;
    const s방법 = segmented({ label: '예측 방법', options: [{ value: 'naive', label: '직전 값 그대로' }, { value: 'ma', label: '최근 평균' }, { value: 'seasonal', label: '지난 주기 값' }, { value: 'ar', label: '🧠 AR(스스로 배운 식)' }], value: 방법, onChange: (v) => { 방법 = v; 예측갱신(); } });
    const s차수 = slider({ label: 'AR 이 보는 과거 개수 p', min: 1, max: 24, step: 1, value: 차수, fmt: (v) => v + '개', color: '#8b7cf6', onInput: (v) => { 차수 = v; 예측갱신(); } });
    const s이평 = slider({ label: '최근 평균 창', min: 2, max: 12, step: 1, value: 이평, fmt: (v) => v + '개', color: '#4ea8de', onInput: (v) => { 이평 = v; 예측갱신(); } });
    const 계기3 = readouts([{ key: 'cur', label: '고른 방법의 오차(MSE)', color: 색.pink }, { key: 'best', label: '가장 좋은 방법', color: 색.mint }]);
    const 예측칸 = h('div'), 표칸 = h('div');
    const 시험 = 30;

    function 커널만들기() {
      if (커널종류 === 'ma') return Array.from({ length: 창 }, () => 1 / 창);
      if (커널종류 === 'gauss') { const s = 창 / 4, k = Array.from({ length: 창 }, (_, i) => Math.exp(-((i - (창 - 1) / 2) ** 2) / (2 * s * s))), t = k.reduce((a, v) => a + v, 0); return k.map((v) => v / t); }
      if (커널종류 === 'diff') return [-0.5, 0, 0.5];
      return 내커널.slice();
    }
    function 전부() { 만들기(); 원본.redraw(); 필터갱신(); 예측갱신(); }
    function 필터갱신() {
      s창.el.style.display = 커널종류 === 'ma' || 커널종류 === 'gauss' ? '' : 'none';
      s내.forEach((s) => { s.el.style.display = 커널종류 === 'mine' ? '' : 'none'; });
      커널그림.redraw(); 필터그림.redraw();
    }

    root.append(
      say(p('주가, 기온, 심박수처럼 ', b('시간 순서가 있는 데이터'), '를 시계열이라고 해요. 이런 데이터는 보통 ', em('추세(오르내리는 큰 흐름) + 계절(반복 무늬) + 잡음'), '이 섞여 있어요.'),
        p('AI 는 두 가지 도구로 이걸 읽어요. ', b('합성곱(필터)'), ': 가까운 몇 칸을 한꺼번에 보기. ', b('순환 신경망'), ': 지난 정보를 기억 상태에 담아 다음 칸으로 넘기기.')),
      card({ title: '준비: 시계열 만들기', emoji: '🧪', tag: '매개변수 조절' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sT.el, sA.el, sP.el, sN.el, b새잡음), 원본칸)),
      card({ title: '실험실 1: 합성곱 필터 — 창을 밀면서 곱해서 더하기', emoji: '🪟', tag: '직접 해 보기' },
        p('작은 숫자 줄(커널)을 데이터 위에 올리고, 겹치는 칸끼리 곱해 모두 더해요. 이걸 한 칸씩 밀며 반복하는 게 ', b('1차원 합성곱'), '이에요. 커널을 바꾸면 하는 일도 바뀌어요!'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s커널.el, s창.el, ...s내.map((s) => s.el), s위치.el), 계기1.el, 커널칸, 필터칸)),
      note('idea', p('이동 평균은 ', b('잡음을 줄이는 필터'), '(칸이 많을수록 더 매끈하지만 반응이 느려져요). 변화량 커널 [−½, 0, ½] 은 「기울기 감지기」라 계절 무늬의 오르내림을 뽑아내요. 신경망은 이 커널의 숫자를 ', em('데이터로 스스로 배워요'), ' — 그게 합성곱 신경망(CNN)이에요(6단원 이미지의 1차원 버전!).')),
      formula({ title: '수식 해부: 1차원 합성곱',
        tex: String.raw`\textcolor{#ff6f91}{y_t} = \sum_{j=0}^{m-1} \textcolor{#4ea8de}{k_j}\;\textcolor{#2ec4a0}{x_{\,t+j-\lfloor m/2\rfloor}}`,
        read: 'y 아래 t 는, j 가 0 부터 m−1 까지, 커널 k_j 곱하기 데이터 x_(t 주변) 를 모두 더한 것.',
        legend: [
          { sym: 'x', color: '#2ec4a0', text: '입력 시계열 — 위치 t 주변 m 칸을 본다' },
          { sym: 'k_j', color: '#4ea8de', text: '커널(필터)의 j 번째 숫자 — 어느 칸을 얼마나 중요하게 볼지. 학습으로 정해진다' },
          { sym: 'y_t', color: '#ff6f91', text: '출력의 t 번째 값 — 창 안의 곱을 모두 더한 것' },
          { sym: 'm', color: '#3a3550', text: '커널 길이(창 크기)' },
        ],
        note: '이동 평균은 k_j = 1/m 인 특별한 경우예요. 같은 커널을 모든 위치에 재사용하니 숫자(매개변수)가 m 개뿐이라 가벼워요.' }),
      card({ title: '실험실 2: 순환 신경망(RNN) — 기억이 있는 계산', emoji: '🧠', tag: '애니메이션' },
        p('입력이 한 번만 들어왔다가 사라져도, 기억 상태 h 가 그 흔적을 다음 칸으로 넘겨요. ', b('w'), ' 가 클수록 오래 기억하고, 0 이면 바로 잊어요. 「시간 흐르게 하기」를 눌러 보세요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s입력.el, sW.el, sU.el, sB.el, b재생), 계기2.el, rnn칸)),
      formula({ title: '수식 해부: 단순 RNN 한 칸',
        tex: String.raw`\textcolor{#2ec4a0}{h_t} = \tanh\!\big(\textcolor{#4ea8de}{w}\,\textcolor{#2ec4a0}{h_{t-1}} + \textcolor{#ff6f91}{u}\,x_t + \textcolor{#f6bd16}{b}\big)`,
        read: '시각 t 의 기억 h 는, 이전 기억에 w 를 곱한 것과 지금 입력에 u 를 곱한 것, 편향 b 를 더해서 하이퍼볼릭 탄젠트에 넣은 값.',
        legend: [
          { sym: 'h_{t-1}', color: '#2ec4a0', text: '어제의 기억 — 되먹임(순환)이 바로 이 항' },
          { sym: 'w', color: '#4ea8de', text: '기억 가중치 — |w|<1 이면 흔적이 w^k 배로 줄어든다(잊음). |w|>1 이면 커져서 tanh 가 막아 준다' },
          { sym: 'u,\\ x_t', color: '#ff6f91', text: '새 입력과 그 가중치' },
          { sym: '\\tanh', color: '#3a3550', text: '값을 −1~1 안으로 눌러 주는 활성화 함수(5단원)' },
        ],
        note: '입력 한 번(펄스) 뒤 흔적은 대략 h ≈ wᵏ 로 줄어요. w=0.8 이면 3칸 뒤 약 절반(0.8³≈0.51). 이게 「기억의 반감기」예요. 계기판의 값과 비교해 보세요.' }),
      deeper('🚪 LSTM 은 왜 만들어졌을까? — 오래 기억하는 법',
        p('위의 단순 RNN 은 |w|<1 이라 먼 과거의 영향이 ', b('지수적으로 사라져요'), '(기울기 소실). 문장이나 시계열이 길수록 앞부분을 못 써요.'),
        p('LSTM 은 기억을 지울지·쓸지·꺼낼지를 정하는 ', b('문(gate)'), ' 세 개를 둬요. 문은 0~1 사이 값(시그모이드)으로 「얼마나 통과시킬까」를 정해요.'),
        h('div', { style: { overflowX: 'auto' } }, [String.raw`f_t=\sigma(W_f[h_{t-1},x_t]+b_f)\ \ (\text{잊기 문})`, String.raw`i_t=\sigma(W_i[h_{t-1},x_t]+b_i)\ \ (\text{쓰기 문})`, String.raw`c_t=f_t\odot c_{t-1}+i_t\odot\tilde c_t\ \ (\text{장기 기억})`, String.raw`h_t=o_t\odot\tanh(c_t)\ \ (\text{내보내기})`].map((t) => h('div', { style: { margin: '4px 0' } }, tex(t)))),
        p('장기 기억 c 는 「덧셈」으로 이어져서 먼 과거의 신호가 잘 살아남아요. 요즘은 트랜스포머(앞 레슨)가 긴 글에서 더 잘해서 많이 쓰지만, 시계열·센서 데이터에서는 아직도 LSTM·GRU 가 현역이에요.')),
      card({ title: '실험실 3: 다음 값 맞히기', emoji: '🔮', tag: '예측' },
        p('마지막 30칸을 가려 놓고, 그 앞 데이터로 ', b('바로 다음 값'), '을 하나씩 예측해요(분홍). 실제 값(회색)과 얼마나 다른지 오차(MSE)로 견줘요. 「🧠 AR」은 과거 p 개의 값에 곱할 숫자를 데이터에서 스스로 배운 식이에요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s방법.el, s차수.el, s이평.el), 계기3.el, 예측칸, 표칸)),
      note('try', p('계절 진폭을 크게, 잡음을 작게 하고 「지난 주기 값」을 골라 보세요 — 반복이 뚜렷하면 이 단순한 방법이 꽤 잘 맞아요. 잡음을 키우면 어떤 방법이 먼저 무너질까요?')),
      quiz('u8-timeseries', [
        { q: '이동 평균 필터의 창 크기를 키우면?', options: ['더 매끈해지지만 변화에 늦게 반응한다', '더 들쭉날쭉해진다', '데이터 길이가 줄어든다', '아무 변화 없다'], answer: 0, explain: '더 많은 칸을 평균하니 잡음은 줄고, 갑작스런 변화는 흐려져요.' },
        { q: 'RNN 에서 입력이 한 번만 들어온 뒤의 기억 h 가 거의 w^k 로 줄어든다. w = 0.5 라면 3칸 뒤 기억은 대략?', options: ['약 0.125 배', '약 0.5 배', '약 1.5 배', '변하지 않는다'], answer: 0, explain: '0.5³ = 0.125. 그래서 |w| 가 작으면 금방 잊어요.' },
        { q: '1차원 합성곱에서 「학습」으로 정해지는 것은?', options: ['커널 k 의 숫자들', '입력 데이터 x', '시계열 길이', '창을 미는 방향'], answer: 0, explain: '커널의 숫자가 CNN 의 매개변수이고, 경사하강법으로 배워요.' },
      ]),
    );

    // 그림들
    const 원본 = plot(원본칸, { height: 240, xmin: 0, xmax: 119, ymin: 0, ymax: 20, xlabel: '시간 t', ylabel: '값' });
    원본.render = () => { 원본.setRange({ xmin: 0, xmax: 119, ymin: Math.min(...x) - 1, ymax: Math.max(...x) + 1 }); 원본.clear(); 원본.axes(); 원본.line(x.map((_, i) => i), x, { color: 색.sky, width: 2.5 }); };
    const 커널그림 = plot(커널칸, { height: 150, xmin: -0.5, xmax: 5, ymin: -1, ymax: 1, pad: { l: 40, r: 14, t: 18, b: 24 } });
    커널그림.render = () => {
      const k = 커널만들기(), m = k.length, 최대 = Math.max(0.1, ...k.map(Math.abs));
      커널그림.setRange({ xmin: -0.5, xmax: m - 0.5, ymin: Math.min(0, ...k) * 1.2 - 0.02, ymax: 최대 * 1.25 });
      커널그림.clear(); 커널그림.axes({ xticks: false });
      커널그림.bars(k.map((_, i) => i), k, 0.8, { colors: k.map((v) => (v >= 0 ? 색.sky : 색.coral)) });
      커널그림.text(m / 2 - 0.5, 커널그림.invY(10), `커널 = ${m}개의 숫자 (합 ${fmt(k.reduce((a, v) => a + v, 0), 2)})`, { size: 13, color: '#7c7491' });
    };
    const 필터그림 = plot(필터칸, { height: 260, xmin: 0, xmax: 119, ymin: 0, ymax: 20, xlabel: '시간 t' });
    필터그림.render = () => {
      const k = 커널만들기(), y = conv1d(x, k), m = k.length, hf = Math.floor(m / 2);
      const 모두 = [...x, ...y]; 필터그림.setRange({ xmin: 0, xmax: 119, ymin: Math.min(...모두) - 0.5, ymax: Math.max(...모두) + 0.5 });
      필터그림.clear(); 필터그림.axes();
      const a = 위치 - hf, z = 위치 - hf + m - 1;
      필터그림.rect(a - 0.5, 필터그림.o.ymin, m, 필터그림.o.ymax - 필터그림.o.ymin, { fill: '#f6bd16', alpha: 0.22 });
      필터그림.line(x.map((_, i) => i), x, { color: '#b9b1cf', width: 2 });
      필터그림.line(y.map((_, i) => i), y, { color: 색.pink, width: 3.2 });
      필터그림.points([[위치, y[위치]]], { color: 색.pink, r: 7 });
      필터그림.text(필터그림.invX(필터그림.W * 0.17), 필터그림.invY(18), '회색: 원본   분홍: 필터를 통과한 결과', { size: 12, color: '#7c7491', align: 'left' });
      let s = 0; const 항 = []; for (let j = 0; j < m; j++) { const i = Math.min(x.length - 1, Math.max(0, 위치 + j - hf)); s += k[j] * x[i]; if (m <= 5) 항.push(`${fmt(k[j], 2)}×${fmt(x[i], 1)}`); }
      계기1.set('calc', m <= 5 ? `${항.join(' + ')} = ${fmt(s, 2)}` : `${m}칸의 곱을 모두 더함 = ${fmt(s, 2)}`);
      const 변 = (a2) => { const mm = mean(a2), v = a2.reduce((t, q) => t + (q - mm) ** 2, 0) / a2.length; return Math.sqrt(v); };
      const 잔차 = x.map((v, i) => v - movingAverage2(x, i)); const 잔차y = y.map((v, i) => v - movingAverage2(y, i));
      계기1.set('noise', `${fmt(변(잔차), 2)} → ${fmt(변(잔차y), 2)}`);
    };
    // 들쭉날쭉 정도: 바로 이웃 평균과의 차이의 표준편차
    function movingAverage2(a, i) { const l = a[Math.max(0, i - 1)], r = a[Math.min(a.length - 1, i + 1)]; return (l + r) / 2; }

    const rnn그림 = plot(rnn칸, { height: 300, xmin: 0, xmax: 39, ymin: -1.1, ymax: 1.3, xlabel: '시간 t', ylabel: 'h' });
    rnn그림.render = () => {
      const xs = rnn입력(), hs = rnnRun(xs, W, U, B0), n = Math.min(40, Math.floor(보임) + 1);
      rnn그림.clear(); rnn그림.axes();
      rnn그림.bars(xs.map((_, i) => i).slice(0, n), xs.slice(0, n), 0.5, { color: '#d9d2ea' });
      if (입력종류 === 'pulse' && Math.abs(W) < 1 && n > 3) { const 곡 = (t) => (t >= 3 ? hs[3] * Math.abs(W) ** (t - 3) * (W < 0 && (t - 3) % 2 ? -1 : 1) : NaN); rnn그림.fn(곡, { from: 3, to: n - 1, color: '#f6bd16', width: 2, dash: [6, 5], n: 80 }); }
      rnn그림.line(hs.map((_, i) => i).slice(0, n), hs.slice(0, n), { color: 색.mint, width: 3.5 });
      rnn그림.points(hs.map((v, i) => [i, v]).slice(0, n), { color: 색.mint, r: 3.5, stroke: false });
      const t = n - 1; 계기2.set('t', String(t)); 계기2.set('h', fmt(hs[t], 3));
      계기2.set('half', Math.abs(W) < 1 && W !== 0 ? fmt(Math.log(0.5) / Math.log(Math.abs(W)), 1) + '칸' : Math.abs(W) === 0 ? '바로 잊음' : '줄지 않음');
      rnn그림.text(rnn그림.invX(rnn그림.W * 0.5), rnn그림.invY(22), '회색 막대 = 입력 x   초록 선 = 기억 h' + (입력종류 === 'pulse' ? '   노랑 점선 = h·|w|ᵏ' : ''), { size: 12, color: '#7c7491' });
    };
    function rnn갱신() { 보임 = 40; rnn그림.redraw(); }

    const 예측그림 = plot(예측칸, { height: 260, xmin: 60, xmax: 119, ymin: 0, ymax: 20, xlabel: '시간 t' });
    function 예측모음() {
      const n = x.length, 시작 = n - 시험, coef = arFit(x.slice(0, 시작), 차수), 결과 = {};
      const 실제 = x.slice(시작);
      for (const m of ['naive', 'ma', 'seasonal', 'ar']) {
        const 예 = []; for (let t = 시작; t < n; t++) 예.push(forecastOne(x, t, { method: m, period: 주기, w: 이평, coef }));
        결과[m] = { 예, 오차: mse(예, 실제) };
      }
      return { 결과, 시작, 실제 };
    }
    const 이름표 = { naive: '직전 값 그대로', ma: '최근 평균', seasonal: '지난 주기 값', ar: 'AR(스스로 배운 식)' };
    function 예측갱신() {
      s차수.el.style.display = 방법 === 'ar' ? '' : 'none'; s이평.el.style.display = 방법 === 'ma' ? '' : 'none';
      const { 결과 } = 예측모음();
      const 정렬 = Object.entries(결과).sort((a, c) => a[1].오차 - c[1].오차);
      계기3.set('cur', fmt(결과[방법].오차, 2)); 계기3.set('best', 이름표[정렬[0][0]]);
      fill(표칸, h('table', { style: { borderCollapse: 'collapse', margin: '10px auto 0', fontSize: '13px' } }, 정렬.map(([k, v], i) => h('tr', { style: { background: k === 방법 ? '#fff0f4' : 'transparent' } }, h('td', { style: { padding: '3px 12px' } }, (i + 1) + '위'), h('td', { style: { padding: '3px 12px', fontWeight: 700 } }, 이름표[k]), h('td', { style: { padding: '3px 12px' } }, 'MSE ' + fmt(v.오차, 2))))));
      예측그림.redraw();
    }
    예측그림.render = () => {
      const { 결과, 시작, 실제 } = 예측모음();
      const 보일 = x.slice(60); 예측그림.setRange({ xmin: 60, xmax: 119, ymin: Math.min(...보일) - 1, ymax: Math.max(...보일) + 1 });
      예측그림.clear(); 예측그림.axes();
      예측그림.rect(시작 - 0.5, 예측그림.o.ymin, 시험, 예측그림.o.ymax - 예측그림.o.ymin, { fill: '#e9f3fb', alpha: 0.6 });
      예측그림.line(x.map((_, i) => i), x, { color: '#9b94b5', width: 2.5 });
      예측그림.line(실제.map((_, i) => 시작 + i), 결과[방법].예, { color: 색.pink, width: 3 });
      예측그림.points(결과[방법].예.map((v, i) => [시작 + i, v]), { color: 색.pink, r: 3, stroke: false });
      예측그림.text(시작 + 시험 / 2, 예측그림.invY(14), '← 가려 놓고 예측한 구간(파란 배경) →', { size: 12, color: '#4a86b3' });
    };
    만들기(); 원본.redraw(); 필터갱신(); 예측갱신(); rnn갱신();
  },
};

