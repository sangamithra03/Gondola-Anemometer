import { CONFIG } from "./config.js";
import { drawEnvironment, getGondolaAnchor } from "./scene.js";
import { initAudio, updateWindSound, playEqualizeChime, setMuted, isMuted } from "./audio.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const hudEl = document.getElementById("hud");
const hudLevelEl = document.getElementById("hud-level");
const windSpeedEl = document.getElementById("wind-speed");
const windGaugeFillEl = document.getElementById("wind-gauge-fill");
const crosswindReadoutEl = document.getElementById("crosswind-readout");
const rotorAngleEl = document.getElementById("rotor-angle");
const rotorAngleMarkerEl = document.getElementById("rotor-angle-marker");
const waterLevelEl = document.getElementById("water-level");
const waterGaugeFillEl = document.getElementById("water-gauge-fill");
const towerReadingsEl = document.getElementById("tower-readings");
const equalizeBadgeEl = document.getElementById("equalize-badge");
const hudScoreEl = document.getElementById("hud-score");
const hudTimeEl = document.getElementById("hud-time");
const gameStatusEl = document.getElementById("game-status");
const tutorialBannerEl = document.getElementById("tutorial-banner");
const tutorialTitleEl = document.getElementById("tutorial-title");
const tutorialTextEl = document.getElementById("tutorial-text");
const fpsCounterEl = document.getElementById("fps-counter");
const menuEl = document.getElementById("main-menu");
const instructionsEl = document.getElementById("instructions-screen");
const pauseScreenEl = document.getElementById("pause-screen");
const resultScreenEl = document.getElementById("result-screen");
const resultCardEl = document.getElementById("result-card");
const resultTitleEl = document.getElementById("result-title");
const resultSubtitleEl = document.getElementById("result-subtitle");
const resultScoreEl = document.getElementById("result-score");
const resultTimeEl = document.getElementById("result-time");
const nextLevelBtn = document.getElementById("next-level-btn");
const resultRetryBtn = document.getElementById("result-retry-btn");
const resultMenuBtn = document.getElementById("result-menu-btn");
const levelListEl = document.getElementById("level-list");
const playBtn = document.getElementById("play-btn");
const instructionsBtn = document.getElementById("instructions-btn");
const instructionsBackBtn = document.getElementById("instructions-back-btn");
const instructionsPlayBtn = document.getElementById("instructions-play-btn");
const soundBtn = document.getElementById("sound-btn");
const pauseBtn = document.getElementById("pause-btn");
const restartBtn = document.getElementById("restart-btn");
const resumeBtn = document.getElementById("resume-btn");
const pauseRestartBtn = document.getElementById("pause-restart-btn");
const pauseMenuBtn = document.getElementById("pause-menu-btn");
const menuBtn = document.getElementById("menu-btn");

const state = {
  width: 0,
  height: 0,
  time: 0,
  mode: "menu",
  selectedLevelIndex: 0,
  unlockedLevelIndex: 0,
  completedLevels: new Set(),
  ambientWind: CONFIG.LEVELS[0].wind.BASE_SPEED,
  crosswind: 0,
  cableSwayPx: 0,
  windSpeed: CONFIG.LEVELS[0].wind.BASE_SPEED,
  rotorAngleDeg: 0,
  selectedTowerIndex: 0,
  towerRotorAngles: [0, 0, 0, 0],
  towerRotorSpins: [0, 1.1, 2.2, 3.3],
  towerWindReadings: [0, 0, 0],
  gaugesEqualized: false,
  angleChangeFlash: 0,
  keys: { left: false, right: false },
  pointer: { dragging: false, lastX: 0 },
  waterLevel: 12,
  targetWaterLevel: 12,
  waterRiseTimer: 0,
  score: 0,
  remainingTime: 90,
  elapsedTime: 0,
  levelRewarded: false,
  gameStatus: "NOMINAL",
  anemometerAngle: 0,
  gondolaSway: 0,
  lastFrameTime: 0,
  fpsAccumTime: 0,
  fpsFrames: 0,
};

const PROGRESS_STORAGE_KEY = "gondola-anemometer-progress";

