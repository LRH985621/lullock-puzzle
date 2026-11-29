// Lullock boot: input, the animation loop, and the page's buttons.
// In screenshot mode (?shot=...) it draws one fixed frame and stops.

import { createSoundEngine } from './audio.js';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CENTER_X,
  CENTER_Y,
  FRAGMENTS,
  HINT_DELAY_MS,
  HINT_TEXT,
  PROGRESS_CAPTIONS,
  RING_RADIUS,
  SLOT_RADIUS,
} from './config.js';
import { createPuzzle, polarPoint, slotAngle } from './puzzle.js';
import { drawScene } from './render.js';
import { applyShot, shotFromQuery } from './shots.js';

function byId(id) {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`Lullock: missing element #${id}`);
  return element;
}

function boot() {
  const canvas = byId('game-canvas');
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('Lullock: no 2d canvas context');
  const progressLine = byId('progress');
  const hintLine = byId('hint');
  const soundButton = byId('sound-toggle');
  const againButton = byId('begin-again');

  const puzzle = createPuzzle();
  const sound = createSoundEngine();
  const heldKeys = new Set();

  hintLine.textContent = HINT_TEXT;
  progressLine.textContent = PROGRESS_CAPTIONS[0];

  function showProgress() {
    progressLine.textContent = PROGRESS_CAPTIONS[puzzle.state.settledCount];
  }

  // The hint fades in after about twelve seconds of play.
  let hintTimer = window.setTimeout(() => {
    if (puzzle.state.phase === 'playing') hintLine.classList.add('visible');
  }, HINT_DELAY_MS);

  function armHintTimer() {
    window.clearTimeout(hintTimer);
    hintLine.classList.remove('visible');
    hintTimer = window.setTimeout(() => {
      if (puzzle.state.phase === 'playing') hintLine.classList.add('visible');
    }, HINT_DELAY_MS);
  }

  puzzle.state.onGoodnight = () => {
    againButton.hidden = false;
    againButton.focus();
  };

  function beginAgain() {
    puzzle.reset();
    sound.setSettled(0);
    againButton.hidden = true;
    showProgress();
    armHintTimer();
  }

  againButton.addEventListener('click', () => {
    sound.unlock();
    beginAgain();
  });

  soundButton.addEventListener('click', () => {
    sound.unlock();
    sound.setMuted(!sound.isMuted());
    soundButton.textContent = sound.isMuted() ? 'sound off' : 'sound on';
    soundButton.setAttribute('aria-pressed', String(!sound.isMuted()));
  });

  // Pointer position in canvas pixels, whatever the page's scale.
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  }

  function pointerAngle(point) {
    return (Math.atan2(point.y - CENTER_Y, point.x - CENTER_X) * 180) / Math.PI + 90;
  }

  function fragmentAt(point) {
    for (let i = 0; i < FRAGMENTS.length; i++) {
      if (puzzle.state.settled[i]) continue;
      const at = polarPoint(CENTER_X, CENTER_Y, RING_RADIUS, puzzle.fragmentAngle(i));
      if (Math.hypot(point.x - at.x, point.y - at.y) <= 36) return i;
    }
    for (let i = 0; i < FRAGMENTS.length; i++) {
      if (!puzzle.state.settled[i]) continue;
      const at = polarPoint(CENTER_X, CENTER_Y, SLOT_RADIUS, slotAngle(i));
      if (Math.hypot(point.x - at.x, point.y - at.y) <= 36) return i;
    }
    return -1;
  }

  let drag = null;

  canvas.addEventListener('pointerdown', (event) => {
    sound.unlock();
    const point = canvasPoint(event);
    const hit = fragmentAt(point);
    drag = {
      startPointerAngle: pointerAngle(point),
      startTargetAngle: puzzle.state.targetAngle,
      moved: 0,
      fragment: hit,
    };
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (drag === null) return;
    const point = canvasPoint(event);
    const turn = pointerAngle(point) - drag.startPointerAngle;
    drag.moved += Math.abs(turn);
    puzzle.state.targetAngle = (drag.startTargetAngle + turn + 360) % 360;
  });

  canvas.addEventListener('pointerup', (event) => {
    if (drag === null) return;
    const wasClick = drag.moved < 6 && drag.fragment >= 0;
    drag = null;
    if (wasClick) {
      const point = canvasPoint(event);
      const hit = fragmentAt(point);
      if (hit >= 0) puzzle.nudgeFragment(hit);
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      sound.unlock();
      heldKeys.add(event.key);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    heldKeys.delete(event.key);
  });

  // Screenshot mode: one fixed frame, no loop, no sound.
  const shot = shotFromQuery(window.location.search);
  if (shot !== null) {
    applyShot(puzzle, shot);
    showProgress();
    drawScene(context, puzzle, 0);
    return;
  }

  let lastMs = performance.now();
  function frame(nowMs) {
    const dtMs = Math.min(50, Math.max(0, nowMs - lastMs));
    lastMs = nowMs;
    const before = puzzle.state.settledCount;
    puzzle.rotateWithKeys(dtMs, heldKeys.has('ArrowLeft'), heldKeys.has('ArrowRight'));
    puzzle.update(dtMs, sound);
    if (puzzle.state.settledCount !== before) showProgress();
    drawScene(context, puzzle, nowMs);
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
}

try {
  boot();
} catch (error) {
  const caption = document.getElementById('caption');
  if (caption !== null) {
    caption.textContent = `Lullock could not start: ${error instanceof Error ? error.message : String(error)}`;
  }
  throw error;
}
