// Neon Kickoff — shared constants: pitch geometry, teams, timing.
// One job: every number the rest of the game agrees on lives here.

export const W = 1280;
export const H = 720;

// Crowd strip along the top; the pitch sits below it.
export const CROWD_H = 64;
export const PITCH = { x: 70, y: 116, w: 1140, h: 556 };
export const GOAL_HALF = 78; // half the goal-mouth height
export const GOAL_DEPTH = 34;
export const MATCH_SECONDS = 90;
export const PLAYER_R = 15;
export const BALL_R = 9;

export const TEAMS = {
  red: {
    name: 'NEON RED',
    short: 'RED',
    kit: '#ff3b5c',
    trim: '#ffd166',
    skin: '#f2c79b',
    attackDir: 1, // attacks the right-hand goal
    numbers: [1, 4, 5, 8, 9],
  },
  blue: {
    name: 'BLUE BOLT',
    short: 'BLU',
    kit: '#2f7bff',
    trim: '#7fe7ff',
    skin: '#e8b98a',
    attackDir: -1, // attacks the left-hand goal
    numbers: [1, 3, 6, 7, 10],
  },
};

// Roles, as fractions of the pitch from the team's own goal line.
export const FORMATION = [
  { role: 'GK', fx: 0.05, fy: 0.5 },
  { role: 'DF', fx: 0.28, fy: 0.28 },
  { role: 'DF', fx: 0.28, fy: 0.72 },
  { role: 'MF', fx: 0.52, fy: 0.5 },
  { role: 'ST', fx: 0.72, fy: 0.5 },
];

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const lerp = (a, b, t) => a + (b - a) * t;
