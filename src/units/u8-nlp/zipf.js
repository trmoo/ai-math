/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 8-1 단어 세기와 지프의 법칙 — 글을 낱말로 자르고 세어서 「순위–빈도」 그래프를 그린다. 로그를 씌우면 직선!
import { h, p, b, em, say, card, lab, slider, segmented, toggle, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색 } from '../../lib/plot.js';
import { fmt } from '../../lib/math.js';
import { tokenize, wordCounts, fitPower, zipfTokens } from './calc.js';

// 직접 쓴 짧은 글(예시)
const 예시글 = `아침에 일어나면 나는 먼저 창문을 열어요. 창문 밖에는 작은 나무가 있고, 나무 위에는 새가 앉아 있어요. 새는 노래를 부르고, 나는 그 노래를 들으며 세수를 해요.
학교에 가는 길에는 고양이가 자주 보여요. 고양이는 담장 위에 앉아서 나를 쳐다봐요. 나는 고양이에게 인사를 하고, 고양이는 눈을 천천히 감았다 떠요.
학교에 도착하면 친구가 먼저 와서 기다리고 있어요. 친구와 나는 교실에서 함께 책을 읽어요. 책에는 바다와 나무와 새 이야기가 나와요. 나는 그 이야기를 좋아하고, 친구도 그 이야기를 좋아해요.
점심에는 친구와 함께 밥을 먹고, 운동장에서 공을 차요. 공은 높이 날아가고, 새도 높이 날아가요. 집에 돌아오는 길에도 고양이가 담장 위에 앉아 있어요.`;

