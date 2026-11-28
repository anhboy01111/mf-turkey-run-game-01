export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GROUND_Y = 585;

export const GOAL_DISTANCE_M = 1000;
export const PIXELS_PER_METER = 18;

export const PHYSICS = {
  gravity: 2100,
  jumpVelocity: -760,
  flapVelocity: -620,
  moveSpeed: 360,
  dashSpeed: 740,
  dashDuration: 0.24,
  dashCost: 34,
  staminaRegen: 22,
};

export const STAGES = [
  {
    id: 'farmyard',
    name: 'STAGE 1 · AUTUMN FARMYARD',
    minM: 0,
    maxM: 350,
    skyTop: '#451a03',
    skyBottom: '#d97706',
    groundTop: '#92400e',
    groundBottom: '#451a03',
    knifeRate: 3.4,
    ovenRate: 5.2,
    farmerBaseSpeed: 215,
  },
  {
    id: 'barn',
    name: 'STAGE 2 · HARVEST BARN',
    minM: 350,
    maxM: 700,
    skyTop: '#2a1205',
    skyBottom: '#9a3412',
    groundTop: '#78350f',
    groundBottom: '#291005',
    knifeRate: 2.3,
    ovenRate: 3.8,
    farmerBaseSpeed: 255,
  },
  {
    id: 'kitchen',
    name: 'STAGE 3 · KITCHEN GAUNTLET',
    minM: 700,
    maxM: 1000,
    skyTop: '#1f0b07',
    skyBottom: '#7f1d1d',
    groundTop: '#57534e',
    groundBottom: '#292524',
    knifeRate: 1.55,
    ovenRate: 2.75,
    farmerBaseSpeed: 295,
  },
];

export function getStageForDistance(meters) {
  if (meters >= 700) return STAGES[2];
  if (meters >= 350) return STAGES[1];
  return STAGES[0];
}
