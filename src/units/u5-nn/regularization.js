/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 5-7 과적합과 정규화, 하이퍼파라미터 — 다항식 차수와 λ 를 바꿔 훈련/시험 오차가 갈라지는 것을 본다.
import { h, p, b, em, say, card, lab, slider, button, readouts, formula, quiz, note, deeper, fill, cols } from '../../lib/ui.js';
import { plot } from '../../lib/plot.js';
import { fmt } from '../../lib/math.js';
import { ridgePoly, polyEval, rmse, 참곡선, makeCurve } from './calc.js';
import { 조작판, 단추줄, 표, 범례 } from './parts.js';

export default {
  id: 'regularization', title: '과적합과 정규화, 하이퍼파라미터', emoji: '🎯',
  summary: '외우기만 한 모델은 새 문제에서 무너져요. 규제(정규화)로 모델의 욕심을 눌러 줘요.',
  render(root) {
    let 차수 = 3, 로그람 = -9, 시드 = 3, 잡음 = 0.25, 정규 = false; let D = makeCurve(12, 60, 잡음, 시드);
    const lam = () => (정규 ? 10 ** 로그람 : 0);
    const sD = slider({ labelTex: 'd', label: '다항식 차수(모델의 복잡도)', min: 1, max: 12, step: 1, value: 차수, fmt: (v) => String(v), color: '#8b7cf6', onInput: (v) => { 차수 = v; 갱신(); } });
    const sL = slider({ labelTex: '\\lambda', label: '규제 세기(오른쪽일수록 강함)', min: -7, max: 1, step: 0.1, value: -3, fmt: (v) => '10^' + fmt(v, 1), color: '#ff6f91', onInput: (v) => { 로그람 = v; 정규 = true; 토글.textContent = '규제 켜짐'; 갱신(); } });
    로그람 = -3;
    const 토글 = h('span', { style: { fontWeight: '800', color: '#e0507a' } }, '규제 꺼짐(λ=0)');
    const sN = slider({ label: '자료의 잡음', min: 0.05, max: 0.6, step: 0.01, value: 잡음, fmt: (v) => fmt(v, 2), color: '#ff8a5c', onInput: (v) => { 잡음 = v; D = makeCurve(12, 60, 잡음, 시드); 갱신(); } });
    const 계기 = readouts([{ key: 'tr', label: '훈련 오차(RMSE)', color: '#ff6f91' }, { key: 'te', label: '시험 오차(RMSE)', color: '#8b7cf6' }, { key: 'dx', label: '진단', color: '#2ec4a0' }, { key: 'wmax', label: '가장 큰 계수 크기', color: '#f6bd16' }]);
    const 칸1 = h('div'), 칸2 = h('div'), 칸3 = h('div');
    let W = [];
    function 갱신() {
      W = ridgePoly(D.train.xs, D.train.ys, 차수, lam());
      const tr = rmse(W, D.train.xs, D.train.ys), te = rmse(W, D.test.xs, D.test.ys);
      계기.set('tr', fmt(tr, 3)); 계기.set('te', te < 100 ? fmt(te, 3) : '> 100');
      계기.set('dx', te > 3 * Math.max(tr, 잡음 * 0.6) && te > 0.7 ? '😱 과적합 (훈련만 좋음)' : tr > 0.45 ? '😴 과소적합(너무 단순)' : '👍 적당해요');
      계기.set('wmax', fmt(Math.max(...W.slice(1).map(Math.abs)), 1));
      fill(토글, 정규 ? `규제 켜짐: λ = 10^${fmt(로그람, 1)}` : '규제 꺼짐(λ = 0)');
      그림1.redraw(); 그림2.redraw(); 그림3.redraw();
    }
    // 차수별 오차 곡선은 규제 설정에 맞춰 계산
    function 곡선() { const t = [], v = []; for (let d = 1; d <= 12; d++) { const w = ridgePoly(D.train.xs, D.train.ys, d, lam()); t.push(rmse(w, D.train.xs, D.train.ys)); v.push(Math.min(2, rmse(w, D.test.xs, D.test.ys))); } return { t, v }; }

    const 하이 = [['학습률 η', '한 걸음의 크기', '너무 크면 발산·출렁, 너무 작으면 느림'], ['에포크 수', '자료를 몇 바퀴 볼까', '너무 많으면 외우기(과적합) — 시험 손실이 오르면 멈추는 「조기 종료」'], ['배치 크기', '한 번 고칠 때 보는 표본 수', '작으면 거칠지만 빠르고, 크면 매끄럽지만 느림'], ['층 수 · 뉴런 수', '모델의 크기(복잡도)', '크면 표현력이 높지만 외우기도 쉬움'], ['규제 세기 λ', '복잡한 설명에 주는 벌점', '0 이면 없음, 크면 지나치게 단순']];
    root.append(
      say(p('시험공부를 문제집 답만 ', b('외워서'), ' 하면 그 문제집은 100점이지만 새 문제는 못 풀죠? 모델도 똑같아요. 훈련 자료의 잡음까지 외우면 ', b('과적합(overfitting)'), '이 일어나요. 반대로 너무 단순하면 ', b('과소적합'), '이에요.'),
        p('아래 점들은 12 개의 훈련 자료(분홍)와 모델이 못 본 60 개의 시험 자료(파랑)예요. 점선은 숨겨진 진짜 곡선이에요. 다항식의 차수가 높을수록 복잡한 모델이에요.')),
      card({ title: '실험실 1: 차수를 올려 보자', emoji: '🎯', tag: '직접 해 보기' },
        lab(조작판(sD.el, sN.el, 단추줄(button('🎲 새 자료 뽑기', () => { 시드++; D = makeCurve(12, 60, 잡음, 시드); 갱신(); }, { kind: 'primary' })), 계기.el), 칸1)),
      note('idea', p('차수를 올리면 훈련 오차는 계속 줄지만 ', b('시험 오차는 어느 순간부터 폭발'), '해요. 아래 그림에서 두 곡선이 갈라지는 지점이 바로 과적합이 시작되는 곳이에요. 새 자료를 뽑아도 항상 비슷한 패턴인지 확인해 보세요.')),
      card({ title: '훈련 오차 vs 시험 오차', emoji: '📊' }, 칸2, 범례([['훈련 오차', '#ff6f91'], ['시험 오차(위쪽은 2 로 잘라 그림)', '#8b7cf6'], ['지금 차수', '#f6bd16']])),
      card({ title: '실험실 2: 정규화 — 모델의 욕심 누르기', emoji: '🪢', tag: '직접 해 보기' },
        p('차수를 9~12 로 올려 과적합을 만든 뒤, 규제 세기를 올려 보세요. 곡선이 얌전해지고 시험 오차가 내려가요! 계수 막대도 함께 작아져요.'),
        lab(조작판(sL.el, 단추줄(button('규제 끄기(λ=0)', () => { 정규 = false; 갱신(); }, { kind: 'ghost' }), button('😎 적당한 규제(10^-3)', () => { 정규 = true; 로그람 = -3; sL.set(-3, false); 갱신(); }, { kind: 'mint' })), 토글), 칸3, 범례([['계수 크기 |w_k|', '#8b7cf6']]))),
      formula({ title: '수식 해부: 규제(L2, 릿지)가 붙은 손실',
        tex: String.raw`J(\mathbf{w}) = \textcolor{#ff6f91}{\sum_{i=1}^{n}\big(y_i - \hat y_i\big)^2} + \textcolor{#f6bd16}{\lambda}\,\textcolor{#8b7cf6}{\sum_{k\ge1} w_k^{\,2}}`,
        read: '전체 손실 = 훈련 자료에서의 오차 제곱합 + 람다 × 계수 제곱합.',
        legend: [
          { sym: '\\sum (y_i-\\hat y_i)^2', color: '#ff6f91', text: '원래의 손실 — 훈련 자료를 잘 맞힐수록 작다' },
          { sym: '\\lambda', color: '#f6bd16', text: '규제 세기 — 슬라이더. 0 이면 규제 없음, 크면 계수를 강하게 누름' },
          { sym: '\\sum w_k^2', color: '#8b7cf6', text: '계수들의 제곱합 — 모델이 복잡하게 휘어질수록(큰 계수) 커진다 = 벌점' },
        ],
        note: '「잘 맞히되(왼쪽 항), 너무 복잡하지는 말라(오른쪽 항)」는 두 목표의 균형이에요. 신경망에서는 가중치에 같은 벌점(가중치 감쇠)을 주거나, 뉴런을 무작위로 꺼 버리는 드롭아웃 등을 써요.' }),
      card({ title: '하이퍼파라미터 — 학습하지 않고 사람이 정하는 값', emoji: '🎛️' }, p('가중치는 자료로 학습되지만, 아래 값은 학습 전에 사람이 정해야 해요. 그래서 시험 자료(검증 자료)로 여러 값을 비교해 골라요.'), 표(['하이퍼파라미터', '뜻', '주의'], 하이)),
      deeper('시험 자료로 하이퍼파라미터를 고르면 반칙?',
        p('시험 자료로 계속 고르면 시험 자료에도 과적합돼요. 그래서 자료를 훈련 / 검증 / 시험 세 덩어리로 나눠요. 검증 자료로 하이퍼파라미터를 고르고 시험 자료는 맨 마지막에 딱 한 번만 쓰는 거예요.'),
        p('자료가 적을 때는 k-겹 교차 검증(자료를 k 조각으로 나눠 돌아가며 검증)을 써요. 규제의 종류로 L1(절댓값 합)은 쓸모없는 계수를 정확히 0 으로 만들어 변수를 골라 주는 효과도 있어요.')),
      quiz('u5-reg', [
        { q: '과적합의 전형적인 증상은?', options: ['훈련 오차는 매우 작고 시험 오차는 크다', '훈련·시험 오차가 모두 크다', '훈련 오차가 시험 오차보다 크다', '둘 다 0 이다'], answer: 0, explain: '훈련 자료를 외웠을 뿐 일반화가 안 돼요.' },
        { q: '규제 세기 λ 를 매우 크게 하면?', options: ['모델이 지나치게 단순해져 과소적합이 된다', '과적합이 더 심해진다', '훈련 오차가 0 이 된다', '아무 일도 없다'], answer: 0, explain: '계수가 거의 0 으로 눌려 거의 평평한 직선이 돼요.' },
        { q: '다음 중 하이퍼파라미터가 아닌 것은?', options: ['학습이 끝난 신경망의 가중치', '학습률', '은닉층 수', '배치 크기'], answer: 0, explain: '가중치는 학습으로 정해지는 파라미터예요.' },
      ]),
    );
    const 그림1 = plot(칸1, { height: 340, xmin: -1.05, xmax: 1.05, ymin: -1.8, ymax: 1.8, xlabel: 'x', ylabel: 'y' });
    그림1.render = () => {
      const g = 그림1; g.clear(); g.axes(); const c = g.ctx, pd = g.o.pad; c.save(); c.beginPath(); c.rect(pd.l, pd.t, g.W - pd.l - pd.r, g.H - pd.t - pd.b); c.clip();
      g.fn(참곡선, { color: '#2ec4a0', width: 3, dash: [6, 5] });
      g.points(D.test.xs.map((x, i) => [x, D.test.ys[i]]), { color: '#4ea8de', r: 3, alpha: 0.55 });
      g.fn((x) => polyEval(W, x), { color: '#8b7cf6', width: 4, n: 500 });
      g.points(D.train.xs.map((x, i) => [x, D.train.ys[i]]), { color: '#ff6f91', r: 6, stroke: '#fff', strokeWidth: 2 });
      c.restore();
    };
    const 그림2 = plot(칸2, { height: 260, xmin: 0.5, xmax: 12.5, ymin: 0, ymax: 1.2, xlabel: '다항식 차수', ylabel: '오차(RMSE)' });
    그림2.render = () => {
      const g = 그림2, { t, v } = 곡선(), xs = t.map((_, i) => i + 1); g.setRange({ xmin: 0.5, xmax: 12.5, ymin: 0, ymax: Math.max(0.8, Math.min(2, Math.max(...v)) * 1.05) }); g.clear(); g.axes({ xticks: 12 });
      g.seg(차수, 0, 차수, 3, { color: '#f6bd16', width: 3, dash: [5, 4] });
      g.line(xs, t, { color: '#ff6f91', width: 3 }); g.line(xs, v, { color: '#8b7cf6', width: 3 }); g.points(xs.map((x, i) => [x, t[i]]), { color: '#ff6f91', r: 4 }); g.points(xs.map((x, i) => [x, v[i]]), { color: '#8b7cf6', r: 4 });
    };
    const 그림3 = plot(칸3, { height: 220, xmin: 0.4, xmax: 12.6, ymin: 0, ymax: 10, xlabel: '계수 번호 k (x^k 의 계수)', ylabel: '|w_k|' });
    그림3.render = () => {
      const g = 그림3, a = W.slice(1).map(Math.abs), 위 = Math.max(1, ...a); g.setRange({ xmin: 0.4, xmax: 12.6, ymin: 0, ymax: 위 * 1.1 }); g.clear(); g.axes({ xticks: 12 });
      g.bars(a.map((_, i) => i + 1), a, 0.6, { color: '#8b7cf6' });
    };
    갱신();
  },
};
