// Neon Kickoff — everything drawn that never moves: the pitch, the goals,
// the crowd strip and the scoreboard. One job: make the stadium look good.

import { W, PITCH, GOAL_HALF, GOAL_DEPTH, CROWD_H, TEAMS } from './config.js';

// Pre-built crowd: each fan has a seat, a shirt colour and a bounce phase.
const CROWD = [];
{
  const palette = ['#ff5d8f', '#ffd166', '#7fe7ff', '#ffffff', '#c084fc', '#7CFC9A', '#ff9f43'];
  let seed = 20261207;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let x = 14; x < W - 10; x += 15) {
    for (let y = 12; y < CROWD_H - 8; y += 15) {
      CROWD.push({ x: x + rnd() * 6, y, c: palette[Math.floor(rnd() * palette.length)], p: rnd() * Math.PI * 2 });
    }
  }
}

export function drawCrowd(ctx, time, excitement) {
  // Stands background.
  ctx.fillStyle = '#101736';
  ctx.fillRect(0, 0, W, CROWD_H);
  ctx.fillStyle = '#1b2450';
  ctx.fillRect(0, CROWD_H - 10, W, 10);
  // Fans: little heads that bounce; louder when a goal just happened.
  const amp = 1 + excitement * 5;
  for (const fan of CROWD) {
    const bounce = Math.abs(Math.sin(time * 2.2 + fan.p)) * amp;
    ctx.fillStyle = fan.c;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bounce, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floodlight glow at the corners.
  const g = ctx.createRadialGradient(40, 6, 2, 40, 6, 90);
  g.addColorStop(0, 'rgba(255,255,220,0.5)');
  g.addColorStop(1, 'rgba(255,255,220,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 140, CROWD_H);
  const g2 = ctx.createRadialGradient(W - 40, 6, 2, W - 40, 6, 90);
  g2.addColorStop(0, 'rgba(255,255,220,0.5)');
  g2.addColorStop(1, 'rgba(255,255,220,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(W - 140, 0, 140, CROWD_H);
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  const cx = x + w / 2;
  const cy = y + h / 2;
  // Grass with mowing stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1f9d4d' : '#1a8a44';
    ctx.fillRect(x + (w / 10) * i, y, w / 10 + 1, h);
  }
  // Surround.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.lineTo(cx, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty + goal boxes and corner arcs, both ends.
  for (const dir of [-1, 1]) {
    const ex = dir === -1 ? x : x + w;
    const boxW = 150, boxH = 300, sixW = 62, sixH = 170;
    ctx.strokeRect(dir === -1 ? x : x + w - boxW, cy - boxH / 2, boxW, boxH);
    ctx.strokeRect(dir === -1 ? x : x + w - sixW, cy - sixH / 2, sixW, sixH);
    ctx.beginPath();
    ctx.arc(dir === -1 ? x + boxW : x + w - boxW, cy, 70, dir === -1 ? -Math.PI / 3 : Math.PI * 2 / 3, dir === -1 ? Math.PI / 3 : Math.PI * 4 / 3);
    ctx.stroke();
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(dir === -1 ? x + 108 : x + w - 108, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cyv of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(dir === -1 ? x : x + w, cyv, 22, dir === -1 ? (cyv === y ? 0 : -Math.PI / 2) : (cyv === y ? Math.PI / 2 : Math.PI), dir === -1 ? (cyv === y ? Math.PI / 2 : 0) : (cyv === y ? Math.PI : Math.PI * 3 / 2));
      ctx.stroke();
    }
    // Goal: white frame + net outside the pitch.
    const gx = dir === -1 ? x - GOAL_DEPTH : x + w;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(Math.min(gx, ex), cy - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(Math.min(gx, ex), cy - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.min(gx, ex) + (GOAL_DEPTH / 4) * i, cy - GOAL_HALF);
      ctx.lineTo(Math.min(gx, ex) + (GOAL_DEPTH / 4) * i, cy + GOAL_HALF);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.min(gx, ex), cy - GOAL_HALF + (GOAL_HALF * 2 / 6) * i);
      ctx.lineTo(Math.min(gx, ex) + GOAL_DEPTH, cy - GOAL_HALF + (GOAL_HALF * 2 / 6) * i);
      ctx.stroke();
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  }
}

export function drawScoreboard(ctx, match) {
  const bw = 420, bh = 46, bx = (W - bw) / 2, by = 66;
  ctx.fillStyle = 'rgba(5,10,30,0.88)';
  ctx.strokeStyle = '#35e0ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillStyle = TEAMS.red.kit;
  ctx.fillText('NEON RED', bx + 78, by + bh / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${match.score.red}  —  ${match.score.blue}`, bx + bw / 2, by + bh / 2);
  ctx.fillStyle = TEAMS.blue.kit;
  ctx.fillText('BLUE BOLT', bx + bw - 78, by + bh / 2);
  // Match clock pill, right under the scoreboard.
  const cw = 92, ch = 26, cxp = (W - cw) / 2, cyp = by + bh + 6;
  ctx.fillStyle = 'rgba(5,10,30,0.88)';
  ctx.strokeStyle = '#ffd166';
  ctx.beginPath();
  ctx.roundRect(cxp, cyp, cw, ch, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 17px Verdana, sans-serif';
  const t = Math.max(0, Math.ceil(match.timeLeft));
  ctx.fillText(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, cxp + cw / 2, cyp + ch / 2 + 1);
}
