// ONE timeline for picture and sound. 96 BPM at 30 fps: a beat is 0.625 s (18.75 frames), 40 beats are 750 frames.
export const W = 1080; // @param width
export const H = 1920; // @param height
export const FPS = 30; // @param fps
export const BPM = 96; // @param bpm
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats to seconds. */
export const b = (n) => n * BEAT;

export const DURATION = b(40); // 25 s

export const CUE = {
  hookOut: b(6.4), //  the first line goes back into the dots
  ask: b(6.75), //     "screenshot it"
  snap: b(9), //       the film takes the screenshot itself
  card: b(10), //      the picture hangs in front of the live cat: nothing on it
  none: b(10.1), //    "she's not in it"
  swat: b(12.5), //    a paw knocks the picture away
  halt: b(15.5), //    the green dot stops, the cat freezes: gone
  where: b(16.5), //   "where is she?"
  flicks: [b(18.5), b(19.25), b(20), b(20.75)], // only the tail moves
  tail: b(19.5), //    "her tail gave her away"
  tailEnd: b(21.75),
  hush: b(22.5), //    nothing at all
  fall: b(23.35), //   the green dot drops
  rain: b(24), //      it lands: the camouflage lets go
  front: b(25.25), //  "right in front of you, all along"
  eyes: b(26.75), //   the eyes open, the whiskers spring out
  dots: b(28.3), //    "the screen is dots"
  brain: b(30), //     "your brain drew her"
  crouch: b(32), //    the green dot is up again
  leap: b(33),
  catch: b(34), //     both paws on the dot: the cat bursts into dots
  mark: b(35.4), //    the dots are the mark
  word: b(36), //      the wordmark
  tag: b(36.6),
  tag2: b(37.6),
  wink: b(38.6), //    a tail behind the logo
};
export const S = {
  hook: [0, CUE.snap], proof: [CUE.snap, CUE.swat + 0.5], gone: [CUE.halt, CUE.flicks[0]], tail: [CUE.flicks[0], CUE.hush],
  reveal: [CUE.rain, CUE.crouch], leap: [CUE.crouch, CUE.mark], lockup: [CUE.word, DURATION],
};
export const ENERGY = { hook: 'mid', proof: 'mid', gone: 'low', tail: 'low', reveal: 'high', leap: 'high', lockup: 'high' };
/** Fast moves of solid things (the card, the lockup). The dots are never motion-blurred: a streak would give the cat away. */
export const WHIPS = [[b(9), b(10.2)], [b(12.4), b(13.6)], [b(35.8), b(36.6)]];
export const COVERS = [b(27.6), b(31), b(5)];
export const LOOP = false;