function loadProgress() {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.unlockedLevelIndex === "number") {
      state.unlockedLevelIndex = Math.max(
        0,
        Math.min(CONFIG.LEVELS.length - 1, data.unlockedLevelIndex)
      );
    }
    if (Array.isArray(data.completedLevels)) {
      state.completedLevels = new Set(data.completedLevels);
    }
  } catch {
    // Ignore storage read errors
  }
}

function saveProgress() {
  try {
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        unlockedLevelIndex: state.unlockedLevelIndex,
        completedLevels: Array.from(state.completedLevels),
      })
    );
  } catch {
    // Ignore storage write errors
  }
}

function formatTime(seconds) {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function markCurrentLevelCompleted() {
  const level = getActiveLevel();
  const alreadyCompleted = state.completedLevels.has(level.id);
  const prevUnlocked = state.unlockedLevelIndex;

  // Award score once per level attempt based on accuracy and remaining time
  if (!state.levelRewarded && state.towerWindReadings.length > 0) {
    const tolerance = level.equalizeTolerance ?? CONFIG.EQUALIZE_TOLERANCE;
    const spread = Math.max(...state.towerWindReadings) - Math.min(...state.towerWindReadings);
    const accuracyRatio = Math.max(0, 1 - spread / Math.max(0.01, tolerance));
    const accuracyBonus = Math.round(accuracyRatio * 500);
    const timeBonus = Math.round(state.remainingTime * 10);
    state.score += 250 + accuracyBonus + timeBonus;
    state.levelRewarded = true;
  }

  state.completedLevels.add(level.id);
  if (state.selectedLevelIndex + 1 < CONFIG.LEVELS.length) {
    state.unlockedLevelIndex = Math.max(
      state.unlockedLevelIndex,
      state.selectedLevelIndex + 1
    );
  }

  if (!alreadyCompleted || state.unlockedLevelIndex !== prevUnlocked) {
    saveProgress();
    renderLevelButtons();
  }
}

function clampRotorAngle(deg) {
  return Math.max(CONFIG.ROTOR.MIN_ANGLE, Math.min(CONFIG.ROTOR.MAX_ANGLE, deg));
}

function getActiveLevel() {
  return CONFIG.LEVELS[state.selectedLevelIndex] || CONFIG.LEVELS[0];
}

function renderLevelButtons() {
  if (!levelListEl) return;
  levelListEl.innerHTML = "";

  CONFIG.LEVELS.forEach((level, index) => {
    const isUnlocked = index <= state.unlockedLevelIndex;
    const isCompleted = state.completedLevels.has(level.id);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.disabled = !isUnlocked;
    btn.className = `level-btn${index === state.selectedLevelIndex ? " active" : ""}${isCompleted ? " completed" : ""}`;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(index === state.selectedLevelIndex));

    const name = document.createElement("span");
    name.className = "level-btn-name";
    name.textContent = isCompleted ? `✓ ${level.name}` : level.name;

    const desc = document.createElement("span");
    desc.className = "level-btn-desc";
    desc.textContent = isUnlocked ? level.description : "Locked";

    btn.appendChild(name);
    btn.appendChild(desc);

    if (isUnlocked) {
      btn.addEventListener("click", () => {
        state.selectedLevelIndex = index;
        renderLevelButtons();
      });
    }

    levelListEl.appendChild(btn);
  });
}

function resetLevelState() {
  const level = getActiveLevel();
  state.time = 0;
  state.ambientWind = level.wind.BASE_SPEED;
  state.windSpeed = level.wind.BASE_SPEED;
  state.crosswind = 0;
  state.cableSwayPx = 0;
  state.gondolaSway = 0;
  state.selectedTowerIndex = 0;
  state.rotorAngleDeg = 0;
  state.towerRotorAngles = [0, 0, 0, 0];
  state.towerRotorSpins = [0, 1.1, 2.2, 3.3];
  state.angleChangeFlash = 0;
  state.waterLevel = 12;
  state.targetWaterLevel = 12;
  state.waterRiseTimer = 0;
  state.remainingTime = Math.max(50, 90 - state.selectedLevelIndex * 8);
  state.elapsedTime = 0;
  state.levelRewarded = false;
  state.keys.left = false;
  state.keys.right = false;
  recalculateWindReading(false);
  updateHud();
}

