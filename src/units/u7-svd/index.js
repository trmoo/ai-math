/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 행렬과 특이값 분해 — 레슨 목록(차례대로)
import matrixTransform from './matrix-transform.js';
import matmul from './matmul.js';
import svd3d from './svd-3d.js';
import svdImage from './svd-image.js';
import pca from './pca.js';
import latent from './latent.js';
export default {
  id: "u7", title: "행렬과 특이값 분해", emoji: "🧊", color: "#6a4c93", book: "6장 특이값 분해",
  desc: "행렬이 공간을 바꾸는 모습에서 시작해, 돌리고–늘이고–돌리는 특이값 분해로 사진을 압축하고, 주성분 분석과 추천·잠재 의미 분석까지 만나 봐요.",
  lessons: [matrixTransform, matmul, svd3d, svdImage, pca, latent],
};
