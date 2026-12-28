// Prints docs/deck.html to PDF. Run from video/ after `npm i puppeteer-core`: node ../docs/make-deck.mjs
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; const puppeteer = createRequire(process.cwd() + '/x.js')('puppeteer-core');
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }), p = await b.newPage(), u = process.env.APP || 'http://127.0.0.1:8124/';
await p.setViewport({ width: 1920, height: 1080 }); await p.goto(u + 'docs/deck.html', { waitUntil: 'networkidle0' }); await p.evaluate(() => document.fonts.ready.then(() => 1));
console.log(await p.$$eval('section', (s) => s.map((e, i) => (e.scrollHeight > 1080 || e.scrollWidth > 1920 ? `slide ${i + 1} overflows` : '')).filter(Boolean).join(', ') || 'no overflow'));
await p.pdf({ path: fileURLToPath(new URL('wrongverse-pitch-deck.pdf', import.meta.url)), width: '1920px', height: '1080px', printBackground: true }); process.exit(0);
