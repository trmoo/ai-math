/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 6-4 풀링 — 특징 맵을 구역별로 대표값 하나로 줄인다(최대·평균). 그림이 조금 옮겨져도 풀링 결과는 거의 안 변한다.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { 색, grayMap } from '../../lib/plot.js';
import { fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { pool2d, outSize, sobelMag, makeImage, shiftImage, relDiff } from './calc.js';
import { heatCanvas } from './view.js';

const N = 16, 입력색 = '#4ea8de', 출력색 = '#2ec4a0';

export default {
  id: 'pooling', title: '풀링', emoji: '🔽',
  summary: '구역마다 대표 값 하나만 남겨 그림을 줄여요. 조금 어긋나도 흔들리지 않는 힘도 생겨요.',
  render(root) {
    let 종류 = 'house', 모드 = 'max', 크기 = 2, 보폭 = 2, 위치 = 0, 이동 = 1, 재생중 = null;
    const 특징 = {};
    const 맵 = (kind) => (특징[kind] ||= (() => { const F = sobelMag(makeImage(N, kind)), m = Math.max(...F.flat()); return F.map((r) => r.map((v) => v / m)); })());
    const m크기 = () => outSize(N, 크기, 0, 보폭);

    const 입력칸 = heatCanvas({ width: 380, label: '입력 특징 맵(16×16)' });
    const 출력칸 = heatCanvas({ width: 380, label: '풀링 결과' });
    const 계기 = readouts([{ key: 'size', label: '출력 크기', color: 출력색 }, { key: 'cur', label: '지금 구역', color: 색.lilac }, { key: 'val', label: '대표 값', color: 색.lemon }, { key: 'ratio', label: '칸 수', color: 색.pink }]);
    const 설명 = h('div', { style: { background: '#fff8e6', border: '2px solid #ffe7a8', borderRadius: '12px', padding: '10px 14px', fontSize: '15px', fontWeight: 600, lineHeight: 1.7 } });

    const s그림 = segmented({ label: '그림', options: [{ value: 'house', label: '🏠 집' }, { value: 'face', label: '😊 얼굴' }, { value: 'heart', label: '💗 하트' }], value: 종류, onChange: (v) => { 종류 = v; 갱신(); } });
    const s모드 = segmented({ label: '풀링 방식', options: [{ value: 'max', label: '⬆ 최대 풀링' }, { value: 'avg', label: '➗ 평균 풀링' }], value: 모드, onChange: (v) => { 모드 = v; 갱신(); } });
    const s크기 = segmented({ label: '창 크기', options: [{ value: 2, label: '2×2' }, { value: 3, label: '3×3' }], value: 크기, onChange: (v) => { 크기 = v; 위치다시(); } });
    const s보폭 = slider({ label: '보폭 s', min: 1, max: 3, step: 1, value: 보폭, fmt: (v) => v + '칸', color: 색.coral, onInput: (v) => { 보폭 = v; 위치다시(); } });
    const 위치칸 = h('div');
    function 위치슬라이더() {
      const m = m크기(); 위치 = Math.min(위치, m * m - 1);
      const s = slider({ label: '창 위치(구역 번호)', min: 0, max: m * m - 1, step: 1, value: 위치, fmt: (v) => `${Math.floor(v / m) + 1}행 ${(v % m) + 1}열`, color: 색.lilac, onInput: (v) => { 위치 = v; 갱신(); } });
      fill(위치칸, s.el);
    }
    function 위치다시() { 위치슬라이더(); 갱신(); }
    const 재생단추 = button('▶ 자동으로 훑기', () => {
      if (재생중) { 재생중(); 재생중 = null; 재생단추.textContent = '▶ 자동으로 훑기'; return; }
      if (위치 >= m크기() ** 2 - 1) 위치 = -1;
      let 누적 = 0; 재생단추.textContent = '⏸ 멈추기';
      재생중 = loop((dt) => { 누적 += dt; if (누적 > 0.18) { 누적 = 0; const m = m크기(); 위치++; if (위치 >= m * m - 1) { 위치 = m * m - 1; 위치다시(); 재생단추.textContent = '▶ 자동으로 훑기'; 재생중 = null; return false; } 위치다시(); } });
    }, { kind: 'primary' });

    // 이동 실험
    const 칸A = heatCanvas({ width: 250, label: '원래 입력' }), 칸B = heatCanvas({ width: 250, label: '오른쪽으로 옮긴 입력' });
    const 칸PA = heatCanvas({ width: 250, label: '원래의 풀링 결과' }), 칸PB = heatCanvas({ width: 250, label: '옮긴 입력의 풀링 결과' });
    const 계기2 = readouts([{ key: 'in', label: '입력이 바뀐 정도', color: 색.pink }, { key: 'out', label: '풀링 결과가 바뀐 정도', color: 출력색 }]);
    const 해석 = h('div', { style: { fontSize: '15px', fontWeight: 600, color: '#6a4c93' } });
    const s이동 = slider({ label: '입력을 오른쪽으로 옮기는 칸 수', min: -3, max: 3, step: 1, value: 이동, fmt: (v) => (v > 0 ? '+' + v : String(v)) + '칸', color: 색.pink, onInput: (v) => { 이동 = v; 이동갱신(); } });

    root.append(
      say(p('🔽 ', b('풀링'), '은 특징 맵을 ', em('작게 줄이는'), ' 단계예요. 구역(예: 2×2)을 정하고 그 구역을 대표하는 값 하나만 남겨요 — 가장 큰 값(최대 풀링) 또는 평균(평균 풀링).'),
        p('왜 줄일까요? ① 계산이 4배 가벼워져요 ② 정확한 위치는 버리고 「여기쯤에 있다」는 정보만 남겨서 ', b('조금 어긋나도 같은 답'), '이 나와요. 두 번째 실험실에서 직접 확인해요.')),
      card({ title: '실험실 1: 풀링 창을 밀며 대표 값 고르기', emoji: '🔬', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s그림.el, s모드.el, s크기.el, s보폭.el, 위치칸, 재생단추), 계기.el,
          h('div', { style: { display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'flex-start' } }, 입력칸.el, 출력칸.el), 설명)),
      note('try', p('「창 크기 2×2, 보폭 2」(가장 흔한 설정)로 하면 구역이 겹치지 않아 출력이 ', b('가로세로 절반'), '이에요. 보폭을 1 로 낮추면 구역이 겹치며 거의 안 줄어요. 최대 풀링은 가장 강한 반응만, 평균 풀링은 구역 전체를 평준화해서 남겨요.')),
      card({ title: '실험실 2: 그림이 옮겨져도 풀링은 안 흔들릴까?', emoji: '↔️', tag: '시뮬레이션' },
        p('위 실험실의 풀링 설정을 그대로 써요. 입력을 몇 칸 옮기고, 입력과 풀링 결과가 ', b('얼마나 달라졌는지'), ' 비교해요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s이동.el, 계기2.el, 해석),
          h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap' } }, 칸A.el, 칸B.el), h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap' } }, 칸PA.el, 칸PB.el))),
      formula({ title: '수식 해부: 풀링과 출력 크기',
        tex: String.raw`\textcolor{#2ec4a0}{Y[i,j]} = \max_{0\le a,b<\textcolor{#ff6f91}{f}}\; \textcolor{#4ea8de}{X[\,s\,i + a,\; s\,j + b\,]} \qquad\quad \textcolor{#2ec4a0}{m} = \left\lfloor \frac{\textcolor{#4ea8de}{n} - \textcolor{#ff6f91}{f}}{\textcolor{#ff8a5c}{s}} \right\rfloor + 1`,
        read: '출력 한 칸은 f×f 구역 안 값들 중 가장 큰 것(평균 풀링이면 평균). 출력 한 변은 (n − f) 를 s 로 나눈 몫 더하기 1.',
        legend: [
          { sym: 'X', color: '#4ea8de', text: '입력 특징 맵' },
          { sym: 'f', color: '#ff6f91', text: '풀링 창 한 변(2 또는 3). 합성곱의 커널 크기 k 와 달리 곱할 숫자(가중치)가 없다' },
          { sym: 's', color: '#ff8a5c', text: '보폭 — 보통 창 크기와 같게 해서 구역이 겹치지 않게 한다' },
          { sym: 'Y', color: '#2ec4a0', text: '풀링 결과 — 구역마다 하나' },
          { sym: '\\max', color: '#3a3550', text: '구역 안 최댓값(평균 풀링은 ∑ 로 더해 f²으로 나눔)' },
        ],
        note: '풀링에는 학습하는 숫자가 하나도 없어요. 매개변수 0 개! 그래서 층을 쌓아도 매개변수가 늘지 않고 크기만 줄어요.' }),
      deeper('이동 불변성은 어디까지?',
        p('풀링 구역 안에서만 옮겨졌다면 최대값이 그대로라 출력이 ', b('완전히 같을'), ' 수 있어요. 하지만 구역 경계를 넘으면 값이 이웃 구역으로 넘어가 출력이 바뀌어요 — 한두 칸의 작은 이동에 강하고 큰 이동에는 약해요. 위 슬라이더를 ±3 칸까지 밀어 보면 입력과 출력 모두 크게 바뀌지요.'),
        p('요즘에는 풀링 대신 보폭이 2 인 합성곱으로 크기를 줄이기도 하고, 마지막 층에서 특징 맵 전체를 평균 내는 「전역 평균 풀링」을 쓰기도 해요.')),
      quiz('u6-pooling', [
        { q: '16×16 특징 맵에 2×2 최대 풀링(보폭 2)을 하면 출력은?', options: ['8×8', '15×15', '14×14', '4×4'], answer: 0, explain: '⌊(16−2)/2⌋ + 1 = 8.' },
        { q: '[[1,3],[4,2]] 구역의 최대 풀링과 평균 풀링 결과는?', options: ['4 와 2.5', '3 와 4', '4 와 2', '2.5 와 4'], answer: 0, explain: '최댓값 4, 평균 (1+3+4+2)/4 = 2.5.' },
        { q: '풀링 층의 학습 가능한 매개변수 수는?', options: ['0 개', '창 크기만큼', '입력 칸 수만큼', '출력 칸 수만큼'], answer: 0, explain: '최대·평균을 구할 뿐이라 가중치가 없어요.' },
        { q: '풀링이 주는 이점이 아닌 것은?', options: ['정확한 위치 정보를 더 정밀하게 보존한다', '계산량이 줄어든다', '작은 이동에 덜 민감해진다', '과적합 위험이 줄어든다'], answer: 0, explain: '풀링은 위치 정보를 일부러 흐리게 하는 대신 가볍고 튼튼해져요.' },
      ]),
    );

    function 갱신() {
      const F = 맵(종류), O = pool2d(F, 크기, 보폭, 모드), m = O.length, i0 = Math.floor(위치 / m), j0 = 위치 % m;
      const 부분 = O.map((row, i) => row.map((v, j) => (i * m + j <= 위치 ? v : null)));
      입력칸.draw(F, { map: grayMap(0, 1), rects: [{ i: i0 * 보폭, j: j0 * 보폭, h: 크기, w: 크기, color: '#ff6f91', width: 5 }] });
      출력칸.draw(부분, { map: grayMap(0, 1), numbers: true, fmt: (v) => fmt(v, 2), rects: [{ i: i0, j: j0, h: 1, w: 1, color: '#f6bd16', width: 5 }] });
      const 값들 = []; for (let a = 0; a < 크기; a++) for (let c = 0; c < 크기; c++) 값들.push(F[i0 * 보폭 + a][j0 * 보폭 + c]);
      계기.set('size', `${m}×${m}`); 계기.set('cur', `(${i0 + 1}, ${j0 + 1})`); 계기.set('val', fmt(O[i0][j0], 2)); 계기.set('ratio', `${N * N} → ${m * m}`);
      fill(설명, 모드 === 'max' ? `구역 속 값 ${값들.map((v) => fmt(v, 2)).join(', ')} 중 가장 큰 값 → ${fmt(O[i0][j0], 2)}` : `구역 속 값 ${값들.map((v) => fmt(v, 2)).join(' + ')} 을(를) ${값들.length} 로 나눈 평균 → ${fmt(O[i0][j0], 2)}`);
      이동갱신();
    }
    function 이동갱신() {
      const F = 맵(종류), S = shiftImage(F, 이동, 0), PA = pool2d(F, 크기, 보폭, 모드), PB = pool2d(S, 크기, 보폭, 모드);
      칸A.draw(F, { map: grayMap(0, 1), grid: false }); 칸B.draw(S, { map: grayMap(0, 1), grid: false });
      칸PA.draw(PA, { map: grayMap(0, 1), grid: false }); 칸PB.draw(PB, { map: grayMap(0, 1), grid: false });
      const a = relDiff(F, S), c = relDiff(PA, PB);
      계기2.set('in', fmt(a * 100, 0) + '%'); 계기2.set('out', fmt(c * 100, 0) + '%');
      fill(해석, 이동 === 0 ? '옮기지 않았어요. 슬라이더를 움직여 보세요!' : c < a ? `입력은 ${fmt(a * 100, 0)}% 나 달라졌지만 풀링 결과는 ${fmt(c * 100, 0)}% 만 달라졌어요 — 풀링이 흔들림을 흡수했어요.` : '이번에는 풀링 결과가 입력만큼 바뀌었어요. 옮긴 칸 수가 크거나 창이 작으면 구역 경계를 넘어서 그래요.');
    }
    위치슬라이더(); 갱신();
  },
};
