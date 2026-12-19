/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 소스 전수 점검 — 문법(node --check 로 한 파일씩) · 저작권 머리 주석 · 금지 패턴
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
const 문제 = [];
function 훑기(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) 훑기(p); else if (/\.(js|mjs)$/.test(f)) 검사(p); } }
function 검사(p) {
  const t = readFileSync(p, 'utf8');
  try { execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' }); } catch (e) { 문제.push(`${p}: 문법 오류 — ${String(e.stderr).split('\n').slice(0, 5).join(' ')}`); return; }
  if (!t.startsWith('/*! AI 수학 놀이터 — © 2026 티쳐무')) 문제.push(`${p}: 저작권 머리 주석이 없다`);
  const 코드 = t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const 생명 = /src[\\/]lib[\\/](life|three3d|plot)\.js$/.test(p);
  if (!생명 && /\bsetInterval\s*\(/.test(코드)) 문제.push(`${p}: setInterval 직접 사용 — life.js 의 every() 를 쓸 것`);
  if (!생명 && /\brequestAnimationFrame\s*\(/.test(코드)) 문제.push(`${p}: requestAnimationFrame 직접 사용 — life.js 의 loop() 를 쓸 것`);
  if (!생명 && /addEventListener\(\s*['"]resize/.test(코드)) 문제.push(`${p}: window resize 직접 사용 — onResize() 를 쓸 것`);
  if (/replaceChildren\s*\(/.test(코드)) 문제.push(`${p}: replaceChildren 은 null 을 「null」 글자로 넣는다 — fill() 을 쓸 것`);
  if (/\b(alert|confirm|prompt)\s*\(/.test(코드)) 문제.push(`${p}: 브라우저 기본 대화상자 금지 — toast() 를 쓸 것`);
  if (/\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(코드)) 문제.push(`${p}: 바깥 통신 금지`);
}
훑기('src');
// 레슨 id 가 단원 안에서 겹치지 않는지, quiz id 가 전체에서 겹치지 않는지
const 퀴즈 = new Map();
function 퀴즈훑기(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) 퀴즈훑기(p); else if (f.endsWith('.js')) for (const m of readFileSync(p, 'utf8').matchAll(/quiz\(\s*'([^']+)'/g)) { if (퀴즈.has(m[1])) 문제.push(`quiz id 「${m[1]}」 가 ${퀴즈.get(m[1])} 와 ${p} 에 겹친다`); else 퀴즈.set(m[1], p); } } }
퀴즈훑기('src/units');
if (문제.length) { console.log('✗ 소스 점검 실패\n  ' + 문제.join('\n  ')); process.exit(1); }
console.log(`소스 점검 통과 ✔ (확인 문제 묶음 ${퀴즈.size}개)`);
