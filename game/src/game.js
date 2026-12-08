// Neon Kickoff — wiring: the loop, kickoff, passing, shooting, tackles.
// One job: run the match — read input, update the world, draw the frame.

import { W, H, PITCH, GOAL_HALF, MATCH_SECONDS, TEAMS, PLAYER_R, clamp, dist } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawCrowd, drawPitch, drawScoreboard } from './pitch.js';
import { createBall, kickBall, updateBall, drawBall } from './ball.js';
import { createTeams, updatePlayer, drawPlayer } from './players.js';
import { createMatch, checkGoal, celebrateGoal, endMatch, drawBanner, drawFullTime } from './match.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || 'match';

let teams = createTeams();
let ball = createBall();
let match = createMatch();
let controlled = teams.red.find((p) => p.controlled);
let aiShootCooldown = 0;
let last = performance.now();
let time = 0;

function kickoff(scoringTeam) {
  teams = createTeams();
  ball = createBall();
  controlled = teams.red.find((p) => p.controlled);
  // The team that conceded kicks off: give the ball to their striker.
  const kickTeam = scoringTeam === 'red' ? teams.blue : teams.red;
  const striker = kickTeam.find((p) => p.role === 'ST');
  ball.owner = striker;
  ball.x = striker.x; ball.y = striker.y;
  match.phase = 'play';
  match.banner = null;
}

function nearestTeammateInFacing(p) {
  const mates = teams[p.team].filter((m) => m !== p);
  let best = null, bestScore = Infinity;
  for (const m of mates) {
    const dx = m.x - p.x, dy = m.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    // Prefer teammates roughly in the facing direction.
    const facing = (dx * Math.cos(p.face) + dy * Math.sin(p.face)) / d;
    const score = d - facing * 160;
    if (score < bestScore) { bestScore = score; best = m; }
  }
  return best;
}

function isNearGoal(p, team) {
  const dir = TEAMS[team].attackDir;
  const goalX = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  return Math.abs(p.x - goalX) < 330;
}

function passOrShoot(p, targetX, targetY) {
  if (ball.owner !== p) return;
  const dir = TEAMS[p.team].attackDir;
  const goalX = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;
  let tx, ty, speed, lift;
  if (targetX !== undefined) {
    // Mouse click: shoot if the click is near the enemy goal, else pass there.
    const nearGoal = Math.abs(targetX - goalX) < 200 && Math.abs(targetY - goalY) < 160;
    if (nearGoal) {
      tx = goalX; ty = goalY + (Math.random() * 90 - 45);
      speed = 950; lift = 260;
      audio.kick();
    } else {
      tx = targetX; ty = targetY;
      speed = 560; lift = 0;
      audio.pass();
    }
  } else if (isNearGoal(p, p.team)) {
    // Space near the goal = shoot at the far corner, rising.
    tx = goalX; ty = goalY + (p.y < goalY ? -GOAL_HALF * 0.55 : GOAL_HALF * 0.55);
    speed = 980; lift = 300;
    audio.kick();
  } else {
    const mate = nearestTeammateInFacing(p);
    if (!mate) return;
    tx = mate.x; ty = mate.y;
    speed = 600; lift = 0;
    audio.pass();
  }
  kickBall(ball, tx, ty, speed, lift, p);
  ball.noPickupUntil = performance.now() + 200;
}

function trySteal(p) {
  // An opponent touching the carrier wins the ball (with a short cooldown).
  if (!ball.owner || ball.owner.team === p.team || p.stealCooldown > 0) return;
  if (dist(p.x, p.y, ball.x, ball.y) < PLAYER_R + 10 && ball.z < 10) {
    ball.owner = p;
    p.stealCooldown = 0.5;
    audio.bounce();
  }
}

function tryPickup(p) {
  if (ball.owner || ball.z > 26) return;
  if (performance.now() < ball.noPickupUntil) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 640) return; // too hot to trap
  if (dist(p.x, p.y, ball.x, ball.y) < PLAYER_R + 12) {
    ball.owner = p;
    ball.trail.length = 0;
  }
}

function aiShoot(p, dt) {
  // AI with the ball near the enemy goal takes a shot sometimes.
  if (!ball.owner || ball.owner !== p || p.controlled) return;
  if (aiShootCooldown > 0) { aiShootCooldown -= dt; return; }
  const dir = TEAMS[p.team].attackDir;
  const goalX = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  if (Math.abs(p.x - goalX) < 300 && Math.random() < dt * 1.6) {
    const goalY = PITCH.y + PITCH.h / 2;
    kickBall(ball, goalX, goalY + (Math.random() * 100 - 50), 900, 240, p);
    aiShootCooldown = 2.5;
    audio.kick();
  } else if (Math.random() < dt * 0.25 && !isNearGoal(p, p.team)) {
    // AI passes sideways sometimes to keep the ball moving.
    const mates = teams[p.team].filter((m) => m !== p);
    const mate = mates[Math.floor(Math.random() * mates.length)];
    kickBall(ball, mate.x, mate.y, 520, 0, p);
    audio.pass();
  }
}

