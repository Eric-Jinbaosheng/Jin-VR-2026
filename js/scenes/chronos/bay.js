// Same Clay building blocks as shapes.js and jointed.js. Scale values are half sizes.
import * as cg from '../../render/core/cg.js';
import { cellPosition } from './game.js';

export const pi = Math.PI;
export const dark = [0.015, 0.027, 0.05],
   steel = [0.14, 0.21, 0.29],
   white = [0.84, 0.9, 0.94];
export const orange = [1, 0.29, 0.045],
   gold = [3, 1.05, 0.1],
   cyan = [0.09, 2, 3],
   green = [0.1, 2.8, 0.86];
const gray = [0.36, 0.46, 0.56],
   blue = [0.035, 0.075, 0.13],
   black = [0.006, 0.01, 0.017];
export const eye = { C: [-3.5, 1.55, 0], A: [-0.62, 1.55, -1.63], B: [-0.57, 1.55, 1.6] };
export const yaw = { C: -pi / 2, A: Math.atan2(-0.62, -1.63), B: Math.atan2(-0.51, 1.6) };
export const station = (role) =>
   cg.mMultiply(cg.mTranslate(eye[role][0], 0, eye[role][2]), cg.mRotateY(yaw[role]));

export function part(parent, shape, pos, size, color) {
   return parent
      .add(shape)
      .move(pos)
      .scale(...size)
      .color(color)
      .dull();
}
export const box = (p, x, y, z, w, h, d, c) => part(p, 'cube', [x, y, z], [w, h, d], c);
export const disk = (p, x, y, z, r, h, c) => part(p, 'tubeY', [x, y, z], [r, h, r], c);
export const face = (p, x, y, z, r, h, c) => part(p, 'tubeZ', [x, y, z], [r, r, h], c);
export function label(p, text, x, y, z, s, c) {
   const node = p
      .add()
      .textBox(text, 0.15)
      .move(x, y, z)
      .scale(s * 5)
      .color(c)
      .dull();
   node.child(0).scale(1, 1, 0.001);
   return node;
}

function room(root) {
   const strips = [];
   // A window on the left of B, on the right of A.
   root.txtrSrc(1, 'media/textures/moon_diffuse.jpg');
   box(root, -13, 2, 0, 0.05, 14, 15, black);
   box(root, 4, 2, 0, 0.05, 2, 3, blue);
   box(root, 0, 4, 0, 4, 0.04, 3, blue);
   box(root, 0, -0.04, 0, 4, 0.04, 3, dark);
   for (let x = -3.5; x < 4; x++) for (let z = -2.5; z < 3; z++) box(root, x, 0, z, 0.492, 0.008, 0.49, steel);
   for (let s of [-1, 1]) {
      box(root, 0, 0.012, s * 0.67, 3.4, 0.005, 0.012, orange);
      root
         .add('sphere')
         .move(-7, -3.98, s * 8.5)
         .scale(6.65)
         .color(0.19, 0.73, 2.2)
         .dull()
         .txtr(1);
      box(root, 0, 2, s * 12, 14, 14, 0.04, black);
      for (let j = 0; j < 42; j++)
         part(
            root,
            'sphere6',
            [-3 - ((j * 7) % 17) * 0.35, 1 + ((j * 13) % 37) * 0.113, 9 * s],
            [0.012, 0.012, 0.012],
            white
         );
      const wall = root
         .add()
         .move(0, 0, -s * 3)
         .turnY(s === 1 ? 0 : pi);
      box(wall, 1.34 * s, 2, 0, 2.66, 2, 0.08, dark);
      for (let i = 0; i < 4; i++) {
         const x = s * (-0.63 + 1.29 * i);
         box(wall, x, 2, 0.08, 0.61, 1.98, 0.055, blue);
         box(wall, x, 1.87, 0.14, 0.53, 1.14, 0.025, [0.062, 0.11, 0.17]);
         box(wall, x + 0.6 * s, 2, 0.16, 0.048, 2, 0.09, steel);
         box(wall, x + 0.6 * s, 2.2, 0.26, 0.014, 0.64, 0.01, cyan);
         strips.push(box(wall, x, 2.96, 0.17, 0.385, 0.027, 0.02, white));
         for (let j = 0; j < 5; j++) box(wall, x, 1.1 + 0.06 * j, 0.18, 0.31, 0.013, 0.01, dark);
      }
      label(wall, s === 1 ? 'A' : 'B', -0.63 * s, 2.3, 0.19, 0.32, white);
      label(wall, 'BAY 01', 0.66 * s, 2.25, 0.19, 0.146, white);
      strips.push(box(wall, 0.66 * s, 2.04, 0.2, 0.39, 0.014, 0.01, orange));
      for (const y of [0.36, 3.55]) {
         box(wall, -2.65 * s, y, 0, 1.37, 0.48, 0.1, steel);
         box(root, -4, y, 0, 0.12, 0.48, 3, steel);
      }
      for (const y of [0.83, 3.07]) {
         box(wall, -2.65 * s, y, 0.13, 1.37, 0.075, 0.07, dark);
         box(wall, -2.65 * s, y, 0.21, 1.37, 0.013, 0.01, cyan);
         box(root, -3.85, y, 0, 0.04, 0.04, 3, white);
      }
      for (const x of [-3.92, -2.91, -1.35]) box(wall, x * s, 1.94, 0.14, 0.063, 1.18, 0.07, steel);
      strips.push(box(wall, 0, 0.54, 0.23, 4, 0.028, 0.04, orange));
      box(root, 0, 3.87, 1.8 * s, 4, 0.12, 0.065, steel);
      strips.push(box(root, 0, 3.74, 1.8 * s, 3.76, 0.01, 0.047, orange));
   }
   // Turn on each strip after the car arrives at the receiver.
   return (w) => {
      const age = w.delivered === undefined ? 0 : w.tick - w.delivered;
      for (let i = 0; i < strips.length; i++)
         strips[i].color(age >= 140 + 16 * i ? cyan : i % 7 < 4 ? white : orange);
   };
}

