/**
 * The example servers on the Infrastructure planet: an illustration, not a list of where anything is
 * hosted. Kuala Lumpur is first because the deploy starts there.
 */
export const SERVERS = [
  { name: 'Kuala Lumpur', lon: 101.7, lat: 3.1 },
  { name: 'Jakarta', lon: 106.8, lat: -6.2 },
  { name: 'Manila', lon: 121, lat: 14.6 },
  { name: 'Hong Kong', lon: 114.2, lat: 22.3 },
  { name: 'Tokyo', lon: 139.7, lat: 35.7 },
  { name: 'Seoul', lon: 127, lat: 37.5 },
  { name: 'Mumbai', lon: 72.9, lat: 19.1 },
  { name: 'Dubai', lon: 55.3, lat: 25.2 },
]

/** When each stage of the deploy starts, in seconds. */
export const TIMES = { push: 0, ci: 1.3, infra: 3.1, deploy: 4.9, health: 7.5, end: 8.9 }
