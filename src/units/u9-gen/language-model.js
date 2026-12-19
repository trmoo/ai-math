/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 9-3 확률적 언어 모델 — 글자 n-그램으로 「다음 글자의 확률」을 세고, 온도를 바꿔 가며 글을 한 글자씩 지어 낸다. (LLM 의 아주 작은 조상)
import { h, p, b, em, say, card, lab, slider, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { 색 } from '../../lib/plot.js';
import { fmt, rng } from '../../lib/math.js';
import { buildNgram, nextProbs, entropy, sampleProbs } from './calc.js';

// 직접 쓴 짧은 글(훈련 데이터)
const 훈련글 = `비가 오는 날에는 우산을 챙겨요. 우산을 쓰고 학교에 가요. 학교에 가면 친구를 만나요. 친구와 함께 점심을 먹어요. 점심을 먹고 운동장에서 놀아요. 비가 그치면 하늘에 무지개가 떠요. 무지개를 보면 기분이 좋아져요. 기분이 좋으면 노래를 불러요. 노래를 부르며 집에 가요. 집에 가면 가족이 기다려요. 가족과 함께 저녁을 먹어요. 저녁을 먹고 책을 읽어요. 책을 읽으면 하루가 끝나요.`;
const 보기 = (c) => (c === ' ' ? '␣' : c);

export default {
  id: 'language-model', title: '확률적 언어 모델', emoji: '💬',
  summary: '「다음에 올 글자의 확률」을 세어서 글을 지어 내요. ChatGPT 같은 거대 언어 모델도 같은 일을 훨씬 크게 해요.',
  render(root) {
    let n = 2, T = 1.0, 글 = '비가 ', 마지막 = null, 마지막확률 = null;
    const 상자 = h('textarea', { rows: 6, style: { width: '100%', font: 'inherit', fontSize: '14px', padding: '10px', borderRadius: '12px', border: '2px solid #e6dcf7', background: '#fffdf8', boxSizing: 'border-box' } });
    상자.value = 훈련글;
    let 모델 = {};
    const 다시세기 = () => { for (const k of [1, 2, 3, 4]) 모델[k] = buildNgram(상자.value, k); 갱신(); };
    상자.addEventListener('input', 다시세기);
    const sN = slider({ label: 'n-그램 (몇 글자를 보고 다음을 정할까?)', min: 1, max: 3, step: 1, value: n, fmt: (v) => ({ 1: '1 (앞을 안 봄)', 2: '2 (앞 1글자)', 3: '3 (앞 2글자)' }[v]), color: '#8b7cf6', onInput: (v) => { n = v; 갱신(); } });
    const sT = slider({ label: '온도 T (낮을수록 안전·반복, 높을수록 엉뚱)', min: 0.1, max: 3, step: 0.05, value: T, fmt: (v) => fmt(v, 2), color: '#ff8a5c', onInput: (v) => { T = v; 갱신(); } });
    const 시작 = h('input', { type: 'text', style: { font: 'inherit', padding: '6px 10px', borderRadius: '10px', border: '2px solid #e6dcf7', width: '120px' } });
    시작.value = '비가 ';
    const 계기 = readouts([{ key: 'ctx', label: '지금 문맥(마지막 n−1 글자)', color: 색.sky }, { key: 'seen', label: '훈련 글에서 이 문맥을 본 횟수', color: 색.mint }, { key: 'ent', label: '다음 글자의 불확실성(엔트로피)', color: 색.pink }, { key: 'size', label: '외운 규칙 수', color: 색.lilac }]);
    const 출력 = h('div', { style: { fontSize: '19px', lineHeight: '1.8', padding: '12px 14px', background: '#fff8ee', borderRadius: '14px', minHeight: '60px', wordBreak: 'break-all', border: '2px dashed #f6d9a8' } });
    const 막대칸 = h('div'), 비교칸 = h('div');

    function 현재() { const r = nextProbs(모델[n], n, 글, T); return r; }
    function 한글자(rr) {
      const r = 현재(); if (!r.probs.length) { 글 += '.'; return; }
      const ch = sampleProbs(r.probs, rr); 글 += ch; 마지막 = ch; 마지막확률 = r.probs.find((x) => x.ch === ch).p;
    }
    function 갱신() {
      const r = 현재(), ctx = [...글].slice(Math.max(0, [...글].length - (n - 1))).join('');
      계기.set('ctx', n === 1 ? '(없음)' : `「${[...ctx].map(보기).join('')}」`); 계기.set('seen', r.count + '번' + (r.used < n - 1 ? ` (문맥이 낯설어 ${r.used}글자로 줄여 찾음)` : '')); 계기.set('ent', fmt(entropy(r.probs), 2) + ' 비트'); 계기.set('size', [...모델[n].values()].reduce((s, m) => s + m.size, 0) + '개');
      fill(출력, [...글].slice(0, -1).join(''), [...글].length ? h('span', { style: { background: '#ffd9e2', borderRadius: '6px', padding: '0 3px', fontWeight: 700 } }, [...글].slice(-1)[0]) : '', h('span', { style: { color: '#c9c2dd' } }, '▍'));
      const top = r.probs.slice(0, 8);
      fill(막대칸, top.length ? top.map((x, i) => h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', margin: '3px 0' } },
        h('span', { style: { width: '34px', textAlign: 'center', fontSize: '17px', fontWeight: 800, background: i === 0 ? '#ffe9a8' : '#f3edff', borderRadius: '8px', padding: '1px 0' } }, 보기(x.ch)),
        h('div', { style: { flex: 1, height: '16px', background: '#f1ecfa', borderRadius: '8px', overflow: 'hidden' } }, h('div', { style: { width: x.p * 100 + '%', height: '100%', background: i === 0 ? '#ff8a5c' : '#4ea8de', borderRadius: '8px', transition: 'width .2s' } })),
        h('span', { style: { width: '84px', fontSize: '12px', textAlign: 'right' } }, `${fmt(x.p * 100, 1)}%  (${x.c}번)`))) : p('이 문맥 뒤에 나온 글자가 훈련 글에 없어요.'),
      r.probs.length > 8 ? h('div', { style: { fontSize: '12px', color: '#7c7491' } }, `…외 ${r.probs.length - 8}가지`) : null);
    }
    function 처음() { 글 = 시작.value || '비가 '; 마지막 = null; 갱신(); }
    function 비교() {
      const rows = [1, 2, 3].map((k) => { const rr = rng((Date.now() + k * 7) % 100000); let s = [...(시작.value || '비가 ')]; for (let i = 0; i < 40; i++) { const r = nextProbs(모델[k], k, s.join(''), T); if (!r.probs.length) break; s.push(sampleProbs(r.probs, rr)); } return [k, s.join('')]; });
      fill(비교칸, rows.map(([k, s]) => h('div', { style: { margin: '6px 0', padding: '8px 12px', borderRadius: '12px', background: '#f7f2ff', fontSize: '15px' } }, h('b', { style: { color: ['#ff6f91', '#2ec4a0', '#4ea8de'][k - 1] } }, `${k}-그램 · `), s)));
    }

    root.append(
      say(p('휴대폰 자판에서 「안녕」 다음에 「하세요」를 추천해 주죠? 그게 ', b('언어 모델'), '이에요. 앞에 나온 글을 보고 ', em('다음에 올 글자(낱말)의 확률'), '을 알려 주는 모델이에요.'),
        p('가장 쉬운 방법은 ', b('세어 보기'), ': 훈련 글에서 「비가 」 다음에 무슨 글자가 몇 번 나왔는지 세고, 그 비율을 확률로 쓰는 거예요. 이걸 ', b('n-그램'), '이라고 해요.')),
      card({ title: '실험실: 글 지어 내기', emoji: '✍️', tag: '직접 해 보기' },
        p('아래는 내가 쓴 훈련 글이에요(바꿔도 돼요!). 모델은 이 글에서만 배워요. n 과 온도를 바꾸며 「한 글자 더」를 눌러 보세요.'),
        상자,
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '10px' } }, sN.el, sT.el, h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } }, '시작 글자:', 시작, button('↺ 처음부터', 처음, { kind: 'ghost' })),
          h('div', { class: 'btn-row' }, button('➕ 한 글자 더', () => { 한글자(rng(Date.now() % 100000)); 갱신(); }, { kind: 'primary' }), button('⏩ 20글자', () => { const rr = rng(Date.now() % 100000); for (let i = 0; i < 20; i++) 한글자(rr); 갱신(); }, { kind: 'pink' }))), 계기.el,
          h('div', {}, h('div', { style: { fontWeight: 700, margin: '4px 0' } }, '지금까지 지은 글'), 출력, h('div', { style: { fontWeight: 700, margin: '14px 0 4px' } }, '다음 글자의 확률(온도 T 적용)'), 막대칸))),
      note('idea', p('n=1 은 앞을 안 보고 글자 빈도로만 뽑아서 ', b('엉터리 글'), '이 나와요. n=2, 3 으로 올리면 훈련 글 문장 조각이 그대로 나올 만큼 그럴듯해져요 — 대신 ', em('훈련 글을 외운 것'), '에 가까워요. 온도를 낮추면 거의 항상 가장 확률 높은 글자를 골라 똑같은 말을 반복해요.')),
      card({ title: '한눈에 비교: n 이 다르면 어떤 글이?', emoji: '🔬', tag: '비교' },
        p('같은 시작과 온도로 1, 2, 3-그램이 각각 40글자를 지어 내요. 누를 때마다 달라져요.'), button('🎲 세 모델에게 글짓기 시키기', 비교, { kind: 'mint' }), 비교칸),
      formula({ title: '수식 해부: 자기회귀 언어 모델과 n-그램, 온도',
        tex: String.raw`\textcolor{#4ea8de}{P(x_1,\dots,x_T)} = \prod_{t=1}^{T} P\big(x_t \mid x_1,\dots,x_{t-1}\big) \;\approx\; \prod_{t} P\big(x_t \mid \textcolor{#8b7cf6}{x_{t-n+1},\dots,x_{t-1}}\big),\qquad \hat P(x\mid c)=\frac{\textcolor{#2ec4a0}{\mathrm{count}(c,x)}}{\mathrm{count}(c)},\qquad P_{\textcolor{#ff8a5c}{T}}(x)\propto \hat P(x)^{1/\textcolor{#ff8a5c}{T}}`,
        read: '문장 전체의 확률은, 앞 글자들이 주어졌을 때 다음 글자의 확률을 차례로 곱한 것. n-그램은 앞 n−1 글자만 본다. 확률은 세어서 구하고, 온도 T 는 확률을 1/T 제곱해 다시 맞춘다.',
        legend: [
          { sym: 'P(x_t\\mid x_{<t})', color: '#4ea8de', text: '자기회귀(autoregressive) — 앞 글에 이어 다음 글자의 확률. 한 글자씩 뽑아 붙이는 것을 반복하면 글이 된다' },
          { sym: 'x_{t-n+1},\\dots,x_{t-1}', color: '#8b7cf6', text: '문맥 — n-그램은 바로 앞 n−1 글자만 본다(기억이 짧다). 큰 언어 모델은 수천~수만 토큰을 본다' },
          { sym: '\\mathrm{count}(c,x)', color: '#2ec4a0', text: '문맥 c 바로 뒤에 글자 x 가 나온 횟수 — 이것이 「최대 가능도 추정」(앞 레슨)의 답!' },
          { sym: 'T', color: '#ff8a5c', text: '온도 — T→0: 가장 높은 확률만(결정론에 가까움), T=1: 원래 확률, T 크게: 평평해져 아무 글자나' },
        ],
        note: '앞 레슨의 MLE 와 연결돼요: 「범주형 분포의 최대 가능도 추정값 = 센 비율」이에요. n-그램의 확률표는 훈련 글에 대한 MLE 예요. 그래서 훈련 글에 없던 문맥은 모르는 거예요(백오프로 문맥을 줄여 대처).' }),
      deeper('n-그램의 한계와 거대 언어 모델(LLM)',
        p('n 을 키우면 문맥을 더 보지만, 가능한 문맥의 개수가 ', b('기하급수적으로'), ' 늘어서(낱말 1만 개, n=5 면 10²⁰ 가지) 훈련 글에서 대부분 한 번도 못 봐요. 이 「차원의 저주」가 n-그램의 벽이에요.'),
        p('LLM 은 같은 식 P(xₜ | x₁…xₜ₋₁)을 쓰지만, 확률을 「세어서」가 아니라 ', b('신경망(트랜스포머)으로 계산'), '해요. 낱말을 임베딩 벡터로 바꾸고(7단원), 어텐션으로 앞 전체를 훑고, 마지막에 소프트맥스(5단원)로 다음 토큰의 확률 분포를 내놔요. 훈련은 글 더미에서 「다음 토큰 맞히기」의 로그 가능도를 키우는 것 — 정확히 앞 레슨의 최대 가능도 추정이에요.'),
        p('온도도 똑같이 써요. 사실을 묻는 질문은 T 를 낮게, 시 쓰기는 T 를 높게 하곤 해요. 단, T 가 높을수록 그럴듯하지만 틀린 말(환각)이 나올 위험도 커져요.')),
      quiz('u9-lm', [
        { q: '2-그램 모델이 「다음 글자의 확률」을 구하는 방법은?', options: ['앞 한 글자 뒤에 각 글자가 나온 횟수를 센 비율', '문장 전체를 사전에서 찾는다', '무작위로 고른다', '글자 모양을 비교한다'], answer: 0, explain: 'P(x|앞 글자) = (앞 글자와 x 가 이어진 횟수) / (앞 글자가 나온 횟수).' },
        { q: '온도 T 를 아주 낮게(0.1) 하면 생성되는 글의 특징은?', options: ['가장 확률 높은 글자만 골라 안전하지만 반복적', '매번 완전히 다른 엉뚱한 글', '글이 나오지 않는다', '글자가 거꾸로 나온다'], answer: 0, explain: 'T 가 작으면 1등 확률이 거의 100% 로 커져요.' },
        { q: 'n-그램에서 n 을 키울 때 생기는 문제는?', options: ['훈련 글에서 한 번도 못 본 문맥이 많아진다', '확률의 합이 1 보다 커진다', '계산이 불가능한 수식이 된다', '글자가 줄어든다'], answer: 0, explain: '가능한 문맥이 기하급수적으로 늘어서 대부분 데이터에 없어요.' },
      ]),
    );

    다시세기(); 비교(); 처음();
  },
};
