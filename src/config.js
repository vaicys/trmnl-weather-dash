/**
 * Single source of truth for location, transit, threshold, and network configuration.
 */

export const CONFIG = {
  timezone: "Europe/Zurich",
  fetchTimeoutMs: 5000,
  weather: {
    plz: "8041",
    station: "sma",
    windThresholdKmh: 25,
    gustThresholdKmh: 40,
    sunEventLeadHours: 2,
    tempTargetHorizonHours: 24,
    tempTargetMinDeltaC: 2,
    cacheTtlSeconds: 300,
  },
  transit: {
    header: "Manegg",
    minBufferMinutes: 8,
    maxDepartures: 6,
    cacheTtlSeconds: 30,
    train: {
      station: "Zürich Manegg",
      line: "S4",
      category: "S",
      number: "4",
      toPattern: /Zürich\s+HB/i,
    },
    bus: {
      station: "Zürich, Manegg",
      line: "70",
      number: "70",
      toPattern: /Wollishofen|Morgental/i,
    },
  },
};
