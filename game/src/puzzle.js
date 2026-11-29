// The puzzle itself: a ring of seven dream fragments turning toward
// seven sleep slots, and the breathing guide that follows the last settle.
// No randomness anywhere: the same inputs always play the same night.

import {
  ARROW_DEGREES_PER_SECOND,
  BREATH_COUNT,
  BREATH_IN_MS,
  BREATH_OUT_MS,
  CENTER_X,
  CENTER_Y,
  CLICK_NUDGE_DEGREES,
  DIAL_FADE_MS,
  DRAG_EASING,
  FIRST_FRAGMENT_LEAD_DEGREES,
  FRAGMENT_STAGGER_DEGREES,
  FRAGMENTS,
  SETTLE_WINDOW_DEGREES,
  SLOT_COUNT,
  SLOT_RADIUS,
  SLOT_STEP_DEGREES,
} from './config.js';

/** An angle folded into [0, 360). */
export function normalizeDegrees(degrees) {
  return ((degrees % 360) + 360) % 360;
}

/**
 * The shortest signed turn from `from` to `to`, in (-180, 180].
 * Positive means turning clockwise (toward larger angles).
 */
export function signedGapDegrees(from, to) {
  return ((to - from + 540) % 360) - 180;
}

/** The point at `radius` and `angleDegrees` around the dial's center. */
export function polarPoint(centerX, centerY, radius, angleDegrees) {
  const radians = ((angleDegrees - 90) * Math.PI) / 180;
  return {
    x: centerX + radius * Math.cos(radians),
    y: centerY + radius * Math.sin(radians),
  };
}

/** The fixed angle of a slot, in degrees. Slot 0 sits at the top. */
export function slotAngle(index) {
  return normalizeDegrees(index * SLOT_STEP_DEGREES);
}

/**
 * The angle a fragment sits at when the ring is at zero: its slot's angle
 * minus its lead. The first fragment leads by 24 degrees, each next one
 * by 13 more, so they settle one by one as the ring turns clockwise.
 */
export function fragmentBaseAngle(index) {
  return normalizeDegrees(
    slotAngle(index) - FIRST_FRAGMENT_LEAD_DEGREES - FRAGMENT_STAGGER_DEGREES * index,
  );
}

/** How far the ring must turn before fragment `index` can settle. */
export function fragmentSettleWindow(index) {
  const lead = FIRST_FRAGMENT_LEAD_DEGREES + FRAGMENT_STAGGER_DEGREES * index;
  return { from: lead - SETTLE_WINDOW_DEGREES, to: lead + SETTLE_WINDOW_DEGREES };
}

