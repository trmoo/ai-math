/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 9-6 적대적 생성 신경망(GAN) — 위조범 G 와 감별사 D 가 서로 겨루며 크는 모습을 1차원에서 실제로 훈련한다.
import { h, p, b, em, say, card, lab, slider, toggle, button, readouts, formula, quiz, note, deeper } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt, rng, normalPdf, mean, std } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { ganInit, ganD, sampleReal, ganStep } from './calc.js';
import { histogram } from '../u8-nlp/calc.js';

export default {
  id: 'gan', title: '적대적 생성 신경망(GAN)', emoji: '🎭',
  summary: '위조지폐범(생성자)과 경찰(감별사)이 서로 속고 속이며 함께 실력이 올라요. 진짜 데이터와 똑 닮은 가짜가 나오게!',
  render(root) {
    const cfg = { muR: 4, sigR: 1.2, bimodal: false, lrD: 0.05, lrG: 0.15, kD: 1, batch: 128 };
    let st = ganInit(), r = rng(77), 실 = [], 가짜 = [], 단계 = 0, 손실 = { D: 0, G: 0 }, 기록 = [], 재생 = null, 속도 = 5;
    const sMu = slider({ labelTex: '\\mu_R', label: '진짜 데이터의 평균', min: 0, max: 8, step: 0.1, value: cfg.muR, fmt: (v) => fmt(v, 1), color: '#4ea8de', onInput: (v) => { cfg.muR = v; 새진짜(); } });
    const sSg = slider({ labelTex: '\\sigma_R', label: '진짜 데이터의 퍼짐', min: 0.4, max: 2.2, step: 0.05, value: cfg.sigR, fmt: (v) => fmt(v, 2), color: '#2ec4a0', onInput: (v) => { cfg.sigR = v; 새진짜(); } });
    const t쌍봉 = toggle({ label: '진짜 데이터를 봉우리 두 개로 (모드 붕괴 실험)', value: false, onChange: (v) => { cfg.bimodal = v; 새진짜(); } });
    const sLd = slider({ label: '감별사 학습률', min: 0.005, max: 0.2, step: 0.005, value: cfg.lrD, fmt: (v) => fmt(v, 3), color: '#ff6f91', onInput: (v) => { cfg.lrD = v; } });
    const sLg = slider({ label: '위조범 학습률', min: 0.01, max: 0.5, step: 0.01, value: cfg.lrG, fmt: (v) => fmt(v, 2), color: '#8b7cf6', onInput: (v) => { cfg.lrG = v; } });
    const sK = slider({ label: '위조범 1번당 감별사 연습 횟수 k', min: 1, max: 5, step: 1, value: cfg.kD, fmt: (v) => v + '번', color: '#f6bd16', onInput: (v) => { cfg.kD = v; } });
    const s속도 = slider({ label: '재생 속도', min: 1, max: 20, step: 1, value: 속도, fmt: (v) => v + '걸음/프레임', color: '#ff8a5c', onInput: (v) => { 속도 = v; } });
    const 계기 = readouts([{ key: 'step', label: '훈련 걸음', color: 색.sky }, { key: 'G', labelTex: 'G(z)=az+b', label: '(위조범의 식)', color: 색.pink }, { key: 'mean', label: '가짜 평균 / 진짜 평균', color: 색.mint }, { key: 'std', label: '가짜 퍼짐 / 진짜 퍼짐', color: 색.lilac }, { key: 'lD', labelTex: 'L_D', label: '(감별사 손실)', color: 색.coral }, { key: 'lG', labelTex: 'L_G', label: '(위조범 손실)', color: 색.grape }]);
    const 칸분포 = h('div'), 칸손실 = h('div');
    const b재생 = button('▶ 훈련 시작', () => {
      if (재생) { 재생(); 재생 = null; b재생.textContent = '▶ 훈련 시작'; return; }
      b재생.textContent = '⏸ 멈추기'; 재생 = loop(() => { for (let i = 0; i < 속도; i++) 한걸음(); 표본(); 갱신(); });
    }, { kind: 'primary' });
    const b한 = button('➡ 한 걸음', () => { 한걸음(); 표본(); 갱신(); }, { kind: 'ghost' });
    const b리셋 = button('↺ 처음부터', () => { if (재생) { 재생(); 재생 = null; b재생.textContent = '▶ 훈련 시작'; } st = ganInit(); r = rng(77); 단계 = 0; 기록 = []; 표본(); 갱신(); }, { kind: 'ghost' });

    function 새진짜() { 실 = Array.from({ length: 1500 }, () => sampleReal(cfg, r)); 갱신(); }
    function 표본() { 가짜 = Array.from({ length: 1500 }, () => st.a * r.normal() + st.b); }
    function 한걸음() {
      const g = ganStep(st, cfg, r); 단계++; 손실 = { D: g.lossD, G: g.lossG };
      if (단계 % 10 === 0) { 기록.push([단계, g.lossD, g.lossG]); if (기록.length > 300) 기록.shift(); }
    }
    function 갱신() {
      계기.set('step', String(단계)); 계기.set('G', `x = ${fmt(st.a, 2)}·z + ${fmt(st.b, 2)}`);
      계기.set('mean', `${fmt(mean(가짜), 2)} / ${fmt(mean(실), 2)}`); 계기.set('std', `${fmt(std(가짜), 2)} / ${fmt(std(실), 2)}`); 계기.set('lD', fmt(손실.D, 3)); 계기.set('lG', fmt(손실.G, 3));
      분포.redraw(); 손실그림.redraw();
    }

    root.append(
      say(p(b('GAN'), '은 두 인공신경망의 게임이에요. ', b('위조범 G'), '는 무작위 숫자 z 를 받아 가짜 데이터를 만들고, ', b('감별사 D'), '는 어떤 값이 진짜일 확률을 말해요. 위조범은 감별사를 속이려, 감별사는 속지 않으려 애쓰며 ', em('둘이 함께'), ' 좋아져요.'),
        p('여기서는 아주 작은 GAN 을 ', b('실제로 훈련'), '해요: 위조범은 x = a·z + b (직선), 감별사는 D(x) = σ(w₂x² + w₁x + c) (포물선을 시그모이드에 통과). 진짜 데이터는 정규 분포예요.')),
      card({ title: '실험실: 위조범과 감별사의 대결', emoji: '🥊', tag: '진짜 훈련' },
        p('「훈련 시작」을 누르면 두 명이 번갈아 학습해요. 하늘색이 ', b('진짜'), ', 분홍이 ', b('가짜'), ' 분포이고, 노란 곡선이 감별사 D(x) 예요(진짜일 확률). 처음엔 가짜가 진짜와 멀지만, 점점 다가가 겹쳐요!'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, sMu.el, sSg.el, t쌍봉.el, sLd.el, sLg.el, sK.el, s속도.el, h('div', { class: 'btn-row' }, b재생, b한, b리셋)), 계기.el, 칸분포)),
      card({ title: '손실 곡선', emoji: '📉', tag: '그래프' },
        p('GAN 의 손실은 보통의 모델처럼 「쭉 내려가는」 모양이 아니에요. 한쪽이 좋아지면 다른 쪽이 나빠지며 ', em('출렁이면서'), ' 균형을 찾아가요. 균형에서는 감별사가 진짜/가짜를 찍어서 D≈0.5 에 가까워져요.'), 칸손실),
      note('idea', p('관찰 포인트: ① 가짜의 평균 b 가 진짜 평균을 따라가요. ② 훈련을 오래 해도 약간 흔들려요(GAN 이 어렵다는 증거). ③ 감별사 학습률을 너무 크게 하면 위조범이 따라가지 못해요. ④ 「봉우리 두 개」를 켜면, 위조범은 직선(하나의 종 모양)밖에 못 만들어서 ', b('두 봉우리 사이를 뭉뚱그려'), ' 버려요 — 이것이 ', b('모드 붕괴'), '(다양성을 잃는 문제)와 표현력 부족의 한 모습이에요.')),
      formula({ title: '수식 해부: GAN 의 최소-최대 게임',
        tex: String.raw`\min_{\textcolor{#8b7cf6}{G}}\;\max_{\textcolor{#ff6f91}{D}}\; V(D,G)=\mathbb{E}_{\textcolor{#4ea8de}{x\sim p_{\text{data}}}}\big[\ln \textcolor{#ff6f91}{D(x)}\big]+\mathbb{E}_{\textcolor{#2ec4a0}{z\sim p_z}}\big[\ln\big(1-\textcolor{#ff6f91}{D}(\textcolor{#8b7cf6}{G(z)})\big)\big],\qquad \textcolor{#ff6f91}{D^*(x)}=\frac{p_{\text{data}}(x)}{p_{\text{data}}(x)+p_{G}(x)}`,
        read: '위조범 G 는 최소화, 감별사 D 는 최대화하는 게임. 첫 항은 진짜 데이터를 진짜라 맞히는 로그 확률, 둘째 항은 가짜를 가짜라 맞히는 로그 확률. 최적의 감별사는 진짜 밀도를 (진짜 밀도 + 가짜 밀도)로 나눈 값.',
        legend: [
          { sym: 'D(x)', color: '#ff6f91', text: '감별사 — x 가 진짜일 확률(0~1). 시그모이드(5단원)로 확률로 만든다. 그림의 노란 곡선' },
          { sym: 'G(z)', color: '#8b7cf6', text: '위조범 — 쉬운 무작위 z 를 가짜 데이터로 바꾸는 함수(앞 레슨의 「변수 변환」과 같은 생각!). 여기선 az+b' },
          { sym: 'x\\sim p_{\\text{data}}', color: '#4ea8de', text: '진짜 데이터에서 뽑은 표본(하늘색 분포)' },
          { sym: 'z\\sim p_z', color: '#2ec4a0', text: '위조범에게 주는 무작위 입력 — 여기서는 N(0,1)' },
          { sym: 'D^*', color: '#ff6f91', text: '위조범이 고정일 때 최고의 감별사. 가짜가 진짜와 같아지면(p_G=p_data) D*=1/2 — 더는 못 가려낸다는 뜻' },
        ],
        note: '실제 훈련에서는 위조범의 손실을 −ln D(G(z))(「감별사를 속이면 칭찬」)로 바꿔 써요(비포화 손실). 처음에 감별사가 너무 똑똑해도 위조범이 배울 기울기가 남도록 하려는 요령이에요. 이 레슨의 실험실도 그 방식이에요.' }),
      deeper('GAN 이 어려운 이유와 발전',
        p('두 모델이 동시에 학습하므로 「움직이는 목표」를 쫓는 셈이에요. 한쪽이 너무 강하면 반대쪽이 배울 기울기를 잃고(감별사가 완벽하면 위조범은 방향을 모름), 균형이 깨지면 출렁이거나 같은 모양만 만드는 ', b('모드 붕괴'), '가 생겨요. 학습률·k 를 바꿔 직접 경험해 보세요.'),
        p('이를 고치려고 WGAN(거리 개념 개선)·조건부 GAN(「고양이」 같은 조건을 함께 줌)·StyleGAN(고해상도 얼굴) 등이 나왔어요. 최근에는 안정적인 훈련 덕분에 확산 모델(다음 레슨)이 이미지 생성의 주류가 되었지만, GAN 은 빠른 생성이 필요한 곳에서 여전히 써요.'),
        p('GAN 은 p(x)의 식을 ', b('몰라도'), ' 되는 「암시적 밀도 모델」이에요. 표본만 만들어 낼 수 있고 밀도 값은 계산하지 못해요 — 앞 레슨의 흐름·VAE 와의 차이점이에요.')),
      quiz('u9-gan', [
        { q: 'GAN 에서 감별사 D(x) 의 값이 뜻하는 것은?', options: ['x 가 진짜 데이터일 확률', 'x 의 크기', '위조범의 손실', 'x 가 가짜일 확률'], answer: 0, explain: 'D 는 0~1 사이의 「진짜일 확률」을 내놓아요.' },
        { q: '위조범의 분포가 진짜와 완전히 같아졌을 때 최적 감별사의 출력은?', options: ['어디서나 약 0.5', '어디서나 1', '어디서나 0', '진짜는 1, 가짜는 0'], answer: 0, explain: 'D* = p_data/(p_data+p_G) 에서 p_G = p_data 이면 1/2 이에요.' },
        { q: '「모드 붕괴」의 설명으로 알맞은 것은?', options: ['위조범이 진짜 분포의 일부 모양만 만들어 다양성이 사라지는 현상', '감별사가 항상 정답을 맞히는 현상', '손실이 0 이 되는 현상', '데이터가 사라지는 현상'], answer: 0, explain: '여러 봉우리 중 일부(또는 뭉뚱그린 하나)만 흉내 내는 것을 말해요.' },
      ]),
    );

    const 분포 = plot(칸분포, { height: 320, xmin: -4, xmax: 12, ymin: 0, ymax: 0.6, xlabel: 'x', ylabel: '밀도 / D(x)' });
    분포.render = () => {
      const lo = -4, hi = 12, bins = 56, w = (hi - lo) / bins, cr = histogram(실, bins, lo, hi), cf = histogram(가짜, bins, lo, hi);
      const hr = cr.map((v) => v / (Math.max(1, 실.length) * w)), hf = cf.map((v) => v / (Math.max(1, 가짜.length) * w));
      분포.setRange({ xmin: lo, xmax: hi, ymin: 0, ymax: Math.max(0.5, ...hr, ...hf) * 1.15 }); 분포.clear(); 분포.axes();
      const xsb = cr.map((_, i) => lo + w * (i + 0.5));
      분포.bars(xsb, hr, w, { color: 색.sky, alpha: 0.55 }); 분포.bars(xsb, hf, w, { color: 색.pink, alpha: 0.55 });
      const 상 = 분포.o.ymax; 분포.fn((x) => ganD(st, x) * 상 * 0.95, { color: '#f6bd16', width: 4, n: 300 });
      분포.seg(lo, 상 * 0.475, hi, 상 * 0.475, { color: '#d9c28a', width: 1.5, dash: [5, 5] });
      분포.text(hi - 0.2, 상 * 0.5, 'D = 0.5 (찍기)', { size: 11, color: '#a8925c', align: 'right' });
      분포.text(lo + 0.3, 상 * 0.95, '하늘: 진짜   분홍: 가짜   노랑 곡선: 감별사 D(x)', { size: 13, color: '#5a5278', align: 'left' });
    };
    const 손실그림 = plot(칸손실, { height: 210, xmin: 0, xmax: 100, ymin: 0, ymax: 3, xlabel: '훈련 걸음', ylabel: '손실' });
    손실그림.render = () => {
      const xm = Math.max(100, 단계), ym = Math.max(2, ...기록.map((q) => Math.max(q[1], q[2]))) * 1.1; 손실그림.setRange({ xmin: 0, xmax: xm, ymin: 0, ymax: ym }); 손실그림.clear(); 손실그림.axes();
      if (기록.length > 1) { 손실그림.line(기록.map((q) => q[0]), 기록.map((q) => q[1]), { color: 색.coral, width: 2.5 }); 손실그림.line(기록.map((q) => q[0]), 기록.map((q) => q[2]), { color: 색.grape, width: 2.5 }); }
      손실그림.text(xm * 0.02, ym * 0.93, '주황: 감별사 손실   보라: 위조범 손실', { size: 12, align: 'left', color: '#5a5278' });
    };
    새진짜(); 표본(); 갱신();
  },
};
