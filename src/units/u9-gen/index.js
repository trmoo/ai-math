/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 생성 모델 — 레슨 목록(차례대로)
import whyGenerative from './why-generative.js';
import mle from './mle.js';
import languageModel from './language-model.js';
import markov from './markov.js';
import vaeFlow from './vae-flow.js';
import gan from './gan.js';
import diffusion from './diffusion.js';

export default {
  id: "u9", title: "생성 모델", emoji: "🎨", color: "#f28f3b", book: "8장 확률적 생성 모델",
  desc: "정답 하나를 맞히는 AI 에서 「분포를 배워 새 데이터를 만드는」 AI 로! 최대 가능도, 언어 모델, 마르코프 체인, 변수 변환·VAE, GAN, 확산 모델을 직접 만져 봐요.",
  lessons: [whyGenerative, mle, languageModel, markov, vaeFlow, gan, diffusion],
};
