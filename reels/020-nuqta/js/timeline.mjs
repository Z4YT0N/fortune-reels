// One clock for picture and score. 100 BPM: one beat is 18 frames at 30 fps.
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const BPM = 100;
export const BEAT = 60 / BPM;
export const b = (n) => n * BEAT;
export const BEATS = 44; // 11 bars
export const DURATION = b(BEATS);
export const S = (n) => Math.round(n * BEAT * FPS) / FPS;
export const CUE = {
  // the dots arrive: one, two, two = بيت
  dA: b(2), dB: b(3), dC: b(3.25), dD: b(4), dE: b(4.25), read1: b(5),
  house: b(6), panes: [b(7), b(7.25), b(7.5), b(7.75)], moon: b(8.25), unhouse: b(9.5),
  merge: b(10.5), up: b(11), // two dots become one and climb through the tooth = بنت
  day: b(12.5), girl: b(13), blink: b(14.25), wink: b(15.25), ungirl: b(16.5),
  swap: b(17.5), swapped: b(18), // the two dots trade sides = نبت
  slurp: b(19.5), hush: b(20), burst: b(21), bloom: b(23), fall: b(24.75), night: b(25),
  inflate: b(26.75), pull: b(27.5), hit: b(30), settle: [b(31), b(31.25), b(31.5)], // the blow: it stands = ثبت
  recap: [b(34), b(34.75), b(35.5), b(36.25), b(37), b(37.25), b(37.5), b(37.75)],
  one: b(38), stop: b(39), leave: b(42.25), hook2: b(42.75),
};
export const COVERS = [b(5.4), b(8.8), b(15), b(24)];
export const LOOP = true;
