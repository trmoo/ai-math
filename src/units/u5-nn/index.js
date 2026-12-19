/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 신경망과 경사 하강법 — 레슨 목록(차례대로)
import neuron from './neuron.js';
import forward from './forward.js';
import loss from './loss.js';
import gradientDescent from './gradient-descent.js';
import backprop from './backprop.js';
import playground from './playground.js';
import regularization from './regularization.js';
import featureImportance from './feature-importance.js';

export default {
  id: "u5", title: "신경망과 경사 하강법", emoji: "🧠", color: "#ff6f91", book: "4장 신경망을 위한 최적화",
  desc: "뉴런 하나에서 출발해 층을 쌓고, 손실을 재고, 경사 하강법과 역전파로 학습시켜 봐요. 놀이터에서 직접 설계하고 과적합·정규화·피처 중요도까지!",
  lessons: [neuron, forward, loss, gradientDescent, backprop, playground, regularization, featureImportance],
};
