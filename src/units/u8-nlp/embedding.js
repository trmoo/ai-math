/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 8-3 단어 임베딩 — 낱말을 3D 좌표에 놓고, 가까운 낱말 찾기와 「왕 − 남자 + 여자 = 여왕」 유추 계산을 직접 해 본다.
import { h, p, b, em, say, card, lab, button, toggle, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { 색 } from '../../lib/plot.js';
import { scene3d } from '../../lib/three3d.js';
import { fmt, cosine } from '../../lib/math.js';
import { 임베딩표, nearestWords, analogy } from './calc.js';

const 종류색 = (w) => { const v = 임베딩표[w]; if (v[1] > 1) return '#ff6f91'; if (v[1] > 0.5) return '#2ec4a0'; if (v[1] < -0.5) return '#f6bd16'; return '#8b7cf6'; };
const 낱말들 = Object.keys(임베딩표);

export default {
  id: 'embedding', title: '단어 임베딩: 뜻을 좌표로', emoji: '🧭',
  summary: '낱말 하나하나를 좌표(벡터)로 바꾸면, 「뜻이 비슷하면 가깝다」가 되고 뜻의 덧셈·뺄셈까지 가능해져요.',
  render(root) {
    let A = '왕', B = '남자', C = '여자', 기준 = '고양이';
    const 셀렉트 = (값, onCh) => { const sel = h('select', { style: { font: 'inherit', padding: '5px 8px', borderRadius: '10px', border: '2px solid #e6dcf7', background: '#fffdf8' }, onChange: () => onCh(sel.value) }, 낱말들.map((w) => h('option', { value: w }, w))); sel.value = 값; return sel; };
    const selA = 셀렉트(A, (v) => { A = v; 갱신(); }), selB = 셀렉트(B, (v) => { B = v; 갱신(); }), selC = 셀렉트(C, (v) => { C = v; 갱신(); });
    const selN = 셀렉트(기준, (v) => { 기준 = v; 이웃갱신(); });
    const 프리셋 = (a, b2, c, 글) => button(글, () => { A = a; B = b2; C = c; selA.value = a; selB.value = b2; selC.value = c; 갱신(); }, { kind: 'ghost' });
    const 계기 = readouts([{ key: 'vec', label: '계산한 좌표 A − B + C', color: 색.lilac }, { key: 'ans', label: '가장 가까운 낱말(자기 자신들 제외)', color: 색.pink }]);
    const 후보칸 = h('div'), 이웃칸 = h('div'), 칸3d = h('div');
    const t회전 = toggle({ label: '저절로 돌리기', value: false, onChange: (v) => { s.controls.autoRotate = v; } });

    function 막대줄(w, c, 강조) { return h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', margin: '3px 0' } }, h('span', { style: { width: '64px', fontWeight: 강조 ? 800 : 500, color: 강조 ? '#ff6f91' : '#3a3550' } }, w), h('div', { style: { flex: 1, height: '14px', background: '#f1ecfa', borderRadius: '7px', overflow: 'hidden' } }, h('div', { style: { width: Math.max(0, c) * 100 + '%', height: '100%', background: 강조 ? '#ff6f91' : '#4ea8de', borderRadius: '7px' } })), h('span', { style: { width: '44px', textAlign: 'right', fontSize: '12px' } }, fmt(c, 2))); }
    function 이웃갱신() { fill(이웃칸, nearestWords(임베딩표[기준], 임베딩표, [기준], 6).map((x, i) => 막대줄(x.w, x.cos, i === 0))); }

    root.append(
      say(p('앞 레슨의 낱말 가방은 「강아지」와 「개」가 비슷하다는 걸 몰랐어요. 그래서 ', b('낱말 하나를 의미를 담은 좌표(임베딩)'), '로 바꾸는 방법이 나왔어요. 뜻이 비슷하면 ', em('가까운 곳'), '에 놓이게요!'),
        p('진짜 임베딩은 수백 차원이고 AI 가 스스로 배워요. 여기서는 눈으로 볼 수 있게 ', b('3차원'), '으로 손수 만든 작은 지도를 써요(좌표는 지어낸 값이에요).')),
      card({ title: '실험실 1: 낱말 지도 돌려 보기', emoji: '🧭', tag: '3D' },
        p('축의 뜻: ', b('x = 성별'), '(남 −1 ~ 여 +1), ', b('y = 생명'), '(사물 −1 ~ 사람 +1.5), ', b('z = 크기·힘'), '. 분홍=사람, 초록=동물, 노랑=탈것, 보라=식물·과일이에요. 끌어서 돌려 보세요.'),
        t회전.el, 칸3d),
      card({ title: '실험실 2: 뜻의 덧셈·뺄셈 (유추)', emoji: '➕', tag: '직접 해 보기' },
        p('「왕 − 남자 + 여자」를 계산하면 어디에 도착할까요? 도착한 좌표(노란 별)와 ', b('코사인 유사도'), '가 가장 큰 낱말이 답이에요.'),
        h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', fontSize: '18px', fontWeight: 700 } }, selA, '−', selB, '+', selC, '=', h('span', { id: 'u8emb-ans', style: { color: '#ff6f91' } }, '?')),
        h('div', { class: 'btn-row', style: { margin: '10px 0' } }, 프리셋('왕', '남자', '여자', '왕 − 남자 + 여자'), 프리셋('아빠', '남자', '여자', '아빠 − 남자 + 여자'), 프리셋('소년', '남자', '여자', '소년 − 남자 + 여자'), 프리셋('왕', '여왕', '엄마', '왕 − 여왕 + 엄마'), 프리셋('버스', '자동차', '자전거', '버스 − 자동차 + 자전거 (엉뚱한 답?)')),
        계기.el, h('div', { style: { fontWeight: 700, margin: '10px 0 4px' } }, '도착점과 가까운 후보(코사인 유사도)'), 후보칸),
      note('idea', p('「왕 → 여왕」은 「남자 → 여자」와 같은 방향으로 움직인 거예요. 그래서 ', b('성별이 바뀌는 화살표'), '를 왕에게 더하면 여왕에 도착해요. 마지막 버튼처럼 「탈것」 쪽은 지도가 엉성해서(축이 3개뿐) 엉뚱한 낱말이 나와요 — 임베딩은 「배운 만큼」만 맞아요! 진짜 임베딩은 수백 개 축이라 훨씬 정교해요.')),
      card({ title: '실험실 3: 가까운 이웃 찾기', emoji: '🔎', tag: '직접 해 보기' },
        h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' } }, '기준 낱말', selN, '와(과) 닮은 낱말 순위:'), 이웃칸),
      formula({ title: '수식 해부: 임베딩 유추와 최근접 이웃',
        tex: String.raw`\textcolor{#8b7cf6}{\mathbf{v}} = \textcolor{#4ea8de}{\mathbf{e}_A} - \textcolor{#ff6f91}{\mathbf{e}_B} + \textcolor{#2ec4a0}{\mathbf{e}_C}, \qquad \hat D = \arg\max_{w}\ \cos\!\left(\textcolor{#8b7cf6}{\mathbf{v}},\,\mathbf{e}_w\right)`,
        read: '도착점 v 는 e_A 빼기 e_B 더하기 e_C. 답 D 는 v 와 코사인이 가장 큰 낱말 w.',
        legend: [
          { sym: '\\mathbf{e}_w', color: '#4ea8de', text: '낱말 w 의 임베딩 — 뜻을 담은 숫자 줄(여기서는 3개)' },
          { sym: '\\mathbf{e}_A-\\mathbf{e}_B', color: '#ff6f91', text: '「A 에서 B 로의 차이」 — 왕과 남자의 차이는 「높은 지위」라는 방향' },
          { sym: '+\\ \\mathbf{e}_C', color: '#2ec4a0', text: 'C 에 그 차이를 더한다 — 여자에게 「높은 지위」를 더하면 여왕' },
          { sym: '\\arg\\max_w', color: '#3a3550', text: '「가장 크게 만드는 w」 — 모든 낱말과 코사인을 비교해 최대인 낱말 고르기' },
        ],
        note: '입력으로 쓴 세 낱말(A, B, C)은 후보에서 빼요. 안 빼면 도착점이 이미 그 낱말들 곁이라 자기 자신이 답으로 나와 버려요.' }),
      deeper('임베딩은 어떻게 배울까? (word2vec 아이디어)',
        p('큰 글 더미에서 「이 낱말 주변에 어떤 낱말이 나오나」를 맞히게 신경망을 훈련하면, 주변이 비슷한 낱말(「고양이」「강아지」: 둘 다 「귀엽다」「먹이」 곁에 나옴)이 비슷한 좌표를 갖게 돼요. 「뜻은 그 낱말이 어울리는 이웃이 말해 준다」는 생각이에요.'),
        p('실제 임베딩은 100~수천 차원이라 눈으로 볼 수 없어요. 대신 PCA·t-SNE 같은 방법으로 2~3차원에 눌러 보여 줘요(6단원 특이값 분해와 같은 뿌리!).'),
        p('또 한 가지: 임베딩은 훈련 글에 있는 ', b('편견'), '도 그대로 배워요. 「의사 − 남자 + 여자 = 간호사」 같은 결과가 나오면, 그건 낱말이 아니라 글 속의 사회가 가진 편견이 좌표에 새겨진 거예요.')),
      quiz('u8-embedding', [
        { q: '임베딩에서 「뜻이 비슷하다」는 어떻게 표현될까요?', options: ['좌표가 가깝다(코사인 유사도가 크다)', '글자 수가 같다', '사전에서 이웃 쪽수에 있다', '같은 초성이다'], answer: 0, explain: '임베딩 공간에서는 뜻의 가까움 = 거리/방향의 가까움이에요.' },
        { q: '왕 − 남자 + 여자 ≈ 여왕 이 되는 까닭에 가장 가까운 것은?', options: ['「남자→여자」 방향이 낱말 쌍마다 비슷하게 나타나서', '왕과 여왕의 글자가 비슷해서', '컴퓨터가 사전을 찾아봐서', '우연이다'], answer: 0, explain: '성별이 바뀌는 방향(화살표)이 여러 낱말 쌍에서 일정해요.' },
        { q: '유추 계산에서 입력 낱말 A, B, C 를 후보에서 빼는 이유는?', options: ['도착점이 입력 낱말 곁이라 자기 자신이 답이 되기 때문', '계산이 느려서', '낱말이 중복되면 오류라서', '규칙이 없다'], answer: 0, explain: 'v = A−B+C 는 A 나 C 와 가까울 수 있어서 제외해요.' },
      ]),
    );

    const s = scene3d(칸3d, { height: 420, camera: [5.5, -6.5, 3.8], target: [0, 0.5, 0.4] });
    s.grid(6, 12); s.axes(2.6, { labels: ['성별', '생명', '크기'] });
    const 공들 = {};
    for (const w of 낱말들) { const v = 임베딩표[w]; 공들[w] = s.ball(v, { color: 종류색(w), r: 0.1 }); s.add(s.label(w, [v[0], v[1], v[2] + 0.28], { color: '#3a3550', size: 0.34 })); }
    const 별 = s.ball([0, 0, 0], { color: 0xffd23f, r: 0.17 });
    const 차이화살 = s.arrow([0, 0, 0], [0, 0, 0], { color: '#8b7cf6' });   // B → A
    const 옮긴화살 = s.arrow([0, 0, 0], [0, 0, 0], { color: '#8b7cf6' });   // C → 도착
    function 갱신() {
      const r = analogy(A, B, C), v = r.vec;
      계기.set('vec', `(${v.map((x) => fmt(x, 1)).join(', ')})`); 계기.set('ans', r.best[0].w);
      const 정답칸 = document.getElementById('u8emb-ans'); if (정답칸) 정답칸.textContent = r.best[0].w;
      fill(후보칸, nearestWords(v, 임베딩표, [A, B, C], 5).map((x, i) => 막대줄(x.w, x.cos, i === 0)));
      별.position.set(...v);
      차이화살.set(임베딩표[B], 임베딩표[A]); 옮긴화살.set(임베딩표[C], v);
      for (const w of 낱말들) { const on = w === A || w === B || w === C || w === r.best[0].w; 공들[w].scale.setScalar(on ? 1.7 : 1); }
    }
    갱신(); 이웃갱신();
  },
};
