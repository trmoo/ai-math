/*! AI 수학 놀이터 (ai-math)
 *  © 2026 티쳐무 · 모든 권리 보유
 *  학교 수업 목적으로만 이용해 주세요. 자세한 내용은 LICENSE 파일을 보세요.
 */
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 빌드 결과에 남길 저작권 배너. `/*!` 로 시작해야 압축해도 지워지지 않는다.
const 배너 = `/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유
 * 학교 수업 목적으로만 이용해 주세요. 무단 배포·상업적 이용을 금합니다. */`;

// 함께 묶은 라이브러리의 MIT 고지 — 압축하면 라이브러리 머리 주석이 지워지므로 여기서 다시 붙인다
const 라이브러리고지 = `/*! 함께 묶은 라이브러리 (MIT License)
 * three.js — Copyright (c) 2010-2025 three.js authors
 * KaTeX — Copyright (c) 2013-2020 Khan Academy and other contributors
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of
 * the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT
 * LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL
 * THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
 * CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
 * IN THE SOFTWARE. */`;

// KaTeX 글꼴은 woff2 만 넣는다 — woff·ttf 까지 넣으면 파일이 1MB 넘게 커진다(요즘 브라우저는 모두 woff2 를 읽는다)
const 카텍스글꼴줄이기 = {
  name: 'katex-woff2-only',
  enforce: 'pre',
  transform(code, id) {
    if (!/katex(\.min)?\.css$/.test(id)) return null;
    return code.replace(/,url\(fonts\/[^)]+\.woff\) format\("woff"\),url\(fonts\/[^)]+\.ttf\) format\("truetype"\)/g, '');
  },
};

export default defineConfig({
  base: './',                       // GitHub Pages 하위 경로에서도 열리도록 상대 경로
  plugins: [카텍스글꼴줄이기, viteSingleFile()],   // dist/index.html 한 파일로 묶어 더블클릭 실행
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,   // KaTeX 글꼴까지 파일 안에 넣는다(오프라인)
    chunkSizeWarningLimit: 4000,
    // ⚠ Vite 8 에서 banner 는 압축에서 지워진다 — postBanner 는 압축 뒤에 붙는다
    rollupOptions: { output: { postBanner: `${배너}\n${라이브러리고지}` } },
  },
});
