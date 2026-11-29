// Everything the player sees, drawn on one 1280x800 canvas.
// The sky, the moon dial, the ring of fragments and the breathing guide.

import {
  BREATH_IN_MS,
  BREATH_OUT_MS,
  BREATHE_IN_TEXT,
  BREATHE_OUT_TEXT,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CENTER_X,
  CENTER_Y,
  DIM_STEPS,
  FRAGMENTS,
  GOODNIGHT_TEXT,
  MOON_RADIUS,
  OVERLAY_OPACITY_END,
  OVERLAY_OPACITY_START,
  RING_RADIUS,
  SKY_BOTTOM_END,
  SKY_BOTTOM_START,
  SKY_TOP_END,
  SKY_TOP_START,
  SLOT_RADIUS,
} from './config.js';
import { polarPoint, slotAngle } from './puzzle.js';

/** Blend two #rrggbb colors, t from 0 (first) to 1 (second). */
function mixHex(first, second, t) {
  const parse = (hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
  const a = parse(first);
  const b = parse(second);
  const mixed = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

function smoothstep(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/** A fixed star field: a tiny seeded generator, so the sky never changes. */
function makeStars() {
  let seed = 1;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: next() * CANVAS_WIDTH,
      y: next() * CANVAS_HEIGHT,
      radius: 0.6 + next() * 1.2,
      alpha: 0.25 + next() * 0.6,
      twinkle: next() * Math.PI * 2,
    });
  }
  return stars;
}

const STARS = makeStars();

