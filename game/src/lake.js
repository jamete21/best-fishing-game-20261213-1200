// The dusk lake itself: gradient sky, low sun, mountain and pine
// silhouettes, ember-lit water, the wooden dock, and the angler.
// Pure Canvas 2D shapes — no images, no network.

export const W = 1280;
export const H = 720;
export const HORIZON = 402;
export const DOCK_Y = 486;
export const ANGLER_X = 196;
export const ROD_TIP = { x: 322, y: 318 };

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}

// Deterministic pseudo-random from an integer seed, for stars / ripples
// that must not shimmer randomly between frames.
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSky(ctx, dusk, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, mix([58, 44, 110], [24, 18, 58], dusk));
  sky.addColorStop(0.42, mix([148, 72, 122], [74, 40, 96], dusk));
  sky.addColorStop(0.74, mix([238, 118, 74], [150, 66, 84], dusk));
  sky.addColorStop(1, mix([255, 186, 92], [196, 104, 74], dusk));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, HORIZON + 2);

  // Early stars fade in as dusk deepens.
  if (dusk > 0.25) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const sx = hash(i * 3 + 1) * W;
      const sy = hash(i * 3 + 2) * 210;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.globalAlpha = (dusk - 0.25) * tw * 0.9;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Birds heading home across the last of the light.
  ctx.strokeStyle = 'rgba(30,20,52,0.85)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  const birds = [[238, 148], [292, 128], [346, 156], [742, 118], [796, 140]];
  birds.forEach(([bx, by], i) => {
    const flap = Math.sin(t * 6 + i * 1.3) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  });

  drawMountains(ctx, dusk);
  // Low sun with a soft halo, sinking as dusk progresses.
  const sunX = 612;
  const sunY = lerp(326, 384, dusk);
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,214,140,0.85)');
  halo.addColorStop(0.35, 'rgba(255,150,80,0.35)');
  halo.addColorStop(1, 'rgba(255,120,70,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = mix([255, 226, 160], [255, 170, 110], dusk);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();

  // Thin dusk clouds catching the light.
  ctx.fillStyle = 'rgba(70,40,90,0.55)';
  const clouds = [[150, 120, 300], [640, 86, 380], [980, 150, 320], [380, 196, 240], [820, 230, 280]];
  for (const [cx, cy, cw] of clouds) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw / 2, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.22, cy - 10, cw / 3.2, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,170,110,0.5)';
  for (const [cx, cy, cw] of clouds) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 11, cw / 2.15, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

}