function showVictoryScreen() {
  state.mode = "victory";
  state.keys.left = false;
  state.keys.right = false;
  playEqualizeChime();
  updateWindSound(0, 0, false);
  if (resultCardEl) {
    resultCardEl.classList.add("victory");
    resultCardEl.classList.remove("failure");
  }
  if (resultTitleEl) resultTitleEl.textContent = "Stage Complete!";
  if (resultSubtitleEl) {
    resultSubtitleEl.textContent = "All tower wind gauges are equalized within tolerance.";
  }
  if (resultScoreEl) resultScoreEl.textContent = String(state.score);
  if (resultTimeEl) resultTimeEl.textContent = formatTime(state.elapsedTime);
  if (nextLevelBtn) {
    const hasNext = state.selectedLevelIndex + 1 < CONFIG.LEVELS.length;
    nextLevelBtn.classList.toggle("hidden", !hasNext);
  }
  if (resultRetryBtn) resultRetryBtn.textContent = "Play Again";
  if (resultScreenEl) resultScreenEl.classList.remove("hidden");
}

function showFailureScreen(reason) {
  state.mode = "failure";
  state.keys.left = false;
  state.keys.right = false;
  if (resultCardEl) {
    resultCardEl.classList.add("failure");
    resultCardEl.classList.remove("victory");
  }
  if (resultTitleEl) resultTitleEl.textContent = "Stage Failed";
  if (resultSubtitleEl) resultSubtitleEl.textContent = reason;
  if (resultScoreEl) resultScoreEl.textContent = String(state.score);
  if (resultTimeEl) resultTimeEl.textContent = formatTime(state.elapsedTime);
  if (nextLevelBtn) nextLevelBtn.classList.add("hidden");
  if (resultRetryBtn) resultRetryBtn.textContent = "Retry Level";
  if (resultScreenEl) resultScreenEl.classList.remove("hidden");
}

function startGame() {
  initAudio();
  const level = getActiveLevel();
  state.mode = "playing";
  resetLevelState();
  if (hudLevelEl) hudLevelEl.textContent = level.name;
  if (menuEl) menuEl.classList.add("hidden");
  if (instructionsEl) instructionsEl.classList.add("hidden");
  if (pauseScreenEl) pauseScreenEl.classList.add("hidden");
  if (resultScreenEl) resultScreenEl.classList.add("hidden");
  if (hudEl) hudEl.classList.remove("hidden");
}

function pauseGame() {
  if (state.mode !== "playing") return;
  state.mode = "paused";
  state.keys.left = false;
  state.keys.right = false;
  updateWindSound(0, 0, false);
  if (pauseScreenEl) pauseScreenEl.classList.remove("hidden");
}

function resumeGame() {
  if (state.mode !== "paused") return;
  state.mode = "playing";
  state.lastFrameTime = 0;
  if (pauseScreenEl) pauseScreenEl.classList.add("hidden");
}

function restartLevel() {
  startGame();
}

function showMenu() {
  state.mode = "menu";
  if (hudEl) hudEl.classList.add("hidden");
  if (instructionsEl) instructionsEl.classList.add("hidden");
  if (pauseScreenEl) pauseScreenEl.classList.add("hidden");
  if (resultScreenEl) resultScreenEl.classList.add("hidden");
  if (menuEl) menuEl.classList.remove("hidden");
}

function showInstructions() {
  state.mode = "instructions";
  if (hudEl) hudEl.classList.add("hidden");
  if (menuEl) menuEl.classList.add("hidden");
  if (pauseScreenEl) pauseScreenEl.classList.add("hidden");
  if (instructionsEl) instructionsEl.classList.remove("hidden");
}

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

function getCatchFactor(angleDeg) {
  const angleRad = (angleDeg * Math.PI) / 180;
  return Math.max(0.15, Math.cos(angleRad));
}

