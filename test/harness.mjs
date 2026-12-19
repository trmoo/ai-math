/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 아주 작은 시험 도구 — test(이름, 함수), near(실제, 기대, 허용오차), ok(조건, 설명)
export const 결과 = { 통과: 0, 실패: [] };
let 현재 = '';
export function test(name, fn) {
  현재 = name;
  try { fn(); 결과.통과++; } catch (e) { 결과.실패.push(`${name}: ${e.message}`); }
}
export function ok(cond, msg = '') { if (!cond) throw new Error(msg || '조건이 거짓'); }
export function near(a, b, tol = 1e-6, msg = '') { if (!(Math.abs(a - b) <= tol)) throw new Error(`${msg} 기대 ${b}, 실제 ${a}`); }
export { 현재 };
