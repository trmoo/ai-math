/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 2-6 분류 모델의 성능 평가 — 임계값을 움직이면 혼동 행렬·정밀도·재현율·ROC 곡선이 함께 움직인다.
import { h, p, b, em, say, card, lab, slider, readouts, formula, quiz, note, deeper, button } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt, normalPdf } from '../../lib/math.js';
import { confusion, metricsOf, rocPoints, aucOf } from './calc.js';

const N = 1000;

export default {
  id: 'metrics', title: '분류 모델의 성능 평가', emoji: '📋',
  summary: '「정확도 99%」가 쓸모없을 수 있다? 혼동 행렬·정밀도·재현율·ROC 로 모델을 제대로 평가해요.',
  render(root) {
    let sep = 2, prev = 0.3, thr = 1;
    const sSep = slider({ label: '모델의 분리 능력(두 산이 떨어진 정도)', min: 0, max: 4, step: 0.1, value: sep, fmt: (v) => fmt(v, 1), color: '#8b7cf6', onInput: (v) => { sep = v; 그리기(); } });
    const sPrev = slider({ label: '실제 양성의 비율(불균형 정도)', min: 0.01, max: 0.5, step: 0.01, value: prev, fmt: (v) => fmt(v * 100, 0) + '%', color: '#ff6f91', onInput: (v) => { prev = v; 그리기(); } });
    const sThr = slider({ label: '임계값(이 점수보다 크면 「양성」이라고 예측)', min: -3, max: 7, step: 0.05, value: thr, fmt: (v) => fmt(v, 2), color: '#f6bd16', onInput: (v) => { thr = v; 그리기(); } });
    const 계기 = readouts([{ key: 'acc', label: '정확도', color: 색.sky }, { key: 'pre', label: '정밀도', color: 색.pink }, { key: 'rec', label: '재현율', color: 색.mint }, { key: 'f1', label: 'F1', color: 색.lilac }, { key: 'auc', label: 'AUC', color: 색.coral }]);
    const 칸분포 = h('div'), 칸행렬 = h('div'), 칸ROC = h('div'), 칸막대 = h('div');
    const 함정 = button('🚨 정확도의 함정 재현하기', () => { sep = 2; prev = 0.01; thr = 7; sSep.set(2, false); sPrev.set(0.01, false); sThr.set(7, false); 그리기(); }, { kind: 'pink' });

    root.append(
      say(p('🩺 환자 1000명 중 아픈 사람(양성)을 찾아내는 모델이 있어요. 모델은 사람마다 ', b('점수'), '를 매기고, 점수가 ', b('임계값'), '보다 크면 「양성」이라 예측해요.'),
        p('그런데 「잘 맞힌다」는 게 무엇일까요? 한 가지 숫자(정확도)로는 부족해요. 어떤 실수를 했는지 ', b('네 칸'), '으로 나눠 보는 게 혼동 행렬이에요.')),
      card({ title: '실험실: 임계값을 움직이며 평가하기', emoji: '🎚️', tag: '시뮬레이션' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sSep.el, sPrev.el, sThr.el, 함정), 계기.el,
          p('하늘 산 = 실제 음성(건강)의 점수 분포, 분홍 산 = 실제 양성(환자)의 점수 분포. 노란 선이 임계값이에요. 두 산이 ', b('겹치는 곳'), '에서 실수가 생겨요.'), 칸분포)),
      card({ title: '혼동 행렬: 네 가지 결과', emoji: '🧮' }, 칸행렬),
      note('try', p('임계값을 ', b('낮추면'), ' 환자를 거의 다 잡지만(재현율↑) 건강한 사람을 환자로 잘못 부르는 일(FP)이 늘어요. ', b('높이면'), ' 반대로 확실한 사람만 양성이라 해서 정밀도는 오르지만 환자를 놓쳐요(재현율↓). 이게 ', em('정밀도–재현율 트레이드오프'), '예요.')),
      formula({ title: '수식 해부: 네 가지 평가 지표',
        tex: String.raw`\text{정확도}=\frac{\textcolor{#2ec4a0}{TP}+\textcolor{#4ea8de}{TN}}{\textcolor{#2ec4a0}{TP}+\textcolor{#4ea8de}{TN}+\textcolor{#ff6f91}{FP}+\textcolor{#8b7cf6}{FN}},\ \ \text{정밀도}=\frac{\textcolor{#2ec4a0}{TP}}{\textcolor{#2ec4a0}{TP}+\textcolor{#ff6f91}{FP}},\ \ \text{재현율}=\frac{\textcolor{#2ec4a0}{TP}}{\textcolor{#2ec4a0}{TP}+\textcolor{#8b7cf6}{FN}},\ \ F_1=\frac{2PR}{P+R}`,
        read: '정확도는 맞힌 것 나누기 전체. 정밀도는 양성이라 한 것 중 진짜 양성 비율. 재현율은 진짜 양성 중 찾아낸 비율. F1 은 정밀도 P 와 재현율 R 의 조화평균.',
        legend: [
          { sym: 'TP', color: '#2ec4a0', text: '진짜 양성을 양성이라 맞힘(True Positive)' },
          { sym: 'TN', color: '#4ea8de', text: '진짜 음성을 음성이라 맞힘' },
          { sym: 'FP', color: '#ff6f91', text: '음성인데 양성이라 잘못 외침(거짓 경보)' },
          { sym: 'FN', color: '#8b7cf6', text: '양성인데 놓침(미탐지)' },
          { sym: 'F_1', color: '#f6bd16', text: '조화평균 — 정밀도와 재현율 중 하나라도 낮으면 같이 낮아져서, 둘의 균형을 한 숫자로 본다' },
        ],
        note: '스팸 필터는 정상 메일을 스팸으로 버리면 곤란하니 정밀도가, 암 검진은 환자를 놓치면 큰일이니 재현율이 더 중요해요. 상황에 따라 「무엇이 더 아픈 실수인가」가 달라요.' }),
      card({ title: 'ROC 곡선: 모든 임계값을 한눈에', emoji: '📈', tag: '곡선 읽기' },
        p('임계값을 +∞ 에서 −∞ 로 내리며 (거짓 양성률, 진짜 양성률)을 찍은 곡선이에요. ', b('왼쪽 위 구석'), '에 가까울수록 좋은 모델이고, 대각선은 동전 던지기예요. 곡선 아래 넓이가 ', b('AUC'), '(0.5 = 찍기, 1 = 완벽). 분홍 점이 지금 임계값 위치예요.'),
        h('div', { class: 'cols' }, 칸ROC, 칸막대)),
      note('fact', p(b('AUC 의 뜻'), ': 환자 한 명과 건강한 사람 한 명을 무작위로 골랐을 때 환자의 점수가 더 높을 확률이에요. 임계값을 정하기 전의 「모델의 순위 매기는 능력」을 재서 임계값과 무관해요.')),
      note('warn', p(b('정확도의 함정'), ': 환자가 1% 뿐인데 「모두 건강」이라 외치는 바보 모델도 정확도 99% 예요! 위 「🚨 재현」 단추를 눌러 보세요. 정확도는 높은데 재현율은 0% — 환자를 한 명도 못 찾았어요. 불균형 데이터에서는 정밀도·재현율·F1·AUC 를 함께 봐야 해요.')),
      deeper('AUC 를 정규분포로 계산하면?',
        p('두 점수 분포가 평균 차이 d, 표준편차 1 인 정규분포이면 AUC = Φ(d/√2) 예요(Φ 는 표준정규 누적분포). d=0 이면 0.5, d=2 이면 약 0.92, d=4 이면 약 0.998. 위 실험실의 「분리 능력」 슬라이더가 이 d 예요.')),
      quiz('u2-metrics', [
        { q: '진짜 양성 중 모델이 찾아낸 비율을 뜻하는 지표는?', options: ['재현율', '정밀도', '정확도', '특이도'], answer: 0, explain: '재현율 = TP/(TP+FN). 놓치지 않았나를 본다.' },
        { q: '환자 1%, 건강 99% 데이터에서 「무조건 건강」이라 답하는 모델의 정확도는?', options: ['99%', '1%', '50%', '0%'], answer: 0, explain: '그래서 불균형 데이터에서 정확도 하나만 보면 안 돼요.' },
        { q: '임계값을 낮추면 일반적으로 어떻게 될까요?', options: ['재현율이 오르고 FP 가 늘어난다', '정밀도가 항상 오른다', 'FN 이 늘어난다', '아무 변화 없다'], answer: 0, explain: '양성이라 부르는 기준이 느슨해져 더 많이 양성으로 부르기 때문이에요.' },
        { q: 'AUC = 0.5 인 모델은?', options: ['무작위로 찍는 것과 같다', '완벽하다', '항상 틀린다', '재현율 0%'], answer: 0, explain: 'ROC 곡선이 대각선과 같아져요.' },
      ]),
    );

    const 분포 = plot(칸분포, { height: 320, xmin: -4, xmax: 8, ymin: 0, ymax: 1, xlabel: '모델의 점수', ylabel: '사람 수 / 점수 단위' });
    const roc = plot(칸ROC, { height: 320, xmin: 0, xmax: 1, ymin: 0, ymax: 1, xlabel: '거짓 양성률 FPR = FP/(FP+TN)', ylabel: '진짜 양성률 TPR = 재현율', equal: true });
    const 막대 = plot(칸막대, { height: 320, xmin: -0.6, xmax: 3.6, ymin: 0, ymax: 1.1, xlabel: '', ylabel: '', pad: { l: 40, r: 10, t: 12, b: 36 } });
    const 표 = (c) => {
      const 칸 = (글, 값, 색상, 설명) => h('td', { style: { background: 색상, padding: '12px 10px', textAlign: 'center', borderRadius: '10px', minWidth: '110px' } }, h('div', { style: { fontWeight: 800, fontSize: '1.05em' } }, 글), h('div', { style: { fontSize: '1.5em', fontWeight: 800 } }, Math.round(값).toLocaleString()), h('div', { style: { fontSize: '.8em', opacity: 0.8 } }, 설명));
      return h('table', { style: { borderCollapse: 'separate', borderSpacing: '6px', margin: '0 auto' } },
        h('tr', {}, h('th'), h('th', {}, '예측: 양성'), h('th', {}, '예측: 음성')),
        h('tr', {}, h('th', {}, '실제: 양성'), 칸('TP', c.TP, '#d7f5ea', '제대로 찾음'), 칸('FN', c.FN, '#e6e0ff', '놓침')),
        h('tr', {}, h('th', {}, '실제: 음성'), 칸('FP', c.FP, '#ffe0e8', '거짓 경보'), 칸('TN', c.TN, '#dff0fb', '제대로 거름')));
    };
    function 그리기() {
      const nPos = N * prev, nNeg = N - nPos;
      const fn = (x) => nNeg * normalPdf(x, 0, 1), fp = (x) => nPos * normalPdf(x, sep, 1);
      분포.setRange({ xmin: -4, xmax: 8, ymin: 0, ymax: Math.max(fn(0), fp(sep)) * 1.15 });
      분포.clear(); 분포.axes({ yticks: [] });
      분포.area(fn, -4, thr, { color: 색.sky, alpha: 0.28 }); 분포.area(fn, thr, 8, { color: 색.pink, alpha: 0.65 });
      분포.area(fp, -4, thr, { color: 색.lilac, alpha: 0.65 }); 분포.area(fp, thr, 8, { color: 색.mint, alpha: 0.55 });
      분포.fn(fn, { color: '#3b8fc4', width: 3 }); 분포.fn(fp, { color: '#e04a74', width: 3 });
      const top = Math.max(fn(0), fp(sep)) * 1.15;
      분포.seg(thr, 0, thr, top, { color: 색.lemon, width: 4 });
      분포.text(thr, top * 0.96, '임계값 ' + fmt(thr, 2), { bold: true, bg: 'rgba(255,255,255,.85)' });
      분포.text(0, fn(0) + top * 0.04, '음성(건강)', { color: '#3b8fc4', bold: true }); 분포.text(sep, fp(sep) + top * 0.04, '양성(환자)', { color: '#e04a74', bold: true });
      분포.text(7.9, top * 0.55, '■ TP 초록 · ■ FP 분홍 · ■ FN 보라 · ■ 나머지 TN', { align: 'right', size: 11 });

      const c = confusion({ sep, prev, thr, N }), m = metricsOf(c), pts = rocPoints(sep), A = aucOf(pts);
      fill칸(칸행렬, 표(c));
      계기.set('acc', fmt(m.accuracy * 100, 1) + '%'); 계기.set('pre', fmt(m.precision * 100, 1) + '%'); 계기.set('rec', fmt(m.recall * 100, 1) + '%'); 계기.set('f1', fmt(m.f1, 3)); 계기.set('auc', fmt(A, 3));

      roc.clear(); roc.axes({ xticks: [0, 0.5, 1], yticks: [0, 0.5, 1] });
      roc.poly([[0, 0], ...pts.map((q) => [q.fpr, q.tpr]), [1, 0]], { fill: 색.mint, alpha: 0.22 });
      roc.seg(0, 0, 1, 1, { color: 색.gray, width: 2, dash: [6, 5] });
      roc.line(pts.map((q) => q.fpr), pts.map((q) => q.tpr), { color: 색.grape, width: 3.5 });
      roc.points([[m.fpr, m.recall]], { color: 색.pink, r: 9 });
      roc.text(0.62, 0.25, 'AUC = ' + fmt(A, 3), { bold: true, size: 16, color: '#1b8a6f' });

      막대.clear(); 막대.axes({ xticks: [], yticks: [0, 0.5, 1] });
      const vs = [m.accuracy, m.precision, m.recall, m.f1], nm = ['정확도', '정밀도', '재현율', 'F1'], cl = [색.sky, 색.pink, 색.mint, 색.lilac];
      막대.bars([0, 1, 2, 3], vs, 0.6, { colors: cl });
      vs.forEach((v, i) => { 막대.text(i, v + 0.06, fmt(v * 100, 0) + '%', { bold: true, size: 14 }); 막대.text(i, -0.06, nm[i], { size: 13 }); });
    }
    function fill칸(el, 자식) { el.textContent = ''; el.append(자식); }
    그리기();
    분포.render = 그리기; roc.render = 그리기; 막대.render = 그리기;
  },
};
