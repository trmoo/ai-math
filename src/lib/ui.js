/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 화면 부품 모음 — 모든 단원이 같은 모양의 설명 상자·슬라이더·수식 상자·퀴즈를 쓰도록 한곳에 모았다.
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { markQuiz, quizDone } from './store.js';

/**
 * 요소 만들기. h('div', { class: 'x', onClick: fn, style: {...} }, '글자', 다른요소, [배열])
 * - 자식 글자는 글자 그대로 들어간다(태그가 해석되지 않음). HTML 을 넣으려면 attrs.html 을 쓴다.
 * - null · undefined · false 자식은 건너뛴다.
 */
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k === null || k === undefined || k === false) continue;
    el.append(k instanceof Node ? k : String(k));
  }
}
/** 요소 안을 비우고 새로 채운다(replaceChildren 은 null 을 「null」 글자로 넣으므로 이것을 쓴다) */
export function fill(el, ...kids) { el.textContent = ''; add(el, kids); return el; }

/** 짧은 강조 글자를 섞은 문단. p('정규 분포는 ', b('종 모양'), '이에요.') */
export const p = (...k) => h('p', {}, ...k);
export const b = (...k) => h('b', {}, ...k);
export const em = (...k) => h('em', { class: 'hl' }, ...k);

/* ───── 수식 ───── */
/** KaTeX 수식. 한글은 \text{…} 안에 넣는다. display=true 면 가운데 큰 수식 */
export function tex(src, display = false) {
  const el = h(display ? 'div' : 'span', { class: display ? 'tex-block' : 'tex' });
  try { katex.render(src, el, { displayMode: display, throwOnError: false, strict: false, trust: true }); }
  catch (e) { el.textContent = src; }
  return el;
}

/**
 * 「수식 해부」 상자 — 수식을 크게 보여 주고, 기호마다 색과 뜻을 붙인다.
 * formula({ title, tex: '\\textcolor{#e76f51}{\\mu}…', legend: [{ sym: '\\mu', color: '#e76f51', text: '평균 — 종의 가운데' }], note })
 * - legend 는 기호 칩에 마우스를 올리거나 누르면 수식 속 같은 색이 반짝인다(색으로 연결).
 */
export function formula({ title = '수식 해부', tex: src, legend = [], note, read }) {
  const 식 = tex(src, true);
  const 칩들 = legend.map((g) => h('div', { class: 'legend-item', style: { '--c': g.color || 'var(--ink)' } },
    h('span', { class: 'legend-sym' }, tex(g.sym)), h('span', { class: 'legend-text' }, g.text)));
  return h('div', { class: 'formula-box' },
    h('div', { class: 'formula-title' }, '🔍 ', title),
    식,
    read ? h('div', { class: 'formula-read' }, '🗣️ 읽는 법: ', read) : null,
    칩들.length ? h('div', { class: 'legend' }, 칩들) : null,
    note ? h('div', { class: 'formula-note' }, note) : null);
}

/* ───── 상자들 ───── */
/** 마스코트 「매쓰봇」 말풍선 */
export function say(...kids) {
  return h('div', { class: 'say' }, h('div', { class: 'say-bot', 'aria-hidden': 'true' }, mascot()), h('div', { class: 'say-bubble' }, ...kids));
}
/** 섹션 카드. card({ title, emoji, tag }, ...내용) — tag 는 오른쪽 위 작은 이름표 */
export function card({ title, emoji = '', tag, cls = '' } = {}, ...kids) {
  return h('section', { class: 'card ' + cls },
    title ? h('h3', { class: 'card-title' }, emoji ? h('span', { class: 'card-emoji' }, emoji) : null, title, tag ? h('span', { class: 'card-tag' }, tag) : null) : null,
    ...kids);
}
/** 알림 상자 — kind: 'idea'(💡) · 'warn'(⚠️) · 'fact'(📌) */
export function note(kind, ...kids) {
  const 아이콘 = { idea: '💡', warn: '⚠️', fact: '📌', try: '🎮' }[kind] || '💡';
  return h('div', { class: 'note note-' + kind }, h('span', { class: 'note-icon' }, 아이콘), h('div', {}, ...kids));
}
/** 접이식 「🔬 더 깊이」 상자 — 심화 내용(기본 닫힘) */
export function deeper(title, ...kids) {
  return h('details', { class: 'deeper' }, h('summary', {}, '🔬 더 깊이 — ', title), h('div', { class: 'deeper-body' }, ...kids));
}
/** 실험실 배치 — 왼쪽(또는 위) 조작판 + 오른쪽 그림. lab(조작판요소, 그림요소) */
export function lab(controls, ...views) {
  return h('div', { class: 'lab' }, h('div', { class: 'lab-controls' }, controls), h('div', { class: 'lab-views' }, ...views));
}
/** 두 칸 나란히(좁은 화면에서는 위아래) */
export const cols = (...kids) => h('div', { class: 'cols' }, ...kids);