export default {
  id: 'zipf', title: '단어 세기와 지프의 법칙', emoji: '🔤',
  summary: '글에서 낱말을 세어 보면 「아주 흔한 말 몇 개 + 드문 말 아주 많이」. 로그를 씌우면 이게 직선이 돼요!',
  render(root) {
    let 모드 = 'mine', 조사 = true, 불용 = false, 기울기s = 1.0, 맞춤끝 = 40, 눈금 = 'log';
    let 토큰 = [], 세기 = [], 맞춤 = { slope: 0, intercept: 0, r2: 0 };
    const 글상자 = h('textarea', { rows: 7, style: { width: '100%', font: 'inherit', fontSize: '14px', padding: '10px', borderRadius: '12px', border: '2px solid #e6dcf7', background: '#fffdf8', boxSizing: 'border-box' } });
    글상자.value = 예시글;
    글상자.addEventListener('input', () => { if (모드 === 'mine') 갱신(); });
    const s모드 = segmented({ label: '어떤 글로 셀까?', options: [{ value: 'mine', label: '✍️ 내 글(고칠 수 있어요)' }, { value: 'zipf', label: '🎲 아주 긴 가상 글' }], value: 모드, onChange: (v) => { 모드 = v; 모드바꿈(); 갱신(); } });
    const t조사 = toggle({ label: '조사(은·는·이·가·을·를…) 떼기', value: 조사, onChange: (v) => { 조사 = v; 갱신(); } });
    const t불용 = toggle({ label: '자주 나오는 군말(그리고·정말…) 빼기', value: 불용, onChange: (v) => { 불용 = v; 갱신(); } });
    const sS = slider({ labelTex: 's', label: '가상 글의 기울기', min: 0.5, max: 1.8, step: 0.05, value: 기울기s, fmt: (v) => fmt(v, 2), color: '#ff6f91', onInput: (v) => { 기울기s = v; 갱신(); } });
    const sR = slider({ label: '직선을 맞출 순위 범위(1위 ~ R위)', min: 5, max: 200, step: 1, value: 맞춤끝, fmt: (v) => v + '위', color: '#8b7cf6', onInput: (v) => { 맞춤끝 = v; 갱신(); } });
    const s눈금 = segmented({ label: '아래 그림의 눈금', options: [{ value: 'lin', label: '보통 눈금' }, { value: 'log', label: '로그 눈금' }], value: 눈금, onChange: (v) => { 눈금 = v; 아래.redraw(); } });
    const 계기 = readouts([{ key: 'N', label: '전체 낱말 수', color: 색.sky }, { key: 'V', label: '서로 다른 낱말', color: 색.mint }, { key: 'top', label: '1등 낱말', color: 색.pink }, { key: 'slope', labelTex: '\\text{기울기}', label: '', color: 색.lilac }, { key: 'r2', labelTex: 'R^2', label: '(직선에 맞는 정도)', color: 색.lemon }]);
    const 표칸 = h('div'), 위칸 = h('div'), 아래칸 = h('div');
    const 가상칸 = h('div', { style: { display: 'none' } }, sS.el);

    function 모드바꿈() { 글상자.style.display = 모드 === 'mine' ? '' : 'none'; 가상칸.style.display = 모드 === 'zipf' ? '' : 'none'; sR.set(모드 === 'zipf' ? 150 : 40, false); 맞춤끝 = sR.get(); }
    function 갱신() {
      토큰 = 모드 === 'mine' ? tokenize(글상자.value, { particles: 조사, stop: 불용 }) : zipfTokens(800, 20000, 기울기s, 7);
      세기 = wordCounts(토큰);
      맞춤 = fitPower(세기, 1, Math.min(맞춤끝, 세기.length));
      계기.set('N', 토큰.length.toLocaleString()); 계기.set('V', 세기.length.toLocaleString());
      계기.set('top', 세기.length ? `${세기[0].w} (${세기[0].c}번)` : '—'); 계기.set('slope', fmt(맞춤.slope, 2)); 계기.set('r2', fmt(맞춤.r2, 3));
      표그리기(); 위.redraw(); 아래.redraw();
    }
    function 표그리기() {
      const 칸 = (t, 굵 = false) => h('td', { style: { padding: '3px 10px', borderBottom: '1px solid #eee6f7', textAlign: 'center', fontWeight: 굵 ? 700 : 400 } }, t);
      const 머리 = h('tr', {}, ['순위 r', '낱말', '빈도 f', 'r × f'].map((t) => h('th', { style: { padding: '4px 10px', background: '#f3edff', fontSize: '13px' } }, t)));
      fill(표칸, h('table', { style: { borderCollapse: 'collapse', margin: '0 auto', fontSize: '14px' } }, 머리, 세기.slice(0, 8).map((x, i) => h('tr', {}, 칸(i + 1), 칸(x.w, true), 칸(x.c), 칸((i + 1) * x.c)))),
        h('div', { style: { fontSize: '12px', color: '#7c7491', marginTop: '6px', textAlign: 'center' } }, '지프의 법칙이 잘 맞으면 맨 오른쪽 「r × f」 가 비슷비슷한 값이 돼요.'));
    }

    root.append(
      say(p('책 한 권을 낱말로 잘라 ', b('몇 번씩 나오는지'), ' 세어 본 적 있나요? 해 보면 신기한 규칙이 나와요. ', em('1등 낱말은 2등의 약 2배, 3등의 약 3배'), ' …!'),
        p('이 규칙을 ', b('지프의 법칙'), '이라고 해요. 그리고 이 규칙을 한눈에 보게 해 주는 도구가 바로 ', b('로그'), '예요.')),
      card({ title: '실험실: 낱말 세기 기계', emoji: '🔤', tag: '직접 해 보기' },
        p('아래 글을 마음대로 고쳐 보세요(내 글을 붙여 넣어도 돼요). 글이 길수록 그래프가 매끈해져요 — 「🎲 아주 긴 가상 글」도 눌러 봐요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s모드.el, 글상자, 가상칸, t조사.el, t불용.el, sR.el), 계기.el, 표칸)),
      card({ title: '순위–빈도 그래프', emoji: '📊', tag: '시각화' },
        p('가로는 ', b('순위'), '(1등, 2등, …), 세로는 ', b('몇 번 나왔나'), '. 맨 왼쪽의 몇 개만 엄청 높고 나머지는 낮은 「긴 꼬리」 모양이에요.'), 위칸),
      card({ title: '로그를 씌우면 직선!', emoji: '📏', tag: '직접 해 보기' },
        p('같은 데이터를 ', b('log₁₀(순위)'), ' – ', b('log₁₀(빈도)'), ' 좌표에 찍어요. 눈금을 바꿔 가며 비교해 봐요. 분홍 직선의 기울기가 ', b('−s'), ' 예요.'),
        s눈금.el, 아래칸),
      note('idea', p('곱셈이 덧셈이 되는 게 로그의 마법이에요. f = C/rˢ 처럼 ', b('거듭제곱 관계'), '는 양쪽에 로그를 씌우면 ', b('직선'), '이 돼서, 기울기만 읽으면 s 를 알 수 있어요.')),
      formula({ title: '수식 해부: 지프의 법칙(거듭제곱 법칙)',
        tex: String.raw`f(r) = \frac{\textcolor{#8b7cf6}{C}}{r^{\textcolor{#ff6f91}{s}}} \quad\Longrightarrow\quad \log f = \textcolor{#8b7cf6}{\log C} - \textcolor{#ff6f91}{s}\,\textcolor{#4ea8de}{\log r}`,
        read: 'f 는 r 의 s 제곱 분의 C. 양쪽에 로그를 씌우면 로그 f 는 로그 C 빼기 s 곱하기 로그 r.',
        legend: [
          { sym: 'r', color: '#4ea8de', text: '순위(rank) — 많이 나온 순서대로 1, 2, 3, …' },
          { sym: 'f(r)', color: '#3a3550', text: '그 순위 낱말이 글에 나온 횟수(빈도, frequency)' },
          { sym: 's', color: '#ff6f91', text: '지수 — 클수록 「1등 쏠림」이 심하다. 자연어는 대개 1 근처. 로그 그래프에서 직선의 기울기가 −s' },
          { sym: 'C', color: '#8b7cf6', text: '비례 상수 — 1등 낱말의 빈도(r=1 일 때 f = C)' },
          { sym: '\\log', color: '#3a3550', text: '로그 — 곱셈을 덧셈으로, 거듭제곱을 곱셈으로 바꾸는 함수' },
        ],
        note: 's = 1 이면 f(r) = C/r. 2등은 1등의 절반, 3등은 1등의 1/3, 10등은 1/10 이에요. 가상 글의 기울기 슬라이더를 움직여 직선이 가팔라지는 걸 보세요.' }),
      deeper('왜 AI 에서 중요할까? — 긴 꼬리 문제',
        p('낱말을 번호로 바꿔 AI 에 넣으면(다음 레슨), 흔한 낱말은 예문이 넘치지만 ', b('드문 낱말은 한두 번'), '밖에 안 나와서 배우기 어려워요. 전체 낱말의 절반쯤이 「딱 한 번만 나오는 낱말」인 경우도 많아요.'),
        p('그래서 요즘 언어 모델은 낱말 대신 더 잘게 쪼갠 ', b('토큰(조각)'), '을 써요. 드문 낱말도 흔한 조각들의 조합으로 표현하려는 거죠. 또, 글이 짧으면(위의 내 글처럼) 데이터가 적어 직선에서 벗어나요 — 법칙은 ', em('긴 글'), '에서 선명해져요.'),
        p('참고: 위의 조사 떼기는 규칙만 쓴 어림이에요. 「고양이」처럼 낱말 끝이 조사와 같은 글자인 경우를 틀릴 수 있어서, 실제로는 형태소 분석기를 써요.')),
      quiz('u8-zipf', [
        { q: '지프의 법칙에서 1등 낱말이 600번 나왔다면(s=1) 3등 낱말은 대략 몇 번?', options: ['약 200번', '약 300번', '약 400번', '약 600번'], answer: 0, explain: 'f(3) = C/3 = 600/3 = 200.' },
        { q: '순위–빈도를 log-log 로 그렸더니 기울기가 −1.5 인 직선이었어요. 지수 s 는?', options: ['1.5', '−1.5', '0.5', '10'], answer: 0, explain: 'log f = log C − s·log r 이니 기울기가 −s. 그러므로 s = 1.5.' },
        { q: '로그 눈금을 쓰는 이유로 가장 알맞은 것은?', options: ['거듭제곱 관계가 직선으로 보여서 규칙을 읽기 쉽다', '데이터를 지워서 간단해진다', '낱말 수가 줄어서', '색이 예뻐서'], answer: 0, explain: '로그가 곱셈·거듭제곱을 덧셈·곱셈으로 바꿔 직선이 돼요.' },
      ]),
    );

    const 위 = plot(위칸, { height: 280, pad: { l: 46, r: 14, t: 14, b: 44 }, xlabel: '순위', ylabel: '빈도' });
    위.render = () => {
      const top = 세기.slice(0, 15), 최대 = Math.max(1, ...top.map((x) => x.c));
      위.setRange({ xmin: 0.3, xmax: Math.max(5, top.length) + 0.7, ymin: 0, ymax: 최대 * 1.15 });
      위.clear(); 위.axes({ xticks: false, grid: true });
      위.bars(top.map((_, i) => i + 1), top.map((x) => x.c), 0.7, { colors: top.map((_, i) => (i < 3 ? 색.pink : 색.sky)) });
      top.forEach((x, i) => 위.text(위.X(i + 1), 위.H - 위.o.pad.b + 14, x.w.length > 4 ? x.w.slice(0, 4) + '…' : x.w, { px: true, size: 11 }));
      if (top.length) 위.text(위.X(top.length / 2 + 0.5), 위.Y(최대 * 1.0), '맨 왼쪽만 높고 오른쪽은 낮아요', { color: '#7c7491', size: 12 });
    };
    const 아래 = plot(아래칸, { height: 340, xlabel: '', ylabel: '' });
    아래.render = () => {
      const log = 눈금 === 'log', 개수 = 세기.length, 보일 = Math.min(개수, 모드 === 'zipf' ? 800 : 200);
      const pts = 세기.slice(0, 보일).map((x, i) => (log ? [Math.log10(i + 1), Math.log10(x.c)] : [i + 1, x.c]));
      const 최대c = Math.max(1, 세기[0] ? 세기[0].c : 1);
      if (log) 아래.setRange({ xmin: -0.1, xmax: Math.log10(Math.max(10, 보일)) + 0.1, ymin: -0.1, ymax: Math.log10(최대c) + 0.3 });
      else 아래.setRange({ xmin: 0, xmax: Math.max(10, Math.min(보일, 60)), ymin: 0, ymax: 최대c * 1.1 });
      아래.o.xlabel = log ? 'log₁₀(순위)' : '순위'; 아래.o.ylabel = log ? 'log₁₀(빈도)' : '빈도';
      아래.clear(); 아래.axes();
      아래.points(pts, { color: 색.sky, r: 모드 === 'zipf' ? 2.5 : 4, stroke: false, alpha: 0.85 });
      if (log && 개수 >= 2) {
        const R = Math.min(맞춤끝, 개수);
        아래.points(pts.slice(0, R), { color: 색.grape, r: 모드 === 'zipf' ? 2.8 : 4.5, stroke: false });
        아래.seg(0, 맞춤.intercept, Math.log10(R), 맞춤.slope * Math.log10(R) + 맞춤.intercept, { color: 색.pink, width: 3.5 });
        아래.text(아래.invX(아래.W * 0.62), 아래.invY(아래.H * 0.25), `기울기 ${fmt(맞춤.slope, 2)}  (s ≈ ${fmt(-맞춤.slope, 2)})`, { color: 색.pink, bold: true, size: 15 });
      }
      if (!log) 아래.text(아래.invX(아래.W * 0.6), 아래.invY(아래.H * 0.3), '곡선 모양 — 기울기를 읽기 어려워요', { color: '#7c7491', size: 13 });
    };
    모드바꿈(); sR.set(40, false); 맞춤끝 = 40;
    갱신();
  },
};
