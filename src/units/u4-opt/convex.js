/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 4-3 볼록 최적화와 지역 최솟값 — 1차원·3차원 풍경에서 여러 시작점으로 굴러 내려가 보고, 공짜 점심은 없다는 것을 계산으로 본다.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색, 팔레트 } from '../../lib/plot.js';
import { scene3d } from '../../lib/three3d.js';
import { rng, fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { 풍경1, 풍경2, globalMin1d, globalMin2d, compare1d } from './calc.js';
import { 조작판, 단추줄, 표 } from './parts.js';

export default {
  id: 'convex', title: '볼록 최적화와 지역 최솟값', emoji: '⛰️',
  summary: '그릇 모양이면 어디서 출발해도 바닥에 닿아요. 울퉁불퉁하면? 운이 필요해져요.',
  render(root) {
    const r = rng(11);
    /* ── 실험실 1: 볼록의 정의(현) ── */
    let 종류 = 'bumpy', a = -3, c = 1.5, lr1 = 0.1;
    const F = () => 풍경1[종류];
    const s종류 = segmented({ label: '풍경', options: [{ value: 'bowl', label: '🥣 볼록 그릇' }, { value: 'bumpy', label: '🌄 울퉁불퉁' }], value: 종류, onChange: (v) => { 종류 = v; 공들 = []; 전역갱신(); 그림1.redraw(); } });
    const sA = slider({ label: '점 A 의 위치', min: -6, max: 6, step: 0.1, value: a, fmt: (v) => fmt(v, 1), color: '#ff6f91', onInput: (v) => { a = v; 그림1.redraw(); } });
    const sB = slider({ label: '점 B 의 위치', min: -6, max: 6, step: 0.1, value: c, fmt: (v) => fmt(v, 1), color: '#4ea8de', onInput: (v) => { c = v; 그림1.redraw(); } });
    const 계기1 = readouts([{ key: 'chord', label: '두 점을 잇는 줄이 곡선 위에 있나?', color: '#8b7cf6' }, { key: 'conv', label: '이 풍경은 볼록 함수?', color: '#2ec4a0' }]);
    const 칸1 = h('div');
    let gm = globalMin1d(F().f, -6, 6);
    const 전역갱신 = () => { gm = globalMin1d(F().f, -6, 6); };

    /* ── 실험실 2: 1차원 공 굴리기 ── */
    let 공들 = [], 누적 = 0;
    const sLr1 = slider({ labelTex: '\\eta', label: '학습률(한 걸음의 크기)', min: 0.02, max: 0.5, step: 0.01, value: lr1, fmt: (v) => fmt(v, 2), color: '#f6bd16', onInput: (v) => { lr1 = v; } });
    const 계기2 = readouts([{ key: 'n', label: '굴린 공', color: 색.sky }, { key: 'g', label: '전역 최솟값에 도착', color: '#2ec4a0' }, { key: 'l', label: '지역 최솟값에 갇힘', color: '#ff8a5c' }]);
    const 공추가 = (x) => { 공들.push({ x, trail: [x], 끝: false, 색: 팔레트[공들.length % 8], 걸음: 0 }); 그림1.redraw(); };
    loop((dt) => {
      누적 += dt; if (누적 < 0.035) return; 누적 = 0;
      let 움직임 = false;
      for (const 공 of 공들) {
        if (공.끝) continue;
        const g = F().df(공.x);
        if (Math.abs(g) < 1e-4 || 공.걸음 > 500 || Math.abs(공.x) > 30) { 공.끝 = true; continue; }
        공.x -= lr1 * g; 공.trail.push(공.x); 공.걸음++; 움직임 = true;
      }
      if (움직임) 그림1.redraw();
    });

    /* ── 실험실 3: 3차원 ── */
    let 면종류 = 'bumpy', lr2 = 0.25, 공3 = [], 누적3 = 0;
    const s면 = segmented({ label: '풍경', options: [{ value: 'bowl', label: '🥣 볼록 그릇' }, { value: 'bumpy', label: '🌄 울퉁불퉁' }], value: 면종류, onChange: (v) => { 면종류 = v; 면.update(풍경2[v].f); gm2 = globalMin2d(풍경2[v].f, 3.2); 비우기3(); } });
    const sLr2 = slider({ labelTex: '\\eta', label: '학습률', min: 0.05, max: 0.8, step: 0.01, value: lr2, fmt: (v) => fmt(v, 2), color: '#f6bd16', onInput: (v) => { lr2 = v; } });
    const 계기3 = readouts([{ key: 'n', label: '굴린 공', color: 색.sky }, { key: 'g', label: '가장 깊은 곳(전역)', color: '#2ec4a0' }, { key: 'l', label: '얕은 구덩이(지역)', color: '#ff8a5c' }]);
    const 칸3 = h('div');
    let gm2 = null, 면 = null, s3 = null;
    function 비우기3() { for (const q of 공3) { s3.remove(q.ball); s3.remove(q.line); } 공3 = []; 계기3갱신(); }
    function 굴리기3(k) {
      for (let i = 0; i < k; i++) {
        const x = (r.rand() * 2 - 1) * 2.8, y = (r.rand() * 2 - 1) * 2.8, 색c = 팔레트[공3.length % 8];
        const ball = s3.ball([x, y, 풍경2[면종류].f(x, y) + 0.1], { color: 색c, r: 0.1 });
        const line = s3.line([[x, y, 풍경2[면종류].f(x, y) + 0.05]], { color: 색c });
        공3.push({ x, y, ball, line, pts: [[x, y, 풍경2[면종류].f(x, y) + 0.05]], 끝: false, 걸음: 0 });
      }
      계기3갱신();
    }
    function 계기3갱신() {
      const 끝 = 공3.filter((q) => q.끝), 전 = 끝.filter((q) => 풍경2[면종류].f(q.x, q.y) - gm2.f < 0.06).length;
      계기3.set('n', `${공3.length}개 (도착 ${끝.length})`); 계기3.set('g', 전 + '개'); 계기3.set('l', (끝.length - 전) + '개');
    }
    loop((dt) => {
      if (!s3) return; 누적3 += dt; if (누적3 < 0.03) return; 누적3 = 0;
      const S = 풍경2[면종류]; let 바뀜 = false;
      for (const q of 공3) {
        if (q.끝) continue;
        const [gx, gy] = S.grad(q.x, q.y);
        if (Math.hypot(gx, gy) < 1e-3 || q.걸음 > 600) { q.끝 = true; 바뀜 = true; continue; }
        q.x -= lr2 * gx; q.y -= lr2 * gy; q.걸음++;
        const z = S.f(q.x, q.y) + 0.06; q.pts.push([q.x, q.y, z]); q.ball.position.set(q.x, q.y, z + 0.05); q.line.setPoints(q.pts);
      }
      if (바뀜) 계기3갱신();
    });

    /* ── 실험실 4: 공짜 점심은 없다 ── */
    let 예산 = 20;
    const s예산 = slider({ label: '계산 예산(함수를 계산할 수 있는 횟수)', min: 5, max: 100, step: 5, value: 예산, color: '#8b7cf6', onInput: (v) => { 예산 = v; 점심표(); } });
    const 칸4 = h('div');
    function 점심표() {
      const 결과 = ['bowl', 'bumpy'].map((k) => compare1d(풍경1[k].f, 풍경1[k].df, -6, 6, 예산, 0.3, 250, 5));
      const 이름 = { gd: '🎯 한 곳에서 출발 — 경사 하강법', random: '🎲 무작위로 찍어 보기', multi: '🚀 5곳에서 나눠 출발 — 경사 하강법' };
      const 막대 = (v, max) => h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' } }, h('div', { style: { height: '12px', width: Math.max(2, 100 * Math.min(1, v / max)) + 'px', background: '#ff8a5c', borderRadius: '6px' } }), fmt(v, 2));
      const 최대 = Math.max(0.5, ...결과.flatMap((x) => [x.gd, x.random, x.multi]));
      fill(칸4, 표(['방법', '🥣 볼록 그릇에서 평균 아쉬움', '🌄 울퉁불퉁에서 평균 아쉬움'], ['gd', 'random', 'multi'].map((m) => [이름[m], 막대(Math.max(0, 결과[0][m]), 최대), 막대(Math.max(0, 결과[1][m]), 최대)])));
    }

    root.append(
      say(p('언덕과 골짜기가 있는 풍경에서 ', b('가장 낮은 곳'), '을 찾는다고 상상해 봐요. 눈을 가린 채 발밑의 경사만 느끼며 내리막으로 걷는 것(경사 하강법)이 방법이에요.'),
        p('풍경이 ', em('큰 그릇 하나'), '라면 어디서 시작해도 바닥에 도착해요. 하지만 ', em('작은 구덩이가 여러 개'), '라면? 인공지능의 학습(손실 줄이기)이 바로 이 문제예요.')),
      card({ title: '실험실 1·2: 줄을 그어 보고(볼록), 공을 굴려 보기', emoji: '📏', tag: '직접 해 보기' },
        p('곡선 위의 두 점 A, B 를 잇는 줄이 ', b('항상 곡선 위쪽'), '에 있으면 그 구간이 볼록해요. 그릇은 어디서나 그렇고, 울퉁불퉁한 곡선은 어떤 곳에서 줄이 곡선 ', em('아래로'), ' 내려가요. 그래프를 눌러 공을 놓거나 버튼으로 8개를 한꺼번에 굴려 보세요!'),
        lab(조작판(s종류.el, sA.el, sB.el, sLr1.el, 단추줄(button('🎲 공 8개 굴리기', () => { for (let i = 0; i < 8; i++) 공추가(r.rand() * 11 - 5.5); }, { kind: 'primary' }), button('🧹 공 지우기', () => { 공들 = []; 그림1.redraw(); }, { kind: 'ghost' }))), 계기1.el, 계기2.el, 칸1)),
      note('try', p('그래프를 눌러 같은 자리에서 다시 출발해도 항상 같은 구덩이로 가요 — 경사 하강법은 ', b('시작점이 운명'), '을 결정해요. 학습률을 키워 보면 구덩이를 건너뛰기도 해요.')),
      card({ title: '실험실 3: 3차원 풍경에서 굴리기', emoji: '🏔️', tag: '3D' },
        p('색이 낮을수록 깊은 곳이에요. 공을 여러 개 굴려 몇 개가 가장 깊은 구덩이에 닿는지 세어 보세요.'),
        lab(조작판(s면.el, sLr2.el, 단추줄(button('🎲 공 6개 굴리기', () => 굴리기3(6), { kind: 'primary' }), button('🧹 비우기', 비우기3, { kind: 'ghost' }))), 계기3.el, 칸3)),
      formula({ title: '수식 해부: 볼록 함수의 정의',
        tex: String.raw`f\big(\textcolor{#8b7cf6}{\lambda} \textcolor{#ff6f91}{x_1} + (1-\textcolor{#8b7cf6}{\lambda})\textcolor{#4ea8de}{x_2}\big) \ \le\ \textcolor{#8b7cf6}{\lambda} f(\textcolor{#ff6f91}{x_1}) + (1-\textcolor{#8b7cf6}{\lambda}) f(\textcolor{#4ea8de}{x_2}),\quad 0\le \textcolor{#8b7cf6}{\lambda}\le 1`,
        read: '두 점 사이의 어느 곳에서 잰 함숫값이든, 두 점의 함숫값을 이은 줄(현)보다 낮거나 같다.',
        legend: [
          { sym: 'x_1,\\ x_2', color: '#ff6f91', text: '실험실 1 의 점 A, B. 파랑이 B, 분홍이 A' },
          { sym: '\\lambda', color: '#8b7cf6', text: '0~1 사이 비율 — A 에서 B 로 가는 길의 몇 % 지점인가' },
          { sym: 'f(\\lambda x_1+(1-\\lambda)x_2)', color: '#3a3550', text: '두 점 사이 곡선의 실제 높이' },
          { sym: '\\lambda f(x_1)+(1-\\lambda)f(x_2)', color: '#8b7cf6', text: '두 점의 높이를 이은 직선(줄)의 높이' },
        ],
        note: '그릇처럼 어느 두 점을 골라도 줄이 곡선 위에 있으면 볼록 함수예요. 실험실 1 에서 「울퉁불퉁」을 고르고 A, B 를 움직여 줄이 곡선 아래로 파고드는 순간을 찾아 보세요.' }),
      formula({ title: '수식 해부: 경사 하강법 갱신식',
        tex: String.raw`\textcolor{#ff6f91}{\theta_{\text{new}}} = \textcolor{#ff6f91}{\theta} - \textcolor{#f6bd16}{\eta}\,\textcolor{#4ea8de}{\nabla f(\theta)}`,
        read: '새 위치 = 지금 위치 − 학습률 × 기울기. 기울기의 반대쪽(내리막)으로 η 만큼 걷는다.',
        legend: [
          { sym: '\\theta', color: '#ff6f91', text: '지금 서 있는 위치(AI 에서는 모델의 매개변수)' },
          { sym: '\\nabla f(\\theta)', color: '#4ea8de', text: '그곳의 기울기 — 가장 가파르게 올라가는 방향. 마이너스를 붙여 내려간다' },
          { sym: '\\eta', color: '#f6bd16', text: '학습률 — 한 걸음의 크기. 너무 크면 건너뛰고 너무 작으면 하염없다' },
        ],
        note: '바닥에서는 기울기가 0 이 되어 공이 멈춰요. 그런데 「기울기 0」은 전역 최솟값에서도, 지역 최솟값에서도 일어나요.' }),
      note('fact', p(b('볼록 함수'), '에서는 「지역 최솟값 = 전역 최솟값」이에요. 선형 회귀의 손실(MSE)이 이 경우라서 정답이 하나로 정해져요. 반면 신경망의 손실은 대개 울퉁불퉁(비볼록)이라 어떤 구덩이에 도착하느냐가 시작점과 학습 설정에 달려 있어요.')),
      card({ title: '실험실 4: 공짜 점심은 없다 (No Free Lunch)', emoji: '🍱', tag: '시뮬레이션' },
        p('같은 계산 예산으로 세 방법의 ', b('평균 아쉬움'), '(찾은 값 − 진짜 최솟값, 작을수록 좋음)을 250번씩 시험해서 평균 냈어요.'),
        lab(조작판(s예산.el), 칸4)),
      note('idea', p('볼록 그릇에서는 경사 하강법이 압승이에요. 하지만 울퉁불퉁에서는 한 곳에서만 출발한 경사 하강법이 오히려 가장 불리하고, 여러 곳에서 출발하거나 무작위로 찍는 쪽이 나아요. ', b('모든 문제에서 늘 이기는 만능 방법은 없다'), '는 것이 「공짜 점심은 없다」 정리의 생각이에요. 문제의 모양에 맞는 방법을 골라야 해요.')),
      deeper('10.4 신경망 손실은 왜 그래도 잘 풀릴까?',
        p('매개변수가 수백만 개인 고차원에서는 「모든 방향이 동시에 오르막인 지점(지역 최솟값)」이 아주 드물어요. 대부분의 기울기 0 지점은 어느 방향은 오르고 어느 방향은 내리는 ', b('안장점'), '이고, 모멘텀·잡음이 그곳을 빠져나가게 도와요.'),
        p('또 얕고 좁은 구덩이보다 ', b('넓고 평평한 골짜기'), '가 새 데이터에도 잘 맞는 경우가 많다고 알려져 있어요. 그래서 학습률 조절, 모멘텀, 여러 번 시작(앙상블) 같은 요령을 써요. 경사 하강법은 다음 단원에서 3D 로 직접 만져 봐요.')),
      quiz('u4-convex', [
        { q: '볼록 함수에 대해 맞는 것은?', options: ['지역 최솟값이 곧 전역 최솟값이다', '최솟값이 여러 개일 수밖에 없다', '기울기가 0 인 곳이 없다', '경사 하강법을 쓸 수 없다'], answer: 0, explain: '그릇 모양이라 바닥이 하나뿐이에요.' },
        { q: '울퉁불퉁한 풍경에서 경사 하강법이 전역 최솟값을 놓치는 가장 큰 이유는?', options: ['시작점 근처의 얕은 구덩이에 갇히기 때문', '학습률이 항상 너무 커서', '기울기를 계산할 수 없어서', '풍경이 평평해서'], answer: 0, explain: '내리막만 따라가니 가까운 구덩이에서 멈춰요.' },
        { q: '「공짜 점심은 없다」가 말하는 것은?', options: ['모든 문제에서 최고인 만능 최적화 방법은 없다', '컴퓨터는 공짜로 쓸 수 없다', '학습률을 키우면 손해다', '볼록 문제는 풀 수 없다'], answer: 0, explain: '문제 모양에 따라 잘 맞는 방법이 달라요.' },
      ]),
    );

    const 그림1 = plot(칸1, { height: 320, xmin: -6, xmax: 6, ymin: -3, ymax: 12, xlabel: 'x', ylabel: 'f(x)' });
    그림1.render = () => {
      const g = 그림1, f = F().f, fa = f(a), fc = f(c);
      g.clear(); g.axes();
      const ctx = g.ctx, pad = g.o.pad;
      ctx.save(); ctx.beginPath(); ctx.rect(pad.l, pad.t, g.W - pad.l - pad.r, g.H - pad.t - pad.b); ctx.clip();
      g.fn(f, { color: '#6a4c93', width: 4, n: 500 });
      g.seg(a, fa, c, fc, { color: '#8b7cf6', width: 3.5, dash: [8, 5] });
      for (const v of [a, c]) g.seg(v, -3, v, f(v), { color: '#d8cfe8', width: 1.5, dash: [3, 4] });
      for (const q of 공들) {
        g.line(q.trail, q.trail.map(f), { color: q.색, width: 2, alpha: 0.5 });
        g.points([[q.x, f(q.x)]], { color: q.색, r: 8 });
      }
      g.points([[a, fa]], { color: '#ff6f91', r: 7 }); g.points([[c, fc]], { color: '#4ea8de', r: 7 });
      g.points([[gm.x, gm.f]], { color: '#2ec4a0', r: 5, stroke: '#2ec4a0' });
      ctx.restore();
      g.text(gm.x, gm.f - 0.9, '전역 최솟값', { color: '#13866a', bold: true, size: 12 });
      // 현이 곡선 위에 있나 — 사이 여러 점에서 확인
      let 위 = true; for (let t = 0; t <= 1; t += 0.01) { const x = a * (1 - t) + c * t; if (f(x) > fa * (1 - t) + fc * t + 1e-9) { 위 = false; break; } }
      계기1.set('chord', 위 ? '⭕ 곡선 위(볼록한 구간)' : '❌ 줄이 곡선 아래로 내려감');
      let 볼록 = true; for (let x = -6; x <= 6; x += 0.05) if (f(x + 0.01) + f(x - 0.01) - 2 * f(x) < -1e-9) { 볼록 = false; break; }
      계기1.set('conv', 볼록 ? '⭕ 볼록 함수' : '❌ 볼록이 아님');
      const 끝 = 공들.filter((q) => q.끝), 전 = 끝.filter((q) => Math.abs(q.x - gm.x) < 0.2).length;
      계기2.set('n', `${공들.length}개 (도착 ${끝.length})`); 계기2.set('g', 전 + '개'); 계기2.set('l', (끝.length - 전) + '개');
    };
    그림1.onPointer({ down: (x) => { if (x >= -6 && x <= 6) 공추가(x); } });

    s3 = scene3d(칸3, { height: 400, camera: [5.6, -6.2, 5] });
    s3.grid(6.4, 12); s3.axes(3.2, { labels: ['x', 'y', 'f'] });
    면 = s3.surface(풍경2[면종류].f, { range: 3.2, n: 70, opacity: 0.9 });
    gm2 = globalMin2d(풍경2[면종류].f, 3.2);
    계기3갱신();
    점심표();
  },
};
