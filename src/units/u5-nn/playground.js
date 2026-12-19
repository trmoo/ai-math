/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 5-6 신경망 놀이터 — 데이터·입력 피처·층·뉴런·학습률을 골라 실제로 학습시키고 결정 경계가 변하는 걸 본다.
import { h, p, b, em, say, card, lab, slider, segmented, button, toggle, readouts, formula, quiz, note, deeper, fill, cols } from '../../lib/ui.js';
import { plot } from '../../lib/plot.js';
import { fmt, rng } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { createNet, forward, lossOf, accuracy, trainEpoch, makeData, features, 피처이름, 섞기 } from './calc.js';
import { 조작판, 단추줄, 범례 } from './parts.js';

export default {
  id: 'playground', title: '신경망 놀이터', emoji: '🎮',
  summary: '직접 설계해서 학습시켜 봐요 — 어떤 구조와 입력이 어떤 모양의 자료를 풀 수 있을까?',
  render(root) {
    let 종 = 'circle', 잡음 = 0.08, 층수 = 1, 뉴런 = 4, act = 'tanh', lr = 0.1, 달림 = false, 시드 = 1, 에포크 = 0;
    const 피처 = { x1: true, x2: true, x1sq: false, x2sq: false, x1x2: false, sin1: false, sin2: false };
    let 데이터, 훈련, 시험, net, r, 기록 = [];
    const 칸경계 = h('div'), 칸손실 = h('div');
    const 계기 = readouts([{ key: 'ep', label: '에포크(데이터를 한 바퀴)', color: '#4ea8de' }, { key: 'tl', label: '훈련 손실', color: '#ff6f91' }, { key: 'vl', label: '시험 손실', color: '#8b7cf6' }, { key: 'ta', label: '훈련 정확도', color: '#ff6f91' }, { key: 'va', label: '시험 정확도', color: '#2ec4a0' }, { key: 'np', label: '학습할 값 개수', color: '#f6bd16' }]);
    const 선택 = (k) => 피처[k] && Object.values(피처).filter(Boolean).length > 0;

    const s종 = segmented({ label: '자료', options: [{ value: 'circle', label: '⭕ 동심원' }, { value: 'xor', label: '✖ XOR' }, { value: 'spiral', label: '🌀 나선' }, { value: 'blobs', label: '🔵 두 덩어리' }], value: 종, onChange: (v) => { 종 = v; 새로(); } });
    const s잡 = slider({ label: '잡음(자료가 흩어진 정도)', min: 0, max: 0.4, step: 0.01, value: 잡음, fmt: (v) => fmt(v, 2), color: '#ff8a5c', onInput: (v) => { 잡음 = v; 새로(); } });
    const s층 = slider({ label: '은닉층 수', min: 0, max: 3, step: 1, value: 층수, fmt: (v) => String(v), color: '#8b7cf6', onInput: (v) => { 층수 = v; 구조바뀜(); } });
    const s뉴 = slider({ label: '층마다 뉴런 수', min: 1, max: 8, step: 1, value: 뉴런, fmt: (v) => String(v), color: '#8b7cf6', onInput: (v) => { 뉴런 = v; 구조바뀜(); } });
    const s활 = segmented({ label: '활성화 함수', options: ['tanh', 'relu', 'sigmoid'].map((k) => ({ value: k, label: k === 'relu' ? 'ReLU' : k === 'tanh' ? 'tanh' : '시그모이드' })), value: act, onChange: (v) => { act = v; 구조바뀜(); } });
    const sLr = slider({ label: '학습률(로그 눈금)', min: -3, max: 0.7, step: 0.05, value: Math.log10(lr), fmt: (v) => fmt(10 ** v, 3), color: '#f6bd16', onInput: (v) => { lr = 10 ** v; } });
    const 피처칸 = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } });
    for (const k of Object.keys(피처)) {
      const t = toggle({ label: 피처이름[k], value: 피처[k], onChange: (v) => { 피처[k] = v; if (!Object.values(피처).some(Boolean)) { 피처[k] = true; t.set(true, false); } 구조바뀜(); } });
      피처칸.append(t.el);
    }

    function 만들기() {
      데이터 = makeData(종, 240, 잡음, 시드); const idx = rng(시드 + 7).shuffle(데이터.X.map((_, i) => i)), cut = Math.floor(idx.length * 0.7);
      훈련 = { X: idx.slice(0, cut).map((i) => 데이터.X[i]), Y: idx.slice(0, cut).map((i) => 데이터.Y[i]) };
      시험 = { X: idx.slice(cut).map((i) => 데이터.X[i]), Y: idx.slice(cut).map((i) => 데이터.Y[i]) };
    }
    const 입력 = (pt) => features(pt, 피처);
    function 신경만들기() {
      const nf = Object.values(피처).filter(Boolean).length;
      net = createNet([nf, ...Array(층수).fill(뉴런), 1], act, 시드 + 3); r = rng(시드 + 11); 기록 = []; 에포크 = 0; 갱신();
    }
    function 새로() { 시드++; 달림 = false; 만들기(); 신경만들기(); }
    function 구조바뀜() { 달림 = false; 신경만들기(); }
    const 훈련X = () => 훈련.X.map(입력), 시험X = () => 시험.X.map(입력);
    let 캐시 = null;
    function 점검() {
      if (!캐시 || 캐시.의 !== 훈련) 캐시 = { 의: 훈련, tx: 훈련X(), vx: 시험X() }; return 캐시;
    }
    function 학습(n) {
      const c = 점검();
      for (let i = 0; i < n; i++) { trainEpoch(net, c.tx, 훈련.Y, lr, 16, r); 에포크++; if (에포크 % 2 === 0 || n === 1) 기록.push([에포크, lossOf(net, c.tx, 훈련.Y), lossOf(net, c.vx, 시험.Y)]); }
      if (기록.length > 600) 기록 = 기록.filter((_, i) => i % 2 === 0);
      갱신();
    }
    let 시계 = 0; loop((dt) => { if (!달림) return; 시계 += dt; if (시계 < 0.05) return; 시계 = 0; 학습(3); });
    function 갱신() {
      캐시 = null; const c = 점검();
      계기.set('ep', String(에포크)); 계기.set('tl', fmt(lossOf(net, c.tx, 훈련.Y), 3)); 계기.set('vl', fmt(lossOf(net, c.vx, 시험.Y), 3));
      계기.set('ta', fmt(accuracy(net, c.tx, 훈련.Y) * 100, 0) + '%'); 계기.set('va', fmt(accuracy(net, c.vx, 시험.Y) * 100, 0) + '%');
      계기.set('np', String(net.W.reduce((s, M) => s + M.length * M[0].length, 0) + net.B.reduce((s, v) => s + v.length, 0)));
      그림경.redraw(); 그림손.redraw();
    }

    root.append(
      say(p('드디어 신경망을 직접 설계해서 학습시켜 볼 시간이에요! 평면의 점들이 ', b('분홍'), '인지 ', b('파랑'), '인지 맞히는 문제예요. 배경색이 모델이 예측한 영역이고, 학습할수록 영역이 자료를 따라 변해요. 이 학습은 실제로 계산돼요 — 역전파와 경사 하강법이 그대로 돌아가요.')),
      card({ title: '실험실: 나만의 신경망 설계', emoji: '🎮', tag: '시뮬레이션' },
        p('점의 70% 로 학습(훈련 자료)하고 30% 는 모델이 한 번도 보지 못한 시험 자료예요(테두리 있는 점). 도전: ', b('나선 자료'), '를 풀어 보세요!'),
        lab(조작판(s종.el, s잡.el, h('div', {}, h('div', { style: { fontWeight: '800', marginBottom: '6px' } }, '입력 피처(모델이 받는 재료)'), 피처칸), s층.el, s뉴.el, s활.el, sLr.el,
          단추줄(button('▶ 학습', () => { 달림 = true; }, { kind: 'mint' }), button('⏸ 멈춤', () => { 달림 = false; }, { kind: 'ghost' }), button('👣 1 에포크', () => 학습(1), { kind: 'primary' }), button('🧹 가중치 초기화', () => { 시드++; 달림 = false; 신경만들기(); }, { kind: 'pink' }))),
          계기.el, cols(h('div', {}, 칸경계, 범례([['분홍 = 정답 0', '#ff6f91'], ['파랑 = 정답 1', '#4ea8de'], ['테두리 점 = 시험 자료', '#3a3550']])), h('div', {}, 칸손실, 범례([['훈련 손실', '#ff6f91'], ['시험 손실', '#8b7cf6']]))))),
      note('try', p('① 「동심원」은 입력 x₁, x₂ 만으로도 은닉 뉴런 3~4개면 풀려요. 은닉층을 0 으로 하면(뉴런 하나 = 직선) 왜 못 풀까요? ', h('br'), '② 같은 동심원인데 피처 x₁², x₂² 를 켜면 은닉층 없이도 풀려요! 「좋은 피처 = 문제를 쉽게 만든다」. ', h('br'), '③ 「나선」은 층 2~3 개, 뉴런 6~8 개, 에포크를 충분히 줘야 풀려요. ', h('br'), '④ 훈련 손실은 내려가는데 시험 손실이 올라가면 과적합의 신호예요(다음 레슨).')),
      formula({ title: '수식 해부: 신경망이 학습하는 방법',
        tex: String.raw`\textcolor{#ff6f91}{\theta} \leftarrow \textcolor{#ff6f91}{\theta} - \textcolor{#f6bd16}{\eta}\,\textcolor{#4ea8de}{\nabla_{\theta}}\,\textcolor{#8b7cf6}{\frac{1}{|B|}\sum_{i\in B}\ell\big(f_{\theta}(\mathbf{x}_i),\,y_i\big)}`,
        read: '파라미터 θ 를, 미니배치 B 의 평균 손실의 기울기 방향 반대로 η 만큼 옮긴다.',
        legend: [
          { sym: '\\theta', color: '#ff6f91', text: '모든 가중치와 편향. 「학습할 값 개수」 계기판이 이 개수예요' },
          { sym: '\\eta', color: '#f6bd16', text: '학습률 — 슬라이더. 너무 크면 손실이 출렁이고 너무 작으면 느려요' },
          { sym: '\\nabla_\\theta', color: '#4ea8de', text: '모든 파라미터에 대한 기울기(역전파가 한꺼번에 계산)' },
          { sym: 'B', color: '#8b7cf6', text: '미니배치 — 자료 전체 대신 16 개씩 묶어서 쓴다(확률적 경사 하강법)' },
          { sym: '\\ell', color: '#8b7cf6', text: '표본 하나의 손실(여기서는 교차 엔트로피)' },
        ],
        note: '자료를 한 바퀴 다 돈 것이 1 에포크예요. 에포크마다 자료를 섞어 미니배치로 나누어 θ 를 여러 번 고쳐요.' }),
      deeper('은닉 뉴런은 무엇을 배울까?',
        p('층이 하나 있을 때 은닉 뉴런 하나는 평면을 직선 하나로 가르는 「조각 판정기」 예요. 출력 뉴런은 이 조각 판정들을 합쳐서 최종 모양을 만들어요. 뉴런이 많을수록 더 복잡한 경계를 그릴 수 있지만 그만큼 자료의 잡음까지 외우기 쉬워요.'),
        p('더 깊은 층은 얕은 층이 만든 「조각」들을 다시 조합해요. 이미지 분류에서는 앞쪽이 선·모서리, 뒤쪽이 눈·코·얼굴 같은 점점 추상적인 모양을 배우는 것으로 알려져 있어요.')),
      quiz('u5-play', [
        { q: '동심원 자료를 은닉층 없이 x₁, x₂ 만으로 풀 수 없는 이유는?', options: ['뉴런 하나는 직선 하나로만 나눌 수 있어서', '자료가 너무 많아서', '활성화 함수가 없어서', '학습률이 낮아서'], answer: 0, explain: '은닉층 0 개는 로지스틱 회귀와 같아서 결정 경계가 직선이에요.' },
        { q: '동심원 자료에서 은닉층 없이도 풀게 해 주는 피처는?', options: ['x₁² 와 x₂²', 'x₁x₂', 'sin x₁', '없다'], answer: 0, explain: 'x₁² + x₂² 가 반지름의 제곱이라 한 직선으로 안과 밖이 갈려요.' },
        { q: '훈련 손실은 계속 줄지만 시험 손실이 오르기 시작했어요. 무슨 일일까요?', options: ['과적합', '학습률이 0 이다', '자료가 없다', '정상이다'], answer: 0, explain: '훈련 자료의 잡음까지 외우는 중이에요.' },
      ]),
    );

    const 그림경 = plot(칸경계, { height: 340, xmin: -1.2, xmax: 1.2, ymin: -1.2, ymax: 1.2, equal: true, pad: { l: 8, r: 8, t: 8, b: 8 } });
    그림경.render = () => {
      const g = 그림경, N = 36, M = [];
      for (let i = 0; i < N; i++) { const row = [], y = 1.2 - (2.4 * (i + 0.5)) / N; for (let j = 0; j < N; j++) row.push(forward(net, 입력([-1.2 + (2.4 * (j + 0.5)) / N, y])).out); M.push(row); }
      g.clear(); g.heat(M, { x0: -1.2, x1: 1.2, y0: -1.2, y1: 1.2, map: (t) => 섞기('#ffc2d3', '#bcdcf7', t) });
      const 점 = (D, 테두리) => D.X.forEach((q, i) => g.points([q], { color: D.Y[i] ? '#4ea8de' : '#ff6f91', r: 4.5, stroke: 테두리 ? '#3a3550' : '#fff', strokeWidth: 테두리 ? 2 : 1 }));
      점(훈련, false); 점(시험, true);
    };
    const 그림손 = plot(칸손실, { height: 340, xmin: 0, xmax: 100, ymin: 0, ymax: 1, xlabel: '에포크', ylabel: '손실' });
    그림손.render = () => {
      const g = 그림손; const 끝 = Math.max(20, 에포크), 높 = Math.max(0.8, ...기록.slice(0, 20).map((q) => Math.max(q[1], q[2])));
      g.setRange({ xmin: 0, xmax: 끝, ymin: 0, ymax: Math.min(1.6, 높 * 1.05) }); g.clear(); g.axes();
      if (기록.length > 1) { g.line(기록.map((q) => q[0]), 기록.map((q) => q[1]), { color: '#ff6f91', width: 3 }); g.line(기록.map((q) => q[0]), 기록.map((q) => q[2]), { color: '#8b7cf6', width: 3 }); }
    };
    만들기(); 신경만들기();
  },
};
