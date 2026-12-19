/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 9-4 마르코프 체인과 볼츠만 머신 맛보기 — 날씨 상태 기계를 걷게 하고, 분포가 정상 분포로 수렴하는 것을 본다. 깊이: MCMC.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt, rng, normalPdf } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { stepDist, stationary, mixingTime, bimodalTarget, metropolis } from './calc.js';
import { histogram } from '../u8-nlp/calc.js';

const 이름 = ['맑음', '흐림', '비'], 이모지 = ['☀️', '☁️', '🌧️'], 색깔 = ['#f6bd16', '#8e9bb5', '#4ea8de'];
const 위치 = [[-2.0, -0.9], [2.0, -0.9], [0, 1.6]];
const 기본 = [[0.7, 0.2, 0.1], [0.3, 0.4, 0.3], [0.2, 0.4, 0.4]];

export default {
  id: 'markov', title: '마르코프 체인과 볼츠만 머신 맛보기', emoji: '🌦️',
  summary: '내일은 오늘에만 달려 있다? 상태가 확률로 옮겨 다니는 기계를 오래 돌리면 어디로 수렴하는지 봐요.',
  render(root) {
    const P = 기본.map((r) => r.slice());
    let 시작 = 0, 현재 = 0, π = [1, 0, 0], 횟수 = [0, 0, 0], t = 0, 기록 = [], 재생 = null, 속도 = 3;
    const r = rng(Date.now() % 100000);
    const 슬 = [0, 1, 2].map((i) => [0, 1].map((j) => slider({ label: `${이름[i]} → ${이름[j]}`, min: 0, max: 1, step: 0.05, value: P[i][j], fmt: (v) => fmt(v, 2), color: 색깔[j], onInput: (v) => { P[i][j] = v; 정리(i, j); 초기화(false); } })));
    function 정리(i, j) { // 한 줄의 합이 1 이 되도록 — 셋째 칸 = 1 − 나머지
      if (P[i][0] + P[i][1] > 1) { const 다른 = j === 0 ? 1 : 0; P[i][다른] = Math.round((1 - P[i][j]) * 20) / 20; 슬[i][다른].set(P[i][다른], false); }
      P[i][2] = Math.max(0, 1 - P[i][0] - P[i][1]); 셋째표시[i].textContent = `${이름[i]} → ${이름[2]}  ${fmt(P[i][2], 2)}`;
    }
    const 셋째표시 = [0, 1, 2].map((i) => h('div', { style: { fontSize: '13px', color: 색깔[2], fontWeight: 700, margin: '-2px 0 4px' } }));
    const s시작 = segmented({ label: '시작 상태', options: 이름.map((n2, i) => ({ value: i, label: 이모지[i] + ' ' + n2 })), value: 시작, onChange: (v) => { 시작 = v; 초기화(false); } });
    const s속도 = slider({ label: '재생 속도', min: 1, max: 20, step: 1, value: 속도, fmt: (v) => v + '걸음/초', color: '#8b7cf6', onInput: (v) => { 속도 = v; } });
    const 계기 = readouts([{ key: 't', label: '지난 날수 t', color: 색.sky }, { key: 'tv', label: '정상 분포와의 거리(0이면 같음)', color: 색.pink }, { key: 'st', label: '정상 분포 π*', color: 색.mint }, { key: 'mix', label: '거리 1% 아래가 되는 날수', color: 색.lilac }]);
    const 그림칸 = h('div'), 막대칸 = h('div'), 기록칸 = h('div', { style: { fontSize: '22px', letterSpacing: '2px', minHeight: '34px', wordBreak: 'break-all' } });
    const 프리셋 = (글, M) => button(글, () => { M.forEach((row, i) => { P[i] = row.slice(); 슬[i][0].set(row[0], false); 슬[i][1].set(row[1], false); 정리(i, 0); }); 초기화(false); }, { kind: 'ghost' });

    function 한걸음() {
      let u = r.rand(), j = 0; while (j < 2 && u > P[현재][j]) { u -= P[현재][j]; j++; }
      현재 = j; 횟수[j]++; 기록.push(j); if (기록.length > 36) 기록.shift(); π = stepDist(π, P); t++;
    }
    function 초기화(필요없음) {
      if (재생) { 재생(); 재생 = null; b재생.textContent = '▶ 걷기 시작'; }
      현재 = 시작; π = [0, 0, 0]; π[시작] = 1; 횟수 = [0, 0, 0]; 횟수[시작] = 1; t = 0; 기록 = [시작]; 갱신();
    }
    const b재생 = button('▶ 걷기 시작', () => {
      if (재생) { 재생(); 재생 = null; b재생.textContent = '▶ 걷기 시작'; return; }
      b재생.textContent = '⏸ 멈추기'; let acc = 0;
      재생 = loop((dt) => { acc += dt * 속도; while (acc >= 1) { 한걸음(); acc -= 1; } 갱신(); });
    }, { kind: 'primary' });
    const b한 = button('➡ 한 걸음', () => { 한걸음(); 갱신(); }, { kind: 'ghost' });
    const b빨리 = button('⏭ 200걸음 빨리', () => { for (let i = 0; i < 200; i++) 한걸음(); 갱신(); }, { kind: 'pink' });
    const b리셋 = button('↺ 처음 상태로', () => 초기화(false), { kind: 'ghost' });

    function 갱신() {
      const st = stationary(P), tv = 0.5 * π.reduce((s, v, i) => s + Math.abs(v - st[i]), 0), mt = mixingTime(P, 시작, 0.01, 2000);
      계기.set('t', String(t)); 계기.set('tv', fmt(tv, 3)); 계기.set('st', `[${st.map((v) => fmt(v, 2)).join(', ')}]`); 계기.set('mix', isFinite(mt) ? mt + '일' : '2000일 넘음');
      fill(기록칸, 기록.map((s) => 이모지[s]).join(' '));
      그림.redraw(); 막대.redraw();
    }

    root.append(
      say(p('오늘 날씨가 「맑음」이면 내일은 어떨까요? 어제·그제까지 다 따질 필요 없이 ', b('오늘만 보고'), ' 내일을 확률로 정한다고 해 봐요. 이런 규칙을 ', b('마르코프 체인'), '이라고 해요. 「미래는 현재에만 달려 있다」는 단순한 가정인데도 아주 강력해요.'),
        p('화살표에 적힌 숫자가 ', em('오늘 → 내일의 전이 확률'), '이에요. 한 상태에서 나가는 확률의 합은 늘 1!')),
      card({ title: '실험실: 날씨 기계 걷게 하기', emoji: '🌦️', tag: '시뮬레이션' },
        p('슬라이더로 전이 확률을 바꾸고(셋째 칸은 합이 1 이 되도록 자동), 「걷기 시작」을 눌러요. 동그라미가 오늘의 날씨고, 화살표가 굵을수록 그쪽으로 갈 확률이 커요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } }, h('div', { class: 'btn-row' }, 프리셋('기본', 기본), 프리셋('변덕쟁이(모두 1/3)', [[1 / 3, 1 / 3, 1 / 3], [1 / 3, 1 / 3, 1 / 3], [1 / 3, 1 / 3, 1 / 3]]), 프리셋('붙박이(잘 안 변함)', [[0.95, 0.05, 0], [0.05, 0.9, 0.05], [0, 0.05, 0.95]])),
          ...[0, 1, 2].map((i) => h('div', { style: { padding: '6px 8px', border: '2px solid #efe8fa', borderRadius: '12px', margin: '3px 0' } }, 슬[i][0].el, 슬[i][1].el, 셋째표시[i])), s시작.el),
          계기.el, 그림칸,
          h('div', { class: 'btn-row', style: { margin: '8px 0' } }, b재생, b한, b빨리, b리셋), s속도.el,
          h('div', { style: { fontWeight: 700, margin: '8px 0 2px' } }, '최근 날씨 기록'), 기록칸)),
      card({ title: '분포가 어디로 수렴할까? (멱 반복)', emoji: '📊', tag: '막대' },
        p('하늘색 막대는 「t 일 뒤 각 날씨일 ', b('확률'), '」(수식으로 계산, π ← πP 를 반복), 분홍 막대는 「실제로 걸은 날들 중 그 날씨였던 ', b('비율'), '」이에요. 노란 선이 정상 분포예요. 걸음이 쌓일수록 둘 다 노란 선으로 모여요!'), 막대칸),
      note('idea', p('「시작 상태」를 바꿔도 결국 같은 분포(노란 선)로 가요 — 처음의 기억을 잃어요. 이 분포가 ', b('정상 분포'), '예요. 「붙박이」 프리셋에서는 수렴에 훨씬 오래 걸려요(위 계기판의 「1% 아래 날수」 비교). 전이 확률이 클수록 빨리 섞여요.')),
      formula({ title: '수식 해부: 마르코프 체인의 분포와 정상 분포',
        tex: String.raw`\textcolor{#4ea8de}{\boldsymbol\pi_{t+1}} = \textcolor{#4ea8de}{\boldsymbol\pi_t}\,\textcolor{#ff6f91}{P},\qquad \textcolor{#ff6f91}{P_{ij}} = \Pr(X_{t+1}=j\mid X_t=i),\qquad \textcolor{#2ec4a0}{\boldsymbol\pi^*} = \textcolor{#2ec4a0}{\boldsymbol\pi^*}P \ \text{ 그리고 } \sum_j P_{ij}=1`,
        read: 't+1 일의 분포는 t 일의 분포에 전이 행렬 P 를 곱한 것. P 의 i,j 칸은 i 에서 j 로 갈 확률. 정상 분포 π* 는 P 를 곱해도 변하지 않는 분포.',
        legend: [
          { sym: '\\boldsymbol\\pi_t', color: '#4ea8de', text: 't 일째 각 상태일 확률의 목록(합 1). 막대그래프의 하늘색' },
          { sym: 'P_{ij}', color: '#ff6f91', text: '전이 확률 — 슬라이더로 정한 숫자. 각 줄의 합은 1(행 확률 행렬)' },
          { sym: '\\boldsymbol\\pi^*=\\boldsymbol\\pi^*P', color: '#2ec4a0', text: '정상 분포 — 한 걸음 더 가도 변하지 않는 분포. P 의 「고유값 1 인 왼쪽 고유벡터」(6단원 고유벡터!)' },
          { sym: '\\boldsymbol\\pi_t\\to\\boldsymbol\\pi^*', color: '#f6bd16', text: '충분히 섞이는 체인은 시작이 무엇이든 π* 로 수렴한다 — 구글 페이지랭크의 바탕 원리' },
        ],
        note: '벡터 π 에 행렬 P 를 계속 곱하는 것을 「멱 반복(power iteration)」이라 해요. 구글 페이지랭크(3단원)도 같은 방법으로 「가장 자주 방문되는 페이지」의 분포를 구해요.' }),
      deeper('🎲 MCMC 와 볼츠만 머신 — 마르코프 체인으로 분포에서 뽑기',
        p('거꾸로 생각해 봐요. 우리가 뽑고 싶은 분포 p(x)가 복잡해서 직접 뽑을 수 없다면? p(x)를 ', b('정상 분포로 갖는 마르코프 체인'), '을 만들어 오래 걷게 하면, 걸은 자리들이 p(x)에서 뽑은 표본처럼 돼요. 이것이 ', b('MCMC'), '(마르코프 체인 몬테카를로)예요.'),
        p('메트로폴리스 방법: 지금 x 에서 조금 옮긴 후보 x′ 를 제안하고, 확률 min(1, p(x′)/p(x)) 로 받아들여요(더 확률 높은 곳은 항상 받아들임). 아래 두 봉우리 분포(정확히 60:40)를 뽑아 봐요.'),
        ((() => {
          let w = 1.0; const 읽음 = readouts([{ key: 'rate', label: '받아들인 비율', color: 색.mint }, { key: 'left', label: '왼쪽 봉우리 비율(정답 60%)', color: 색.pink }]);
          const 칸 = h('div'); const sW = slider({ label: '제안 걸음 크기 w', min: 0.1, max: 6, step: 0.1, value: w, fmt: (v) => fmt(v, 1), color: '#ff8a5c', onInput: (v) => { w = v; 돌리기(); } });
          let xs = [];
          const g = { 그림: null };
          const 돌리기 = () => { const m = metropolis(bimodalTarget, 4000, w, 0, rng(31)); xs = m.xs; 읽음.set('rate', fmt(m.rate * 100, 0) + '%'); 읽음.set('left', fmt((xs.filter((x) => x < 0.1).length / xs.length) * 100, 0) + '%'); g.그림 && g.그림.redraw(); };
          queueMicrotask(() => {
            g.그림 = plot(칸, { height: 230, xmin: -6, xmax: 6, ymin: 0, ymax: 0.6, xlabel: 'x', ylabel: '밀도' });
            g.그림.render = () => { const bins = 40, lo = -6, hi = 6, wd = (hi - lo) / bins, c = histogram(xs, bins, lo, hi), hh = c.map((v) => v / (xs.length * wd)); g.그림.setRange({ xmin: -6, xmax: 6, ymin: 0, ymax: Math.max(0.5, ...hh) * 1.1 }); g.그림.clear(); g.그림.axes(); g.그림.bars(c.map((_, i) => lo + wd * (i + 0.5)), hh, wd, { color: 색.sky }); g.그림.fn(bimodalTarget, { color: 색.pink, width: 3 }); };
            돌리기();
          });
          return h('div', {}, sW.el, 읽음.el, 칸, p('w 가 너무 작으면 두 봉우리 사이를 못 건너 한쪽에 갇히고, 너무 크면 대부분 거절돼요. 적당한 크기(1~3)가 좋아요.'));
        })()),
        p(b('볼츠만 머신'), ': 0/1 뉴런들이 서로 에너지 E 로 연결된 모델이에요. 상태의 확률은 p ∝ e^(−E)(낮은 에너지일수록 흔함). 이 분포에서 뽑기 위해 뉴런을 하나씩 확률적으로 뒤집는 ', b('깁스 샘플링'), '(마르코프 체인!)을 써요. 오래 돌려 정상 분포에 가까워지면 그 상태가 표본이에요. 딥러닝 이전의 대표 생성 모델이었고, 요즘도 확산 모델의 역과정이 「마르코프 체인」이라는 점에서 뿌리가 이어져요.')),
      quiz('u9-markov', [
        { q: '마르코프 체인에서 내일의 확률을 정하는 데 필요한 것은?', options: ['오늘의 상태', '지난 한 달 전체의 기록', '시작한 날의 상태', '아무 정보도 필요 없다'], answer: 0, explain: '「미래는 현재에만 달려 있다」가 마르코프 성질이에요.' },
        { q: '전이 행렬 P 의 한 줄(행)의 합은?', options: ['항상 1', '항상 0', '상태 개수', '정해져 있지 않다'], answer: 0, explain: '한 상태에서 어딘가로는 반드시 가므로 확률의 합이 1 이에요.' },
        { q: '시작 상태를 바꿔도 오래 걷다 보면 같은 분포에 이르는 것을 무엇이라 할까요?', options: ['정상 분포로의 수렴', '과적합', '경사 소실', '정규화'], answer: 0, explain: '충분히 섞이는 체인은 처음을 잊고 정상 분포 π* 로 가요.' },
      ]),
    );

    const 그림 = plot(그림칸, { height: 330, xmin: -3.4, xmax: 3.4, ymin: -2.4, ymax: 2.9, equal: true, pad: { l: 6, r: 6, t: 6, b: 6 } });
    그림.render = () => {
      그림.clear('#fffdf8'); const R = 0.55;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const pr = P[i][j]; if (pr < 0.005) continue;
        const [x1, y1] = 위치[i], [x2, y2] = 위치[j];
        if (i === j) { const 방향 = i === 2 ? [0, 1] : [i === 0 ? -0.8 : 0.8, -0.6], cx = x1 + 방향[0] * 0.85, cy = y1 + 방향[1] * 0.85; 그림.circle(cx, cy, 0.32, { stroke: 색깔[j], width: 1.5 + 9 * pr }); 그림.text(cx + 방향[0] * 0.55, cy + 방향[1] * 0.45, fmt(pr, 2), { size: 13, bold: true, color: '#5a5278' }); continue; }
        const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy * 0.2, ny = ux * 0.2;
        그림.arrow(x1 + ux * R + nx, y1 + uy * R + ny, x2 - ux * R + nx, y2 - uy * R + ny, { color: 색깔[j], width: 1.5 + 9 * pr, head: 10 + 8 * pr });
        그림.text((x1 + x2) / 2 + nx * 2.1, (y1 + y2) / 2 + ny * 2.1, fmt(pr, 2), { size: 13, bold: true, color: '#5a5278', bg: 'rgba(255,253,248,0.85)' });
      }
      for (let i = 0; i < 3; i++) { const on = i === 현재; 그림.circle(위치[i][0], 위치[i][1], R, { fill: 색깔[i], alpha: on ? 0.9 : 0.35, stroke: on ? '#3a3550' : 색깔[i], width: on ? 5 : 2 }); 그림.text(위치[i][0], 위치[i][1] + 0.05, 이모지[i], { size: on ? 34 : 26 }); 그림.text(위치[i][0], 위치[i][1] - 0.85, 이름[i], { size: 14, bold: true }); }
    };
    const 막대 = plot(막대칸, { height: 270, xmin: 0.4, xmax: 3.6, ymin: 0, ymax: 1, ylabel: '확률/비율' });
    막대.render = () => {
      const st = stationary(P), 합 = 횟수.reduce((a, v) => a + v, 0), 비 = 횟수.map((v) => v / Math.max(1, 합));
      막대.setRange({ xmin: 0.4, xmax: 3.6, ymin: 0, ymax: Math.max(0.5, ...st, ...π, ...비) * 1.2 }); 막대.clear(); 막대.axes({ xticks: false });
      [0, 1, 2].forEach((i) => {
        막대.bars([i + 1 - 0.18], [π[i]], 0.32, { color: 색.sky }); 막대.bars([i + 1 + 0.18], [비[i]], 0.32, { color: 색.pink });
        막대.seg(i + 1 - 0.4, st[i], i + 1 + 0.4, st[i], { color: '#f6bd16', width: 4 });
        막대.text(i + 1, 막대.invY(막대.H - 막대.o.pad.b + 14), 이모지[i] + ' ' + 이름[i], { size: 13 });
      });
      막대.text(3.5, 막대.o.ymax * 0.93, '하늘색 = 확률 πₜ   분홍 = 걸은 비율   노랑 선 = 정상 분포', { size: 12, align: 'right', color: '#7c7491' });
    };
    정리(0, 0); 정리(1, 0); 정리(2, 0); 초기화(false);
  },
};
