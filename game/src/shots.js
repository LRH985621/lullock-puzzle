// Deterministic screenshot scenes, for ?shot=start|settling|dim|breath.
// Each scene sets the puzzle to a fixed state, so the same query always
// renders the same frame. The star field already uses seed 1; `seed=1`
// in the query only confirms it.

import { BREATH_IN_MS } from './config.js';
import { fragmentSettleWindow, slotAngle } from './puzzle.js';

export const SHOT_NAMES = ['start', 'settling', 'dim', 'breath'];

/** The shot named by the page's query string, or null for normal play. */
export function shotFromQuery(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  if (shot === null || !SHOT_NAMES.includes(shot)) return null;
  return shot;
}

/** Put the puzzle into a scene's fixed state. */
export function applyShot(puzzle, shot) {
  const state = puzzle.state;
  puzzle.reset();

  if (shot === 'start') {
    // The opening night: no dreams settled, the ring at zero.
    return;
  }

  if (shot === 'settling') {
    // Three dreams settled. The ring has turned 50 degrees: fragment 0
    // settles in [18, 30], fragment 1 in [31, 43], fragment 2 in [44, 56].
    state.angle = 50;
    state.targetAngle = 50;
    for (let i = 0; i < 3; i++) {
      state.settled[i] = true;
    }
    state.settledCount = 3;
    return;
  }

  if (shot === 'dim') {
    // Six dreams settled and the sky nearly at its darkest. The ring has
    // turned 90 degrees: fragment 5 settles in [83, 95], fragment 6 still
    // waits in [96, 108].
    state.angle = 90;
    state.targetAngle = 90;
    for (let i = 0; i < 6; i++) {
      state.settled[i] = true;
    }
    state.settledCount = 6;
    return;
  }

  if (shot === 'breath') {
    // All seven dreams settled, the dial gone, halfway through the first
    // inhale of the breathing guide.
    for (let i = 0; i < 7; i++) {
      state.settled[i] = true;
    }
    state.settledCount = 7;
    state.phase = 'breathing';
    state.fade = 1;
    state.breathIndex = 0;
    state.breathPhase = 'in';
    state.breathElapsedMs = BREATH_IN_MS / 2;
  }
}

/** The ring angle where fragment `index` first comes within its slot. */
export function settleStartAngle(index) {
  return fragmentSettleWindow(index).from;
}

/** The slot angles, for anything that needs the dial's fixed geometry. */
export function slotAngles() {
  return Array.from({ length: 7 }, (_, i) => slotAngle(i));
}
