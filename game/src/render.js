// Sunlit Sprouts — every pixel the player sees: the garden beds with
// crops at each growth stage, the watering can in hand, the seed shop,
// the seed and harvest inventory, and the season calendar.
import { CONFIG, CROPS, CROP_ORDER, COLOURS } from './config.js';
import { seasonForDay } from './world.js';

const SHOP_X = 620;
const SHOP_W = 304;
const BOTTOM_Y = 452;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'left', bold = true) {
  ctx.fillStyle = colour;
  ctx.font = `${bold ? '700' : '400'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawSun(ctx, time) {
  const x = 880;
  const y = 34;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + time * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26);
    ctx.lineTo(x + Math.cos(a) * 33, y + Math.sin(a) * 33);
    ctx.stroke();
  }
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(0, 0, CONFIG.width, 56);
  ctx.fillStyle = '#d9c08a';
  ctx.fillRect(0, 56, CONFIG.width, 2);
  text(ctx, '🌻 Sunlit Sprouts', 16, 36, 24, COLOURS.text);
  text(ctx, `🪙 ${world.coins}`, 250, 36, 20, '#8a6d00');
  text(ctx, `⭐ Score ${world.score}`, 360, 36, 20, COLOURS.text);
  const season = world.season;
  text(ctx, `Day ${Math.min(world.day, CONFIG.totalDays)} / ${CONFIG.totalDays} · ${season.name}`, 540, 36, 20, season.colour === '#f2b705' ? '#8a6d00' : season.colour);
  // Day progress bar.
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, 760, 22, 110, 12, 6); ctx.fill();
  ctx.fillStyle = season.colour;
  const frac = Math.min(1, world.dayTime / CONFIG.dayLength);
  roundRect(ctx, 760, 22, 110 * frac, 12, 6); ctx.fill();
  text(ctx, 'day', 876, 35, 12, COLOURS.muted, 'left', false);
}

function drawCalendar(ctx, world) {
  const x0 = 36;
  const y0 = 64;
  const cell = 34;
  const gap = 4;
  text(ctx, '📅 Season calendar', x0, y0 + 14, 14, COLOURS.muted, 'left', false);
  for (let d = 1; d <= CONFIG.totalDays; d += 1) {
    const s = seasonForDay(d);
    const x = x0 + 150 + (d - 1) * (cell + gap);
    const y = y0;
    ctx.fillStyle = s.colour;
    ctx.globalAlpha = d === world.day ? 1 : 0.45;
    roundRect(ctx, x, y, cell, 26, 6); ctx.fill();
    ctx.globalAlpha = 1;
    if (d === world.day) {
      ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, cell, 26, 6); ctx.stroke();
    }
    text(ctx, String(d), x + cell / 2, y + 19, 14, '#fff', 'center');
  }
  // Season labels above the three groups of five days.
  const seasons = ['Spring', 'Summer', 'Autumn'];
  for (let i = 0; i < 3; i += 1) {
    const x = x0 + 150 + i * 5 * (cell + gap) + 2.5 * cell;
    text(ctx, seasons[i], x, y0 + 42, 12, COLOURS.muted, 'center', false);
  }
}

function drawCrop(ctx, cropId, stage, cx, cy, time, withered) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.translate(cx, cy);
  if (withered) {
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-12, -14, -18, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(12, -12, 16, -4); ctx.stroke();
    ctx.fillStyle = '#a08c5a';
    ctx.beginPath(); ctx.arc(-18, -6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#d9c08a';
    for (const [dx, dy] of [[-8, -2], [0, 2], [8, -3]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-7, -10, 7, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -10, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    const sway = Math.sin(time * 2 + cx) * 2;
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway, -16, sway * 1.5, -26); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-10, -16, 9, 5, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10, -18, 9, 5, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.colour;
    ctx.beginPath(); ctx.arc(sway * 1.5, -28, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Ripe: full plant with its fruit on show.
    const sway = Math.sin(time * 2 + cx) * 2;
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway, -18, sway * 1.5, -32); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-12, -20, 11, 6, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -22, 11, 6, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -12, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.colour;
    if (cropId === 'pumpkin') {
      ctx.beginPath(); ctx.ellipse(sway, -8, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c85f0e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sway - 6, -18); ctx.lineTo(sway - 6, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sway + 6, -18); ctx.lineTo(sway + 6, 2); ctx.stroke();
    } else if (cropId === 'carrot') {
      ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(8, -4); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🥕', 0, -34);
    } else {
      for (const [dx, dy] of [[-10, -6], [8, -12], [0, 2]]) {
        ctx.beginPath(); ctx.arc(dx, dy, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(-12, -9, 2, 0, Math.PI * 2); ctx.fill();
    }
    // Ripe glow so a ready bed is obvious at a glance.
    ctx.strokeStyle = 'rgba(242,183,5,0.9)'; ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(0, -14, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawBed(ctx, world, index, time, mouse) {
  const bed = world.beds[index];
  const col = index % CONFIG.cols;
  const row = Math.floor(index / CONFIG.cols);
  const x = CONFIG.gardenX + col * (CONFIG.bedWidth + CONFIG.bedGapX);
  const y = CONFIG.gardenY + row * (CONFIG.bedHeight + CONFIG.bedGapY);
  const cx = x + CONFIG.bedWidth / 2;
  const cy = y + CONFIG.bedHeight / 2 + 12;
  const hovered = mouse && mouse.x >= x && mouse.x < x + CONFIG.bedWidth && mouse.y >= y && mouse.y < y + CONFIG.bedHeight;

  ctx.fillStyle = COLOURS.bedWood;
  roundRect(ctx, x - 4, y - 4, CONFIG.bedWidth + 8, CONFIG.bedHeight + 8, 10); ctx.fill();
  ctx.fillStyle = bed.water > 0.3 ? COLOURS.soilWet : COLOURS.soil;
  roundRect(ctx, x, y, CONFIG.bedWidth, CONFIG.bedHeight, 8); ctx.fill();
  // Soil rows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  for (let r = 1; r < 3; r += 1) {
    ctx.beginPath(); ctx.moveTo(x + 8, y + (r * CONFIG.bedHeight) / 3); ctx.lineTo(x + CONFIG.bedWidth - 8, y + (r * CONFIG.bedHeight) / 3); ctx.stroke();
  }
  if (bed.crop) drawCrop(ctx, bed.crop, bed.stage, cx, cy, time, bed.withered);
  if (bed.weed) {
    ctx.fillStyle = COLOURS.weed;
    for (const [dx, dy] of [[-30, -8], [-18, 4], [24, -6], [32, 6]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 5, 12, dx > 0 ? 0.4 : -0.4, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, '🌿 weed!', cx, y + 16, 12, '#c8f0b0', 'center');
  }
  if (bed.pest) {
    const wiggle = Math.sin(time * 8 + index) * 4;
    ctx.fillStyle = '#7b2fbe';
    ctx.beginPath(); ctx.arc(cx + wiggle, cy - 30, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx + wiggle - 2, cy - 32, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + wiggle + 2, cy - 32, 1.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, '🐞 aphids!', cx, y + 16, 12, '#e0b3ff', 'center');
  }
  if (bed.crop && bed.stage < 3 && !bed.withered) {
    // Growth + moisture bars under the bed.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    roundRect(ctx, x + 10, y + CONFIG.bedHeight - 14, CONFIG.bedWidth - 20, 5, 2); ctx.fill();
    ctx.fillStyle = '#7ec850';
    roundRect(ctx, x + 10, y + CONFIG.bedHeight - 14, (CONFIG.bedWidth - 20) * Math.min(1, bed.growth), 5, 2); ctx.fill();
    ctx.fillStyle = COLOURS.water;
    roundRect(ctx, x + 10, y + CONFIG.bedHeight - 7, (CONFIG.bedWidth - 20) * bed.water, 3, 1); ctx.fill();
  }
  if (bed.crop && bed.stage >= 3 && !bed.withered) {
    text(ctx, 'READY!', cx, y + 16, 13, '#ffe14d', 'center');
  }
  if (hovered) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
    roundRect(ctx, x - 4, y - 4, CONFIG.bedWidth + 8, CONFIG.bedHeight + 8, 10); ctx.stroke();
  }
  // Keyboard cursor.
  if (world.cursor === index) {
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    roundRect(ctx, x - 8, y - 8, CONFIG.bedWidth + 16, CONFIG.bedHeight + 16, 12); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawGarden(ctx, world, time, mouse) {
  // Grass + a few flowers around the beds.
  ctx.fillStyle = COLOURS.grass;
  ctx.fillRect(0, 108, 608, 340);
  ctx.fillStyle = COLOURS.grassDark;
  for (let i = 0; i < 10; i += 1) {
    const fx = 20 + ((i * 173) % 580);
    const fy = 116 + ((i * 97) % 320);
    ctx.beginPath(); ctx.arc(fx, fy, 3, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < world.beds.length; i += 1) drawBed(ctx, world, i, time, mouse);
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3aa7e0';
  roundRect(ctx, -14, -12, 28, 24, 6); ctx.fill();
  ctx.fillStyle = '#2b8bc4';
  ctx.fillRect(-14, -12, 28, 6);
  ctx.strokeStyle = '#2b8bc4'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-14, -6); ctx.quadraticCurveTo(-28, -10, -26, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -4); ctx.quadraticCurveTo(28, 2, 26, 12); ctx.stroke();
  ctx.fillStyle = '#7cc7ee';
  ctx.beginPath(); ctx.arc(26, 12, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawShop(ctx, world, mouse) {
  const x = SHOP_X;
  let y = 108;
  ctx.fillStyle = COLOURS.panel;
  roundRect(ctx, x, y, SHOP_W, 340, 12); ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, x, y, SHOP_W, 340, 12); ctx.stroke();
  text(ctx, '🛒 Seed shop — click to buy', x + 14, y + 26, 16, COLOURS.text);
  y += 40;
  for (const cropId of CROP_ORDER) {
    const crop = CROPS[cropId];
    const owned = world.seeds[cropId];
    const afford = world.coins >= crop.seedPrice;
    const selected = world.selectedCrop === cropId && world.tool === 'seed';
    const h = 62;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fff';
    roundRect(ctx, x + 10, y, SHOP_W - 20, h, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 2; roundRect(ctx, x + 10, y, SHOP_W - 20, h, 8); ctx.stroke(); }
    text(ctx, crop.emoji, x + 22, y + 34, 26, '#000', 'left', false);
    text(ctx, `${crop.name}  ${crop.seedPrice}🪙`, x + 58, y + 24, 15, afford ? COLOURS.text : '#b05555');
    text(ctx, `${crop.blurb} · sells ${crop.sellPrice}🪙${crop.season === world.season.name ? ' · ×2 this season!' : ''}`, x + 58, y + 44, 11, COLOURS.muted, 'left', false);
    text(ctx, `owned: ${owned}`, x + SHOP_W - 22, y + 24, 13, COLOURS.text, 'right');
    y += h + 8;
  }
  // Tools row.
  text(ctx, '🧰 Tools — keys 1-4', x + 14, y + 18, 14, COLOURS.text);
  const tools = [
    { id: 'seed', label: '🌱 Plant', key: '1' },
    { id: 'can', label: '💧 Water', key: '2' },
    { id: 'trowel', label: '⛏️ Clear', key: '3' },
    { id: 'hand', label: '✋ Harvest', key: '4' },
  ];
  let tx = x + 10;
  for (const tool of tools) {
    const w = 68;
    const active = world.tool === tool.id;
    ctx.fillStyle = active ? '#bfe3ff' : '#eef3f7';
    roundRect(ctx, tx, y + 28, w, 34, 8); ctx.fill();
    if (active) { ctx.strokeStyle = '#3aa7e0'; ctx.lineWidth = 2; roundRect(ctx, tx, y + 28, w, 34, 8); ctx.stroke(); }
    text(ctx, tool.label, tx + w / 2, y + 50, 12, COLOURS.text, 'center');
    tx += w + 6;
  }
  // The watering can in hand: shown big in the sidebar whenever it is
  // the active tool, and it follows the mouse over the garden.
  if (world.tool === 'can') {
    drawWateringCan(ctx, x + SHOP_W - 40, y + 72, 0.9, -0.3);
    text(ctx, '💧 watering can in hand', x + 14, y + 76, 12, '#2b8bc4', 'left', false);
  }
}

function drawInventory(ctx, world) {
  const y = BOTTOM_Y;
  ctx.fillStyle = COLOURS.panel;
  ctx.fillRect(0, y, CONFIG.width, CONFIG.height - y);
  ctx.fillStyle = COLOURS.panelEdge;
  ctx.fillRect(0, y, CONFIG.width, 2);
  text(ctx, '🎒 Seed inventory', 36, y + 28, 16, COLOURS.text);
  let x = 36;
  for (const cropId of CROP_ORDER) {
    const crop = CROPS[cropId];
    text(ctx, `${crop.emoji} ${crop.name}: ${world.seeds[cropId]} seeds`, x, y + 52, 14, COLOURS.text, 'left', false);
    x += 170;
  }
  text(ctx, '🧺 Harvest', 36, y + 80, 16, COLOURS.text);
  x = 36;
  for (const cropId of CROP_ORDER) {
    const crop = CROPS[cropId];
    text(ctx, `${crop.emoji} ${world.harvestedByCrop[cropId]} harvested`, x, y + 104, 14, COLOURS.text, 'left', false);
    x += 170;
  }
  text(ctx, `Total harvests: ${world.harvests} · Coins earned: ${world.coinsEarned}🪙`, 560, y + 80, 14, COLOURS.text, 'left', false);
  text(ctx, 'Click a bed: plant / water / harvest / clear  ·  1-4 tools  ·  N next day  ·  P pause  ·  M mute', 36, y + 132, 13, COLOURS.muted, 'left', false);
  if (world.message && world.messageTime > 0) {
    text(ctx, world.message, 560, y + 28, 14, '#b05555', 'left', false);
  }
}

function drawCursorTool(ctx, world, mouse) {
  if (!mouse) return;
  if (world.tool === 'can') {
    drawWateringCan(ctx, mouse.x + 6, mouse.y - 6, 0.8, -0.4);
    ctx.fillStyle = '#3aa7e0';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath(); ctx.arc(mouse.x + 22 + i * 5, mouse.y + 14 + i * 4, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (world.tool === 'seed') {
    text(ctx, CROPS[world.selectedCrop].emoji, mouse.x + 8, mouse.y - 8, 20, '#000', 'left', false);
  }
}

function drawFloaters(ctx, world) {
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x, f.y, 14, f.colour, 'center');
  }
  ctx.globalAlpha = 1;
}

function gradeFor(score) {
  if (score >= 400) return 'S — Master Gardener!';
  if (score >= 250) return 'A — Green Thumb!';
  if (score >= 120) return 'B — Budding Gardener';
  return 'C — Keep digging!';
}

function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(20,40,20,0.45)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 180, 90, 600, 400, 18); ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge; ctx.lineWidth = 3;
  roundRect(ctx, 180, 90, 600, 400, 18); ctx.stroke();
  text(ctx, '🌻', 480, 180, 56, '#000', 'center', false);
  text(ctx, 'Sunlit Sprouts', 480, 230, 44, COLOURS.text, 'center');
  text(ctx, 'A cozy gardening game — plant, water, harvest, repeat.', 480, 264, 16, COLOURS.muted, 'center', false);
  text(ctx, '🥕 Carrots grow fast · 🍅 Tomatoes pay steady · 🎃 Pumpkins pay big', 480, 300, 15, COLOURS.text, 'center', false);
  text(ctx, 'Each season doubles one crop. Weeds and aphids will test you.', 480, 326, 15, COLOURS.text, 'center', false);
  text(ctx, 'Click a bed to plant · 1-4 pick a tool · N ends the day', 480, 356, 14, COLOURS.muted, 'center', false);
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) text(ctx, '▶  Press Enter or click to start', 480, 410, 20, '#2f7a33', 'center');
  if (world.best > 0) text(ctx, `Best score: ${world.best}`, 480, 448, 14, COLOURS.muted, 'center', false);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,40,20,0.5)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  text(ctx, '⏸ Paused', 480, 280, 36, '#fff', 'center');
  text(ctx, 'Press P to keep gardening', 480, 320, 16, '#fff', 'center', false);
}

function drawEnd(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 200, 80, 560, 420, 18); ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge; ctx.lineWidth = 3;
  roundRect(ctx, 200, 80, 560, 420, 18); ctx.stroke();
  text(ctx, '🍂 Season\'s End', 480, 150, 36, COLOURS.text, 'center');
  text(ctx, `You gardened through ${CONFIG.totalDays} days of Spring, Summer and Autumn.`, 480, 186, 15, COLOURS.muted, 'center', false);
  text(ctx, `🌾 Harvests: ${world.harvests}`, 480, 240, 20, COLOURS.text, 'center');
  text(ctx, `🪙 Coins earned: ${world.coinsEarned}   ·   💰 Coins left: ${world.coins}`, 480, 276, 20, COLOURS.text, 'center');
  text(ctx, `🌿 Weeds cleared: ${world.stats.weedsCleared}   ·   🐞 Pests shooed: ${world.stats.pestsCleared}`, 480, 312, 16, COLOURS.text, 'center', false);
  text(ctx, `⭐ Final score: ${world.score}`, 480, 356, 24, '#8a6d00', 'center');
  text(ctx, gradeFor(world.score), 480, 392, 20, '#2f7a33', 'center');
  text(ctx, 'Press R or Enter to plant a new garden', 480, 448, 16, COLOURS.muted, 'center', false);
}

export function drawGame(ctx, world, state, time, mouse) {
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
  sky.addColorStop(0, world.season.sky);
  sky.addColorStop(0.35, '#cfeec0');
  sky.addColorStop(1, COLOURS.grass);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  drawSun(ctx, time);
  drawTopBar(ctx, world);
  drawCalendar(ctx, world);
  drawGarden(ctx, world, time, mouse);
  drawShop(ctx, world, mouse);
  drawInventory(ctx, world);
  drawFloaters(ctx, world);
  if (state === 'playing') drawCursorTool(ctx, world, mouse);
  if (state === 'title') drawTitle(ctx, world, time);
  else if (state === 'paused') drawPaused(ctx);
  else if (state === 'end') drawEnd(ctx, world);
}