export function rail(root, portEnabled = true) {
   box(root, 0, 0.435, 0, 2.77, 0.105, 0.34, dark);
   box(root, 0, 0.542, 0, 2.77, 0.016, 0.36, gray);
   for (let x = -2.4; x < 2.5; x += 0.6) box(root, x, 0.2, 0, 0.083, 0.2, 0.23, steel);
   const lights = [];
   for (const s of [-1, 1]) {
      box(root, 0, 0.562, s * 0.24, 2.76, 0.018, 0.067, black);
      box(root, 0, 0.578, s * 0.24, 2.76, 0.003, 0.034, gray);
      box(root, 0, 0.512, s * 0.36, 2.76, 0.009, 0.008, orange);
      for (let i = 0; i < 14; i++)
         lights.push(box(root, 2.47 - i * 0.38, 0.46, s * 0.346, 0.149, 0.01, 0.01, steel));
   }
   if (!portEnabled)
      return (w) => {
         for (let i = 0; i < lights.length; i++)
            lights[i].color(Math.abs(w.x - 2.47 + (i % 14) * 0.38) < 0.39 ? cyan : steel);
      };
   const port = root
      .add()
      .move(2.62, 1.3, 0)
      .turnY(-pi / 2);
   box(port, 0, 0, -0.61, 0.91, 1.3, 0.48, steel);
   face(port, 0, 0, 0, 0.77, 0.15, black);
   face(port, 0, 0, 0.15, 0.72, 0.017, gray);
   face(port, 0, 0, 0.17, 0.67, 0.018, dark);
   face(port, 0, 0, 0.19, 0.48, 0.012, steel);
   face(port, 0, 0, 0.21, 0.36, 0.012, black);
   label(port, '01', 0, 0, 0.24, 0.16, gray);
   const ring = [];
   for (let i = 0; i < 12; i++) {
      const slot = port.add().turnZ((i * pi) / 6);
      box(slot, 0, 0.574, 0.201, 0.134, 0.047, 0.02, blue);
      ring.push(box(slot, 0, 0.574, 0.225, 0.11, 0.023, 0.008, steel));
   }
   return (w) => {
      const age = w.tick - (w.delivered ?? 1e6);
      for (let i = 0; i < 12; i++) ring[i].color(age >= i * 9 || (w.owner === 'ROVER' && i < 2) ? green : steel);
      for (let i = 0; i < lights.length; i++) {
         const n = i % 14;
         lights[i].color(age >= n * 10 ? gold : Math.abs(w.x - 2.47 + n * 0.38) < 0.39 ? cyan : steel);
      }
   };
}

