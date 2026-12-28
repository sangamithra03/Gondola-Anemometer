import { CONFIG } from "./config.js";

// Normalized terrain ridge control points (x, y in 0..1 of canvas size)
const FAR_PEAKS = [
  [0, 0.62],
  [0.12, 0.44],
  [0.24, 0.55],
  [0.39, 0.31],
  [0.54, 0.49],
  [0.68, 0.27],
  [0.83, 0.45],
  [0.94, 0.33],
  [1, 0.48],
];

const MID_RIDGE = [
  [0, 0.72],
  [0.15, 0.59],
  [0.31, 0.66],
  [0.48, 0.52],
  [0.65, 0.63],
  [0.82, 0.48],
  [1, 0.57],
];

const NEAR_SLOPE = [
  [0, 0.84],
  [0.14, 0.8],
  [0.28, 0.76],
  [0.46, 0.72],
  [0.64, 0.67],
  [0.8, 0.6],
  [0.92, 0.55],
  [1, 0.54],
];

// Tramway support anchors in normalized coordinates (base ground y + tower height)
const STATIONS = {
  valley: { x: 0.06, groundY: 0.82 },
  summit: { x: 0.94, groundY: 0.545 },
};

const TOWER_LAYOUTS = {
  2: [
    { x: 0.34, groundY: 0.745, height: 0.16 },
    { x: 0.66, groundY: 0.665, height: 0.17 },
  ],
  3: [
    { x: 0.26, groundY: 0.765, height: 0.14 },
    { x: 0.51, groundY: 0.705, height: 0.19 },
    { x: 0.74, groundY: 0.63, height: 0.16 },
  ],
  4: [
    { x: 0.22, groundY: 0.775, height: 0.13 },
    { x: 0.41, groundY: 0.73, height: 0.17 },
    { x: 0.6, groundY: 0.68, height: 0.19 },
    { x: 0.78, groundY: 0.61, height: 0.16 },
  ],
};

function getTowers(towerCount = 3) {
  return TOWER_LAYOUTS[towerCount] || TOWER_LAYOUTS[3];
}

const CLOUDS = [
  { x: 0.16, y: 0.16, scale: 1.0, speed: 0.008 },
  { x: 0.48, y: 0.11, scale: 0.8, speed: 0.006 },
  { x: 0.78, y: 0.19, scale: 1.15, speed: 0.01 },
];

