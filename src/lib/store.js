/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 학습 기록 — 어떤 단원을 봤는지, 확인 문제를 맞혔는지만 이 브라우저(localStorage)에 남긴다.
// 이름·학번 같은 개인정보는 받지도 저장하지도 않는다.
const 열쇠 = 'ai-math:v1';

function 읽기() {
  try { return JSON.parse(localStorage.getItem(열쇠)) || { seen: {}, quiz: {} }; } catch { return { seen: {}, quiz: {} }; }
}
function 쓰기(d) { try { localStorage.setItem(열쇠, JSON.stringify(d)); } catch { /* 저장 못 해도 앱은 돈다 */ } }

export function markSeen(id) { const d = 읽기(); d.seen[id] = 1; 쓰기(d); }
export function isSeen(id) { return !!읽기().seen[id]; }
export function markQuiz(id, ok) { const d = 읽기(); if (ok) d.quiz[id] = 1; 쓰기(d); }
export function quizDone(id) { return !!읽기().quiz[id]; }
export function quizCount() { return Object.keys(읽기().quiz).length; }
export function clearAll() { try { localStorage.removeItem(열쇠); } catch { /* 무시 */ } }
