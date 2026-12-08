// Neon Kickoff — the ball: physics, trail, shadow and height.
// One job: make the ball move, bounce, rise and read clearly at speed.

import { PITCH, GOAL_HALF, BALL_R, clamp } from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    z: 0,        // height above the pitch (rising shots)
    vz: 0,
    vx: 0,
    vy: 0,
    owner: null, // player currently dribbling, or null when loose
    trail: [],   // recent positions, for the motion trail
    lastTouch: null,
    noPickupUntil: 0,
  };
}

export function kickBall(ball, tx, ty, speed, lift, owner) {
  const dx = tx - ball.x, dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift || 0;
  ball.owner = null;
  ball.lastTouch = owner || null;
  ball.noPickupUntil = performance.now() + 220;
}

export function updateBall(ball, dt, timeNow) {
  if (ball.owner) {
    // Glued just ahead of the dribbler's facing direction.
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.face) * 20;
    ball.y = o.y + Math.sin(o.face) * 20;
    ball.z = 0;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    ball.trail.push({ x: ball.x, y: ball.y });
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    // Friction: the ball slows on grass.
    const f = Math.pow(0.42, dt);
    ball.vx *= f;
    ball.vy *= f;
    if (Math.hypot(ball.vx, ball.vy) < 6) { ball.vx = 0; ball.vy = 0; }
    // Height: gravity pulls a rising shot back down.
    if (ball.z > 0 || ball.vz !== 0) {
      ball.z += ball.vz * dt;
      ball.vz -= 1500 * dt;
      if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
    }
    ball.trail.push({ x: ball.x, y: ball.y });
    // Bounce off the touchlines (top/bottom) and the goal-line outside the mouth.
    const { x, y, w, h } = PITCH;
    const cy = y + h / 2;
    if (ball.y < y + BALL_R) { ball.y = y + BALL_R; ball.vy = Math.abs(ball.vy) * 0.55; }
    if (ball.y > y + h - BALL_R) { ball.y = y + h - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.55; }
    if (ball.x < x + BALL_R && Math.abs(ball.y - cy) > GOAL_HALF) { ball.x = x + BALL_R; ball.vx = Math.abs(ball.vx) * 0.55; }
    if (ball.x > x + w - BALL_R && Math.abs(ball.y - cy) > GOAL_HALF) { ball.x = x + w - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.55; }
  }
  if (ball.trail.length > 14) ball.trail.shift();
}

export function drawBall(ctx, ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  // Trail: fading white dots behind a fast ball.
  if (speed > 120) {
    for (let i = 0; i < ball.trail.length; i++) {
      const p = ball.trail[i];
      const a = (i / ball.trail.length) * 0.35;
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, BALL_R * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Shadow on the grass (shrinks and fades as the ball rises).
  const shScale = clamp(1 - ball.z / 220, 0.4, 1);
  ctx.fillStyle = `rgba(0,0,0,${(0.35 * shScale).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL_R * shScale, BALL_R * 0.45 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted by its height.
  const by = ball.y - ball.z * 0.45;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1b1b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath();
  ctx.arc(ball.x, by, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 5, by - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 5, by - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x, by + 6, 1.8, 0, Math.PI * 2);
  ctx.fill();
}
