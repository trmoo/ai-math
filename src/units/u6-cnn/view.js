/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 픽셀 격자 그림판 — 행렬을 칸 그림(이미지)으로 그리고, 창(사각형)을 겹쳐 그리고, 마우스로 칠할 수 있다. (6·7단원 공용)
import { h } from '../../lib/ui.js';

const 밝기 = (rgb) => { const m = /rgb\((\d+),(\d+),(\d+)\)/.exec(rgb); return m ? (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) / 255 : 1; };

/**
 * const g = heatCanvas({ width: 360 });   // 화면에서 최대 너비(px)
 * g.draw(행렬, { map, pad: 0, rects: [{ i, j, h, w, color }], numbers: false, fmt, grid: true })
 *   - 행렬[0] 이 맨 위 줄. 값이 null 이면 아직 안 정해진 칸(빗금)
 *   - pad: 둘레에 덧붙이는 0 칸 수(패딩 그림)
 *   - rects: 이미지 칸 좌표(음수 가능)로 그리는 강조 사각형
 * g.onCell({ down(i, j, e), move(i, j, e, 누름), up(e) })   // 칸 번호로 알려 준다
 */
export function heatCanvas({ width = 360, label, minWidth = 140 } = {}) {
  const cv = h('canvas', { style: { width: '100%', maxWidth: width + 'px', display: 'block', touchAction: 'none', borderRadius: '10px', border: '2px solid #e7dff4', background: '#fffdf8', imageRendering: 'pixelated' } });
  const ctx = cv.getContext('2d');
  const 상태 = { rows: 1, cols: 1, pad: 0, cell: 10 };
  const 글자 = label ? h('div', { class: 'u6-cap', style: { fontSize: '13px', fontWeight: '700', color: '#6a4c93', textAlign: 'center', marginTop: '4px' } }, label) : null;
  const el = h('div', { style: { flex: '1 1 0', minWidth: minWidth + 'px' } }, cv, 글자);

  function draw(M, o = {}) {
    const { map = (v) => `rgb(${Math.round(255 * Math.max(0, Math.min(1, v)))},${Math.round(255 * Math.max(0, Math.min(1, v)))},${Math.round(255 * Math.max(0, Math.min(1, v)))})`, pad = 0, rects = [], numbers = false, fmt = (v) => String(Math.round(v * 100) / 100), grid = true } = o;
    const rows = M.length, cols = M[0].length, R = 560, cell = R / (cols + 2 * pad);
    Object.assign(상태, { rows, cols, pad, cell });
    cv.width = R; cv.height = Math.round(cell * (rows + 2 * pad));
    cv.style.aspectRatio = `${cv.width} / ${cv.height}`;
    ctx.fillStyle = '#efe9f7'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (pad) {                                    // 둘레의 0 칸 — 연한 빗금
      ctx.fillStyle = '#e2dbef'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = '#cfc5e3'; ctx.lineWidth = 1;
      for (let x = -cv.height; x < cv.width; x += 10) { ctx.beginPath(); ctx.moveTo(x, cv.height); ctx.lineTo(x + cv.height, 0); ctx.stroke(); }
    }
    const fs = Math.max(8, Math.min(20, cell * 0.36));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${fs}px Pretendard Variable, Pretendard, sans-serif`;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const v = M[i][j], x = (j + pad) * cell, y = (i + pad) * cell;
      if (v === null || v === undefined) { ctx.fillStyle = '#f1edf8'; ctx.fillRect(x, y, cell, cell); ctx.strokeStyle = '#d9d0ea'; ctx.beginPath(); ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y); ctx.stroke(); continue; }
      const c = map(v); ctx.fillStyle = c; ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
      if (numbers && cell >= 26) { ctx.fillStyle = 밝기(c) > 0.55 ? '#3a3550' : '#ffffff'; ctx.fillText(fmt(v), x + cell / 2, y + cell / 2); }
    }
    if (grid && cell >= 14) {
      ctx.strokeStyle = 'rgba(120,110,150,.25)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i <= rows; i++) { ctx.moveTo(pad * cell, (i + pad) * cell); ctx.lineTo((cols + pad) * cell, (i + pad) * cell); }
      for (let j = 0; j <= cols; j++) { ctx.moveTo((j + pad) * cell, pad * cell); ctx.lineTo((j + pad) * cell, (rows + pad) * cell); }
      ctx.stroke();
    }
    for (const r of rects) {
      ctx.strokeStyle = r.color || '#ff6f91'; ctx.lineWidth = r.width || 4;
      if (r.fill) { ctx.fillStyle = r.fill; ctx.fillRect((r.j + pad) * cell, (r.i + pad) * cell, r.w * cell, r.h * cell); }
      ctx.strokeRect((r.j + pad) * cell + 2, (r.i + pad) * cell + 2, r.w * cell - 4, r.h * cell - 4);
    }
  }
  function onCell(hd) {
    let 누름 = false;
    const 칸 = (e) => { const r = cv.getBoundingClientRect(), s = cv.width / r.width; return [Math.floor(((e.clientY - r.top) * s) / 상태.cell) - 상태.pad, Math.floor(((e.clientX - r.left) * s) / 상태.cell) - 상태.pad]; };
    cv.style.cursor = 'crosshair';
    cv.addEventListener('pointerdown', (e) => { 누름 = true; cv.setPointerCapture(e.pointerId); const [i, j] = 칸(e); hd.down && hd.down(i, j, e); });
    cv.addEventListener('pointermove', (e) => { const [i, j] = 칸(e); hd.move && hd.move(i, j, e, 누름); });
    const 끝 = (e) => { if (!누름) return; 누름 = false; hd.up && hd.up(e); };
    cv.addEventListener('pointerup', 끝); cv.addEventListener('pointercancel', 끝);
  }
  return { el, canvas: cv, draw, onCell };
}

/** 숫자 행렬을 작은 표로(강조 칸 색 지정 가능). matTable(M, { hi: (i,j) => '색' | null, fmt, size }) */
export function matTable(M, { hi, fmt = (v) => String(Math.round(v * 100) / 100), size = 15, color } = {}) {
  return h('table', { style: { borderCollapse: 'separate', borderSpacing: '3px', fontVariantNumeric: 'tabular-nums' } },
    M.map((row, i) => h('tr', {}, row.map((v, j) => {
      const c = hi ? hi(i, j) : null;
      return h('td', { style: { minWidth: '34px', textAlign: 'center', padding: '4px 6px', borderRadius: '8px', fontWeight: '700', fontSize: size + 'px', color: color || '#3a3550', background: c ? c : '#f6f2fb', border: c ? '2px solid rgba(0,0,0,.12)' : '2px solid transparent' } }, v === null ? '?' : fmt(v));
    }))));
}