function drawMountains(ctx, dusk) {
  // Far ridge
  ctx.fillStyle = mix([104, 66, 118], [52, 36, 82], dusk);
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  const far = [[0, 330], [150, 268], [300, 322], [470, 252], [640, 318], [800, 276], [960, 330], [1120, 286], [1280, 338]];
  for (const [x, y] of far) ctx.lineTo(x, y);
  ctx.lineTo(W, HORIZON);
  ctx.closePath();
  ctx.fill();
  // Near ridge, darker, with a pine-tree fringe.
  ctx.fillStyle = mix([52, 36, 78], [26, 20, 50], dusk);
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  const near = [[0, 372], [180, 330], [360, 368], [560, 336], [760, 372], [940, 340], [1120, 370], [1280, 352]];
  for (const [x, y] of near) ctx.lineTo(x, y);
  ctx.lineTo(W, HORIZON);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix([34, 26, 58], [16, 13, 36], dusk);
  for (let i = 0; i < 46; i++) {
    const px = hash(i * 7 + 5) * W;
    const base = 386 + hash(i * 7 + 6) * 14;
    const ph = 22 + hash(i * 7 + 7) * 26;
    ctx.beginPath();
    ctx.moveTo(px, base - ph);
    ctx.lineTo(px - ph * 0.26, base);
    ctx.lineTo(px + ph * 0.26, base);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawWater(ctx, dusk, t) {
  const water = ctx.createLinearGradient(0, HORIZON, 0, H);
  water.addColorStop(0, mix([232, 122, 80], [120, 62, 88], dusk));
  water.addColorStop(0.18, mix([150, 74, 104], [66, 42, 88], dusk));
  water.addColorStop(0.55, mix([74, 52, 110], [34, 30, 72], dusk));
  water.addColorStop(1, mix([40, 34, 78], [20, 20, 52], dusk));
  ctx.fillStyle = water;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun glitter path under the sun.
  for (let i = 0; i < 64; i++) {
    const gy = HORIZON + 8 + hash(i * 11 + 1) * (H - HORIZON - 30);
    const spread = 26 + (gy - HORIZON) * 0.42;
    const gx = 612 + (hash(i * 11 + 2) - 0.5) * 2 * spread
      + Math.sin(t * 2.2 + i * 1.7) * 7;
    const gw = 12 + hash(i * 11 + 3) * 42 * (0.4 + (gy - HORIZON) / 320);
    ctx.fillStyle = `rgba(255,${190 - Math.round(dusk * 50)},110,${0.5 - dusk * 0.22})`;
    ctx.fillRect(gx - gw / 2, gy, gw, 3);
  }

  // Slow horizontal ripple strokes across the whole lake.
  ctx.lineWidth = 2;
  for (let i = 0; i < 70; i++) {
    const ry = HORIZON + 14 + hash(i * 13 + 4) * (H - HORIZON - 36);
    const rx = hash(i * 13 + 5) * W + Math.sin(t * 0.7 + i) * 12;
    const rw = 26 + hash(i * 13 + 6) * 70;
    ctx.strokeStyle = `rgba(255,205,170,${0.1 + hash(i * 13 + 7) * 0.13})`;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.stroke();
  }

  // The Deep: a darker pool on the right where big fish sulk.
  const deep = ctx.createRadialGradient(862, 586, 20, 862, 586, 190);
  deep.addColorStop(0, 'rgba(10,14,44,0.5)');
  deep.addColorStop(1, 'rgba(10,14,44,0)');
  ctx.fillStyle = deep;
  ctx.beginPath();
  ctx.ellipse(862, 586, 200, 92, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawReeds(ctx, t) {
  // Reed bed around x 540–660: the Pike spot.
  for (let i = 0; i < 42; i++) {
    const rx = 536 + hash(i * 17 + 1) * 132;
    const base = 560 + hash(i * 17 + 2) * 66;
    const rh = 74 + hash(i * 17 + 3) * 66;
    const sway = Math.sin(t * 1.1 + i * 0.8) * 4;
    ctx.strokeStyle = i % 3 ? 'rgba(38,74,52,0.95)' : 'rgba(58,102,62,0.95)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(rx, base);
    ctx.quadraticCurveTo(rx + sway * 0.4, base - rh * 0.6, rx + sway, base - rh);
    ctx.stroke();
    if (i % 4 === 0) { // cattail head
      ctx.fillStyle = '#5a3a22';
      ctx.beginPath();
      ctx.ellipse(rx + sway, base - rh + 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawDockAndAngler(ctx, state, t) {
  // Dock planks jutting from the left bank.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(0, DOCK_Y, 292, 14);
  ctx.fillStyle = '#5f4128';
  for (let x = 4; x < 288; x += 36) ctx.fillRect(x, DOCK_Y + 2, 32, 4);
  ctx.fillStyle = '#38261a';
  for (const px of [36, 150, 262]) ctx.fillRect(px, DOCK_Y + 12, 13, 96);
  // Lantern on a post: the day's light is going, the lamp comes on.
  ctx.fillStyle = '#2c1e14';
  ctx.fillRect(52, DOCK_Y - 86, 7, 86);
  const glow = ctx.createRadialGradient(56, DOCK_Y - 96, 4, 56, DOCK_Y - 96, 74);
  glow.addColorStop(0, 'rgba(255,200,110,0.75)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-20, DOCK_Y - 172, 152, 152);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(56, DOCK_Y - 96, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#241812';
  ctx.lineWidth = 3;
  ctx.strokeRect(46, DOCK_Y - 108, 20, 24);
  // Bucket + tackle box beside the angler.
  ctx.fillStyle = '#31556e';
  ctx.beginPath();
  ctx.moveTo(120, DOCK_Y - 30);
  ctx.lineTo(152, DOCK_Y - 30);
  ctx.lineTo(147, DOCK_Y);
  ctx.lineTo(125, DOCK_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a4a2a';
  ctx.fillRect(232, DOCK_Y - 24, 46, 24);
  ctx.fillStyle = '#a85f36';
  ctx.fillRect(232, DOCK_Y - 24, 46, 7);

  drawAngler(ctx, state, t);
}

function drawAngler(ctx, state, t) {
  const x = ANGLER_X;
  const feet = DOCK_Y;
  const bob = Math.sin(t * 1.6) * 1.6;
  const hipY = feet - 62 + bob;
  const shoulderY = feet - 112 + bob;
  const lean = state.mode === 'reeling' ? -7 : state.mode === 'charging' ? 5 : 0;

  ctx.strokeStyle = '#241a33';
  ctx.lineCap = 'round';
  // Legs (waders)
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x - 4, hipY);
  ctx.lineTo(x - 14, feet - 4);
  ctx.moveTo(x + 8, hipY);
  ctx.lineTo(x + 20, feet - 4);
  ctx.stroke();
  // Torso: rust-red jacket
  ctx.strokeStyle = '#a03d2a';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(x + 2, hipY);
  ctx.lineTo(x + 6 + lean, shoulderY);
  ctx.stroke();
  // Head + cap
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(x + 8 + lean, shoulderY - 20, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e4a5e';
  ctx.beginPath();
  ctx.arc(x + 8 + lean, shoulderY - 24, 14.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.fillRect(x + 14 + lean, shoulderY - 27, 20, 5);
  // Arms reaching to the rod grip
  const gripX = x + 52 + lean;
  const gripY = shoulderY + 26;
  ctx.strokeStyle = '#8c3423';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 8 + lean, shoulderY + 6);
  ctx.lineTo(gripX - 16, gripY + 8);
  ctx.moveTo(x + 8 + lean, shoulderY + 6);
  ctx.lineTo(gripX + 4, gripY - 4);
  ctx.stroke();

  // Rod: bends under load while reeling, cocks back while charging.
  const bend = state.mode === 'reeling' ? state.tension * 0.55
    : state.mode === 'charging' ? -state.power * 0.35 : 6;
  const tipX = ROD_TIP.x;
  const tipY = ROD_TIP.y + bend;
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 22);
  ctx.quadraticCurveTo(gripX + 52, gripY - 46, tipX, tipY);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#57402a';
  ctx.beginPath();
  ctx.moveTo(gripX + 30, gripY - 30);
  ctx.quadraticCurveTo(gripX + 66, gripY - 52, tipX, tipY);
  ctx.stroke();
  // Reel
  ctx.fillStyle = '#c8a24a';
  ctx.beginPath();
  ctx.arc(gripX - 2, gripY + 12, 8, 0, Math.PI * 2);
  ctx.fill();
  state.rodTip = { x: tipX, y: tipY };
}

export function drawRipple(ctx, x, y, r, alpha) {
  ctx.strokeStyle = `rgba(255,220,190,${alpha})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawSplash(ctx, drops) {
  ctx.fillStyle = 'rgba(240,248,255,0.92)';
  for (const d of drops) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}
