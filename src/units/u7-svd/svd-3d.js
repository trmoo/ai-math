/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 7-3 특이값 분해 — 3D 공 하나가 「돌리고(Vᵀ) → 늘이고(Σ) → 돌리고(U)」를 거쳐 어떤 행렬 A 의 결과가 되는지 단계별로 본다.
import { h, p, b, em, say, card, lab, slider, button, readouts, formula, quiz, note, deeper, fill, tex } from '../../lib/ui.js';
import { 색 } from '../../lib/plot.js';
import { scene3d, THREE } from '../../lib/three3d.js';
import { fmt, matmul, transpose, eigSym, det } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { svdRot, matFromSvd, rotPow, pinv, eye } from './calc.js';
import { matTable } from '../u6-cnn/view.js';

const 축색 = ['#4ea8de', '#ff6f91', '#2ec4a0'];
const 단계이름 = ['처음 — 단위 공(반지름 1)', '① Vᵀ 로 돌리기 — 모양은 그대로 공', '② Σ 로 늘이기 — 공이 타원체로!', '③ U 로 돌리기 — 완성: 이것이 A 가 만든 모양'];
const 설명글 = [
  '색을 입힌 공은 길이가 1 인 모든 방향을 뜻해요. 이 공에 행렬 A 를 곱하면 무슨 모양이 될까요?',
  'V 는 회전 행렬이에요. 공을 돌려도 공이에요. 화살표 v₁, v₂, v₃ 가 좌표축 방향으로 돌아와 눕는 것을 보세요.',
  'Σ 는 대각 행렬 — 축마다 σ₁, σ₂, σ₃ 배로 늘여요. 가장 크게 늘어나는 방향이 σ₁ 이에요(타원체의 가장 긴 축).',
  'U 로 한 번 더 돌리면 끝! 화살표가 길이 σᵢ 의 타원체 축(σᵢuᵢ)이 되었어요. 즉 A·vᵢ = σᵢ·uᵢ.',
];

