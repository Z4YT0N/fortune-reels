// Reads assets/data/cat.dots (written by tools/bake.mjs): the ground dots with the frames they live in, and the cat's dots
// for every frame (not named .bin: a download manager on the owner's PC takes .bin files away from the browser, which gets 204 and no data). Header i32 ×4: ground count, frames, cat dots, the frame of the rain.
export async function loadDots(url = 'assets/data/cat.dots') {
  const res = await fetch(url); const buf = await res.arrayBuffer(); if (!res.ok || buf.byteLength < 1e5) throw new Error(`dots: ${url} gave ${res.status}, ${buf.byteLength} bytes — run node tools/bake.mjs`);
  const [ng, nf, , rain] = new Int32Array(buf, 0, 4); const u8 = new Uint8Array(buf);
  const g = { n: ng, x: new Float32Array(ng), y: new Float32Array(ng), r: new Float32Array(ng), born: new Int16Array(ng), dies: new Int16Array(ng) };
  const gi = new Int16Array(buf, 16, ng * 5); for (let i = 0; i < ng; i++) { g.x[i] = gi[i * 5] / 16; g.y[i] = gi[i * 5 + 1] / 16; g.born[i] = gi[i * 5 + 2]; g.dies[i] = gi[i * 5 + 3]; g.r[i] = u8[16 + i * 10 + 8] / 255; }
  const o1 = 16 + ng * 10; const index = new Int32Array(buf.slice(o1, o1 + (nf + 1) * 4)); const o2 = o1 + (nf + 1) * 4; const ci = new Int16Array(buf, o2);
  /** The cat's dots in a frame: x, y, shade 0–1, size 0–1, feature (1–2 eyes, 3 nose, 4 stripe), bone, id. */
  const cat = (f) => { const a = index[f]; const n = index[f + 1] - a; const x = new Float32Array(n); const y = new Float32Array(n); const s = new Float32Array(n); const r = new Float32Array(n); const feat = new Uint8Array(n); const bone = new Uint8Array(n); const id = new Uint16Array(n);
    for (let i = 0; i < n; i++) { const k = (a + i) * 5; const q = o2 + (a + i) * 10; x[i] = ci[k] / 16; y[i] = ci[k + 1] / 16; s[i] = u8[q + 4] / 255; r[i] = u8[q + 5] / 255; feat[i] = u8[q + 6]; bone[i] = u8[q + 7]; id[i] = u8[q + 8] | (u8[q + 9] << 8); }
    return { n, x, y, s, r, feat, bone, id }; };
  return { g, cat, frames: nf, rain };
}
