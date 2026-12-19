/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 5-3 손실 함수 — MSE 와 교차 엔트로피. 확신 있게 틀렸을 때 누가 더 크게 혼내는지, 학습 신호(기울기)는 어떤지.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill, cols } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt, sigmoid, mean } from '../../lib/math.js';
import { mse1, bce, mseGradZ, ceGradZ } from './calc.js';
import { 조작판, 단추줄, 표 } from './parts.js';

export default {
  id: 'loss', title: '손실 함수', emoji: '📉',
  summary: '「얼마나 틀렸나」를 숫자 하나로 — 어떤 자로 재느냐에 따라 학습이 달라져요.',
  render(root) {
    let y = 1, pr = 0.3;
    const s정답 = segmented({ label: '실제 정답 y', options: [{ value: 1, label: '1 (고양이 맞음)' }, { value: 0, label: '0 (고양이 아님)' }], value: y, onChange: (v) => { y = v; 갱신1(); } });
    const sP = slider({ labelTex: '\\hat{y}', label: '모델의 예측 확률', min: 0.01, max: 0.99, step: 0.01, value: pr, fmt: (v) => fmt(v, 2), color: '#8b7cf6', onInput: (v) => { pr = v; 갱신1(); } });
    const 계기 = readouts([{ key: 'mse', label: 'MSE 손실 (ŷ−y)²', color: '#4ea8de' }, { key: 'ce', label: '교차 엔트로피 −log(맞힌 확률)', color: '#ff6f91' }, { key: 'gm', label: 'MSE 의 학습 신호 |∂L/∂z|', color: '#4ea8de' }, { key: 'gc', label: '교차 엔트로피의 학습 신호', color: '#ff6f91' }]);
    const 칸1 = h('div'), 칸2 = h('div');

    const 라벨 = [1, 1, 0, 0], 예측 = [0.9, 0.7, 0.2, 0.1];
    const 슬들 = 라벨.map((l, i) => slider({ label: `표본 ${i + 1} (정답 ${l}) 의 예측`, min: 0.01, max: 0.99, step: 0.01, value: 예측[i], fmt: (v) => fmt(v, 2), color: l ? '#2ec4a0' : '#ff8a5c', onInput: (v) => { 예측[i] = v; 표갱신(); } }));
    const 칸표 = h('div');
    function 표갱신() {
      const M = 예측.map((q, i) => mse1(q, 라벨[i])), C = 예측.map((q, i) => bce(q, 라벨[i]));
      fill(칸표, 표(['표본', '정답', '예측 ŷ', 'MSE', '교차 엔트로피'], [...예측.map((q, i) => [i + 1, 라벨[i], fmt(q, 2), fmt(M[i], 3), h('span', { style: { color: C[i] > 2 ? '#e0507a' : 'inherit', fontWeight: C[i] > 2 ? '800' : '400' } }, fmt(C[i], 3))]),
        [h('b', {}, '평균'), '', '', h('b', {}, fmt(mean(M), 3)), h('b', {}, fmt(mean(C), 3))]]));
    }

    root.append(
      say(p('학습이란 모델이 틀린 정도를 ', b('줄여 가는'), ' 일이에요. 그러려면 먼저 「얼마나 틀렸나」를 하나의 숫자로 재는 ', b('손실 함수(loss function)'), '가 필요해요. 손실이 작을수록 좋은 모델이에요.'),
        p('같은 예측이라도 자(손실 함수)가 다르면 벌점도, 학습 방향도 달라져요. 두 가지 대표 자를 겨뤄 봐요: ', em('MSE(평균 제곱 오차)'), '와 ', em('교차 엔트로피'), '.')),
      card({ title: '실험실 1: 예측 확률 하나에 매기는 벌점', emoji: '⚖️', tag: '직접 해 보기' },
        p('사진이 고양이일 확률을 모델이 ŷ 라고 예측했어요. 정답 y 를 정하고 ŷ 를 움직여 보세요. 정답과 멀어질수록 두 손실이 어떻게 커지나요? 특히 ', b('확신하면서 완전히 틀릴 때'), '(ŷ 가 0 이나 1 에 가까운데 반대일 때)를 보세요!'),
        lab(조작판(s정답.el, sP.el), 계기.el, 칸1)),
      note('idea', p('MSE 는 아무리 틀려도 최대 1 이에요. 반면 교차 엔트로피는 정답을 ', b('거의 0 의 확률로 예측하면 무한대'), '로 치솟아요. 「정답일 가능성을 아예 배제한 자신만만한 오답」에 아주 무거운 벌을 줘요.')),
      card({ title: '학습 신호(기울기)는 어떻게 다를까?', emoji: '📡', tag: '시각화' },
        p('모델은 손실의 ', b('기울기'), '를 따라 고쳐져요. 시그모이드 출력 앞의 값 z(로짓)로 손실을 미분한 값을 그려요. 위에서 고른 정답 y 기준이에요. 점이 지금 슬라이더 위치예요.'),
        칸2),
      note('warn', p('z 가 아주 작을 때(= 확신 있게 틀림) ', b('MSE 의 기울기는 0 에 가까워져서'), ' 모델이 거의 안 고쳐져요(기울기 소실)! 교차 엔트로피의 기울기는 ŷ − y 라 틀릴수록 커서 더 빨리 고쳐요. 그래서 분류에서는 교차 엔트로피를 주로 써요.')),
      formula({ title: '수식 해부: MSE 와 이진 교차 엔트로피',
        tex: String.raw`\begin{aligned} \textcolor{#4ea8de}{\text{MSE}} &= \frac1n\sum_{i}\big(\textcolor{#8b7cf6}{\hat y_i}-\textcolor{#2ec4a0}{y_i}\big)^2 \\[4pt] \textcolor{#ff6f91}{\text{CE}} &= -\frac1n\sum_{i}\Big[\textcolor{#2ec4a0}{y_i}\log \textcolor{#8b7cf6}{\hat y_i} + (1-\textcolor{#2ec4a0}{y_i})\log(1-\textcolor{#8b7cf6}{\hat y_i})\Big] \end{aligned}`,
        read: 'MSE 는 (예측 − 정답)의 제곱의 평균. 교차 엔트로피는 정답 쪽 확률에 로그를 취하고 마이너스를 붙여 평균 낸 값.',
        legend: [
          { sym: '\\hat y', color: '#8b7cf6', text: '모델이 내놓은 예측(확률, 0~1)' },
          { sym: 'y', color: '#2ec4a0', text: '실제 정답(0 또는 1)' },
          { sym: '(\\hat y - y)^2', color: '#4ea8de', text: '틀린 정도의 제곱 — 클수록 더 크게 벌하지만 상한이 1' },
          { sym: '-\\log \\hat y', color: '#ff6f91', text: '정답이 1 일 때의 벌점. ŷ 가 1 이면 0, 0 에 가까우면 무한대' },
          { sym: '1-y', color: '#2ec4a0', text: '정답이 0 일 때 앞의 항이 꺼지고 뒤 항 −log(1−ŷ) 만 남게 하는 스위치' },
        ],
        note: 'y=1 이면 CE = −log ŷ, y=0 이면 CE = −log(1−ŷ). 결국 「정답 쪽에 매긴 확률의 로그」에 마이너스를 붙인 거예요.' }),
      card({ title: '실험실 2: 네 문제를 푼 모델의 성적표', emoji: '📝', tag: '직접 해 보기' },
        p('초록 슬라이더는 정답이 1 인 문제, 주황 슬라이더는 정답이 0 인 문제예요. 한 문제만 ', b('자신만만하게 틀리게'), ' 해 보세요.'),
        lab(조작판(...슬들.map((s) => s.el), 단추줄(button('😱 표본 3 을 확신 있게 틀리기', () => { 예측[2] = 0.98; 슬들[2].set(0.98, false); 표갱신(); }, { kind: 'pink' }), button('↺ 처음으로', () => { [0.9, 0.7, 0.2, 0.1].forEach((v, i) => { 예측[i] = v; 슬들[i].set(v, false); }); 표갱신(); }, { kind: 'ghost' }))), 칸표)),
      deeper('왜 로그일까? — 가능도와의 연결',
        p('모델이 정답에 매긴 확률이 p 라면 「이 데이터가 나올 가능성」은 모든 표본의 p 를 곱한 값이에요. 곱을 최대로 만드는 것(최대 가능도)과 로그를 씌워 더한 값을 최대로 만드는 것은 같고, 부호를 바꾸면 「최소화」 문제가 돼요. 그 식이 바로 교차 엔트로피예요. (8단원 최대 가능도 추정과 이어져요)'),
        p('분류가 여러 클래스일 때는 소프트맥스로 만든 확률 중 ', b('정답 클래스의 확률'), '에 −log 를 붙여요. 정답 확률이 0.5 면 손실이 ln 2 ≈ 0.69, 0.1 이면 2.30, 0.01 이면 4.6 이에요.'),
        p('연속된 값을 예측하는 회귀(집값 등)에는 MSE 가 자연스러워요. 이상치에 덜 민감하게 하려면 절댓값 오차(MAE)나 후버 손실을 쓰기도 해요.')),
      quiz('u5-loss', [
        { q: '정답이 1 인데 모델이 ŷ = 0.01 로 확신 있게 틀렸어요. 교차 엔트로피 손실은 약 얼마일까요?', options: ['약 4.6', '약 0.99', '약 0.01', '0'], answer: 0, explain: '−ln(0.01) = 4.6. 같은 예측의 MSE 는 0.98 밖에 안 돼요.' },
        { q: '확신 있게 틀렸을 때 MSE(+시그모이드)의 문제는?', options: ['기울기가 거의 0 이라 학습이 느리다', '손실이 음수가 된다', '손실이 무한대가 된다', '문제 없다'], answer: 0, explain: 'p(1−p) 가 0 에 가까워 학습 신호가 사라져요.' },
        { q: '다음 중 평균 교차 엔트로피가 0 이 되는 경우는?', options: ['모든 표본에서 정답 쪽 확률을 1 로 예측', '모든 표본에서 0.5 로 예측', '정답과 반대로 예측', '불가능하다'], answer: 0, explain: '정답 확률이 1 이면 −log 1 = 0 이에요.' },
      ]),
    );

    function 갱신1() {
      const z = Math.log(pr / (1 - pr));
      계기.set('mse', fmt(mse1(pr, y), 3)); 계기.set('ce', fmt(bce(pr, y), 3));
      계기.set('gm', fmt(Math.abs(mseGradZ(z, y)), 3)); 계기.set('gc', fmt(Math.abs(ceGradZ(z, y)), 3));
      그림1.redraw(); 그림2.redraw();
    }
    const 그림1 = plot(칸1, { height: 300, xmin: 0, xmax: 1, ymin: 0, ymax: 5, xlabel: '예측 확률 ŷ', ylabel: '손실' });
    그림1.render = () => {
      const g = 그림1; g.clear(); g.axes();
      const ctx = g.ctx, pad = g.o.pad; ctx.save(); ctx.beginPath(); ctx.rect(pad.l, pad.t, g.W - pad.l - pad.r, g.H - pad.t - pad.b); ctx.clip();
      g.fn((q) => mse1(q, y), { color: '#4ea8de', width: 4, from: 0.003, to: 0.997 }); g.fn((q) => bce(q, y), { color: '#ff6f91', width: 4, from: 0.003, to: 0.997 });
      g.seg(y, 0, y, 5, { color: '#2ec4a0', width: 2, dash: [5, 4] });
      g.seg(pr, 0, pr, 5, { color: '#d8cfe8', width: 2, dash: [4, 4] });
      g.points([[pr, mse1(pr, y)]], { color: '#4ea8de', r: 8 }); g.points([[pr, bce(pr, y)]], { color: '#ff6f91', r: 8 });
      ctx.restore();
      g.text(0.5, 4.7, '파랑 = MSE · 분홍 = 교차 엔트로피 · 초록 점선 = 정답', { size: 12, bold: true });
    };
    const 그림2 = plot(칸2, { height: 260, xmin: -8, xmax: 8, ymin: -1.1, ymax: 1.1, xlabel: '로짓 z', ylabel: '∂손실/∂z' });
    그림2.render = () => {
      const g = 그림2, z = Math.log(pr / (1 - pr)); g.clear(); g.axes();
      g.fn((q) => mseGradZ(q, y), { color: '#4ea8de', width: 4 }); g.fn((q) => ceGradZ(q, y), { color: '#ff6f91', width: 4 });
      const zz = Math.max(-8, Math.min(8, z));
      g.seg(zz, -1.1, zz, 1.1, { color: '#d8cfe8', width: 2, dash: [4, 4] });
      g.points([[zz, mseGradZ(z, y)]], { color: '#4ea8de', r: 8 }); g.points([[zz, ceGradZ(z, y)]], { color: '#ff6f91', r: 8 });
      const 부호 = y === 1 ? -1 : 1, 옆 = y === 1 ? -4.5 : 4.5;
      g.text(옆, 부호 * 0.82, '틀렸는데도 MSE 신호는 ≈ 0', { color: '#2a7fb8', bold: true, size: 12 }); g.text(옆, 부호 * 0.45, '교차 엔트로피는 ±1 로 강하게', { color: '#e0507a', bold: true, size: 12 });
    };
    표갱신(); 갱신1();
  },
};
