// ONE timeline for picture and score. 120 BPM at 30 fps: a beat is exactly 15 frames.
export const W = 1080; // @param width
export const H = 1920; // @param height
export const FPS = 30; // @param fps
export const BPM = 120; // @param bpm
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats to seconds. */
export const b = (n) => n * BEAT;
export const DURATION = 22.5; // 675 frames, 45 beats

// The ball lands on the button: [beat, side (1 right, -1 left), the world the wave leaves behind]
export const HITS = [[3, 1, 1], [6, -1, 2], [9, 1, 3], [11, -1, 4], [13, 1, 5], [17, -1, 6]];
export const CUE = {
  h1: b(3), h2: b(6), h3: b(9), h4: b(11), h5: b(13), h6: b(17),
  lift: b(19), //  the button comes off
  dive: b(19.6), // the camera goes through the hole
  in: b(21.2), //  nothing but fine print
  brake: b(25), // it slows down
  read: b(27.4), // clause 47 stands still
  mark: b(28), //  the ball marks it, line by line
  marked: b(32.4),
  jump: b(33.4),
  agreed: b(35), // it lands on the paper: you agreed
  leap: b(38.6),
  logo: b(40), //  it lands once more: the mark
};
export const S = { count: [0, CUE.h5], ask: [CUE.h5, CUE.lift], dive: [CUE.lift, CUE.in], print: [CUE.in, CUE.read], clause: [CUE.read, CUE.agreed], agreed: [CUE.agreed, CUE.logo], lockup: [CUE.logo, DURATION] };
export const ENERGY = { count: 'high', ask: 'mid', dive: 'mid', print: 'high', clause: 'low', agreed: 'high', lockup: 'mid' };
export const WHIPS = [];
export const COVERS = [b(1.2)];
export const LOOP = false;
