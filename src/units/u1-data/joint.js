/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 1-5 결합 확률 밀도 함수 — 두 변수(키·몸무게)를 함께 보는 3D 「확률 산」. 상관계수 ρ 를 바꾸면 산이 비스듬해진다.
import { h, p, b, em, say, card, lab, slider, readouts, formula, quiz, note, deeper, toggle } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { scene3d } from '../../lib/three3d.js';
import { rng, fmt } from '../../lib/math.js';
import { biNormal } from './calc.js';


export default {
  id: 'joint', title: '결합 확률 밀도 — 확률의 산', emoji: '🏔️',
  summary: '변수가 두 개면 확률은 「곡선」이 아니라 「산」이 돼요. 3D 로 돌려 봐요.',
  render(root) {
    let sx = 1, sy = 1, rho = 0.6, 자르기 = 0, 점보기 = true;
    const r = rng(9);
    const 정규쌍 = () => { const z1 = r.normal(), z2 = r.normal(); return [sx * z1, sy * (rho * z1 + Math.sqrt(1 - rho * rho) * z2)]; };
    let 점들 = [];
    const 다시뽑기 = () => { 점들 = Array.from({ length: 400 }, 정규쌍); };
    다시뽑기();
    const 계기 = readouts([{ key: 'top', label: '산꼭대기 높이 f(0,0)', color: 색.pink }, { key: 'rho', label: '상관계수 ρ', color: 색.lilac }, { key: 'cond', label: 'x=자른 값일 때 y 의 평균', color: 색.mint }]);
    const 다시 = () => { 다시뽑기(); 면.update((x, y) => biNormal(x, y, sx, sy, rho) * 10); 점구름.setPoints(점보기 ? 점들.map(([x, y]) => [x, y, 0.01]) : [], 점들.map(() => '#4ea8de')); 자르기선(); 평면.redraw(); 계기갱신(); };
    const sRho = slider({ labelTex: '\\rho', label: '상관계수(함께 움직이는 정도)', min: -0.9, max: 0.9, step: 0.05, value: rho, fmt: (v) => fmt(v, 2), color: '#8b7cf6', onInput: (v) => { rho = v; 다시(); } });
    const sSx = slider({ labelTex: '\\sigma_x', label: 'x 의 퍼짐', min: 0.5, max: 1.8, step: 0.05, value: sx, fmt: (v) => fmt(v, 2), color: '#ff6f91', onInput: (v) => { sx = v; 다시(); } });
    const sSy = slider({ labelTex: '\\sigma_y', label: 'y 의 퍼짐', min: 0.5, max: 1.8, step: 0.05, value: sy, fmt: (v) => fmt(v, 2), color: '#2ec4a0', onInput: (v) => { sy = v; 다시(); } });
    const sCut = slider({ label: '산을 x = ? 에서 자르기', min: -2.5, max: 2.5, step: 0.1, value: 자르기, fmt: (v) => fmt(v, 1), color: '#f6bd16', onInput: (v) => { 자르기 = v; 자르기선(); 평면.redraw(); 계기갱신(); } });
    const t점 = toggle({ label: '실제 표본 400개를 바닥에 찍기', value: true, onChange: (v) => { 점보기 = v; 다시(); } });
    const 칸3d = h('div'), 칸2d = h('div');
    function 계기갱신() {
      계기.set('top', fmt(biNormal(0, 0, sx, sy, rho), 3)); 계기.set('rho', fmt(rho, 2));
      계기.set('cond', fmt((rho * sy / sx) * 자르기, 2));
    }

    root.append(
      say(p('키 하나만 보면 종 모양 곡선이었죠. 그럼 ', b('키와 몸무게를 함께'), ' 보면? 가로축 x, 세로축 y 위에 「얼마나 흔한가」를 높이로 세우면 ', em('확률의 산'), '이 생겨요. 이게 ', b('결합 확률 밀도 함수'), ' f(x, y) 예요.'),
        p('산의 부피 전체는 1 이고, 바닥의 어떤 영역 위에 있는 부피가 「그 영역에 들어갈 확률」이에요.')),
      card({ title: '실험실: 확률의 산 돌려 보기', emoji: '⛰️', tag: '3D' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sRho.el, sSx.el, sSy.el, sCut.el, t점.el), 계기.el, 칸3d)),
      card({ title: '위에서 내려다본 지도(등고선)와 자른 단면', emoji: '🗺️' },
        p('같은 높이를 이은 선(등고선)이 타원이에요. ρ 가 양수면 타원이 「/」 방향, 음수면 「\\」 방향으로 기울어요. 노란 선이 산을 자르는 곳이에요.'),
        칸2d),
      note('idea', p('ρ = 0.8 로 두고 x = 2 에서 잘라 보세요. 자른 단면의 꼭대기가 y 쪽으로 옮겨 가요. 「키가 큰 사람(x 큼)은 몸무게도 클 가능성이 높다」를 확률로 말한 거예요 — 이게 ', b('조건부 분포'), '이고, AI 의 「예측」이 바로 이것이에요!')),
      formula({ title: '수식 해부: 이변량 정규 분포(평균이 0일 때)',
        tex: String.raw`f(x,y) = \frac{1}{2\pi\textcolor{#ff6f91}{\sigma_x}\textcolor{#2ec4a0}{\sigma_y}\sqrt{1-\textcolor{#8b7cf6}{\rho}^2}}\exp\!\left(-\frac{1}{2(1-\textcolor{#8b7cf6}{\rho}^2)}\left[\frac{x^2}{\textcolor{#ff6f91}{\sigma_x}^2} - \frac{2\textcolor{#8b7cf6}{\rho}\,xy}{\textcolor{#ff6f91}{\sigma_x}\textcolor{#2ec4a0}{\sigma_y}} + \frac{y^2}{\textcolor{#2ec4a0}{\sigma_y}^2}\right]\right)`,
        legend: [
          { sym: '\\sigma_x,\\ \\sigma_y', color: '#ff6f91', text: '각 변수의 퍼짐 — 산이 x 쪽, y 쪽으로 얼마나 넓은지' },
          { sym: '\\rho', color: '#8b7cf6', text: '상관계수(−1~1) — 두 변수가 함께 커지면 +, 반대로 움직이면 −' },
          { sym: '-2\\rho xy', color: '#f6bd16', text: 'xy 가 들어간 항 — 이것 때문에 산이 비스듬해진다. ρ=0 이면 사라져 똑바른 산' },
          { sym: '\\exp(\\cdot)', color: '#3a3550', text: 'e 의 거듭제곱 — 대괄호 값이 커질수록(가운데서 멀수록) 높이가 빠르게 줄어든다' },
        ],
        note: 'ρ = 0 이면 f(x, y) = f(x)·f(y) 로 쪼개져요. 「서로 아무 관계가 없다(독립)」는 뜻이에요. 결합 밀도 하나에 각각의 분포, 관계, 조건부 예측이 전부 들어 있어서 강력해요.' }),
      deeper('조건부 평균 공식 — 선형 회귀와의 연결',
        p('x 를 알 때 y 의 평균은 ', b('E[y | x] = ρ·(σy/σx)·x'), ' 예요. 이건 x 에 대한 ', b('직선'), '이죠! 데이터가 이변량 정규 분포를 따른다면, 가장 좋은 예측은 바로 이 직선이고, 2단원의 선형 회귀가 찾는 직선이 이것과 같아요.')),
      quiz('u1-joint', [
        { q: '결합 확률 밀도 f(x, y) 의 그래프 아래 전체 「부피」는?', options: ['1', '0', 'ρ', '무한대'], answer: 0, explain: '두 변수 모든 경우의 확률을 합하면 1.' },
        { q: '상관계수 ρ 가 −0.8 이면 등고선 타원은?', options: ['\\ 방향(왼쪽 위–오른쪽 아래)으로 기운다', '/ 방향으로 기운다', '완전한 원이 된다', '사라진다'], answer: 0, explain: '한쪽이 클 때 다른 쪽은 작아지는 관계예요.' },
        { q: 'ρ = 0 인 두 정규 변수에 대해 맞는 것은?', options: ['f(x,y) = f(x)·f(y) 로 쪼개진다', '항상 x = y 이다', '산이 두 개로 갈라진다', '부피가 2 가 된다'], answer: 0, explain: '정규 분포에서는 상관 0 = 독립이에요.' },
      ]),
    );

    // 3D 산
    const s = scene3d(칸3d, { height: 400, camera: [4.6, -5.6, 4.2] });
    s.grid(6, 12); s.axes(3, { labels: ['x 키', 'y 몸무게', 'f'] });
    const 면 = s.surface((x, y) => biNormal(x, y, sx, sy, rho) * 10, { range: 3, n: 64, opacity: 0.92 });
    const 점구름 = s.cloud(점들.map(([x, y]) => [x, y, 0.01]), { size: 0.04, color: '#4ea8de' });
    const 단면 = s.line([[0, 0, 0]], { color: 0xf6bd16 });
    function 자르기선() {
      const P = []; for (let i = 0; i <= 80; i++) { const y = -3 + (6 * i) / 80; P.push([자르기, y, biNormal(자르기, y, sx, sy, rho) * 10 + 0.02]); }
      단면.setPoints(P);
    }
    자르기선();

    // 2D 등고선 + 단면 그래프
    const 평면 = plot(칸2d, { height: 320, xmin: -3, xmax: 3, ymin: -3, ymax: 3, xlabel: 'x', ylabel: 'y', equal: true });
    평면.render = () => {
      평면.clear();
      const N = 60, M = [];
      for (let i = 0; i < N; i++) { const row = []; const y = 3 - (6 * (i + 0.5)) / N; for (let j = 0; j < N; j++) { const x = -3 + (6 * (j + 0.5)) / N; row.push(biNormal(x, y, sx, sy, rho)); } M.push(row); }
      const 최대 = biNormal(0, 0, sx, sy, rho);
      평면.heat(M, { x0: -3, x1: 3, y0: -3, y1: 3, map: (v) => { const t = v / 최대; return `rgba(139,124,246,${(t * 0.85).toFixed(3)})`; } });
      // 등고선(같은 높이) — 타원 방정식을 매개변수로 그린다
      for (const 비 of [0.2, 0.5, 0.8]) {
        const c = -2 * (1 - rho * rho) * Math.log(비);   // 대괄호 값 = c
        const pts = [];
        for (let t = 0; t <= 2 * Math.PI + 0.01; t += 0.05) {
          // [zx, zy] 공간에서 zx² − 2ρ zx zy + zy² = c 인 점: 주축 회전으로 구한다
          const u = Math.sqrt(c / (1 - rho)) * Math.cos(t), v = Math.sqrt(c / (1 + rho)) * Math.sin(t);
          const zx = (u - v) / Math.SQRT2, zy = (u + v) / Math.SQRT2;
          pts.push([zx * sx, zy * sy]);
        }
        평면.poly(pts, { stroke: 색.grape, width: 1.5 });
      }
      평면.axes({ grid: false });
      if (점보기) 평면.points(점들.slice(0, 200), { color: 색.sky, r: 2.5, stroke: false, alpha: 0.7 });
      평면.seg(자르기, -3, 자르기, 3, { color: 색.lemon, width: 4 });
      평면.points([[자르기, (rho * sy / sx) * 자르기]], { color: 색.mint, r: 8 });
      평면.seg(-3, (rho * sy / sx) * -3, 3, (rho * sy / sx) * 3, { color: 색.mint, width: 2, dash: [6, 5] });
    };
    계기갱신();
  },
};
