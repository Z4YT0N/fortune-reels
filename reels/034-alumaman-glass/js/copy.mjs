// Every word on screen. Light Gulf Arabic. The client's words: «نافذة», «نصنع في مصنعنا بالأحساء» (brands/alumaman.json).
export const BRAND = "Nozom Aman"; // @param name
export const SLUG = "alumaman-glass"; // @param slug  (output file names)
export const DEFAULT_LANG = "ar"; // @param lang
export const COPY = {
  ar: {
    // what the sun writes on the floor: [lines], side (0 whole window, 1 right pane, -1 left pane)
    pages: {
      hook: [['الزجاج الغامق', 'ما يعني', 'غرفة أبرد'], 0], light: [['اللون', 'يبين الضوء'], 0], heat: [['والحرارة', 'لها رقم ثاني'], 0],
      l18: [['ضوء', '١٨٪'], 1], h27: [['حرارة', '٢٧٪'], 1], l30: [['ضوء', '٣٠٪'], -1], h22: [['حرارة', '٢٢٪'], -1],
      so: [['غرفة أظلم', 'وحرارة أكثر'], 0], line: [['اللون للشكل', 'والرقم للحرارة'], 0], ask: [['اسأل عن', 'رقم الحرارة'], 0],
      factory: [['نصنعها في مصنعنا', 'بالأحساء'], 0], glass: [['زجاج مزدوج', 'من جارديان'], 0], write: [['اكتب', '«نافذة»', 'بالتعليقات'], 0],
    },
    dark: 'زجاج غامق', paler: 'زجاج أفتح', sketch: 'رسم توضيحي', source: 'المصدر: بيانات Guardian Glass لزجاجين مزدوجين، HD Grey T و DS Grey T',
    card: ['معاينة مجانية', 'واتساب +966 56 634 3386', 'alumaman.com'],
  },
};
