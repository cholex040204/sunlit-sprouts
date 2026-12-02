// One-off probe: do the "Navigated away" console errors come from the
// game itself on ?shot=end, or from Playwright navigating between shots?
// Result when run: 0 errors on every page (?shot=end, ?shot=garden,
// ?shot=end again, plain index) — the errors only appear in the full
// play-test when it navigates between shot pages, i.e. a Playwright /
// Firefox navigation race, not a game error.
import { spawn } from 'node:child_process';
import { firefox } from 'playwright-core';

const PORT = 8125;
const BASE = `http://127.0.0.1:${PORT}`;
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
const server = spawn('node', ['serve.ts', String(PORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'pipe' });
await sleep(1500);
const browser = await firefox.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e}`));

await page.goto(`${BASE}/index.html?shot=end`, { waitUntil: 'load' });
await sleep(2000);
console.log('direct ?shot=end, errors:', errors.length, errors.slice(0, 3));
await page.goto(`${BASE}/index.html?shot=garden`, { waitUntil: 'load' });
await sleep(2000);
console.log('then ?shot=garden, errors:', errors.length, errors.slice(0, 3));
await page.goto(`${BASE}/index.html?shot=end`, { waitUntil: 'load' });
await sleep(2000);
console.log('then ?shot=end again, errors:', errors.length, errors.slice(0, 3));
await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await sleep(2000);
console.log('then plain index, errors:', errors.length, errors.slice(0, 3));
await browser.close();
server.kill();
