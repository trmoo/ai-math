/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 2차원 그래프 그리기 — 캔버스 위에 좌표축·선·점·막대·히트맵을 그린다. 바깥 라이브러리를 쓰지 않는다.
//
// 쓰는 법:
//   const g = plot(부모요소, { height: 320, xmin: -3, xmax: 3, ymin: 0, ymax: 1, xlabel: 'x', ylabel: 'y' });
//   g.render = () => { g.clear(); g.axes(); g.fn(x => x*x, { color: '#e76f51' }); g.points(점들); };
//   g.redraw();               // render 를 다시 부른다(창 크기가 바뀌면 저절로 부른다)
//   g.onPointer({ down(x, y, e) {}, move(x, y, e, 누르는중) {}, up(x, y) {} });   // 데이터 좌표로 알려 준다
import { h } from './ui.js';
import { onResize } from './life.js';

export const 색 = {
  ink: '#3a3550', grid: '#ece6f5', axis: '#b7aecb',
  pink: '#ff6f91', coral: '#ff8a5c', lemon: '#f6bd16', mint: '#2ec4a0', sky: '#4ea8de', lilac: '#8b7cf6', grape: '#6a4c93', gray: '#9a93ad',
};
/** 범주 색(차례대로) */
export const 팔레트 = ['#4ea8de', '#ff6f91', '#2ec4a0', '#f6bd16', '#8b7cf6', '#ff8a5c', '#6a4c93', '#3bb4c1'];

