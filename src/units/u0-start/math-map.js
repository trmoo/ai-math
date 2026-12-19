/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 0-2 수학이 AI 에 기여한 점 — AI 가 한 번 일할 때 어떤 수학이 차례로 쓰이는지 단계를 눌러 본다.
import { h, p, b, em, say, card, quiz, fill, note, tex } from '../../lib/ui.js';

const 단계 = [
  { emoji: '📥', name: '데이터 모으기', math: '확률 · 통계', unit: 'u1', color: '#4ea8de',
    what: '데이터는 늘 들쭉날쭉해요. 「평균은 얼마? 얼마나 퍼져 있나? 어떤 분포를 따르나?」를 묻는 것이 확률·통계예요.',
    ex: '키 데이터는 정규 분포, 하루 방문자 수는 포아송 분포를 닮는 경우가 많아요.', tex: String.raw`\mu,\ \sigma,\ P(X \le x)` },
  { emoji: '🔢', name: '숫자로 바꾸기', math: '벡터 · 행렬(선형대수)', unit: 'u7', color: '#6a4c93',
    what: '사진은 픽셀 숫자의 표(행렬), 문장은 낱말 숫자의 줄(벡터)이 돼요. 컴퓨터는 숫자만 계산할 수 있으니까요.',
    ex: '28×28 흑백 사진 = 숫자 784개짜리 벡터.', tex: String.raw`\mathbf{x} \in \mathbb{R}^{784}` },
  { emoji: '⚙️', name: '모델(함수) 고르기', math: '함수 · 그래프', unit: 'u2', color: '#2ec4a0',
    what: '입력 → 출력을 이어 줄 함수의 「모양」을 정해요. 직선? 곡선? 여러 층을 쌓은 신경망?',
    ex: '신경망 = 「행렬 곱 → 꺾기(활성화 함수)」를 여러 번 반복한 함수.', tex: String.raw`\hat y = f(\mathbf{x};\ \theta)` },
  { emoji: '⛰️', name: '학습(최적화)', math: '미분 · 최적화', unit: 'u5', color: '#ff6f91',
    what: '손실을 가장 작게 만드는 매개변수를 찾아요. 미분이 「어느 쪽이 내리막인지」 알려 줘요.',
    ex: '경사 하강법: 매개변수 ← 매개변수 − (학습률)×(기울기)', tex: String.raw`\theta \leftarrow \theta - \eta\, \nabla L(\theta)` },
  { emoji: '✅', name: '평가하기', math: '확률 · 통계', unit: 'u2', color: '#f6bd16',
    what: '처음 보는 데이터에서도 잘 맞히는지 확인해요. 정확도·정밀도·재현율 같은 지표를 써요.',
    ex: '병 진단 AI 는 「놓치지 않기(재현율)」가 특히 중요해요.', tex: String.raw`\text{재현율} = \frac{TP}{TP+FN}` },
  { emoji: '🕸️', name: '관계 · 연결 다루기', math: '그래프 이론', unit: 'u3', color: '#8b7cf6',
    what: '친구 관계, 웹 링크, 지하철 노선처럼 「연결」이 중요한 데이터는 점과 선(그래프)으로 표현해요.',
    ex: '구글 검색의 시작 — 페이지랭크.', tex: String.raw`PR(A) = \tfrac{1-d}{N} + d \sum \tfrac{PR(B)}{L(B)}` },
];

export default {
  id: 'math-map', title: '수학이 AI에 기여한 점', emoji: '🗺️',
  summary: 'AI 가 한 번 일할 때 차례로 쓰이는 수학 — 단계를 눌러 보세요.',
  render(root) {
    const 자세히 = h('div');
    let 고른 = 0;
    const 단추들 = 단계.map((s, i) => h('button', { type: 'button', class: 'pipe-step', style: { '--c': s.color }, onClick: () => { 고른 = i; 그리기(); } },
      h('span', { class: 'pipe-emoji' }, s.emoji), h('span', { class: 'pipe-name' }, s.name), h('span', { class: 'pipe-math' }, s.math)));
    function 그리기() {
      단추들.forEach((x, i) => x.classList.toggle('on', i === 고른));
      const s = 단계[고른];
      fill(자세히, h('div', { class: 'pipe-detail', style: { '--c': s.color } },
        h('h4', {}, `${s.emoji} ${s.name} — `, h('span', { style: { color: s.color } }, s.math)),
        p(s.what), p('🧩 예: ', s.ex), h('div', { class: 'tex-block' }, tex(s.tex, true)),
        h('a', { class: 'btn btn-ghost', href: `#${s.unit}/` }, '이 수학 배우러 가기 →')));
    }
    그리기();
    root.append(
      say(p('AI 가 「똑똑해」 보이는 건 사실 ', em('수학 여러 가지가 협동'), '하기 때문이에요. 확률은 「불확실함」을, 선형대수는 「많은 숫자를 한꺼번에」를, 미분은 「더 나아지는 방향」을, 그래프 이론은 「연결」을 다뤄요.')),
      card({ title: 'AI 가 일하는 순서와 쓰이는 수학', emoji: '🔗', tag: '눌러 보기' },
        h('div', { class: 'pipe' }, 단추들), 자세히),
      card({ title: '수학이 AI 에 준 결정적인 선물 다섯', emoji: '🎁' },
        h('div', { class: 'cols' },
          note('idea', p(b('불확실함을 숫자로'), ' — 「아마 고양이일 거야」를 「고양이일 확률 0.92」로 말할 수 있게 해 준 건 확률론이에요.')),
          note('idea', p(b('한꺼번에 계산'), ' — 사진 수천 장의 수백만 숫자를 행렬 곱 한 번으로 처리해요. 그래픽 카드(GPU)가 행렬 곱에 특히 빨라요.')),
          note('idea', p(b('스스로 나아지기'), ' — 미분(기울기)이 있어 매개변수 수십억 개도 「조금씩 덜 틀리는 쪽」으로 고칠 수 있어요.')),
          note('idea', p(b('핵심만 남기기'), ' — 특이값 분해·주성분 분석은 데이터에서 중요한 방향만 골라 크기를 줄여요.')),
          note('idea', p(b('한계를 알기'), ' — 「어떤 문제는 아무리 빨라도 오래 걸린다」(복잡도), 「모든 문제에 최고인 방법은 없다」(공짜 점심 없음) 같은 사실도 수학이 증명했어요.')))),
      quiz('u0-map', [
        { q: '「어느 쪽으로 매개변수를 바꿔야 손실이 줄어드는가」를 알려 주는 수학은?', options: ['미분(기울기)', '소인수분해', '합동 조건', '삼각비'], answer: 0, explain: '기울기의 반대 방향이 내리막이에요 → 경사 하강법.' },
        { q: '흑백 사진 한 장을 AI 에 넣을 때 보통 어떤 꼴로 바꿀까?', options: ['숫자들의 행렬(또는 벡터)', '한 개의 숫자', '문장', '그래프의 꼭짓점 하나'], answer: 0, explain: '픽셀마다 밝기 숫자가 있으니 표(행렬)가 돼요.' },
        { q: '웹 페이지끼리의 링크 관계를 다루기에 알맞은 수학은?', options: ['그래프 이론', '정규 분포', '소프트맥스', '합성곱'], answer: 0, explain: '페이지 = 점(노드), 링크 = 선(엣지).' },
      ]),
    );
  },
};
