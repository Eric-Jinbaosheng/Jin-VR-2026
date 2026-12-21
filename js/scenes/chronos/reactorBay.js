import * as cg from '../../render/core/cg.js';
import {
   box,
   part,
   face,
   disk,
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
   cyan,
} from './bay.js';
import {
   deck,
   lamp,
   pipe,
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
import { clamp, rack } from './game.js';
import { beacon, offset } from './reactor.js';

const age = (w) => w.tick - (w.power ?? 1e9);
const tau = 2 * pi;
const circle = (p, r, z, c) => part(p, 'ringZ', [0, 0, z], [r, r, 1], c);
function gallery(root) {
   deck(root);
   box(root, -4.39, 2, 0, 0.03, 2, 4, iron);
   box(root, 3.48, 2, 0, 0.046, 2, 4, ink);
   const lamps = [];
   for (const s of [-1, 1]) {
      const p = root
         .add()
         .move(0, 0, -s * 3)
         .turnY(s > 0 ? 0 : pi);
      box(p, 0, 1.94, -0.2, 4.4, 2.06, 0.16, hull);
      for (let i = 0; i < 7; i++) {
         const x = s * (-3.16 + 1.08 * i);
         box(p, x, 1.27, 0, 0.53, 0.791, 0.03, iron);
         box(p, x, 1.141, 0.036, 0.435, 0.518, 0.016, hull);
         for (let j = 0; j < 4; j++) box(p, x, 0.68 + j * 0.043, 0.053, 0.291, 0.012, 0.006, ink);
         lamps.push(lamp(p, x, 1.751, 0.057, 0.16, 0.023, amber));
         lamps.push(lamp(p, x, 0.515, 0.061, 0.146, 0.016, amber));
         box(p, x, 2.123, 0.19, 0.532, 0.077, 0.38, steel);
         box(p, x, 2.17, 0.545, 0.537, 0.095, 0.049, iron);
         box(p, x, 2.15, 0.601, 0.273, 0.018, 0.012, amber);
         pipe(p, [x, 2.2, 0.548], [x, 2.57, 0.548], 0.018, steel);
         const arch = p.add().move(x + 0.51, 0, 0.16);
         box(arch, 0, 1.803, 0, 0.082, 1.38, 0.087, ink);
         box(arch, 0, 1.46, 0.08, 0.056, 0.74, 0.051, edge);
         box(arch.add().move(0, 3.23, 0.539).turnX(0.93), 0, 0, 0, 0.072, 0.681, 0.089, iron);
         box(arch, 0, 3.646, 1.968, 0.075, 0.103, 1.05, steel);
         box(arch, 0, 3.533, 1.71, 0.035, 0.009, 0.201, amber);
      }
      for (const h of [2.35, 2.57]) pipe(p, [-3.7, h, 0.548], [3.7, h, 0.548], 0.017, h > 2.5 ? copper : steel);
      for (const x of [-1.76, 1.35]) {
         pipe(p, [x * s, 0.43, 0.363], [x * s, 3.7, 0.363], 0.104, copper);
         for (let j = 0; j < 5; j++) disk(p, x * s, 0.66 + j * 0.684, 0.363, 0.12, 0.04, iron);
         pipe(p, [x * s, 1.09, 0.363], [x * s, 1.09, 0.81], 0.046, copper);
         pipe(p, [x * s, 1.09, 0.81], [x * s, 0.435, 0.81], 0.046, copper);
      }
      if (s === 1) {
         const plaque = p.add().move(0.284, 1.847, 0.28).turnY(-0.67);
         box(plaque, 0, 0, 0, 0.407, 0.157, 0.019, iron);
         label(plaque, 'BAY 03', 0, 0.036, 0.024, 0.104, enamel);
         stripes(plaque, 0, -0.081, 0.028, 3, 0.079, 0.034, copper);
      }
      for (let j = 0; j < 5; j++) {
         const x = -2.42 + j * 1.16;
         box(p, x, 0.462, 1.32, 0.466, 0.029, 0.043, iron);
         lamps.push(lamp(p, x, 0.466, 1.365, 0.091, 0.009, amber));
         pipe(p, [x - 0.477, 0.456, 1.322], [x - 0.477, 0.718, 1.322], 0.016, steel);
      }
      pipe(p, [-2.9, 0.714, 1.32], [2.72, 0.714, 1.32], 0.015, copper);
      const back = root
         .add()
         .move(3, 0, 1.946 * s)
         .turnY(-pi / 2);
      for (let i = 0; i < 2; i++) {
         const x = s * i * 0.29;
         pipe(back, [x, 0.437, 0], [x, 3.72, 0], 0.097, copper);
         for (let j = 0; j < 5; j++) disk(back, x, 0.62 + 0.58 * j, 0, 0.113, 0.041, iron);
         pipe(back, [x, 1.15 + i * 0.64, 0], [-s * 0.84, 1.15 + i * 0.64, 0], 0.072, copper);
      }
      pipe(back, [-s * 1.83, 0.836, 0.39], [s * 0.8, 0.836, 0.39], 0.018, copper);
      for (let i = 0; i < 7; i++)
         pipe(back, [s * (0.76 - 0.41 * i), 0.44, 0.39], [s * (0.76 - 0.41 * i), 0.834, 0.39], 0.014, steel);
   }
   return (w) => lamps.forEach((l, i) => l(age(w) > 67 + (i % 14) * 3 ? ice : amber));
}

function core(root) {
   const p = root
      .add()
      .move(3.05, 2.2, 0)
      .turnY(-pi / 2);
   const sectors = [],
      iris = p.add();
   for (const [i, r] of [1.59, 1.51, 1.44, 1.13, 0.97, 0.88, 0.62, 0.54, 0.44, 0.34].entries())
      face(p, 0, 0, -0.17 + 0.027 * i, r, 0.046, [ink, iron, ink, steel, hull, ink, iron, hull, steel, ink][i]);
   for (const r of [1.493, 1.085, 0.893, 0.538, 0.33]) circle(p, r, 0.115, steel);
   for (let i = 0; i < 12; i++) {
      const slot = p.add().turnZ((-i * pi) / 6);
      const panels = [];
      for (const [r, span, width] of [
         [1.288, 0.303, 0.118],
         [0.75, 0.17, 0.09],
         [0.435, 0.092, 0.045],
      ]) {
         box(slot, 0, r, 0.065, span + 0.018, width + 0.022, 0.047, hull);
         const pad = box(slot, 0, r, 0.118, span, width, 0.019, iron);
         const trim = box(slot, 0, r - width + 0.015, 0.14, span, 0.012, 0.008, steel);
         panels.push({ pad, trim });
      }
      sectors.push(panels);
      for (let j = -1; j <= 1; j++) box(slot, 0.138 * j, 1.283, 0.14, 0.006, 0.096, 0.004, [0.036, 0.053, 0.073]);
      box(slot, 0, 1.468, 0.077, 0.057, 0.04, 0.072, copper);
      face(slot, 0, 1.467, 0.154, 0.018, 0.01, ink);
      const blade = iris.add().turnZ((-i * pi) / 6);
      box(blade.add().move(0, 0.224, 0.141).turnZ(0.52), 0, 0, 0, 0.046, 0.09, 0.014, steel);
   }
   const lens = face(p, 0, 0, 0.15, 0.163, 0.012, ink);
   const plasma = circle(p, 0.213, 0.161, iron);
   const glow = face(p, 0, 0, 0.166, 0.268, 0.008, ice).opacity(0);
   return (w) => {
      const t = age(w);
      sectors.forEach((row, i) =>
         row.forEach(({ pad, trim }, j) => {
            const lit = t >= 26 + 3 * i + 19 * j;
            const preview = j === 0 && w.grounded && i < (w.seat != null ? 6 : w.pick != null ? 3 : 1);
            pad.color(
               lit ? (j === 1 ? [0.14, 0.57, 0.82] : [0.074, 0.37, 0.55]) : preview ? [1.54, 0.434, 0.075] : iron
            );
            trim.color(lit ? ice : preview ? gold : steel);
         })
      );
      iris.identity().turnZ(clamp((t - 69) / 37, 0, 1) * 0.86);
      lens.color(t >= 98 ? ice : ink);
      plasma.color(t >= 74 ? mint : steel);
      glow.opacity(t >= 98 ? 0.18 : 0);
   };
}

function socket(root) {
   const seat = root.add().move(rack);
   disk(seat, 0, -0.311, 0, 0.174, 0.211, iron);
   disk(seat, 0, -0.467, 0, 0.268, 0.067, dark);
   disk(seat, 0, -0.117, 0, 0.227, 0.058, steel);
   disk(seat, 0, -0.044, 0, 0.203, 0.041, dark);
   disk(seat, 0, -0.017, 0, 0.086, 0.019, ink);
   // A second, front-facing indicator repeats the mechanical lock progress
   // for the pilot at the far end of the track.
   const gauge = seat
      .add()
      .move(-0.218, -0.195, 0)
      .turnY(-pi / 2);
   face(gauge, 0, 0, 0, 0.178, 0.03, steel);
   face(gauge, 0, 0, 0.032, 0.155, 0.01, ink);
   face(gauge, 0, 0, 0.046, 0.077, 0.01, iron);
   const dial = [];
   for (let i = 0; i < 12; i++)
      dial.push(box(gauge.add().turnZ((-tau * i) / 12), 0, 0.118, 0.046, 0.023, 0.021, 0.008, steel));
   const rim = part(seat, 'ringY', [0, 0.009, 0], [0.108, 0.53, 0.108], amber);
   const locks = [],
      contacts = [],
      cable = [],
      power = [];
   for (let i = 0; i < 12; i++) {
      const part = seat.add().turnY((tau * i) / 12);
      box(part, 0, -0.242, 0.166, 0.034, 0.109, 0.022, steel);
      box(part, 0, -0.23, 0.19, 0.01, 0.064, 0.003, copper);
      const jaw = part.add();
      box(jaw, 0, 0, 0, 0.03, 0.029, 0.034, edge);
      locks.push({ jaw, light: box(jaw, 0, 0.015, 0, 0.03, 0.013, 0.036, amber) });
   }
   for (const side of [-1, 1]) {
      const shoe = root.add();
      box(shoe, 0, 0, 0, 0.143, 0.041, 0.047, steel);
      const light = box(shoe, 0, 0.038, 0, 0.104, 0.009, 0.05, mint);
      contacts.push({ shoe, side, light });
      const wire = root.add().move(0, 0.466, 0.406 * side);
      box(wire, 0, 0, 0, 0.109, 0.032, 0.061, ink);
      for (let j = 0; j < 8; j++) cable.push(box(wire, 0.098 * j, 0, 0.077 * side, 0.043, 0.011, 0.023, steel));
   }
   for (let i = 0; i < 13; i++) {
      const p = root.add().move(0.84 + i * 0.151, 0.492, -0.48);
      pipe(p, [-0.08, 0, 0], [0.08, 0, 0], 0.047, copper);
      power.push(box(p, 0, 0.042, 0, 0.062, 0.01, 0.018, steel));
   }
   const groundRing = part(root, 'ringY', [0, 0.588, 0], [0.163, 0.54, 0.163], steel);
   const timer = station('A');
   const dots = [];
   for (let i = 0; i < 12; i++)
      dots.push(
         box(
            root
               .add()
               .setMatrix(timer)
               .move(0.463, 1.015, -0.56)
               .turnY((i * pi) / 6),
            0,
            0,
            0.07,
            0.014,
            0.004,
            0.008,
            steel
         )
      );
   return (w) => {
      const t = age(w);
      for (const { shoe, side, light } of contacts) {
         shoe.identity().move(0, w.grounded ? 0.634 : 0.524, side * (w.grounded ? 0.27 : 0.352));
         light.color(w.grounded ? mint : steel);
      }
      dots.forEach((dot, i) => dot.color(w.grounded && w.tick - w.dock >= 45 * i ? mint : steel));
      groundRing.color(w.grounded ? mint : steel);
      cable.forEach((c, i) => c.color(t > i % 8 ? ice : w.grounded ? mint : steel));
      power.forEach((c, i) => c.color(t >= 8 + i * 1.5 ? ice : steel));
      const count = w.power != null ? 12 : w.seat != null ? clamp(Math.floor((w.tick - w.seat) / 5), 0, 11) : 0;
      for (let i = 0; i < 12; i++) {
         const { jaw, light } = locks[i];
         dial[i].color(i < count ? mint : i === count && w.fault ? red : w.seat != null ? ink : steel);
         jaw.identity().move(0, i < count ? 0.036 : 0.002, i < count ? 0.108 : 0.159);
         light.color(i < count ? mint : w.fault && w.seat != null ? ink : amber);
      }
      const { horizontal, height } = offset(w.claw);
      rim.color(w.seat != null || (w.owner === 'GRIPPER' && horizontal <= 0.045 && height <= 0.035) ? mint : gold);
   };
}

function drone(root) {
   const body = root.add(),
      rotors = [];
   box(body, 0, 0, 0, 0.087, 0.04, 0.086, enamel);
   box(body, 0, -0.035, 0, 0.08, 0.021, 0.078, iron);
   for (const side of [-1, 1])
      for (const end of [-1, 1]) {
         const mount = body.add().move(0.129 * side, 0.03 - 0.053 * side, (0.154 - 0.023 * side) * end);
         pipe(mount, [0, 0, 0], [-0.085 * side, -0.03 + 0.053 * side, -0.112 * end], 0.017, steel);
         disk(mount, 0, 0, 0, 0.089, 0.016, white);
         disk(mount, 0, 0.001, 0, 0.081, 0.017, ink);
         disk(mount, 0, -0.018, 0, 0.031, 0.008, copper);
         const rotor = mount.add();
         rotors.push(rotor);
         box(rotor, 0, 0.019, 0, 0.075, 0.003, 0.012, edge);
         box(rotor, 0, -0.02, 0, 0.012, 0.002, 0.077, edge);
         disk(mount, 0, 0, 0, 0.016, 0.028, amber);
      }
   part(body, 'tubeX', [-0.072, -0.036, 0], [0.036, 0.047, 0.047], ink);
   const lens = part(body, 'tubeX', [-0.109, -0.036, 0], [0.006, 0.033, 0.033], edge);
   for (const s of [-1, 1]) {
      box(
         body
            .add()
            .move(-0.085, 0.005, 0.057 * s)
            .turnX(-0.3 * s),
         0,
         0,
         0,
         0.014,
         0.029,
         0.024,
         white
      );
      box(body, -0.103, 0.007, 0.055 * s, 0.005, 0.006, 0.019, amber);
   }
   const beam = root.add('tubeZ').color(mint).dull();
   const cone = root.add('coneZ').color(mint).dull().opacity(0.27);
   const marker = root.add(),
      target = root.add();
   const halo = circle(marker, 0.142, 0, white);
   const arc = [];
   for (let i = 0; i < 16; i++)
      arc.push(box(marker.add().turnZ((i * pi) / 8), 0, 0.142, 0, 0.018, 0.007, 0.003, white));
   const projected = circle(target, 0.095, 0.027, white);
   const housing = face(target, 0, 0, 0, 0.067, 0.021, iron);
   circle(target, 0.066, 0.019, edge);
   const dot = face(target, 0, 0, 0.023, 0.034, 0.01, ice);
   const broken = marker.add();
   for (const s of [-1, 1])
      box(
         broken
            .add()
            .move(0.122 * s, -0.113, 0)
            .turnZ((s * pi) / 4),
         0,
         0,
         0,
         0.012,
         0.043,
         0.01,
         gold
      );
   const arrow = marker.add();
   box(arrow, 0, 0.153, 0, 0.01, 0.036, 0.008, gold);
   for (const s of [-1, 1])
      box(
         arrow
            .add()
            .move(0.015 * s, 0.177, 0)
            .turnZ(0.76 * s),
         0,
         0,
         0,
         0.009,
         0.028,
         0.007,
         gold
      );
   const trail = [];
   for (let i = 0; i < 11; i++) trail.push(root.add('sphere6').color(cyan).dull().opacity(0.6));
   const rail = root.add().move(0.77, 0, 0.52);
   // The receiver moves along its own rail, parallel to the flight plane.
   for (let j = 0; j < 12; j++) {
      const a = beacon(j / 12),
         b = beacon((j + 1) / 12);
      pipe(rail, [0, a[1] - 0.235, a[2]], [0, b[1] - 0.235, b[2]], 0.012, steel);
   }
   for (const s of [-1, 1]) pipe(rail, [0, 1.946, 0.4 * s], [0, 3.82, 0.4 * s], 0.007, iron);
   return (w, g) => {
      const [, y, z] = w.drone,
         [, ty, tz] = w.target;
      const error = Math.hypot(y - ty, z - tz);
      const lost = w.fault === 'LINK_LOST' || w.fault === 'NEED_LINK';
      const on = w.beamHeld && !lost && age(w) < 12;
      const good = on && error <= 0.1 + 1e-9;
      const color = good ? mint : on || lost ? gold : edge;
      body.identity().move(w.drone);
      rotors.forEach((r, i) => r.identity().turnY((i % 2 ? 1 : -1) * w.tick * 0.21));
      lens.color(color);
      const from = [-0.514, y - 0.04, z],
         to = [0.714, y - 0.235, z + 0.52];
      beam
         .identity()
         .link(from, to, 0.011)
         .scale(on ? 1 : 0)
         .color(color);
      cone
         .identity()
         .move(cg.mix(from, to, 0.5))
         .aimZ(cg.subtract(from, to))
         .scale(0.079, 0.079, cg.distance(from, to) / 2)
         .scale(on ? 1 : 0)
         .color(color);
      target
         .identity()
         .move(0.73, ty - 0.235, tz + 0.52)
         .turnY(-pi / 2);
      projected.color(color);
      housing.color(good ? dark : steel);
      dot.color(good ? mint : lost ? red : steel);
      marker
         .identity()
         .move(-0.402, ty, tz)
         .turnY(-pi / 2)
         .scale(w.power == null ? 1 : 0);
      halo
         .identity()
         .scale(lost ? 0 : 0.142)
         .color(good && w.armed ? mint : [2, 2, 2]);
      for (let i = 0; i < 16; i++)
         arc[i].color(
            lost ? (i % 4 === 0 ? ink : gold) : good && (w.armed || (w.streak * 16) / 30 >= i) ? mint : edge
         );

      broken.identity().scale(lost && error <= 0.1 ? 1 : 0);
      arrow
         .identity()
         .turnZ(error > 0.005 ? Math.atan2(z - tz, ty - y) : pi)
         .scale(error > 0.1 && w.power == null ? 1 : 0);
      const path = g.failed?.C;
      for (let i = 0; i < trail.length; i++) {
         const old = path?.[w.tick + (i - 3) * 6];
         trail[i]
            .identity()
            .move(old?.drone || w.drone)
            .scale(
               old && g.role === 'C' && (g.rebind || g.mode === 'PAUSED' || (g.edits > 0 && w.power == null))
                  ? 0.009
                  : 0
            );
      }
   };
}
export function buildReactor(root) {
   const room = gallery(root),
      ring = core(root),
      lights = rail(root, false),
      car = rover(root, true),
      arm = robot(root, 3),
      seat = socket(root),
      fly = drone(root);
   return (w, frozen, role, guide, g) => {
      room(w);
      ring(w);
      lights(w);
      car(w, frozen, role);
      arm(w, guide);
      seat(w);
      fly(w, g);
   };
}