function recalculateWindReading(allowVictory = true) {
  const level = getActiveLevel();
  const factors = level.towerWindFactors || CONFIG.TOWER_WIND_FACTORS;
  const tolerance = level.equalizeTolerance ?? CONFIG.EQUALIZE_TOLERANCE;

  // Keep selected tower index inside the active tower count
  if (state.selectedTowerIndex >= factors.length) {
    state.selectedTowerIndex = 0;
  }

  // Calculate independent wind-speed reading for each tower from its own rotor angle & crosswind
  state.towerWindReadings = factors.map((factor, i) => {
    const catchFactor = getCatchFactor(state.towerRotorAngles[i] ?? 0);
    const crosswindBias = state.crosswind * ((i - (factors.length - 1) / 2) * 0.28);
    return Math.max(0, (state.ambientWind * factor + crosswindBias) * catchFactor);
  });

  // Primary displayed angle & reading reflect the currently selected tower
  state.rotorAngleDeg = state.towerRotorAngles[state.selectedTowerIndex] ?? 0;
  state.windSpeed = state.towerWindReadings[state.selectedTowerIndex] ?? state.ambientWind;

  const minReading = Math.min(...state.towerWindReadings);
  const maxReading = Math.max(...state.towerWindReadings);
  state.gaugesEqualized = (maxReading - minReading) <= tolerance;

  if (allowVictory && state.mode === "playing" && state.gaugesEqualized) {
    markCurrentLevelCompleted();
    showVictoryScreen();
  }

  if (state.windSpeed >= 14 || state.waterLevel >= 80) {
    state.gameStatus = "CRITICAL";
  } else if (state.windSpeed >= 9.5 || state.waterLevel >= 60) {
    state.gameStatus = "CAUTION";
  } else {
    state.gameStatus = "NOMINAL";
  }
}

function isTowerSubmerged(index) {
  const threshold = CONFIG.LEVER_SUBMERGE_LEVELS?.[index] ?? 100;
  return state.waterLevel >= threshold;
}

function setSelectedTowerAngle(nextDeg) {
  const idx = state.selectedTowerIndex;
  // Prevent players from adjusting a lever once it is submerged
  if (isTowerSubmerged(idx)) {
    return false;
  }
  const clamped = clampRotorAngle(nextDeg);
  if (clamped !== state.towerRotorAngles[idx]) {
    state.towerRotorAngles[idx] = clamped;
    state.rotorAngleDeg = clamped;
    state.angleChangeFlash = 1;
    recalculateWindReading();
    updateHud();
    return true;
  }
  return false;
}

