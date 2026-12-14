// Duskwater: Last Cast — entry point. Wires input, the game loop,
// scene composition, and the deterministic ?shot= staging used for
// dossier screenshots (same render path as real play, frozen state).

import { W, H, drawSky, drawWater, drawReeds, drawDockAndAngler, drawRipple, drawSplash } from './lake.js';
import { speciesById, drawFish } from './fish.js';
import {
  beginCharge, updateCharge, releaseCast, updateFlight, updateWaiting,
  updateBite, hookAttempt, updateReel, drawLineAndBobber, spawnSplash,
} from './casting.js';
import { drawLogPanel, drawShop, recordCatch, buyGear, shopRowRects } from './log.js';
import {
  drawHud, drawSpotHint, drawPrompt, drawPowerMeter,
  drawTensionMeter, drawCatchBanner, spotTabRects, shopButtonRect,
} from './hud.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function freshState(rng) {
  return {
    rng, t: 0, dusk: 0.22, mode: 'idle', spot: 1,
    power: 0, powerDir: 1, castPower: 0,
    bobber: null, biteIn: 0, nibbleIn: 0, nibblesLeft: 0, hookWindow: 0,
    fight: null, tension: 0, running: false, runIn: 0, runFor: 0,
    catches: [], coins: 40, dayValue: 0, bestKg: 0,
    gear: { rod: 0, bait: 0, line: 0 },
    shopOpen: false, message: '', messageT: 0, lastCatch: null,
    caughtT: 0, rodTip: { x: 322, y: 324 },
    ripples: [], drops: [], jumper: null, jumperIn: 3,
    heldFish: null,
  };
}

const state = freshState(mulberry((Math.random() * 1e9) | 0));
let holding = false;

function landFish() {
  const entry = recordCatch(state, state.fight);
  state.lastCatch = entry;
  state.heldFish = { species: entry.species, kg: entry.kg };
  state.fight = null;
  state.bobber = null;
  state.tension = 0;
  state.mode = 'caught';
  state.caughtT = 3.4;
  spawnSplash(state, 330, 500, 16);
}

function update(dt) {
  state.t += dt;
  state.dusk = Math.min(1, state.dusk + dt / 420); // ~7 minutes to night
  if (state.messageT > 0) state.messageT -= dt;

  for (const r of state.ripples) { r.r += dt * 46; r.a -= dt * 0.55; }
  state.ripples = state.ripples.filter((r) => r.a > 0);
  for (const d of state.drops) {
    d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 620 * dt; d.life -= dt;
  }
  state.drops = state.drops.filter((d) => d.life > 0);

  updateJumper(dt);
  if (state.shopOpen) return;

  if (state.mode === 'charging') updateCharge(state, dt);
  else if (state.mode === 'flying') updateFlight(state, dt);
  else if (state.mode === 'waiting') updateWaiting(state, dt);
  else if (state.mode === 'bite') updateBite(state, dt);
  else if (state.mode === 'reeling') {
    if (updateReel(state, dt, holding) === 'landed') landFish();
  } else if (state.mode === 'caught') {
    state.caughtT -= dt;
    if (state.caughtT <= 0) { state.mode = 'idle'; state.heldFish = null; }
  }
}

// Ambient fish leaping out of the dusk water, just for the joy of it.
function updateJumper(dt) {
  if (!state.jumper) {
    state.jumperIn -= dt;
    if (state.jumperIn <= 0) {
      const ids = ['perch', 'carp', 'koi', 'trout'];
      state.jumper = {
        species: speciesById(ids[(state.rng() * ids.length) | 0]),
        x: 430 + state.rng() * 460, y: 540 + state.rng() * 70,
        t: 0, len: 92 + state.rng() * 46,
      };
      spawnSplash(state, state.jumper.x, state.jumper.y, 9);
    }
    return;
  }
  state.jumper.t += dt * 1.35;
  if (state.jumper.t >= 1) {
    spawnSplash(state, state.jumper.x + 66, state.jumper.y, 11);
    state.ripples.push({ x: state.jumper.x + 66, y: state.jumper.y, r: 8, a: 0.8 });
    state.jumper = null;
    state.jumperIn = 2.5 + state.rng() * 4;
  }
}

