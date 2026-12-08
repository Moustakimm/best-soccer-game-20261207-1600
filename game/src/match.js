// Neon Kickoff — match state: clock, score, goals, banners, full time.
// One job: decide what phase the match is in and what the crowd should feel.

import { PITCH, GOAL_HALF, MATCH_SECONDS, W } from './config.js';

export function createMatch() {
  return {
    phase: 'play', // play | goal | fulltime
    score: { red: 0, blue: 0 },
    timeLeft: MATCH_SECONDS,
    banner: null, // {text, sub, until}
    excitement: 0, // 0..1, drives the crowd bounce; decays over time
    scorer: null,
    phaseUntil: 0,
  };
}

export function checkGoal(ball, match, timeNow) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL_HALF - 4;
  if (!inMouth || ball.z > 26) return null;
  if (ball.x < x - 2) return 'blue'; // ball crossed the left line: blue scores
  if (ball.x > x + w + 2) return 'red'; // right line: red scores
  return null;
}

export function celebrateGoal(match, scoringTeam, timeNow) {
  match.score[scoringTeam] += 1;
  match.scorer = scoringTeam;
  match.phase = 'goal';
  match.phaseUntil = timeNow + 2600;
  match.excitement = 1;
  match.banner = {
    text: 'GOAL!',
    sub: scoringTeam === 'red' ? 'NEON RED find the net!' : 'BLUE BOLT find the net!',
    until: timeNow + 2600,
  };
}

export function endMatch(match, timeNow) {
  match.phase = 'fulltime';
  match.banner = null;
}

export function winnerText(match) {
  if (match.score.red > match.score.blue) return { title: 'NEON RED WIN!', sub: 'The crowd goes wild — full time!' };
  if (match.score.blue > match.score.red) return { title: 'BLUE BOLT WIN!', sub: 'Full time — the visitors take it.' };
  return { title: 'IT\'S A DRAW!', sub: 'Full time — honours even under the lights.' };
}

export function drawBanner(ctx, match, timeNow) {
  if (!match.banner || timeNow > match.banner.until) return;
  // Fraction of the banner's life left, clamped: screenshot presets hold the
  // banner up longer than a real goal, and an unclamped value would scale the
  // text off the screen.
  const t = Math.min(1, Math.max(0, (match.banner.until - timeNow) / 2600)); // 1 -> 0
  const pop = t > 0.85 ? 1 + (t - 0.85) * 4 : 1; // pop-in at the start
  const cx = W / 2, cy = 330;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 96px Verdana, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(match.banner.text, 0, 0);
  const grad = ctx.createLinearGradient(0, -50, 0, 50);
  grad.addColorStop(0, '#ffe259');
  grad.addColorStop(1, '#ff7b2f');
  ctx.fillStyle = grad;
  ctx.fillText(match.banner.text, 0, 0);
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(match.banner.sub, 0, 66);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(match.banner.sub, 0, 66);
  ctx.restore();
}

export function drawFullTime(ctx, match, timeNow) {
  ctx.fillStyle = 'rgba(4,8,24,0.82)';
  ctx.fillRect(0, 0, W, 720);
  const w = winnerText(match);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText('FULL TIME', W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Verdana, sans-serif';
  ctx.fillText(w.title, W / 2, 300);
  ctx.fillStyle = '#c9d6f2';
  ctx.font = '22px Verdana, sans-serif';
  ctx.fillText(w.sub, W / 2, 368);
  ctx.font = 'bold 44px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`NEON RED  ${match.score.red}  —  ${match.score.blue}  BLUE BOLT`, W / 2, 440);
  // Restart button.
  const bw = 260, bh = 58, bx = W / 2 - bw / 2, by = 510;
  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText('PLAY AGAIN  (R)', W / 2, by + bh / 2 + 1);
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillText('Click the button or press R to restart', W / 2, by + bh + 30);
}
