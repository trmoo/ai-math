/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 5-8 입력 피처의 중요도 — 한 열을 섞어 보면 모델이 그 열을 얼마나 믿었는지 드러난다(순열 중요도).
import { h, p, b, em, say, card, lab, slider, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 팔레트 } from '../../lib/plot.js';
import { fmt, rng } from '../../lib/math.js';
import { 집피처, makeHouses, fitLinear, mseOf, shuffleColumn, permutationImportance } from './calc.js';
import { 조작판, 단추줄, 표 } from './parts.js';

export default {
  id: 'feature-importance', title: '입력 피처의 중요도', emoji: '🔍',
  summary: '집값 모델이 어떤 정보를 믿고 있는지, 재료를 하나씩 뒤섞어 보며 알아내요.',
  render(root) {
    let 시드 = 5, 반복 = 10, 고름 = 0, 섞음 = false;
    const 자료 = { tr: makeHouses(200, 11), te: makeHouses(120, 12) };
    let 모델, 중요, 섞은X;
    const sR = slider({ label: '섞는 횟수(반복)', min: 1, max: 30, step: 1, value: 반복, fmt: (v) => String(v), color: '#8b7cf6', onInput: (v) => { 반복 = v; 계산(); } });
    const 열단추 = h('div', { class: 'btn-row' });
    집피처.forEach((이름, j) => 열단추.append(button(이름, () => { 고름 = j; 섞음 = false; 산점갱신(); 강조(); }, { kind: j === 4 ? 'ghost' : 'primary' })));
    const 계기 = readouts([{ key: 'base', label: '원래 오차(MSE)', color: '#2ec4a0' }, { key: 'sh', label: '고른 열을 섞은 뒤 오차', color: '#e0507a' }, { key: 'imp', label: '늘어난 오차 = 중요도', color: '#f6bd16' }]);
    const 칸막대 = h('div'), 칸점 = h('div'), 칸표 = h('div');
    const 선택글 = h('div', { style: { fontWeight: '800', color: '#6a4c93' } });

    function 계산() {
      모델 = fitLinear(자료.tr.X, 자료.tr.y); 중요 = permutationImportance(모델, 자료.te.X, 자료.te.y, 시드, 반복);
      표갱신(); 그림막.redraw(); 산점갱신();
    }
    function 표갱신() {
      const 합 = 중요.imp.reduce((s, v) => s + Math.max(0, v), 0) || 1;
      fill(칸표, 표(['피처', '학습된 계수', '섞으면 늘어난 오차', '비율'], 집피처.map((이름, j) => [이름, fmt(모델.w[j + 1], 2), `${fmt(중요.imp[j], 0)} (± ${fmt(중요.sd[j], 0)})`, fmt((Math.max(0, 중요.imp[j]) / 합) * 100, 1) + '%'])));
    }
    function 강조() { fill(선택글, `👉 고른 열: ${집피처[고름]}`); }
    function 산점갱신() {
      const X = 자료.te.X, y = 자료.te.y; const 원 = mseOf(모델, X, y);
      let 후 = 원; if (섞음) { 섞은X = shuffleColumn(X, 고름, rng(시드 + 고름 + (Date.now() % 1000))); 후 = mseOf(모델, 섞은X, y); }
      계기.set('base', fmt(원, 0)); 계기.set('sh', 섞음 ? fmt(후, 0) : '— (섞기 전)'); 계기.set('imp', 섞음 ? fmt(후 - 원, 0) : '—'); 강조(); 그림점.redraw();
    }

    root.append(
      say(p('신경망이나 모델이 똑똑해도 「왜 그렇게 예측했지?」 가 궁금하죠. 그중 쉬운 질문 하나: ', b('어떤 입력 정보가 예측에 가장 중요했을까?'), ' 이걸 ', b('피처 중요도'), '라고 해요.'),
        p('간단하고 강력한 방법이 있어요. 어떤 열 하나의 값을 ', b('무작위로 뒤섞어서'), ' 그 열과 정답의 관계를 끊은 뒤, 예측이 얼마나 나빠지는지 재는 거예요. 많이 나빠지면 모델이 그 열에 많이 기댔다는 뜻이에요. 이것이 ', em('순열 중요도'), '예요.')),
      card({ title: '실험실 1: 열을 섞어 보자', emoji: '🔀', tag: '직접 해 보기' },
        p('가상의 집값 자료(200 채로 학습, 120 채로 시험)에 선형 모델을 학습시켰어요. 집값은 면적·방 수·역까지 거리·건물 나이로 정해지고, ', b('「집 번호」는 집값과 아무 상관이 없는'), ' 미끼 열이에요. 열을 골라 [섞기] 를 눌러 보세요. (집값 단위: 만원, 모두 지어낸 자료)'),
        lab(조작판(h('div', { style: { fontWeight: '800' } }, '1) 열 고르기'), 열단추, 선택글, 단추줄(button('🔀 섞기 / 다시 섞기', () => { 섞음 = true; 산점갱신(); }, { kind: 'pink' }), button('↺ 되돌리기', () => { 섞음 = false; 산점갱신(); }, { kind: 'ghost' })), 계기.el), 칸점)),
      card({ title: '실험실 2: 모든 열의 중요도 한눈에', emoji: '📊', tag: '직접 해 보기' },
        p('모든 열을 같은 방식으로 섞어서 오차가 얼마나 늘었는지 막대로 그렸어요(여러 번 섞은 평균과 흔들린 폭). 섞는 횟수를 1 로 하면 막대가 불안하게 흔들리지만 횟수를 늘리면 안정돼요.'),
        lab(조작판(sR.el, 단추줄(button('🎲 다른 섞기 씨앗', () => { 시드++; 계산(); }, { kind: 'primary' }))), 칸막대), 칸표),
      note('warn', p(b('조심!'), ' 면적과 방 수는 서로 비슷하게 움직여요(넓은 집은 방도 많음). 이런 「상관된 열」은 중요도를 나눠 가져서 각각은 실제보다 덜 중요해 보일 수 있어요. 또 이 방법은 「이 모델이」 믿은 정도이지, 세상의 인과 관계가 아니에요.')),
      formula({ title: '수식 해부: 순열 중요도',
        tex: String.raw`\textcolor{#f6bd16}{I_j} = \textcolor{#e0507a}{\text{MSE}\big(f,\ \mathbf{X}^{\text{섞음}(j)},\ \mathbf{y}\big)} - \textcolor{#2ec4a0}{\text{MSE}\big(f,\ \mathbf{X},\ \mathbf{y}\big)}`,
        read: 'j 번째 열의 중요도 = (j 열을 섞은 자료의 오차) − (원래 자료의 오차).',
        legend: [
          { sym: 'I_j', color: '#f6bd16', text: '피처 j 의 중요도 — 클수록 모델이 그 열에 많이 의존' },
          { sym: '\\mathbf{X}^{\\text{섞음}(j)}', color: '#e0507a', text: 'j 열의 값을 표본들 사이에서 무작위로 뒤바꾼 자료. 다른 열은 그대로' },
          { sym: '\\text{MSE}(f,\\mathbf{X},\\mathbf{y})', color: '#2ec4a0', text: '원래 자료에서 모델 f 의 평균 제곱 오차(예측이 얼마나 빗나갔나)' },
        ],
        note: '중요도 0 에 가까우면 그 열이 없어도 모델이 별로 곤란하지 않다는 뜻이에요. 우연히 살짝 음수가 나올 수도 있어요(잡음).' }),
      deeper('다른 중요도 방법들',
        p('선형 모델에서는 계수의 크기도 단서지만, 열의 단위가 다르면(㎡ 대 km) 크기를 직접 비교할 수 없어요. 순열 중요도는 단위에 상관없이 「오차가 얼마나 늘었나」로 비교하니까 공정해요.'),
        p('결정 트리·랜덤 포레스트는 「그 열로 가를 때 줄어든 불순도」로 중요도를 재요. 신경망에서는 입력을 아주 조금 바꿀 때 출력이 얼마나 변하는지(입력에 대한 기울기)를 쓰기도 해요. 이미지에서는 어느 픽셀이 중요한지 그린 지도를 만들어요.')),
      quiz('u5-fi', [
        { q: '「집 번호」 열을 섞으면 오차는?', options: ['거의 변하지 않는다', '크게 늘어난다', '0 이 된다', '줄어든다'], answer: 0, explain: '집값과 상관없는 열이라 모델이 거의 쓰지 않았어요.' },
        { q: '순열 중요도에서 열 하나만 섞는 이유는?', options: ['그 열과 정답의 연결만 끊어 영향을 보려고', '자료 크기를 줄이려고', '학습 속도를 높이려고', '오차를 0 으로 만들려고'], answer: 0, explain: '다른 열은 그대로 두고 그 열의 정보만 없애요.' },
        { q: '면적과 방 수가 매우 닮았다면 순열 중요도는?', options: ['서로 중요도를 나눠 가져 각각 작아 보일 수 있다', '항상 둘 다 정확히 같다', '둘 다 0 이다', '문제 없다'], answer: 0, explain: '한 열을 섞어도 다른 열이 비슷한 정보를 대신 알려 줘요.' },
      ]),
    );

    const 그림막 = plot(칸막대, { height: 300, xmin: 0.4, xmax: 5.6, ymin: 0, ymax: 1, xlabel: '입력 피처', ylabel: '섞었을 때 늘어난 오차' });
    그림막.render = () => {
      const g = 그림막, 높 = Math.max(1, ...중요.imp.map((v, i) => v + 중요.sd[i])); g.setRange({ xmin: 0.4, xmax: 5.6, ymin: Math.min(0, ...중요.imp) * 1.2, ymax: 높 * 1.1 }); g.clear(); g.axes({ xticks: false });
      const xs = 중요.imp.map((_, i) => i + 1);
      g.bars(xs, 중요.imp, 0.6, { colors: xs.map((_, i) => (i === 4 ? '#c9c2d8' : 팔레트[i])) });
      xs.forEach((x, i) => { g.seg(x, 중요.imp[i] - 중요.sd[i], x, 중요.imp[i] + 중요.sd[i], { color: '#3a3550', width: 2 }); g.text(x, 중요.imp[i] + 중요.sd[i] + 높 * 0.04, fmt(중요.imp[i], 0), { size: 11, bold: true }); g.text(x, -높 * 0.04 + Math.min(0, ...중요.imp) * 1.1, 집피처[i].replace(/\(.*\)/, ''), { size: 11, bold: true, color: '#6a4c93' }); });
    };
    const 그림점 = plot(칸점, { height: 320, xmin: 0, xmax: 1, ymin: 0, ymax: 1, xlabel: '실제 집값(만원)', ylabel: '모델의 예측(만원)' });
    그림점.render = () => {
      const g = 그림점, y = 자료.te.y, X = 섞음 ? 섞은X : 자료.te.X, 예 = X.map((x) => 모델.predict(x));
      const lo = Math.min(...y, ...예) - 100, hi = Math.max(...y, ...예) + 100; g.setRange({ xmin: lo, xmax: hi, ymin: lo, ymax: hi }); g.clear(); g.axes();
      g.seg(lo, lo, hi, hi, { color: '#2ec4a0', width: 2, dash: [6, 5] });
      g.points(y.map((v, i) => [v, 예[i]]), { color: 섞음 ? '#e0507a' : '#8b7cf6', r: 4, alpha: 0.7 });
      g.text(lo + (hi - lo) * 0.25, hi - (hi - lo) * 0.06, 섞음 ? `「${집피처[고름]}」 열을 섞은 뒤 — 점이 대각선에서 흩어졌나요?` : '초록 점선 = 완벽한 예측(예측 = 실제)', { size: 12, bold: true, color: '#3a3550' });
    };
    계산();
  },
};
