// Sunlit Sprouts — game loop and state machine: title, playing,
// paused, season-end. Planting, watering and harvesting answer in
// the same frame; a day ends cleanly and the season changes with it.
import { CONFIG, CROPS, CROP_ORDER } from './config.js';
import { createSoundBank } from './audio.js';
import { createInput } from './input.js';
import { createWorld, TOOLS } from './world.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const sound = createSoundBank();
const input = createInput(canvas);
const { world, reset, update, useToolOnBed, buySeed, endDay, bedAt, debug } = createWorld();

let state = 'title';
let lastTime = performance.now();
let time = 0;

function loadBest() {
  try {
    const saved = Number(window.localStorage.getItem('sunlit-sprouts-best'));
    return Number.isFinite(saved) ? saved : 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try { window.localStorage.setItem('sunlit-sprouts-best', String(value)); } catch { /* offline play still works */ }
}

world.best = loadBest();

function announce(text) {
  if (status) status.textContent = text;
}

function startGame() {
  reset();
  world.best = loadBest();
  state = 'playing';
  sound.unlock();
  announce('Game started. Plant a seed, water it, harvest it.');
}

function endSeason() {
  state = 'end';
  if (world.score > world.best) {
    world.best = world.score;
    saveBest(world.best);
  }
  sound.playEnd();
  announce(`Season over. Final score ${world.score}, ${world.harvests} harvests.`);
}

function handleEvent(event) {
  if (!event) return;
  if (event === 'plant') sound.playPlant();
  else if (event === 'water') sound.playWater();
  else if (event === 'harvest' || event === 'harvestBonus') { sound.playHarvest(); sound.playCoin(); }
  else if (event === 'buy') sound.playBuy();
  else if (event === 'weed') sound.playWeed();
  else if (event === 'pest') sound.playPest();
  else if (event === 'day') { sound.playDay(); announce(`Day ${world.day} — ${world.season.name}.`); }
  else if (event === 'season') { sound.playSeason(); announce(`A new season: ${world.season.name}!`); }
  else if (event === 'wither') sound.playWither();
  else if (event === 'end') endSeason();
  else if (event === 'poor' || event === 'noseed') sound.playWeed();
}

// Screenshot mode (?shot=garden|water|end|title): stages a real render
// of the game's own code so screenshots show beds at several growth
// stages, the watering can in hand, the inventory and the calendar.
// Normal play (no query) is untouched.
function applyShotMode() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  reset();
  if (shot === 'garden' || shot === 'water') {
    state = 'playing';
    world.coins = 64;
    world.coinsEarned = 38;
    world.score = 210;
    world.day = 7;
    world.dayTime = 9;
    world.season = { name: 'Summer', colour: '#f2b705', sky: '#ffe9a8', leaf: '#3e8e41', index: 1 };
    world.harvests = 6;
    world.harvestedByCrop = { carrot: 3, tomato: 2, pumpkin: 1 };
    world.seeds = { carrot: 4, tomato: 3, pumpkin: 2 };
    const layout = [
      { crop: 'carrot', stage: 0, growth: 0.1, water: 0.8 },
      { crop: 'carrot', stage: 1, growth: 0.4, water: 0.6 },
      { crop: 'tomato', stage: 2, growth: 0.75, water: 0.9 },
      { crop: 'pumpkin', stage: 3, growth: 1, water: 0.4 },
      { crop: 'tomato', stage: 1, growth: 0.35, water: 0.7 },
      { crop: 'carrot', stage: 3, growth: 1, water: 0.5 },
      { crop: 'pumpkin', stage: 2, growth: 0.7, water: 0.8 },
      { crop: 'tomato', stage: 0, growth: 0.05, water: 0.9 },
      { crop: 'carrot', stage: 2, growth: 0.68, water: 0.3 },
      { crop: 'pumpkin', stage: 1, growth: 0.45, water: 0.6 },
      { crop: 'tomato', stage: 3, growth: 1, water: 0.5 },
      { crop: 'carrot', stage: 1, growth: 0.32, water: 0.7 },
    ];
    layout.forEach((bed, i) => {
      Object.assign(world.beds[i], bed);
    });
    world.beds[4].weed = true;
    world.beds[7].pest = true;
    world.selectedCrop = 'tomato';
    world.tool = shot === 'water' ? TOOLS.can : TOOLS.seed;
    if (shot === 'water') world.floaters = [{ x: 300, y: 200, text: '💧', colour: '#3aa7e0', life: 1.2 }];
  } else if (shot === 'end') {
    state = 'end';
    world.day = 16;
    world.season = { name: 'Autumn', colour: '#e07b39', sky: '#ffd9b0', leaf: '#b4551f', index: 2 };
    world.coins = 132;
    world.coinsEarned = 214;
    world.score = 342;
    world.harvests = 14;
    world.harvestedByCrop = { carrot: 6, tomato: 5, pumpkin: 3 };
    world.seeds = { carrot: 1, tomato: 2, pumpkin: 0 };
    world.stats = { planted: 18, watered: 31, weedsCleared: 5, pestsCleared: 3, withered: 1 };
    world.best = 342;
  }
}

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / CONFIG.width, window.innerHeight / CONFIG.height);
  canvas.width = CONFIG.width;
  canvas.height = CONFIG.height;
  canvas.style.width = `${Math.floor(CONFIG.width * scale)}px`;
  canvas.style.height = `${Math.floor(CONFIG.height * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - CONFIG.width * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - CONFIG.height * scale) / 2)}px`;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
