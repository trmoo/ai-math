/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 6-2 2차원 합성곱 — 16×16 그림판에 3×3 커널을 대고 한 칸씩 훑는다. 아홉 개의 곱·합, 특징 맵, 보폭·패딩과 출력 크기 공식.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill, tex } from '../../lib/ui.js';
import { 색, divergingMap, grayMap } from '../../lib/plot.js';
import { fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { corr2d, windowAt, outSize, makeImage, KERNELS_2D } from './calc.js';
import { heatCanvas, matTable } from './view.js';

const N = 16, 커널색 = '#ff6f91', 신호색 = '#4ea8de', 출력색 = '#2ec4a0';

export default {
  id: 'conv2d', title: '2차원 합성곱: 사진에 필터 대기', emoji: '🖼️',
  summary: '그림판에 3×3 커널을 대고 한 칸씩 밀며 아홉 칸을 곱해 더해요. 결과가 「특징 지도」가 돼요.',
  render(root) {
    let img = makeImage(N, 'face'), ker = KERNELS_2D.edgeV.k.map((r) => r.slice()), pad = 0, stride = 1, pos = 0, 도구 = 1, 재생중 = null;
    const 크기 = () => outSize(N, 3, pad, stride);

    const 입력그림 = heatCanvas({ width: 380, label: '입력 그림(마우스로 칠해 보세요)' });
    const 출력그림 = heatCanvas({ width: 380, label: '출력 = 특징 맵' });
    const 계기 = readouts([{ key: 'size', label: '출력 크기', color: 출력색 }, { key: 'cur', label: '지금 칸 (행,열)', color: 색.lilac }, { key: 'sum', label: '곱의 합', color: 색.lemon }]);
    const 과정칸 = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'center', background: '#fff8e6', borderRadius: '14px', padding: '12px', border: '2px solid #ffe7a8' } });
    const 식설명 = h('div', { style: { fontSize: '15px', fontWeight: 600, color: '#6a4c93' } });

    // 커널 입력칸 9개
    const 입력들 = ker.map((row, a) => row.map((v, c) => h('input', { type: 'number', step: '0.1', value: String(Math.round(v * 1000) / 1000), style: { width: '64px', padding: '6px', borderRadius: '8px', border: `2px solid ${커널색}`, fontWeight: '700', textAlign: 'center', fontSize: '15px' },
      onInput: (e) => { const x = parseFloat(e.target.value); ker[a][c] = Number.isFinite(x) ? x : 0; 갱신(); } })));
    const 커널판 = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, auto)', gap: '4px', justifyContent: 'start' } }, 입력들.flat());
    const 커널넣기 = (k) => { ker = k.map((r) => r.slice()); ker.forEach((row, a) => row.forEach((v, c) => { 입력들[a][c].value = String(Math.round(v * 1000) / 1000); })); 갱신(); };
    const 프리셋 = h('div', { class: 'btn-row' }, Object.entries(KERNELS_2D).map(([key, v]) => button(v.label, () => { 커널넣기(v.k); 설명.textContent = v.note; }, { kind: 'ghost' })));
    const 설명 = h('div', { style: { fontSize: '14px', color: '#6a4c93', fontWeight: 600 } }, KERNELS_2D.edgeV.note);

    const s도구 = segmented({ label: '붓', options: [{ value: 1, label: '🖌️ 밝게 칠하기' }, { value: 0, label: '🧽 어둡게 지우기' }], value: 1, onChange: (v) => { 도구 = v; } });
    const 그림단추 = h('div', { class: 'btn-row' }, [['웃는 얼굴', 'face'], ['집', 'house'], ['하트', 'heart'], ['줄무늬', 'bars']].map(([t, key]) => button(t, () => { img = makeImage(N, key); 갱신(); }, { kind: 'ghost' })),
      button('🧹 모두 어둡게', () => { img = img.map((r) => r.map(() => 0)); 갱신(); }, { kind: 'ghost' }));
    const sPad = slider({ label: '패딩 p (둘레에 붙이는 0 칸)', min: 0, max: 2, step: 1, value: 0, fmt: (v) => v + '칸', color: 색.mint, onInput: (v) => { pad = v; 위치다시(); } });
    const sStr = slider({ label: '보폭 s (한 번에 미는 칸 수)', min: 1, max: 3, step: 1, value: 1, fmt: (v) => v + '칸', color: 색.coral, onInput: (v) => { stride = v; 위치다시(); } });
    const 위치칸 = h('div');
    let sPos = null;
    function 위치슬라이더() {
      const m = 크기(); pos = Math.min(pos, m * m - 1);
      sPos = slider({ label: '창 위치(칸 번호)', min: 0, max: m * m - 1, step: 1, value: pos, fmt: (v) => `${Math.floor(v / m) + 1}행 ${(v % m) + 1}열`, color: 색.lilac, onInput: (v) => { pos = v; 갱신(); } });
      fill(위치칸, sPos.el);
    }
    function 위치다시() { 위치슬라이더(); 갱신(); }
    const 재생단추 = button('▶ 자동으로 훑기', () => {
      if (재생중) { 재생중(); 재생중 = null; 재생단추.textContent = '▶ 자동으로 훑기'; return; }
      const m = 크기(); if (pos >= m * m - 1) pos = -1;
      let 누적 = 0; 재생단추.textContent = '⏸ 멈추기';
      재생중 = loop((dt) => { 누적 += dt; if (누적 > Math.max(0.07, 1.4 / (m * m))) { 누적 = 0; const mm = 크기(); pos++; if (pos >= mm * mm - 1) { pos = mm * mm - 1; 위치다시(); 재생단추.textContent = '▶ 자동으로 훑기'; 재생중 = null; return false; } 위치다시(); } });
    }, { kind: 'primary' });

    root.append(
      say(p('🖼️ 사진은 숫자표예요. 한 칸 = 밝기 하나! 그래서 1차원 때처럼 ', b('3×3 짜리 작은 커널'), '을 사진 위에 얹고, 겹친 ', b('9칸을 곱해서 모두 더하면'), ' 새 그림의 한 칸이 돼요.'),
        p('커널을 「세로선 찾기」로 바꾸고 하트나 집을 훑어 보세요. 경계에서만 값이 커져요 — 이게 ', em('특징 맵'), '이에요.')),
      card({ title: '실험실: 3×3 커널로 그림을 훑기', emoji: '🔬', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
          h('div', {}, h('b', {}, '① 그림 고르기 · 칠하기'), 그림단추), s도구.el,
          h('div', {}, h('b', {}, '② 커널(필터) 고르기 — 숫자를 직접 고쳐도 돼요'), 프리셋), 커널판, 설명,
          h('b', {}, '③ 훑는 방법'), sPad.el, sStr.el, 위치칸, 재생단추),
          계기.el,
          h('div', { style: { display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'flex-start' } }, 입력그림.el, 출력그림.el),
          식설명, 과정칸)),
      note('try', p('① 커널 「흐리게」로 얼굴을 훑으면 출력이 입력과 비슷하지만 뿌옇죠? ② 「세로선 찾기」면 얼굴 양옆 경계만 하양/파랑·분홍으로 떠요. ③ 보폭을 2 로 하면 출력이 ', b('절반 크기'), '가 돼요. ④ 패딩 1 로 하면 입력과 ', b('같은 크기'), '가 돼요.')),
      formula({ title: '수식 해부: 2차원 합성곱 한 칸',
        tex: String.raw`\textcolor{#2ec4a0}{Y[i,j]} = \sum_{\textcolor{#8b7cf6}{a=0}}^{2}\sum_{\textcolor{#8b7cf6}{b=0}}^{2} \textcolor{#ff6f91}{K[a,b]}\;\textcolor{#4ea8de}{X[\,s\,i + a - p,\; s\,j + b - p\,]}`,
        read: 'Y 의 (i, j) 칸은, 커널 K 의 칸 (a, b) 와 그 아래 놓인 그림 X 의 값을 곱해서 3×3 모두 더한 것.',
        legend: [
          { sym: 'X', color: '#4ea8de', text: '입력 그림(숫자표) — 창에 덮인 9칸의 값' },
          { sym: 'K', color: '#ff6f91', text: '커널(필터) — 3×3 가중치. 무엇을 찾을지 정한다' },
          { sym: 'Y', color: '#2ec4a0', text: '출력(특징 맵) — 창 하나에서 나온 값이 한 칸' },
          { sym: 'a,\\ b', color: '#8b7cf6', text: '창 안의 위치(0~2). 아홉 곱을 모두 더하라는 뜻의 ∑∑' },
          { sym: 's,\\ p', color: '#f6bd16', text: 's = 보폭(창을 미는 칸 수), p = 패딩(둘레에 붙인 0 의 두께). 창의 왼쪽 위는 (s·i − p, s·j − p)' },
        ],
        note: '「창 위치」 슬라이더를 움직이면 아래 노란 상자에 이 식의 아홉 개의 곱이 그대로 보여요. 합이 곧 출력 한 칸이에요.' }),
      formula({ title: '수식 해부: 출력 크기 공식',
        tex: String.raw`\textcolor{#2ec4a0}{m} = \left\lfloor \frac{\textcolor{#4ea8de}{n} + 2\textcolor{#f6bd16}{p} - \textcolor{#ff6f91}{k}}{\textcolor{#ff8a5c}{s}} \right\rfloor + 1`,
        read: '출력 한 변 m 은, 입력 n 더하기 패딩 두 번 빼기 커널 크기 k 를 보폭 s 로 나눈 몫에 1 을 더한 것.',
        legend: [
          { sym: 'n', color: '#4ea8de', text: '입력 한 변의 칸 수(여기서는 16)' },
          { sym: 'k', color: '#ff6f91', text: '커널 한 변(여기서는 3)' },
          { sym: 'p', color: '#f6bd16', text: '패딩 — 양쪽에 붙이니까 2p' },
          { sym: 's', color: '#ff8a5c', text: '보폭 — 커다란 s 는 건너뛰어서 출력이 작아진다' },
          { sym: '\\lfloor\\ \\rfloor', color: '#3a3550', text: '내림 — 창이 끝까지 못 가고 남는 자투리는 버린다' },
        ],
        note: '예: n=16, k=3, p=0, s=1 → (16−3)/1+1 = 14. p=1 이면 (16+2−3)/1+1 = 16 이라 크기가 그대로예요(「same」 패딩).' }),
      deeper('왜 필터 하나로 「어디에 있든」 찾을 수 있을까?',
        p('창이 그림 위를 ', b('같은 숫자'), '(커널)로 훑어요. 그래서 고양이 귀가 왼쪽에 있든 오른쪽에 있든 같은 필터가 같은 크기로 반응해요. 이웃한 칸만 보는 ', b('지역성'), '과 같은 숫자를 쓰는 ', b('가중치 공유'), ' 덕에, 필터 하나가 9개의 숫자뿐이라 학습할 것이 확 줄어요(16×16 전체를 잇는 완전 연결이면 256×196 개).'),
        p('여러 커널을 쓰면 특징 맵이 여러 장(채널)이 돼요. 합성곱 신경망은 첫 층에서 선·경계, 깊어질수록 눈·귀·얼굴 같은 복잡한 모양을 찾아요.')),
      quiz('u6-conv2d', [
        { q: '입력 16×16, 커널 3×3, 패딩 0, 보폭 1 이면 출력 크기는?', options: ['14×14', '16×16', '13×13', '8×8'], answer: 0, explain: '(16 + 0 − 3)/1 + 1 = 14.' },
        { q: '입력 16×16, 커널 3×3, 패딩 1, 보폭 2 이면 출력 크기는?', options: ['8×8', '16×16', '7×7', '15×15'], answer: 0, explain: '⌊(16 + 2 − 3)/2⌋ + 1 = ⌊7.5⌋ + 1 = 8.' },
        { q: '가운데만 1 이고 나머지는 0 인 커널(항등)을 쓰면?', options: ['입력 그림이 그대로 나온다', '모두 0 이 된다', '그림이 흐려진다', '경계가 나타난다'], answer: 0, explain: '아홉 곱 중 가운데 하나만 살아남아 자기 값이 그대로예요.' },
        { q: '어떤 필터가 밝기가 모두 같은 구간에서 0 을 내고 밝기가 변하는 곳에서만 큰 값을 낸다면 이 필터는?', options: ['경계(엣지) 검출 필터', '흐리게 하는 필터', '항등 필터', '무조건 밝게 하는 필터'], answer: 0, explain: '커널 숫자의 합이 0 이면 평평한 곳은 사라지고 변화만 남아요.' },
      ]),
    );

    입력그림.onCell({
      down: (i, j) => 칠하기(i, j), move: (i, j, e, 누름) => { if (누름) 칠하기(i, j); },
    });
    function 칠하기(i, j) { if (i >= 0 && i < N && j >= 0 && j < N && img[i][j] !== 도구) { img[i][j] = 도구; 갱신(); } }

    function 갱신() {
      const m = 크기(), O = corr2d(img, ker, pad, stride), i0 = Math.floor(pos / m), j0 = pos % m;
      const 부분 = O.map((row, i) => row.map((v, j) => (i * m + j <= pos ? v : null)));
      const 최대 = Math.max(0.5, ...O.flat().map(Math.abs)), 음수 = O.flat().some((v) => v < -1e-9);
      입력그림.draw(img, { map: grayMap(0, 1), pad, rects: [{ i: i0 * stride - pad, j: j0 * stride - pad, h: 3, w: 3, color: 커널색, width: 5 }] });
      출력그림.draw(부분, { map: 음수 ? divergingMap(최대) : grayMap(0, Math.max(1, 최대)), numbers: true, fmt: (v) => fmt(v, 1), rects: [{ i: i0, j: j0, h: 1, w: 1, color: '#f6bd16', width: 5 }] });
      const w = windowAt(img, ker, i0, j0, pad, stride);
      계기.set('size', `${m}×${m}`); 계기.set('cur', `(${i0 + 1}, ${j0 + 1})`); 계기.set('sum', fmt(w.sum, 2));
      fill(식설명, `출력 크기 ⌊(${N} + 2·${pad} − 3) ÷ ${stride}⌋ + 1 = ${m}  →  지금은 ${i0 + 1}행 ${j0 + 1}열 칸을 계산 중이에요.`);
      const 사칙 = (t) => h('div', { style: { fontSize: '26px', fontWeight: 800, color: '#6a4c93' } }, t);
      const 상자 = (제목, 색깔, 표) => h('div', { style: { textAlign: 'center' } }, h('div', { style: { fontSize: '13px', fontWeight: 700, color: 색깔, marginBottom: '2px' } }, 제목), 표);
      fill(과정칸,
        상자('창 속 그림 값', 신호색, matTable(w.vals.map((r) => r.map((v) => v)), { fmt: (v) => fmt(v, 2), color: '#1f6fa5' })), 사칙('×'),
        상자('커널', 커널색, matTable(ker, { fmt: (v) => fmt(v, 2), color: '#c2306a' })), 사칙('='),
        상자('칸마다 곱', '#8b7cf6', matTable(w.prods, { fmt: (v) => fmt(v, 2), hi: (a, c) => (Math.abs(w.prods[a][c]) > 1e-9 ? '#efe9ff' : null) })), 사칙('→ 합'),
        h('div', { style: { fontSize: '26px', fontWeight: 800, color: 출력색, background: '#e6faf4', borderRadius: '12px', padding: '8px 14px' } }, fmt(w.sum, 2)));
    }
    위치슬라이더(); 갱신();
  },
};
