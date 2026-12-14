// Species table, catch rolling, and hand-drawn fish silhouettes.
// Every species is recognisable by shape, colour, and markings so the
// catch banner and the day log always match what is on the line.

export const SPECIES = [
  {
    id: 'perch', name: 'Sun Perch', body: '#f08a2e', belly: '#ffd9a0',
    fin: '#c85a18', pattern: 'bars', minKg: 0.3, maxKg: 1.4, coinsPerKg: 14,
    spots: [5, 3, 1], duskBias: -0.4, fight: 0.7,
  },
  {
    id: 'carp', name: 'Dusk Carp', body: '#d9a441', belly: '#f4e2b0',
    fin: '#a87a24', pattern: 'scales', minKg: 0.8, maxKg: 4.2, coinsPerKg: 11,
    spots: [4, 4, 2], duskBias: 0.1, fight: 0.9,
  },
  {
    id: 'pike', name: 'Reed Pike', body: '#4d8f4a', belly: '#cfe8b8',
    fin: '#2f6330', pattern: 'spots', minKg: 0.7, maxKg: 3.6, coinsPerKg: 17,
    spots: [1, 6, 2], duskBias: 0.0, fight: 1.25,
  },
  {
    id: 'catfish', name: 'Deep Catfish', body: '#6262a3', belly: '#9a9ac4',
    fin: '#32325a', pattern: 'whiskers', minKg: 1.5, maxKg: 7.5, coinsPerKg: 13,
    spots: [0, 1, 6], duskBias: 0.5, fight: 1.45,
  },
  {
    id: 'trout', name: 'Moon Trout', body: '#7fb6d9', belly: '#eef7ff',
    fin: '#4a84ad', pattern: 'speckle', minKg: 0.5, maxKg: 2.6, coinsPerKg: 26,
    spots: [1, 2, 5], duskBias: 0.9, fight: 1.15,
  },
  {
    id: 'koi', name: 'Ember Koi', body: '#f4ede0', belly: '#ffffff',
    fin: '#e4572e', pattern: 'koi', minKg: 0.6, maxKg: 3.1, coinsPerKg: 42,
    spots: [1, 4, 1], duskBias: 0.2, fight: 1.05,
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Spot index 0 = Dock, 1 = Reeds, 2 = Deep. dusk runs 0 (golden hour)
// to 1 (nearly night); late species gain weight as the light fails.
export function pickSpecies(spot, dusk, baitLevel, rng) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = s.spots[spot];
    w *= 1 + s.duskBias * (dusk - 0.35) * 1.6;
    if (s.coinsPerKg >= 26) w *= 1 + baitLevel * 0.35; // lively bait tempts rares
    w = Math.max(0.02, w);
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[SPECIES.length - 1];
}

export function rollCatch(species, rng) {
  // Skewed roll: small fish are common, a near-max giant is a story
  // worth telling in the day log.
  const t = Math.pow(rng(), 1.35);
  const kg = species.minKg + (species.maxKg - species.minKg) * t;
  const coins = Math.max(3, Math.round(kg * species.coinsPerKg));
  return { species, kg, coins };
}

// Draws a fish centred on (x, y), head pointing +x, `len` pixels long.
// `wiggle` bends the tail for swimming / jumping poses.
export function drawFish(ctx, x, y, len, species, angle = 0, wiggle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const h = len * (species.id === 'pike' ? 0.2 : species.id === 'catfish' ? 0.3 : 0.34);
  const tailBend = Math.sin(wiggle) * len * 0.08;

  // Tail fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.lineTo(-len * 0.58, -h * 0.75 + tailBend);
  ctx.lineTo(-len * 0.52, tailBend * 0.6);
  ctx.lineTo(-len * 0.58, h * 0.75 + tailBend);
  ctx.closePath();
  ctx.fill();

  // Body: a tapered almond, blunt head, narrow peduncle.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -h * 0.58, -len * 0.05, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.34, -h * 0.38, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.34, h * 0.38, -len * 0.05, h * 0.5);
  ctx.quadraticCurveTo(len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.closePath();
  ctx.fill();

  // Dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -h * 0.46);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.95, -len * 0.24, -h * 0.4);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.34, len * 0.12, -h * 0.46);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.18, h * 0.28);
  ctx.quadraticCurveTo(len * 0.02, h * 0.72, -len * 0.08, h * 0.34);
  ctx.quadraticCurveTo(len * 0.06, h * 0.2, len * 0.18, h * 0.28);
  ctx.fill();

  drawPattern(ctx, len, h, species);

  // Gill curve, eye, mouth
  ctx.strokeStyle = 'rgba(20,16,40,0.35)';
  ctx.lineWidth = Math.max(1.5, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#17122b';
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.14, Math.max(2, len * 0.028), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(len * 0.37, -h * 0.18, Math.max(0.8, len * 0.01), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,40,0.55)';
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.08, len * 0.045, 0.4, 2.2);
  ctx.stroke();

  ctx.restore();
}

function drawPattern(ctx, len, h, species) {
  ctx.save();
  ctx.beginPath(); // clip markings to the body almond
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -h * 0.58, -len * 0.05, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.34, -h * 0.38, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.34, h * 0.38, -len * 0.05, h * 0.5);
  ctx.quadraticCurveTo(len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.closePath();
  ctx.clip();

  if (species.pattern === 'bars') {
    ctx.fillStyle = 'rgba(90,40,10,0.45)';
    for (let i = 0; i < 5; i++) {
      const bx = len * (0.22 - i * 0.13);
      ctx.fillRect(bx, -h * 0.6, len * 0.045, h * 1.2);
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(120,80,20,0.4)';
    ctx.lineWidth = Math.max(1, len * 0.008);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        ctx.beginPath();
        ctx.arc(len * (0.3 - col * 0.11) + (row % 2) * len * 0.05,
          -h * 0.28 + row * h * 0.28, len * 0.055, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'spots' || species.pattern === 'speckle') {
    ctx.fillStyle = species.pattern === 'spots'
      ? 'rgba(230,245,200,0.75)' : 'rgba(30,60,110,0.55)';
    const dots = [[0.2, -0.2], [0.05, 0.12], [-0.08, -0.25], [-0.2, 0.05],
      [0.28, 0.18], [-0.3, -0.12], [0.12, -0.34], [-0.14, 0.3]];
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(len * dx, h * dy, len * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'koi') {
    ctx.fillStyle = '#e4572e';
    const patches = [[0.24, -0.18, 0.13], [-0.02, 0.16, 0.16], [-0.26, -0.14, 0.11]];
    for (const [dx, dy, r] of patches) {
      ctx.beginPath();
      ctx.ellipse(len * dx, h * dy, len * r, h * r * 1.15, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = 'rgba(230,230,250,0.9)';
    ctx.lineWidth = Math.max(1.5, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.12 * s);
      ctx.quadraticCurveTo(len * 0.62, h * 0.3 * s, len * 0.7, h * 0.62 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(len * 0.44, h * 0.2 * s);
      ctx.quadraticCurveTo(len * 0.56, h * 0.44 * s, len * 0.6, h * 0.78 * s);
      ctx.stroke();
    }
  }
}
