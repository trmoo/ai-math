/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 4단원 공용 작은 부품 — 조작판 묶음, 표.
import { h } from '../../lib/ui.js';

/** 조작판 안에 슬라이더·단추를 세로로 쌓는다 */
export const 조작판 = (...kids) => h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, ...kids);

/** 단추 묶음(가로로 줄 바꿈) */
export const 단추줄 = (...kids) => h('div', { class: 'btn-row' }, ...kids);

/** 표 — 표(['머리1','머리2'], [[칸, 칸], …], { rowStyle: (i) => ({…}) }) 칸은 글자 또는 요소 */
export function 표(헤더, 행들, opt = {}) {
  const 칸 = { padding: '6px 10px', borderBottom: '1px solid #eee5f6', textAlign: 'center' };
  return h('div', { style: { overflowX: 'auto' } },
    h('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '.92rem', background: '#fff', borderRadius: '12px' } },
      h('thead', {}, h('tr', {}, 헤더.map((t) => h('th', { style: { ...칸, background: '#f3effa', color: '#6a4c93' } }, t)))),
      h('tbody', {}, 행들.map((r, i) => h('tr', { style: opt.rowStyle ? opt.rowStyle(i) : null }, r.map((c) => h('td', { style: 칸 }, c)))))));
}

/** 색 점 + 이름 칩 (그래프 범례) */
export function 범례(항목들) {
  return h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px 14px', fontSize: '.88rem', fontWeight: '700' } },
    항목들.map(([이름, 색]) => h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px' } },
      h('span', { style: { width: '14px', height: '14px', borderRadius: '50%', background: 색, display: 'inline-block' } }), 이름)));
}
