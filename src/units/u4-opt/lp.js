/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 4-2 최적화: 선형 계획법 — 지어낸 분식집 문제로 가능 영역·목표선·꼭짓점을 직접 움직여 본다.
import { h, p, b, em, say, card, lab, slider, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt } from '../../lib/math.js';
import { lpSolve, feasibleVertices, clipLine } from './calc.js';
import { 조작판, 단추줄, 표, 범례 } from './parts.js';

export default {
  id: 'lp', title: '최적화: 선형 계획법', emoji: '🍢',
  summary: '한정된 재료와 시간으로 이익을 가장 크게! 답은 늘 「영역의 꼭짓점」에 있어요.',
  render(root) {
    let p1 = 3, p2 = 2, T = 150, R2 = 70, R3 = 90, z = 20, 내점 = [10, 10];
    const 이름 = ['조리 시간', '떡 재고', '밥·김 재고'], 칠 = ['#ff8a5c', '#8b7cf6', '#4ea8de'];
    const cons = () => [{ a: 4, b: 3, r: T }, { a: 2, b: 1, r: R2 }, { a: 1, b: 2, r: R3 }];

    const sP1 = slider({ label: '🍢 떡볶이 1접시 이익(백 원)', min: 0, max: 8, step: 0.5, value: p1, color: '#ff6f91', onInput: (v) => { p1 = v; 갱신(); } });
    const sP2 = slider({ label: '🍙 김밥 1줄 이익(백 원)', min: 0, max: 8, step: 0.5, value: p2, color: '#2ec4a0', onInput: (v) => { p2 = v; 갱신(); } });
    const sT = slider({ label: '⏱ 조리 시간 한도(분)  4x+3y ≤', min: 60, max: 320, step: 5, value: T, color: 칠[0], onInput: (v) => { T = v; 갱신(); } });
    const sR2 = slider({ label: '🥘 떡 재고  2x+y ≤', min: 30, max: 140, step: 5, value: R2, color: 칠[1], onInput: (v) => { R2 = v; 갱신(); } });
    const sR3 = slider({ label: '🍚 밥·김 재고  x+2y ≤', min: 30, max: 160, step: 5, value: R3, color: 칠[2], onInput: (v) => { R3 = v; 갱신(); } });
    const sZ = slider({ label: '🎯 목표 이익 z (백 원) — 노란 목표선', min: 0, max: 900, step: 1, value: z, color: '#f6bd16', onInput: (v) => { z = v; 갱신(); } });
    const 계기 = readouts([{ key: 'opt', label: '최적 계획 (x, y)', color: '#ff6f91' }, { key: 'max', label: '최대 이익', color: '#2ec4a0' }, { key: 'touch', label: '목표선이 영역에 닿나?', color: '#f6bd16' }, { key: 'me', label: '내가 찍은 계획', color: '#8b7cf6' }]);
    const 칸 = h('div'), 칸표 = h('div');

    root.append(
      say(p('쫀득분식 사장님이 고민이에요. ', b('떡볶이 x 접시'), '와 ', b('김밥 y 줄'), '을 얼마씩 만들어야 이익이 가장 클까요? 하지만 ', em('시간·떡·밥과 김'), '이 한정되어 있어요.'),
        p('이렇게 「제약 안에서 목표를 가장 크게(또는 작게)」 만드는 일을 ', b('최적화'), '라고 하고, 식이 모두 직선(일차식)이면 ', b('선형 계획법'), '이에요. 물류·식단·광고 예산 등 현실의 수많은 문제가 이 모양이에요.')),
      card({ title: '실험실: 분식집 최적화', emoji: '🍢', tag: '직접 해 보기' },
        p('연한 초록 영역이 ', b('가능한 모든 계획'), '(가능 영역)이에요. 그래프를 눌러 내 계획을 찍어 보고, 노란 목표선을 위로 밀어 영역을 벗어나기 직전을 찾아 보세요!'),
        lab(조작판(sP1.el, sP2.el, sT.el, sR2.el, sR3.el, sZ.el, 단추줄(button('🎯 목표선을 최적에 맞추기', () => { sZ.set(Math.round(lpSolve(p1, p2, cons()).best.z * 10) / 10); }, { kind: 'primary' }))), 계기.el,
          범례([['조리 시간', 칠[0]], ['떡 재고', 칠[1]], ['밥·김 재고', 칠[2]], ['목표선', '#f6bd16']]), 칸)),
      note('idea', p('목표선(이익이 같은 점들을 이은 직선)을 평행하게 위로 밀수록 이익이 커져요. 영역을 ', b('마지막으로 스치는 곳'), '이 최적인데, 그곳은 언제나 ', b('꼭짓점'), '(또는 한 변 전체)예요. 그래서 꼭짓점만 검사하면 충분해요!')),
      card({ title: '꼭짓점 성적표', emoji: '📋' }, p('가능 영역의 꼭짓점마다 이익을 계산한 표예요. 슬라이더를 바꾸면 표도 바뀌어요.'), 칸표),
      formula({ title: '수식 해부: 선형 계획 문제의 표준꼴',
        tex: String.raw`\max\ \ \textcolor{#ff6f91}{c_1}x + \textcolor{#2ec4a0}{c_2}y \qquad \text{제약: } \textcolor{#ff8a5c}{a_i}x + \textcolor{#4ea8de}{b_i}y \le \textcolor{#8b7cf6}{r_i}\ (i=1,2,3),\quad x\ge 0,\ y\ge 0`,
        read: 'c₁x + c₂y 를 최대로. 단, 모든 i 에 대해 aᵢx + bᵢy 는 rᵢ 이하, x 와 y 는 0 이상.',
        legend: [
          { sym: 'c_1,\\ c_2', color: '#ff6f91', text: '목표(이익)의 계수 — 떡볶이·김밥 한 개당 이익. 목표선의 기울기를 결정한다' },
          { sym: 'a_i x + b_i y \\le r_i', color: '#ff8a5c', text: '한 제약 — 직선 한쪽 절반만 허용한다(자원 사용량 ≤ 보유량)' },
          { sym: 'r_i', color: '#8b7cf6', text: '자원의 양(오른쪽 상수). 슬라이더로 키우면 직선이 바깥으로 밀려난다' },
          { sym: 'x,y\\ge 0', color: '#2ec4a0', text: '음수 접시는 만들 수 없다 — 영역이 1사분면에 갇힌다' },
        ],
        note: '목표가 직선이라 「이익이 같은 점들」은 평행한 직선들이에요. 평행선을 밀면서 영역을 스치는 마지막 점을 찾는 것이 선형 계획법이에요.' }),
      deeper('접시는 정수인데요? — 정수 계획법',
        p('실제로는 접시를 0.37개 만들 수 없죠. 해가 정수여야 하는 문제는 ', b('정수 계획법'), '이라 하고 훨씬 어려워요(꼭짓점만 봐서는 안 돼요). 그래서 먼저 소수 해를 구한 뒤 근처 정수를 살펴보는 방법을 많이 써요.'),
        p('꼭짓점을 차례로 옮겨 가며 이익이 오르는 쪽으로 가는 ', b('심플렉스 알고리즘'), '이 가장 유명한 풀이법이에요.')),
      quiz('u4-lp', [
        { q: '선형 계획 문제의 최적해는 가능 영역의 어디에 있을까요?', options: ['꼭짓점(또는 꼭짓점을 잇는 변)', '영역의 정중앙', '영역 바깥', '아무 데나'], answer: 0, explain: '목표선을 평행이동하며 영역을 마지막으로 스치는 곳은 꼭짓점이에요.' },
        { q: '떡 재고를 늘리면(오른쪽 상수 r 증가) 해당 직선은?', options: ['바깥쪽으로 평행이동 — 영역이 넓어질 수 있다', '기울기가 바뀐다', '영역이 반드시 줄어든다', '변화 없다'], answer: 0, explain: '기울기는 a, b 가 정하고 r 은 위치만 정해요.' },
        { q: '목표 이익을 계속 키워 목표선이 영역에 닿지 않게 되었다면?', options: ['그 이익은 지금 제약에서 달성 불가능', '제약을 무시해도 된다', '답은 영역의 중심', '이익이 음수'], answer: 0, explain: '목표선이 영역과 만나지 않으면 가능한 계획이 없다는 뜻이에요.' },
      ]),
    );

    const 그림 = plot(칸, { height: 380, xmin: 0, xmax: 60, ymin: 0, ymax: 60, xlabel: 'x 떡볶이(접시)', ylabel: 'y 김밥(줄)' });
    function 갱신() {
      const C = cons(), { best, vertices } = lpSolve(p1, p2, C);
      fill(칸표, 표(['꼭짓점 (x, y)', '이익 z = ' + fmt(p1, 1) + 'x + ' + fmt(p2, 1) + 'y'], vertices.map((v) => [`(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, fmt(p1 * v[0] + p2 * v[1], 1)]),
        { rowStyle: (i) => (best && vertices[i][0] === best.x && vertices[i][1] === best.y ? { background: '#ffeaf0', fontWeight: '800' } : null) }));
      if (best) {
        계기.set('opt', `(${fmt(best.x, 1)}, ${fmt(best.y, 1)})`); 계기.set('max', fmt(best.z, 1) + ' (백 원)');
        계기.set('touch', z <= best.z + 1e-9 ? '⭕ 닿는다' : '❌ 영역 밖(불가능)');
      } else { 계기.set('opt', '가능한 계획 없음'); 계기.set('max', '—'); 계기.set('touch', '—'); }
      const [mx, my] = 내점, 가능 = C.every((c) => c.a * mx + c.b * my <= c.r + 1e-9) && mx >= 0 && my >= 0;
      계기.set('me', `(${fmt(mx, 1)}, ${fmt(my, 1)}) → 이익 ${fmt(p1 * mx + p2 * my, 1)} ${가능 ? '⭕' : '❌ 불가능'}`);
      그림.redraw();
    }
    그림.render = () => {
      const C = cons(), V = feasibleVertices(C);
      const xmax = Math.max(...C.map((c) => c.r / c.a)) * 1.12, ymax = Math.max(...C.map((c) => c.r / c.b)) * 1.12;
      그림.setRange({ xmin: 0, xmax, ymin: 0, ymax });
      그림.clear(); 그림.axes();
      const ctx = 그림.ctx, pad = 그림.o.pad;
      if (V.length >= 3) 그림.poly(V, { fill: '#2ec4a0', stroke: '#2ec4a0', alpha: 0.22, width: 2 });
      C.forEach((c, i) => { const s = clipLine(c.a, c.b, c.r, 0, xmax, 0, ymax); if (s) { 그림.seg(s[0][0], s[0][1], s[1][0], s[1][1], { color: 칠[i], width: 3 }); 그림.text(s[0][0] + (s[1][0] - s[0][0]) * 0.12, s[0][1] + (s[1][1] - s[0][1]) * 0.12 + ymax * 0.03, 이름[i], { color: 칠[i], bold: true, size: 12, align: 'left' }); } });
      const L = clipLine(p1, p2, z, 0, xmax, 0, ymax);
      if (L) 그림.seg(L[0][0], L[0][1], L[1][0], L[1][1], { color: '#f6bd16', width: 4, dash: [9, 5] });
      const { best } = lpSolve(p1, p2, C);
      for (const v of V) 그림.points([v], { color: '#3a3550', r: 4.5 });
      if (best) { 그림.points([[best.x, best.y]], { color: '#ff6f91', r: 10 }); 그림.text(best.x, best.y + ymax * 0.06, '최적!', { color: '#e0507a', bold: true, size: 14 }); }
      const 가능 = C.every((c) => c.a * 내점[0] + c.b * 내점[1] <= c.r + 1e-9);
      그림.points([내점], { color: 가능 ? '#8b7cf6' : '#9a93ad', r: 7 });
      void ctx; void pad;
    };
    그림.onPointer({ down: (x, y) => { 내점 = [Math.max(0, x), Math.max(0, y)]; 갱신(); }, move: (x, y, e, 누름) => { if (누름) { 내점 = [Math.max(0, x), Math.max(0, y)]; 갱신(); } } });
    갱신();
  },
};
