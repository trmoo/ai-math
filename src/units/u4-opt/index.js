/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 최적화와 운용 과학 — 레슨 목록(차례대로)
import bigO from './big-o.js';
import lp from './lp.js';
import convex from './convex.js';
import shortestPath from './shortest-path.js';
import tsp from './tsp.js';
export default {
  id: "u4", title: "최적화와 운용 과학", emoji: "🧭", color: "#f6bd16", book: "10장 운용 과학",
  desc: "복잡도와 빅오, 선형 계획법, 볼록·비볼록 풍경과 공짜 점심은 없다, 다익스트라 최단 경로, 외판원 문제와 어림 방법.",
  lessons: [bigO, lp, convex, shortestPath, tsp],
};