function drawJumper() {
  const j = state.jumper;
  if (!j) return;
  const t = j.t;
  const x = j.x + t * 66;
  const y = j.y - Math.sin(t * Math.PI) * 92;
  const angle = -0.85 + t * 1.7;
  drawFish(ctx, x, y, j.len, j.species, angle, state.t * 16);
}

function drawFightFish() {
  if (state.mode !== 'reeling' || !state.fight) return;
  const f = state.fight;
  const len = 74 + f.kg * 13;
  // Half out of the water, thrashing against the line.
  drawFish(ctx, f.x, f.y - 12, len, f.species,
    Math.sin(state.t * 10) * 0.35 - 0.15, state.t * 20);
}

function drawHeldFish() {
  if (state.mode !== 'caught' || !state.heldFish) return;
  const sway = Math.sin(state.t * 3.2) * 0.14;
  // Hanging heavy from the line beside the dock, dripping.
  ctx.strokeStyle = 'rgba(240,244,255,0.92)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(state.rodTip.x, state.rodTip.y);
  ctx.lineTo(370, 392);
  ctx.stroke();
  drawFish(ctx, 354, 468, 168, state.heldFish.species, -Math.PI / 2.3 + sway, state.t * 6);
}

function render() {
  drawSky(ctx, state.dusk, state.t);
  drawWater(ctx, state.dusk, state.t);
  for (const r of state.ripples) drawRipple(ctx, r.x, r.y, r.r, Math.max(0, r.a));
  drawReeds(ctx, state.t);
  drawJumper();
  drawFightFish();
  drawDockAndAngler(ctx, state, state.t);
  drawLineAndBobber(ctx, state);
  drawHeldFish();
  drawSplash(ctx, state.drops);
  drawLogPanel(ctx, state);
  drawHud(ctx, state);
  drawSpotHint(ctx, state);
  drawPowerMeter(ctx, state);
  drawTensionMeter(ctx, state);
  drawPrompt(ctx, state);
  drawCatchBanner(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
}

// ---- input ----------------------------------------------------------

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * W,
    y: ((evt.clientY - rect.top) / rect.height) * H,
  };
}
function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function pressStart(p) {
  if (state.shopOpen) {
    for (const rect of shopRowRects()) {
      if (p && inside(p, rect)) { shopFeedback(buyGear(state, rect.id)); return; }
    }
    return;
  }
  if (p) {
    for (const rect of spotTabRects()) {
      if (inside(p, rect) && state.mode === 'idle') { state.spot = rect.spot; return; }
    }
    if (inside(p, shopButtonRect())) { state.shopOpen = true; return; }
  }
  holding = true;
  if (state.mode === 'idle') beginCharge(state);
  else if (state.mode === 'waiting' || state.mode === 'bite') hookAttempt(state);
  else if (state.mode === 'caught') { state.mode = 'idle'; state.heldFish = null; }
}

function pressEnd() {
  holding = false;
  if (state.mode === 'charging') releaseCast(state, state.rng);
}

function shopFeedback(result) {
  if (result === 'poor') { state.message = 'Not enough coins yet — catch more fish.'; state.messageT = 2.4; }
  if (result === 'maxed') { state.message = 'That gear is already maxed.'; state.messageT = 2.4; }
}

canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); pressStart(canvasPos(e)); });
window.addEventListener('pointerup', pressEnd);
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') { e.preventDefault(); pressStart(null); }
  else if (k >= '1' && k <= '3' && state.mode === 'idle' && !state.shopOpen) state.spot = Number(k) - 1;
  else if (k === 'b') state.shopOpen = !state.shopOpen;
  else if (k === 'escape') state.shopOpen = false;
  else if (state.shopOpen && (k === 'q' || k === 'w' || k === 'e')) {
    shopFeedback(buyGear(state, { q: 'rod', w: 'bait', e: 'line' }[k]));
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') pressEnd();
});

