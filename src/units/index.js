/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 단원 목록 — 차례는 「쉬운 것 → 어려운 것」. 원래 목차(책의 장)는 각 단원의 book 에 적어 둔다.
// 단원 0 시작 → 1 데이터와 확률 → 2 함수 맞추기 → 3 그래프 → 4 최적화·운용 과학
//        → 5 신경망 → 6 합성곱 → 7 행렬과 SVD → 8 언어와 시계열 → 9 생성 모델
import u0 from './u0-start/index.js';
import u1 from './u1-data/index.js';
import u2 from './u2-fit/index.js';
import u3 from './u3-graph/index.js';
import u4 from './u4-opt/index.js';
import u5 from './u5-nn/index.js';
import u6 from './u6-cnn/index.js';
import u7 from './u7-svd/index.js';
import u8 from './u8-nlp/index.js';
import u9 from './u9-gen/index.js';

export const UNITS = [u0, u1, u2, u3, u4, u5, u6, u7, u8, u9];

export function findLesson(uid, lid) {
  const unit = UNITS.find((u) => u.id === uid);
  if (!unit || !unit.lessons.length) return null;
  const lesson = unit.lessons.find((l) => l.id === lid) || unit.lessons[0];
  return { unit, lesson };
}

export function allLessons() {
  return UNITS.flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson })));
}
