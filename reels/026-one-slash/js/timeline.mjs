// ONE timeline for picture and sound. 90 BPM at 30 fps: a beat is exactly 20 frames, a bar 80. Times in CUE are beats.
export const W = 1080; // @param width
export const H = 1920; // @param height
export const FPS = 30; // @param fps
export const BPM = 90; // @param bpm
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
export const b = (n) => n * BEAT;
export const DURATION = b(41); // 27.33 s

export const CUE = {
  hit: 3, //        the slash touches the first bar
  swing: 4.4, //    the flat line of bars turns out to be a field
  deep: 8, //       the camera runs ahead of the wave
  grow: 21, //    the field ends in one domino, then each one is bigger than the last
  giant: 23.5, //   they reach the last one: google.com
  tip: 25.25, //    ...it holds, then goes
  slam: 26.5, //    ...and lies down: "even Google itself"
  rewind: 29, //    everything runs backwards
  home: 31.5, //    the first picture again, with another sentence on it
  fold: 34.75, //   the words and the bars go down; one slash is left
  curl: 36.75, //   the slash becomes the mark
  word: 37.6, //   the letters stand up like dominoes
  rest: 39,
};
// The voice: one take (audio/vo/a.wav) cut at its own silences, never stretched. [film second, from, to] in seconds.
export const VOICE = [
  [0.2, 0.0, 1.21], //       شايف العلامه المايله؟
  [5.2, 1.21, 5.23], //      في ألفين وتسعه، دخلت بالغلط في قايمة قوقل للمواقع الخطيره.
  [9.45, 5.23, 7.66], //     بس هالعلامه... موجوده في كل رابط.
  [12.0, 7.66, 10.39], //    فصار قوقل يحذر الناس من كل المواقع!
  [15.95, 10.39, 11.45], //  وحتى موقعه...
  [18.1, 11.45, 12.17], //   ما سلم.
  [19.6, 12.17, 14.48], //   بعدين شالوا العلامه، وانتهت السالفه.
  [22.7, 14.48, 15.23], //   كل هذا...
  [23.75, 15.23, 16.32], //  من علامه وحده.
];
export const S = { flat: [0, b(4.4)], swing: [b(4.4), b(8)], field: [b(8), b(21)], giant: [b(21), b(29)], rewind: [b(29), b(31.5)], home: [b(31.5), b(34.75)], lockup: [b(34.75), DURATION] };
export const ENERGY = { flat: 'mid', swing: 'mid', field: 'high', giant: 'high', rewind: 'mid', home: 'low', lockup: 'mid' };
export const WHIPS = [];
export const COVERS = [b(2)];
export const LOOP = false;
