/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 6-3 필터 갤러리와 시스템 관점 — 64×64 그림에 여러 커널을 대 보고, 소벨 크기를 보고, 합성곱을 「선형 시스템」「행렬 곱」으로 바라본다.
import { h, p, b, em, say, card, lab, slider, segmented, button, readouts, formula, quiz, note, deeper, fill, tex } from '../../lib/ui.js';
import { 색, divergingMap, grayMap } from '../../lib/plot.js';
import { rng, fmt } from '../../lib/math.js';
import { corr2d, sobelMag, makeImage, addNoise, KERNELS_2D, gaussian2d, kernelSum, toeplitz1d, corr1d, conv1d } from './calc.js';
import { heatCanvas, matTable } from './view.js';

const N = 64;
const 키 = [['identity'], ['blur'], ['gauss'], ['sharpen'], ['edgeV'], ['edgeH'], ['laplace'], ['emboss']];
const 이름 = { gauss: '가우시안(크기 조절)', ...Object.fromEntries(Object.entries(KERNELS_2D).map(([k, v]) => [k, v.label])) };

const 행렬식 = (M, f = (v) => fmt(v, 0)) => String.raw`\begin{bmatrix}` + M.map((r) => r.map(f).join(' & ')).join(String.raw` \\ `) + String.raw`\end{bmatrix}`;

