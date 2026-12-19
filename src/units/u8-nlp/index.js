/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 언어와 시계열 — 레슨 목록(차례대로)
import zipf from './zipf.js';
import vectors from './vectors.js';
import embedding from './embedding.js';
import attention from './attention.js';
import timeseries from './timeseries.js';
import finance from './finance.js';
export default {
  id: "u8", title: "언어와 시계열", emoji: "💬", color: "#e76fbf", book: "7장 자연어 처리와 금융 인공지능",
  desc: "낱말 세기와 지프의 법칙, BoW·TF-IDF·코사인, 단어 임베딩, 어텐션, 시계열(합성곱·RNN), 금융 시뮬레이션.",
  lessons: [zipf, vectors, embedding, attention, timeseries, finance],
};
