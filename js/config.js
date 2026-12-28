export const CONFIG = {
  // Maximum delta time in seconds to keep simulation stable after tab switches
  MAX_DT: 0.05,

  // Initial ambient wind settings (m/s)
  WIND: {
    BASE_SPEED: 6.5,
    GUST_AMPLITUDE: 3.5,
    GUST_FREQUENCY: 0.35,
  },

  // Adjustable rotor angle limits and control sensitivity
  ROTOR: {
    MIN_ANGLE: -45,
    MAX_ANGLE: 45,
    TURN_RATE: 48,   // degrees per second (keyboard)
    WHEEL_STEP: 3,   // degrees per scroll tick (mouse wheel)
    DRAG_SCALE: 0.25, // degrees per pixel dragged (mouse drag)
  },

  // Per-tower wind exposure multipliers and equalization tolerance (m/s)
  TOWER_WIND_FACTORS: [0.88, 1.0, 1.15],
  EQUALIZE_TOLERANCE: 1.2,

  // Water level (%) at which each lower control lever (T1..T4) becomes submerged and locked
  LEVER_SUBMERGE_LEVELS: [55, 68, 80, 90],

  // Selectable levels
  LEVELS: [
    {
      id: "starter",
      name: "Calm Starter",
      description: "2 towers • Learn to equalize",
      towerCount: 2,
      towerWindFactors: [0.9, 1.12],
      equalizeTolerance: 1.5,
      crosswindScale: 0.6,
      waterRiseStep: 10,
      isStarter: true,
      wind: { BASE_SPEED: 4.5, GUST_AMPLITUDE: 1.0, GUST_FREQUENCY: 0.2 },
    },
    {
      id: "breeze",
      name: "Alpine Breeze",
      description: "3 towers • Steady winds",
      towerCount: 3,
      towerWindFactors: [0.88, 1.0, 1.15],
      equalizeTolerance: 1.2,
      crosswindScale: 0.9,
      waterRiseStep: 12,
      wind: { BASE_SPEED: 5.0, GUST_AMPLITUDE: 2.0, GUST_FREQUENCY: 0.3 },
    },
    {
      id: "gusts",
      name: "Ridge Gusts",
      description: "3 towers • Crosswind & water",
      towerCount: 3,
      towerWindFactors: [0.84, 1.0, 1.18],
      equalizeTolerance: 0.9,
      crosswindScale: 1.35,
      waterRiseStep: 15,
      wind: { BASE_SPEED: 8.5, GUST_AMPLITUDE: 4.5, GUST_FREQUENCY: 0.55 },
    },
    {
      id: "gale",
      name: "Summit Gale",
      description: "3 towers • High crosswind & flood",
      towerCount: 3,
      towerWindFactors: [0.78, 1.0, 1.24],
      equalizeTolerance: 0.65,
      crosswindScale: 1.85,
      waterRiseStep: 18,
      wind: { BASE_SPEED: 13.0, GUST_AMPLITUDE: 6.5, GUST_FREQUENCY: 0.8 },
    },
    {
      id: "tempest",
      name: "Peak Tempest",
      description: "4 towers • Severe crosswind",
      towerCount: 4,
      towerWindFactors: [0.74, 0.92, 1.1, 1.3],
      equalizeTolerance: 0.55,
      crosswindScale: 2.2,
      waterRiseStep: 22,
      wind: { BASE_SPEED: 15.0, GUST_AMPLITUDE: 7.5, GUST_FREQUENCY: 0.95 },
    },
    {
      id: "whiteout",
      name: "Whiteout Finale",
      description: "4 towers • Master challenge",
      towerCount: 4,
      towerWindFactors: [0.7, 0.9, 1.12, 1.34],
      equalizeTolerance: 0.5,
      crosswindScale: 2.5,
      waterRiseStep: 25,
      wind: { BASE_SPEED: 16.5, GUST_AMPLITUDE: 8.0, GUST_FREQUENCY: 1.05 },
    },
  ],

  // Visual palette
  COLORS: {
    SKY_TOP: "#3b82c4",
    SKY_MID: "#7ab3e0",
    SKY_BOTTOM: "#dceef9",
    SUN: "rgba(255, 248, 220, 0.9)",
    SUN_GLOW: "rgba(255, 242, 195, 0.25)",
    CLOUD: "rgba(255, 255, 255, 0.55)",
    MOUNTAIN_FAR: "#7f9bb5",
    MOUNTAIN_FAR_SNOW: "#edf5fb",
    MOUNTAIN_MID: "#55718c",
    MOUNTAIN_NEAR: "#344e63",
    TREES: "#253b4a",
    TOWER_STEEL: "#2d3b48",
    TOWER_HIGHLIGHT: "#566b7e",
    STATION_WALL: "#e6edf2",
    STATION_ROOF: "#2f4152",
    CABLE: "#1b2631",
    CABLE_HAUL: "#314252",
    GONDOLA_BODY: "#e8eef2",
    GONDOLA_STRIPE: "#d9534f",
    GONDOLA_WINDOW: "#233c52",
    METAL: "#cfd8dc",
    CUP: "#ff9f43",
  },
};
