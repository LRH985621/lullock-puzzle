// Lullock — a bedtime puzzle: every tunable number lives here.
// The game is fully deterministic: the same input always plays the same night.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;
export const CENTER_X = CANVAS_WIDTH / 2;
export const CENTER_Y = CANVAS_HEIGHT / 2;

// The moon dial in the middle of the sky.
export const MOON_RADIUS = 150;
// The ring the dream fragments ride on.
export const RING_RADIUS = 265;
// The faint sleep slots around the outside.
export const SLOT_RADIUS = 372;

// A fragment settles when it is this close to its slot, in degrees.
export const SETTLE_WINDOW_DEGREES = 6;
// Arrow keys turn the ring this fast, in degrees per second.
export const ARROW_DEGREES_PER_SECOND = 12;
// Each animation frame the ring closes this fraction of the gap to its target.
export const DRAG_EASING = 0.12;
// Clicking a fragment nudges the ring this many degrees toward its slot.
export const CLICK_NUDGE_DEGREES = 9;

// Seven slots, evenly spaced, the first at the top (0 degrees).
export const SLOT_COUNT = 7;
export const SLOT_STEP_DEGREES = 360 / SLOT_COUNT;

// Fragments start behind their slots so they settle one by one as the
// ring turns: the first sits 24 degrees back, each next one 13 more.
export const FIRST_FRAGMENT_LEAD_DEGREES = 24;
export const FRAGMENT_STAGGER_DEGREES = 13;

// The sky darkens in seven steps as dreams settle.
export const DIM_STEPS = 7;
export const OVERLAY_OPACITY_START = 0.08;
export const OVERLAY_OPACITY_END = 0.55;
export const SKY_TOP_START = '#1b2340';
export const SKY_BOTTOM_START = '#131933';
export const SKY_TOP_END = '#0d1226';
export const SKY_BOTTOM_END = '#0b0f20';

// The breathing guide: 4 seconds in, 6 seconds out, three breaths.
export const BREATH_IN_MS = 4000;
export const BREATH_OUT_MS = 6000;
export const BREATH_COUNT = 3;
// How long the dial takes to fade out once every dream has settled.
export const DIAL_FADE_MS = 900;

// Sound: a low two-tone drone that fades as dreams settle, plus a chime.
export const AUDIO_BASE_GAIN = 0.12;
export const AUDIO_MIN_GAIN = 0.02;
export const DRONE_FREQUENCY_LOW = 110;
export const DRONE_FREQUENCY_HIGH = 164.81;
export const CHIME_FREQUENCY = 880;
export const CHIME_DECAY_SECONDS = 2.5;
export const FILTER_START_HZ = 400;
export const FILTER_END_HZ = 220;

// The hint line fades in after this long.
export const HINT_DELAY_MS = 12000;

// The seven dream fragments, in the order they settle.
export const FRAGMENTS = [
  { id: 'star', name: 'Quiet Star', shape: 'star' },
  { id: 'crescent', name: 'Soft Crescent', shape: 'crescent' },
  { id: 'cloud', name: 'Drifting Cloud', shape: 'cloud' },
  { id: 'moth', name: 'Night Moth', shape: 'moth' },
  { id: 'key', name: 'Slumber Key', shape: 'key' },
  { id: 'feather', name: 'Down Feather', shape: 'feather' },
  { id: 'lantern', name: 'Hushed Lantern', shape: 'lantern' },
];

// Progress captions, indexed by how many dreams have settled.
export const PROGRESS_CAPTIONS = [
  'seven dreams awake',
  'one dream settled',
  'two dreams settled',
  'three dreams settled',
  'four dreams settled',
  'five dreams settled',
  'six dreams settled',
  'all dreams settled',
];

export const HINT_TEXT = 'drag the ring, or use arrow keys — slowly';
export const GOODNIGHT_TEXT = 'goodnight';
export const BREATHE_IN_TEXT = 'breathe in';
export const BREATHE_OUT_TEXT = 'breathe out';