/* ───── 조작 부품 ───── */
/**
 * 슬라이더. slider({ label, min, max, step, value, fmt, onInput, color })
 * 돌려주는 값: { el, get(), set(v, 알림=true) }
 * label 에 tex 를 쓰려면 labelTex: '\\mu' 를 준다.
 */
export function slider({ label = '', labelTex, min = 0, max = 1, step = 0.01, value = 0, fmt = (v) => v, onInput, color }) {
  const 입력 = h('input', { type: 'range', min, max, step, value });
  const 값 = h('span', { class: 'slider-value' }, fmt(Number(value)));
  const el = h('label', { class: 'slider', style: color ? { '--c': color } : null },
    h('span', { class: 'slider-label' }, labelTex ? tex(labelTex) : null, labelTex && label ? ' ' : null, label), 값, 입력);
  const 칠하기 = () => { const t = (입력.value - min) / (max - min); 입력.style.setProperty('--t', (t * 100).toFixed(1) + '%'); };
  칠하기();
  입력.addEventListener('input', () => { 값.textContent = fmt(Number(입력.value)); 칠하기(); onInput && onInput(Number(입력.value)); });
  return {
    el,
    get: () => Number(입력.value),
    set(v, 알림 = true) { 입력.value = v; 값.textContent = fmt(Number(입력.value)); 칠하기(); if (알림 && onInput) onInput(Number(입력.value)); },
  };
}

/** 알약 단추 묶음(하나 고르기). segmented({ options:[{value,label}], value, onChange }) → { el, get, set } */
export function segmented({ options, value, onChange, label }) {
  let 현재 = value ?? options[0].value;
  const 단추들 = options.map((o) => h('button', { class: 'seg-btn', type: 'button', onClick: () => set(o.value) }, o.label));
  const 칠 = () => 단추들.forEach((b, i) => b.classList.toggle('on', options[i].value === 현재));
  function set(v, 알림 = true) { 현재 = v; 칠(); if (알림 && onChange) onChange(v); }
  칠();
  return { el: h('div', { class: 'seg-wrap' }, label ? h('span', { class: 'seg-label' }, label) : null, h('div', { class: 'seg' }, 단추들)), get: () => 현재, set };
}

/** 단추. button('▶ 실행', fn, { kind: 'primary'|'ghost'|'pink' }) */
export function button(label, onClick, { kind = 'primary', title } = {}) {
  return h('button', { class: 'btn btn-' + kind, type: 'button', onClick, title }, label);
}

/** 켜고 끄기. toggle({ label, value, onChange }) → { el, get, set } */
export function toggle({ label, value = false, onChange }) {
  const 상자 = h('input', { type: 'checkbox' });
  상자.checked = value;
  상자.addEventListener('change', () => onChange && onChange(상자.checked));
  return { el: h('label', { class: 'toggle' }, 상자, h('span', { class: 'toggle-ui' }), h('span', {}, label)), get: () => 상자.checked, set(v) { 상자.checked = v; onChange && onChange(v); } };
}

/**
 * 계기판 — 값 여러 개를 이름표와 함께. const r = readouts([{ key:'mse', label:'평균제곱오차', color }]); r.set('mse', '3.2')
 */
export function readouts(items) {
  const 칸 = {};
  const el = h('div', { class: 'readouts' }, items.map((it) => {
    칸[it.key] = h('div', { class: 'readout-value' }, it.value ?? '—');
    return h('div', { class: 'readout', style: it.color ? { '--c': it.color } : null }, h('div', { class: 'readout-label' }, it.labelTex ? tex(it.labelTex) : null, it.labelTex && it.label ? ' ' : null, it.label || ''), 칸[it.key]);
  }));
  return { el, set(key, v) { if (칸[key]) fill(칸[key], v); } };
}

/** 쪽지(잠깐 뜨는 알림) */
export function toast(msg) {
  const t = h('div', { class: 'toast' }, msg);
  document.body.append(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 2200);
}

/* ───── 확인 문제 ───── */
/**
 * 확인 문제 묶음. quiz('u1-normal', [{ q: '질문', qTex?, options: ['가','나'], answer: 1, explain: '해설' }])
 * - id 는 단원 전체에서 겹치지 않게(진도 기록에 쓰인다).
 * - 옵션 글자에 수식을 넣으려면 '$…$' 로 감싼다(예: '$\\sigma$ 가 커진다').
 */
