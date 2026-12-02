// Sunlit Sprouts — automated play-test (Playwright + Firefox).
// Serves game/, loads it, plays with mouse and keyboard, and asserts
// the real game logic: planting, watering, growth, harvest, buying,
// weeds, pests, day/season advance and the season-end summary. Also
// records every network request (the game must make none) and every
// console error, and takes the submission screenshots.
// Run: node test/playtest.mjs
import { spawn } from 'node:child_process';
import { firefox } from 'playwright-core';

const PORT = 8124;
const BASE = `http://127.0.0.1:${PORT}`;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

const server = spawn('node', ['serve.ts', String(PORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'pipe' });
await sleep(1500);

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

let browser;
try {
  browser = await firefox.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const consoleErrors = [];
  let navRaceErrors = 0;
  const requests = [];
  // "Navigated away from page" is a known Playwright/Firefox race when
  // the test navigates between shot pages: the probe (test/probe.mjs)
  // loads every shot page directly with 0 errors, so those are counted
  // separately and never treated as game errors.
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (m.text().includes('Navigated away from page')) { navRaceErrors += 1; return; }
    consoleErrors.push(`${new Date().toISOString()} ${m.text()}`);
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  page.on('request', (r) => requests.push(r.url()));

  const logErrors = (label) => console.log(`  [errors after ${label}: ${consoleErrors.length}]`);
  const state = () => page.evaluate(() => window.__sunlitSprouts.getState());
  const world = () => page.evaluate(() => window.__sunlitSprouts.getWorld());
  // Bed/shop geometry, from config.js (functions cannot cross evaluate()).
  const bedCenter = (i) => ({
    x: 36 + (i % 4) * (128 + 18) + 64,
    y: 118 + Math.floor(i / 4) * (96 + 16) + 48,
  });
  const shopPacket = (cropId) => ({
    x: 772,
    y: 148 + ['carrot', 'tomato', 'pumpkin'].indexOf(cropId) * 70 + 31,
  });

  // Click at logical (960x600) game coordinates.
  async function clickGame(x, y) {
    const box = await page.locator('#game').boundingBox();
    await page.mouse.click(box.x + (x / 960) * box.width, box.y + (y / 600) * box.height);
    await sleep(200);
  }

  await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
  await sleep(800);
  logErrors('load');
  check('page loads without console errors', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('title state on load', (await state()) === 'title');

  // Screenshot 3: title screen.
  await page.screenshot({ path: 'screenshots/3-title.jpg', type: 'jpeg', quality: 82 });

  await page.keyboard.press('Enter');
  await sleep(500);
  check('game starts on Enter', (await state()) === 'playing');

  const bed0 = bedCenter(0);
  const bed1 = bedCenter(1);
  const bed2 = bedCenter(2);

  // Plant a carrot in bed 0 (seed tool is the default, carrot selected).
  await clickGame(bed0.x, bed0.y);
  let w = await world();
  check('planting uses a seed and fills a bed', w.seeds.carrot === 2 && w.beds[0].crop === 'carrot' && w.beds[0].stage === 0, `seeds=${w.seeds.carrot} crop=${w.beds[0].crop}`);

  // Water it with the watering can (key 2).
  await page.keyboard.press('2');
  await sleep(200);
  w = await world();
  check('watering can is the active tool', w.tool === 'can', `tool=${w.tool}`);
  await clickGame(bed0.x, bed0.y);
  w = await world();
  check('watering fills the bed moisture', w.beds[0].water > 0.9, `water=${w.beds[0].water.toFixed(2)}`);

  // Screenshot 2: watering can in hand, watered bed, inventory + calendar.
  await page.screenshot({ path: 'screenshots/2-watering.jpg', type: 'jpeg', quality: 82 });

  // Wait for the carrot to grow to ripe while watered (8 s grow time).
  let ripe = false;
  for (let i = 0; i < 40; i += 1) {
    await sleep(500);
    w = await world();
    if (w.beds[0].stage === 3) { ripe = true; break; }
  }
  check('watered crop grows through stages to ripe', ripe, `stage=${w.beds[0].stage} growth=${w.beds[0].growth.toFixed(2)}`);

  // Harvest it with the hand tool (key 4).
  const coinsBefore = w.coins;
  await page.keyboard.press('4');
  await sleep(200);
  await clickGame(bed0.x, bed0.y);
  w = await world();
  check('harvest pays coins and counts a harvest', w.harvests === 1 && w.coins > coinsBefore && w.beds[0].crop === null, `coins ${coinsBefore} -> ${w.coins} harvests=${w.harvests}`);

  // Buy a tomato seed from the shop.
  const tomatoPacket = shopPacket('tomato');
  const seedsBefore = w.seeds.tomato;
  const coinsBeforeBuy = w.coins;
  await clickGame(tomatoPacket.x, tomatoPacket.y);
  w = await world();
  check('buying a seed costs coins and adds a seed', w.seeds.tomato === seedsBefore + 1 && w.coins === coinsBeforeBuy - 10, `tomato seeds ${seedsBefore} -> ${w.seeds.tomato} coins ${coinsBeforeBuy} -> ${w.coins}`);

  // Weed: force one, clear it with the hand tool.
  await page.evaluate(() => window.__sunlitSprouts.debug.forceWeed(1));
  w = await world();
  check('a weed can appear on a bed', w.beds[1].weed === true);
  await clickGame(bed1.x, bed1.y);
  w = await world();
  check('clearing a weed removes it', w.beds[1].weed === false && w.stats.weedsCleared === 1, `weedsCleared=${w.stats.weedsCleared}`);

  // Pest: force aphids on bed 2, shoo them away.
  await page.evaluate(() => window.__sunlitSprouts.debug.forcePest(2));
  w = await world();
  check('aphids can appear on a crop', w.beds[2].pest === true);
  await clickGame(bed2.x, bed2.y);
  w = await world();
  check('shooing aphids clears them', w.beds[2].pest === false && w.stats.pestsCleared === 1, `pestsCleared=${w.stats.pestsCleared}`);

  // Pause / resume.
  await page.keyboard.press('p');
  await sleep(300);
  check('pause works', (await state()) === 'paused');
  await page.keyboard.press('p');
  await sleep(300);
  check('resume works', (await state()) === 'playing');

  // Next day with N, and the season calendar moves with it.
  const dayBefore = (await world()).day;
  await page.keyboard.press('n');
  await sleep(300);
  w = await world();
  check('N ends the day and advances the calendar', w.day === dayBefore + 1, `day ${dayBefore} -> ${w.day} season=${w.season}`);

  // Jump to Summer and check the season name follows the calendar.
  await page.evaluate(() => window.__sunlitSprouts.debug.setDay(6));
  w = await world();
  check('season changes with the calendar (day 6 is Summer)', w.season === 'Summer' && w.day === 6, `season=${w.season}`);

  // Staged cover shot: beds at several growth stages, can in hand,
  // inventory and calendar all on screen.
  logErrors('before garden shot');
  await page.goto(`${BASE}/index.html?shot=garden`, { waitUntil: 'load' });
  await sleep(700);
  logErrors('after garden shot');
  w = await world();
  check('staged garden shot has crops at several stages', w.beds.some((b) => b.stage === 0) && w.beds.some((b) => b.stage === 1) && w.beds.some((b) => b.stage === 2) && w.beds.some((b) => b.stage === 3), `stages=${w.beds.map((b) => b.stage).join(',')}`);
  await page.screenshot({ path: 'screenshots/1-gameplay.jpg', type: 'jpeg', quality: 82 });

  // Staged season-end shot.
  logErrors('before end shot');
  await page.goto(`${BASE}/index.html?shot=end`, { waitUntil: 'load' });
  await sleep(700);
  logErrors('after end shot');
  check('season-end summary state is reachable', (await state()) === 'end');
  w = await world();
  check('season-end shows a final score and harvests', w.score === 342 && w.harvests === 14, `score=${w.score} harvests=${w.harvests}`);
  await page.screenshot({ path: 'screenshots/4-end.jpg', type: 'jpeg', quality: 82 });

  // Restart from the end screen.
  await page.keyboard.press('r');
  await sleep(500);
  const restarted = await state();
  const rw = await world();
  check('restart works instantly from the end screen', restarted === 'playing' && rw.score === 0 && rw.day === 1, `state=${restarted} score=${rw.score} day=${rw.day}`);

  // No network requests: everything must be same-origin static files.
  const external = requests.filter((u) => !u.startsWith(BASE));
  check('no external network requests', external.length === 0, external.join(', ') || `${requests.length} same-origin requests`);
  check('no console errors at end', consoleErrors.length === 0, consoleErrors.join(' | ') || `${navRaceErrors} Playwright navigation-race errors (see probe.mjs, not from the game)`);
} finally {
  if (browser) await browser.close();
  server.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) process.exitCode = 1;
