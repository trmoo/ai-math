/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 첫 화면 — 단원 열 개를 「섬 지도」로 보여 준다.
import { h, mascot } from './lib/ui.js';
import { isSeen, quizCount } from './lib/store.js';
import { UNITS, allLessons } from './units/index.js';

export function renderHome(root) {
  const 전체 = allLessons();
  const 본것 = 전체.filter((x) => isSeen(`${x.unit.id}/${x.lesson.id}`)).length;
  root.append(
    h('section', { class: 'hero' },
      h('div', { class: 'hero-blob', style: { width: '260px', height: '260px', right: '-60px', top: '-80px', background: '#ff6f91' } }),
      h('div', { class: 'hero-blob', style: { width: '160px', height: '160px', right: '160px', bottom: '-90px', background: '#4ea8de' } }),
      mascot(120),
      h('div', {},
        h('h1', {}, 'AI 속에 숨은 수학을', h('br'), '직접 움직여 봐요! 🎢'),
        h('p', {}, '확률·함수·미분·행렬·그래프 — 인공지능을 움직이는 수학을 슬라이더를 끌고, 점을 옮기고, 3D 로 돌려 보며 익혀요. ',
          '수식은 기호 하나하나에 색과 뜻을 붙여 「해부」해 드려요.'),
        h('p', {}, h('span', { class: 'chip' }, `📍 레슨 ${전체.length}개 중 ${본것}개 둘러봄`), ' ', h('span', { class: 'chip' }, `⭕ 맞힌 확인 문제 ${quizCount()}개`)))),
    h('div', { class: 'how' },
      h('div', { class: 'how-step' }, h('b', {}, '① 말풍선 읽기'), h('p', { class: 'muted' }, '매쓰봇이 오늘 배울 것을 짧게 알려 줘요.')),
      h('div', { class: 'how-step' }, h('b', {}, '② 실험실에서 만지기'), h('p', { class: 'muted' }, '값을 바꾸면 그래프·3D 그림이 바로 바뀌어요. 「왜 그럴까?」를 먼저 예상해 보세요.')),
      h('div', { class: 'how-step' }, h('b', {}, '③ 수식 해부하기'), h('p', { class: 'muted' }, '방금 본 현상을 수식으로 다시 읽어요. 기호마다 색이 같아요.')),
      h('div', { class: 'how-step' }, h('b', {}, '④ 확인 문제'), h('p', { class: 'muted' }, '눌러서 바로 채점! 틀려도 힌트가 나와요.'))),
    h('div', { class: 'map' }, UNITS.map((u, i) => h('div', { class: 'island', role: 'link', tabindex: 0, style: { '--uc': u.color, cursor: 'pointer' }, onClick: () => { location.hash = `${u.id}/${u.lessons[0]?.id || ''}`; } },
      h('div', { class: 'island-num' }, i),
      h('div', { class: 'island-emoji' }, u.emoji),
      h('div', { class: 'island-title' }, u.title),
      h('div', { class: 'island-book' }, '참고 목차: ', u.book),
      u.desc ? h('div', { class: 'island-desc' }, u.desc) : null,
      h('div', { class: 'island-lessons' }, u.lessons.map((l) => h('a', { href: `#${u.id}/${l.id}`, class: isSeen(`${u.id}/${l.id}`) ? 'seen' : '', onClick: (e) => e.stopPropagation() }, `${l.emoji || ''} ${l.title}`)))))),
  );
}
