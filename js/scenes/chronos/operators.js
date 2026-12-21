import * as cg from '../../render/core/cg.js';
import {
   box,
   part,
   disk,
   face,
   label,
   pi,
   dark,
   white,
   steel,
   orange,
   gold,
   cyan,
   green,
   yaw,
   station,
} from './bay.js';
import { clamp } from './game.js';
import { hint, roles } from './campaign.js';

const blue = [0.025, 0.43, 0.68],
   glass = [0.007, 0.066, 0.115];
const pos = (m) => m.slice(12, 15);
const seconds = (t) => (Math.max(0, t) / 60).toFixed(1);

// Matrices below are local to the station. Live VR poses come directly from the course.
export function desktopPose(role, frame, watch = false) {
   const base = station(role);
   const pose = (x, y, z) => cg.mMultiply(base, cg.mTranslate(x, y, z));
   const head = cg.mMultiply(pose(0, 1.55, 0), cg.mRotateX(role === 'B' ? -0.28 : -0.07));
   const wave = frame.wave || 0;
   let left = pose(-0.49, 1.08, -0.5);
   if (wave > 0 && wave < 86) {
      const lift = Math.min(1, wave / 15, (86 - wave) / 15);
      left = cg.mMultiply(
         pose(-0.49 + lift * (0.14 + 0.095 * Math.sin(wave * 0.19)), 1.08 + lift * 0.5, -0.5 + 0.07 * lift),
         cg.mRotateX(1.5 * lift)
      );
   }
   let right = pose(0.287, 1.21, -0.478 - 0.16 * (frame.lever || 0));
   if (role === 'B') {
      const [x, y, z] = frame.claw || [0.6, 1.35, -0.48];
      right = pose(0.26 + 0.24 * x, 1.1 + 0.46 * (y - 1.25), -0.43 + 0.15 * z);
   }
   if (role === 'C') {
      const [, y, z] = frame.drone || [-0.4, 2.18, 0.4];
      left = pose(-0.307, 1.299, -0.613);
      right = pose(0.29 + 0.036 * (z - 0.4), 1.34 + 0.026 * (y - 2.18), -0.547);
   }
   if (watch) {
      left = pose(-0.32, 1.115, -0.575);
      right = cg.mMultiply(pose(-0.085, 1.15, -0.43), cg.mRotateY(0.83));
   }
   return { left, right, head };
}

function glove(parent, side, echo, detailed = false) {
   const hand = parent.add(),
      color = echo ? blue : dark,
      trim = echo ? cyan : orange;
   part(hand, 'cube', [0, 0, 0], [0.048, 0.026, 0.05], color);
   box(hand, 0, 0.025, 0, 0.04, 0.007, 0.036, echo ? glass : steel);
   for (let i = -1; i <= 1; i++) box(hand, i * 0.013, 0.033, 0, 0.003, 0.002, 0.013, trim);
   face(hand, 0, 0, 0.091, 0.049, 0.058, color);
   face(hand, 0, 0, 0.052, 0.052, 0.008, trim);
   box(hand, -side * 0.052, -0.01, -0.013, 0.014, 0.015, 0.034, color);
   if (detailed) {
      const cuff = [0.036, 0.05, 0.075];
      part(hand, 'sphere', [0, 0.005, 0.001], [0.054, 0.043, 0.067], cuff);
      face(hand, 0, 0, 0.158, 0.052, 0.07, cuff);
      for (let i = 0; i < 4; i++) {
         const a = i * 0.024 - 0.036;
         part(hand, 'sphere', [a, 0.026, -0.047], [0.014, 0.019, 0.022], dark);
         box(hand, a, 0.043, -0.042, 0.009, 0.002, 0.005, steel);
         face(hand, 0, 0, 0.068 + 0.018 * i, 0.051, 0.003, steel);
      }
   }
   const fingers = hand.add().move(0, 0, -0.043);
   for (let i = 0; i < 4; i++) {
      const z = 0.039 - 0.004 * Math.abs(i - 1);
      box(fingers, (i - 1.5) * 0.024, 0, -z, 0.01, 0.012, z, color);
      box(fingers, (i - 1.5) * 0.024, 0.012, -0.021, 0.009, 0.003, 0.013, echo ? cyan : steel);
   }
   return (matrix, closed) => {
      hand.setMatrix(matrix);
      fingers
         .identity()
         .move(0, 0, -0.043)
         .turnX(closed ? -1.12 : -0.11);
   };
}

