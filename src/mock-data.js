/**
 * Mock weather & transit scenarios for design verification.
 * Data shape matches the normalized contract for MeteoSwiss + SBB/ZVV.
 */

const dep = (time, delayMin = 0, cancelled = false) => ({ time, delayMin, cancelled });

export const MOCK_TRANSIT_STATES = {
  normal: {
    s4: { line: "S4", disruption: false, departures: [dep("17:42"), dep("18:02"), dep("18:22")] },
    bus70: { line: "70", disruption: false, departures: [dep("17:48"), dep("18:03"), dep("18:18")] },
  },
  delayed: {
    s4: { line: "S4", disruption: false, departures: [dep("17:42", 3), dep("18:02"), dep("18:22", 1)] },
    bus70: { line: "70", disruption: false, departures: [dep("17:48", 2), dep("18:03"), dep("18:18")] },
  },
  disrupted: {
    s4: { line: "S4", disruption: true, departures: [dep("17:42", 0, true), dep("18:02", 7), dep("18:22", 2)] },
    bus70: { line: "70", disruption: false, departures: [dep("17:48", 4), dep("18:03"), dep("18:18")] },
  },
};

export const MOCK_SCENARIOS = {
  "sunny-steady": {
    label: "Sunny All Day (Steady)",
    dateIso: "2026-06-14T08:30:00+02:00",
    current: { condition: "sunny", tempC: 15, windKmh: 9, gustKmh: 16 },
    remainingDay: { highC: 24, lowC: 14 },
    transitions: [],
    transit: MOCK_TRANSIT_STATES.normal,
  },
  "light-rain-clearing": {
    label: "Light Rain + Sunrise",
    dateIso: "2026-10-18T06:45:00+02:00",
    current: { condition: "light-rain", tempC: 9, windKmh: 14, gustKmh: 22 },
    remainingDay: { highC: 14, lowC: 8 },
    transitions: [
      { time: "07:51", condition: "sunrise" },
      { time: "11:00", condition: "sunny" },
    ],
    transit: MOCK_TRANSIT_STATES.delayed,
  },
  "heavy-rain-windy": {
    label: "Heavy Rain + Windy + Cooling",
    dateIso: "2026-12-13T17:30:00+01:00",
    current: { condition: "heavy-rain", tempC: 8, windKmh: 31, gustKmh: 48 },
    remainingDay: { highC: 8, lowC: 3 },
    transitions: [
      { time: "19:00", condition: "rain" },
      { time: "21:00", condition: "partly-cloudy-night" },
    ],
    transit: MOCK_TRANSIT_STATES.disrupted,
  },
  "busy-day": {
    label: "Busy Day (Storm Later)",
    dateIso: "2026-04-22T07:45:00+02:00",
    current: { condition: "partly-cloudy", tempC: 10, windKmh: 18, gustKmh: 29 },
    remainingDay: { highC: 17, lowC: 9 },
    transitions: [
      { time: "10:00", condition: "light-rain" },
      { time: "13:00", condition: "thunderstorm" },
      { time: "16:00", condition: "partly-cloudy" },
      { time: "19:00", condition: "sunny" },
    ],
    transit: MOCK_TRANSIT_STATES.delayed,
  },
  thunderstorm: {
    label: "Thunderstorm + Sunset",
    dateIso: "2026-07-24T19:45:00+02:00",
    current: { condition: "thunderstorm", tempC: 23, windKmh: 34, gustKmh: 54 },
    remainingDay: { highC: 23, lowC: 16 },
    transitions: [
      { time: "21:00", condition: "rain" },
      { time: "21:14", condition: "sunset" },
    ],
    transit: MOCK_TRANSIT_STATES.delayed,
  },
  "cold-front": {
    label: "Cold Front (Windy + Snow)",
    dateIso: "2026-01-19T09:00:00+01:00",
    current: { condition: "cloudy", tempC: 5, windKmh: 28, gustKmh: 42 },
    remainingDay: { highC: 5, lowC: -1 },
    transitions: [
      { time: "11:00", condition: "sleet" },
      { time: "14:00", condition: "snow" },
      { time: "20:00", condition: "cloudy" },
    ],
    transit: MOCK_TRANSIT_STATES.normal,
  },
};
