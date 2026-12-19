/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 데이터에 함수 맞추기 — 레슨 목록(차례대로)
import regression from './regression.js';
import numericAnalytic from './numeric-analytic.js';
import logistic from './logistic.js';
import softmax from './softmax.js';
import classicMl from './classic-ml.js';
import metrics from './metrics.js';

export default {
  id: "u2", title: "데이터에 함수 맞추기", emoji: "📈", color: "#2ec4a0", book: "3장 데이터에 함수를 최적화시키는 방법",
  desc: "점들에 직선을 맞추는 선형 회귀에서 출발해, 공을 굴려 답을 찾는 경사하강법, 확률로 분류하는 로지스틱·소프트맥스, 트리와 앙상블, 그리고 모델을 공정하게 평가하는 방법까지.",
  lessons: [regression, numericAnalytic, logistic, softmax, classicMl, metrics],
};
