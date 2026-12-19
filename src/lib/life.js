/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 화면 수명 관리 — 다른 화면으로 넘어가면 타이머·애니메이션·3D 렌더러·관찰자를 모두 걷어 낸다.
// ⚠ 화면 파일에서 setInterval·requestAnimationFrame·window resize 를 직접 쓰지 말 것. 아래 함수를 쓴다.

let 치울것 = [];

/** 새 화면을 그리기 직전에 부른다(main.js 가 부름). */
export function beginScreen() {
  const 목록 = 치울것;
  치울것 = [];
  for (const f of 목록) { try { f(); } catch (e) { console.warn(e); } }
}

/** 화면이 바뀔 때 실행할 정리 함수를 등록한다. */
export function onCleanup(fn) { 치울것.push(fn); }

/** setInterval 대신 — 화면이 바뀌면 저절로 멈춘다. */
export function every(ms, fn) {
  const id = setInterval(fn, ms);
  onCleanup(() => clearInterval(id));
  return () => clearInterval(id);
}

/** setTimeout 대신 */
export function later(ms, fn) {
  const id = setTimeout(fn, ms);
  onCleanup(() => clearTimeout(id));
  return () => clearTimeout(id);
}

/**
 * 애니메이션 고리. fn(dt초, 지난시간초) 가 false 를 돌려주면 멈춘다.
 * 돌려주는 함수를 부르면 멈춘다.
 */
export function loop(fn) {
  let 살아있음 = true, 앞 = performance.now(), 시작 = 앞, id = 0;
  const 한번 = (t) => {
    if (!살아있음) return;
    const dt = Math.min(0.1, (t - 앞) / 1000); 앞 = t;
    if (fn(dt, (t - 시작) / 1000) === false) { 살아있음 = false; return; }
    id = requestAnimationFrame(한번);
  };
  id = requestAnimationFrame(한번);
  const 멈춤 = () => { 살아있음 = false; cancelAnimationFrame(id); };
  onCleanup(멈춤);
  return 멈춤;
}

/** 요소 크기가 바뀔 때 부른다(ResizeObserver). */
export function onResize(el, fn) {
  const ro = new ResizeObserver(() => fn());
  ro.observe(el);
  onCleanup(() => ro.disconnect());
}
