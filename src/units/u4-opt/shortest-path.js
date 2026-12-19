/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 4-4 네트워크 최적화: 최단 경로 — 지어낸 동네 지도에서 다익스트라 알고리즘을 한 걸음씩 따라가 본다.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot } from '../../lib/plot.js';
import { loop } from '../../lib/life.js';
import { dijkstraSteps, pathTo } from './calc.js';
import { 조작판, 단추줄, 표 } from './parts.js';

const 이름 = ['집', '학교', '시장', '공원', '도서관', '병원', '역'];
const 위치 = [[0.9, 3], [3.3, 5.1], [3.3, 0.9], [5.9, 3], [6.6, 5.2], [6.6, 0.8], [9.2, 3]];
const 처음길 = [[0, 1, 4], [0, 2, 2], [1, 2, 3], [1, 4, 6], [2, 3, 7], [2, 5, 8], [1, 3, 5], [3, 4, 2], [3, 5, 3], [3, 6, 5], [4, 6, 3], [5, 6, 5]];

export default {
  id: 'shortest-path', title: '네트워크 최적화: 최단 경로', emoji: '🗺️',
  summary: '내비게이션의 핵심 — 가까운 곳부터 확정하며 지도를 넓혀 가는 다익스트라 알고리즘.',
  render(root) {
    let 길 = 처음길.map((e) => e.slice()), 출발 = 0, 도착 = 6, 선택 = 0, 단계 = 0, 재생 = false, 시계 = 0;
    let 걸음 = dijkstraSteps(7, 길, 출발);
    const s출발 = segmented({ label: '출발', options: 이름.map((n, i) => ({ value: i, label: n })), value: 출발, onChange: (v) => { 출발 = v; 다시(); } });
    const s도착 = segmented({ label: '도착', options: 이름.map((n, i) => ({ value: i, label: n })), value: 도착, onChange: (v) => { 도착 = v; 그림.redraw(); 표갱신(); } });
    const 선택글 = h('div', { style: { fontWeight: '800', color: '#6a4c93' } });
    const sW = slider({ label: '고른 길의 거리(분)', min: 1, max: 20, step: 1, value: 길[0][2], color: '#8b7cf6', onInput: (v) => { 길[선택][2] = v; const 지금 = 단계; 걸음 = dijkstraSteps(7, 길, 출발); 단계 = Math.min(지금, 걸음.length - 1); 갱신(); } });
    const 계기 = readouts([{ key: 'step', label: '진행', color: '#4ea8de' }, { key: 'best', label: '도착지까지 최단 거리', color: '#ff6f91' }, { key: 'path', label: '최단 경로', color: '#2ec4a0' }]);
    const 말풍 = h('div', { style: { background: '#faf7ff', border: '2px solid #efe8fb', borderRadius: '14px', padding: '8px 14px', minHeight: '44px' } });
    const 칸 = h('div'), 칸표 = h('div');

    function 다시() { 걸음 = dijkstraSteps(7, 길, 출발); 단계 = 0; 재생 = false; 갱신(); }
    function 이동(d) { 단계 = Math.max(0, Math.min(걸음.length - 1, 단계 + d)); 갱신(); }
    loop((dt) => { if (!재생) return; 시계 += dt; if (시계 > 0.9) { 시계 = 0; if (단계 >= 걸음.length - 1) 재생 = false; else 이동(1); } });

    function 갱신() {
      fill(선택글, `✏️ 고른 길: ${이름[길[선택][0]]} — ${이름[길[선택][1]]} (그래프에서 길 위의 숫자를 눌러 바꿔요)`);
      sW.set(길[선택][2], false);
      const s = 걸음[단계], 앞 = 단계 > 0 ? 걸음[단계 - 1] : null;
      if (!앞) fill(말풍, `🚩 시작! ${이름[출발]} 의 거리를 0 으로, 나머지는 아직 모르니 ∞ 로 둬요.`);
      else {
        const 갱 = s.updated.map((v) => `${이름[v]}(${앞.dist[v] === Infinity ? '∞' : 앞.dist[v]} → ${s.dist[v]})`);
        fill(말풍, h('span', {}, '📍 아직 확정 안 된 곳 중 가장 가까운 ', h('b', {}, `「${이름[s.pick]}」(거리 ${s.dist[s.pick]})`), ' 를 확정해요. ', 갱.length ? `${이름[s.pick]} 를 거쳐 가면 더 가까워지는 곳: ${갱.join(', ')}` : `${이름[s.pick]} 를 거쳐서 더 가까워지는 곳은 없어요.`));
      }
      계기.set('step', `${단계} / ${걸음.length - 1}`);
      const 길목 = s.done[도착] ? pathTo(s.prev, 도착) : null;
      계기.set('best', s.done[도착] ? s.dist[도착] + '분' : (s.dist[도착] === Infinity ? '아직 몰라요' : `임시 ${s.dist[도착]}분`));
      계기.set('path', 길목 ? 길목.map((v) => 이름[v]).join(' → ') : '아직 확정 전');
      표갱신(); 그림.redraw();
    }
    function 표갱신() {
      const s = 걸음[단계];
      fill(칸표, 표(['도시', '지금까지 찾은 거리', '바로 앞 도시', '상태'], 이름.map((n, i) => [
        h('b', {}, n + (i === 출발 ? ' 🚩' : i === 도착 ? ' 🏁' : '')), s.dist[i] === Infinity ? '∞' : String(s.dist[i]), s.prev[i] >= 0 ? 이름[s.prev[i]] : '—',
        s.pick === i ? '📍 방금 확정' : s.done[i] ? '✅ 확정' : s.dist[i] < Infinity ? '🟡 후보' : '⬜ 미발견'])));
    }

    root.append(
      say(p('길이 막히지 않는 가장 빠른 길을 찾아 주는 내비게이션! 어떻게 수많은 경로를 다 비교하지 않고도 정답을 찾을까요?'),
        p('핵심은 ', em('가장 가까운 곳부터 확정'), '하는 거예요. 한 번 확정된 곳은 다시는 더 가깝게 갈 방법이 없다는 걸 이용하는 ', b('다익스트라 알고리즘'), '이에요. 도로가 ', b('노드(도시)'), '와 ', b('엣지(길)'), '로 이루어진 그래프라고 생각해요.')),
      card({ title: '실험실: 다익스트라를 한 걸음씩', emoji: '🧭', tag: '시뮬레이션' },
        p('▶ 단추로 한 걸음씩 가 보세요. 🟡 노랑은 「지금까지 찾은 임시 거리」, 🟢 초록은 확정, 분홍은 방금 확정한 곳이에요. 길 위의 숫자를 누르면 그 길의 거리를 슬라이더로 바꿀 수 있어요.'),
        lab(조작판(s출발.el, s도착.el, 선택글, sW.el,
          단추줄(button('⏮', () => { 단계 = 0; 재생 = false; 갱신(); }, { kind: 'ghost' }), button('◀', () => 이동(-1), { kind: 'ghost' }), button('▶ 다음', () => 이동(1), { kind: 'primary' }), button('⏭ 끝', () => { 단계 = 걸음.length - 1; 갱신(); }, { kind: 'ghost' }), button('⏯ 자동 재생', () => { if (단계 >= 걸음.length - 1) 단계 = 0; 재생 = !재생; 시계 = 0.8; 갱신(); }, { kind: 'mint' })),
          button('↺ 길 거리 처음으로', () => { 길 = 처음길.map((e) => e.slice()); 다시(); }, { kind: 'ghost' })),
        계기.el, 말풍, 칸)),
      card({ title: '거리표 (알고리즘의 수첩)', emoji: '📒' }, p('매 걸음마다 이 표가 바뀌어요. 「바로 앞 도시」를 거꾸로 따라가면 경로가 복원돼요.'), 칸표),
      note('try', p('도착지를 「역」으로 두고, 학교–도서관 길(6)을 1 로 줄여 보세요. 최단 경로가 바뀌나요? 또 한 길을 20 으로 늘려 보면 어떤 경로가 선택될까요?')),
      formula({ title: '수식 해부: 거리 갱신(완화)',
        tex: String.raw`\textcolor{#ff6f91}{d(v)} \leftarrow \min\Big(\textcolor{#ff6f91}{d(v)},\ \textcolor{#4ea8de}{d(u)} + \textcolor{#f6bd16}{w(u,v)}\Big)`,
        read: 'v 까지의 거리는, 원래 알던 값과 「u 까지 거리 + u–v 길의 길이」 중 더 작은 값으로 바꾼다.',
        legend: [
          { sym: 'd(v)', color: '#ff6f91', text: '출발점에서 v 까지 지금까지 찾은 가장 짧은 거리(처음엔 ∞)' },
          { sym: 'd(u)', color: '#4ea8de', text: '방금 확정한 도시 u 까지의 (확정된) 최단 거리' },
          { sym: 'w(u,v)', color: '#f6bd16', text: '길의 거리(가중치). 다익스트라는 이것이 음수가 아닐 때만 맞아요' },
          { sym: '\\min', color: '#3a3550', text: '더 짧은 쪽만 남긴다 — u 를 거쳐 가는 게 이득일 때만 갱신' },
        ],
        note: '확정할 때마다 이웃의 d(v)를 이 식으로 한 번씩 고쳐요. 표에서 숫자가 줄어드는 곳이 바로 이 식이 일한 곳이에요.' }),
      deeper('왜 이 방법이 맞을까? 그리고 얼마나 빠를까?',
        p('미확정 도시 중 거리가 가장 작은 u 를 보세요. 다른 길로 돌아서 u 에 오려면 이미 u 보다 먼 곳을 거쳐야 하는데, 길이가 음수가 아니니 ', b('돌아가는 쪽이 더 짧을 수 없어요'), '. 그래서 u 는 확정해도 안전해요.'),
        p('노드 V 개, 엣지 E 개일 때 우선순위 큐(힙)를 쓰면 대략 O((V+E) log V) 예요. 가장 가까운 후보를 빨리 꺼내는 자료구조가 속도를 결정해요. 길이 음수일 수 있으면 벨만-포드 같은 다른 알고리즘이 필요해요.'),
        p('인터넷 라우터가 데이터를 보낼 길을 찾을 때도(OSPF), 게임 캐릭터가 길을 찾을 때도(A* 는 이 알고리즘의 똑똑한 친척) 같은 생각을 써요.')),
      quiz('u4-sp', [
        { q: '다익스트라 알고리즘이 매 단계에서 확정하는 도시는?', options: ['아직 확정 안 된 도시 중 거리표 값이 가장 작은 곳', '번호가 가장 작은 곳', '출발지에서 직선거리가 가장 먼 곳', '무작위 한 곳'], answer: 0, explain: '가장 가까운 후보는 더 줄일 방법이 없어 안전하게 확정돼요.' },
        { q: '길의 거리가 음수가 될 수 있다면 다익스트라는?', options: ['틀린 답을 줄 수 있다', '더 빨라진다', '항상 같은 답이다', '아무 상관없다'], answer: 0, explain: '음수 길이 있으면 돌아가는 쪽이 짧을 수 있어 「확정」이 깨져요.' },
        { q: '최단 경로를 복원하려면 거리표의 무엇을 쓸까요?', options: ['각 도시의 「바로 앞 도시」를 거꾸로 따라간다', '거리가 큰 순서대로 읽는다', '번호 순서대로 읽는다', '필요 없다'], answer: 0, explain: '도착지에서 prev 를 따라 출발지까지 가면 경로예요.' },
      ]),
    );

    const 그림 = plot(칸, { height: 400, xmin: 0, xmax: 10, ymin: 0, ymax: 6, pad: { l: 8, r: 8, t: 8, b: 8 } });
    그림.render = () => {
      const g = 그림, s = 걸음[단계], 길목 = s.done[도착] ? pathTo(s.prev, 도착) : [];
      const 길목간선 = new Set(); for (let i = 0; i + 1 < 길목.length; i++) 길목간선.add(Math.min(길목[i], 길목[i + 1]) + '-' + Math.max(길목[i], 길목[i + 1]));
      g.clear('#fffdf8');
      길.forEach(([a, c, w], i) => {
        const [x1, y1] = 위치[a], [x2, y2] = 위치[c], 최단 = 길목간선.has(Math.min(a, c) + '-' + Math.max(a, c));
        const 방금 = s.pick >= 0 && (a === s.pick || c === s.pick) && s.updated.includes(a === s.pick ? c : a);
        g.seg(x1, y1, x2, y2, { color: 최단 ? '#ff6f91' : 방금 ? '#ff8a5c' : '#c9c0db', width: 최단 ? 7 : 방금 ? 5 : 3 });
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        g.text(mx, my, String(w), { color: i === 선택 ? '#fff' : '#3a3550', bg: i === 선택 ? '#8b7cf6' : '#fff', bold: true, size: 14 });
      });
      위치.forEach(([x, y], i) => {
        const 색 = s.pick === i ? '#ff6f91' : s.done[i] ? '#2ec4a0' : s.dist[i] < Infinity ? '#f6bd16' : '#b7aecb';
        g.points([[x, y]], { color: 색, r: 22, stroke: i === 출발 ? '#3a3550' : i === 도착 ? '#6a4c93' : '#fff', strokeWidth: i === 출발 || i === 도착 ? 4 : 2 });
        g.text(x, y, s.dist[i] === Infinity ? '∞' : String(s.dist[i]), { color: '#fff', bold: true, size: 16 });
        g.text(x, y - 0.62, 이름[i] + (i === 출발 ? ' 🚩' : i === 도착 ? ' 🏁' : ''), { color: '#3a3550', bold: true, size: 13 });
      });
    };
    그림.onPointer({
      down: (x, y) => {
        let 최고 = -1, 거리 = 0.45;   // 길 한가운데(숫자 상자) 근처를 눌러야 선택
        길.forEach(([a, c], i) => { const d = Math.hypot((위치[a][0] + 위치[c][0]) / 2 - x, (위치[a][1] + 위치[c][1]) / 2 - y); if (d < 거리) { 거리 = d; 최고 = i; } });
        if (최고 >= 0) { 선택 = 최고; 갱신(); }
      },
    });
    갱신();
  },
};