export function rover(root, detailed = false) {
   const car = root.add(),
      wheels = [];
   box(car, 0, -0.017, 0, 0.377, 0.002, 0.185, dark).opacity(0.55);
   box(car, 0, 0.139, 0, 0.371, 0.072, 0.219, black);
   box(car, 0, 0.217, 0, 0.4, 0.027, 0.238, steel);
   box(car, 0, 0.269, 0, 0.392, 0.055, 0.245, white);
   box(car, 0, 0.326, 0, 0.375, 0.009, 0.232, dark);
   box(car, 0, 0.342, 0, 0.362, 0.008, 0.224, white);
   for (const side of [-1, 1]) {
      const f = car.add().turnY(side > 0 ? 0 : pi);
      box(f, 0, 0.235, 0.25, 0.147, 0.073, 0.012, white);
      box(f, 0, 0.235, 0.265, 0.132, 0.056, 0.006, dark);
      for (let j = -1; j <= 1; j++)
         f.add('cube')
            .move(0.07 * j, 0.235, 0.274)
            .turnZ(-0.52)
            .scale(0.021, 0.045, 0.004)
            .color(orange)
            .dull();
      for (const s of [-1, 1]) {
         const wheel = f.add().move(0.256 * s, 0.105, 0.224);
         box(f, 0.256 * s, 0.003, 0.24, 0.095, 0.001, 0.058, black);
         const spin = wheel.add();
         wheels.push({ spin, side });
         face(spin, 0, 0, 0, 0.105, 0.055, black);
         face(spin, 0, 0, 0.057, 0.078, 0.008, steel);
         face(spin, 0, 0, 0.066, 0.055, 0.007, gray);
         face(spin, 0, 0, 0.074, 0.036, 0.006, dark);
         face(spin, 0, 0, 0.082, 0.018, 0.004, orange);
         box(spin, 0, 0.057, 0.075, 0.006, 0.013, 0.004, white);
         box(f, 0.303 * s, 0.27, 0.249, 0.057, 0.023, 0.008, steel);
         box(f, 0.303 * s, 0.27, 0.258, 0.032, 0.012, 0.003, [2, 2, 1.4]);
         for (let k = 0; k < 4; k++) box(f, 0.25 * s, 0.354, 0.04 * k, 0.04, 0.005, 0.007, steel);
      }
   }
   disk(car, 0, 0.36, 0, 0.165, 0.014, steel);
   const lock = disk(car, 0, 0.379, 0, 0.135, 0.009, cyan);
   disk(car, 0, 0.385, 0, 0.104, 0.006, black);
   const tabs = [];
   for (let i = 0; i < 4; i++)
      tabs.push(
         car
            .add()
            .turnY((i * pi) / 2 + pi / 4)
            .add('cube')
      );
   if (detailed) {
      for (const s of [-1, 1]) {
         const front = car.add().turnY((s * pi) / 2);
         box(front, 0, 0.21, 0.398, 0.184, 0.055, 0.012, dark);
         box(front, 0, 0.142, 0.38, 0.142, 0.028, 0.018, steel);
         for (let i = -2; i <= 2; i++) box(front, i * 0.033, 0.205, 0.412, 0.011, 0.019, 0.004, black);
         for (const j of [-1, 1]) {
            box(front, j * 0.162, 0.253, 0.4, 0.048, 0.025, 0.008, steel);
            box(front, j * 0.162, 0.254, 0.41, 0.04, 0.012, 0.006, [4, 2, 0.6]);
            box(front, j * 0.16, 0.31, 0.39, 0.05, 0.01, 0.005, orange);
         }
      }
      for (const { spin } of wheels) {
         for (let i = 0; i < 6; i++)
            face(spin, 0.042 * Math.cos((i * pi) / 3), 0.042 * Math.sin((i * pi) / 3), 0.081, 0.006, 0.003, black);
      }
   }
   const ghost = root.add();
   for (let s of [-1, 1]) {
      box(ghost, 0, 0.903, s * 0.235, 0.39, 0.003, 0.003, cyan);
      box(ghost, 0, 0.764, s * 0.235, 0.39, 0.003, 0.003, cyan);
      box(ghost, s * 0.39, 0.903, 0, 0.003, 0.003, 0.235, cyan);
      for (let j of [-1, 1]) {
         box(ghost, s * 0.39, 0.833, j * 0.235, 0.003, 0.071, 0.003, cyan);
         part(ghost, 'ringZ', [0.256 * s, 0.685, 0.261 * j], [0.105, 0.105, 0.16], cyan);
      }
   }
   part(ghost, 'ringY', [0, 0.969, 0], [0.137, 0.16, 0.137], cyan);
   const cross = root.add();
   for (let s of [-1, 1])
      cross
         .add('cube')
         .turnZ((s * pi) / 4)
         .scale(0.065, 0.012, 0.01)
         .color(3, 0.08, 0.03)
         .dull();
   return (w, freeze, role) => {
      car.identity().move(w.x, 0.58, 0);
      for (let wheel of wheels) wheel.spin.identity().turnZ((-wheel.side * w.x) / 0.105);
      const loaded = w.owner === 'ROVER';
      lock.color(loaded ? green : cyan);
      for (let tab of tabs)
         tab.identity()
            .move(0, 0.404, loaded ? 0.092 : 0.139)
            .scale(0.03, 0.016, 0.021)
            .color(loaded ? green : orange)
            .dull();
      ghost
         .identity()
         .move(w.practiceX ?? 0, 0, 0)
         .scale(w.practiceX != null || (freeze && w.late !== undefined && w.x > 0.36) ? 1 : 0);
      if (detailed)
         car.identity()
            .move(w.x, 0.58, 0)
            .scale(w.practiceX != null ? 0 : 1);
      cross
         .identity()
         .move(0, 0.724, role === 'B' ? 0.31 : -0.31)
         .scale(freeze && w.error && !detailed ? 1 : 0);
   };
}

