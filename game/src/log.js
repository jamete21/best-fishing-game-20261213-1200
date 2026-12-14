// The day log and the tackle shop. The log is the scoreboard of the
// evening: every fish, its weight, and what it earned. Coins buy gear
// that genuinely changes the next cast.

import { drawFish } from './fish.js';

export const LOG_X = 972;
export const LOG_W = 292;

export const SHOP = [
  {
    id: 'rod', name: 'Longer Rod', key: 'Q', max: 3,
    blurb: 'Casts farther into each spot',
    costs: [60, 130, 240],
  },
  {
    id: 'bait', name: 'Lively Bait', key: 'W', max: 3,
    blurb: 'Faster bites, rarer fish',
    costs: [50, 115, 210],
  },
  {
    id: 'line', name: 'Braided Line', key: 'E', max: 3,
    blurb: 'Tension builds far slower',
    costs: [55, 120, 225],
  },
];

export function recordCatch(state, fight) {
  const entry = {
    species: fight.species, kg: fight.kg, coins: fight.coins,
    spot: state.spot, clock: clockText(state),
  };
  state.catches.unshift(entry);
  state.coins += fight.coins;
  state.dayValue += fight.coins;
  if (fight.kg > state.bestKg) state.bestKg = fight.kg;
  return entry;
}

export function clockText(state) {
  const mins = 18 * 60 + state.dusk * 125; // 18:00 → 20:05
  const hh = Math.floor(mins / 60);
  const mm = Math.floor(mins % 60);
  return `${hh}:${String(mm).padStart(2, '0')}`;
}

export function buyGear(state, id) {
  const item = SHOP.find((s) => s.id === id);
  const level = state.gear[id];
  if (!item || level >= item.max) return 'maxed';
  const cost = item.costs[level];
  if (state.coins < cost) return 'poor';
  state.coins -= cost;
  state.gear[id] += 1;
  return 'bought';
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(22,16,44,${alpha})`;
  ctx.strokeStyle = 'rgba(255,190,120,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

export function drawLogPanel(ctx, state) {
  const x = LOG_X, y = 68, w = LOG_W, h = 634;
  panel(ctx, x, y, w, h, 0.93);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText("TODAY'S CATCH", x + 20, y + 38);
  ctx.fillStyle = '#ffb37a';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`${state.catches.length} fish · ${state.dayValue} coins earned`, x + 20, y + 64);
  ctx.strokeStyle = 'rgba(255,190,120,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 76);
  ctx.lineTo(x + w - 18, y + 76);
  ctx.stroke();

  if (state.catches.length === 0) {
    ctx.fillStyle = 'rgba(240,230,255,0.75)';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('Nothing yet.', x + 20, y + 116);
    ctx.fillText('The lake is waiting…', x + 20, y + 142);
  }

  const rows = state.catches.slice(0, 7);
  rows.forEach((c, i) => {
    const ry = y + 92 + i * 62;
    if (i === 0) {
      ctx.fillStyle = 'rgba(255,170,90,0.16)';
      ctx.beginPath();
      ctx.roundRect(x + 10, ry, w - 20, 56, 10);
      ctx.fill();
    }
    drawFish(ctx, x + 48, ry + 29, 58, c.species, 0, 0.6);
    ctx.fillStyle = '#fff4e2';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(c.species.name, x + 96, ry + 26);
    ctx.fillStyle = 'rgba(240,230,255,0.82)';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(`${c.kg.toFixed(2)} kg · ${c.clock}`, x + 96, ry + 48);
    ctx.fillStyle = '#ffd23e';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`+${c.coins}`, x + w - 20, ry + 34);
    ctx.textAlign = 'left';
  });

  // Footer: best fish + gear summary, the day's story so far.
  const fy = y + h - 74;
  ctx.strokeStyle = 'rgba(255,190,120,0.4)';
  ctx.beginPath();
  ctx.moveTo(x + 18, fy - 16);
  ctx.lineTo(x + w - 18, fy - 16);
  ctx.stroke();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(state.bestKg > 0 ? `Best fish: ${state.bestKg.toFixed(2)} kg` : 'Best fish: —', x + 20, fy + 8);
  ctx.fillStyle = 'rgba(240,230,255,0.85)';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(`Rod Lv${state.gear.rod} · Bait Lv${state.gear.bait} · Line Lv${state.gear.line}`, x + 20, fy + 34);
  ctx.fillStyle = '#ffb37a';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('Press B for the tackle shop', x + 20, fy + 58);
}

export function shopRowRects() {
  return SHOP.map((item, i) => ({ id: item.id, x: 300, y: 244 + i * 112, w: 560, h: 100 }));
}

export function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(10,8,28,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 272, 128, 616, 492, 0.94);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText('TACKLE SHOP', 304, 186);
  ctx.fillStyle = '#ffd23e';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${state.coins} coins`, 856, 186);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(240,230,255,0.85)';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('Spend the day\'s earnings before dark. Click a row or press its key.', 304, 218);

  for (const rect of shopRowRects()) {
    const item = SHOP.find((s) => s.id === rect.id);
    const level = state.gear[item.id];
    const maxed = level >= item.max;
    const cost = maxed ? null : item.costs[level];
    const afford = !maxed && state.coins >= cost;
    ctx.fillStyle = afford ? 'rgba(255,170,90,0.2)' : 'rgba(255,255,255,0.06)';
    ctx.strokeStyle = afford ? 'rgba(255,200,120,0.8)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff4e2';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText(`${item.name}  Lv${level}`, rect.x + 22, rect.y + 40);
    // Level pips
    for (let p = 0; p < item.max; p++) {
      ctx.fillStyle = p < level ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(rect.x + 330 + p * 26, rect.y + 31, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(240,230,255,0.85)';
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(item.blurb, rect.x + 22, rect.y + 72);
    ctx.textAlign = 'right';
    if (maxed) {
      ctx.fillStyle = '#9fe8a8';
      ctx.font = '800 23px system-ui, sans-serif';
      ctx.fillText('MAXED', rect.x + rect.w - 22, rect.y + 58);
    } else {
      ctx.fillStyle = afford ? '#ffd23e' : '#ff9a8a';
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.fillText(`${cost} coins`, rect.x + rect.w - 22, rect.y + 48);
      ctx.fillStyle = 'rgba(240,230,255,0.75)';
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(`press ${item.key}`, rect.x + rect.w - 22, rect.y + 74);
    }
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#ffb37a';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Press B or Esc to return to the water', 304, 600);
}