function buildEcho(root, detailed) {
   const echo = root.add(),
      helmet = echo.add(),
      torso = echo.add();
   part(helmet, 'sphere', [0, 0, 0.02], [0.15, 0.167, 0.147], blue);
   part(helmet, 'sphere', [0, 0.006, -0.07], [0.143, 0.12, 0.113], cyan);
   part(helmet, 'sphere', [0, 0.006, -0.078], [0.137, 0.111, 0.112], glass);
   box(helmet, -0.038, 0.042, -0.183, 0.032, 0.003, 0.004, cyan);
   for (let s of [-1, 1]) part(helmet, 'tubeX', [s * 0.145, 0, 0], [0.011, 0.055, 0.055], cyan);
   disk(torso, 0, -0.165, 0, 0.124, 0.018, cyan);
   part(torso, 'sphere', [0, -0.37, 0.04], [0.215, 0.26, 0.14], blue);
   box(torso, 0, -0.315, -0.086, 0.129, 0.049, 0.019, glass);
   box(torso, 0, -0.315, -0.106, 0.079, 0.006, 0.004, cyan);
   const insignia = torso.add();
   if (detailed) {
      for (const side of [-1, 1]) {
         part(helmet, 'tubeX', [0.148 * side, 0, 0], [0.015, 0.045, 0.045], glass);
         part(helmet, 'tubeX', [0.163 * side, 0, 0], [0.003, 0.026, 0.026], blue);
         part(torso, 'sphere', [0.171 * side, -0.279, 0.013], [0.094, 0.087, 0.093], blue);
         for (const badge of [torso, insignia])
            box(badge, 0.189 * side, badge === torso ? -0.277 : -0.311, -0.076, 0.037, 0.008, 0.008, cyan);
         part(helmet, 'sphere6', [side * 0.067, 0.052, -0.171], [0.011, 0.012, 0.01], white);
      }
      box(torso, 0, -0.431, -0.096, 0.12, 0.052, 0.018, steel);
      for (let j = -2; j <= 2; j++) box(torso, j * 0.038, -0.424, -0.117, 0.012, 0.015, 0.006, cyan);
      disk(torso, 0, -0.563, 0.039, 0.166, 0.028, glass);
      disk(torso, 0, -0.584, 0.039, 0.16, 0.009, cyan);
      for (let j = 0; j < 5; j++)
         part(
            torso,
            'ringY',
            [0, -0.59 - 0.045 * j, 0.036],
            [0.158 + 0.009 * j, 0.23, 0.158 + 0.009 * j],
            cyan
         ).opacity(0.5);
   }
   const limbs = [];
   for (const side of [-1, 1])
      limbs.push({
         side,
         upper: echo.add('tubeZ').color(blue).dull(),
         lower: echo.add('tubeZ').color(blue).dull(),
         joint: echo.add('sphere').color(cyan).dull(),
         hand: glove(echo, side, true),
      });
   return (pose, closed, fade, role) => {
      insignia.identity().scale(role === 'B' ? 1 : 0);
      echo
         .identity()
         .scale(pose && fade > 0 ? 1 : 0)
         .opacity(fade);
      if (!pose) return;
      if (detailed) echo.opacity(fade * 0.87);
      const h = pose.head;
      helmet.setMatrix(h);
      torso.identity().move(pos(h)).turnY(Math.atan2(h[8], h[10]));
      for (const arm of limbs) {
         const m = arm.side < 0 ? pose.left : pose.right;
         const shoulder = cg.mTransform(torso.getMatrix(), [arm.side * 0.187, -0.275, 0.015]);
         const elbow = cg.mix(shoulder, pos(m), 0.5);
         elbow[1] -= 0.142;
         arm.upper.identity().link(shoulder, elbow, 0.064);
         arm.lower.identity().link(elbow, pos(m), 0.055);
         arm.joint.identity().move(elbow).scale(0.058);
         arm.hand(m, arm.side > 0 && closed);
      }
   };
}

