// Renders public/og.png (1200×630 social preview) from the site's own fonts and colours. Run: node scripts/make-og.mjs
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { profile } from '../src/data/profile.ts';

const font = (pkg, file) => `data:font/woff2;base64,${readFileSync(new URL(`../node_modules/@fontsource-variable/${pkg}/files/${file}`, import.meta.url)).toString('base64')}`;
const html = `<!doctype html><html><head><style>
@font-face{font-family:N;src:url(${font('newsreader', 'newsreader-latin-wght-normal.woff2')})}
@font-face{font-family:M;src:url(${font('jetbrains-mono', 'jetbrains-mono-latin-wght-normal.woff2')})}
body{margin:0;width:1200px;height:630px;background:#fafaf7;color:#16181d;display:flex;flex-direction:column;justify-content:center;padding:0 90px;box-sizing:border-box;position:relative;overflow:hidden}
.m{font-family:M;font-size:22px;letter-spacing:.12em;text-transform:uppercase;color:#6b7180}
h1{font-family:N;font-weight:500;font-size:96px;line-height:1;margin:24px 0 28px;letter-spacing:-.01em}
.h{font-family:M;font-size:23px;color:#0b6b6b}
.b{position:absolute;right:-80px;top:-80px;width:420px;height:420px;border-radius:50%;border:2px dashed #0b6b6b55}
.c{position:absolute;right:60px;bottom:50px;font-family:M;font-size:20px;color:#6b7180}
</style></head><body><div class="b"></div>
<div class="m">${profile.location}</div><h1>${profile.name}</h1><div class="h">${profile.headline.join(' / ')}</div>
<div class="c">cmitsakopoulos.github.io</div></body></html>`;

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
await pg.setContent(html, { waitUntil: 'load' });
await pg.evaluate(() => document.fonts.ready);
await pg.screenshot({ path: new URL('../public/og.png', import.meta.url).pathname });
await b.close();
console.log('wrote public/og.png');
