// Scene assembly: one continuous film, one scene, one canvas.
export const SCENES = ['film'];
export async function buildReel(stage, params) {
  const { build } = await import('./scenes/film.js');
  return build({ stage, params });
}
