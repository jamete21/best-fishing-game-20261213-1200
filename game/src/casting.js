// Casting, bobber behaviour, the bite, and the tension reel fight.
// Reading the water matters: nibbles are fakes, only the plunge with
// the "!" is a real take, and holding through a run snaps the line.

import { pickSpecies, rollCatch } from './fish.js';

export const SPOTS = [
  { name: 'THE DOCK', hint: 'Perch & carp, gentle', castX: [392, 540], castY: [520, 600] },
  { name: 'THE REEDS', hint: 'Pike & ember koi', castX: [548, 672], castY: [540, 626] },
  { name: 'THE DEEP', hint: 'Catfish & moon trout', castX: [726, 928], castY: [536, 640] },
];

export function beginCharge(state) {
  if (state.mode !== 'idle') return;
  state.mode = 'charging';
  state.power = 0;
  state.powerDir = 1;
  state.message = '';
}

export function updateCharge(state, dt) {
  state.power += state.powerDir * dt * 95;
  if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
  if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
}

export function releaseCast(state, rng) {
  const spot = SPOTS[state.spot];
  const reach = 0.25 + (state.power / 100) * 0.75 + state.gear.rod * 0.05;
  const tx = spot.castX[0] + (spot.castX[1] - spot.castX[0]) * Math.min(1, reach);
  const ty = spot.castY[0] + (spot.castY[1] - spot.castY[0]) * (0.35 + rng() * 0.65);
  state.bobber = {
    x: state.rodTip.x, y: state.rodTip.y,
    fromX: state.rodTip.x, fromY: state.rodTip.y,
    tx, ty, t: 0, dip: 0,
  };
  state.mode = 'flying';
  state.castPower = state.power;
}

export function updateFlight(state, dt) {
  const b = state.bobber;
  b.t += dt * 1.5;
  const t = Math.min(1, b.t);
  b.x = b.fromX + (b.tx - b.fromX) * t;
  b.y = b.fromY + (b.ty - b.fromY) * t - Math.sin(t * Math.PI) * 130;
  if (b.t >= 1) {
    b.x = b.tx; b.y = b.ty;
    state.mode = 'waiting';
    scheduleBite(state);
    state.ripples.push({ x: b.x, y: b.y, r: 6, a: 0.75 });
    spawnSplash(state, b.x, b.y, 7);
  }
}

function scheduleBite(state) {
  // Livelier bait and deeper dusk shorten the wait; the Deep is slower
  // but pays for the patience.
  const spotDelay = [0, 0.7, 1.6][state.spot];
  const base = 2.6 + state.rng() * 4.2 + spotDelay;
  state.biteIn = Math.max(1.1, base - state.gear.bait * 0.55 - state.dusk * 0.7);
  state.nibblesLeft = Math.floor(state.rng() * 3);
  state.nibbleIn = 0.8 + state.rng() * 1.4;
  state.bobber.dip = 0;
}

export function updateWaiting(state, dt) {
  const b = state.bobber;
  b.dip = Math.max(0, b.dip - dt * 3.2);
  state.biteIn -= dt;
  if (state.nibblesLeft > 0) {
    state.nibbleIn -= dt;
    if (state.nibbleIn <= 0 && state.biteIn > 0.7) {
      // A teasing nibble: small dip, small ripple, no "!".
      b.dip = 0.45;
      state.ripples.push({ x: b.x, y: b.y, r: 4, a: 0.5 });
      state.nibblesLeft -= 1;
      state.nibbleIn = 0.9 + state.rng() * 1.6;
    }
  }
  if (state.biteIn <= 0) {
    state.mode = 'bite';
    // Livelier bait is taken more confidently: a slightly wider window.
    state.hookWindow = 0.95 + state.gear.bait * 0.08;
    b.dip = 1;
    state.ripples.push({ x: b.x, y: b.y, r: 10, a: 0.9 });
    spawnSplash(state, b.x, b.y, 10);
  }
}

export function updateBite(state, dt) {
  state.bobber.dip = 1;
  state.hookWindow -= dt;
  if (state.hookWindow <= 0) {
    state.mode = 'idle';
    state.bobber = null;
    state.message = 'Too slow — it spat the hook.';
    state.messageT = 2.6;
  }
}

export function hookAttempt(state) {
  if (state.mode === 'waiting') {
    // Struck at a nibble: the fish is gone and the cast is wasted.
    state.mode = 'idle';
    state.bobber = null;
    state.message = 'Struck too early — that was only a nibble.';
    state.messageT = 2.6;
    return;
  }
  if (state.mode !== 'bite') return;
  const species = pickSpecies(state.spot, state.dusk, state.gear.bait, state.rng);
  const caught = rollCatch(species, state.rng);
  state.fight = {
    species, kg: caught.kg, coins: caught.coins,
    dist: 62 + state.castPower * 0.3, // farther cast, longer fight
    x: state.bobber.x, y: state.bobber.y,
  };
  state.tension = 26;
  state.running = false;
  state.runIn = 1.1 + state.rng() * 1.4;
  state.runFor = 0;
  state.mode = 'reeling';
  state.message = 'Hooked! Hold to reel — ease off when it runs.';
  state.messageT = 3;
}