export default {
  id: 'filters', title: '필터 갤러리와 시스템 관점', emoji: '🎨',
  summary: '같은 사진에 다른 커널을 대 보고, 합성곱을 「선형 시스템」과 「행렬 곱」으로 바라봐요.',
  render(root) {
    let 종류 = 'house', 키값 = 'edgeV', 잡음 = 0, 크기 = 5, 시그마 = 1.2;
    const 원본 = {}, r = rng(11);
    const 그림 = (kind) => (원본[kind] ||= makeImage(N, kind));
    let 잡음판 = null, 잡음기록 = '';

    const 커널 = () => (키값 === 'gauss' ? gaussian2d(크기, 시그마) : KERNELS_2D[키값].k);
    const 입력칸 = heatCanvas({ width: 330, label: '① 입력(잡음 섞기 가능)' });
    const 출력칸 = heatCanvas({ width: 330, label: '② 선택한 필터를 지난 모양' });
    const 소벨칸 = heatCanvas({ width: 330, label: '③ 소벨 크기 √(gx²+gy²)' });
    const 커널칸 = h('div', { style: { overflowX: 'auto' } });
    const 설명 = h('div', { style: { fontSize: '14px', fontWeight: 600, color: '#6a4c93' } });
    const 계기 = readouts([{ key: 'k', label: '커널 크기', color: 색.pink }, { key: 'ks', label: '커널의 합', color: 색.lemon }, { key: 'rng', label: '출력의 최솟값 ~ 최댓값', color: 색.mint }]);

    const s그림 = segmented({ label: '그림', options: [{ value: 'house', label: '🏠 집 풍경' }, { value: 'face', label: '😊 얼굴' }, { value: 'heart', label: '💗 하트' }], value: 종류, onChange: (v) => { 종류 = v; 갱신(); } });
    const 필터단추 = h('div', { class: 'btn-row' }, 키.map(([k]) => button(이름[k], () => { 키값 = k; 갱신(); }, { kind: 'ghost' })));
    const sNoise = slider({ label: '잡음 세기', min: 0, max: 0.4, step: 0.02, value: 0, fmt: (v) => fmt(v, 2), color: 색.gray, onInput: (v) => { 잡음 = v; 잡음판 = null; 갱신(); } });
    const sSize = slider({ label: '가우시안 크기', min: 3, max: 9, step: 2, value: 크기, fmt: (v) => v + '×' + v, color: 색.sky, onInput: (v) => { 크기 = v; 키값 = 'gauss'; 갱신(); } });
    const sSig = slider({ labelTex: '\\sigma', label: '가우시안 퍼짐', min: 0.5, max: 3, step: 0.1, value: 시그마, fmt: (v) => fmt(v, 1), color: 색.lilac, onInput: (v) => { 시그마 = v; 키값 = 'gauss'; 갱신(); } });

    // 1차원 예시를 미리 계산해 시스템 관점 표에 쓴다
    const 임펄스 = [0, 0, 0, 1, 0, 0, 0], 옮김 = [0, 0, 0, 0, 1, 0, 0], 거 = [3, 2, 1];
    const 합입력 = 임펄스.map((v, i) => 2 * v + 옮김[i]);
    const 출력1 = conv1d(임펄스, 거, 2), 출력2 = conv1d(옮김, 거, 2), 출력3 = conv1d(합입력, 거, 2);
    const kT = [1, 2, 3], xT = [3, 1, 4, 1, 5, 9], T = toeplitz1d(kT, xT.length), yT = corr1d(xT, kT);

    root.append(
      say(p('🎨 커널 숫자 9개(또는 25개)만 바꿔도 사진이 ', b('흐려지고, 선명해지고, 윤곽선만 남기도'), ' 해요! 사진 편집 앱의 필터가 바로 합성곱이에요.'),
        p('아래에서 필터를 갈아 끼우며 64×64 그림에 적용해 보고, 잡음을 섞어 흐리게 하는 필터가 잡음을 지우는 것도 확인해 봐요. 마지막엔 합성곱을 ', em('시스템'), '과 ', em('행렬'), '로 보는 눈을 조금 더해요.')),
      card({ title: '실험실: 필터 갤러리', emoji: '🔬', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s그림.el, h('div', {}, h('b', {}, '필터 고르기'), 필터단추), sSize.el, sSig.el, sNoise.el, 설명, 커널칸), 계기.el,
          h('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-start' } }, 입력칸.el, 출력칸.el, 소벨칸.el))),
      note('idea', p('「세로선 찾기」는 세로 경계(집 벽·문)를, 「가로선 찾기」는 지붕·땅의 가로 경계를 밝혀요. ', b('소벨 크기'), '는 두 방향을 합쳐 방향과 상관없이 윤곽선을 보여 줘요 — 사람 눈에 「그림의 뼈대」죠. 잡음을 섞고 「흐리게」를 대면 잡음이 줄지만 윤곽도 같이 뭉개져요(트레이드오프).')),
      formula({ title: '수식 해부: 소벨 크기(윤곽의 세기)',
        tex: String.raw`\textcolor{#8b7cf6}{G} = \sqrt{\textcolor{#4ea8de}{G_x}^{\,2} + \textcolor{#ff6f91}{G_y}^{\,2}} \qquad \textcolor{#4ea8de}{G_x} = X * \begin{bmatrix}-1&0&1\\-2&0&2\\-1&0&1\end{bmatrix},\;\; \textcolor{#ff6f91}{G_y} = X * \begin{bmatrix}-1&-2&-1\\0&0&0\\1&2&1\end{bmatrix}`,
        read: 'G 는 세로 변화 Gx 의 제곱 더하기 가로 변화 Gy 의 제곱을 더한 것의 제곱근.',
        legend: [
          { sym: 'G_x', color: '#4ea8de', text: '왼→오른 방향 밝기 변화(세로 경계에서 큼)' },
          { sym: 'G_y', color: '#ff6f91', text: '위→아래 방향 밝기 변화(가로 경계에서 큼)' },
          { sym: 'G', color: '#8b7cf6', text: '두 변화를 피타고라스로 합친 값 — 경계의 방향과 상관없이 「얼마나 급한 경계인가」' },
          { sym: '*', color: '#3a3550', text: '합성곱(위에서 해 본 곱해서 더하기)' },
        ],
        note: '벡터 (Gx, Gy) 의 길이가 G 예요. 그 벡터가 가리키는 방향(arctan(Gy/Gx))은 경계에 수직이라 「경계가 어디로 뻗는지」도 알려 줘요.' }),
      deeper('5.2 시스템 관점: 합성곱은 「선형이고 이동해도 같은」 장치',
        p('신호 처리에서는 합성곱 필터를 입력 → 〔시스템〕 → 출력 상자로 봐요. 이 상자는 두 가지 성질이 있어요.'),
        p(b('① 선형성'), ': 입력의 2 배는 출력의 2 배, 입력 둘을 더하면 출력도 더한 것. ', b('② 이동 불변'), ': 입력을 한 칸 밀면 출력도 똑같이 한 칸 밀릴 뿐 모양은 같아요. 이 두 성질을 만족하는 시스템은 ', em('전부'), ' 합성곱으로 쓸 수 있어요.'),
        p('아래 표는 커널 [3, 2, 1] 에 값 1 하나짜리 입력(충격 신호)을 넣은 결과예요. ', b('충격에 대한 반응이 곧 커널'), '이에요.'),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 12px', alignItems: 'center', margin: '8px 0' } },
          h('b', {}, '입력 A'), matTable([임펄스], { size: 14, hi: (_, j) => (임펄스[j] ? '#ffe3ec' : null) }),
          h('b', {}, '출력 A'), matTable([출력1], { size: 14, fmt: (v) => fmt(v, 0), hi: (_, j) => (출력1[j] ? '#e0f7f0' : null) }),
          h('b', {}, '입력 B(한 칸 옮김)'), matTable([옮김], { size: 14, hi: (_, j) => (옮김[j] ? '#ffe3ec' : null) }),
          h('b', {}, '출력 B(출력도 한 칸)'), matTable([출력2], { size: 14, fmt: (v) => fmt(v, 0), hi: (_, j) => (출력2[j] ? '#e0f7f0' : null) }),
          h('b', {}, '입력 2A + B'), matTable([합입력], { size: 14, hi: (_, j) => (합입력[j] ? '#ffe3ec' : null) }),
          h('b', {}, '출력 = 2·출력A + 출력B'), matTable([출력3], { size: 14, fmt: (v) => fmt(v, 0), hi: (_, j) => (출력3[j] ? '#e0f7f0' : null) })),
        p('그래서 커널을 「이 장치의 충격 반응」이라고도 불러요. 출력 A 에 3, 2, 1 이 그대로 나타났죠? 입력을 한 칸 옮기면(B) 출력도 한 칸 옮겨졌고, 2A+B 의 출력은 두 출력을 2:1 로 더한 것과 같아요.')),
      deeper('5.5 선형대수 표기법: 합성곱은 「토플리츠 행렬」 곱셈',
        p('합성곱은 사실 ', b('행렬 곱'), '이에요! 커널 숫자를 한 줄씩 옆으로 밀며 쌓은 행렬 T (이렇게 대각선마다 같은 값이 있는 행렬을 ', em('토플리츠 행렬'), '이라 해요)에 입력 벡터를 곱하면 같은 결과가 나와요. 커널 [1, 2, 3], 입력 6칸:'),
        tex(String.raw`\underbrace{${행렬식(T)}}_{T}\underbrace{${행렬식(xT.map((v) => [v]))}}_{x} = ${행렬식(yT.map((v) => [v]))}`, true),
        p('실제로 계산해 보면 위 오른쪽 벡터와 「교차상관」 결과가 정확히 같아요(', b(yT.join(', ')), '). 이 행렬의 숫자는 칸마다 새로 있는 것이 아니라 ', b('같은 3개 숫자가 계속 반복'), '돼요 — 그래서 합성곱 층은 큰 행렬이어도 매개변수가 몇 개뿐이에요(가중치 공유).'),
        p('2차원 그림은 칸들을 한 줄로 펼쳐(벡터화) 같은 방식으로 써요. 이렇게 보면 합성곱 층은 ', b('「대부분의 칸이 0 이고, 같은 숫자가 반복되는」 특별한 완전 연결 층'), '이에요.')),
      quiz('u6-filters', [
        { q: '합성곱 필터를 「시스템」으로 볼 때 맞는 성질 두 가지는?', options: ['선형성과 이동 불변성', '곱셈 불변성과 대칭성', '비선형성과 주기성', '순서 불변성과 가역성'], answer: 0, explain: '입력의 배수·합이 출력에도 그대로 이어지고(선형), 입력을 밀면 출력도 밀릴 뿐이에요(이동 불변).' },
        { q: '「흐리게」 필터를 잡음 낀 그림에 대면 일어나는 일은?', options: ['잡음이 줄지만 윤곽도 뭉개진다', '잡음이 더 심해진다', '윤곽이 더 선명해진다', '아무 변화 없다'], answer: 0, explain: '주변 평균이라 튀는 값이 눌리지만, 경계의 날카로움도 함께 사라져요.' },
        { q: '소벨 크기 G 가 큰 곳은?', options: ['밝기가 급하게 변하는 윤곽선', '그림에서 가장 밝은 곳', '그림에서 가장 어두운 곳', '평평한 곳'], answer: 0, explain: 'Gx, Gy 가 밝기 변화량이라 경계에서 커져요.' },
        { q: '합성곱을 행렬 곱 T·x 로 쓸 때 T 의 특징은?', options: ['같은 커널 숫자가 대각선 방향으로 반복되고 나머지는 0', '모든 칸이 서로 다른 숫자', '모든 칸이 1', '정사각행렬이고 단위행렬'], answer: 0, explain: '토플리츠 행렬 — 가중치 공유의 행렬 표현이에요.' },
      ]),
    );

    function 갱신() {
      if (!잡음판 || 잡음기록 !== 종류 + 잡음) { 잡음판 = 잡음 > 0 ? addNoise(그림(종류), 잡음, rng(5)) : 그림(종류); 잡음기록 = 종류 + 잡음; }
      const X = 잡음판, K = 커널(), pad = (K.length - 1) / 2, O = corr2d(X, K, pad);
      const 평 = O.flat(), lo = Math.min(...평), hi = Math.max(...평), 합 = kernelSum(K);
      const 엣지형 = Math.abs(합) < 0.05;
      const M = sobelMag(X), mm = Math.max(...M.flat(), 1e-9);
      입력칸.draw(X, { map: grayMap(0, 1), grid: false });
      출력칸.draw(O, { map: 엣지형 ? divergingMap(Math.max(Math.abs(lo), Math.abs(hi), 1e-9)) : grayMap(0, 1), grid: false });
      소벨칸.draw(M.map((r) => r.map((v) => v / mm)), { map: grayMap(0, 1), grid: false });
      계기.set('k', `${K.length}×${K[0].length}`); 계기.set('ks', fmt(합, 2)); 계기.set('rng', `${fmt(lo, 2)} ~ ${fmt(hi, 2)}`);
      설명.textContent = (키값 === 'gauss' ? '가운데가 가장 크고 멀수록 작은 종 모양 — 자연스럽게 흐려져요. 크기와 퍼짐을 바꿔 보세요.' : KERNELS_2D[키값].note) + (엣지형 ? ' (합이 0 → 평평한 곳은 회색(0), 밝아지는 쪽은 파랑, 어두워지는 쪽은 분홍)' : '');
      fill(커널칸, matTable(K, { fmt: (v) => fmt(v, K.length > 3 ? 2 : 2), size: K.length > 5 ? 11 : 14, color: '#c2306a' }));
    }
    갱신();
  },
};