export default {
  id: 'svd-3d', title: '특이값 분해: 돌리고–늘이고–돌리고', emoji: '🧊',
  summary: '어떤 행렬이든 「돌리기 → 축 따라 늘이기 → 돌리기」로 쪼개져요. 3D 공이 타원체가 되는 과정으로 봐요.',
  render(root) {
    let A = [[1.6, 0.8, 0.2], [-0.4, 1.1, 0.5], [0.3, -0.6, 0.7]], D = null, t = 0, 재생중 = null, 화살표보임 = true;
    const 칸 = h('div'), 표칸 = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center', justifyContent: 'center' } });
    const 단계글 = h('div', { style: { fontWeight: 800, fontSize: '16px', color: '#6a4c93' } }), 단계설명 = h('div', { style: { fontSize: '14.5px', color: '#3a3550', fontWeight: 600, lineHeight: 1.6 } });
    const 계기 = readouts([{ key: 's1', label: 'σ₁ (가장 긴 축)', color: 축색[0] }, { key: 's2', label: 'σ₂', color: 축색[1] }, { key: 's3', label: 'σ₃ (가장 짧은 축)', color: 축색[2] }, { key: 'rank', label: '계수(rank)', color: 색.lilac }, { key: 'det', label: 'det A', color: 색.gray }]);

    const 입력 = A.map((row, i) => row.map((v, j) => h('input', { type: 'number', step: '0.1', value: String(v), style: { width: '64px', padding: '6px', borderRadius: '8px', border: '2px solid #e1d9f2', fontWeight: '700', textAlign: 'center', fontSize: '15px' }, onInput: (e) => { const x = parseFloat(e.target.value); A[i][j] = Number.isFinite(x) ? x : 0; 재계산(); } })));
    const 행렬칸 = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, auto)', gap: '4px', justifyContent: 'start' } }, 입력.flat());
    const 넣기 = (M) => { A = M.map((r) => r.slice()); A.forEach((r, i) => r.forEach((v, j) => { 입력[i][j].value = String(v); })); 재계산(); };
    const 프리셋 = h('div', { class: 'btn-row' },
      button('기본', () => 넣기([[1.6, 0.8, 0.2], [-0.4, 1.1, 0.5], [0.3, -0.6, 0.7]]), { kind: 'ghost' }),
      button('대칭 행렬', () => 넣기([[2, 0.8, 0], [0.8, 1.2, 0.4], [0, 0.4, 0.5]]), { kind: 'ghost' }),
      button('대각 행렬', () => 넣기([[2.2, 0, 0], [0, 1.2, 0], [0, 0, 0.5]]), { kind: 'ghost' }),
      button('납작해지는 행렬', () => 넣기([[1, 0, 1], [0, 1, 1], [1, 1, 2]]), { kind: 'ghost' }),
      button('뒤집기 포함', () => 넣기([[1.5, 0, 0], [0, 1, 0.5], [0, 0.4, -0.8]]), { kind: 'ghost' }));
    const sT = slider({ label: '진행(0 → 3)', min: 0, max: 3, step: 0.01, value: 0, fmt: (v) => fmt(v, 2), color: 색.lilac, onInput: (v) => { t = v; 그리기(); } });
    const 이동 = (v) => h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => { if (재생중) { 재생중(); 재생중 = null; } t = v; sT.set(v, false); 그리기(); } }, ['처음', '① Vᵀ', '② Σ', '③ U'][v]);
    const 재생단추 = button('▶ 처음부터 한 번에 보기', () => {
      if (재생중) { 재생중(); 재생중 = null; return; }
      t = 0; let 누적 = 0;
      재생중 = loop((dt) => { 누적 += dt; t = Math.min(3, 누적 / 2.2); sT.set(t, false); 그리기(); if (t >= 3) { 재생중 = null; return false; } });
    }, { kind: 'primary' });

    // 비교·유사역행렬 칸
    const 비교칸 = h('div'), 역칸 = h('div', { style: { display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' } });

    root.append(
      say(p('🧊 반지름 1 인 공(길이 1 인 모든 방향)에 행렬 A 를 곱하면 항상 ', b('타원체'), '가 돼요. 놀라운 사실은, 어떤 정사각 행렬이든 이 변화를 단 세 동작으로 쪼갤 수 있다는 거예요.'),
        p(b('돌리고(Vᵀ) → 축 따라 늘이고(Σ) → 다시 돌리기(U)'), ' — 이것이 ', em('특이값 분해(SVD)'), ' A = U Σ Vᵀ 예요. 슬라이더를 0 에서 3 까지 천천히 밀어 보세요. 공은 마우스로 끌어 돌려 볼 수 있어요.')),
      card({ title: '실험실: 공이 타원체가 되는 3단계', emoji: '🔬', tag: '3D' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
          h('b', {}, '① 행렬 A 고르기(숫자를 고쳐도 돼요)'), 프리셋, 행렬칸,
          h('b', {}, '② 변화를 따라가기'), sT.el, h('div', { class: 'btn-row' }, 이동(0), 이동(1), 이동(2), 이동(3)), 재생단추,
          단계글, 단계설명), 계기.el, 칸)),
      card({ title: 'A = U Σ Vᵀ 의 세 부품', emoji: '🧩', tag: '숫자로 보기' }, 표칸),
      note('idea', p('두 번 돌린 회전(U, V)은 모양을 안 바꾸고, ', b('모양을 바꾸는 것은 가운데 늘이기 Σ 뿐'), '이에요. 그래서 특이값 σ₁ ≥ σ₂ ≥ σ₃ 가 「행렬 A 가 공간을 얼마나 세게 늘이는가」를 한눈에 알려 줘요. 「납작해지는 행렬」을 눌러 보면 σ₃ 가 0 — 공이 납작한 원판이 돼요(계수 2).')),
      formula({ title: '수식 해부: 특이값 분해',
        tex: String.raw`\textcolor{#3a3550}{A} = \textcolor{#8b7cf6}{U}\;\textcolor{#ff6f91}{\Sigma}\;\textcolor{#4ea8de}{V^{\top}} \qquad\Longleftrightarrow\qquad A\,\textcolor{#4ea8de}{\mathbf{v}_i} = \textcolor{#ff6f91}{\sigma_i}\,\textcolor{#8b7cf6}{\mathbf{u}_i}`,
        read: 'A 는 U 곱하기 시그마 곱하기 V 전치. 풀어 쓰면, A 를 i 번째 V 방향 벡터에 곱하면 길이가 σᵢ 배가 된 i 번째 U 방향 벡터가 나와요.',
        legend: [
          { sym: 'V^{\\top}', color: '#4ea8de', text: '첫 번째 회전 — 입력 공간에서 「늘어날 방향」 vᵢ 가 좌표축에 오게 돌린다' },
          { sym: '\\Sigma', color: '#ff6f91', text: '대각 행렬 diag(σ₁, σ₂, σ₃), σ₁ ≥ σ₂ ≥ σ₃ ≥ 0 — 축마다 늘이는 배율(특이값)' },
          { sym: 'U', color: '#8b7cf6', text: '두 번째 회전 — 늘어난 타원체를 최종 방향 uᵢ 로 돌린다' },
          { sym: '\\mathbf{v}_i,\\ \\mathbf{u}_i', color: '#2ec4a0', text: 'V 의 열(오른쪽 특이벡터), U 의 열(왼쪽 특이벡터) — 각각 서로 수직인 길이 1 벡터' },
        ],
        note: '이 화면의 U, V 는 「진짜 회전(행렬식 +1)」이 되게 부호를 정리했어요. 행렬식이 음수인 A(뒤집기 포함)는 마지막 σ₃ 가 음수로 나와서, 늘이면서 뒤집는 동작으로 보여 줘요.' }),
      card({ title: '고유값 분해와 무엇이 다를까?', emoji: '⚖️', tag: '6.7' }, 비교칸),
      deeper('유사 역행렬 A⁺ — 역행렬이 없어도 「최선의 되돌리기」',
        p('역행렬은 정사각이고 σ 가 모두 0 이 아닐 때만 있어요. SVD 로는 항상 만들 수 있는 ', b('유사 역행렬'), '이 있어요: A⁺ = V Σ⁺ Uᵀ (Σ⁺ 는 0 이 아닌 σ 를 1/σ 로 뒤집고 0 은 그대로 0). 공을 늘였던 것을 거꾸로 줄이되, 이미 납작해져 사라진 방향은 복구를 포기하는 거예요.'),
        p('아래는 현재 A 의 A⁺ 와 A⁺A 예요. 계수가 3 이면 A⁺A 가 단위행렬(= 진짜 역행렬), 납작해지는 행렬이면 단위행렬이 아니라 「살아남은 방향으로의 사영」이 돼요. 선형 회귀의 최소제곱 해도 w = A⁺y 예요.'), 역칸),
      quiz('u7-svd-3d', [
        { q: 'SVD A = UΣVᵀ 에서 모양(타원체)을 바꾸는 단계는?', options: ['가운데 Σ(늘이기)', '첫 번째 Vᵀ(회전)', '마지막 U(회전)', '세 단계 모두'], answer: 0, explain: '회전은 모양을 바꾸지 않아요. 축마다 다른 배율로 늘이는 Σ 만 공을 타원체로 만들어요.' },
        { q: '특이값이 σ = (3, 1, 0) 이면 공은 어떤 모양이 되나?', options: ['납작한 타원 원판', '긴 타원체(두께 있음)', '그대로 공', '점 하나'], answer: 0, explain: 'σ₃ = 0 이라 한 방향이 완전히 눌려 평평해져요. 이때 계수는 2.' },
        { q: 'A vᵢ = σᵢ uᵢ 가 뜻하는 것은?', options: ['입력 방향 vᵢ 가 출력 방향 uᵢ 로, 길이는 σᵢ 배가 된다', 'vᵢ 와 uᵢ 는 같은 벡터다', 'σᵢ 는 항상 1 이다', 'vᵢ 는 사라진다'], answer: 0, explain: 'SVD 는 「서로 수직인 입력 방향들이 서로 수직인 출력 방향들로 가는 대응」을 찾는 거예요.' },
        { q: '특이값 분해가 고유값 분해보다 더 널리 쓰이는 까닭은?', options: ['정사각이 아닌 행렬을 포함한 모든 행렬에 존재한다', '계산이 항상 더 쉽다', '고유값 분해는 존재하지 않는다', 'U 와 V 가 같아서'], answer: 0, explain: '고유값 분해는 정사각행렬(그것도 일부)만 가능하지만 SVD 는 어떤 행렬이든 가능해요.' },
      ]),
    );

    /* ── 3D ── */
    const s = scene3d(칸, { height: 440, camera: [4.8, -5.8, 3.6], target: [0, 0, 0] });
    s.axes(3.2, { labels: ['x', 'y', 'z'] }); s.grid(8, 16);
    const geo = new THREE.SphereGeometry(1, 56, 36); geo.rotateX(Math.PI / 2);        // 극이 z 축 위
    const 색배열 = new Float32Array(geo.attributes.position.count * 3), 색기 = new THREE.Color();
    for (let i = 0; i < geo.attributes.position.count; i++) { const x = geo.attributes.position.getX(i), y = geo.attributes.position.getY(i), z = geo.attributes.position.getZ(i); 색기.setHSL((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1, 0.7, 0.45 + 0.2 * z); 색배열.set([색기.r, 색기.g, 색기.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(색배열, 3));
    const 공 = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
    공.add(new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(1.002, 16, 12).rotateX(Math.PI / 2)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })));
    공.matrixAutoUpdate = false; s.add(공);
    const 화살 = [0, 1, 2].map((i) => s.arrow([0, 0, 0], [1, 0, 0], { color: 축색[i] }));

    function 변환(t) {
      const R1 = transpose(D.V), 단 = Math.min(3, Math.max(0, t));
      if (단 <= 1) return rotPow(R1, 단);
      const 늘이기 = (k) => D.S.map((sv, i) => [0, 1, 2].map((j) => (i === j ? 1 + (sv - 1) * k : 0)));
      if (단 <= 2) return matmul(늘이기(단 - 1), R1);
      return matmul(rotPow(D.U, 단 - 2), matmul(늘이기(1), R1));
    }
    function 재계산() { D = svdRot(A); 그리기(); 표그리기(); }
    function 그리기() {
      const M = 변환(t), 단 = Math.min(3, Math.ceil(t - 1e-9));
      공.matrix.set(M[0][0], M[0][1], M[0][2], 0, M[1][0], M[1][1], M[1][2], 0, M[2][0], M[2][1], M[2][2], 0, 0, 0, 0, 1); 공.matrixWorldNeedsUpdate = true;
      for (let i = 0; i < 3; i++) { const v = [0, 1, 2].map((k) => D.V[k][i]), w = [0, 1, 2].map((r) => M[r][0] * v[0] + M[r][1] * v[1] + M[r][2] * v[2]); 화살[i].set([0, 0, 0], w); 화살[i].visible = true; }
      fill(단계글, 단계이름[단]); fill(단계설명, 설명글[단]);
    }
    function 표그리기() {
      const S = D.S, 계수 = S.filter((v) => Math.abs(v) > 1e-6).length, fm = (v) => fmt(v, 2);
      계기.set('s1', fm(Math.abs(S[0]))); 계기.set('s2', fm(Math.abs(S[1]))); 계기.set('s3', fm(Math.abs(S[2]))); 계기.set('rank', String(계수)); 계기.set('det', fm(det(A)));
      const 부품 = (제목, 색깔, 표) => h('div', { style: { textAlign: 'center' } }, h('div', { style: { fontWeight: 800, color: 색깔, marginBottom: '2px' } }, 제목), 표);
      const 기호 = (c) => h('div', { style: { fontSize: '26px', fontWeight: 800, color: '#6a4c93' } }, c);
      fill(표칸, 부품('A', '#3a3550', matTable(A, { fmt: fm })), 기호('='), 부품('U (회전)', '#8b7cf6', matTable(D.U, { fmt: fm, color: '#5b4fd0' })), 기호('×'),
        부품('Σ (늘이기)', '#ff6f91', matTable(S.map((sv, i) => S.map((_, j) => (i === j ? sv : 0))), { fmt: fm, color: '#c2306a' })), 기호('×'), 부품('Vᵀ (회전)', '#4ea8de', matTable(transpose(D.V), { fmt: fm, color: '#1f6fa5' })));
      // 고유값과 비교
      const AtA = matmul(transpose(A), A), ev = eigSym(AtA).values, 정사각 = true;
      fill(비교칸,
        p('고유값 분해는 「A v = λ v」(방향이 안 바뀌는 특별한 방향)를 찾고, 정사각행렬 일부(대칭이면 항상)에서만 U 와 V 가 같은 하나의 회전 Q 로 가능해요(A = QΛQᵀ). SVD 는 입력 방향 V 와 출력 방향 U 를 ', b('따로'), ' 잡아서 모든 행렬에 통해요.'),
        p('둘을 잇는 다리: ', b('σᵢ² = AᵀA 의 고유값'), '. 지금 행렬로 확인해 볼까요?'),
        h('div', { style: { display: 'flex', gap: '24px', flexWrap: 'wrap', fontVariantNumeric: 'tabular-nums', fontWeight: 700 } },
          h('div', {}, h('div', { style: { color: '#ff6f91' } }, '특이값의 제곱 σᵢ²'), [0, 1, 2].map((i) => h('div', {}, `σ${i + 1}² = ${fmt(S[i] * S[i], 3)}`))),
          h('div', {}, h('div', { style: { color: '#8b7cf6' } }, 'AᵀA 의 고유값'), [0, 1, 2].map((i) => h('div', {}, `λ${i + 1} = ${fmt(ev[i], 3)}`)))),
        p('같은 숫자가 나와요! 반대로, 고유값을 구하는 계산(AᵀA 의 야코비 회전)으로 SVD 를 만들 수도 있어요.'));
      const P = pinv(A), PA = matmul(P, A);
      fill(역칸, 부품('A⁺', '#4ea8de', matTable(P, { fmt: fm })), 기호('·'), 부품('A', '#3a3550', matTable(A, { fmt: fm })), 기호('='), 부품(계수 === 3 ? 'A⁺A = 단위행렬 ✔' : 'A⁺A (단위행렬이 아님 — 사영)', '#2ec4a0', matTable(PA, { fmt: fm })));
    }
    t = 0; 재계산();
  },
};
