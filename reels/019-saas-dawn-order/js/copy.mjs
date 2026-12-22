// Every word on screen. Light Gulf Arabic (rules.md section 2). The order, prices and times are a demo order drawn
// as product UI, not a claim: 125.00 incl. 15 % VAT = 108.70 + 16.30.
export const BRAND = "FortuneCode"; // @param name
export const SLUG = "fc-dawn-order"; // @param slug  (output file names)
export const DEFAULT_LANG = "ar"; // @param lang

export const COPY = {
  ar: {
    dawn: 'الفجر',
    lines: {
      order: ['جاك', 'طلب.'],
      asleep: ['وأنت', 'نايم.'],
      accept: ['انقبل', 'الطلب.'],
      invoice: ['طلعت', 'الفاتورة.'],
      stock: ['انخصم من', 'المخزون.'],
      courier: ['انحجز', 'المندوب.'],
      morning: ['صباح', 'الخير.'],
      done: ['كل شي', 'خالص.'],
    },
    pill: { title: 'طلب جديد', sub: 'متجرك', time: 'الآن' },
    order: {
      title: 'طلب', no: '#١٠٤٨', wait: 'جديد', ok: 'مقبول', total: 'الإجمالي', sum: '١٢٥ ر.س',
      rows: [['قهوة مختصة', '× ٢', '٨٠ ر.س'], ['كوب سيراميك', '× ١', '٤٥ ر.س']],
    },
    invoice: {
      title: 'فاتورة ضريبية', no: '#١٠٤٨',
      rows: [['قهوة مختصة × ٢', '٨٠٫٠٠'], ['كوب سيراميك × ١', '٤٥٫٠٠']],
      sums: [['قبل الضريبة', '١٠٨٫٧٠'], ['ضريبة ١٥٪', '١٦٫٣٠']],
      total: ['المجموع', '١٢٥٫٠٠'],
    },
    stock: { title: 'المخزون', left: 'المتوفر' },
    map: { from: 'المتجر', to: 'العميل', chip: 'موعد التوصيل محجوز' },
    recap: [['انقبل الطلب', '٣:٠٠'], ['طلعت الفاتورة', '٣:٠١'], ['انخصم المخزون', '٣:٠١'], ['انحجز المندوب', '٣:٠٢']],
    count: { four: '٤', steps: 'خطوات', zero: '٠', clicks: 'ضغطات' },
    ready: { title: 'الطلب جاهز', sub: '#١٠٤٨' },
    tagline: ['نظامك يشتغل.', 'حتى وأنت نايم.'],
    url: 'www.fortunecode.org',
    phone: '+20 10 98066484',
  },
};
