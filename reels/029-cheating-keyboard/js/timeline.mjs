// ONE timeline for picture and sound. 100 BPM at 30 fps: a beat is exactly 18 frames.
export const W = 1080; export const H = 1920; export const FPS = 30; export const BPM = 100;
export const BEAT = 60 / BPM; export const BAR = 4 * BEAT;
export const b = (n) => n * BEAT;
export const DURATION = b(43); // 25.8 s

export const S = { hook: [0, b(7.5)], typing: [b(7.5), b(17)], proof: [b(17), b(23.5)], honest: [b(23.5), b(28)], oops: [b(28), b(33.5)], close: [b(33.5), b(38.5)], logo: [b(38.5), DURATION] };
export const ENERGY = { hook: 'mid', typing: 'mid', proof: 'mid', honest: 'mid', oops: 'low', close: 'high', logo: 'high' };

export const CUE = {
  hook: -0.62, //        the first line is already up in frame one
  press1: b(1.5), //     the thumb lands on ط, and ك is written
  lift1: b(2.5),
  did: b(4.5), wrote: b(6), // "you pressed ط" / "it wrote ك"
  erase: [b(7.5), b(7.75), b(8), b(8.25)], // four letters go back out
  level: b(8), //        every cushion is the same again
  each: b(8.5), //       "with every letter"
  a: b(9.5), //          ا
  guess: b(10.5), //     "it guesses the next one"
  h: b(11.5), //         ح
  bb: b(12.5), //        ب, and ك lights up
  swell: b(15.25), //    ك takes the room of its neighbours
  grow: b(15), //        "and grows it in secret"
  veil: b(17.25), //     what you see: a plain keyboard
  press2: b(20.25), //   the same place again: ك
  show: b(21.75), //     and why
  lift2: b(22.5),
  ask: b(24), //         "and if it did not cheat?"
  deflate: b(25.25), //  the air goes out: all keys are honest now
  press3: b(28), //      the same thumb, the same place: ط
  oops: b(28.25), //     احبط
  read: b(31.5), //      it has been read
  back: b(33.5), //      ك comes back and pushes ط out of the word
  cheat: b(34.5), sake: b(36.25), // "it cheats you" / "for your sake"
  eat: b(38.5), //       ك eats the whole keyboard
  mark: b(40), //        and becomes the clover
  word: b(41), //        the name
};
export const COVERS = [b(6.9)];
