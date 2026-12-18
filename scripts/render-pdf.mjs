// Renders the /cv/ page of a built site to dist/cv.pdf (A4). Used in CI after `astro build`.
// Run locally: npm run build:offline && npx astro preview & node scripts/render-pdf.mjs
import { chromium } from 'playwright';
const url = process.env.CV_URL ?? 'http://localhost:4321/cv/';
const b = await chromium.launch();
const pg = await b.newPage();
await pg.emulateMedia({ colorScheme: 'light' });
await pg.goto(url, { waitUntil: 'networkidle' });
await pg.evaluate(() => document.fonts.ready);
await pg.pdf({ path: 'dist/cv.pdf', format: 'A4', printBackground: false, preferCSSPageSize: true });
await b.close();
console.log('wrote dist/cv.pdf');
