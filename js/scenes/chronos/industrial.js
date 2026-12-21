// Repeated bulkheads and work lights, built with the same shapes as the rover.
import { box, part, pi, orange, steel, dark, white, cyan } from './bay.js';
export const ink = [0.005, 0.009, 0.018],
   hull = [0.04, 0.066, 0.105],
   iron = [0.077, 0.105, 0.157],
   edge = [0.28, 0.34, 0.42],
   enamel = [0.76, 0.74, 0.68],
   copper = [0.61, 0.17, 0.043],
   amber = [4, 1.42, 0.35],
   ice = [0.44, 2.45, 3],
   mint = [0.07, 3, 1.3],
   red = [4, 0.045, 0.012];
export function lamp(p, x, y, z, w, h, c) {
   box(p, x, y, z, w + 0.028, h + 0.02, 0.02, ink);
   const light = box(p, x, y, z + 0.022, w, h, 0.006, c);
   const glow = box(p, x, y, z + 0.024, w + 0.014, h + 0.013, 0.006, c).opacity(0.17);
   return (color) => {
      light.color(color);
      glow.color(color);
   };
}
export function pipe(p, a, b, r, c) {
   return p.add('tubeZ').link(a, b, r).color(c).dull();
}
export function stripes(p, x, y, z, n, width, height, c) {
   for (let i = 0; i < n; i++)
      box(
         p
            .add()
            .move(x + (i - (n - 1) / 2) * width, y, z)
            .turnZ(-0.59),
         0,
         0,
         0,
         width * 0.23,
         height,
         0.003,
         c
      );
}
export function deck(root) {
   box(root, 0, 0.2, 0, 6, 0.224, 4, ink);
   for (let x = -4; x <= 4; x++)
      for (let z = -3; z <= 3; z++)
         box(root, x, 0.425, z, 0.497, 0.013, 0.497, (x + z) % 2 ? hull : [0.046, 0.075, 0.119]);
   box(root, 0, 4.05, 0, 6, 0.1, 4, hull);
   for (const side of [-1, 1]) {
      box(root, 0, 0.44, side * 0.72, 4, 0.002, 0.012, copper);
      box(root, 0, 0.442, side * 0.399, 3.2, 0.003, 0.022, ink);
      for (let x = -2.4; x <= 2.5; x += 0.4) {
         box(root, x, 0.577, side * 0.24, 0.162, 0.004, 0.009, orange);
         box(root, x + 0.2, 0.557, side * 0.35, 0.034, 0.02, 0.042, steel);
      }
      for (let x = -3; x <= 3; x++) {
         box(root, x, 3.91, side * 1.2, 0.046, 0.084, 1.22, iron);
         box(root, x, 3.82, side * 1.36, 0.022, 0.008, 0.42, white);
      }
   }
}
export function windowWall(root) {
   root.txtrSrc(1, 'media/textures/moon_diffuse.jpg');
   box(root, -14, 0, 0, 0.1, 20, 18, ink);
   for (const s of [-1, 1]) {
      box(root, 0, 2, 14 * s, 16, 18, 0.1, ink);
      root
         .add('sphere')
         .move(-6.4, -3.18, 9 * s)
         .scale(6.43)
         .color(0.2, 0.87, 2.9)
         .dull()
         .txtr(1);
      const p = root
         .add()
         .move(0, 0, -3 * s)
         .turnY(s > 0 ? 0 : pi);
      for (let i = 0; i < 60; i++)
         part(
            p,
            'sphere6',
            [-s * (2.4 + ((i * 31) % 53) * 0.117), 1.3 + ((i * 59) % 41) * 0.128, -5],
            [0.007, 0.007, 0.007],
            i % 4 ? white : cyan
         );
      for (const y of [0.55, 3.54]) {
         box(p, -2.95 * s, y, 0, 1.91, 0.5, 0.085, hull);
         box(p, -2.95 * s, y < 1 ? 1.05 : 3.04, 0.1, 1.9, 0.08, 0.07, steel);
         box(p, -2.95 * s, y < 1 ? 1.132 : 2.96, 0.17, 1.9, 0.008, 0.01, ice);
         box(root, -4, y, 0, 0.086, 0.5, 3.2, iron);
      }
      for (let i = 0; i < 4; i++) {
         const x = -1.22 - i * 0.91;
         box(p, x * s, 2, 0.08, 0.042, 1.2, 0.08, iron);
         box(p, x * s, 2, 0.17, 0.019, 1.2, 0.013, steel);
         box(root, -4, 2, x + 2.58, 0.1, 1.2, 0.046, iron);
      }
   }
}
