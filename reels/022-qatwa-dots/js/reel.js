// Scene assembly: one continuous film, one scene, no cuts. build(ctx) returns (t, frame) => void, called for every frame.
export const SCENES = ['film'];
export async function buildReel(stage) {
  const scenes = [];
  for (const name of SCENES) scenes.push(await (await import(`./scenes/${name}.js`)).build({ stage }));
  return (t, f) => { for (const s of scenes) s(t, f); };
}
