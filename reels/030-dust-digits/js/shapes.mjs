// The strokes. Upright means "as the finished phone sees it": x to the right, y up, in film units (1 unit = 1 px at the base camera).
// TWO and THREE are one drawing each: upright they read 2 and 3, a quarter turn clockwise they read ٢ and ٣.
// NINE follows the Western Arabic numerals in Ibn al-Banna al-Marrakushi's arithmetic (about 1300), as reproduced by MacTutor.
const cr = (pts, n = 14) => { // Catmull-Rom through the points
  const out = []; for (let i = 0; i < pts.length - 1; i++) {
    const [a, p, q, z] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) { const t = k / n; const t2 = t * t; const t3 = t2 * t; out.push([0, 1].map((c) => 0.5 * (2 * p[c] + (q[c] - a[c]) * t + (2 * a[c] - 5 * p[c] + 4 * q[c] - z[c]) * t2 + (3 * p[c] - a[c] - 3 * q[c] + z[c]) * t3))); }
  } out.push(pts[pts.length - 1]); return out;
};
const join = (...parts) => parts.flatMap((p, i) => (i ? cr(p).slice(1) : cr(p)));
export const TWO = [join([[-174, 134], [-120, 180], [-56, 172], [-8, 110], [-20, 30], [-92, -66], [-188, -165]], [[-188, -165], [-60, -157], [80, -166], [205, -160]])];
export const THREE = [join([[-176, 158], [-110, 192], [-34, 178], [8, 118], [-24, 58], [-104, 34]], [[-104, 34], [-20, 26], [24, -36], [-6, -102], [-84, -146], [-190, -166]], [[-190, -166], [-60, -158], [80, -167], [205, -161]])];
export const NINE = [
  [join([[34, 16], [18, 50], [2, 84]], [[2, 84], [1, 0], [0, -88]])],
  [join([[-50, 36], [-34, 74], [4, 86], [36, 58], [26, 8], [-14, -38], [-54, -74]], [[-54, -74], [-8, -70], [30, -68], [64, -42]])],
  [join([[-46, 82], [44, 46]], [[44, 46], [-50, 4]], [[-50, 4], [46, -4]], [[46, -4], [10, -44], [-52, -88]])],
  [cr([[60, 78], [22, 72], [4, 42], [26, 8]]), join([[92, 28], [30, 8], [-26, -12], [-70, -8]], [[-70, -8], [-72, -50], [-70, -86]]), cr([[-70, -8], [-80, 16]])],
  [cr([[-46, 82], [-26, 46], [6, 18]]), cr([[42, 82], [30, 26], [8, -30], [-12, -88]])],
  [cr([[64, 70], [22, 80], [-26, 46], [-54, -14], [-46, -68], [-4, -88], [38, -64], [36, -20], [2, -2], [-34, -20], [-52, -44]])],
  [join([[-64, -8], [-22, 38], [48, 82]], [[48, 82], [28, 8], [4, -88]])],
  [cr([[34, 84], [-12, 82], [-36, 46], [-8, 8], [34, -28], [34, -74], [-4, -90], [-36, -66], [-26, -22], [8, 14], [30, 50], [34, 84]])],
  [cr([[36, 74], [-6, 84], [-36, 52], [-14, 22], [26, 40], [38, 78], [24, 14], [-14, -46], [-64, -86]])],
];
// the middle line of the FortuneCode mark, in the 512 x 484.86 box of assets/logo/mark.svg (y down)
export const MARKLINE = cr([[255, 217], [318, 122], [329, 48], [272, 19], [193, 41], [180, 85], [185, 127], [179, 193], [126, 189], [78, 177], [30, 212], [19, 264], [61, 331], [96, 334], [170, 295], [236, 238], [282, 236], [327, 285], [392, 330], [469, 317], [492, 239], [459, 184], [408, 181], [355, 202], [282, 272], [236, 350], [231, 408], [250, 470]], 8);
export const lengths = (p) => { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return l; };
/** Point at the fraction s of a polyline. */
export const along = (p, l, s) => { const g = Math.max(0, Math.min(1, s)) * l[l.length - 1]; let i = 1; while (i < p.length - 1 && l[i] < g) i++; const k = (g - l[i - 1]) / (l[i] - l[i - 1] || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; };