export function createPuzzle() {
  const state = {
    // Phases: playing -> fading -> breathing -> goodnight.
    phase: 'playing',
    // The ring's displayed angle and the angle it is easing toward.
    angle: 0,
    targetAngle: 0,
    // Which fragments have settled into their slots.
    settled: FRAGMENTS.map(() => false),
    settledCount: 0,
    // The soft flash left by the most recent settle, in canvas pixels.
    flash: null,
    // Dial fade progress, 0 to 1, once every dream has settled.
    fade: 0,
    // The breathing guide's place: which breath, in or out, how far in.
    breathIndex: 0,
    breathPhase: 'in',
    breathElapsedMs: 0,
    // Called once, when the last breath ends and goodnight appears.
    onGoodnight: null,
  };

  /** The angle fragment `index` sits at right now, on the ring. */
  function fragmentAngle(index) {
    return normalizeDegrees(fragmentBaseAngle(index) + state.angle);
  }

  /** How far fragment `index` still has to turn to reach its slot. */
  function gapToSlot(index) {
    return signedGapDegrees(fragmentAngle(index), slotAngle(index));
  }

  function settle(index, sound) {
    state.settled[index] = true;
    state.settledCount += 1;
    const at = polarPoint(CENTER_X, CENTER_Y, SLOT_RADIUS, slotAngle(index));
    state.flash = { x: at.x, y: at.y, leftMs: 700, totalMs: 700 };
    if (sound !== null && sound !== undefined) {
      sound.chime();
      sound.setSettled(state.settledCount);
    }
    if (state.settledCount === SLOT_COUNT) {
      state.phase = 'fading';
      state.fade = 0;
    }
  }

  function advanceBreathing(dtMs) {
    state.breathElapsedMs += dtMs;
    const phaseLength = state.breathPhase === 'in' ? BREATH_IN_MS : BREATH_OUT_MS;
    if (state.breathElapsedMs < phaseLength) return;
    state.breathElapsedMs -= phaseLength;
    if (state.breathPhase === 'in') {
      state.breathPhase = 'out';
      return;
    }
    state.breathPhase = 'in';
    state.breathIndex += 1;
    if (state.breathIndex >= BREATH_COUNT) {
      state.phase = 'goodnight';
      if (state.onGoodnight !== null) state.onGoodnight();
    }
  }

  return {
    state,

    /** Restore the opening night: ring at zero, no dreams settled. */
    reset() {
      state.phase = 'playing';
      state.angle = 0;
      state.targetAngle = 0;
      state.settled = FRAGMENTS.map(() => false);
      state.settledCount = 0;
      state.flash = null;
      state.fade = 0;
      state.breathIndex = 0;
      state.breathPhase = 'in';
      state.breathElapsedMs = 0;
    },

    fragmentAngle,
    gapToSlot,

    /** Turn the ring by `degrees` (positive clockwise). */
    rotateBy(degrees) {
      if (state.phase !== 'playing') return;
      state.targetAngle = normalizeDegrees(state.targetAngle + degrees);
    },

    /** Hold an arrow key: the ring turns 12 degrees per second. */
    rotateWithKeys(dtMs, leftHeld, rightHeld) {
      if (state.phase !== 'playing') return;
      const step = (ARROW_DEGREES_PER_SECOND * dtMs) / 1000;
      if (rightHeld) state.targetAngle = normalizeDegrees(state.targetAngle + step);
      if (leftHeld) state.targetAngle = normalizeDegrees(state.targetAngle - step);
    },

    /** Clicking a fragment nudges the ring 9 degrees toward its slot. */
    nudgeFragment(index) {
      if (state.phase !== 'playing' || state.settled[index]) return;
      const gap = gapToSlot(index);
      state.targetAngle = normalizeDegrees(
        state.targetAngle + (gap > 0 ? CLICK_NUDGE_DEGREES : -CLICK_NUDGE_DEGREES),
      );
    },

    /**
     * One animation frame: ease the ring toward its target, settle any
     * fragment that has reached its slot, then advance the fade or the
     * breathing guide. `sound` may be null (screenshot mode plays silent).
     */
    update(dtMs, sound) {
      if (state.flash !== null) {
        state.flash.leftMs -= dtMs;
        if (state.flash.leftMs <= 0) state.flash = null;
      }
      if (state.phase === 'playing') {
        const step = signedGapDegrees(state.angle, state.targetAngle);
        state.angle = normalizeDegrees(state.angle + step * DRAG_EASING);
        for (let i = 0; i < SLOT_COUNT; i++) {
          if (state.settled[i]) continue;
          if (Math.abs(gapToSlot(i)) <= SETTLE_WINDOW_DEGREES) settle(i, sound);
        }
        return;
      }
      if (state.phase === 'fading') {
        state.fade = Math.min(1, state.fade + dtMs / DIAL_FADE_MS);
        if (state.fade >= 1) {
          state.phase = 'breathing';
          state.breathIndex = 0;
          state.breathPhase = 'in';
          state.breathElapsedMs = 0;
        }
        return;
      }
      if (state.phase === 'breathing') {
        advanceBreathing(dtMs);
      }
    },
  };
}
