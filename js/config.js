export const CONFIG = {
  // Maximum delta time in seconds to keep simulation stable after tab switches
  MAX_DT: 0.05,

  // Initial ambient wind settings (m/s)
  WIND: {
    BASE_SPEED: 6.5,
    GUST_AMPLITUDE: 3.5,
    GUST_FREQUENCY: 0.35,
  },

  // Visual palette
  COLORS: {
    SKY_TOP: "#142a44",
    SKY_MID: "#2c5d87",
    SKY_BOTTOM: "#a9c9dc",
    MOUNTAIN_FAR: "#35536e",
    MOUNTAIN_NEAR: "#22384c",
    CABLE: "#1b2631",
    GONDOLA_BODY: "#e8eef2",
    GONDOLA_STRIPE: "#d9534f",
    GONDOLA_WINDOW: "#233c52",
    METAL: "#cfd8dc",
    CUP: "#ff9f43",
  },
};