function updateHud() {
  if (windSpeedEl) {
    windSpeedEl.textContent = `${state.windSpeed.toFixed(1)} m/s`;
  }
  if (windGaugeFillEl) {
    const windPct = Math.max(0, Math.min(100, (state.windSpeed / 22) * 100));
    windGaugeFillEl.style.width = `${windPct.toFixed(1)}%`;
  }
  if (crosswindReadoutEl) {
    const arrow = state.crosswind >= 0 ? "→" : "←";
    crosswindReadoutEl.textContent = `${arrow} ${Math.abs(state.crosswind).toFixed(1)} m/s`;
  }
  if (rotorAngleEl) {
    const roundedAngle = Math.round(state.rotorAngleDeg);
    const sign = roundedAngle > 0 ? "+" : "";
    rotorAngleEl.textContent = `${sign}${roundedAngle}°`;
  }
  if (rotorAngleMarkerEl) {
    const span = CONFIG.ROTOR.MAX_ANGLE - CONFIG.ROTOR.MIN_ANGLE;
    const normalized = ((state.rotorAngleDeg - CONFIG.ROTOR.MIN_ANGLE) / span) * 2 - 1;
    const markerPct = Math.max(4, Math.min(96, 50 + normalized * 46));
    rotorAngleMarkerEl.style.left = `${markerPct.toFixed(1)}%`;
  }
  if (waterLevelEl) {
    waterLevelEl.textContent = `${Math.round(state.waterLevel)}%`;
  }
  if (waterGaugeFillEl) {
    waterGaugeFillEl.style.width = `${state.waterLevel.toFixed(1)}%`;
  }
  if (towerReadingsEl) {
    const buttons = towerReadingsEl.querySelectorAll(".tower-pill");
    buttons.forEach((btn, i) => {
      if (i < state.towerWindReadings.length) {
        const submerged = isTowerSubmerged(i);
        btn.classList.remove("hidden");
        btn.classList.toggle("active", i === state.selectedTowerIndex && !submerged);
        btn.classList.toggle("submerged", submerged);
        btn.disabled = submerged;
        btn.textContent = submerged
          ? `T${i + 1}: LOCKED`
          : `T${i + 1}: ${state.towerWindReadings[i].toFixed(1)}`;
      } else {
        btn.classList.add("hidden");
      }
    });
  }
  if (tutorialBannerEl && state.mode === "playing") {
    const level = getActiveLevel();
    if (level.isStarter) {
      tutorialBannerEl.classList.remove("hidden");
      if (state.gaugesEqualized) {
        tutorialBannerEl.classList.add("equalized");
        if (tutorialTitleEl) tutorialTitleEl.textContent = "Balanced!";
        if (tutorialTextEl) {
          tutorialTextEl.textContent = "T1 and T2 are equalized within tolerance. Try Alpine Breeze when you're ready!";
        }
      } else {
        tutorialBannerEl.classList.remove("equalized");
        if (tutorialTitleEl) tutorialTitleEl.textContent = "Starter Stage:";
        if (tutorialTextEl) {
          tutorialTextEl.innerHTML =
            "Use <strong>← / →</strong>, <strong>A / D</strong>, drag, or scroll to tilt the rotor angle until <strong>T1</strong> and <strong>T2</strong> are <strong>EQUALIZED</strong>.";
        }
      }
    } else {
      tutorialBannerEl.classList.add("hidden");
    }
  } else if (tutorialBannerEl) {
    tutorialBannerEl.classList.add("hidden");
  }
  if (equalizeBadgeEl) {
    if (state.gaugesEqualized) {
      equalizeBadgeEl.textContent = "EQUALIZED";
      equalizeBadgeEl.className = "hud-status status-equalized";
    } else {
      equalizeBadgeEl.textContent = "UNBALANCED";
      equalizeBadgeEl.className = "hud-status status-caution";
    }
  }
  if (hudScoreEl) {
    hudScoreEl.textContent = String(state.score);
  }
  if (hudTimeEl) {
    hudTimeEl.textContent = formatTime(state.remainingTime);
  }
  if (gameStatusEl) {
    gameStatusEl.textContent = state.gameStatus;
    gameStatusEl.className = `hud-status status-${state.gameStatus.toLowerCase()}`;
  }
}

