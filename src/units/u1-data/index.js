/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 1단원 데이터와 확률 — 레슨 목록(차례대로)
import galton from './galton.js';
import linearNonlinear from './linear-nonlinear.js';
import discreteContinuous from './discrete-continuous.js';
import normal from './normal.js';
import joint from './joint.js';
import zoo from './zoo.js';
import abTest from './ab-test.js';
export default {
  id: 'u1', title: '데이터와 확률', emoji: '📊', color: '#4ea8de', book: '2장 데이터, 데이터, 또 데이터',
  desc: '실제·시뮬레이션 데이터, 선형·비선형 모델, 이산·연속, 정규 분포, 3D 확률의 산, A/B 테스트.',
  lessons: [galton, linearNonlinear, discreteContinuous, normal, joint, zoo, abTest],
};
