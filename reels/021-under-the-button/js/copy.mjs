// Every word on screen. Light Gulf Arabic (rules.md section 2). No offer, price, phone, link or call to action: the
// owner asked for a piece that sells nothing. The code and the times are an illustration of an ordinary order request.
export const BRAND = "FortuneCode"; // @param name
export const SLUG = "fc-under-the-button"; // @param slug  (output file names)
export const DEFAULT_LANG = "ar"; // @param lang

export const COPY = {
  ar: {
    button: 'اطلب',
    done: 'تم',
    second: 'ثانية',
    lines: {
      what: ['وش تحت', 'الزر؟'],
      stop: ['وقف', 'الوقت.'],
      lock: ['انقفلت', 'بياناتك.'],
      you: ['تأكد', 'إنه أنت.'],
      code: ['اشتغل', 'الكود.'],
      saved: ['انحفظ', 'كل شي.'],
      speed: ['وهذي', 'سرعتها.'],
    },
    letters: 'سارةالعليارياضمنزلشارعطلبقهوةجوالاسمعنوانبريدموقعرقمحيطابقدورهدية',
    code: ['order = read(tap)', 'check(user)', 'stock.take(order)', 'invoice.make(order)', 'await db.save(order)', 'return done'],
    tagline: ['أنت تشوف الزر.', 'وإحنا نبني اللي تحته'],
  },
};