applyShotMode();

// Read-only handle for automated play-testing, plus a few staging
// helpers the test uses to reach weeds, pests and later days quickly.
window.__sunlitSprouts = {
  getState: () => state,
  getWorld: () => ({
    coins: world.coins,
    coinsEarned: world.coinsEarned,
    score: world.score,
    day: world.day,
    season: world.season.name,
    dayTime: world.dayTime,
    harvests: world.harvests,
    harvestedByCrop: { ...world.harvestedByCrop },
    seeds: { ...world.seeds },
    selectedCrop: world.selectedCrop,
    tool: world.tool,
    cursor: world.cursor,
    beds: world.beds.map((b) => ({ crop: b.crop, stage: b.stage, growth: b.growth, water: b.water, weed: b.weed, pest: b.pest, withered: b.withered })),
    stats: { ...world.stats },
  }),
  debug: {
    growAll: () => debug.growAll(),
    forceWeed: (i) => debug.forceWeed(i ?? 0),
    forcePest: (i) => debug.forcePest(i ?? 0),
    setDay: (d) => { world.day = d; world.dayTime = 0; world.season = { name: ['Spring', 'Summer', 'Autumn'][Math.min(2, Math.floor((d - 1) / 5))], colour: '#7ec850', sky: '#bfe8ff', leaf: '#5da244', index: Math.min(2, Math.floor((d - 1) / 5)) }; },
  },
};

function shopPacketAt(x, y) {
  if (x < 620 + 10 || x > 620 + SHOP_W - 10) return null;
  const rel = y - (108 + 40);
  if (rel < 0) return null;
  const i = Math.floor(rel / 70);
  if (i < 0 || i >= CROP_ORDER.length) return null;
  if (rel - i * 70 > 62) return null;
  return CROP_ORDER[i];
}

const SHOP_W = 304;

function toolButtonAt(x, y) {
  // Buttons are drawn in drawShop at y 386..420, x 630..926, 74 px apart.
  if (y < 386 || y > 420) return null;
  if (x < 630 || x > 926) return null;
  const i = Math.floor((x - 630) / 74);
  return ['seed', 'can', 'trowel', 'hand'][i] ?? null;
}

function clickAt(x, y) {
  const cropId = shopPacketAt(x, y);
  if (cropId) { handleEvent(buySeed(cropId)); return; }
  const tool = toolButtonAt(x, y);
  if (tool) { world.tool = tool; return; }
  const bed = bedAt(x, y);
  if (bed >= 0) { handleEvent(useToolOnBed(bed)); }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  time += dt;
  const mouse = input.mousePosition();

  if (input.wasPressed('m')) {
    const muted = sound.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }

  if (state === 'title') {
    if (input.wasPressed('enter') || input.wasPressed('click') || input.wasPressed(' ')) startGame();
  } else if (state === 'playing') {
    if (input.wasPressed('p') || input.wasPressed('escape')) {
      state = 'paused';
      announce('Paused.');
    } else {
      // Tool selection.
      if (input.wasPressed('1')) { world.tool = TOOLS.seed; }
      if (input.wasPressed('2')) { world.tool = TOOLS.can; }
      if (input.wasPressed('3')) { world.tool = TOOLS.trowel; }
      if (input.wasPressed('4')) { world.tool = TOOLS.hand; }
      // Q cycles the seed to plant, without buying.
      if (input.wasPressed('q')) {
        const i = CROP_ORDER.indexOf(world.selectedCrop);
        world.selectedCrop = CROP_ORDER[(i + 1) % CROP_ORDER.length];
        world.tool = TOOLS.seed;
      }
      // Seed selection follows the number keys when planting.
      if (input.wasPressed('n')) handleEvent(endDay());
      if (input.wasPressed('click') && mouse) clickAt(mouse.x, mouse.y);
      // Keyboard cursor over the beds.
      if (input.wasPressed('arrowleft')) world.cursor = Math.max(0, world.cursor - 1);
      if (input.wasPressed('arrowright')) world.cursor = Math.min(world.beds.length - 1, world.cursor + 1);
      if (input.wasPressed('arrowup')) world.cursor = Math.max(0, world.cursor - CONFIG.cols);
      if (input.wasPressed('arrowdown')) world.cursor = Math.min(world.beds.length - 1, world.cursor + CONFIG.cols);
      if (input.wasPressed('enter') || input.wasPressed(' ')) handleEvent(useToolOnBed(world.cursor));
      const event = update(dt);
      if (event) handleEvent(event);
    }
  } else if (state === 'paused') {
    if (input.wasPressed('p') || input.wasPressed('escape') || input.wasPressed('enter')) {
      state = 'playing';
      announce('Resumed.');
    }
  } else if (state === 'end') {
    if (input.wasPressed('r') || input.wasPressed('enter') || input.wasPressed(' ')) startGame();
  }
  if (input.wasPressed('r') && state === 'playing') startGame();

  input.consumePresses();
  drawGame(ctx, world, state, time, mouse);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
