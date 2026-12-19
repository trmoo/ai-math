/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 3단원 공용 그림 도우미 — plot 위에 노드(원)와 간선(선·화살표)을 그린다.
import { 색 } from '../../lib/plot.js';

export const 글자 = (i) => String.fromCharCode(65 + i);

/**
 * 그래프 그리기. opt: { directed, r(i)=반지름px, fill(i)=색, label(i), outline(i), edgeColor(k), edgeWidth(k), dim }
 * nodes: [{x,y}], edges: [[i,j]]
 */
export function drawGraph(g, nodes, edges, opt = {}) {
  const px = (x) => g.X(x), py = (y) => g.Y(y), R = opt.r || (() => 20);
  const 둘 = new Set(edges.map(([a, c]) => a + ',' + c));
  edges.forEach(([a, c], k) => {
    if (a === c) { const n = nodes[a], rr = R(a); g.ctx.save(); g.ctx.strokeStyle = opt.edgeColor ? opt.edgeColor(k) : '#9a93b5'; g.ctx.lineWidth = opt.edgeWidth ? opt.edgeWidth(k) : 2.5; g.ctx.beginPath(); g.ctx.arc(px(n.x) + rr * 0.9, py(n.y) - rr * 0.9, rr * 0.7, 0, Math.PI * 2); g.ctx.stroke(); g.ctx.restore(); return; }
    let x1 = px(nodes[a].x), y1 = py(nodes[a].y), x2 = px(nodes[c].x), y2 = py(nodes[c].y);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const 반대있음 = opt.directed && 둘.has(c + ',' + a), off = 반대있음 ? 7 : 0;
    x1 += -uy * off; y1 += ux * off; x2 += -uy * off; y2 += ux * off;
    const s = { color: opt.edgeColor ? opt.edgeColor(k) : '#9a93b5', width: opt.edgeWidth ? opt.edgeWidth(k) : 2.5 };
    const sx = x1 + ux * R(a), sy = y1 + uy * R(a), ex = x2 - ux * (R(c) + (opt.directed ? 3 : 0)), ey = y2 - uy * (R(c) + (opt.directed ? 3 : 0));
    const [X1, Y1, X2, Y2] = [g.invX(sx), g.invY(sy), g.invX(ex), g.invY(ey)];
    if (opt.directed) g.arrow(X1, Y1, X2, Y2, s); else g.seg(X1, Y1, X2, Y2, s);
  });
  nodes.forEach((n, i) => {
    g.points([{ x: n.x, y: n.y, color: opt.fill ? opt.fill(i) : 색.sky, r: R(i) }]);
    if (opt.outline && opt.outline(i)) g.ctx.save(), (g.ctx.strokeStyle = opt.outline(i), g.ctx.lineWidth = 4, g.ctx.beginPath(), g.ctx.arc(px(n.x), py(n.y), R(i) + 3, 0, Math.PI * 2), g.ctx.stroke(), g.ctx.restore());
    g.text(n.x, n.y, opt.label ? opt.label(i) : 글자(i), { bold: true, size: Math.max(12, Math.min(18, R(i) * 0.8)), color: opt.labelColor ? opt.labelColor(i) : '#fff' });
  });
}
/** 눌러서 가까운 노드 찾기(반지름 픽셀) */
export const 노드찾기 = (g, nodes, x, y, px = 26) => g.nearest(nodes, x, y, px);
