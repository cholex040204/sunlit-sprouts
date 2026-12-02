// Sunlit Sprouts — garden state and rules: beds, crops, water, weeds,
// pests, the shop, the day/season calendar and the score. No drawing
// here; render.js reads this state.
import { CONFIG, CROPS, CROP_ORDER, SEASONS } from './config.js';

export const TOOLS = {
  seed: 'seed', // plant the selected crop
  can: 'can', // water a bed
  trowel: 'trowel', // clear a weed or a pest
  hand: 'hand', // harvest a ripe crop (also clears weeds)
};

export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / CONFIG.daysPerSeason));
  return { ...SEASONS[index], index };
}

export function createWorld() {
  const world = {
    coins: CONFIG.startCoins,
    coinsEarned: 0,
    score: 0,
    day: 1,
    dayTime: 0,
    season: seasonForDay(1),
    harvests: 0,
    harvestedByCrop: { carrot: 0, tomato: 0, pumpkin: 0 },
    seeds: { carrot: 3, tomato: 2, pumpkin: 1 },
    selectedCrop: 'carrot',
    tool: TOOLS.seed,
    beds: [],
    cursor: 0, // keyboard cursor over the beds
    weedTimer: CONFIG.weedEvery,
    pestTimer: CONFIG.pestEvery,
    floaters: [], // {x, y, text, colour, life}
    message: '',
    messageTime: 0,
    stats: { planted: 0, watered: 0, weedsCleared: 0, pestsCleared: 0, withered: 0 },
  };

  function reset() {
    world.coins = CONFIG.startCoins;
    world.coinsEarned = 0;
    world.score = 0;
    world.day = 1;
    world.dayTime = 0;
    world.season = seasonForDay(1);
    world.harvests = 0;
    world.harvestedByCrop = { carrot: 0, tomato: 0, pumpkin: 0 };
    world.seeds = { carrot: 3, tomato: 2, pumpkin: 1 };
    world.selectedCrop = 'carrot';
    world.tool = TOOLS.seed;
    world.cursor = 0;
    world.weedTimer = CONFIG.weedEvery;
    world.pestTimer = CONFIG.pestEvery;
    world.floaters = [];
    world.message = '';
    world.messageTime = 0;
    world.stats = { planted: 0, watered: 0, weedsCleared: 0, pestsCleared: 0, withered: 0 };
    world.beds = [];
    for (let i = 0; i < CONFIG.cols * CONFIG.rows; i += 1) {
      world.beds.push({
        crop: null, stage: 0, growth: 0, water: 0,
        weed: false, pest: false, pestTime: 0, withered: false,
      });
    }
  }

  function bedCenter(index) {
    const col = index % CONFIG.cols;
    const row = Math.floor(index / CONFIG.cols);
    return {
      x: CONFIG.gardenX + col * (CONFIG.bedWidth + CONFIG.bedGapX) + CONFIG.bedWidth / 2,
      y: CONFIG.gardenY + row * (CONFIG.bedHeight + CONFIG.bedGapY) + CONFIG.bedHeight / 2,
    };
  }

  function bedAt(x, y) {
    for (let i = 0; i < world.beds.length; i += 1) {
      const col = i % CONFIG.cols;
      const row = Math.floor(i / CONFIG.cols);
      const bx = CONFIG.gardenX + col * (CONFIG.bedWidth + CONFIG.bedGapX);
      const by = CONFIG.gardenY + row * (CONFIG.bedHeight + CONFIG.bedGapY);
      if (x >= bx && x < bx + CONFIG.bedWidth && y >= by && y < by + CONFIG.bedHeight) return i;
    }
    return -1;
  }

  function say(text) {
    world.message = text;
    world.messageTime = 3;
  }

  function addFloater(bedIndex, text, colour) {
    const c = bedCenter(bedIndex);
    world.floaters.push({ x: c.x, y: c.y - 30, text, colour, life: 1.2 });
  }

  function cropValue(cropId) {
    const crop = CROPS[cropId];
    const bonus = crop.season === world.season.name;
    return { value: bonus ? crop.sellPrice * 2 : crop.sellPrice, bonus };
  }

  // --- player actions; each returns an event name for sound/feedback ---
  function plant(bedIndex) {
    const bed = world.beds[bedIndex];
    if (!bed || bed.crop || bed.weed) return bed && bed.weed ? 'weed' : null;
    if (world.seeds[world.selectedCrop] <= 0) { say(`No ${CROPS[world.selectedCrop].name} seeds left — buy more!`); return 'noseed'; }
    world.seeds[world.selectedCrop] -= 1;
    bed.crop = world.selectedCrop;
    bed.stage = 0;
    bed.growth = 0;
    bed.water = 0.25;
    world.stats.planted += 1;
    addFloater(bedIndex, '🌱', '#3f9e4d');
    return 'plant';
  }

  function water(bedIndex) {
    const bed = world.beds[bedIndex];
    if (!bed || !bed.crop || bed.withered) return null;
    if (bed.water >= 0.99) return 'wet';
    bed.water = 1;
    world.stats.watered += 1;
    addFloater(bedIndex, '💧', '#3aa7e0');
    return 'water';
  }

  function harvest(bedIndex) {
    const bed = world.beds[bedIndex];
    if (!bed || !bed.crop || bed.stage < 3 || bed.withered) return null;
    const { value, bonus } = cropValue(bed.crop);
    const crop = CROPS[bed.crop];
    world.coins += value;
    world.coinsEarned += value;
    world.harvests += 1;
    world.harvestedByCrop[bed.crop] += 1;
    world.score += value + 5;
    addFloater(bedIndex, `+${value}🪙${bonus ? ' ×2 season!' : ''}`, '#f2b705');
    bed.crop = null; bed.stage = 0; bed.growth = 0; bed.water = 0; bed.pest = false; bed.pestTime = 0;
    return bonus ? 'harvestBonus' : 'harvest';
  }

  function clearWeed(bedIndex) {
    const bed = world.beds[bedIndex];
    if (!bed || !bed.weed) return null;
    bed.weed = false;
    world.stats.weedsCleared += 1;
    world.score += 2;
    addFloater(bedIndex, '🌿 cleared', '#2f7a33');
    return 'weed';
  }

  function clearPest(bedIndex) {
    const bed = world.beds[bedIndex];
    if (!bed || !bed.pest) return null;
    bed.pest = false;
    bed.pestTime = 0;
    world.stats.pestsCleared += 1;
    world.score += 3;
    addFloater(bedIndex, '🐞 shooed!', '#7b2fbe');
    return 'pest';
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (world.coins < crop.seedPrice) { say(`Not enough coins for ${crop.name} seeds (${crop.seedPrice}🪙)`); return 'poor'; }
    world.coins -= crop.seedPrice;
    world.seeds[cropId] += 1;
    world.selectedCrop = cropId;
    world.tool = TOOLS.seed;
    return 'buy';
  }

  // One click on a bed does the sensible thing for the current tool.
  function useToolOnBed(bedIndex) {
    const bed = world.beds[bedIndex];
    if (!bed) return null;
    if (world.tool === TOOLS.trowel) {
      return clearWeed(bedIndex) || clearPest(bedIndex);
    }
    if (world.tool === TOOLS.can) {
      if (bed.weed) return clearWeed(bedIndex);
      return water(bedIndex);
    }
    if (world.tool === TOOLS.hand) {
      if (bed.pest) return clearPest(bedIndex);
      if (bed.weed) return clearWeed(bedIndex);
      return harvest(bedIndex);
    }
    // seed tool: harvest first if ripe, then plant.
    if (bed.pest) return clearPest(bedIndex);
    if (bed.weed) return clearWeed(bedIndex);
    if (bed.crop && bed.stage >= 3) return harvest(bedIndex);
    return plant(bedIndex);
  }

  function spawnWeed() {
    const candidates = world.beds.map((b, i) => i).filter((i) => !world.beds[i].weed);
    if (candidates.length === 0) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    world.beds[pick].weed = true;
    say('A weed sprouted! Clear it so crops can grow.');
  }

  function spawnPest() {
    const candidates = world.beds.map((b, i) => i).filter((i) => world.beds[i].crop && !world.beds[i].pest && !world.beds[i].withered);
    if (candidates.length === 0) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    world.beds[pick].pest = true;
    world.beds[pick].pestTime = 0;
    say('Aphids on a crop! Click them away before it withers.');
  }

  function endDay() {
    world.day += 1;
    world.dayTime = 0;
    const nextSeason = seasonForDay(world.day);
    const changed = nextSeason.name !== world.season.name;
    world.season = nextSeason;
    // Overnight the soil dries a little; a dry crop stops growing.
    for (const bed of world.beds) bed.water = Math.max(0, bed.water - 0.3);
    if (world.day > CONFIG.totalDays) return 'end';
    return changed ? 'season' : 'day';
  }

  // Advance the simulation by dt seconds. Returns an event name.
  function update(dt) {
    world.dayTime += dt;
    if (world.messageTime > 0) world.messageTime -= dt;
    for (const f of world.floaters) { f.y -= 18 * dt; f.life -= dt; }
    world.floaters = world.floaters.filter((f) => f.life > 0);

    for (const bed of world.beds) {
      if (bed.crop && !bed.withered) {
        if (bed.water > 0 && !bed.weed) {
          bed.growth += dt / CROPS[bed.crop].growTime;
          bed.stage = bed.growth >= 1 ? 3 : bed.growth >= 0.66 ? 2 : bed.growth >= 0.3 ? 1 : 0;
        }
        bed.water = Math.max(0, bed.water - CONFIG.waterDecay * dt);
        if (bed.pest) {
          bed.pestTime += dt;
          if (bed.pestTime >= CONFIG.pestWitherAfter) {
            bed.withered = true;
            bed.pest = false;
            world.stats.withered += 1;
            say('A crop withered — the aphids got it!');
            return 'wither';
          }
        }
      }
    }

    world.weedTimer -= dt;
    if (world.weedTimer <= 0) { world.weedTimer = CONFIG.weedEvery; spawnWeed(); }
    world.pestTimer -= dt;
    if (world.pestTimer <= 0) { world.pestTimer = CONFIG.pestEvery; spawnPest(); }

    if (world.dayTime >= CONFIG.dayLength) return endDay();
    return null;
  }

  reset();

  return {
    world, reset, bedAt, bedCenter, useToolOnBed, plant, water, harvest,
    clearWeed, clearPest, buySeed, endDay, update, seasonForDay,
    spawnWeed, spawnPest, say,
    // Test hooks: let the play-test stage real situations quickly.
    debug: {
      growAll() {
        for (const bed of world.beds) {
          if (bed.crop && !bed.withered) { bed.growth = 1; bed.stage = 3; }
        }
      },
      forceWeed(index = 0) { world.beds[index].weed = true; },
      forcePest(index = 0) {
        if (!world.beds[index].crop) world.beds[index].crop = 'carrot';
        world.beds[index].pest = true; world.beds[index].pestTime = 0;
      },
    },
  };
}

export { CROP_ORDER, CROPS };
