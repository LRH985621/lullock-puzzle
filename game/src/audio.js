// All sound in Lullock is synthesized with WebAudio: no audio files.
// A low two-tone drone hums underneath; each settled dream plays a chime
// and the hum gets quieter and darker, one step at a time.

import {
  AUDIO_BASE_GAIN,
  AUDIO_MIN_GAIN,
  CHIME_DECAY_SECONDS,
  CHIME_FREQUENCY,
  DRONE_FREQUENCY_HIGH,
  DRONE_FREQUENCY_LOW,
  FILTER_END_HZ,
  FILTER_START_HZ,
  SLOT_COUNT,
} from './config.js';

/**
 * A tiny sound engine. Nothing is created until unlock() runs from a user
 * gesture, so the page stays silent until the player touches it.
 */
export function createSoundEngine() {
  let context = null;
  let master = null;
  let droneGain = null;
  let droneFilter = null;
  let muted = false;
  let settled = 0;

  function buildGraph() {
    context = new (window.AudioContext || window.webkitAudioContext)();
    master = context.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(context.destination);

    droneFilter = context.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = FILTER_START_HZ;
    droneFilter.connect(master);

    droneGain = context.createGain();
    droneGain.gain.value = AUDIO_BASE_GAIN;
    droneGain.connect(droneFilter);

    for (const frequency of [DRONE_FREQUENCY_LOW, DRONE_FREQUENCY_HIGH]) {
      const tone = context.createOscillator();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      tone.connect(droneGain);
      tone.start();
    }
  }

  // How far the night has darkened, 0 at the first dream, 1 at the last.
  function darkness() {
    return settled / SLOT_COUNT;
  }

  return {
    /** Start the audio graph from a user gesture. Safe to call often. */
    unlock() {
      if (context === null) {
        try {
          buildGraph();
        } catch {
          context = null;
        }
        return;
      }
      if (context.state === 'suspended') {
        context.resume().catch(() => {});
      }
    },

    /** Silence or restore everything, keeping the drone running. */
    setMuted(value) {
      muted = value;
      if (master !== null && context !== null) {
        master.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.05);
      }
    },

    isMuted() {
      return muted;
    },

    /**
     * Tell the engine another dream has settled: the drone gets quieter
     * and its filter closes, one step per dream.
     */
    setSettled(count) {
      settled = Math.max(0, Math.min(SLOT_COUNT, count));
      if (context === null || droneGain === null || droneFilter === null) return;
      const now = context.currentTime;
      const gain = AUDIO_BASE_GAIN - (AUDIO_BASE_GAIN - AUDIO_MIN_GAIN) * darkness();
      const cutoff = FILTER_START_HZ - (FILTER_START_HZ - FILTER_END_HZ) * darkness();
      droneGain.gain.setTargetAtTime(gain, now, 0.4);
      droneFilter.frequency.setTargetAtTime(cutoff, now, 0.4);
    },

    /** A soft bell: the fundamental plus a quiet octave, fading over 2.5 s. */
    chime() {
      if (context === null || master === null) return;
      const now = context.currentTime;
      for (const [frequency, level] of [
        [CHIME_FREQUENCY, 0.22],
        [CHIME_FREQUENCY * 2, 0.07],
      ]) {
        const tone = context.createOscillator();
        tone.type = 'sine';
        tone.frequency.value = frequency;
        const envelope = context.createGain();
        envelope.gain.setValueAtTime(0, now);
        envelope.gain.linearRampToValueAtTime(level, now + 0.02);
        envelope.gain.exponentialRampToValueAtTime(0.0001, now + CHIME_DECAY_SECONDS);
        tone.connect(envelope);
        envelope.connect(master);
        tone.start(now);
        tone.stop(now + CHIME_DECAY_SECONDS + 0.1);
      }
    },
  };
}