export function quiz(id, items) {
  const 맞음 = new Set();
  const 점수 = h('span', { class: 'quiz-score' });
  const 갱신 = () => fill(점수, `${맞음.size} / ${items.length}`);
  const 문항들 = items.map((it0, n) => {
    const key = `${id}#${n}`;
    // 보기 차례를 섞는다 — 문항마다 늘 같은 차례(문제 열쇠로 씨앗을 만든다)라 새로 고쳐도 바뀌지 않는다
    let 씨 = 0; for (const ch of key) 씨 = (씨 * 31 + ch.charCodeAt(0)) >>> 0;
    const 차례 = it0.options.map((_, i) => i);
    for (let i = 차례.length - 1; i > 0; i--) { 씨 = (씨 * 1103515245 + 12345) >>> 0; const j = 씨 % (i + 1); [차례[i], 차례[j]] = [차례[j], 차례[i]]; }
    const it = { ...it0, options: 차례.map((i) => it0.options[i]), answer: 차례.indexOf(it0.answer) };
    const 해설 = h('div', { class: 'quiz-explain', hidden: true });
    const 단추들 = it.options.map((o, i) => h('button', { class: 'quiz-opt', type: 'button', onClick: () => {
      단추들.forEach((x) => x.classList.remove('right', 'wrong'));
      if (i === it.answer) {
        단추들[i].classList.add('right'); 맞음.add(n); markQuiz(key, true);
        fill(해설, '⭕ 정답! ', richText(it.explain || ''));
      } else {
        단추들[i].classList.add('wrong');
        fill(해설, '🤔 다시 생각해 봐요. ', it.hint ? richText('힌트: ' + it.hint) : '');
      }
      해설.hidden = false; 갱신();
    } }, h('span', { class: 'quiz-mark' }, String.fromCharCode(65 + i)), richText(o)));
    if (quizDone(key)) 맞음.add(n);
    return h('div', { class: 'quiz-item' }, h('div', { class: 'quiz-q' }, h('span', { class: 'quiz-num' }, 'Q' + (n + 1)), richText(it.q)), h('div', { class: 'quiz-opts' }, 단추들), 해설);
  });
  갱신();
  return h('section', { class: 'card quiz' }, h('h3', { class: 'card-title' }, h('span', { class: 'card-emoji' }, '📝'), '확인 문제', 점수), 문항들);
}

/** '$수식$' 이 섞인 글자를 글자 + KaTeX 로 바꾼다 */
export function richText(s) {
  if (s instanceof Node) return s;
  const 조각 = String(s).split(/(\$[^$]+\$)/g);
  return h('span', {}, 조각.map((c) => (c.startsWith('$') && c.endsWith('$') && c.length > 2 ? tex(c.slice(1, -1)) : c)));
}

/* ───── 마스코트 「매쓰봇」 (직접 그린 SVG) ───── */
export function mascot(size = 64, mood = 'happy') {
  const 입 = mood === 'wow' ? '<ellipse cx="50" cy="66" rx="7" ry="8" fill="#3a3550"/>' : '<path d="M40 63 Q50 72 60 63" stroke="#3a3550" stroke-width="4" fill="none" stroke-linecap="round"/>';
  const el = h('span', { class: 'mascot', html: `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <line x1="50" y1="14" x2="50" y2="26" stroke="#7a6ff0" stroke-width="4" stroke-linecap="round"/>
    <circle cx="50" cy="11" r="6" fill="#ff8fab"/>
    <rect x="16" y="26" width="68" height="56" rx="22" fill="#b9e8ff" stroke="#7a6ff0" stroke-width="4"/>
    <rect x="26" y="38" width="48" height="34" rx="14" fill="#fffdf7"/>
    <circle cx="40" cy="52" r="5.5" fill="#3a3550"/><circle cx="60" cy="52" r="5.5" fill="#3a3550"/>
    <circle cx="42" cy="50" r="1.8" fill="#fff"/><circle cx="62" cy="50" r="1.8" fill="#fff"/>
    <circle cx="32" cy="62" r="4" fill="#ffb3c6" opacity=".8"/><circle cx="68" cy="62" r="4" fill="#ffb3c6" opacity=".8"/>
    ${입}
    <rect x="8" y="46" width="10" height="18" rx="5" fill="#ffd166" stroke="#7a6ff0" stroke-width="3"/>
    <rect x="82" y="46" width="10" height="18" rx="5" fill="#ffd166" stroke="#7a6ff0" stroke-width="3"/>
    <text x="50" y="95" text-anchor="middle" font-size="13" font-weight="700" fill="#7a6ff0">∑ π √</text>
  </svg>` });
  return el;
}