export function plot(parent, opt = {}) {
  const o = { height: 320, xmin: 0, xmax: 1, ymin: 0, ymax: 1, pad: { l: 46, r: 14, t: 14, b: 36 }, xlabel: '', ylabel: '', equal: false, ...opt };
  const cv = h('canvas', { class: 'plot-canvas' });
  const box = h('div', { class: 'plot', style: { height: o.height + 'px' } }, cv);
  parent.append(box);
  const ctx = cv.getContext('2d');
  const g = { canvas: cv, ctx, box, o, W: 0, H: 0, render: null };

  function 크기맞춤() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = box.clientWidth || 400, H = box.clientHeight || o.height;
    if (W === g.W && H === g.H) return false;
    g.W = W; g.H = H;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (o.equal) 같은비율();
    return true;
  }
  // 가로세로 같은 축척 — 원이 원으로 보이게(행렬 변환·벡터 그림에 쓴다)
  function 같은비율() {
    const pw = g.W - o.pad.l - o.pad.r, ph = g.H - o.pad.t - o.pad.b;
    const cx = (o.xmin0 + o.xmax0) / 2, cy = (o.ymin0 + o.ymax0) / 2;
    const s = Math.max((o.xmax0 - o.xmin0) / pw, (o.ymax0 - o.ymin0) / ph);
    o.xmin = cx - (s * pw) / 2; o.xmax = cx + (s * pw) / 2; o.ymin = cy - (s * ph) / 2; o.ymax = cy + (s * ph) / 2;
  }
  o.xmin0 = o.xmin; o.xmax0 = o.xmax; o.ymin0 = o.ymin; o.ymax0 = o.ymax;

  g.X = (x) => o.pad.l + ((x - o.xmin) / (o.xmax - o.xmin)) * (g.W - o.pad.l - o.pad.r);
  g.Y = (y) => g.H - o.pad.b - ((y - o.ymin) / (o.ymax - o.ymin)) * (g.H - o.pad.t - o.pad.b);
  g.invX = (px) => o.xmin + ((px - o.pad.l) / (g.W - o.pad.l - o.pad.r)) * (o.xmax - o.xmin);
  g.invY = (py) => o.ymin + ((g.H - o.pad.b - py) / (g.H - o.pad.t - o.pad.b)) * (o.ymax - o.ymin);
  /** 범위 바꾸기 — setRange({ xmin, xmax, ymin, ymax }) */
  g.setRange = (r) => { Object.assign(o, r); o.xmin0 = o.xmin; o.xmax0 = o.xmax; o.ymin0 = o.ymin; o.ymax0 = o.ymax; if (o.equal) 같은비율(); };

  g.clear = (bg = '#fffdf8') => { ctx.fillStyle = bg; ctx.fillRect(0, 0, g.W, g.H); };

  /** 눈금 간격 고르기(1·2·5 단위) */
  function 눈금(a, b, 개수 = 6) {
    const 날 = (b - a) / 개수, 십 = 10 ** Math.floor(Math.log10(날));
    const 단위 = [1, 2, 5, 10].map((m) => m * 십).find((s) => s >= 날) || 십 * 10;
    const out = [];
    for (let v = Math.ceil(a / 단위) * 단위; v <= b + 단위 * 1e-6; v += 단위) out.push(Math.abs(v) < 단위 * 1e-9 ? 0 : v);
    return out;
  }
  const 눈금글 = (v) => { const r = Math.round(v * 1000) / 1000; return String(r).replace('-', '−'); };

  /** 좌표축과 격자. axes({ grid: true, xticks: true, yticks: true, xfmt, yfmt }) */
  g.axes = (a = {}) => {
    const { grid = true, xticks = true, yticks = true, xfmt = 눈금글, yfmt = 눈금글 } = a;
    ctx.save();
    ctx.font = '12px Pretendard Variable, Pretendard, sans-serif';
    const xs = 눈금(o.xmin, o.xmax, Math.max(3, Math.round(g.W / 90)));
    const ys = 눈금(o.ymin, o.ymax, Math.max(3, Math.round(g.H / 60)));
    if (grid) {
      ctx.strokeStyle = 색.grid; ctx.lineWidth = 1;
      for (const x of xs) { ctx.beginPath(); ctx.moveTo(g.X(x), o.pad.t); ctx.lineTo(g.X(x), g.H - o.pad.b); ctx.stroke(); }
      for (const y of ys) { ctx.beginPath(); ctx.moveTo(o.pad.l, g.Y(y)); ctx.lineTo(g.W - o.pad.r, g.Y(y)); ctx.stroke(); }
    }
    ctx.strokeStyle = 색.axis; ctx.lineWidth = 1.5;
    const x0 = o.xmin <= 0 && o.xmax >= 0 ? g.X(0) : o.pad.l;
    const y0 = o.ymin <= 0 && o.ymax >= 0 ? g.Y(0) : g.H - o.pad.b;
    ctx.beginPath(); ctx.moveTo(o.pad.l, y0); ctx.lineTo(g.W - o.pad.r, y0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, o.pad.t); ctx.lineTo(x0, g.H - o.pad.b); ctx.stroke();
    ctx.fillStyle = '#7c7491';
    if (xticks) { ctx.textAlign = 'center'; ctx.textBaseline = 'top'; for (const x of xs) ctx.fillText(xfmt(x), g.X(x), g.H - o.pad.b + 5); }
    if (yticks) { ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; for (const y of ys) ctx.fillText(yfmt(y), o.pad.l - 6, g.Y(y)); }
    ctx.font = 'bold 13px Pretendard Variable, Pretendard, sans-serif'; ctx.fillStyle = 색.ink;
    if (o.xlabel) { ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(o.xlabel, g.W - o.pad.r, g.H - o.pad.b - 4); }
    if (o.ylabel) { ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(o.ylabel, o.pad.l + 6, o.pad.t + 2); }
    ctx.restore();
  };

  /** 꺾은선. line(xs, ys, { color, width, dash, alpha }) */
  g.line = (xs, ys, s = {}) => {
    ctx.save(); 붓(s); ctx.beginPath();
    let 시작 = true;
    for (let i = 0; i < xs.length; i++) {
      if (!isFinite(ys[i])) { 시작 = true; continue; }
      const X = g.X(xs[i]), Y = g.Y(ys[i]);
      if (시작) { ctx.moveTo(X, Y); 시작 = false; } else ctx.lineTo(X, Y);
    }
    ctx.stroke(); ctx.restore();
  };
  /** 함수 그래프. fn(x => …, { color, width, n: 표본 수, from, to }) */
  g.fn = (f, s = {}) => {
    const n = s.n || Math.max(100, Math.round(g.W)), a = s.from ?? o.xmin, b = s.to ?? o.xmax;
    const xs = [], ys = [];
    for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; xs.push(x); const y = f(x); ys.push(Math.abs(y) > 1e6 ? NaN : y); }
    g.line(xs, ys, s);
  };
  /** 함수 아래 넓이 칠하기. area(f, from, to, { color, alpha }) */
  g.area = (f, a, b2, s = {}) => {
    ctx.save(); ctx.fillStyle = s.color || 색.sky; ctx.globalAlpha = s.alpha ?? 0.25;
    const n = 200, base = s.base ?? 0; ctx.beginPath(); ctx.moveTo(g.X(a), g.Y(base));
    for (let i = 0; i <= n; i++) { const x = a + ((b2 - a) * i) / n; ctx.lineTo(g.X(x), g.Y(f(x))); }
    ctx.lineTo(g.X(b2), g.Y(base)); ctx.closePath(); ctx.fill(); ctx.restore();
  };
  /** 점들. points([[x,y],…] 또는 [{x,y,color}], { color, r, stroke }) */
  g.points = (pts, s = {}) => {
    ctx.save();
    for (const pt of pts) {
      const x = Array.isArray(pt) ? pt[0] : pt.x, y = Array.isArray(pt) ? pt[1] : pt.y;
      ctx.beginPath(); ctx.arc(g.X(x), g.Y(y), pt.r || s.r || 5, 0, Math.PI * 2);
      ctx.globalAlpha = s.alpha ?? 1;
      ctx.fillStyle = pt.color || s.color || 색.sky; ctx.fill();
      if (s.stroke !== false) { ctx.globalAlpha = 1; ctx.lineWidth = s.strokeWidth || 1.5; ctx.strokeStyle = s.stroke || '#fff'; ctx.stroke(); }
    }
    ctx.restore();
  };
  /** 막대. bars(xs, heights, 폭, { color, colors, alpha, stroke }) — xs 는 막대 가운데 */
  g.bars = (xs, hs, w, s = {}) => {
    ctx.save();
    xs.forEach((x, i) => {
      const y0 = g.Y(s.base ?? 0), y1 = g.Y(hs[i]);
      ctx.fillStyle = (s.colors && s.colors[i]) || s.color || 색.sky; ctx.globalAlpha = s.alpha ?? 0.85;
      const a1 = g.X(x - w / 2), a2 = g.X(x + w / 2), L = Math.min(a1, a2), R = Math.max(a1, a2);
      const 폭 = Math.max(0.5, R - L - 2);                     // 막대가 아주 좁거나 음수 폭이면 반지름이 음수가 되어 캔버스가 오류를 낸다
      둥근네모(L + 1, Math.min(y0, y1), 폭, Math.abs(y0 - y1), Math.max(0, Math.min(6, 폭 / 4)));
      ctx.fill();
      if (s.stroke) { ctx.globalAlpha = 1; ctx.strokeStyle = s.stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
    });
    ctx.restore();
  };
  /** 선분. seg(x1,y1,x2,y2, { color, width, dash }) */
  g.seg = (x1, y1, x2, y2, s = {}) => { ctx.save(); 붓(s); ctx.beginPath(); ctx.moveTo(g.X(x1), g.Y(y1)); ctx.lineTo(g.X(x2), g.Y(y2)); ctx.stroke(); ctx.restore(); };
  /** 화살표. arrow(x1,y1,x2,y2, { color, width, head }) */
  g.arrow = (x1, y1, x2, y2, s = {}) => {
    const X1 = g.X(x1), Y1 = g.Y(y1), X2 = g.X(x2), Y2 = g.Y(y2), hd = s.head || 11;
    const a = Math.atan2(Y2 - Y1, X2 - X1);
    ctx.save(); 붓({ width: 3, ...s }); ctx.beginPath(); ctx.moveTo(X1, Y1); ctx.lineTo(X2 - Math.cos(a) * hd * 0.6, Y2 - Math.sin(a) * hd * 0.6); ctx.stroke();
    ctx.fillStyle = s.color || 색.ink; ctx.beginPath(); ctx.moveTo(X2, Y2);
    ctx.lineTo(X2 - hd * Math.cos(a - 0.4), Y2 - hd * Math.sin(a - 0.4)); ctx.lineTo(X2 - hd * Math.cos(a + 0.4), Y2 - hd * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill(); ctx.restore();
  };
  /** 데이터 좌표 사각형. rect(x, y, w, h, { fill, stroke, alpha }) — (x,y) 는 왼쪽 아래 */
  g.rect = (x, y, w, hh, s = {}) => {
    ctx.save(); ctx.globalAlpha = s.alpha ?? 1;
    const L = g.X(x), T = g.Y(y + hh), W = g.X(x + w) - L, H = g.Y(y) - T;
    if (s.fill) { ctx.fillStyle = s.fill; ctx.fillRect(L, T, W, H); }
    if (s.stroke) { ctx.globalAlpha = 1; ctx.strokeStyle = s.stroke; ctx.lineWidth = s.width || 1.5; ctx.strokeRect(L, T, W, H); }
    ctx.restore();
  };
  /** 다각형. poly([[x,y],…], { fill, stroke, alpha }) */
  g.poly = (pts, s = {}) => {
    ctx.save(); ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(g.X(x), g.Y(y)) : ctx.moveTo(g.X(x), g.Y(y)))); ctx.closePath();
    if (s.fill) { ctx.globalAlpha = s.alpha ?? 0.3; ctx.fillStyle = s.fill; ctx.fill(); }
    if (s.stroke) { ctx.globalAlpha = 1; 붓({ color: s.stroke, width: s.width || 2, dash: s.dash }); ctx.stroke(); }
    ctx.restore();
  };
  /** 글자. text(x, y, '글', { color, size, align, base, bold, px: 화면 좌표로 줄 때 true }) */
  g.text = (x, y, str, s = {}) => {
    ctx.save();
    ctx.font = `${s.bold ? 'bold ' : ''}${s.size || 13}px Pretendard Variable, Pretendard, sans-serif`;
    ctx.fillStyle = s.color || 색.ink; ctx.textAlign = s.align || 'center'; ctx.textBaseline = s.base || 'middle';
    const X = s.px ? x : g.X(x), Y = s.px ? y : g.Y(y);
    if (s.bg) { const w = ctx.measureText(str).width + 8; ctx.fillStyle = s.bg; const L = s.align === 'left' ? X - 4 : s.align === 'right' ? X - w + 4 : X - w / 2; ctx.fillRect(L, Y - (s.size || 13) / 2 - 3, w, (s.size || 13) + 6); ctx.fillStyle = s.color || 색.ink; }
    ctx.fillText(str, X, Y); ctx.restore();
  };
  /**
   * 히트맵(행렬을 색 칸으로). heat(M, { x0, y0, x1, y1, map: v => 'rgb(...)' })
   * M[0] 이 맨 위 줄. 기본 범위는 그래프 전체.
   */
  g.heat = (M, s = {}) => {
    const r = M.length, c = M[0].length;
    const x0 = s.x0 ?? o.xmin, x1 = s.x1 ?? o.xmax, y0 = s.y0 ?? o.ymin, y1 = s.y1 ?? o.ymax;
    const map = s.map || grayMap(0, 1);
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
      const L = g.X(x0 + ((x1 - x0) * j) / c), R = g.X(x0 + ((x1 - x0) * (j + 1)) / c);
      const T = g.Y(y1 - ((y1 - y0) * i) / r), B = g.Y(y1 - ((y1 - y0) * (i + 1)) / r);
      ctx.fillStyle = map(M[i][j]); ctx.fillRect(L, T, R - L + 0.6, B - T + 0.6);
    }
  };
  /** 원(데이터 좌표 반지름은 x 축 기준). circle(x, y, r, { fill, stroke, alpha }) */
  g.circle = (x, y, rr, s = {}) => {
    ctx.save(); ctx.beginPath(); ctx.arc(g.X(x), g.Y(y), Math.abs(g.X(x + rr) - g.X(x)), 0, Math.PI * 2);
    if (s.fill) { ctx.globalAlpha = s.alpha ?? 0.3; ctx.fillStyle = s.fill; ctx.fill(); }
    if (s.stroke) { ctx.globalAlpha = 1; 붓({ color: s.stroke, width: s.width || 2, dash: s.dash }); ctx.stroke(); }
    ctx.restore();
  };

  function 붓(s) {
    ctx.strokeStyle = s.color || 색.ink; ctx.lineWidth = s.width || 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalAlpha = s.alpha ?? 1; ctx.setLineDash(s.dash || []);
  }
  function 둥근네모(x, y, w, hh, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r);
    ctx.lineTo(x, y + hh); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    if (hh < r * 2) { ctx.beginPath(); ctx.rect(x, y, w, hh); }
  }

  g.redraw = () => { 크기맞춤(); if (g.render) g.render(); };

  /** 마우스·손가락 — 데이터 좌표로 알려 준다. 눌러 끄는 동안 move 의 넷째 값이 true */
  g.onPointer = (hd) => {
    let 누름 = false;
    const 좌표 = (e) => { const r = cv.getBoundingClientRect(); return [g.invX(e.clientX - r.left), g.invY(e.clientY - r.top)]; };
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => { 누름 = true; cv.setPointerCapture(e.pointerId); const [x, y] = 좌표(e); hd.down && hd.down(x, y, e); });
    cv.addEventListener('pointermove', (e) => { const [x, y] = 좌표(e); hd.move && hd.move(x, y, e, 누름); });
    const 끝 = (e) => { if (!누름) return; 누름 = false; const [x, y] = 좌표(e); hd.up && hd.up(x, y, e); };
    cv.addEventListener('pointerup', 끝); cv.addEventListener('pointercancel', 끝);
  };
  /** 화면 거리(픽셀)로 가장 가까운 점 찾기. nearest(pts, x, y, 최대픽셀) → 번호 또는 -1 */
  g.nearest = (pts, x, y, maxPx = 18) => {
    let best = -1, bd = maxPx * maxPx;
    pts.forEach((pt, i) => {
      const px = Array.isArray(pt) ? pt[0] : pt.x, py = Array.isArray(pt) ? pt[1] : pt.y;
      const d = (g.X(px) - g.X(x)) ** 2 + (g.Y(py) - g.Y(y)) ** 2;
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };

  onResize(box, () => { if (크기맞춤() && g.render) g.render(); });
  requestAnimationFrame(() => g.redraw());
  return g;
}

/** 흑백 색 지도 lo→검정, hi→흰색 */
export function grayMap(lo, hi) {
  return (v) => { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1))); const c = Math.round(t * 255); return `rgb(${c},${c},${c})`; };
}
/** 두 색 사이 색 지도. colorMap(lo, hi, '#fff', '#4ea8de') */
export function colorMap(lo, hi, c0 = '#ffffff', c1 = '#4ea8de') {
  const a = hex(c0), z = hex(c1);
  return (v) => { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1))); return `rgb(${a.map((x, i) => Math.round(x + (z[i] - x) * t)).join(',')})`; };
}
/** 음수는 분홍, 양수는 파랑, 0 은 흰색 */
export function divergingMap(m) {
  const 음 = colorMap(0, 1, '#ffffff', '#ff6f91'), 양 = colorMap(0, 1, '#ffffff', '#4ea8de');
  return (v) => (v < 0 ? 음(-v / m) : 양(v / m));
}
function hex(c) { const s = c.replace('#', ''); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)); }
