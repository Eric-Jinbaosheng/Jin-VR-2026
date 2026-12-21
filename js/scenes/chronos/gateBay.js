import {
   box,
   part,
   face,
   label,
   pi,
   rail,
   rover,
   robot,
   station,
   dark,
   steel,
   orange,
   gold,
   white,
   green,
   cyan,
} from './bay.js';
import {
   deck,
   windowWall,
   pipe,
   lamp,
   stripes,
   ink,
   hull,
   iron,
   edge,
   enamel,
   copper,
   amber,
   ice,
   mint,
   red,
} from './industrial.js';
import { nearHandle } from './gate.js';

function hall(root) {
   deck(root);
   windowWall(root);
   const strips = [];
   for (const s of [-1, 1]) {
      const wall = root
         .add()
         .move(0, 0, -s * 3)
         .turnY(s === 1 ? 0 : pi);
      for (let i = 0; i < 2; i++) {
         const x = (-0.59 + 1.19 * i) * s;
         box(wall, x, 2, 0, 0.59, 2, 0.08, hull);
         box(wall, x, 1.97, 0.087, 0.528, 1.22, 0.016, iron);
         box(wall, x, 1.95, 0.11, 0.493, 1.15, 0.012, hull);
         for (const y of [0.69, 3.29]) box(wall, x, y, 0.14, 0.54, 0.046, 0.04, ink);
         lamp(wall, x, 2.65, 0.13, 0.26, 0.035, amber);
         lamp(wall, x, 0.58, 0.16, 0.22, 0.018, amber);
         for (let j = 0; j < 5; j++) box(wall, x, 1.012 + j * 0.054, 0.127, 0.24, 0.014, 0.006, ink);
         pipe(wall, [x + 0.55 * s, 0.47, 0.16], [x + 0.55 * s, 2.84, 0.16], 0.046, steel);
         box(
            wall
               .add()
               .move(x + 0.55 * s, 3.14, 0.316)
               .turnX(0.46),
            0,
            0,
            0,
            0.056,
            0.38,
            0.079,
            steel
         );
      }
      label(wall, 'BAY', 0.45 * s, 2.26, 0.135, 0.142, enamel);
      label(wall, '02', 0.45 * s, 1.96, 0.135, 0.277, enamel);
      stripes(wall, 0.45 * s, 1.699, 0.14, 3, 0.14, 0.079, copper);
      // Receding frames. The opening is completely empty between the rails.
      for (let i = 0; i < 6; i++) {
         const x = 1.85 + i * 0.72;
         const rib = root
            .add()
            .move(x, 0, 0.98 * s)
            .turnY(-pi / 2);
         box(rib, 0, 1.23, 0, 0.058, 0.78, 0.059, iron);
         box(
            rib
               .add()
               .move(-s * 0.169, 2.14, 0)
               .turnZ(s * 0.78),
            0,
            0,
            0,
            0.06,
            0.262,
            0.06,
            iron
         );
         box(rib, -s * 0.57, 2.31, 0, 0.45, 0.061, 0.06, iron);
         strips.push(lamp(rib, -s * 0.456, 2.21, 0.035, 0.138, 0.022, ice));
         strips.push(lamp(rib, 0, 0.565, 0.049, 0.04, 0.023, amber));
      }
      // Open service gallery beyond the posts.
      for (let j = 0; j < 6; j++) {
         const rib = root
            .add()
            .move(1.67 + 0.58 * j, 0, s * (1.52 + 0.67 * j))
            .turnY(s > 0 ? -2.45 : -0.69);
         box(rib, 0, 1.36, 0, 0.108, 0.92, 0.13, iron);
         box(rib, 0.086, 1.46, 0.132, 0.018, 0.79, 0.035, edge);
         box(rib.add().move(0.234, 2.37, 0).turnZ(-0.72), 0, 0, 0, 0.099, 0.335, 0.128, iron);
         lamp(rib, 0.16, 2.13, 0.149, 0.083, 0.017, ice);
         lamp(rib, 0, 0.61, 0.155, 0.062, 0.02, amber);
      }
      // Recessed service wall seen through the gate from the two side stations.
      for (let i = 0; i < 5; i++) {
         const wall = root
            .add()
            .move(1.6 + i * 0.82, 0, s * 3.17)
            .turnY(s > 0 ? pi : 0);
         box(wall, 0, 1.98, 0.01, 0.406, 1.96, 0.064, [0.022, 0.059, 0.095]);
         box(wall, 0.35, 1.67, 0.086, 0.05, 1.23, 0.082, steel);
         box(wall, 0.29, 1.67, 0.12, 0.009, 1.23, 0.028, hull);
         lamp(wall, 0, 1.97, 0.113, 0.168, 0.024, ice);
         lamp(wall, 0, 0.646, 0.113, 0.09, 0.02, amber);
         box(wall, 0, 1.333, 0.098, 0.257, 0.352, 0.023, hull);
      }
      box(root, 3.96, 0.48, s * 0.24, 1.43, 0.021, 0.02, ice);
      for (const x of [1.52, 2.39, 3.2])
         part(root, 'sphere', [x, 0.442, 0.79 * s], [0.21, 0.002, 0.075], ice).opacity(0.13);
   }
   const end = root
      .add()
      .move(5.83, 1.46, 0)
      .turnY(-pi / 2);
   box(end, 0, 0, -0.24, 4, 3, 0.05, ink);
   for (const [r, c] of [
      [0.98, hull],
      [0.81, steel],
      [0.68, ink],
      [0.57, iron],
      [0.41, ink],
      [0.24, ice],
   ])
      face(end, 0, 0, -0.12 - 0.08 * r, r, 0.024, c);
   return (w) =>
      strips.forEach((lamp, i) => lamp(w.tick - (w.delivered ?? 1e9) > (i % 12) * 7 ? mint : i % 2 ? amber : ice));
}
function shutter(root) {
   // In this frame +Z faces the approaching rover, X runs across the opening.
   const portal = root
      .add()
      .move(1.07, 0, 0)
      .turnY(-pi / 2);
   const open = [],
      status = [];
   for (const s of [-1, 1]) {
      const post = portal.add().move(0.62 * s, 0, 0);
      box(post, 0, 1.26, 0, 0.081, 0.81, 0.084, iron);
      box(post, -s * 0.073, 1.28, 0, 0.013, 0.685, 0.098, ink);
      box(post, s * 0.045, 1.29, 0.095, 0.019, 0.57, 0.015, enamel);
      box(post, 0, 0.508, 0, 0.134, 0.07, 0.165, steel);
      box(post, 0, 0.735, 0.006, 0.107, 0.165, 0.12, enamel);
      stripes(post, 0, 0.72, 0.13, 3, 0.046, 0.055, orange);
      lamp(post, 0, 0.507, 0.172, 0.071, 0.011, amber);
      box(post, 0, 1.927, 0, 0.104, 0.135, 0.118, enamel);
      box(post, 0, 1.892, 0, 0.109, 0.019, 0.125, copper);
      for (let i = 0; i < 5; i++)
         face(post, 0, 2.027, 0.1 + 0.018 * i, 0.134 - i * 0.023, 0.019, [ink, copper, iron, edge, ink][i]);
      for (const y of [0.607, 0.848, 1.09, 1.7, 1.818]) face(post, 0.053 * s, y, 0.13, 0.009, 0.006, ink);
      for (let i = 0; i < 3; i++) status.push(lamp(post, 0, 1.01 + 0.078 * i, 0.101, 0.029, 0.015, steel));
      open.push(lamp(portal, s * 0.288, 1.887, 0.146, 0.085, 0.013, steel));
   }
   box(portal, 0, 2, 0, 0.608, 0.116, 0.131, iron);
   box(portal, 0, 2.022, 0.139, 0.531, 0.055, 0.022, enamel);
   box(portal, 0, 1.936, 0.14, 0.517, 0.011, 0.008, ink);
   const door = portal.add();
   const sill = portal.add();
   box(sill, 0, 0.032, 0, 0.53, 0.032, 0.074, ink);
   stripes(sill, 0, 0.032, 0.076, 13, 0.079, 0.027, [1.56, 0.56, 0.013]);
   for (let i = 0; i < 8; i++) {
      box(door, 0, 0.115 + 0.153 * i, 0, 0.527, 0.075, 0.052, i % 2 ? iron : steel);
      box(door, 0, 0.049 + 0.153 * i, 0.058, 0.526, 0.007, 0.007, edge);
   }

   // The shutter retracts into the header.
   const controls = root.add().move(0.887, 1.32, 0.59);
   box(controls, 0.016, 0, 0, 0.044, 0.235, 0.081, steel);
   box(controls, -0.031, 0.032, 0, 0.014, 0.194, 0.05, ink);
   const grip = root.add();
   part(grip, 'tubeX', [0.064, 0, 0], [0.108, 0.028, 0.028], orange);
   part(grip, 'tubeX', [0.132, 0, 0], [0.022, 0.048, 0.048], copper);
   part(grip, 'tubeX', [-0.041, 0, 0], [0.009, 0.034, 0.034], edge);
   const guide = root.add('ringY').color([2, 2, 2]).dull();
   const sensors = [];
   for (let i = 0; i < 2; i++) {
      const x = 0.92 + i * 0.3;
      sensors.push(box(root, x, 0.585, 0, 0.018, 0.001, 0.52, gold));
      for (const s of [-1, 1]) {
         box(root, x, 0.534, s * 0.48, 0.049, 0.093, 0.046, iron);
         sensors.push(box(root, x, 0.611, s * 0.48, 0.051, 0.013, 0.047, gold));
      }
   }
   const stop = root.add(),
      lines = [];
   for (const s of [-1, 1]) {
      const frame = stop.add().move(0, 0.8, s * 0.32);
      lines.push(frame);
      for (const h of [-1, 1]) {
         box(frame.add().turnZ((h * pi) / 4), 0, 0.016, 0, 0.106, 0.018, 0.009, red);
         for (let i = 0; i < 7; i++) box(frame, 0.07 * i - 0.038, h * 0.165, 0, 0.023, 0.006, 0.004, gold);
      }
      box(frame, -0.06, 0, 0, 0.006, 0.167, 0.005, gold);
   }
   return (w, aim, g) => {
      const bottom = 0.59 + 1.09 * w.lift;
      sill.identity().move(0, bottom, 0);
      door
         .identity()
         .move(0, bottom + 0.035, 0)
         .scale(1, (1.94 - bottom) / 1.27, 1);
      grip.identity().move(0.7, 1.26 + 0.2 * w.travel, 0.59);
      guide
         .identity()
         .move(0.7, 1.26 + 0.2 * w.travel, 0.59)
         .scale((aim && nearHandle(w.claw) && !w.closed) || g.rebind ? 0.088 : 0);
      for (const light of open) light(w.open ? mint : w.fault ? red : amber);
      status.forEach((light, i) => light([w.open, w.entered != null, w.cleared][i % 3] ? mint : steel));
      sensors.forEach((s, i) => s.color((i < 3 ? w.entered != null : w.cleared) ? mint : w.fault ? red : gold));
      stop
         .identity()
         .move(w.x - 0.36, 0, 0)
         .scale(w.shortBy ? 1 : 0);
      for (let i = 0; i < 2; i++)
         lines[i]
            .identity()
            .move(0, 0.8, i ? 0.32 : -0.32)
            .scale(i === (g.role === 'A' ? 0 : 1) ? 1 : 0);
   };
}
export function buildGate(root) {
   const cabin = hall(root),
      lights = rail(root, false),
      car = rover(root, true),
      arm = robot(root, 2),
      door = shutter(root);
   const bar = root.add().setMatrix(station('A')).move(0.235, 1.026, -0.729);
   const meter = [];
   for (let i = 0; i < 12; i++) meter.push(box(bar, i * 0.014 - 0.077, 0, 0, 0.005, 0.006, 0.012, steel));
   const practice = label(root, 'PRACTICE', 0, 0, 0, 0.074, cyan);
   return (w, frozen, role, guide, g) => {
      const rehearsal = g.stage === 'gate';
      const view = rehearsal ? { ...w, practiceX: 0.47 + Math.max(0, (w.tick % 180) - 15) * 0.008 } : w;
      practice
         .identity()
         .move(0.12, 0.78, 0.33)
         .scale(rehearsal ? 0.32 : 0);
      cabin(w);
      lights(w);
      car(view, frozen, role);
      arm(view, false);
      door(w, guide, g);
      let remaining = 0;
      if (w.open && g.role === 'A') {
         while (remaining < 240 && g.B[w.tick + remaining] && !g.B[w.tick + remaining].actions.includes('release'))
            remaining++;
      }
      for (let i = 0; i < 12; i++) meter[i].color(w.open && i * 20 < remaining ? mint : steel);
   };
}
