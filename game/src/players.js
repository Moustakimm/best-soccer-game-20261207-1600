// Neon Kickoff — the ten players: creation, movement, stamina, AI.
// One job: everyone on the pitch — where they stand, how they run, who they chase.

import { PITCH, TEAMS, FORMATION, PLAYER_R, clamp, dist, lerp } from './config.js';

const BASE_SPEED = 215;
const SPRINT_SPEED = 330;

export function createTeams() {
  const teams = { red: [], blue: [] };
  for (const [key, team] of Object.entries(TEAMS)) {
    const dir = team.attackDir;
    team.numbers.forEach((num, i) => {
      const spot = FORMATION[i];
      const hx = dir === 1 ? spot.fx : 1 - spot.fx;
      teams[key].push({
        team: key,
        number: num,
        role: spot.role,
        x: PITCH.x + PITCH.w * hx,
        y: PITCH.y + PITCH.h * spot.fy,
        vx: 0, vy: 0,
        face: dir === 1 ? 0 : Math.PI,
        stamina: 100,
        sprinting: false,
        speed: BASE_SPEED,
        stealCooldown: 0,
        controlled: key === 'red' && i === 4, // the red striker is the player
      });
    });
  }
  return teams;
}

export function formationSpot(p, ball, teams) {
  // Home position, mirrored for the blue side.
  const dir = TEAMS[p.team].attackDir;
  const spot = FORMATION[teams[p.team].indexOf(p)];
  const hx = dir === 1 ? spot.fx : 1 - spot.fx;
  let tx = PITCH.x + PITCH.w * hx;
  let ty = PITCH.y + PITCH.h * spot.fy;
  if (p.role === 'GK') {
    // The keeper shuffles along the goal line, tracking the ball.
    tx = PITCH.x + (dir === 1 ? 26 : PITCH.w - 26);
    ty = clamp(ball.y, PITCH.y + PITCH.h / 2 - 90, PITCH.y + PITCH.h / 2 + 90);
    return { x: tx, y: ty };
  }
  // Everyone else drifts toward the ball a little when their team has it,
  // and drops back toward their own half when defending.
  const ballBias = ball.x - (PITCH.x + PITCH.w / 2);
  const hasBall = ball.owner && ball.owner.team === p.team;
  tx += ballBias * (hasBall ? 0.22 : 0.1) * (p.role === 'ST' ? 1.4 : 1);
  if (p.role === 'ST' && hasBall) tx += dir * 60;
  if (p.role === 'DF' && !hasBall) tx -= dir * 40;
  return {
    x: clamp(tx, PITCH.x + 24, PITCH.x + PITCH.w - 24),
    y: clamp(ty, PITCH.y + 24, PITCH.y + PITCH.h - 24),
  };
}

function moveToward(p, tx, ty, dt, speed) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const sp = Math.min(speed, d / dt);
  p.vx = (dx / d) * sp;
  p.vy = (dy / d) * sp;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.face = Math.atan2(p.vy, p.vx);
}

export function updatePlayer(p, ball, teams, dt, input) {
  p.stealCooldown = Math.max(0, p.stealCooldown - dt);
  const dir = TEAMS[p.team].attackDir;
  if (p.controlled && input) {
    // Human striker: WASD/arrows + Shift sprint (drains stamina).
    const wantSprint = input.sprint && input.moveX !== 0 || input.sprint && input.moveY !== 0;
    p.sprinting = wantSprint && p.stamina > 1;
    p.speed = p.sprinting ? SPRINT_SPEED : BASE_SPEED;
    if (p.sprinting) p.stamina = Math.max(0, p.stamina - 34 * dt);
    else p.stamina = Math.min(100, p.stamina + 20 * dt);
    const tx = p.x + input.moveX * 60;
    const ty = p.y + input.moveY * 60;
    moveToward(p, tx, ty, dt, p.speed);
    if (input.moveX !== 0 || input.moveY !== 0) p.face = Math.atan2(input.moveY, input.moveX);
    // Keep the controlled player on the pitch.
    p.x = clamp(p.x, PITCH.x + 14, PITCH.x + PITCH.w - 14);
    p.y = clamp(p.y, PITCH.y + 14, PITCH.y + PITCH.h - 14);
    return;
  }

  // ---- AI ----
  const mates = teams[p.team];
  const foes = teams[p.team === 'red' ? 'blue' : 'red'];
  const ballLoose = !ball.owner;
  const myTeamHasBall = ball.owner && ball.owner.team === p.team;
  const iAmClosest = mates.reduce((best, m) => (dist(m.x, m.y, ball.x, ball.y) < dist(best.x, best.y, ball.x, ball.y) ? m : best), mates[0]) === p;

  let tx, ty, speed = BASE_SPEED * 0.92;
  if (p.role === 'GK') {
    const spot = formationSpot(p, ball, teams);
    tx = spot.x; ty = spot.y;
    // Rush out a little when the ball is very close to the goal.
    const goalX = dir === 1 ? PITCH.x : PITCH.x + PITCH.w;
    if (Math.abs(ball.x - goalX) < 170 && Math.abs(ball.y - (PITCH.y + PITCH.h / 2)) < 130) {
      tx = ball.x + (dir === 1 ? 40 : -40);
      ty = ball.y;
      speed = BASE_SPEED * 1.05;
    }
  } else if (ballLoose && iAmClosest) {
    tx = ball.x; ty = ball.y; speed = SPRINT_SPEED * 0.94;
  } else if (!myTeamHasBall && iAmClosest && ball.owner) {
    // Press the ball carrier.
    tx = ball.owner.x; ty = ball.owner.y; speed = SPRINT_SPEED * 0.9;
  } else if (myTeamHasBall && ball.owner !== p) {
    // Support run: push up into space ahead of the carrier.
    const spot = formationSpot(p, ball, teams);
    tx = spot.x; ty = spot.y;
  } else {
    const spot = formationSpot(p, ball, teams);
    tx = spot.x; ty = spot.y;
  }
  moveToward(p, tx, ty, dt, speed);
  p.x = clamp(p.x, PITCH.x + 10, PITCH.x + PITCH.w - 10);
  p.y = clamp(p.y, PITCH.y + 10, PITCH.y + PITCH.h - 10);
}

export function drawPlayer(ctx, p, ball, time) {
  const team = TEAMS[p.team];
  const hasBall = ball.owner === p;
  // Selection ring + stamina bar for the controlled striker.
  if (p.controlled) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 7 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    // Stamina bar above the player.
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(p.x - 20, p.y - PLAYER_R - 16, 40, 6);
    ctx.fillStyle = p.stamina > 25 ? '#7CFC9A' : '#ff5d5d';
    ctx.fillRect(p.x - 19, p.y - PLAYER_R - 15, 38 * (p.stamina / 100), 4);
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R * 0.8, PLAYER_R * 0.9, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: kit circle with trim ring.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Facing tick (shows which way the player runs).
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.face) * (PLAYER_R + 4), p.y + Math.sin(p.face) * (PLAYER_R + 4));
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  // Ball at the feet of the carrier.
  if (hasBall) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}
