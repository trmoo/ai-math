/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 앱의 시작점 — 머리줄·단원 목록(옆 칸)·화면 바꾸기(주소 #단원/레슨)를 맡는다.
import './styles.css';
import { h, fill, mascot, button, toast } from './lib/ui.js';
import { beginScreen } from './lib/life.js';
import { markSeen, isSeen, clearAll } from './lib/store.js';
import { UNITS, findLesson, allLessons } from './units/index.js';
import { renderHome } from './home.js';

const app = document.getElementById('app');
const 본문 = h('main', { class: 'main', id: 'main' });
const 옆칸 = h('nav', { class: 'side', 'aria-label': '단원 목록' });
const 메뉴단추 = h('button', { class: 'menu-btn', type: 'button', 'aria-label': '단원 목록 열기', onClick: () => document.body.classList.toggle('side-open') }, '☰');

app.append(
  h('header', { class: 'top' },
    메뉴단추,
    h('a', { class: 'brand', href: '#' }, mascot(40), h('span', { class: 'brand-text' }, 'AI 수학 놀이터')),
    h('div', { class: 'top-tag' }, '인공지능 속 수학을 손으로 만져 보기 ✨')),
  h('div', { class: 'body' }, 옆칸, 본문),
  h('footer', { class: 'foot' },
    h('span', {}, '© 2026 티쳐무 · 모든 권리 보유 · 학교 수업 목적으로만 이용해 주세요.'),
    h('span', { class: 'foot-note' }, '이름·학번 같은 개인정보는 받지 않아요. 학습 기록은 이 브라우저에만 남아요. '),
    button('🧹 내 기록 지우기', () => { clearAll(); toast('학습 기록을 지웠어요'); route(); }, { kind: 'ghost' })),
);

/** 옆 칸 — 단원마다 레슨 목록 */
function 옆칸그리기(현재) {
  fill(옆칸,
    h('a', { class: 'side-home' + (현재 ? '' : ' on'), href: '#' }, '🗺️ 전체 지도'),
    UNITS.map((u, ui) => h('div', { class: 'side-unit' + (현재 && 현재.unit.id === u.id ? ' open' : ''), style: { '--uc': u.color } },
      h('a', { class: 'side-unit-title', href: `#${u.id}/${u.lessons[0]?.id || ''}` },
        h('span', { class: 'side-num' }, ui), h('span', { class: 'side-emoji' }, u.emoji), u.title),
      h('div', { class: 'side-lessons' }, u.lessons.map((l) => h('a', {
        class: 'side-lesson' + (현재 && 현재.lesson.id === l.id && 현재.unit.id === u.id ? ' on' : '') + (isSeen(`${u.id}/${l.id}`) ? ' seen' : ''),
        href: `#${u.id}/${l.id}`,
      }, h('span', { class: 'side-dot' }), l.emoji ? l.emoji + ' ' : '', l.title))))));
}

function route() {
  beginScreen();
  document.body.classList.remove('side-open');
  const 해시 = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [uid, lid] = 해시.split('/');
  const 찾음 = uid ? findLesson(uid, lid) : null;
  옆칸그리기(찾음);
  fill(본문);
  window.scrollTo(0, 0);
  if (!찾음) { renderHome(본문); return; }
  const { unit, lesson } = 찾음;
  const 목록 = allLessons();
  const i = 목록.findIndex((x) => x.unit.id === unit.id && x.lesson.id === lesson.id);
  const 앞 = 목록[i - 1], 뒤 = 목록[i + 1];
  const 내용 = h('div', { class: 'lesson-body' });
  본문.append(
    h('div', { class: 'lesson-head', style: { '--uc': unit.color } },
      h('div', { class: 'lesson-crumb' }, h('span', { class: 'crumb-unit' }, `${unit.emoji} ${UNITS.indexOf(unit)}단원 · ${unit.title}`),
        unit.book ? h('span', { class: 'crumb-book' }, unit.book) : null),
      h('h1', { class: 'lesson-title' }, lesson.emoji ? h('span', { class: 'lesson-emoji' }, lesson.emoji) : null, lesson.title),
      lesson.summary ? h('p', { class: 'lesson-summary' }, lesson.summary) : null),
    내용,
    h('div', { class: 'lesson-nav' },
      앞 ? h('a', { class: 'nav-card prev', href: `#${앞.unit.id}/${앞.lesson.id}` }, h('small', {}, '← 이전'), `${앞.lesson.emoji || ''} ${앞.lesson.title}`) : h('span'),
      뒤 ? h('a', { class: 'nav-card next', href: `#${뒤.unit.id}/${뒤.lesson.id}` }, h('small', {}, '다음 →'), `${뒤.lesson.emoji || ''} ${뒤.lesson.title}`) : h('a', { class: 'nav-card next', href: '#' }, h('small', {}, '끝!'), '🎉 전체 지도로')),
  );
  try { lesson.render(내용); }
  catch (e) { console.error(e); 내용.append(h('div', { class: 'note note-warn' }, '이 화면을 그리다 문제가 생겼어요: ' + e.message)); }
  markSeen(`${unit.id}/${lesson.id}`);
}

window.addEventListener('hashchange', route);
route();