function update(dt) {
  time += dt;
  const now = performance.now();
  input.poll();

  if (match.phase === 'fulltime') {
    if (input.consumeRestart()) restart();
    const c = input.consumeClick();
    if (c && c.x > W / 2 - 130 && c.x < W / 2 + 130 && c.y > 510 && c.y < 568) restart();
    return;
  }
  if (input.consumeRestart()) { restart(); return; }

  if (match.phase === 'goal') {
    match.excitement = Math.max(0, match.excitement - dt * 0.4);
    if (now >= match.phaseUntil) kickoff(match.scorer);
    return;
  }

  // Clock runs only while the ball is live.
  match.timeLeft -= dt;
  match.excitement = Math.max(0, match.excitement - dt * 0.25);
  if (match.timeLeft <= 0) {
    match.timeLeft = 0;
    endMatch(match, now);
    audio.whistle(true);
    return;
  }

  // Human action: Space = pass/shoot, click = pass/shoot toward the point.
  if (input.consumeAction()) passOrShoot(controlled);
  const click = input.consumeClick();
  if (click) passOrShoot(controlled, click.x, click.y);

  for (const p of [...teams.red, ...teams.blue]) {
    updatePlayer(p, ball, teams, dt, p.controlled ? input : null);
    trySteal(p);
    tryPickup(p);
    aiShoot(p, dt);
  }
  updateBall(ball, dt, now);

  // Goal?
  const scorer = checkGoal(ball, match, now);
  if (scorer) {
    celebrateGoal(match, scorer, now);
    audio.goal();
  }
}

function restart() {
  teams = createTeams();
  ball = createBall();
  match = createMatch();
  controlled = teams.red.find((p) => p.controlled);
  const striker = teams.red.find((p) => p.role === 'ST');
  ball.owner = striker;
  audio.whistle(false);
}

function draw() {
  const now = performance.now();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#070b1a';
  ctx.fillRect(0, 0, W, H);
  drawCrowd(ctx, time, match.excitement);
  drawPitch(ctx);
  drawScoreboard(ctx, match);
  // Players, sorted so lower ones draw last (a hint of depth).
  const all = [...teams.red, ...teams.blue].sort((a, b) => a.y - b.y);
  for (const p of all) drawPlayer(ctx, p, ball, time);
  drawBall(ctx, ball);
  drawBanner(ctx, match, now);
  if (match.phase === 'fulltime') drawFullTime(ctx, match, now);
  // Kickoff hint.
  if (match.phase === 'play' && match.timeLeft > MATCH_SECONDS - 3) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 18px Verdana, sans-serif';
    ctx.fillText('You are #9 — pass with Space, shoot near the goal!', W / 2, PITCH.y + PITCH.h - 18);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---- Screenshot presets (?shot=...): fixed scenes for the entry images ----
function applyShotPreset() {
  const cx = PITCH.x + PITCH.w / 2, cy = PITCH.y + PITCH.h / 2;
  if (SHOT === 'attack') {
    // Red striker driving at the blue goal, ball at his feet, defence closing in.
    match.timeLeft = 61;
    const st = teams.red.find((p) => p.role === 'ST');
    st.x = PITCH.x + PITCH.w - 330; st.y = cy + 20; st.face = 0;
    ball.owner = st;
    const blue = teams.blue;
    blue[1].x = PITCH.x + PITCH.w - 260; blue[1].y = cy - 60;
    blue[2].x = PITCH.x + PITCH.w - 260; blue[2].y = cy + 90;
    blue[3].x = PITCH.x + PITCH.w - 420; blue[3].y = cy - 110;
    blue[0].x = PITCH.x + PITCH.w - 40; blue[0].y = cy + 30;
    teams.red[3].x = PITCH.x + PITCH.w - 480; teams.red[3].y = cy - 90;
  } else if (SHOT === 'goal') {
    match.score.red = 1;
    match.phase = 'goal';
    match.excitement = 1;
    match.banner = { text: 'GOAL!', sub: 'NEON RED find the net!', until: performance.now() + 60000 };
    match.phaseUntil = performance.now() + 60000;
    ball.x = PITCH.x + PITCH.w + 10; ball.y = cy; ball.owner = null;
    ball.vx = 0; ball.vy = 0;
    const st = teams.red.find((p) => p.role === 'ST');
    st.x = PITCH.x + PITCH.w - 190; st.y = cy - 40; st.face = 0;
  } else if (SHOT === 'end') {
    match.score.red = 2; match.score.blue = 1;
    match.timeLeft = 0;
    match.phase = 'fulltime';
  } else {
    // 'match': a live mid-match moment, ball loose near the centre.
    match.timeLeft = 74;
    ball.owner = null;
    ball.x = cx + 60; ball.y = cy - 40;
    ball.vx = 260; ball.vy = 120;
    const st = teams.red.find((p) => p.role === 'ST');
    st.x = cx + 10; st.y = cy + 10;
    teams.blue[3].x = cx + 130; teams.blue[3].y = cy - 90;
    teams.red[3].x = cx - 140; teams.red[3].y = cy + 70;
  }
}

// Kickoff: red striker starts with the ball at the centre spot.
ball.owner = teams.red.find((p) => p.role === 'ST');
if (SHOT !== 'match' || true) applyShotPreset();

// Test hook: lets the play-test read the live state.
window.__game = {
  get state() {
    return {
      phase: match.phase,
      score: { ...match.score },
      timeLeft: match.timeLeft,
      ball: { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, owner: ball.owner ? `${ball.owner.team}#${ball.owner.number}` : null },
      controlled: { x: controlled.x, y: controlled.y, stamina: controlled.stamina },
    };
  },
  restart,
};

requestAnimationFrame(frame);
