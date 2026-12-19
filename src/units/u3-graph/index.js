/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 그래프와 네트워크 — 레슨 목록(차례대로)
import graphBasics from './graph-basics.js';
import pagerank from './pagerank.js';
import randomWalkMessage from './random-walk-message.js';
import bayesNet from './bayes-net.js';
import konigsberg from './konigsberg.js';

export default {
  id: "u3", title: "그래프와 네트워크", emoji: "🕸️", color: "#8b7cf6", book: "9장 그래프 모델",
  desc: "관계를 점과 선으로 그리는 그래프에서 출발해, 구글의 페이지랭크, 랜덤 워크와 그래프 신경망의 메시지 전달, 원인을 추리하는 베이즈 네트워크, 그리고 그래프 이론의 시작인 쾨니히스베르크 다리까지.",
  lessons: [graphBasics, pagerank, randomWalkMessage, bayesNet, konigsberg],
};
