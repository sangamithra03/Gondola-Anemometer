import { CONFIG } from "./config.js";
import { drawEnvironment, getGondolaAnchor } from "./scene.js";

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

function drawGondola(w, h) {
  const { x: pivotX, y: pivotY } = getGondolaAnchor(w, h, 1, 0.5);

  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(state.gondolaSway);

  // Carriage wheel on track cable
  ctx.fillStyle = CONFIG.COLORS.TOWER_HIGHLIGHT;
  ctx.beginPath();
  ctx.roundRect(-12, -5, 24, 9, 3);
  ctx.fill();

  // Hanger arm
  ctx.strokeStyle = CONFIG.COLORS.METAL;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(0, 48);
  ctx.stroke();

  // Cabin body
  const cabinW = 76;
  const cabinH = 54;
  const cabinX = -cabinW / 2;
  const cabinY = 48;

  ctx.fillStyle = CONFIG.COLORS.GONDOLA_BODY;
  ctx.beginPath();
  ctx.roundRect(cabinX, cabinY, cabinW, cabinH, 10);
  ctx.fill();

  // Accent stripe
  ctx.fillStyle = CONFIG.COLORS.GONDOLA_STRIPE;
  ctx.fillRect(cabinX, cabinY + cabinH - 16, cabinW, 9);

  // Windows
  ctx.fillStyle = CONFIG.COLORS.GONDOLA_WINDOW;
  ctx.beginPath();
  ctx.roundRect(cabinX + 9, cabinY + 9, 25, 21, 3);
  ctx.roundRect(cabinX + cabinW - 34, cabinY + 9, 25, 21, 3);
  ctx.fill();

  // Roof-mounted anemometer mast
  const mastBaseX = 0;
  const mastBaseY = cabinY;
  const mastTopY = cabinY - 22;
  ctx.strokeStyle = CONFIG.COLORS.METAL;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(mastBaseX, mastBaseY);
  ctx.lineTo(mastBaseX, mastTopY);
  ctx.stroke();

  // Spinning cup anemometer (projected 2D view)
  const armRadius = 20;
  const cups = 3;
  for (let i = 0; i < cups; i++) {
    const angle = state.anemometerAngle + (i * Math.PI * 2) / cups;
    const x = Math.cos(angle) * armRadius;
    const depth = Math.sin(angle);
    const radius = 4.5 + depth * 1.4;

    ctx.strokeStyle = CONFIG.COLORS.METAL;
    ctx.lineWidth = 1.8;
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

  drawEnvironment(ctx, width, height, state.time);
  drawGondola(width, height);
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
