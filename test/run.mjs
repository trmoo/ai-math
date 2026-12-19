/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// test/ 안의 *.test.mjs 를 모두 불러 돌린다.
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { 결과 } from './harness.mjs';
const 파일 = readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.test.mjs')).sort();
for (const f of 파일) await import(pathToFileURL(new URL(f, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')).href);
if (결과.실패.length) { console.log(`✗ ${결과.실패.length}개 실패 / 통과 ${결과.통과}\n  ` + 결과.실패.join('\n  ')); process.exit(1); }
console.log(`시험 통과 ✔ ${결과.통과}가지 (${파일.length}개 파일)`);
