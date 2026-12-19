/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 합성곱과 이미지 — 레슨 목록(차례대로)
import conv1d from './conv1d.js';
import conv2d from './conv2d.js';
import filters from './filters.js';
import pooling from './pooling.js';
import cnn from './cnn.js';
export default {
  id: "u6", title: "합성곱과 이미지", emoji: "🖼️", color: "#3bb4c1", book: "5장 합성곱 신경망과 컴퓨터 비전",
  desc: "신호를 훑는 창(1차원 합성곱)에서 사진 필터(2차원), 풀링, 그리고 이미지를 분류하는 합성곱 신경망까지 직접 만져 봐요.",
  lessons: [conv1d, conv2d, filters, pooling, cnn],
};