export function robot(root, mission = 1) {
   const gate = mission === 2;
   const base = gate ? [-0.11, 1.1, 0.79] : mission === 3 ? [0.58, 1.1, 0.684] : [1, 1.1, 0.48];
   for (const [x, z, r] of mission !== 1
      ? [[base[0], base[2], 0.15]]
      : [
           [1, 0.49, 0.157],
           [0.66, -0.48, 0.128],
        ]) {
      disk(root, x, 0.43, z, r * 0.84, 0.43, steel);
      disk(root, x, 0.85, z, r, 0.077, white);
      disk(root, x, 0.94, z, r * 0.94, 0.03, dark);
      disk(root, x, 0.971, z, r * 0.69, 0.004, gold);
   }
   const cell = root.add();
   disk(cell, 0, 0.14, 0, 0.059, 0.11, [3, 0.6, 0.035]);
   for (let s of [-1, 1]) {
      const y = 0.14 + s * 0.118;
      disk(cell, 0, y, 0, 0.067, 0.022, steel);
      disk(cell, 0, y, 0, 0.068, 0.006, gray);
      disk(cell, 0, 0.14 + s * 0.093, 0, 0.062, 0.006, [4, 2, 0.4]);
      box(cell, 0.016, 0.14, 0.058 * s, 0.008, 0.09, 0.001, [4, 2, 0.4]);
   }
   if (mission !== 1) {
      for (let i = 0; i < 6; i++)
         box(cell.add().turnY((pi * i) / 3), 0, 0.14, 0.059, 0.003, 0.098, 0.003, [4, 1.7, 0.32]);
      disk(cell, 0, 0.14, 0, 0.082, 0.105, [3, 0.42, 0.02]).opacity(0.14);
      box(root, base[0], 0.62, base[2], 0.169, 0.178, 0.16, white);
      box(root, base[0], 0.48, base[2], 0.197, 0.054, 0.185, dark);
      for (let i = -1; i <= 1; i++)
         box(
            root
               .add()
               .move(base[0] + 0.05 * i, 0.68, base[2] - 0.162)
               .turnZ(-0.58),
            0,
            0,
            0,
            0.015,
            0.05,
            0.003,
            orange
         );
   }
   const joints = [];
   for (const r of [0.146, 0.13, 0.094]) {
      const j = root.add();
      joints.push(j);
      face(j, 0, 0, 0, r, r * 0.77, dark);
      for (const s of [-1, 1]) {
         face(j, 0, 0, r * 0.8 * s, r * 0.86, r * 0.064, orange);
         face(j, 0, 0, r * 0.88 * s, r * 0.72, r * 0.051, gray);
         face(j, 0, 0, r * 0.94 * s, r * 0.55, r * 0.043, steel);
         face(j, 0, 0, r * s, r * 0.23, r * 0.023, cyan);
      }
   }
   function link(radius) {
      const arm = root.add();
      part(arm, 'tubeZ', [0, 0, 0], [radius * 0.76, radius * 0.76, 1], dark);
      part(arm, 'tubeZ', [0, 0, 0], [radius, radius, 0.69], white);
      if (mission > 1) {
         box(arm, 0, 0, 0, radius * 0.87, radius * 0.84, 0.6, [0.72, 0.69, 0.64]);
         for (const side of [-1, 1]) {
            box(arm, side * radius * 0.88, 0, 0, 0.004, radius * 0.42, 0.44, [0.47, 0.51, 0.58]);
            face(arm, 0, 0, side * 0.55, radius * 1.04, 0.012, dark);
         }
      }
      for (const s of [-1, 1]) face(arm, 0, 0, 0.65 * s, radius * 1.01, 0.025, orange);
      return (a, b) =>
         arm
            .identity()
            .move(cg.mix(a, b, 0.5))
            .aimZ(cg.subtract(b, a))
            .scale(1, 1, cg.distance(a, b) / 2);
   }
   const upper = link(0.099),
      lower = link(0.082);
   const claw = root.add(),
      fingers = [];
   disk(claw, 0, 0.115, 0, 0.051, 0.052, steel);
   box(claw, 0, 0.068, 0, gate ? 0.095 : 0.128, 0.026, 0.053, steel);
   box(claw, 0, 0.068, 0, gate ? 0.095 : 0.128, 0.006, 0.054, orange);
   for (let s of [-1, 1]) {
      const finger = claw.add();
      fingers.push(finger);
      box(finger, 0, 0.01, 0, 0.016, 0.048, 0.04, white);
      if (gate) {
         box(finger, -0.011 * s, -0.034, 0, 0.019, 0.008, 0.038, dark);
         face(finger, 0, 0.031, 0.042, 0.012, 0.004, dark);
      }
      box(finger, -0.015 * s, 0, 0, 0.007, 0.02, 0.036, black);
   }
   const guide = root.add('ringY').color(cyan).dull();
   return (w, showGuide) => {
      const [x, y, z] = w.claw;
      const wrist = [x, y + 0.17, z];
      // A sliding elbow. The two tubes stretch between the three visible joints.
      const elbow = gate
         ? [0.025 + 0.17 * x, 1.8 + 0.21 * (y - 1.25), 0.7]
         : [0.73 + 0.28 * x, 1.65 + 0.35 * (y - 1.25), 0.31 + 0.44 * z];
      if (mission === 3) {
         elbow[0] = 0.38 + 0.29 * x;
         elbow[1] = 1.528 + 0.34 * (y - 1.225);
         elbow[2] = 0.48 + 0.26 * z;
      }
      upper(base, elbow);
      lower(elbow, wrist);
      const points = [base, elbow, wrist];
      for (let i = 0; i < 3; i++)
         joints[i]
            .identity()
            .move(points[i])
            .turnY(mission === 3 ? -1.24 : gate ? -0.25 : Math.atan2(0.48 - z, 1 - x) * -0.58);
      claw
         .identity()
         .move(w.claw)
         .turnY(mission !== 1 ? pi / 2 : 0);
      const space = gate ? (w.closed ? 0.049 : 0.085) : w.closed || w.owner === 'GRIPPER' ? 0.083 : 0.116;
      fingers[0].identity().move(-space, 0, 0);
      fingers[1].identity().move(space, 0, 0);
      cell
         .identity()
         .move(w.owner === 'SOCKET' ? [0.66, 0.97, -0.48] : cellPosition(w))
         .scale(w.practiceX != null ? 0 : 1);
      guide
         .identity()
         .move(x, 0.985, z)
         .scale(showGuide && (mission === 3 ? w.owner !== 'SOCKET' : w.owner !== 'ROVER') ? 0.084 : 0);
   };
}

export function buildBay(root) {
   const cabin = room(root),
      lights = rail(root),
      car = rover(root),
      arm = robot(root);
   return (w, freeze, role, guide) => {
      cabin(w);
      lights(w);
      car(w, freeze, role);
      arm(w, guide);
   };
}
