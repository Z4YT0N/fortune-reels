// ONE timeline for picture and score. 110 BPM at 30 fps: 11 beats are exactly 6 s. The picture was timed on a voice take
// that was dropped on 2026-12-23 (the files stay in audio/vo); its cues did not move.
export const W = 1080; // @param width
export const H = 1920; // @param height
export const FPS = 30; // @param fps
export const BPM = 110; // @param bpm
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats to seconds. */
export const b = (n) => n * BEAT;

export const DURATION = 25; // 750 frames, 45.8 beats

export const S = {
  quiz: [0, b(10.4)],
  cow: [b(10.4), b(14)],
  milk: [b(14), b(19.4)],
  turn: [b(19.4), b(26.2)],
  inside: [b(26.2), b(37.5)],
  completes: [b(37.5), b(40.25)],
  lockup: [b(40.25), DURATION],
};
export const ENERGY = { quiz: 'mid', cow: 'low', milk: 'high', turn: 'mid', inside: 'high', completes: 'high', lockup: 'mid' };

export const CUE = {
  a1: b(4), q2: b(5.25), a2: b(7.25), q3: b(8.25), a3: b(10), // the frame a word is complete
  q4: b(11.1), //   what does the cow drink?
  hush: b(13.1), // everything holds its breath: the viewer says it
  milk: b(14), //   the viewer's own answer, in light
  strike: b(15.3), // «غلط»: the caret lies down through it
  water: b(16.9), // the caret writes the right answer above
  turn: b(19.4), // the camera leaves the front; the right answer is carried far away
  why: b(19.8), //  why did you say milk? (typed)
  near: b(22), //   because it is the nearest
  pulse: b(22.2), // the light runs down the river into milk
  nott: b(24), //   not the truest: a light sets off for the water
  wet: b(25.15), //  and reaches it, late: far away
  hush2: b(25.7),
  dive: b(26.5), // through the word, back through every word, into the place it came from
  ai: b(27.7), //   this is how AI answers you
  ai2: b(29.6),
  err: b(32), //    when it is wrong,
  lie: b(33.75), // it does not lie
  just: b(35.5), // «it just…» — and the sentence stops: the viewer finishes it
  comp: b(37.5), // it completes
  logo: b(40.25), // the same light becomes the mark
  tag: b(41.5), //  who else will say milk?
  final: b(43.3),
};

/** Fast moves: 16 sub-frames instead of 8. */
export const WHIPS = [
  [b(3.1), b(4.1)], [b(4.4), b(5.3)], [b(6.4), b(7.3)], [b(7.4), b(8.3)], [b(9.2), b(10.1)], [b(10.2), b(11.2)], [b(13.4), b(14.4)], [b(14.9), b(15.7)],
  [b(26.1), b(28.6)], [b(36.4), b(37.9)], [b(39.4), b(40.6)],
];
export const COVERS = [b(12.3)]; // the question: a still that asks it too
export const LOOP = false;
