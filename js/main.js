import { CONFIG } from "./config.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const windSpeedEl = document.getElementById("wind-speed");
const fpsCounterEl = document.getElementById("fps-counter");

const state = {
  width: 0,
  height: 0,
  time: 0,
  windSpeed: CONFIG.WIND.BASE_SPEED,
  anemometerAngle: 0,
  gondolaSway: 0,
  lastFrameTime: 0,
  fpsAccumTime: 0,
  fpsFrames: 0,
};

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.width = window.innerWidth;
  state.height = window.innerHeight;

  canvas.width = Math.floor(state.width * dpr);
  canvas.height = Math.floor(state.height * dpr);
  canvas.style.width = `${state.width}px`;
  canvas.style.height = `${state.height}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function update(dt) {
  state.time += dt;

  // Placeholder wind oscillation until full wind physics are added
  const gust = Math.sin(state.time * CONFIG.WIND.GUST_FREQUENCY) * CONFIG.WIND.GUST_AMPLITUDE;
  state.windSpeed = Math.max(0, CONFIG.WIND.BASE_SPEED + gust);

  // Spin the anemometer cups proportionally to wind speed
  state.anemometerAngle += state.windSpeed * 0.75 * dt;

  // Gentle gondola sway driven by wind
  state.gondolaSway = Math.sin(state.time * 1.1) * (0.02 + state.windSpeed * 0.008);

  // Update HUD
  if (windSpeedEl) {
    windSpeedEl.textContent = `${state.windSpeed.toFixed(1)} m/s`;
  }

  state.fpsAccumTime += dt;
  state.fpsFrames += 1;
  if (state.fpsAccumTime >= 0.5) {
    if (fpsCounterEl) {
      fpsCounterEl.textContent = String(Math.round(state.fpsFrames / state.fpsAccumTime));
    }
    state.fpsAccumTime = 0;
    state.fpsFrames = 0;
  }
}

function drawSky(w, h) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, CONFIG.COLORS.SKY_TOP);
  gradient.addColorStop(0.55, CONFIG.COLORS.SKY_MID);
  gradient.addColorStop(1, CONFIG.COLORS.SKY_BOTTOM);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function drawMountains(w, h) {
  // Far ridge
  ctx.fillStyle = CONFIG.COLORS.MOUNTAIN_FAR;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.72);
  ctx.lineTo(w * 0.18, h * 0.58);
  ctx.lineTo(w * 0.36, h * 0.68);
  ctx.lineTo(w * 0.56, h * 0.52);
  ctx.lineTo(w * 0.78, h * 0.65);
  ctx.lineTo(w, h * 0.56);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Near ridge
  ctx.fillStyle = CONFIG.COLORS.MOUNTAIN_NEAR;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.8);
  ctx.lineTo(w * 0.25, h * 0.68);
  ctx.lineTo(w * 0.48, h * 0.78);
  ctx.lineTo(w * 0.72, h * 0.64);
  ctx.lineTo(w, h * 0.76);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function drawCableAndGondola(w, h) {
  const cableY = h * 0.26;
  const gondolaX = w * 0.5;

  // Main support cable
  ctx.strokeStyle = CONFIG.COLORS.CABLE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, cableY - 24);
  ctx.quadraticCurveTo(w * 0.5, cableY + 18, w, cableY - 24);
  ctx.stroke();

  // Hanger pivot at center of cable
  const pivotX = gondolaX;
  const pivotY = cableY - 3;

  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(state.gondolaSway);

  // Hanger arm
  ctx.strokeStyle = CONFIG.COLORS.METAL;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 62);
  ctx.stroke();

  // Cabin body
  const cabinW = 104;
  const cabinH = 74;
  const cabinX = -cabinW / 2;
  const cabinY = 62;

  ctx.fillStyle = CONFIG.COLORS.GONDOLA_BODY;
  ctx.beginPath();
  ctx.roundRect(cabinX, cabinY, cabinW, cabinH, 12);
  ctx.fill();

  // Accent stripe
  ctx.fillStyle = CONFIG.COLORS.GONDOLA_STRIPE;
  ctx.fillRect(cabinX, cabinY + cabinH - 22, cabinW, 12);

  // Windows
  ctx.fillStyle = CONFIG.COLORS.GONDOLA_WINDOW;
  ctx.beginPath();
  ctx.roundRect(cabinX + 12, cabinY + 12, 34, 28, 4);
  ctx.roundRect(cabinX + cabinW - 46, cabinY + 12, 34, 28, 4);
  ctx.fill();

  // Roof-mounted anemometer mast
  const mastBaseX = 0;
  const mastBaseY = cabinY;
  const mastTopY = cabinY - 28;
  ctx.strokeStyle = CONFIG.COLORS.METAL;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mastBaseX, mastBaseY);
  ctx.lineTo(mastBaseX, mastTopY);
  ctx.stroke();

  // Spinning cup anemometer (projected 2D view)
  const armRadius = 26;
  const cups = 3;
  for (let i = 0; i < cups; i++) {
    const angle = state.anemometerAngle + (i * Math.PI * 2) / cups;
    const x = Math.cos(angle) * armRadius;
    const depth = Math.sin(angle);
    const radius = 6 + depth * 1.8;

    ctx.strokeStyle = CONFIG.COLORS.METAL;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mastBaseX, mastTopY);
    ctx.lineTo(x, mastTopY);
    ctx.stroke();

    ctx.fillStyle = CONFIG.COLORS.CUP;
    ctx.beginPath();
    ctx.arc(x, mastTopY, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function render() {
  const { width, height } = state;
  ctx.clearRect(0, 0, width, height);

  drawSky(width, height);
  drawMountains(width, height);
  drawCableAndGondola(width, height);
}

function gameLoop(timestamp) {
  if (!state.lastFrameTime) {
    state.lastFrameTime = timestamp;
  }

  const rawDt = (timestamp - state.lastFrameTime) / 1000;
  state.lastFrameTime = timestamp;
  const dt = Math.min(rawDt, CONFIG.MAX_DT);

  update(dt);
  render();

  window.requestAnimationFrame(gameLoop);
}

function init() {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  window.requestAnimationFrame(gameLoop);
}

init();