// ---- deterministic screenshot staging -------------------------------

function seedLog(entries, coins, gear) {
  state.catches = entries.map(([id, kg, coinsEarned, clock]) => ({
    species: speciesById(id), kg, coins: coinsEarned, spot: state.spot, clock,
  }));
  state.dayValue = entries.reduce((sum, e) => sum + e[2], 0);
  state.bestKg = Math.max(...entries.map((e) => e[1]));
  state.coins = coins;
  state.gear = gear;
}

function stageShot(name) {
  Object.assign(state, freshState(mulberry(20261214)));
  state.t = 12.3;
  if (name === 'cover') {
    state.dusk = 0.45; state.spot = 1; state.mode = 'waiting';
    state.bobber = { x: 612, y: 584, tx: 612, ty: 584, dip: 0.25 };
    state.jumper = { species: speciesById('koi'), x: 668, y: 566, t: 0.42, len: 132 };
    state.ripples = [
      { x: 612, y: 586, r: 26, a: 0.65 }, { x: 668, y: 568, r: 34, a: 0.8 },
      { x: 700, y: 574, r: 16, a: 0.6 },
    ];
    seedLog([['pike', 2.84, 48, '18:41'], ['carp', 3.10, 34, '18:29'],
      ['perch', 0.92, 13, '18:17'], ['koi', 1.46, 61, '18:52']], 196, { rod: 1, bait: 1, line: 0 });
    state.catches.sort((a, b) => b.clock.localeCompare(a.clock));
  } else if (name === 'bite') {
    state.dusk = 0.52; state.spot = 2; state.mode = 'bite';
    state.bobber = { x: 806, y: 592, tx: 806, ty: 592, dip: 1 };
    state.ripples = [{ x: 806, y: 596, r: 40, a: 0.9 }, { x: 806, y: 596, r: 20, a: 0.95 }];
    state.jumper = { species: speciesById('trout'), x: 560, y: 548, t: 0.3, len: 104 };
    seedLog([['catfish', 4.62, 60, '19:02'], ['trout', 1.38, 36, '18:47'],
      ['carp', 2.20, 24, '18:31']], 174, { rod: 1, bait: 0, line: 1 });
  } else if (name === 'catch') {
    state.dusk = 0.62; state.spot = 1; state.mode = 'caught';
    state.heldFish = { species: speciesById('koi'), kg: 3.42 };
    state.lastCatch = { species: speciesById('koi'), kg: 3.42, coins: 144, clock: '19:14' };
    state.ripples = [{ x: 348, y: 548, r: 44, a: 0.8 }, { x: 348, y: 548, r: 22, a: 0.9 }];
    seedLog([['koi', 3.42, 144, '19:14'], ['pike', 2.84, 48, '18:41'],
      ['carp', 3.10, 34, '18:29'], ['perch', 0.92, 13, '18:17']], 311, { rod: 1, bait: 1, line: 1 });
  } else if (name === 'log') {
    state.dusk = 0.74; state.spot = 2; state.mode = 'idle'; state.shopOpen = true;
    seedLog([['trout', 2.18, 57, '19:21'], ['catfish', 5.90, 77, '19:08'],
      ['koi', 1.46, 61, '18:52'], ['pike', 2.84, 48, '18:41'],
      ['carp', 3.10, 34, '18:29'], ['perch', 0.92, 13, '18:17']], 248, { rod: 2, bait: 1, line: 1 });
  }
  // A few frozen splash drops so staged water still feels alive.
  for (let i = 0; i < 14; i++) {
    const cx = name === 'bite' ? 806 : name === 'catch' ? 372 : 690;
    const cy = name === 'catch' ? 522 : 566;
    state.drops.push({
      x: cx + (state.rng() - 0.5) * 70, y: cy - state.rng() * 42,
      vx: 0, vy: 0, r: 1.8 + state.rng() * 2.4, life: 1,
    });
  }
  render();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(shot);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