/** One fragment's glyph, drawn centered at the origin, pointing up. */
function drawGlyph(ctx, shape, size, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (shape) {
    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0 ? size : size * 0.45;
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'crescent': {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.9, 0, Math.PI * 2);
      ctx.arc(size * 0.45, -size * 0.2, size * 0.75, 0, Math.PI * 2);
      ctx.fill('evenodd');
      break;
    }
    case 'cloud': {
      ctx.beginPath();
      ctx.arc(-size * 0.5, size * 0.15, size * 0.45, 0, Math.PI * 2);
      ctx.arc(0, -size * 0.25, size * 0.55, 0, Math.PI * 2);
      ctx.arc(size * 0.55, size * 0.15, size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-size * 0.9, size * 0.05, size * 1.85, size * 0.5);
      break;
    }
    case 'moth': {
      ctx.beginPath();
      ctx.ellipse(-size * 0.45, -size * 0.1, size * 0.5, size * 0.32, -0.5, 0, Math.PI * 2);
      ctx.ellipse(size * 0.45, -size * 0.1, size * 0.5, size * 0.32, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, size * 0.15, size * 0.18, size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'key': {
      ctx.beginPath();
      ctx.arc(-size * 0.45, -size * 0.45, size * 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-size * 0.15, -size * 0.15);
      ctx.lineTo(size * 0.75, size * 0.75);
      ctx.moveTo(size * 0.35, size * 0.35);
      ctx.lineTo(size * 0.6, size * 0.1);
      ctx.moveTo(size * 0.55, size * 0.55);
      ctx.lineTo(size * 0.8, size * 0.3);
      ctx.stroke();
      break;
    }
    case 'feather': {
      ctx.save();
      ctx.rotate(-0.6);
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.35, size * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 26, 54, 0.8)';
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.9);
      ctx.lineTo(0, size * 0.9);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'lantern': {
      ctx.beginPath();
      ctx.roundRect(-size * 0.5, -size * 0.55, size, size * 1.1, size * 0.25);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-size * 0.25, -size * 0.55);
      ctx.lineTo(size * 0.25, -size * 0.55);
      ctx.moveTo(-size * 0.25, size * 0.55);
      ctx.lineTo(size * 0.25, size * 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, size * 0.62);
      ctx.lineTo(0, size * 0.95);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
}

function drawSky(ctx, dimFraction, nowMs) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, mixHex(SKY_TOP_START, SKY_TOP_END, dimFraction));
  gradient.addColorStop(1, mixHex(SKY_BOTTOM_START, SKY_BOTTOM_END, dimFraction));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  for (const star of STARS) {
    const shimmer = 0.7 + 0.3 * Math.sin(nowMs / 900 + star.twinkle);
    ctx.globalAlpha = star.alpha * shimmer * (1 - dimFraction * 0.4);
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx) {
  const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, MOON_RADIUS * 0.6, CENTER_X, CENTER_Y, MOON_RADIUS * 2.1);
  glow.addColorStop(0, 'rgba(246, 236, 212, 0.20)');
  glow.addColorStop(1, 'rgba(246, 236, 212, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, MOON_RADIUS * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f6ecd4';
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, MOON_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(203, 188, 150, 0.55)';
  for (const [dx, dy, r] of [
    [-52, -38, 22],
    [48, 18, 16],
    [-12, 62, 12],
    [66, -58, 10],
  ]) {
    ctx.beginPath();
    ctx.arc(CENTER_X + dx, CENTER_Y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDial(ctx, puzzle) {
  const state = puzzle.state;

  // The ring the fragments ride on.
  ctx.strokeStyle = 'rgba(200, 210, 240, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, RING_RADIUS, 0, Math.PI * 2);
  ctx.stroke();

  // The faint sleep slots around the outside.
  for (let i = 0; i < FRAGMENTS.length; i++) {
    const at = polarPoint(CENTER_X, CENTER_Y, SLOT_RADIUS, slotAngle(i));
    ctx.setLineDash([4, 7]);
    ctx.strokeStyle = state.settled[i]
      ? 'rgba(255, 232, 170, 0.65)'
      : 'rgba(190, 200, 235, 0.30)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(at.x, at.y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (state.settled[i]) {
      ctx.fillStyle = 'rgba(255, 240, 200, 0.10)';
      ctx.beginPath();
      ctx.arc(at.x, at.y, 30, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The fragments: unsettled ones ride the ring, settled ones rest in slots.
  for (let i = 0; i < FRAGMENTS.length; i++) {
    const fragment = FRAGMENTS[i];
    const at = state.settled[i]
      ? polarPoint(CENTER_X, CENTER_Y, SLOT_RADIUS, slotAngle(i))
      : polarPoint(CENTER_X, CENTER_Y, RING_RADIUS, puzzle.fragmentAngle(i));
    ctx.save();
    ctx.translate(at.x, at.y);
    if (state.settled[i]) {
      ctx.shadowColor = 'rgba(255, 222, 150, 0.9)';
      ctx.shadowBlur = 18;
    }
    drawGlyph(ctx, fragment.shape, 24, state.settled[i] ? '#ffe6a3' : '#ffd98a');
    ctx.restore();

    ctx.fillStyle = state.settled[i] ? 'rgba(255, 232, 170, 0.9)' : 'rgba(220, 228, 250, 0.72)';
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(fragment.name, at.x, at.y + 36);
  }
}

function drawFlash(ctx, puzzle) {
  const flash = puzzle.state.flash;
  if (flash === null) return;
  const strength = flash.leftMs / flash.totalMs;
  const glow = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, 95);
  glow.addColorStop(0, `rgba(255, 244, 214, ${0.85 * strength})`);
  glow.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(flash.x, flash.y, 95, 0, Math.PI * 2);
  ctx.fill();
}

function drawBreathing(ctx, puzzle) {
  const state = puzzle.state;
  const inPhase = state.breathPhase === 'in';
  const phaseLength = inPhase ? BREATH_IN_MS : BREATH_OUT_MS;
  const progress = smoothstep(state.breathElapsedMs / phaseLength);
  const grow = inPhase ? progress : 1 - progress;
  const radius = 70 + 100 * grow;

  const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, radius * 0.3, CENTER_X, CENTER_Y, radius * 1.6);
  glow.addColorStop(0, 'rgba(190, 205, 255, 0.22)');
  glow.addColorStop(1, 'rgba(190, 205, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius * 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(205, 216, 255, 0.16)';
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 228, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(228, 233, 255, 0.9)';
  ctx.font = '28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(inPhase ? BREATHE_IN_TEXT : BREATHE_OUT_TEXT, CENTER_X, CENTER_Y);
}

/** Draw one frame. `nowMs` drives the stars' shimmer; it is the only clock. */
export function drawScene(ctx, puzzle, nowMs) {
  const state = puzzle.state;
  const dimFraction = state.settledCount / DIM_STEPS;

  drawSky(ctx, dimFraction, nowMs);

  const dialAlpha = state.phase === 'playing' ? 1 : state.phase === 'fading' ? 1 - state.fade : 0;
  if (dialAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = dialAlpha;
    drawMoon(ctx);
    drawDial(ctx, puzzle);
    ctx.restore();
  }

  drawFlash(ctx, puzzle);

  // The night darkens one step per settled dream.
  const overlay = OVERLAY_OPACITY_START + (OVERLAY_OPACITY_END - OVERLAY_OPACITY_START) * dimFraction;
  ctx.fillStyle = `rgba(3, 5, 14, ${overlay})`;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (state.phase === 'breathing') {
    drawBreathing(ctx, puzzle);
  }

  if (state.phase === 'goodnight') {
    ctx.fillStyle = 'rgba(244, 238, 220, 0.95)';
    ctx.font = '64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(GOODNIGHT_TEXT, CENTER_X, CENTER_Y - 40);
  }
}
