// Every word on screen. Light Gulf Arabic, no offer, no call to action.
export const BRAND = 'FortuneCode';
export const SLUG = 'fc-thousand-photos';
export const DEFAULT_LANG = 'ar';
export const ROWS = ['١٠٠٠ صورة', 'أقصر من هالفيديو', 'FRACTION', 'قهوة', 'سفرة', 'وقهوة بعد', 'خل الصور بس', 'COUNT', 'كلها حوالي', '٢٠ ثانية', 'إحنا الحين هنا', 'خلصت صورك', 'والباقي؟', 'عشته.', 'الصورة حوالي', 'المسافات للتوضيح'];
export const ROW = { hook1: 0, hook2: 1, frac: 2, coffee: 3, trip: 4, again: 5, keep: 6, count: 7, about: 8, twenty: 9, here: 10, over: 11, rest: 12, lived: 13, approx: 14, note: 15 };
export const FRAC = { one: '١', fifty: '٥٠', second: 'ثانية' };
export const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
export const COPY = { ar: { rows: ROWS } };
