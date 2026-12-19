/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 7-5 주성분 분석 — 점구름을 직선에 투영했을 때 「퍼짐(분산)」이 가장 큰 방향이 주성분. 2D 로 감을 잡고 3D 로 평면에 눌러 펴 본다.
import { h, p, b, em, say, card, lab, slider, segmented, toggle, button, readouts, formula, quiz, note, deeper, fill } from '../../lib/ui.js';
import { plot, 색, 팔레트 } from '../../lib/plot.js';
import { scene3d, THREE } from '../../lib/three3d.js';
import { fmt } from '../../lib/math.js';
import { loop } from '../../lib/life.js';
import { cloud2d, pca, projVar2, totalVar, studentData } from './calc.js';

const 보라 = '#8b7cf6', 분홍 = '#ff6f91', 하늘 = '#4ea8de', 민트 = '#2ec4a0';

export default {
  id: 'pca', title: '주성분 분석과 차원 축소', emoji: '🧭',
  summary: '점구름을 가장 많이 퍼진 방향으로 비춰 보면 차원은 줄이면서 정보는 거의 지킬 수 있어요.',
  render(root) {
    /* ───────── 2D ───────── */
    let 길이 = 2.0, 폭 = 0.6, 기울기 = 35, 각도 = 100, 길잡이 = true, 이동중 = null;
    let P = cloud2d(7, 90, 길이, 폭, (기울기 * Math.PI) / 180), 결과 = pca(P), 총 = totalVar(P);
    const 칸1 = h('div'), 칸1b = h('div');
    const 계기 = readouts([{ key: 'var', label: '이 방향 투영 분산', color: 분홍 }, { key: 'ratio', label: '정보 보존 비율', color: 민트 }, { key: 'loss', label: '버려지는 분산(수직 거리²의 평균)', color: 색.coral }, { key: 'pc', label: 'PC1 방향 / 분산 λ₁', color: 보라 }]);
    const 재생성 = () => { P = cloud2d(7, 90, 길이, 폭, (기울기 * Math.PI) / 180); 결과 = pca(P); 총 = totalVar(P); 그리기2d(); };
    const sL = slider({ label: '점구름 길이(긴 쪽 퍼짐)', min: 0.8, max: 2.6, step: 0.05, value: 길이, fmt: (v) => fmt(v, 2), color: 색.sky, onInput: (v) => { 길이 = v; 재생성(); } });
    const sW = slider({ label: '점구름 폭(짧은 쪽 퍼짐)', min: 0.2, max: 1.4, step: 0.05, value: 폭, fmt: (v) => fmt(v, 2), color: 색.mint, onInput: (v) => { 폭 = v; 재생성(); } });
    const sR = slider({ label: '점구름 기울기', min: 0, max: 180, step: 1, value: 기울기, fmt: (v) => v + '°', color: 색.lilac, onInput: (v) => { 기울기 = v; 재생성(); } });
    const sA = slider({ label: '투영할 직선의 각도 θ', min: 0, max: 180, step: 1, value: 각도, fmt: (v) => v + '°', color: 분홍, onInput: (v) => { 각도 = v; if (이동중) { 이동중(); 이동중 = null; } 그리기2d(); } });
    const t길 = toggle({ label: '주성분 방향(보라 점선) 보이기', value: true, onChange: (v) => { 길잡이 = v; 그리기2d(); } });
    const 맞추기 = button('🎯 분산이 가장 큰 방향으로 맞추기', () => {
      const 목표 = ((Math.atan2(결과.vectors[0][1], 결과.vectors[0][0]) * 180) / Math.PI + 180) % 180;
      let 차 = 목표 - 각도; if (차 > 90) 차 -= 180; if (차 < -90) 차 += 180;
      const 시작 = 각도; let 누적 = 0;
      if (이동중) 이동중();
      이동중 = loop((dt) => { 누적 += dt; const u = Math.min(1, 누적 / 1.2), e = u * u * (3 - 2 * u); 각도 = 시작 + 차 * e; sA.set(((각도 % 180) + 180) % 180, false); 그리기2d(); if (u >= 1) { 이동중 = null; return false; } });
    }, { kind: 'primary' });

    /* ───────── 3D ───────── */
    const D = studentData(21), Q = pca(D.points), 총3 = Q.values.reduce((a, c) => a + c, 0);
    let 차원 = 2, t = 0, 재생3 = null;
    const 칸3d = h('div'), 칸막대 = h('div'), 칸점수 = h('div');
    const 계기3 = readouts([{ key: 'pc1', label: 'PC1 설명 비율', color: 분홍 }, { key: 'pc2', label: 'PC2', color: 민트 }, { key: 'pc3', label: 'PC3', color: 하늘 }, { key: 'keep', label: '고른 차원이 담은 정보', color: 보라 }]);
    const s차원 = segmented({ label: '남길 차원 수', options: [{ value: 1, label: '1차원(직선)' }, { value: 2, label: '2차원(평면)' }, { value: 3, label: '3차원(그대로)' }], value: 차원, onChange: (v) => { 차원 = v; 입체갱신(); } });
    const sT = slider({ label: '점을 눌러 펴기 (0 = 원래, 1 = 투영 완료)', min: 0, max: 1, step: 0.01, value: 0, fmt: (v) => fmt(v, 2), color: 보라, onInput: (v) => { t = v; 입체갱신(); } });
    const 펴기 = button('▶ 천천히 눌러 펴기', () => {
      if (재생3) 재생3(); t = 0; sT.set(0, false); let 누적 = 0;
      재생3 = loop((dt) => { 누적 += dt; t = Math.min(1, 누적 / 2); sT.set(t, false); 입체갱신(); if (t >= 1) { 재생3 = null; return false; } });
    }, { kind: 'primary' });

    root.append(
      say(p('🧭 사진·유전자·설문처럼 특징이 수백 개인 자료를 어떻게 한눈에 볼까요? ', b('가장 중요한 방향 몇 개만 남기고 나머지를 버리면'), ' 돼요. 「중요한」의 기준이 ', em('분산(퍼짐)'), ' — 점들이 가장 길게 퍼진 방향이에요. 그 방향이 ', b('주성분'), '이에요.'),
        p('먼저 2차원 점구름을 직선에 비춰(투영) 보며 느낌을 잡고, 그다음 3차원 점구름을 평면에 눌러 펴 봐요.')),
      card({ title: '실험실 1: 어느 방향에서 비추면 가장 많이 퍼져 보일까?', emoji: '🔦', tag: '직접 해 보기' },
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, h('b', {}, '① 점구름 모양'), sL.el, sW.el, sR.el, h('b', {}, '② 비추는 직선 돌리기'), sA.el, 맞추기, t길.el), 계기.el, 칸1)),
      card({ title: '각도에 따른 분산 곡선', emoji: '📈', tag: '관찰' }, 칸1b,
        note('idea', p('곡선이 가장 높은 곳이 ', b('주성분 방향(PC1)'), ', 그 수직(90° 떨어진 곳)이 가장 낮은 PC2 예요. 두 값을 더하면 언제나 총 분산 — 투영해서 남는 분산이 커질수록 버려지는 분산은 작아져요(피타고라스). 그래서 「분산 최대화 = 정보 손실 최소화」예요.'))),
      formula({ title: '수식 해부: 주성분 = 공분산 행렬의 고유벡터',
        tex: String.raw`\textcolor{#ff6f91}{\mathrm{Var}(\theta)} = \textcolor{#8b7cf6}{\mathbf{u}}^{\top}\,\textcolor{#4ea8de}{\Sigma}\,\textcolor{#8b7cf6}{\mathbf{u}}, \quad \mathbf{u} = \begin{bmatrix}\cos\theta\\ \sin\theta\end{bmatrix} \qquad \max_{\|\mathbf u\|=1}\textcolor{#8b7cf6}{\mathbf{u}}^{\top}\textcolor{#4ea8de}{\Sigma}\textcolor{#8b7cf6}{\mathbf{u}} = \textcolor{#f6bd16}{\lambda_1}`,
        read: 'θ 방향 직선에 투영한 점들의 분산은 u 전치 곱하기 공분산 행렬 Σ 곱하기 u. 이것을 가장 크게 하는 u 는 Σ 의 가장 큰 고유값 λ₁ 의 고유벡터이고, 최댓값이 λ₁ 이에요.',
        legend: [
          { sym: '\\Sigma', color: '#4ea8de', text: '공분산 행렬 — 점구름의 퍼짐과 기울기를 한 장에 담은 대칭 행렬(평균을 뺀 데이터로 계산)' },
          { sym: '\\mathbf{u}', color: '#8b7cf6', text: '길이 1 인 방향(투영선). θ 로 정한다' },
          { sym: '\\mathrm{Var}(\\theta)', color: '#ff6f91', text: '그 방향으로 투영했을 때의 분산 — 위 곡선의 높이' },
          { sym: '\\lambda_1,\\ \\lambda_2', color: '#f6bd16', text: 'Σ 의 고유값 — 각 주성분 방향의 분산(곡선의 최댓값, 최솟값)' },
        ],
        note: '주성분 = Σ 의 고유벡터이고, 데이터 행렬을 SVD 하면 오른쪽 특이벡터가 바로 그것이에요(σᵢ² ÷ n = λᵢ). 그래서 PCA 와 SVD 는 같은 도구의 두 얼굴!' }),
      card({ title: '실험실 2: 3차원 점구름을 평면으로 눌러 펴기', emoji: '🧊', tag: '3D' },
        p('학생 60명을 「공부 시간 · 수학 · 과학」 세 가지로 쟀다고 해요(지어낸 값, 표준화한 점수). 색은 세 모둠이에요. 점들은 3차원에 있지만 사실은 거의 ', b('한 장의 평면'), ' 위에 놓여 있어요. 보라색 판이 PC1·PC2 평면이에요.'),
        lab(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, s차원.el, sT.el, 펴기), 계기3.el, 칸3d)),
      card({ title: '설명된 분산 막대 · 주성분 점수 지도', emoji: '📊', tag: '관찰' },
        cols2(칸막대, 칸점수),
        note('try', p('3차원이던 점들을 PC1·PC2 두 축으로만 그려도 ', b('세 모둠이 뚜렷이 갈라져'), ' 보여요. PC3 에는 정보가 거의 없어요(막대가 아주 낮아요). 이렇게 차원을 줄인 점수 위에서 k-평균 같은 ', b('군집 분석'), '을 하면 더 빠르고 깔끔해요 — 실제 자료 분석에서 「PCA → 군집」은 아주 흔한 조합이에요(군집은 군집 분석 단원에서!).'))),
      deeper('표준화를 안 하면 어떤 일이?',
        p('PCA 는 분산이 큰 쪽을 「중요하다」고 봐요. 키(cm)와 몸무게(kg)처럼 ', b('단위가 다르면'), ' 숫자가 큰 쪽이 분산을 독차지해서 주성분이 그쪽으로만 쏠려요. 그래서 보통 각 특징에서 평균을 빼고 표준편차로 나눠(표준화) 크기를 맞춘 뒤 PCA 를 해요. 위 학생 자료는 이미 표준화된 값이에요.'),
        p('주성분은 서로 수직이고(상관 0), 몇 개를 남길지는 「설명된 분산 비율」의 누적이 90~95% 가 되는 곳이나 막대가 꺾이는 곳(엘보)에서 정해요.')),
      quiz('u7-pca', [
        { q: '2차원 점구름에서 주성분 PC1 이란?', options: ['투영했을 때 분산이 가장 큰 방향', '점들의 평균 위치', '분산이 가장 작은 방향', '가장 먼 두 점을 잇는 선'], answer: 0, explain: '정보가 가장 많이 남는 방향이에요.' },
        { q: '총 분산이 10 이고 PC1 의 분산이 8 이면 PC2 의 분산은?', options: ['2', '8', '10', '18'], answer: 0, explain: '직교하는 두 방향의 분산을 더하면 총 분산(2차원)이에요: 10 − 8 = 2.' },
        { q: '설명된 분산 비율이 (0.80, 0.17, 0.03) 이면 2차원으로 줄일 때 보존되는 정보는?', options: ['97%', '80%', '17%', '3%'], answer: 0, explain: '0.80 + 0.17 = 0.97.' },
        { q: '키(cm)와 몸무게(kg)를 표준화 없이 PCA 하면 생기는 문제는?', options: ['숫자 크기가 큰 쪽이 주성분을 독차지한다', '주성분이 만들어지지 않는다', '분산이 음수가 된다', '아무 문제 없다'], answer: 0, explain: '단위가 달라 분산의 크기가 의미 없이 달라지기 때문이에요.' },
      ]),
    );

    function cols2(a, b2) { return h('div', { style: { display: 'flex', gap: '14px', flexWrap: 'wrap' } }, h('div', { style: { flex: '1 1 280px' } }, a), h('div', { style: { flex: '1 1 280px' } }, b2)); }

    /* ── 2D 그림 ── */
    const g = plot(칸1, { height: 400, xmin: -2, xmax: 8, ymin: -3, ymax: 7, equal: true, pad: { l: 30, r: 10, t: 10, b: 28 } });
    const 평균 = () => 결과.mean, 방향 = () => { const th = (각도 * Math.PI) / 180; return [Math.cos(th), Math.sin(th)]; };
    g.render = () => {
      const mu = 평균(), u = 방향(), 보라점선 = { color: 보라, width: 2, dash: [7, 5] };
      g.clear(); g.axes({ grid: true });
      g.seg(mu[0] - u[0] * 12, mu[1] - u[1] * 12, mu[0] + u[0] * 12, mu[1] + u[1] * 12, { color: 분홍, width: 3 });
      for (const q of P) {
        const tt = (q[0] - mu[0]) * u[0] + (q[1] - mu[1]) * u[1], fx = mu[0] + tt * u[0], fy = mu[1] + tt * u[1];
        g.seg(q[0], q[1], fx, fy, { color: 'rgba(255,111,145,.35)', width: 1.5 });
      }
      g.points(P, { color: 하늘, r: 5 });
      g.points(P.map((q) => { const tt = (q[0] - mu[0]) * u[0] + (q[1] - mu[1]) * u[1]; return [mu[0] + tt * u[0], mu[1] + tt * u[1]]; }), { color: 분홍, r: 3.2, stroke: false });
      if (길잡이) 결과.vectors.forEach((v, i) => { const L = 2.1 * Math.sqrt(결과.values[i]); g.arrow(mu[0], mu[1], mu[0] + v[0] * L, mu[1] + v[1] * L, { color: 보라, width: 3 }); g.text(mu[0] + v[0] * (L + 0.5), mu[1] + v[1] * (L + 0.5), 'PC' + (i + 1), { color: 보라, bold: true, size: 13 }); });
      g.points([mu], { color: '#f6bd16', r: 7 });
    };
    const g2 = plot(칸1b, { height: 230, xmin: 0, xmax: 180, ymin: 0, ymax: 4, xlabel: '각도 θ(도)', ylabel: '투영 분산' });
    g2.render = () => {
      const xs = Array.from({ length: 181 }, (_, i) => i), ys = xs.map((a) => projVar2(P, (a * Math.PI) / 180));
      g2.setRange({ xmin: 0, xmax: 180, ymin: 0, ymax: Math.max(...ys) * 1.15 });
      g2.clear(); g2.axes({ xfmt: (v) => v + '°' }); g2.line(xs, ys, { color: 보라, width: 3 });
      const a = ((각도 % 180) + 180) % 180, v = projVar2(P, (a * Math.PI) / 180);
      g2.seg(a, 0, a, v, { color: 분홍, width: 2, dash: [4, 4] }); g2.points([[a, v]], { color: 분홍, r: 8 });
      const pa = ((Math.atan2(결과.vectors[0][1], 결과.vectors[0][0]) * 180) / Math.PI + 180) % 180;
      g2.points([[pa, 결과.values[0]]], { color: '#f6bd16', r: 6 }); g2.text(pa, 결과.values[0] + (g2.o.ymax * 0.07), 'PC1', { color: '#b8860b', bold: true, size: 13 });
    };
    function 그리기2d() {
      const v = projVar2(P, (각도 * Math.PI) / 180);
      계기.set('var', fmt(v, 3)); 계기.set('ratio', fmt((v / 총) * 100, 1) + '%'); 계기.set('loss', fmt(총 - v, 3));
      계기.set('pc', `${fmt(((Math.atan2(결과.vectors[0][1], 결과.vectors[0][0]) * 180) / Math.PI + 180) % 180, 0)}° / ${fmt(결과.values[0], 2)}`);
      g.redraw(); g2.redraw();
    }

    /* ── 3D 장면 ── */
    const s = scene3d(칸3d, { height: 430, camera: [6.5, -7, 4.5], target: [0, 0, 0] });
    s.axes(3.2, { labels: ['공부 시간', '수학', '과학'] }); s.grid(8, 16);
    const mu3 = Q.mean, e = Q.vectors.map((v) => new THREE.Vector3(...v));
    const 평면메쉬 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), new THREE.MeshStandardMaterial({ color: 0x8b7cf6, transparent: true, opacity: 0.22, side: THREE.DoubleSide, roughness: 0.8 }));
    평면메쉬.matrixAutoUpdate = false; 평면메쉬.matrix.makeBasis(e[0], e[1], e[2]).setPosition(...mu3); s.add(평면메쉬);
    const 점 = s.cloud(D.points, { colors: D.groups.map((q) => 팔레트[q]), size: 0.075 });
    const 화살 = e.map((v, i) => s.arrow(mu3, [0, 1, 2].map((q) => mu3[q] + v.toArray()[q] * 2.1 * Math.sqrt(Q.values[i])), { color: [분홍, 민트, 하늘][i] }));
    const 비율 = Q.values.map((v) => v / 총3);
    const 투영 = (q, k) => { const c = [0, 1, 2].map((a) => q[a] - mu3[a]), out = mu3.slice(); for (let i = 0; i < k; i++) { const d = c[0] * Q.vectors[i][0] + c[1] * Q.vectors[i][1] + c[2] * Q.vectors[i][2]; for (let a = 0; a < 3; a++) out[a] += d * Q.vectors[i][a]; } return out; };
    function 입체갱신() {
      const 새 = D.points.map((q) => { const pr = 투영(q, 차원); return q.map((v, a) => v * (1 - t) + pr[a] * t); });
      점.setPoints(새, D.groups.map((q) => 팔레트[q]));
      평면메쉬.visible = 차원 === 2;
      계기3.set('pc1', fmt(비율[0] * 100, 1) + '%'); 계기3.set('pc2', fmt(비율[1] * 100, 1) + '%'); 계기3.set('pc3', fmt(비율[2] * 100, 1) + '%');
      계기3.set('keep', fmt(비율.slice(0, 차원).reduce((a, c) => a + c, 0) * 100, 1) + '%');
    }
    입체갱신();

    // 설명된 분산 막대 + 점수 지도
    const gb = plot(칸막대, { height: 250, xmin: 0.4, xmax: 3.6, ymin: 0, ymax: 1, xlabel: '주성분 번호', ylabel: '설명된 분산 비율' });
    gb.render = () => {
      gb.clear(); gb.axes({ xfmt: (v) => (Number.isInteger(v) ? 'PC' + v : ''), yfmt: (v) => Math.round(v * 100) + '%' });
      gb.bars([1, 2, 3], 비율, 0.55, { colors: [분홍, 민트, 하늘] });
      const 누적 = 비율.map((_, i) => 비율.slice(0, i + 1).reduce((a, c) => a + c, 0));
      gb.line([1, 2, 3], 누적, { color: 보라, width: 2.5, dash: [6, 4] }); gb.points([[1, 누적[0]], [2, 누적[1]], [3, 누적[2]]], { color: 보라, r: 5 });
      비율.forEach((v, i) => gb.text(i + 1, v + 0.05, fmt(v * 100, 1) + '%', { color: '#3a3550', bold: true, size: 12 }));
      gb.text(2.35, 누적[1] - 0.07, '누적', { color: 보라, bold: true, size: 12 });
    };
    const gs = plot(칸점수, { height: 250, xmin: -3.5, xmax: 3.5, ymin: -3.5, ymax: 3.5, equal: true, xlabel: 'PC1 점수', ylabel: 'PC2 점수', pad: { l: 40, r: 10, t: 14, b: 34 } });
    gs.render = () => {
      gs.clear(); gs.axes();
      gs.points(D.points.map((q, i) => ({ x: (q[0] - mu3[0]) * Q.vectors[0][0] + (q[1] - mu3[1]) * Q.vectors[0][1] + (q[2] - mu3[2]) * Q.vectors[0][2], y: (q[0] - mu3[0]) * Q.vectors[1][0] + (q[1] - mu3[1]) * Q.vectors[1][1] + (q[2] - mu3[2]) * Q.vectors[1][2], color: 팔레트[D.groups[i]] })), { r: 5 });
      D.names.forEach((nm, gi) => { const pts = D.points.filter((_, i) => D.groups[i] === gi), c = [0, 1, 2].map((a) => pts.reduce((s2, q) => s2 + q[a], 0) / pts.length); gs.text((c[0] - mu3[0]) * Q.vectors[0][0] + (c[1] - mu3[1]) * Q.vectors[0][1] + (c[2] - mu3[2]) * Q.vectors[0][2], (c[0] - mu3[0]) * Q.vectors[1][0] + (c[1] - mu3[1]) * Q.vectors[1][1] + (c[2] - mu3[2]) * Q.vectors[1][2] + 0.6, nm, { color: 팔레트[gi], bold: true, size: 13 }); });
    };
    그리기2d(); gb.redraw(); gs.redraw();
  },
};
