# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/LRH985621/lullock-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/LRH985621/lullock-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is an original calming bedtime puzzle that runs entirely offline in desktop Chrome. One session is one slow rotating puzzle: a moon dial carries seven dream pieces (star, crescent, cloud, moth, key, feather, lantern). Turn the ring gently and settle each piece onto its matching sleep slot. Every settled dream dims the night sky one step and quiets the soft hum one step, until the dial fades and a slow breathing cue (breathe in 4 seconds, breathe out 6, three breaths) closes the session with a quiet "goodnight".

No score, no timer, no fail state, no fast action — just a slow wind-down.

## Run it

```sh
node serve.ts  # then open http://localhost:8080
```

Or serve `game/` with any static server and open `index.html`.

## How to play

- **Drag the ring** — turn it slowly with the mouse (or touch).
- **Arrow keys** — Left / Right turn the ring at a gentle pace.
- **Click a piece** — nudges the ring toward that piece's slot.
- A piece settles when it lines up with its slot: a soft glow, a faint chime, the sky darkens a little more.
- When all seven dreams are settled, breathe with the circle, then sleep well.
- **Sound toggle** (top right) mutes the gentle drone; **begin again** starts a fresh night.

## Files

- `game/index.html` — page shell
- `game/styles.css` — calm low-contrast styling
- `game/src/config.js` — pieces, dim steps, breath timing, palette
- `game/src/audio.js` — WebAudio-synthesised drone and chime (no audio files)
- `game/src/puzzle.js` — ring state, rotation, settling
- `game/src/render.js` — canvas drawing (dial, pieces, stars, breathing cue)
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|settling|dim|breath`)
- `game/src/main.js` — boot, input, animation loop

Screenshots in `screenshots/` are real renders of the game: the dial at dusk, three dreams settled, nearly night, and the breathing cue.

---

Entered on [make.fun](https://make.fun/?ref=a19xwx6w&utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards
