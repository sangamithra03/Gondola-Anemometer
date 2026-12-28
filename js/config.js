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

  // Selectable levels
  LEVELS: [
    {
      id: "breeze",
      name: "Alpine Breeze",
      description: "Steady valley winds",
      wind: { BASE_SPEED: 5.0, GUST_AMPLITUDE: 2.0, GUST_FREQUENCY: 0.3 },
    },
    {
      id: "gusts",
      name: "Ridge Gusts",
      description: "Variable crosswinds",
      wind: { BASE_SPEED: 8.5, GUST_AMPLITUDE: 4.5, GUST_FREQUENCY: 0.55 },
    },
    {
      id: "gale",
      name: "Summit Gale",
      description: "Strong mountain gusts",
      wind: { BASE_SPEED: 13.0, GUST_AMPLITUDE: 6.5, GUST_FREQUENCY: 0.8 },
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