export function updateReel(state, dt, holding) {
  const f = state.fight;
  const strength = f.species.fight * (0.75 + f.kg / f.species.maxKg * 0.6);
  const lineBonus = 1 + state.gear.line * 0.22;

  // The fish surges in bursts. The splash and the taut line warn you.
  if (state.running) {
    state.runFor -= dt;
    if (state.runFor <= 0) {
      state.running = false;
      state.runIn = 1.0 + state.rng() * 1.6;
    }
  } else {
    state.runIn -= dt;
    if (state.runIn <= 0) {
      state.running = true;
      state.runFor = 0.7 + state.rng() * 0.8;
      spawnSplash(state, f.x, f.y, 12);
      state.ripples.push({ x: f.x, y: f.y, r: 12, a: 0.9 });
    }
  }

  if (holding) {
    const gain = state.running ? 7 : 26 - strength * 5;
    f.dist -= Math.max(3, gain) * dt;
    const strain = (state.running ? 46 : 17) * strength / lineBonus;
    state.tension += strain * dt;
  } else {
    state.tension -= 34 * dt;
    f.dist += (state.running ? 13 : 3.5) * dt; // slack line, fish takes water
  }
  state.tension = Math.max(0, state.tension);
  f.dist = Math.min(105, f.dist);

  // Fish position slides toward the dock as distance closes.
  const homeX = 318, homeY = 512;
  const startX = state.bobber ? state.bobber.tx : 700;
  const startY = state.bobber ? state.bobber.ty : 580;
  const k = Math.max(0, Math.min(1, f.dist / 92));
  f.x = homeX + (startX - homeX) * k + Math.sin(state.t * 7) * (state.running ? 9 : 4);
  f.y = homeY + (startY - homeY) * k + Math.sin(state.t * 9) * 3;
  if (state.rng() < dt * 2.4) {
    state.ripples.push({ x: f.x, y: f.y, r: 5, a: 0.55 });
  }

  if (state.tension >= 100) {
    state.mode = 'idle';
    state.fight = null;
    state.bobber = null;
    state.tension = 0;
    state.message = 'The line snapped! Ease off during a run.';
    state.messageT = 3;
    return 'snapped';
  }
  if (f.dist <= 0) return 'landed';
  return null;
}

export function spawnSplash(state, x, y, count) {
  for (let i = 0; i < count; i++) {
    state.drops.push({
      x: x + (state.rng() - 0.5) * 26,
      y: y - state.rng() * 6,
      vx: (state.rng() - 0.5) * 130,
      vy: -(70 + state.rng() * 150),
      r: 1.6 + state.rng() * 2.6,
      life: 0.55 + state.rng() * 0.3,
    });
  }
}

export function drawLineAndBobber(ctx, state) {
  const tip = state.rodTip;
  ctx.lineCap = 'round';
  if (state.mode === 'reeling' && state.fight) {
    const f = state.fight;
    const taut = state.tension / 100;
    ctx.strokeStyle = taut > 0.78 ? 'rgba(255,120,90,0.95)' : 'rgba(240,244,255,0.9)';
    ctx.lineWidth = 1.6 + taut * 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + f.x) / 2, (tip.y + f.y) / 2 + 26 * (1 - taut), f.x, f.y - 6);
    ctx.stroke();
    return;
  }
  if (!state.bobber) {
    // Idle: hook dangles from the rod tip, swaying.
    const sway = Math.sin(state.t * 1.8) * 7;
    ctx.strokeStyle = 'rgba(240,244,255,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x + sway, tip.y + 74);
    ctx.stroke();
    drawBobber(ctx, tip.x + sway, tip.y + 80, 0);
    return;
  }
  const b = state.bobber;
  ctx.strokeStyle = 'rgba(240,244,255,0.88)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = state.mode === 'flying' ? 10 : 44;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) + sag, b.x, b.y - 8);
  ctx.stroke();
  if (state.mode !== 'flying') drawBobber(ctx, b.x, b.y + b.dip * 13 + Math.sin(state.t * 2.4) * 2, b.dip);
  else drawBobber(ctx, b.x, b.y, 0);

  if (state.mode === 'bite') {
    // The unmissable take signal.
    const pulse = 1 + Math.sin(state.t * 18) * 0.12;
    ctx.save();
    ctx.translate(b.x, b.y - 62);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd23e';
    ctx.strokeStyle = '#7a2c10';
    ctx.lineWidth = 5;
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('!', 0, 0);
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}

function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath();
  ctx.arc(0, 0, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1.6, -24, 3.2, 15);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(0, -26, 4, 0, Math.PI * 2);
  ctx.fill();
  if (dip > 0.2) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 4, 17, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
