/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 3-2 페이지랭크 — 「중요한 페이지는 중요한 페이지가 가리키는 페이지」. 거듭제곱 반복과 무작위 서퍼 두 방법으로 같은 답에 도착한다.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색, 팔레트 } from '../../lib/plot.js';
import { rng, fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { pageRank, pageRankStep, neighbors, surferStep, toggleEdge } from './calc.js';
import { drawGraph, 글자 } from './view.js';

const 위치 = [{ x: 1.6, y: 4.6 }, { x: 4.2, y: 5.4 }, { x: 5.4, y: 3 }, { x: 8.2, y: 4.3 }, { x: 8.4, y: 1.4 }, { x: 2.6, y: 1.2 }];
const 이름 = ['A', 'B', 'C', 'D', 'E', 'F'];

export default {
  id: 'pagerank', title: '페이지랭크', emoji: '🔗',
  summary: '검색 엔진이 「중요한 웹페이지」를 찾는 방법. 링크의 투표를 반복해서 계산해요.',
  render(root) {
    const n = 6;
    let 간선 = [[0, 1], [0, 2], [1, 2], [2, 0], [3, 2], [4, 2], [4, 3], [5, 3]];
    let d = 0.85, pr = new Array(n).fill(1 / n), 반복 = 0, 이력 = [pr.slice()], 자동1 = false, 누적1 = 0, 대기 = -1, 보기 = 2;

    const sD = slider({ labelTex: 'd', label: '감쇠 계수(링크를 따라갈 확률)', min: 0, max: 0.99, step: 0.01, value: d, fmt: (v) => fmt(v, 2), color: '#f6bd16', onInput: (v) => { d = v; 처음(); 서퍼리셋(); } });
    const 자동단추1 = button('▶ 자동 반복', () => { 자동1 = !자동1; 자동단추1.textContent = 자동1 ? '⏸ 멈추기' : '▶ 자동 반복'; }, { kind: 'primary' });
    const 계기1 = readouts([{ key: 'it', label: '반복 횟수', color: 색.sky }, { key: 'dl', label: '이번 변화량 Σ|Δ|', color: 색.coral }, { key: 'top', label: '지금 1등', color: 색.mint }]);
    const 칸그림1 = h('div'), 칸막대1 = h('div'), 칸이력 = h('div'), 칸과정 = h('div');
    const s보기 = segmented({ label: '계산 과정을 볼 페이지', options: 이름.map((x, i) => ({ value: i, label: x })), value: 보기, onChange: (v) => { 보기 = v; 과정(); } });

    let 서퍼 = 0, 방문 = new Array(n).fill(0), 총 = 0, 자동2 = false, 누적2 = 0, 속도 = 3, 순간 = false;
    const r = rng(77);
    const 자동단추2 = button('▶ 서퍼 출발', () => { 자동2 = !자동2; 자동단추2.textContent = 자동2 ? '⏸ 멈추기' : '▶ 서퍼 출발'; }, { kind: 'primary' });
    const sV = slider({ label: '서퍼 속도(초당 클릭 수)', min: 1, max: 12, step: 1, value: 속도, fmt: (v) => v + '회', color: '#ff6f91', onInput: (v) => { 속도 = v; } });
    const 계기2 = readouts([{ key: 'tot', label: '총 클릭 수', color: 색.sky }, { key: 'last', label: '마지막 이동', color: 색.pink }]);
    const 칸그림2 = h('div'), 칸막대2 = h('div');

    root.append(
      say(p('🔎 검색창에 뭔가 치면 수십억 개 웹페이지 중 ', b('믿을 만한 것'), '이 위에 떠요. 초기 구글의 핵심 아이디어가 ', b('페이지랭크'), '였어요: ', em('「중요한 페이지가 가리키는 페이지는 중요하다」'), '.'),
        p('웹을 ', b('방향 그래프'), '로 보면(페이지 = 노드, 링크 = 화살표), 링크 하나는 「이 페이지를 추천해요」라는 ', b('투표'), '예요. 그런데 투표의 무게는 투표한 페이지의 중요도에 비례해요. 어? 중요도를 알아야 중요도를 계산한다고요? 그래서 ', b('반복'), '해요!')),
      card({ title: '실험실 1: 점수를 한 번씩 갱신하기(거듭제곱 반복)', emoji: '🔁', tag: '한 걸음씩' },
        p('처음엔 모두 똑같이 1/6 점. 각 페이지는 자기 점수를 ', b('나가는 링크 수만큼 쪼개'), '서 가리키는 페이지에 나눠 줘요. 이걸 반복하면 점수가 어떤 값으로 ', b('수렴'), '해요. ', b('두 노드를 차례로 눌러'), ' 링크를 만들거나 지워 보세요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sD.el, h('div', { class: 'btn-row' }, button('👣 한 번 갱신', () => 한번(), { kind: 'mint' }), button('⏩ 10번', () => { for (let i = 0; i < 10; i++) 한번(false); 전부(); }, { kind: 'pink' }), 자동단추1, button('↩ 처음으로', 처음, { kind: 'ghost' }))), 계기1.el,
          h('div', { class: 'cols' }, 칸그림1, 칸막대1))),
      card({ title: '점수가 수렴하는 모습', emoji: '📉' }, 칸이력),
      card({ title: '한 페이지의 새 점수는 어떻게 계산될까?', emoji: '🧮' }, s보기.el, 칸과정),
      formula({ title: '수식 해부: 페이지랭크',
        tex: String.raw`PR(A)=\textcolor{#ff8a5c}{\frac{1-d}{N}}+\textcolor{#f6bd16}{d}\sum_{B\to A}\frac{\textcolor{#4ea8de}{PR(B)}}{\textcolor{#8b7cf6}{L(B)}}`,
        read: 'A 의 페이지랭크는 (1−d)/N 더하기 d 곱하기, A 를 가리키는 모든 B 에 대해 B 의 페이지랭크를 B 의 나가는 링크 수로 나눈 것의 합.',
        legend: [
          { sym: 'PR(B)', color: '#4ea8de', text: 'B 페이지의 현재 점수 — 점수가 높은 페이지가 하는 추천이 더 무겁다' },
          { sym: 'L(B)', color: '#8b7cf6', text: 'B 에서 나가는 링크 수 — B 가 가진 점수를 나가는 링크들에게 똑같이 나눠 준다(링크가 많을수록 하나의 몫은 작다)' },
          { sym: 'd', color: '#f6bd16', text: '감쇠 계수(보통 0.85) — 링크를 따라 계속 이동할 확률' },
          { sym: '\\frac{1-d}{N}', color: '#ff8a5c', text: '순간이동 몫 — 서퍼가 지루해져 아무 페이지로 건너뛸 확률(1−d)을 N 페이지에 똑같이 나눈 값. 고립된 페이지도 0 점은 안 되게 해 준다' },
        ],
        note: '모든 페이지의 점수 합은 항상 1 로 유지돼요(확률!). 이 식을 행렬로 쓰면 PR = M·PR 꼴이라, PR 은 행렬 M 의 「고유값 1 에 대응하는 고유벡터」예요(6·7단원의 고윳값과 연결).' }),
      card({ title: '실험실 2: 무작위 서퍼를 풀어 놓기', emoji: '🏄', tag: '시뮬레이션' },
        p('같은 답을 ', b('다른 방법'), '으로 얻을 수 있어요. 서퍼가 페이지에 있다가 ', b('d 의 확률'), '로 링크 중 하나를 무작위로 따라가고, ', b('1−d'), ' 의 확률로 지루해져 아무 페이지로 순간이동해요. 오래 방문한 페이지일수록 중요한 페이지! 방문 비율이 위의 점수와 같아져요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, sV.el, h('div', { class: 'btn-row' }, 자동단추2, button('⏩ 1000번 한꺼번에', () => { for (let i = 0; i < 1000; i++) 서퍼한걸음(false); 전부(); }, { kind: 'pink' }), button('↩ 처음으로', 서퍼리셋, { kind: 'ghost' }))), 계기2.el,
          h('div', { class: 'cols' }, 칸그림2, 칸막대2))),
      note('try', p('① d 를 0 으로 하면 어떻게 될까요? (링크를 전혀 안 따라가고 매번 순간이동 → 모든 페이지 1/6) ② d 를 0.99 로 올려 보세요. 점수가 수렴하는 데 오래 걸려요. ③ F 에서 C 로 링크를 걸면 C 의 점수와 F 의 점수가 어떻게 변하는지 보세요 — 링크를 ', em('받는'), ' 쪽이 이득을 보죠.')),
      deeper('링크가 없는 페이지(막다른 길)는 어떻게 하나?',
        p('나가는 링크가 하나도 없는 페이지에서는 서퍼가 갇혀요. 그러면 점수가 거기서 사라져 합이 1 보다 작아져요. 그래서 막다른 길에 도착하면 ', b('무조건 순간이동'), '하는 것으로 정해요(이 앱도 그렇게 계산해요). 링크 한 개를 모두 지워서 직접 확인해 보세요.')),
      quiz('u3-pagerank', [
        { q: '페이지 A 를 가리키는 링크가 (점수가 높은 페이지 하나) 와 (점수가 낮은 페이지 열 개) 중 어느 쪽일 때 A 의 점수가 더 오르기 쉬울까요?', options: ['꼭 열 개가 더 낫다고 할 수 없다 — 투표의 무게가 다르다', '항상 열 개', '링크 수만 중요', '아무 상관 없다'], answer: 0, explain: '링크 개수보다 「누가 추천했나」가 중요해요. 이게 페이지랭크의 핵심 생각.' },
        { q: '감쇠 계수 d = 0.85 일 때 서퍼가 순간이동할 확률은?', options: ['0.15', '0.85', '1', '0'], answer: 0, explain: '1 − d = 0.15.' },
        { q: '모든 페이지의 페이지랭크를 더하면?', options: ['항상 1', 'N', '0', 'd'], answer: 0, explain: '확률 분포이기 때문이에요(서퍼가 어딘가에는 있어요).' },
        { q: '페이지랭크는 인접 행렬 기반 행렬 M 에 대해 무엇일까요?', options: ['고유값 1 에 대응하는 고유벡터', '행렬식', '대각 성분의 합', '역행렬'], answer: 0, explain: 'PR = M·PR, 즉 M 을 곱해도 변하지 않는 벡터.' },
      ]),
    );

    /* ── 공통: 그래프 그림과 편집 ── */
    const 노드 = 위치.map((q) => ({ ...q }));
    const 그림만들기 = (칸, 크기함수, 윤곽) => {
      const g = plot(칸, { height: 300, xmin: 0, xmax: 10, ymin: 0, ymax: 6.4, pad: { l: 6, r: 6, t: 6, b: 6 } });
      g.render = () => { g.clear(); drawGraph(g, 노드, 간선, { directed: true, r: 크기함수, fill: (i) => 팔레트[i], label: (i) => 이름[i], outline: (i) => (i === 대기 ? '#2ec4a0' : 윤곽 ? 윤곽(i) : null), edgeWidth: () => 2.4 }); };
      g.onPointer({ down(x, y) { const i = g.nearest(노드, x, y, 28); if (i < 0) { 대기 = -1; 전부(); return; } if (대기 < 0) 대기 = i; else { if (대기 !== i) { 간선 = toggleEdge(간선, 대기, i, true); 처음(); 서퍼리셋(); } 대기 = -1; } 전부(); } });
      return g;
    };
    const g1 = 그림만들기(칸그림1, (i) => 14 + Math.sqrt(pr[i]) * 56);
    const g2 = 그림만들기(칸그림2, (i) => 14 + Math.sqrt(방문[i] / Math.max(1, 총)) * 56, (i) => (i === 서퍼 ? '#f6bd16' : null));
    const 막대1 = plot(칸막대1, { height: 300, xmin: -0.6, xmax: 5.6, ymin: 0, ymax: 0.6, xlabel: '', ylabel: '점수', pad: { l: 44, r: 8, t: 12, b: 32 } });
    const 막대2 = plot(칸막대2, { height: 300, xmin: -0.6, xmax: 5.6, ymin: 0, ymax: 0.6, xlabel: '', ylabel: '방문 비율', pad: { l: 44, r: 8, t: 12, b: 32 } });
    const 이력그림 = plot(칸이력, { height: 220, xmin: 0, xmax: 30, ymin: 0, ymax: 0.5, xlabel: '반복 횟수', ylabel: '점수' });
    const 정답 = () => pageRank(n, 간선, d, 400);
    막대1.render = () => {
      막대1.clear(); 막대1.axes({ xticks: [], yticks: [0, 0.2, 0.4, 0.6] });
      막대1.bars(이름.map((_, i) => i), pr, 0.6, { colors: 팔레트.slice(0, n) });
      const e = 정답(); 막대1.points(e.map((v, i) => ({ x: i, y: v, color: '#3a3550', r: 5 })));
      pr.forEach((v, i) => { 막대1.text(i, v + 0.045, fmt(v, 3), { size: 12, bold: true }); 막대1.text(i, -0.04, 이름[i], { bold: true }); });
      막대1.text(5.5, 0.55, '● 검정 점 = 수렴할 답', { align: 'right', size: 12 });
    };
    막대2.render = () => {
      막대2.clear(); 막대2.axes({ xticks: [], yticks: [0, 0.2, 0.4, 0.6] });
      const f = 방문.map((v) => v / Math.max(1, 총));
      막대2.bars(이름.map((_, i) => i), f, 0.6, { colors: 팔레트.slice(0, n) });
      막대2.points(정답().map((v, i) => ({ x: i, y: v, color: '#3a3550', r: 5 })));
      f.forEach((v, i) => { 막대2.text(i, v + 0.045, fmt(v, 3), { size: 12, bold: true }); 막대2.text(i, -0.04, 이름[i], { bold: true }); });
      막대2.text(5.5, 0.55, '● 검정 점 = 계산한 답', { align: 'right', size: 12 });
    };
    이력그림.render = () => {
      const T = Math.max(30, 이력.length - 1); 이력그림.setRange({ xmin: 0, xmax: T, ymin: 0, ymax: 0.5 }); 이력그림.clear(); 이력그림.axes();
      for (let i = 0; i < n; i++) 이력그림.line(이력.map((_, t) => t), 이력.map((v) => v[i]), { color: 팔레트[i], width: 3 });
      const e = 정답(); e.forEach((v, i) => 이력그림.seg(0, v, T, v, { color: 팔레트[i], width: 1, dash: [3, 4] }));
      이름.forEach((x, i) => 이력그림.text(T, 이력[이력.length - 1][i], ' ' + x, { color: 팔레트[i], bold: true, align: 'left' }));
    };

    function 과정() {
      const 나가 = neighbors(n, 간선, true), 들어오는 = [];
      간선.forEach(([a, c]) => { if (c === 보기) 들어오는.push(a); });
      const 막다른 = pr.reduce((s, v, i) => s + (나가[i].length ? 0 : v), 0);
      const 줄 = 들어오는.map((a) => h('tr', {}, h('td', { style: { padding: '3px 10px', fontWeight: 800, color: 팔레트[a] } }, 이름[a] + ' → ' + 이름[보기]), h('td', { style: { padding: '3px 10px' } }, `PR(${이름[a]}) = ${fmt(pr[a], 3)}`), h('td', { style: { padding: '3px 10px' } }, `÷ L = ${나가[a].length}`), h('td', { style: { padding: '3px 10px', fontWeight: 800 } }, '= ' + fmt(pr[a] / 나가[a].length, 3))));
      const 합 = 들어오는.reduce((s, a) => s + pr[a] / 나가[a].length, 0), 새 = (1 - d) / n + d * (합 + 막다른 / n);
      fill(칸과정,
        h('p', {}, `${이름[보기]} 를 가리키는 페이지: ${들어오는.length ? 들어오는.map((a) => 이름[a]).join(', ') : '없음 😢'}`),
        들어오는.length ? h('table', { style: { borderCollapse: 'collapse' } }, ...줄) : null,
        h('p', {}, `새 점수 = (1−${fmt(d, 2)})/${n} + ${fmt(d, 2)} × (${fmt(합, 3)}${막다른 > 1e-9 ? ` + 막다른 길 몫 ${fmt(막다른 / n, 3)}` : ''}) = `, h('b', {}, fmt(새, 4))),
        h('p', { style: { opacity: 0.8, fontSize: '.9em' } }, '▶ 「한 번 갱신」 을 누르면 모든 페이지가 이렇게 한꺼번에 새 점수를 받아요.'));
    }
    function 한번(그리기 = true) {
      const 앞 = pr; pr = pageRankStep(n, 간선, pr, d); 반복++; 이력.push(pr.slice());
      계기1.set('dl', fmt(pr.reduce((s, v, i) => s + Math.abs(v - 앞[i]), 0), 5));
      if (그리기) 전부();
    }
    function 처음() { pr = new Array(n).fill(1 / n); 반복 = 0; 이력 = [pr.slice()]; 계기1.set('dl', '—'); 전부(); }
    function 서퍼리셋() { 서퍼 = 0; 방문 = new Array(n).fill(0); 총 = 0; 계기2.set('last', '—'); 전부(); }
    function 서퍼한걸음(그리기 = true) {
      const nb = neighbors(n, 간선, true), 앞 = 서퍼;
      서퍼 = surferStep(n, nb, 서퍼, d, () => r.rand()); 방문[서퍼]++; 총++;
      순간 = !(nb[앞].includes(서퍼)); 계기2.set('last', `${이름[앞]} → ${이름[서퍼]}` + (순간 ? ' (순간이동)' : ' (링크)'));
      if (그리기) 전부();
    }
    function 전부() {
      g1.redraw(); g2.redraw(); 막대1.redraw(); 막대2.redraw(); 이력그림.redraw(); 과정();
      계기1.set('it', 반복); 계기1.set('top', 이름[pr.indexOf(Math.max(...pr))]); 계기2.set('tot', 총.toLocaleString());
    }
    loop((dt) => {
      if (자동1) { 누적1 += dt; if (누적1 > 0.45) { 누적1 = 0; 한번(); } }
      if (자동2) { 누적2 += dt; const dtc = 1 / 속도; while (누적2 > dtc) { 누적2 -= dtc; 서퍼한걸음(false); } 전부(); }
    });
    전부();
  },
};