function update(dt) {
  if (state.mode === "paused" || state.mode === "victory" || state.mode === "failure") {
    return;
  }
  state.time += dt;

  // Ambient wind and crosswind oscillation driven by the selected level
  const level = getActiveLevel();
  const { wind } = level;
  const gust = Math.sin(state.time * wind.GUST_FREQUENCY) * wind.GUST_AMPLITUDE;
  state.ambientWind = Math.max(0, wind.BASE_SPEED + gust);
  // Predictable crosswind wave scaled by level difficulty (index + crosswindScale)
  const difficultyFactor = 1 + state.selectedLevelIndex * 0.2;
  const crosswindScale = level.crosswindScale ?? 1.0;
  const crosswindFreq = 0.28 + state.selectedLevelIndex * 0.06;
  state.crosswind = Math.sin(state.time * crosswindFreq) * (0.8 + wind.GUST_AMPLITUDE * 0.35) * crosswindScale * difficultyFactor;

  // Adjust selected tower's rotor angle with Left/Right (or A/D) while playing
  if (state.mode === "playing") {
    const turnRate = CONFIG.ROTOR.TURN_RATE;
    const current = state.towerRotorAngles[state.selectedTowerIndex] ?? 0;
    if (state.keys.left) {
      setSelectedTowerAngle(current - turnRate * dt);
    }
    if (state.keys.right) {
      setSelectedTowerAngle(current + turnRate * dt);
    }
  }

  // Smoothly decay visual feedback flash
  if (state.angleChangeFlash > 0) {
    state.angleChangeFlash = Math.max(0, state.angleChangeFlash - dt * 2.8);
  }

  // Update dynamic wind ambiance sound
  updateWindSound(state.ambientWind, state.crosswind, state.mode === "playing");

  // Calculate independent wind-speed readings across all towers
  recalculateWindReading();

  // Gradual cable sway driven by crosswind (reduced when gauges are equalized)
  const damping = state.gaugesEqualized ? 0.5 : 1.0;
  const targetCableSway = state.crosswind * 3.8 * damping;
  state.cableSwayPx += (targetCableSway - state.cableSwayPx) * Math.min(1, dt * 1.6);

  // Spin the roof anemometer & each tower's cup rotors using its own reading
  state.anemometerAngle += state.windSpeed * 0.75 * dt;
  for (let i = 0; i < state.towerRotorSpins.length; i++) {
    const towerSpeed = state.towerWindReadings[i] ?? state.windSpeed;
    state.towerRotorSpins[i] += towerSpeed * 0.7 * dt;
  }

  // Gentle gondola sway driven by effective wind load
  state.gondolaSway = Math.sin(state.time * 1.1) * (0.02 + state.windSpeed * 0.008);

  // Track elapsed/remaining time while playing
  if (state.mode === "playing") {
    state.elapsedTime += dt;
    state.remainingTime = Math.max(0, state.remainingTime - dt);
    if (state.remainingTime <= 0) {
      showFailureScreen("Time expired before all tower gauges were equalized.");
      return;
    }
  }

  // Rising water increases every 10 seconds while playing, gradually submerging lower levers
  if (state.mode === "playing") {
    state.waterRiseTimer += dt;
    if (state.waterRiseTimer >= 10) {
      state.waterRiseTimer -= 10;
      const step = level.waterRiseStep ?? 12;
      state.targetWaterLevel = Math.min(100, state.targetWaterLevel + step);
    }
    state.waterLevel += (state.targetWaterLevel - state.waterLevel) * Math.min(1, dt * 1.4);

    // If the currently selected lever becomes submerged, switch to an available lever
    if (isTowerSubmerged(state.selectedTowerIndex)) {
      const count = level.towerCount ?? 3;
      const nextAvailable = Array.from({ length: count }, (_, i) => i).find(
        (i) => !isTowerSubmerged(i)
      );
      if (nextAvailable !== undefined) {
        state.selectedTowerIndex = nextAvailable;
      } else {
        showFailureScreen("All lower control levers were submerged by rising water.");
        return;
      }
    }
  }

  // Update HUD readouts & visual gauges
  updateHud();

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
  const towerCount = getActiveLevel().towerCount ?? 3;
  const { x: pivotX, y: pivotY } = getGondolaAnchor(w, h, 1, 0.5, towerCount, state.cableSwayPx);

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

  drawEnvironment(ctx, width, height, state.time, {
    towerCount: getActiveLevel().towerCount ?? 3,
    selectedTower: state.selectedTowerIndex,
    showSelection: state.mode === "playing",
    angles: state.towerRotorAngles,
    spins: state.towerRotorSpins,
    changeFlash: state.angleChangeFlash,
    crosswind: state.crosswind,
    cableSway: state.cableSwayPx,
    waterLevel: state.waterLevel,
  });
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
  loadProgress();
  renderLevelButtons();
  if (playBtn) playBtn.addEventListener("click", startGame);
  if (instructionsBtn) instructionsBtn.addEventListener("click", showInstructions);
  if (instructionsBackBtn) instructionsBackBtn.addEventListener("click", showMenu);
  if (instructionsPlayBtn) instructionsPlayBtn.addEventListener("click", startGame);
  if (soundBtn) {
    soundBtn.addEventListener("click", () => {
      initAudio();
      const nextMuted = !isMuted();
      setMuted(nextMuted);
      soundBtn.textContent = nextMuted ? "Sound: Off" : "Sound: On";
      soundBtn.setAttribute("aria-pressed", String(nextMuted));
    });
  }
  if (pauseBtn) pauseBtn.addEventListener("click", pauseGame);
  if (restartBtn) restartBtn.addEventListener("click", restartLevel);
  if (resumeBtn) resumeBtn.addEventListener("click", resumeGame);
  if (pauseRestartBtn) pauseRestartBtn.addEventListener("click", restartLevel);
  if (pauseMenuBtn) pauseMenuBtn.addEventListener("click", showMenu);
  if (nextLevelBtn) {
    nextLevelBtn.addEventListener("click", () => {
      if (state.selectedLevelIndex + 1 < CONFIG.LEVELS.length) {
        state.selectedLevelIndex += 1;
        renderLevelButtons();
        startGame();
      }
    });
  }
  if (resultRetryBtn) resultRetryBtn.addEventListener("click", restartLevel);
  if (resultMenuBtn) resultMenuBtn.addEventListener("click", showMenu);
  if (menuBtn) menuBtn.addEventListener("click", showMenu);

  if (towerReadingsEl) {
    towerReadingsEl.querySelectorAll(".tower-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.tower);
        const count = getActiveLevel().towerCount ?? 3;
        if (idx >= 0 && idx < count && !isTowerSubmerged(idx)) {
          state.selectedTowerIndex = idx;
          recalculateWindReading();
          updateHud();
        }
      });
    });
  }

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (state.mode === "instructions") {
        showMenu();
      } else if (state.mode === "playing") {
        pauseGame();
      } else if (state.mode === "paused") {
        resumeGame();
      }
    }
    if ((event.key === "p" || event.key === "P") && (state.mode === "playing" || state.mode === "paused")) {
      if (state.mode === "playing") pauseGame();
      else resumeGame();
    }
    if ((event.key === "r" || event.key === "R") && (state.mode === "playing" || state.mode === "paused")) {
      restartLevel();
    }
    if (state.mode === "playing") {
      const count = getActiveLevel().towerCount ?? 3;
      if (event.key === "1" || event.key === "2" || event.key === "3" || event.key === "4") {
        const idx = Number(event.key) - 1;
        if (idx < count && !isTowerSubmerged(idx)) {
          state.selectedTowerIndex = idx;
          recalculateWindReading();
          updateHud();
        }
      }
      if (event.key === "Tab") {
        event.preventDefault();
        for (let step = 1; step <= count; step++) {
          const candidate = (state.selectedTowerIndex + step) % count;
          if (!isTowerSubmerged(candidate)) {
            state.selectedTowerIndex = candidate;
            recalculateWindReading();
            updateHud();
            break;
          }
        }
      }
    }
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      state.keys.left = true;
    }
    if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      state.keys.right = true;
    }
  });

  window.addEventListener("keyup", (event) => {
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      state.keys.left = false;
    }
    if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      state.keys.right = false;
    }
  });

  // Mouse drag control on canvas to adjust rotor angle
  canvas.addEventListener("pointerdown", (event) => {
    if (state.mode !== "playing") return;
    state.pointer.dragging = true;
    state.pointer.lastX = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!state.pointer.dragging || state.mode !== "playing") return;
    const dx = event.clientX - state.pointer.lastX;
    state.pointer.lastX = event.clientX;
    const current = state.towerRotorAngles[state.selectedTowerIndex] ?? 0;
    setSelectedTowerAngle(current + dx * CONFIG.ROTOR.DRAG_SCALE);
  });

  const endDrag = (event) => {
    if (!state.pointer.dragging) return;
    state.pointer.dragging = false;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  // Mouse wheel control to fine-tune rotor angle
  canvas.addEventListener(
    "wheel",
    (event) => {
      if (state.mode !== "playing") return;
      event.preventDefault();
      const direction = Math.sign(event.deltaY);
      const current = state.towerRotorAngles[state.selectedTowerIndex] ?? 0;
      setSelectedTowerAngle(current - direction * CONFIG.ROTOR.WHEEL_STEP);
    },
    { passive: false }
  );

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  window.requestAnimationFrame(gameLoop);
}

init();
