/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 8-4 트랜스포머와 어텐션 — 질문(Q)·열쇠(K)·내용(V)으로 「어느 낱말을 얼마나 볼까」를 계산해 호(arc)와 히트맵으로 본다.
import { h, p, b, em, say, card, lab, slider, segmented, toggle, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색, colorMap } from '../../lib/plot.js';
import { fmt, rng, dot } from '../../lib/math.js';
import { attentionRow, attentionMatrix, positionalEncoding } from './calc.js';
import { softmax } from '../../lib/math.js';

const 낱말 = ['고양이가', '쥐를', '쫓았고', '그것은', '빨리', '도망쳤다'];
// 지어낸 작은 벡터(차원 3). K·Q 의 뜻: [명사 찾기/명사임, 동사 찾기/동사임, 「당한 쪽」 찾기/당한 쪽임]
const K = [[1.6, 0, 0], [1.5, 0, 1.2], [0, 1.6, 0], [0.5, 0, 0.3], [0, 0.5, 0], [0, 1.4, 0]];
const Q0 = [[0.6, 1.2, 0], [0.3, 1.3, 0.2], [1.3, 0.2, 0.8], [1.2, 0.3, 1.4], [0.1, 1.4, 0], [1.0, 0.3, 1.3]];
const V = [[1, 0, 0.3], [0.9, 0, 0.4], [0, 1, 0.6], [0.3, 0, 0], [0, 0.2, 1], [0.2, 1, 0.8]];   // 내용: [동물성, 행동, 속도]