export function operators(root, game) {
   const tables = {},
      buttons = {};
   for (const r of roles(game)) {
      const t = (tables[r] = root.add().setMatrix(station(r)));
      if (r === 'C') t.move(0, 0.175, -0.103);
      box(t, 0, 0.47, -0.585, 0.23, 0.47, 0.12, steel);
      box(t, 0, 0.946, -0.57, 0.7, 0.05, 0.19, white);
      box(t, 0, 0.996, -0.57, 0.673, 0.008, 0.17, dark);
      box(t, 0, 0.946, -0.768, 0.624, 0.027, 0.012, glass);
      box(t, 0, 0.946, -0.784, 0.562, 0.006, 0.006, cyan);
      for (const x of [-0.608, 0.608]) {
         box(t, x, 1.01, -0.57, 0.04, 0.013, 0.151, steel);
         for (let i = 0; i < 7; i++) box(t, x, 1.025, -0.47 - i * 0.033, 0.03, 0.003, 0.009, dark);
      }
      if (game.mission !== 1) {
         box(t, 0, 0.71, -0.59, 0.46, 0.177, 0.139, dark);
         box(t, 0, 0.702, -0.736, 0.432, 0.145, 0.012, steel);
         box(t, 0, 0.482, -0.59, 0.51, 0.053, 0.177, dark);
         box(t, 0, 0.493, -0.774, 0.118, 0.011, 0.01, gold);
         for (const side of [-1, 1]) {
            part(t, 'tubeY', [side * 0.47, 0.719, -0.76], [0.018, 0.225, 0.018], orange);
            box(t, side * 0.479, 1.011, -0.57, 0.009, 0.006, 0.143, orange);
            for (let j = 0; j < 3; j++) disk(t, side * 0.548, 1.006, -0.44 - 0.116 * j, 0.009, 0.003, steel);
         }
      }
      if (game.mission === 3 && r !== 'C') {
         for (const side of [-1, 1]) {
            box(t, 0.612 * side, 0.697, -0.54, 0.049, 0.238, 0.14, steel);
            box(t, 0.662 * side, 0.694, -0.54, 0.002, 0.116, 0.092, dark);
            box(t, 0.665 * side, 0.654, -0.54, 0.003, 0.01, 0.075, gold);
            part(t, 'tubeY', [0.62 * side, 0.775, -0.34], [0.014, 0.245, 0.014], orange);
            face(t, 0.62 * side, 1.02, -0.517, 0.014, 0.178, orange);
         }
         box(t, 0, 0.493, -0.3, 0.57, 0.056, 0.541, dark);
         box(t, 0, 0.557, -0.3, 0.55, 0.008, 0.515, steel);
         box(t, 0, 0.518, 0.248, 0.3, 0.008, 0.009, gold);
         disk(t, 0, 0.579, 0, 0.269, 0.016, dark);
         part(t, 'ringY', [0, 0.599, 0], [0.243, 0.36, 0.243], cyan);
         if (r === 'B') {
            disk(t, 0.14, 1.061, -0.525, 0.036, 0.063, steel);
            disk(t, 0.14, 1.129, -0.525, 0.029, 0.01, orange);
         }
      }
      if (game.mission > 1) {
         const sign = t
            .add()
            .move(r === 'B' ? -0.36 : 0.421, 1.015, -0.641)
            .turnX(-1.35);
         box(sign, 0, 0, 0, 0.057, 0.048, 0.004, glass);
         label(sign, r, 0, 0, 0.007, 0.045, cyan);
      }
      const b = (buttons[r] = t.add().move(r === 'B' ? 0.39 : -0.41, 1.018, -0.63));
      disk(b, 0, 0, 0, 0.096, 0.016, steel);
      disk(b, 0, 0.02, 0, 0.082, 0.014, dark);
      disk(b, 0, 0.035, 0, 0.067, 0.017, r === 'A' ? [2, 0.035, 0.017] : gold);
   }
   let stick, trigger;
   if (tables.C) {
      const console = tables.C;
      box(console, 0.262, 1.021, -0.48, 0.121, 0.014, 0.094, steel);
      disk(console, 0.262, 1.039, -0.48, 0.077, 0.015, dark);
      stick = console.add();
      disk(stick, 0, 0.066, 0, 0.035, 0.073, steel);
      disk(stick, 0, 0.139, 0, 0.044, 0.017, dark);
      trigger = disk(stick, 0, 0.157, 0, 0.027, 0.006, orange);
      for (const s of [-1, 1]) disk(console, s * 0.12, 1.035, -0.458, 0.011, 0.04, orange);
      part(console, 'tubeX', [0, 1.075, -0.458], [0.13, 0.012, 0.012], orange);
   }
   const a = tables.A;
   box(a, 0.235, 1.019, -0.56, 0.105, 0.019, 0.154, steel);
   box(a, 0.235, 1.04, -0.56, 0.037, 0.004, 0.119, dark);
   for (let s of [-1, 1]) box(a, 0.235 + s * 0.062, 1.042, -0.56, 0.005, 0.005, 0.115, green);
   const lever = a.add();
   box(lever, 0, -0.065, 0, 0.017, 0.068, 0.017, dark);
   part(lever, 'tubeX', [0, 0, 0], [0.119, 0.041, 0.041], orange);
   for (let s of [-1, 1]) {
      part(lever, 'tubeX', [s * 0.111, 0, 0], [0.012, 0.044, 0.044], steel);
      part(lever, 'tubeX', [s * 0.09, 0, 0], [0.004, 0.041, 0.041], dark);
   }
   const echoes = roles(game)
      .slice(1)
      .map(() => buildEcho(root, game.mission !== 1));
   const l = glove(root, -1, false, game.mission > 1),
      r = glove(root, 1, false, game.mission > 1);
   const wrist = root.add();
   disk(wrist, 0, 0, 0, 0.051, 0.014, steel);
   disk(wrist, 0, 0.016, 0, 0.044, 0.004, cyan);
   disk(wrist, 0, 0.021, 0, 0.039, 0.004, glass);
   box(wrist, 0, 0.026, -0.013, 0.002, 0.002, 0.018, cyan);
   if (game.mission > 1) {
      for (let i = 0; i < 12; i++)
         box(wrist.add().turnY((i * pi) / 6), 0, 0.026, 0.031, 0.001, 0.002, 0.003, white);
      box(wrist.add().turnY(-1.1), 0, 0.027, 0.012, 0.002, 0.002, 0.014, orange);
   }
   const dial = root.add();
   face(dial, 0, 0, 0, 0.11, 0.004, glass);
   for (const radius of [0.108, 0.085]) part(dial, 'ringZ', [0, 0, 0.006], [radius, radius, 0.2], cyan);
   for (let i = 0; i < 40; i++)
      box(dial.add().turnZ((i * pi) / 20), 0, 0.096, 0.008, 0.0014, i % 5 ? 0.003 : 0.009, 0.001, cyan);
   const needle = dial.add();
   box(needle, 0, 0.091, 0.009, 0.004, 0.016, 0.001, gold);
   const dialText = label(dial, '0.0 s', 0, 0, 0.009, 0.02, cyan);
   const panel = root.add();
   box(panel, 0, 0, 0, 0.231, 0.06, 0.005, glass);
   const status = label(panel, 'CHRONOS', 0, 0.015, 0.007, 0.043, white);
   const info = label(panel, 'BAY 01', 0, -0.026, 0.007, 0.035, cyan);
   let last = '',
      lastTime = '';
   function draw(g, role, w, live, input, showWatch) {
      const k = w.tick;
      let index = 0;
      for (const other of roles(g)) {
         if (other === role) continue;
         const past = g[other][clamp(k, 0, g[other].length - 1)];
         const pose = past && (past.pose || desktopPose(other, past));
         if (pose && !past.pose && g.mission === 3 && other !== 'C') {
            pose.head = cg.mMultiply(pose.head, cg.mRotateY(other === 'B' ? 0.83 : -0.83));
            if (other === 'B') {
               const [x, y, z] = past.claw || [0, 1.4, 0];
               pose.right = cg.mMultiply(
                  station('B'),
                  cg.mTranslate(0.139 + 0.22 * x, 1.105 + 0.58 * (y - 1.225), -0.51 + 0.27 * z)
               );
            }
         }
         echoes[index++](
            k < 0 || g.mode.startsWith('READY') ? null : pose,
            other === 'A' || (other === 'C' ? w.beamHeld : w.closed || w.owner === 'GRIPPER'),
            clamp(1 - (k - (w.delivered ?? 1e8) - 120) / 150, 0, 1),
            other
         );
      }
      const travel = role === 'A' && !input.viewing ? input.lever : g.A[k]?.lever || 0;
      lever.identity().move(0.235, 1.155, -0.478 - 0.16 * travel);
      for (const side of roles(g))
         buttons[side]
            .identity()
            .move(side === 'B' ? 0.39 : -0.41, 1.018 - (input.press === side ? 0.008 : 0), -0.63);
      if (stick) {
         stick
            .identity()
            .move(0.262, 1.05, -0.48)
            .turnZ(-0.24 * (w.drone[2] - 0.4))
            .turnX(w.drone[1] - 2.18);
         trigger.color(w.beamHeld ? green : orange);
      }
      l(live.left, false);
      r(live.right, !showWatch && (role === 'A' || role === 'C' || input.closed || (input.viewing && w.closed)));
      wrist
         .setMatrix(live.left)
         .move(0, 0.055, 0.083)
         .turnX(role === 'C' ? 0.33 : -0.47);
      const p = cg.mTransform(live.left, [0, 0.168, 0.064]);
      dial
         .identity()
         .move(p)
         .turnY(yaw[role])
         .turnX(-0.46)
         .scale(showWatch ? 1 : 0);
      needle.identity().turnZ((-k * pi) / 240);
      const time = seconds(k) + ' s';
      if (showWatch && time !== lastTime) {
         dialText.textBox(time, 0.18);
         lastTime = time;
      }
      panel
         .setMatrix(station(role))
         .move(...(role === 'C' ? [0, 1.207, -0.801] : [-0.066, 1.055, -0.668]))
         .turnX(role === 'C' ? -0.83 : -0.98);
      let message = hint(g);
      if (g.rebind && window.isXR()) message = role === 'C' ? 'Hold Grip + Trigger' : 'Hold Trigger';
      if (!input.ready) message = 'Use both controllers';
      const count = g.edits === 1 ? '1 edit' : g.edits + ' edits';
      const detail =
         g.mode === 'COMPLETE'
            ? seconds(w.delivered) + ' s / ' + count
            : g.stage === 'transfer'
            ? 'Practice link / C required'
            : g.mission === 2 && w.shortBy
            ? 'Tail needs ' + (w.shortBy / 60).toFixed(2) + ' s'
            : role + '  ' + time;
      if (message + detail !== last) {
         status.textBox(message, Math.min(0.072, 1.72 / message.length));
         info.textBox(detail, 0.068);
         last = message + detail;
      }
   }
   return { draw, lever, buttons, dial };
}
