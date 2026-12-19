/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 6-5 이미지 분류 합성곱 신경망 — 3D 로 특징 맵 블록을 쌓아 크기·매개변수를 계산하고, 손으로 설계한 필터로 도형을 분류해 본다.
import { h, p, b, em, say, card, lab, slider, segmented, toggle, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { 색, colorMap, grayMap } from '../../lib/plot.js';
import { scene3d, THREE } from '../../lib/three3d.js';
import { fmt } from '../../lib/math.js';
import { cnnShapes, classifyShape, shapeImage, SHAPE_FILTERS, SHAPE_CLASSES, SHAPE_W } from './calc.js';
import { heatCanvas, matTable } from './view.js';

const 층색 = { input: '#7aa9d6', conv: '#ff8fab', pool: '#4ccbb0', dense: '#9b8cf7', softmax: '#f6bd16' };
const 숫자 = (n) => n.toLocaleString('ko-KR');

export default {
  id: 'cnn', title: '이미지 분류 합성곱 신경망', emoji: '🧱',
  summary: '합성곱 → 풀링을 쌓아 올린 신경망의 크기와 매개변수를 3D 로 보고, 필터 네 개로 도형을 알아맞혀 봐요.',
  render(root) {
    /* ───────── 실험실 1: 구조 쌓기(3D) ───────── */
    const a = { inH: 28, inC: 1, f1: 8, k1: 5, s1: 1, same1: false, f2: 16, k2: 5, s2: 1, same2: false, units: 64, classes: 10 };
    const 칸3d = h('div'), 표칸 = h('div', { style: { overflowX: 'auto' } });
    const 계기 = readouts([{ key: 'total', label: '전체 매개변수', color: 색.pink }, { key: 'conv', label: '합성곱 층 몫', color: 색.coral }, { key: 'dense', label: '밀집 층 몫', color: 색.lilac }, { key: 'fc', label: '(비교) 입력→밀집 직결', color: 색.gray }]);
    const 경고 = h('div', { style: { color: '#c2306a', fontWeight: 700 } });
    const 만들기 = (키, 라벨, min, max, step, 색깔, f = (v) => String(v)) => slider({ label: 라벨, min, max, step, value: a[키], fmt: f, color: 색깔, onInput: (v) => { a[키] = v; 다시(); } });
    const s입력 = segmented({ label: '입력 크기', options: [{ value: 16, label: '16×16' }, { value: 28, label: '28×28' }, { value: 32, label: '32×32' }], value: 28, onChange: (v) => { a.inH = v; 다시(); } });
    const s채널 = segmented({ label: '입력 채널', options: [{ value: 1, label: '흑백(1)' }, { value: 3, label: '컬러(3)' }], value: 1, onChange: (v) => { a.inC = v; 다시(); } });
    const f1 = 만들기('f1', '합성곱 1 필터 수 F₁', 2, 32, 2, 색.pink, (v) => v + '개'), k1 = 만들기('k1', '합성곱 1 커널 k₁', 3, 7, 2, 색.pink, (v) => v + '×' + v), s1 = 만들기('s1', '합성곱 1 보폭 s₁', 1, 2, 1, 색.pink);
    const f2 = 만들기('f2', '합성곱 2 필터 수 F₂', 2, 48, 2, 색.coral, (v) => v + '개'), k2 = 만들기('k2', '합성곱 2 커널 k₂', 3, 7, 2, 색.coral, (v) => v + '×' + v), s2 = 만들기('s2', '합성곱 2 보폭 s₂', 1, 2, 1, 색.coral);
    const u = 만들기('units', '밀집 층 뉴런 수', 16, 256, 16, 색.lilac);
    const t1 = toggle({ label: '합성곱 1: 같은 크기 패딩(same)', value: false, onChange: (v) => { a.same1 = v; 다시(); } });
    const t2 = toggle({ label: '합성곱 2: 같은 크기 패딩(same)', value: false, onChange: (v) => { a.same2 = v; 다시(); } });
    const 프리셋 = h('div', { class: 'btn-row' },
      button('LeNet 풍', () => 넣기({ inH: 28, inC: 1, f1: 6, k1: 5, s1: 1, same1: false, f2: 16, k2: 5, s2: 1, same2: false, units: 128 }), { kind: 'ghost' }),
      button('작고 가볍게', () => 넣기({ inH: 28, inC: 1, f1: 4, k1: 3, s1: 1, same1: true, f2: 8, k2: 3, s2: 1, same2: true, units: 32 }), { kind: 'ghost' }),
      button('크고 깊게', () => 넣기({ inH: 32, inC: 3, f1: 32, k1: 3, s1: 1, same1: true, f2: 48, k2: 3, s2: 1, same2: true, units: 256 }), { kind: 'ghost' }));
    function 넣기(v) { Object.assign(a, v); [[f1, 'f1'], [k1, 'k1'], [s1, 's1'], [f2, 'f2'], [k2, 'k2'], [s2, 's2'], [u, 'units']].forEach(([s, k]) => s.set(a[k], false)); s입력.set(a.inH, false); s채널.set(a.inC, false); t1.set(a.same1); t2.set(a.same2); }

    /* ───────── 실험실 2: 도형 분류기 ───────── */
    const G = 12;
    let 그림 = shapeImage(G, 'plus'), 붓 = 1;
    const 그림판 = heatCanvas({ width: 300, label: '12×12 그림판(흰 선을 그려 보세요)' });
    const 필터칸 = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } });
    const 확률칸 = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } });
    const 판정 = h('div', { style: { fontSize: '18px', fontWeight: 800, color: '#6a4c93' } });
    const s붓 = segmented({ label: '붓', options: [{ value: 1, label: '🖌️ 칠하기' }, { value: 0, label: '🧽 지우기' }], value: 1, onChange: (v) => { 붓 = v; } });
    const 도형단추 = h('div', { class: 'btn-row' }, [['세로선', 'v'], ['가로선', 'h'], ['더하기', 'plus'], ['엑스', 'x']].map(([t, k]) => button(t, () => { 그림 = shapeImage(G, k); 분류(); }, { kind: 'ghost' })),
      button('🧹 지우기', () => { 그림 = 그림.map((r) => r.map(() => 0)); 분류(); }, { kind: 'ghost' }));
    그림판.onCell({ down: (i, j) => 칠(i, j), move: (i, j, e, 눌림) => { if (눌림) 칠(i, j); } });
    function 칠(i, j) { if (i >= 0 && i < G && j >= 0 && j < G && 그림[i][j] !== 붓) { 그림[i][j] = 붓; 분류(); } }

    root.append(
      say(p('🧱 합성곱 신경망(CNN)은 ', b('합성곱 → 풀링'), ' 한 쌍을 여러 번 쌓고, 마지막에 ', em('밀집 층 + 소프트맥스'), '로 「이 사진은 고양이일 확률 0.93」처럼 답해요.'),
        p('쌓을수록 그림은 ', b('작아지고(풀링·보폭)'), ', 특징 맵의 장 수(필터 수)는 ', b('늘어나요'), '. 아래 3D 에서 슬라이더로 구조를 바꾸며 크기와 매개변수가 어떻게 달라지는지 봐요.')),
      card({ title: '실험실 1: 합성곱 신경망 블록 쌓기', emoji: '🧊', tag: '3D' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, h('b', {}, '구조 바꾸기'), 프리셋, s입력.el, s채널.el, f1.el, k1.el, s1.el, t1.el, f2.el, k2.el, s2.el, t2.el, u.el, 경고), 계기.el, 칸3d, 표칸)),
      note('idea', p('필터 수를 키우면 블록이 ', b('두꺼워'), '지고(채널 증가), 풀링 때마다 블록의 ', b('앞면이 작아'), '져요. 노란 상자는 커널이 한 번에 보는 영역 크기예요. 밀집 층의 매개변수가 대부분을 차지하는 것도 보세요 — 그래서 합성곱으로 먼저 줄여 놓는 거예요!')),
      formula({ title: '수식 해부: 합성곱 층의 매개변수 수',
        tex: String.raw`\textcolor{#8b7cf6}{P} = \left(\textcolor{#ff6f91}{k}\times\textcolor{#ff6f91}{k}\times\textcolor{#4ea8de}{C_{in}} + \textcolor{#f6bd16}{1}\right)\times \textcolor{#2ec4a0}{F}`,
        read: '매개변수 P 는, (커널 가로 곱하기 세로 곱하기 들어오는 채널 수 더하기 편향 1) 곱하기 필터 수 F.',
        legend: [
          { sym: 'k \\times k', color: '#ff6f91', text: '커널 한 장의 칸 수(예: 5×5 = 25)' },
          { sym: 'C_{in}', color: '#4ea8de', text: '들어오는 채널 수 — 커널은 모든 채널을 동시에 본다(그래서 곱한다)' },
          { sym: '1', color: '#f6bd16', text: '편향(bias) — 필터마다 숫자 하나' },
          { sym: 'F', color: '#2ec4a0', text: '필터 수 = 나가는 채널 수. 필터 하나가 특징 맵 한 장을 만든다' },
        ],
        note: '입력 크기가 28×28 이든 1000×1000 이든 P 는 같아요! (k²·Cin+1)·F 에는 그림 크기가 없죠. 이것이 가중치 공유의 힘이에요. 예: 5×5 커널, 흑백(1), 필터 6 개 → (25+1)·6 = 156.' }),
      card({ title: '실험실 2: 손으로 설계한 필터로 도형 알아맞히기', emoji: '🔍', tag: '시뮬레이션' },
        p('실제 CNN 은 필터 숫자를 학습으로 찾아요. 여기서는 원리를 보려고 ', b('필터 4 개를 사람이 설계'), '했어요: 세로선, 가로선, ／, ＼ 감지기. 흐름은 합성곱 → ReLU → 최대 풀링 → 합 → 밀집 → 소프트맥스예요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, s붓.el, h('b', {}, '본보기'), 도형단추, 판정), 확률칸, h('div', { style: { display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-start' } }, 그림판.el, 필터칸))),
      note('try', p('「더하기」를 불러오면 세로 필터와 가로 필터가 ', b('둘 다'), ' 밝아져 「더하기」 점수가 가장 높아요. 세로선만 남기려고 가로 부분을 지워 보세요 — 가로 필터 맵이 꺼지면서 판정이 「세로선」으로 바뀌어요. 마음대로 낙서해서 헷갈리게 해 봐요!')),
      formula({ title: '수식 해부: 소프트맥스(점수 → 확률)',
        tex: String.raw`\textcolor{#2ec4a0}{P_i} = \frac{e^{\textcolor{#ff6f91}{z_i}}}{\sum_{\textcolor{#8b7cf6}{j}} e^{\textcolor{#ff6f91}{z_j}}}, \qquad \textcolor{#ff6f91}{z_i} = \sum_{\textcolor{#4ea8de}{f}} \textcolor{#f6bd16}{W_{i f}}\;\textcolor{#4ea8de}{x_f}`,
        read: 'i 번째 부류의 확률은, 그 점수의 지수를 모든 부류 점수의 지수의 합으로 나눈 것. 점수는 필터 반응 x 에 가중치 W 를 곱해 더한 것.',
        legend: [
          { sym: 'x_f', color: '#4ea8de', text: 'f 번째 필터가 풀링 뒤 반응한 총량(그림판 아래 막대)' },
          { sym: 'W_{if}', color: '#f6bd16', text: '밀집 층 가중치 — 이 부류에 그 필터가 얼마나 도움이 되는가(+면 증거, −면 반증)' },
          { sym: 'z_i', color: '#ff6f91', text: '점수(로짓) — 아직 확률이 아닌 값. 음수도 가능' },
          { sym: 'P_i', color: '#2ec4a0', text: '확률 — 모두 0 이상이고 합이 1' },
        ],
        note: 'e^z 는 항상 양수이고 점수가 큰 쪽을 더 크게 키워서 「가장 그럴듯한 부류」가 확률을 거의 독차지해요. 아래 가중치 표의 숫자는 이 레슨에서 사람이 정한 값이고, 실제 학습에서는 데이터로 찾아요.' }),
      deeper('가중치 W 표와 학습의 역할',
        p('이 데모의 밀집 층 가중치(행 = 부류, 열 = 세로·가로·／·＼ 필터)는 다음과 같아요. 예를 들어 「더하기」 행은 세로·가로에 +0.8, 대각에 −1.5 — 「세로와 가로가 같이 있고 대각은 없을 때」 점수가 커지는 설계예요.'),
        matTable(SHAPE_W, { fmt: (v) => fmt(v, 1), size: 14 }),
        p('진짜 CNN 은 이 필터 숫자(커널)와 W 를 모두 정답 사진 수만 장으로 ', b('경사 하강법'), '으로 학습해요(5·7단원). 신기하게도 학습된 첫 층 필터는 이 데모처럼 「선·경계 감지기」 모양이 돼요.')),
      quiz('u6-cnn', [
        { q: '입력 28×28, 커널 5×5, 보폭 1, 패딩 없음의 합성곱을 하면 한 변 크기는?', options: ['24', '28', '23', '14'], answer: 0, explain: '(28 − 5)/1 + 1 = 24.' },
        { q: '채널 3(컬러)에 3×3 커널, 필터 16 개인 합성곱 층의 매개변수 수는?', options: ['448', '144', '432', '27'], answer: 0, explain: '(3·3·3 + 1)·16 = 28·16 = 448.' },
        { q: '합성곱 층의 매개변수 수는 입력 그림이 커지면?', options: ['변하지 않는다', '그림 칸 수만큼 늘어난다', '커널 수만큼 줄어든다', '두 배가 된다'], answer: 0, explain: '커널 숫자를 모든 위치에서 공유하므로 그림 크기와 무관해요.' },
        { q: '소프트맥스 출력의 성질로 맞는 것은?', options: ['모두 0 이상이고 합이 1', '합이 부류 수와 같다', '음수가 나올 수 있다', '가장 큰 점수의 확률이 항상 1 이다'], answer: 0, explain: 'e 의 거듭제곱은 양수이고 전체 합으로 나누니 합이 1 이에요.' },
      ]),
    );

    /* ── 3D 장면 ── */
    const s = scene3d(칸3d, { height: 420, camera: [6, -14, 6], target: [6, 0, 0] });
    const 바닥 = s.grid(30, 30); 바닥.position.z = -1.9;
    let 모음 = null, 처음 = true;
    function 지우기() { if (!모음) return; 모음.traverse((o) => { o.geometry && o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map && m.map.dispose(); m.dispose(); }); }); s.scene.remove(모음); 모음 = null; }
    function 박스(x0, w, y, z0, hz, 색깔, 투명 = 0.9) {
      const g = new THREE.BoxGeometry(w, y, hz), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 색깔, transparent: true, opacity: 투명, roughness: 0.5 }));
      m.position.set(x0 + w / 2, 0, z0 + hz / 2);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x3a3550, transparent: true, opacity: 0.45 })); e.position.copy(m.position);
      const gp = new THREE.Group(); gp.add(m, e); return gp;
    }
    function 다시() {
      const R = cnnShapes(a), L = R.layers;
      지우기(); 모음 = new THREE.Group(); s.scene.add(모음);
      let x = 0, 앞 = null;
      const 면 = (hh) => 0.18 + (2.6 * Math.min(hh, 32)) / 32, 두께 = (c) => 0.14 + 0.075 * Math.sqrt(c);
      L.forEach((l, idx) => {
        const hh = Math.max(1, l.h);
        let w, 크기, 위, 그룹;
        if (l.type === 'dense') { w = 0.35; 크기 = 0.35; 위 = 0.6 + (2.2 * Math.min(l.c, 256)) / 256; 그룹 = 박스(x, w, 크기, -위 / 2, 위, 층색.dense); }
        else if (l.type === 'softmax') {
          w = 0.35; 위 = l.c * 0.2; 그룹 = new THREE.Group();
          for (let q = 0; q < l.c; q++) 그룹.add(박스(x, w, 0.18, -위 / 2 + q * 0.2, 0.16, 층색.softmax));
        } else { w = 두께(l.c); 크기 = 면(hh); 위 = 크기; 그룹 = 박스(x, w, 크기, -위 / 2, 위, 층색[l.type]); }
        모음.add(그룹);
        // 합성곱: 이전 블록 위에 커널이 보는 영역(노란 상자)
        if (l.type === 'conv' && 앞) {
          const 칸크기 = 앞.크기 / Math.max(1, 앞.h), kk = l.k * 칸크기;
          모음.add(박스(앞.x - 0.03, 앞.w + 0.06, Math.min(kk, 앞.크기), 앞.크기 / 2 - Math.min(kk, 앞.크기), Math.min(kk, 앞.크기), '#ffd84d', 0.8));
        }
        const 이름 = l.type === 'input' ? `입력 ${hh}×${hh}×${l.c}` : l.type === 'dense' ? `밀집 ${l.c}` : l.type === 'softmax' ? `확률 ${l.c}` : `${l.name.replace(' ', '')} ${hh}×${hh}×${l.c}`;
        const 라벨 = s.label(이름, [x + w / 2, 0, 위 / 2 + 0.5 + (idx % 3) * 0.5], { color: '#3a3550', size: 0.36, bg: 'rgba(255,255,255,.85)' });
        모음.add(라벨);
        if (l.type === 'conv' || l.type === 'pool' || l.type === 'input') 앞 = { x, w, h: hh, 크기 };
        x += w + 0.75;
      });
      const 가운데 = (x - 0.75) / 2;
      if (처음) { s.camera.position.set(가운데 + 1, -Math.max(11, x * 0.8), 5.5); s.controls.target.set(가운데, 0, 0); s.controls.update(); 처음 = false; }
      // 표
      fill(표칸, h('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '14px', marginTop: '8px' } },
        h('tr', { style: { background: '#f3eefb', color: '#6a4c93' } }, ['층', '출력 크기(가로×세로×채널)', '매개변수'].map((t) => h('th', { style: { padding: '6px', textAlign: 'left' } }, t))),
        L.map((l) => h('tr', { style: { borderTop: '1px solid #ece6f5' } },
          h('td', { style: { padding: '5px 6px', fontWeight: 700, color: 층색[l.type] === '#f6bd16' ? '#b8860b' : '#3a3550' } }, h('span', { style: { display: 'inline-block', width: '10px', height: '10px', borderRadius: '3px', background: 층색[l.type], marginRight: '6px' } }), l.name, l.type === 'conv' ? ` (${l.k}×${l.k}, 보폭 ${l.s}${l.p ? ', 패딩 ' + l.p : ''})` : ''),
          h('td', { style: { padding: '5px 6px' } }, l.type === 'dense' || l.type === 'softmax' ? `${l.c}개 뉴런` + (l.flat ? ` (펼친 입력 ${숫자(l.flat)})` : '') : `${l.h}×${l.w}×${l.c}`),
          h('td', { style: { padding: '5px 6px', fontVariantNumeric: 'tabular-nums' } }, 숫자(l.params))))));
      const 합conv = L.filter((l) => l.type === 'conv').reduce((q, l) => q + l.params, 0), 합dense = L.filter((l) => l.type === 'dense' || l.type === 'softmax').reduce((q, l) => q + l.params, 0);
      계기.set('total', 숫자(R.total)); 계기.set('conv', 숫자(합conv)); 계기.set('dense', 숫자(합dense));
      계기.set('fc', 숫자((a.inH * a.inH * a.inC + 1) * a.units));
      fill(경고, R.valid ? '' : '⚠️ 그림이 너무 작아져 층이 만들어지지 않아요(크기가 1보다 작음). 커널·보폭을 줄이거나 패딩을 켜 보세요.');
    }
    다시();

    function 분류() {
      const r = classifyShape(그림);
      그림판.draw(그림, { map: grayMap(0, 1) });
      fill(필터칸, SHAPE_FILTERS.map((f, i) => {
        const 맵 = 새캔버스(), 풀 = 새캔버스();
        const 행 = h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', borderLeft: `6px solid ${f.color}`, paddingLeft: '8px' } },
          h('div', { style: { minWidth: '90px' } }, h('div', { style: { fontWeight: 800, fontSize: '13px', color: '#3a3550' } }, f.name), matTable(f.k, { fmt: (v) => String(v), size: 11 })),
          h('div', { style: { width: '110px' } }, 맵.el), h('div', { style: { width: '62px' } }, 풀.el),
          h('div', { style: { fontWeight: 800, color: f.color === '#f6bd16' ? '#b8860b' : f.color, minWidth: '70px' } }, `반응 ${fmt(r.feats[i], 1)}`));
        맵.draw(r.act[i], { map: colorMap(0, 6, '#fffdf8', f.color), grid: false });
        풀.draw(r.pooled[i], { map: colorMap(0, 6, '#fffdf8', f.color), grid: false });
        return 행;
      }));
      fill(확률칸, h('div', { style: { fontWeight: 700, color: '#6a4c93', fontSize: '14px' } }, '소프트맥스 확률'), SHAPE_CLASSES.map((c, i) => h('div', { style: { display: 'grid', gridTemplateColumns: '84px 1fr 50px', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700 } },
        h('span', {}, c), h('div', { style: { background: '#f1edf8', borderRadius: '8px', height: '16px', overflow: 'hidden' } }, h('div', { style: { width: (r.probs[i] * 100).toFixed(1) + '%', height: '100%', background: i === r.best && !r.empty ? '#2ec4a0' : '#c9bfe6', transition: 'width .2s' } })), h('span', {}, fmt(r.probs[i] * 100, 0) + '%'))));
      fill(판정, r.empty ? '🫥 아직 아무것도 그리지 않았어요.' : `🤖 이건 「${SHAPE_CLASSES[r.best]}」 같아요! (확신 ${fmt(r.probs[r.best] * 100, 0)}%)`);
    }
    function 새캔버스() { return heatCanvas({ width: 110, minWidth: 0 }); }
    분류();
  },
};