export default {
  id: 'attention', title: '트랜스포머와 어텐션', emoji: '🔦',
  summary: '문장 속 낱말이 「다른 낱말들 중 누구를 얼마나 볼까」를 점수 → 소프트맥스 → 가중 평균으로 계산해요.',
  render(root) {
    let 선택 = 3, 스케일 = true;
    const Q = Q0.map((q) => q.slice());
    const s질문 = segmented({ label: '질문을 던지는 낱말(Query)', options: 낱말.map((w, i) => ({ value: i, label: w })), value: 선택, onChange: (v) => { 선택 = v; 슬라이더맞춤(); 갱신(); } });
    const 이름 = ['명사를 찾는 정도', '동사를 찾는 정도', '「당한 쪽」을 찾는 정도'];
    const 슬 = [0, 1, 2].map((k) => slider({ label: `q${k + 1}: ${이름[k]}`, min: -2, max: 3, step: 0.1, value: Q[선택][k], fmt: (v) => fmt(v, 1), color: ['#ff6f91', '#2ec4a0', '#4ea8de'][k], onInput: (v) => { Q[선택][k] = v; 갱신(); } }));
    const t스케일 = toggle({ label: '√d 로 나눠 주기(스케일링)', value: 스케일, onChange: (v) => { 스케일 = v; 갱신(); } });
    const 초기화 = button('↺ 이 낱말의 Q 되돌리기', () => { Q[선택] = Q0[선택].slice(); 슬라이더맞춤(); 갱신(); }, { kind: 'ghost' });
    const 계기 = readouts([{ key: 'top', label: '가장 크게 보는 낱말', color: 색.pink }, { key: 'max', label: '그 가중치', color: 색.lilac }, { key: 'out', label: '섞어 만든 새 내용 [동물성, 행동, 속도]', color: 색.mint }]);
    const 호칸 = h('div'), 표칸 = h('div', { style: { overflowX: 'auto' } }), 행렬칸 = h('div');
    function 슬라이더맞춤() { 슬.forEach((s, k) => s.set(Q[선택][k], false)); }

    function 표() {
      const r = attentionRow(Q[선택], K, V, 스케일), 원점수 = K.map((k) => dot(Q[선택], k));
      const th = (t) => h('th', { style: { padding: '4px 8px', background: '#f3edff', fontSize: '12px', whiteSpace: 'nowrap' } }, t);
      const td = (t, st = {}) => h('td', { style: { padding: '4px 8px', textAlign: 'center', fontSize: '13px', borderBottom: '1px solid #f0eaf8', ...st } }, t);
      fill(표칸, h('table', { style: { borderCollapse: 'collapse', margin: '0 auto' } },
        h('tr', {}, th('단계'), 낱말.map((w, i) => th(w + (i === 선택 ? ' ★' : '')))),
        h('tr', {}, td('① 점수 q·k', { fontWeight: 700 }), 원점수.map((v) => td(fmt(v, 2)))),
        h('tr', {}, td(스케일 ? '② ÷√3' : '② (나누기 없음)', { fontWeight: 700 }), r.scores.map((v) => td(fmt(v, 2)))),
        h('tr', {}, td('③ 소프트맥스', { fontWeight: 700 }), r.weights.map((w) => td(fmt(w, 3), { background: `rgba(255,111,145,${(w * 0.9).toFixed(2)})`, fontWeight: 700 }))),
      ));
      return r;
    }
    function 갱신() {
      const r = 표(); const i = r.weights.indexOf(Math.max(...r.weights));
      계기.set('top', 낱말[i] + (i === 선택 ? ' (자기 자신)' : '')); 계기.set('max', fmt(r.weights[i] * 100, 1) + '%'); 계기.set('out', `[${r.out.map((x) => fmt(x, 2)).join(', ')}]`);
      호.redraw(); 행렬.redraw();
    }

    root.append(
      say(p('문장을 읽을 때 「그것은」이 무엇을 가리키는지 알려면 ', b('앞쪽 낱말들을 다시 살펴봐야'), ' 하죠? 트랜스포머의 ', b('어텐션(attention)'), '이 바로 그 일을 해요. 낱말마다 「나는 어떤 낱말을 찾고 있어요(Q)」, 「나는 이런 낱말이에요(K)」를 갖고 있고, 서로 얼마나 맞는지 점수를 매겨요.'),
        p('아래 문장은 「고양이가 쥐를 쫓았고, 그것은 빨리 도망쳤다」예요. 질문하는 낱말을 골라 보세요. 기본은 ', em('그것은'), '이에요!')),
      card({ title: '실험실 1: 한 낱말의 시선', emoji: '🔦', tag: '직접 해 보기' },
        p('분홍 호가 두꺼울수록 그 낱말을 많이 봐요. q 슬라이더(찾는 조건)를 바꾸면 시선이 바로 옮겨 가요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s질문.el, ...슬.map((s) => s.el), t스케일.el, 초기화), 계기.el, 호칸, 표칸)),
      note('idea', p('「그것은」의 Q 는 「대상이 되는 명사」를 찾아요([1.2, 0.3, 1.4]). 「쥐를」의 K 는 명사이면서 「당한 쪽」이라 점수가 가장 높아요. 그래서 「그것은」은 ', b('쥐'), '를 크게 봐요. q3 를 0 으로 내려 보면 고양이 쪽으로 시선이 옮겨 가요 — 어텐션이 「누구를 가리키는지」를 정하는 거예요.')),
      card({ title: '실험실 2: 모든 낱말의 어텐션 지도', emoji: '🔥', tag: '히트맵' },
        p('가로줄 = 질문하는 낱말, 세로줄 = 바라보는 낱말. 각 줄의 합은 1(100%)이에요. 줄을 눌러 선택해 보세요.'), 행렬칸),
      formula({ title: '수식 해부: 스케일드 닷 프로덕트 어텐션',
        tex: String.raw`\mathrm{Attn}(\textcolor{#ff6f91}{Q},\textcolor{#4ea8de}{K},\textcolor{#2ec4a0}{V}) = \mathrm{softmax}\!\left(\frac{\textcolor{#ff6f91}{Q}\textcolor{#4ea8de}{K}^{\!\top}}{\sqrt{\textcolor{#8b7cf6}{d}}}\right)\textcolor{#2ec4a0}{V}`,
        read: '어텐션은, Q 곱하기 K 전치를 루트 d 로 나눈 것에 소프트맥스를 씌우고, 그걸 V 에 곱한 것.',
        legend: [
          { sym: 'Q', color: '#ff6f91', text: '질문(Query) — 「나는 이런 낱말을 찾아요」 숫자 줄. 낱말마다 하나' },
          { sym: 'K', color: '#4ea8de', text: '열쇠(Key) — 「나는 이런 낱말이에요」 숫자 줄. Q 와 내적하면 얼마나 맞는지 점수가 나온다' },
          { sym: 'V', color: '#2ec4a0', text: '내용(Value) — 실제로 가져올 정보. 점수(가중치)대로 섞어서 새 표현을 만든다' },
          { sym: '\\sqrt{d}', color: '#8b7cf6', text: '차원 d(여기선 3)의 제곱근 — 내적이 너무 커져 소프트맥스가 한 곳만 100% 보는 것을 막는다' },
          { sym: '\\mathrm{softmax}', color: '#3a3550', text: '점수를 0~1 확률로 바꿔 합이 1 이 되게 한다(5단원)' },
        ],
        note: '표의 ①②③ 이 수식의 순서와 같아요: ① QKᵀ(내적) → ② 나누기 √d → ③ softmax → 그 가중치로 V 를 가중 평균(④, 계기판의 「새 내용」).' }),
      deeper('📏 왜 √d 로 나눌까? — 차원이 커지면 점수가 폭주해요',
        p('q, k 의 각 성분이 평균 0, 분산 1 인 난수라면 q·k 는 평균 0, ', b('분산 d'), '(표준편차 √d)예요. 차원이 클수록 점수가 크게 흩어져서 소프트맥스가 「한 낱말에 거의 100%」가 되고, 학습 신호(기울기)가 거의 사라져요. √d 로 나누면 분산이 1 로 돌아와요.'),
        ((() => {
          let d = 64; const r = rng(11);
          const 읽음 = readouts([{ key: 'a', label: '그냥 내적의 표준편차', color: 색.pink }, { key: 'b', label: '√d 로 나눈 뒤', color: 색.mint }, { key: 'c', label: '가장 큰 가중치(키 8개 중)', color: 색.lilac }, { key: 'e', label: '√d 로 나눈 뒤 가장 큰 가중치', color: 색.sky }]);
          const 계산 = () => {
            const 점수 = [], 최대1 = [], 최대2 = [];
            for (let t = 0; t < 300; t++) { const q = Array.from({ length: d }, () => r.normal()); const sc = Array.from({ length: 8 }, () => dot(q, Array.from({ length: d }, () => r.normal()))); 점수.push(...sc); 최대1.push(Math.max(...softmax(sc))); 최대2.push(Math.max(...softmax(sc.map((x) => x / Math.sqrt(d))))); }
            const sd = Math.sqrt(점수.reduce((a, x) => a + x * x, 0) / 점수.length), 평균 = (a) => a.reduce((x, y) => x + y, 0) / a.length;
            읽음.set('a', fmt(sd, 2)); 읽음.set('b', fmt(sd / Math.sqrt(d), 2)); 읽음.set('c', fmt(평균(최대1) * 100, 0) + '%'); 읽음.set('e', fmt(평균(최대2) * 100, 0) + '%');
          };
          const sd = slider({ label: '차원 d', min: 1, max: 512, step: 1, value: d, fmt: (v) => String(v), color: '#8b7cf6', onInput: (v) => { d = v; 계산(); } });
          계산();
          return h('div', {}, sd.el, 읽음.el);
        })()),
        p('차원을 키우면 「그냥 내적」의 최대 가중치만 100% 에 가까워지고, √d 로 나눈 쪽은 안정적으로 유지돼요.')),
      deeper('📍 위치 인코딩 — 순서는 어디서 알까?',
        p('어텐션은 낱말들을 「한 줌의 집합」처럼 다뤄서 순서를 몰라요(「고양이가 쥐를」 = 「쥐를 고양이가」?). 그래서 낱말 벡터에 ', b('위치마다 다른 파동 무늬'), '를 더해 줘요.'),
        h('div', { style: { fontFamily: 'monospace', margin: '6px 0' } }, 'PE(pos, 2i) = sin( pos / 10000^(2i/d) ),  PE(pos, 2i+1) = cos( pos / 10000^(2i/d) )'),
        p('낮은 차원일수록 빨리 진동(자세한 위치), 높은 차원일수록 천천히 진동(큰 위치)해요 — 시계의 초침·분침·시침처럼요. 가로 = 차원(0~15), 세로 = 위치(0~23), 색 = 값.'),
        h('div', { id: 'u8att-pe' })),
      quiz('u8-attention', [
        { q: '어텐션에서 Q 와 K 의 내적(점수)이 큰 낱말에 대해 일어나는 일은?', options: ['소프트맥스 뒤 가중치가 커져 그 낱말의 V 를 많이 가져온다', '그 낱말이 문장에서 삭제된다', 'K 와 V 가 서로 바뀐다', '아무 일도 없다'], answer: 0, explain: '점수 → 소프트맥스 → 가중치 → V 의 가중 평균 순서예요.' },
        { q: '한 줄(한 낱말의 질문)의 어텐션 가중치를 모두 더하면?', options: ['1', '0', '낱말 수', '정해져 있지 않다'], answer: 0, explain: '소프트맥스의 출력은 합이 1 인 확률이에요.' },
        { q: '√d 로 나누는 가장 큰 이유는?', options: ['차원이 클 때 내적이 너무 커져 소프트맥스가 한 곳에 쏠리는 것을 막으려고', '계산을 빠르게 하려고', '음수를 없애려고', '차원을 d 로 줄이려고'], answer: 0, explain: '내적의 분산이 d 에 비례해서 커지는 것을 보정해요.' },
      ]),
    );

    const 호 = plot(호칸, { height: 270, xmin: -0.7, xmax: 5.7, ymin: -0.6, ymax: 4.3, pad: { l: 10, r: 10, t: 10, b: 10 } });
    호.render = () => {
      호.clear(); const r = attentionRow(Q[선택], K, V, 스케일), ctx = 호.ctx;
      낱말.forEach((w, i) => {
        호.points([[i, 0]], { color: i === 선택 ? 색.pink : 색.sky, r: 9 });
        호.text(i, -0.35, w, { size: 13, bold: i === 선택, color: i === 선택 ? '#ff6f91' : '#3a3550' });
      });
      r.weights.forEach((w, j) => {
        if (w < 0.004) return;
        const x1 = 호.X(선택), x2 = 호.X(j), y0 = 호.Y(0.1), hh = j === 선택 ? 70 : 40 + Math.abs(j - 선택) * 28;
        ctx.save(); ctx.strokeStyle = '#ff6f91'; ctx.globalAlpha = 0.25 + 0.7 * Math.min(1, w * 1.4); ctx.lineWidth = 1 + 22 * w; ctx.lineCap = 'round';
        ctx.beginPath();
        if (j === 선택) { ctx.arc(x1, y0 - 22, 20, 0.2 * Math.PI, 2.8 * Math.PI); } else { ctx.moveTo(x1, y0); ctx.quadraticCurveTo((x1 + x2) / 2, y0 - hh * 2, x2, y0); }
        ctx.stroke(); ctx.restore();
        const lx = j === 선택 ? x1 : (x1 + x2) / 2, ly = j === 선택 ? y0 - 58 : y0 - hh - 6;
        호.text(lx, ly, fmt(w * 100, 0) + '%', { px: true, size: 13, bold: true, color: '#d6406a', bg: 'rgba(255,253,248,0.85)' });
      });
    };
    const 행렬 = plot(행렬칸, { height: 340, xmin: 0, xmax: 6, ymin: 0, ymax: 6, pad: { l: 78, r: 12, t: 54, b: 8 } });
    행렬.render = () => {
      행렬.clear(); const W = attentionMatrix(Q, K, 스케일), n = 낱말.length;
      행렬.heat(W, { x0: 0, x1: n, y0: 0, y1: n, map: colorMap(0, 1, '#ffffff', '#ff6f91') });
      낱말.forEach((w, i) => {
        행렬.text(행렬.X(i + 0.5), 행렬.o.pad.t - 14, w, { px: true, size: 12 });
        행렬.text(행렬.o.pad.l - 6, 행렬.Y(n - i - 0.5), w, { px: true, size: 12, align: 'right', bold: i === 선택, color: i === 선택 ? '#ff6f91' : '#3a3550' });
        W[i].forEach((v, j) => 행렬.text(j + 0.5, n - i - 0.5, fmt(v, 2), { size: 12, color: v > 0.55 ? '#fff' : '#3a3550' }));
      });
      행렬.rect(0, n - 선택 - 1, n, 1, { stroke: '#3a3550', width: 3 });
    };
    행렬.onPointer({ down(x, y) { const i = Math.floor(낱말.length - y); if (i >= 0 && i < 낱말.length) { 선택 = i; s질문.set(i, false); 슬라이더맞춤(); 갱신(); } } });

    // 위치 인코딩 히트맵
    const pe칸 = root.querySelector('#u8att-pe');
    const PE = plot(pe칸, { height: 300, xmin: 0, xmax: 16, ymin: 0, ymax: 24, pad: { l: 40, r: 10, t: 10, b: 24 } });
    PE.render = () => {
      PE.clear(); const M = [];
      for (let pos = 0; pos < 24; pos++) M.push(Array.from({ length: 16 }, (_, dim) => positionalEncoding(pos, dim, 16)));
      PE.heat(M, { x0: 0, x1: 16, y0: 0, y1: 24, map: colorMap(-1, 1, '#ff6f91', '#4ea8de') });
      for (let dm = 0; dm < 16; dm += 2) PE.text(PE.X(dm + 0.5), PE.H - 10, String(dm), { px: true, size: 11 });
      for (let pos = 0; pos < 24; pos += 4) PE.text(PE.o.pad.l - 6, PE.Y(24 - pos - 0.5), String(pos), { px: true, size: 11, align: 'right' });
      PE.text(PE.W - 40, 12, '차원 →', { px: true, size: 11 });
    };
    슬라이더맞춤(); 갱신();
  },
};
