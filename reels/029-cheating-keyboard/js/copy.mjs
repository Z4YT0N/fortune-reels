// Every word on screen.
export const BRAND = 'FortuneCode'; export const SLUG = 'cheating-keyboard';
/** Headlines: they come up through the rubber sheet. `rows` are lines, `em` the largest size in px. */
export const LINES = {
  hook: 'كيبوردك يغشّك!',
  did: 'ضغطت «ط»…',
  wrote: 'وكتب «ك»!',
  each: 'مع كل حرف',
  note: 'رسم توضيحي',
  guess: 'يتوقّع اللي بعده',
  grow: 'ويكبّره بالخفا',
  same: 'نفس اللمسة…',
  ask: 'ولو ما غشّك؟',
  read: 'تمت القراءة',
  cheat: 'يغشّك…',
  sake: 'عشانك.',
};
/** What the message says. Hamza is left out, the way people type it. */
export const TYPED = ['', 'ا', 'اح', 'احب', 'احبك', 'احبط'];
/** The standard Arabic letter layout, three rows. */
export const ROWS = ['ضصثقفغعهخحج', 'شسيبلاتنمكط', 'ذءؤرىةوزظد'];
/** Next-letter shares from the OpenSubtitles 2018 word list (171.8 M words), see SOURCES.md. The end of the word is left out. */
export const NEXT = {
  'ا': { ل: 0.4489, ن: 0.2018, ي: 0.034, ع: 0.0323, س: 0.0305, خ: 0.0255, ر: 0.0235, ح: 0.021, ت: 0.0193, و: 0.0187, م: 0.0186, ذ: 0.0183, ج: 0.0162, ب: 0.0155 },
  'اح': { د: 0.3139, ب: 0.1662, ت: 0.15, ض: 0.0773, ا: 0.0515, م: 0.0452, س: 0.0363, ي: 0.036, ص: 0.0312, ر: 0.0186, ل: 0.0174, ذ: 0.0148, ز: 0.0081, ظ: 0.0069 },
  'احب': { ك: 0.2826, ب: 0.1147, ه: 0.1121, ا: 0.0168, ت: 0.0159, و: 0.0068, ذ: 0.0061, س: 0.0045, ن: 0.0044, ط: 0.0034, ي: 0.0017, ة: 0.0017, ر: 0.0004 },
};
