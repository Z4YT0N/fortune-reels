import { ed } from './_ed.mjs';
ed('js/gl.js', [
  ["uniform vec3 uSize; uniform float uBev, uSink;\nout vec3 vP, vN, vL, vF;", "uniform vec3 uSize; uniform float uBev, uSink; uniform mat4 uCam; uniform vec2 uHalf, uSmear;\nout vec3 vP, vN, vL, vF;"],
  ["vec4 b = uOneOn > .5 ? uOneB : iB; float th", `vec4 b = uOneOn > .5 ? uOneB : iB;
  if (uOneOn < .5) { // far rows: each drawing moves them by a part of one row, so rows too thin for the screen average out instead of making rings
    vec4 o = uCam * vec4(a.x, .5, a.y, 1.); vec4 r = uCam * vec4(a.x + ${'${DOM.pitch.toFixed(3)}'}, .5, a.y, 1.); vec4 s = uCam * vec4(a.x, .5, a.y + ${'${DOM.across.toFixed(3)}'}, 1.);
    if (min(o.w, min(r.w, s.w)) > .05) { vec2 c = o.xy / o.w * uHalf; vec2 far = 1. - smoothstep(vec2(7.), vec2(15.), vec2(length(r.xy / r.w * uHalf - c), length(s.xy / s.w * uHalf - c))); a.xy += uSmear * far * vec2(${'${DOM.pitch.toFixed(3)}'}, ${'${DOM.across.toFixed(3)}'}); }
  }
  float th`],
  ["gl.uniform1f(pr.u.uOneOn, 0); gl.uniform1f(pr.u.uSink, sink);", "gl.uniform1f(pr.u.uOneOn, 0); gl.uniform1f(pr.u.uSink, sink); gl.uniformMatrix4fv(pr.u.uCam, false, VP); gl.uniform2f(pr.u.uHalf, W / 2, H / 2); const sm = o.smear ?? 1; gl.uniform2f(pr.u.uSmear, (((k + 0.5) * 0.5698402910) % 1 - 0.5) * sm, (((k + 0.5) * 0.8191725134) % 1 - 0.5) * sm);"],
]);
ed('js/main.js', [["const frame = renderer(c, A);", "const frame = renderer(c, A, { smear: Number(params.get('smear') ?? 1) });"], ["rs = render size (1 = 1080x1920).", "rs = render size (1 = 1080x1920), smear = 0 shows the far rows without their filter."]]);