function drawRidge(ctx, points, w, h, fillStyle) {
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (const [nx, ny] of points) {
    ctx.lineTo(nx * w, ny * h);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function drawSnowCaps(ctx, points, w, h) {
  ctx.fillStyle = CONFIG.COLORS.MOUNTAIN_FAR_SNOW;
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    // Draw snow cap only on peaks
    if (curr[1] < prev[1] && curr[1] < next[1]) {
      const px = curr[0] * w;
      const py = curr[1] * h;
      const lx = px + (prev[0] * w - px) * 0.34;
      const ly = py + (prev[1] * h - py) * 0.34;
      const rx = px + (next[0] * w - px) * 0.34;
      const ry = py + (next[1] * h - py) * 0.34;

      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lx, ly);
      ctx.lineTo(lx + (px - lx) * 0.35, ly + 8);
      ctx.lineTo(px, ly - 2);
      ctx.lineTo(rx - (rx - px) * 0.35, ry + 6);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawCloud(ctx, x, y, scale) {
  ctx.fillStyle = CONFIG.COLORS.CLOUD;
  ctx.beginPath();
  ctx.arc(x, y, 20 * scale, 0, Math.PI * 2);
  ctx.arc(x + 22 * scale, y - 8 * scale, 24 * scale, 0, Math.PI * 2);
  ctx.arc(x + 48 * scale, y, 18 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawTrees(ctx, w, h) {
  ctx.fillStyle = CONFIG.COLORS.TREES;
  const count = 42;
  for (let i = 0; i < count; i++) {
    const nx = i / (count - 1);
    const groundY = samplePolylineY(NEAR_SLOPE, nx) * h;
    const tx = nx * w;
    const treeH = 12 + ((i * 19) % 14);
    const halfW = treeH * 0.32;

    ctx.beginPath();
    ctx.moveTo(tx, groundY - treeH);
    ctx.lineTo(tx - halfW, groundY + 4);
    ctx.lineTo(tx + halfW, groundY + 4);
    ctx.closePath();
    ctx.fill();
  }
}

function samplePolylineY(points, nx) {
  if (nx <= points[0][0]) return points[0][1];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (nx >= x0 && nx <= x1) {
      const t = (nx - x0) / (x1 - x0);
      return y0 + (y1 - y0) * t;
    }
  }
  return points[points.length - 1][1];
}

function getCableNodes(w, h, towerCount = 3) {
  const valleyTop = { x: STATIONS.valley.x * w + 26, y: STATIONS.valley.groundY * h - 42 };
  const summitTop = { x: STATIONS.summit.x * w - 26, y: STATIONS.summit.groundY * h - 42 };

  const towerTops = getTowers(towerCount).map((t) => ({
    x: t.x * w,
    y: (t.groundY - t.height) * h,
  }));

  return [valleyTop, ...towerTops, summitTop];
}

function drawStation(ctx, x, groundY, facingRight) {
  const dir = facingRight ? 1 : -1;
  ctx.save();
  ctx.translate(x, groundY);

  // Foundation
  ctx.fillStyle = CONFIG.COLORS.TOWER_STEEL;
  ctx.fillRect(-34, -8, 68, 16);

  // Building body
  ctx.fillStyle = CONFIG.COLORS.STATION_WALL;
  ctx.fillRect(-30, -48, 60, 40);

  // Slanted roof
  ctx.fillStyle = CONFIG.COLORS.STATION_ROOF;
  ctx.beginPath();
  ctx.moveTo(-36, -46);
  ctx.lineTo(36, -46);
  ctx.lineTo(28 * dir, -60);
  ctx.lineTo(-28 * dir, -54);
  ctx.closePath();
  ctx.fill();

  // Glass opening
  ctx.fillStyle = CONFIG.COLORS.GONDOLA_WINDOW;
  ctx.fillRect(facingRight ? -4 : -22, -40, 26, 22);

  // Cable anchor bracket
  ctx.fillStyle = CONFIG.COLORS.TOWER_HIGHLIGHT;
  ctx.fillRect(facingRight ? 22 : -30, -44, 8, 6);

  ctx.restore();
}

function drawCupRotor(ctx, x, y, cableAnchorX, cableAnchorY, tiltDeg, spinAngle, changeFlash = 0) {
  ctx.save();

  // Connecting linkage rod from rotor base to the main tower cable saddle
  ctx.strokeStyle = changeFlash > 0.05 ? "#ffb166" : CONFIG.COLORS.TOWER_HIGHLIGHT;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y + 3);
  ctx.lineTo(cableAnchorX, cableAnchorY);
  ctx.stroke();

  // Mounting bracket collar on the sheave wheel
  ctx.fillStyle = CONFIG.COLORS.TOWER_STEEL;
  ctx.beginPath();
  ctx.arc(x, y + 2, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);

  // Subtle visual feedback ring when rotor angle changes
  if (changeFlash > 0.02) {
    ctx.strokeStyle = `rgba(255, 177, 102, ${(changeFlash * 0.85).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -10, 14 + (1 - changeFlash) * 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.rotate((tiltDeg * Math.PI) / 180);

  // Small mast mounted on the cable-sheave bracket
  const mastH = 14;
  ctx.strokeStyle = changeFlash > 0.05 ? "#ffe0b2" : CONFIG.COLORS.METAL;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -mastH);
  ctx.stroke();

  // Three spinning anemometer cups
  const armRadius = 11;
  const cups = 3;
  for (let i = 0; i < cups; i++) {
    const angle = spinAngle + (i * Math.PI * 2) / cups;
    const cx = Math.cos(angle) * armRadius;
    const depth = Math.sin(angle);
    const radius = 2.8 + depth * 0.9;

    ctx.strokeStyle = CONFIG.COLORS.METAL;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -mastH);
    ctx.lineTo(cx, -mastH);
    ctx.stroke();

    ctx.fillStyle = changeFlash > 0.1 ? "#ffd08a" : CONFIG.COLORS.CUP;
    ctx.beginPath();
    ctx.arc(cx, -mastH, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawTower(ctx, tower, w, h, rotorTiltDeg = 0, rotorSpinAngle = 0, changeFlash = 0, isSelected = false) {
  const baseX = tower.x * w;
  const baseY = tower.groundY * h;
  const topY = (tower.groundY - tower.height) * h;
  const towerH = baseY - topY;
  const bottomHalfW = Math.max(14, towerH * 0.16);
  const topHalfW = Math.max(5, towerH * 0.055);
  const armHalfW = Math.max(20, towerH * 0.22);

  ctx.save();
  ctx.strokeStyle = CONFIG.COLORS.TOWER_STEEL;
  ctx.lineCap = "round";

  // Main tapered legs
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(baseX - bottomHalfW, baseY + 6);
  ctx.lineTo(baseX - topHalfW, topY);
  ctx.moveTo(baseX + bottomHalfW, baseY + 6);
  ctx.lineTo(baseX + topHalfW, topY);
  ctx.stroke();

  // Cross-bracing bays
  const bays = 4;
  ctx.lineWidth = 2;
  ctx.strokeStyle = CONFIG.COLORS.TOWER_HIGHLIGHT;
  for (let i = 0; i < bays; i++) {
    const t0 = i / bays;
    const t1 = (i + 1) / bays;
    const y0 = baseY - towerH * t0;
    const y1 = baseY - towerH * t1;
    const w0 = bottomHalfW + (topHalfW - bottomHalfW) * t0;
    const w1 = bottomHalfW + (topHalfW - bottomHalfW) * t1;

    ctx.beginPath();
    ctx.moveTo(baseX - w0, y0);
    ctx.lineTo(baseX + w0, y0);
    ctx.moveTo(baseX - w0, y0);
    ctx.lineTo(baseX + w1, y1);
    ctx.moveTo(baseX + w0, y0);
    ctx.lineTo(baseX - w1, y1);
    ctx.stroke();
  }

  // Selection highlight halo behind the active tower's sheave assembly
  if (isSelected) {
    ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(baseX - armHalfW - 10, topY - 30, (armHalfW + 10) * 2, 40, 8);
    ctx.stroke();
  }

  // Top cross-arm / sheave assembly
  ctx.strokeStyle = CONFIG.COLORS.TOWER_STEEL;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(baseX - armHalfW, topY);
  ctx.lineTo(baseX + armHalfW, topY);
  ctx.stroke();

  // Sheave wheels / cable saddles
  ctx.fillStyle = CONFIG.COLORS.TOWER_HIGHLIGHT;
  ctx.beginPath();
  ctx.arc(baseX, topY, 4.5, 0, Math.PI * 2);
  ctx.arc(baseX - armHalfW + 4, topY + 2, 3, 0, Math.PI * 2);
  ctx.arc(baseX + armHalfW - 4, topY + 2, 3, 0, Math.PI * 2);
  ctx.fill();

  // Cup rotors mounted on the left and right sheave mechanisms, linked to the main cable
  drawCupRotor(ctx, baseX - armHalfW + 4, topY - 1, baseX, topY, rotorTiltDeg, rotorSpinAngle, changeFlash);
  drawCupRotor(ctx, baseX + armHalfW - 4, topY - 1, baseX, topY, rotorTiltDeg, rotorSpinAngle + Math.PI / 3, changeFlash);

  ctx.restore();
}

function drawConnectingCables(ctx, nodes, cableSway = 0) {
  // Lower haul cable
  ctx.strokeStyle = CONFIG.COLORS.CABLE_HAUL;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const sag = 18 + (b.x - a.x) * 0.04;
    const swayOffset = cableSway * (i % 2 === 0 ? 0.85 : 1.1);
    const midX = (a.x + b.x) * 0.5 + swayOffset * 0.45;
    const midY = (a.y + b.y) * 0.5 + sag + swayOffset;
    ctx.moveTo(a.x, a.y + 6);
    ctx.quadraticCurveTo(midX, midY + 6, b.x, b.y + 6);
  }
  ctx.stroke();

  // Main track cable
  ctx.strokeStyle = CONFIG.COLORS.CABLE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const sag = 14 + (b.x - a.x) * 0.032;
    const swayOffset = cableSway * (i % 2 === 0 ? 0.85 : 1.1);
    const midX = (a.x + b.x) * 0.5 + swayOffset * 0.45;
    const midY = (a.y + b.y) * 0.5 + sag + swayOffset;
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(midX, midY, b.x, b.y);
  }
  ctx.stroke();
}

function drawCrosswindStreaks(ctx, w, h, time, crosswind) {
  const intensity = Math.min(1, Math.abs(crosswind) / 3.5);
  if (intensity < 0.08) return;

  const dir = crosswind >= 0 ? 1 : -1;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${(intensity * 0.22).toFixed(2)})`;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";

  for (let i = 0; i < 6; i++) {
    const speed = 0.08 + (i % 3) * 0.03;
    const rawX = (i * 0.19 + time * speed * dir) % 1.2;
    const nx = rawX < 0 ? rawX + 1.2 : rawX;
    const x = (nx - 0.1) * w;
    const y = (0.18 + (i * 0.085)) * h;
    const len = 34 + intensity * 44;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * dir, y + Math.sin(time * 1.4 + i) * 3);
    ctx.stroke();
  }

  ctx.restore();
}

export function getGondolaAnchor(w, h, spanIndex = 1, t = 0.5, towerCount = 3, cableSway = 0) {
  const nodes = getCableNodes(w, h, towerCount);
  const clampedSpan = Math.max(0, Math.min(nodes.length - 2, spanIndex));
  const a = nodes[clampedSpan];
  const b = nodes[clampedSpan + 1];
  const sag = 14 + (b.x - a.x) * 0.032;
  const swayOffset = cableSway * (clampedSpan % 2 === 0 ? 0.85 : 1.1);
  const midX = (a.x + b.x) * 0.5 + swayOffset * 0.45;
  const midY = (a.y + b.y) * 0.5 + sag + swayOffset;

  const inv = 1 - t;
  const x = inv * inv * a.x + 2 * inv * t * midX + t * t * b.x;
  const y = inv * inv * a.y + 2 * inv * t * midY + t * t * b.y;
  return { x, y };
}

function drawLowerControlLevers(ctx, w, h, towerCount, angles) {
  const deckY = h * 0.92;
  const deckW = Math.min(260, w * 0.42);
  const deckX = w * 0.5 - deckW / 2;

  ctx.save();

  // Compact valley control platform
  ctx.fillStyle = "rgba(25, 38, 52, 0.9)";
  ctx.beginPath();
  ctx.roundRect(deckX, deckY, deckW, h - deckY + 8, 8);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Draw one control lever per active tower
  for (let i = 0; i < towerCount; i++) {
    const frac = (i + 1) / (towerCount + 1);
    const lx = deckX + deckW * frac;
    const baseY = deckY + 6;
    const angleDeg = angles?.[i] ?? 0;
    const angleRad = (angleDeg * Math.PI) / 180;

    // Lever base housing
    ctx.fillStyle = CONFIG.COLORS.TOWER_HIGHLIGHT;
    ctx.fillRect(lx - 10, baseY - 3, 20, 7);

    // Lever shaft tilted to match the tower's rotor angle
    ctx.save();
    ctx.translate(lx, baseY);
    ctx.rotate(angleRad * 0.7);
    ctx.strokeStyle = CONFIG.COLORS.METAL;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -34);
    ctx.stroke();

    // Lever knob
    ctx.fillStyle = CONFIG.COLORS.CUP;
    ctx.beginPath();
    ctx.arc(0, -34, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Small label on deck
    ctx.fillStyle = "rgba(240, 246, 252, 0.75)";
    ctx.font = "600 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`T${i + 1}`, lx, deckY + 22);
  }

  ctx.restore();
}

function drawRisingWater(ctx, w, h, time, waterLevel) {
  if (waterLevel <= 0) return;

  // Map 0..100% waterLevel to bottom ~24% of viewport (enough to submerge lower control levers)
  const maxWaterHeight = h * 0.24;
  const waterHeight = (Math.max(0, Math.min(100, waterLevel)) / 100) * maxWaterHeight;
  const surfaceY = h - waterHeight;

  ctx.save();

  // Translucent water body
  const waterGrad = ctx.createLinearGradient(0, surfaceY, 0, h);
  waterGrad.addColorStop(0, "rgba(56, 189, 248, 0.48)");
  waterGrad.addColorStop(0.5, "rgba(14, 116, 144, 0.68)");
  waterGrad.addColorStop(1, "rgba(8, 47, 73, 0.88)");
  ctx.fillStyle = waterGrad;

  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 24) {
    const wave = Math.sin(x * 0.02 + time * 2.2) * 3 + Math.cos(x * 0.035 - time * 1.6) * 1.5;
    ctx.lineTo(x, surfaceY + wave);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Surface foam line
  ctx.strokeStyle = "rgba(224, 242, 254, 0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 24) {
    const wave = Math.sin(x * 0.02 + time * 2.2) * 3 + Math.cos(x * 0.035 - time * 1.6) * 1.5;
    if (x === 0) ctx.moveTo(x, surfaceY + wave);
    else ctx.lineTo(x, surfaceY + wave);
  }
  ctx.stroke();

  ctx.restore();
}

let bgCacheCanvas = null;
let bgCacheW = 0;
let bgCacheH = 0;

function ensureBackgroundCache(w, h) {
  if (bgCacheCanvas && bgCacheW === w && bgCacheH === h) {
    return bgCacheCanvas;
  }

  bgCacheCanvas = document.createElement("canvas");
  bgCacheCanvas.width = Math.max(1, Math.floor(w));
  bgCacheCanvas.height = Math.max(1, Math.floor(h));
  bgCacheW = w;
  bgCacheH = h;

  const bctx = bgCacheCanvas.getContext("2d");

  // Clear sky gradient
  const sky = bctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, CONFIG.COLORS.SKY_TOP);
  sky.addColorStop(0.55, CONFIG.COLORS.SKY_MID);
  sky.addColorStop(1, CONFIG.COLORS.SKY_BOTTOM);
  bctx.fillStyle = sky;
  bctx.fillRect(0, 0, w, h);

  // Subtle sun & atmospheric glow
  const sunX = w * 0.2;
  const sunY = h * 0.2;
  bctx.fillStyle = CONFIG.COLORS.SUN_GLOW;
  bctx.beginPath();
  bctx.arc(sunX, sunY, 56, 0, Math.PI * 2);
  bctx.fill();

  bctx.fillStyle = CONFIG.COLORS.SUN;
  bctx.beginPath();
  bctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
  bctx.fill();

  // Layered mountain background
  drawRidge(bctx, FAR_PEAKS, w, h, CONFIG.COLORS.MOUNTAIN_FAR);
  drawSnowCaps(bctx, FAR_PEAKS, w, h);
  drawRidge(bctx, MID_RIDGE, w, h, CONFIG.COLORS.MOUNTAIN_MID);
  drawRidge(bctx, NEAR_SLOPE, w, h, CONFIG.COLORS.MOUNTAIN_NEAR);
  drawTrees(bctx, w, h);

  return bgCacheCanvas;
}

export function drawEnvironment(ctx, w, h, time, rotorState = null) {
  // Blit cached static sky, sun, mountains & trees in a single draw call
  const bg = ensureBackgroundCache(w, h);
  ctx.drawImage(bg, 0, 0, w, h);

  // Gently drifting high-altitude clouds
  for (const c of CLOUDS) {
    const cx = ((c.x + time * c.speed) % 1.2 - 0.1) * w;
    drawCloud(ctx, cx, c.y * h, c.scale);
  }

  // Subtle crosswind streaks across the valley
  drawCrosswindStreaks(ctx, w, h, time, rotorState?.crosswind ?? 0);

  // Stations & towers
  drawStation(ctx, STATIONS.valley.x * w, STATIONS.valley.groundY * h, true);
  drawStation(ctx, STATIONS.summit.x * w, STATIONS.summit.groundY * h, false);

  const towerCount = rotorState?.towerCount ?? 3;
  const selectedTower = rotorState?.selectedTower ?? 0;
  const towers = getTowers(towerCount);
  const changeFlash = rotorState?.changeFlash ?? 0;
  towers.forEach((tower, index) => {
    const tiltDeg = rotorState?.angles?.[index] ?? 0;
    const spinAngle = rotorState?.spins?.[index] ?? time * 2.5;
    const isSelected = Boolean(rotorState?.showSelection) && index === selectedTower;
    drawTower(ctx, tower, w, h, tiltDeg, spinAngle, isSelected ? changeFlash : 0, isSelected);
  });

  // Connecting tramway cables with gradual crosswind sway
  const nodes = getCableNodes(w, h, towerCount);
  drawConnectingCables(ctx, nodes, rotorState?.cableSway ?? 0);

  // Lower control levers and rising water that gradually submerges them
  drawLowerControlLevers(ctx, w, h, towerCount, rotorState?.angles);
  drawRisingWater(ctx, w, h, time, rotorState?.waterLevel ?? 0);
}
