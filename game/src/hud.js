// Heads-up display: title, coins, clock, spot tabs, meters, banners.
// Big type and hard contrast — the dossier screenshots get shrunk, so
// every number here has to survive at contact-sheet size.

import { SPOTS } from './casting.js';
import { clockText } from './log.js';
import { drawFish } from './fish.js';

export function spotTabRects() {
  return SPOTS.map((spot, i) => ({ spot: i, x: 424 + i * 142, y: 9, w: 134, h: 40 }));
}
export function shopButtonRect() {
  return { x: 856, y: 9, w: 104, h: 40 };
}

export function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(18,12,40,0.78)';
  ctx.fillRect(0, 0, 1280, 58);
  ctx.fillStyle = 'rgba(255,190,120,0.65)';
  ctx.fillRect(0, 58, 1280, 2);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText('DUSKWATER', 18, 38);
  ctx.fillStyle = '#ffb37a';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('LAST CAST', 190, 38);

  // Coins + clock
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(300, 29, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5c10';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('c', 300, 34);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff4e2';
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText(String(state.coins), 318, 38);
  ctx.fillStyle = 'rgba(240,230,255,0.9)';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(clockText(state), 364, 38);

  // Spot tabs
  for (const rect of spotTabRects()) {
    const active = state.spot === rect.spot;
    ctx.fillStyle = active ? '#e4572e' : 'rgba(255,255,255,0.12)';
    ctx.strokeStyle = active ? '#ffd9a0' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#ffffff' : 'rgba(240,230,255,0.88)';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(SPOTS[rect.spot].name, rect.x + rect.w / 2, rect.y + 27);
    ctx.textAlign = 'left';
  }

  const sb = shopButtonRect();
  ctx.fillStyle = state.shopOpen ? '#e4572e' : 'rgba(255,210,62,0.2)';
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(sb.x, sb.y, sb.w, sb.h, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOP [B]', sb.x + sb.w / 2, sb.y + 27);
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(240,230,255,0.92)';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${state.catches.length} caught · ${state.dayValue} coins today`, 1262, 38);
  ctx.textAlign = 'left';
}

export function drawSpotHint(ctx, state) {
  ctx.fillStyle = 'rgba(18,12,40,0.62)';
  ctx.beginPath();
  ctx.roundRect(16, 660, 430, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9c8';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${SPOTS[state.spot].name} — ${SPOTS[state.spot].hint}`, 30, 689);
}

export function drawPrompt(ctx, state) {
  let text = '';
  if (state.shopOpen) text = '';
  else if (state.mode === 'idle') text = 'HOLD mouse / SPACE to cast';
  else if (state.mode === 'charging') text = 'Release to throw!';
  else if (state.mode === 'waiting') text = 'Watch the bobber… nibbles lie.';
  else if (state.mode === 'bite') text = 'STRIKE! Click / SPACE now!';
  else if (state.mode === 'reeling') {
    text = state.running ? 'IT RUNS — let go of the line!' : 'HOLD to reel it in';
  } else if (state.mode === 'caught') text = 'What a fish.';
  if (state.messageT > 0 && state.message) text = state.message;
  if (!text) return;
  ctx.font = '800 25px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 44;
  const x = 486 - w / 2;
  ctx.fillStyle = state.mode === 'bite' ? 'rgba(160,40,16,0.88)' : 'rgba(18,12,40,0.78)';
  ctx.strokeStyle = state.mode === 'bite' ? '#ffd23e' : 'rgba(255,190,120,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, 596, w, 48, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff7e8';
  ctx.textAlign = 'center';
  ctx.fillText(text, 486, 629);
  ctx.textAlign = 'left';
}

export function drawPowerMeter(ctx, state) {
  if (state.mode !== 'charging') return;
  const x = 300, y = 540, w = 372, h = 26;
  ctx.fillStyle = 'rgba(18,12,40,0.8)';
  ctx.beginPath();
  ctx.roundRect(x - 12, y - 40, w + 24, h + 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAST POWER', x, y - 14);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a');
  grad.addColorStop(0.6, '#ffd23e');
  grad.addColorStop(1, '#e4572e');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, (w * state.power) / 100, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

export function drawTensionMeter(ctx, state) {
  if (state.mode !== 'reeling' || !state.fight) return;
  const x = 300, y = 506, w = 372, h = 24;
  ctx.fillStyle = 'rgba(18,12,40,0.82)';
  ctx.beginPath();
  ctx.roundRect(x - 12, y - 42, w + 24, h + 92, 12);
  ctx.fill();
  ctx.fillStyle = state.tension > 75 ? '#ff8a70' : '#ffd9a0';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.running ? 'LINE TENSION — IT RUNS!' : 'LINE TENSION', x, y - 16);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a');
  grad.addColorStop(0.55, '#ffd23e');
  grad.addColorStop(0.82, '#f07a2e');
  grad.addColorStop(1, '#e23b2e');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, (w * Math.min(100, state.tension)) / 100, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  // Distance remaining: the fish is coming home.
  ctx.fillStyle = 'rgba(240,230,255,0.92)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`Fish ${Math.max(0, state.fight.dist).toFixed(0)} m out`, x, y + h + 26);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x + 150, y + h + 12, w - 150, 10);
  ctx.fillStyle = '#7fb6d9';
  ctx.fillRect(x + 150, y + h + 12, ((w - 150) * Math.max(0, 100 - state.fight.dist)) / 100, 10);
}

export function drawCatchBanner(ctx, state) {
  if (state.mode !== 'caught' || !state.lastCatch) return;
  const c = state.lastCatch;
  const w = 560, h = 128, x = 486 - w / 2, y = 96;
  ctx.fillStyle = 'rgba(24,16,48,0.92)';
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  drawFish(ctx, x + 98, y + 62, 132, c.species, -0.08, 1.2);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText('CAUGHT!', x + 196, y + 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText(c.species.name, x + 196, y + 76);
  ctx.fillStyle = '#ffb37a';
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText(`${c.kg.toFixed(2)} kg   +${c.coins} coins`, x + 196, y + 108);
}
