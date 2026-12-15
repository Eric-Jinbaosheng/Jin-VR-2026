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
import { hint, clamp } from './game.js';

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
   if (watch) {
      left = pose(-0.32, 1.115, -0.575);
      right = cg.mMultiply(pose(-0.085, 1.15, -0.43), cg.mRotateY(0.83));
   }
   return { left, right, head };
}

function glove(parent, side, echo) {
   const hand = parent.add(),
      color = echo ? blue : dark,
      trim = echo ? cyan : orange;
   part(hand, 'cube', [0, 0, 0], [0.048, 0.026, 0.05], color);
   box(hand, 0, 0.025, 0, 0.04, 0.007, 0.036, echo ? glass : steel);
   for (let i = -1; i <= 1; i++) box(hand, i * 0.013, 0.033, 0, 0.003, 0.002, 0.013, trim);
   face(hand, 0, 0, 0.091, 0.049, 0.058, color);
   face(hand, 0, 0, 0.052, 0.052, 0.008, trim);
   box(hand, -side * 0.052, -0.01, -0.013, 0.014, 0.015, 0.034, color);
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

function buildEcho(root) {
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
   const limbs = [];
   for (const side of [-1, 1])
      limbs.push({
         side,
         upper: echo.add('tubeZ').color(blue).dull(),
         lower: echo.add('tubeZ').color(blue).dull(),
         joint: echo.add('sphere').color(cyan).dull(),
         hand: glove(echo, side, true),
      });
   return (pose, closed, fade) => {
      echo
         .identity()
         .scale(pose && fade > 0 ? 1 : 0)
         .opacity(fade);
      if (!pose) return;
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

export function operators(root) {
   const tables = {},
      buttons = {};
   for (const r of ['A', 'B']) {
      const t = (tables[r] = root.add().setMatrix(station(r)));
      box(t, 0, 0.47, -0.585, 0.23, 0.47, 0.12, steel);
      box(t, 0, 0.946, -0.57, 0.7, 0.05, 0.19, white);
      box(t, 0, 0.996, -0.57, 0.673, 0.008, 0.17, dark);
      box(t, 0, 0.946, -0.768, 0.624, 0.027, 0.012, glass);
      box(t, 0, 0.946, -0.784, 0.562, 0.006, 0.006, cyan);
      for (const x of [-0.608, 0.608]) {
         box(t, x, 1.01, -0.57, 0.04, 0.013, 0.151, steel);
         for (let i = 0; i < 7; i++) box(t, x, 1.025, -0.47 - i * 0.033, 0.03, 0.003, 0.009, dark);
      }
      const b = (buttons[r] = t.add().move(r === 'A' ? -0.41 : 0.39, 1.018, -0.63));
      disk(b, 0, 0, 0, 0.096, 0.016, steel);
      disk(b, 0, 0.02, 0, 0.082, 0.014, dark);
      disk(b, 0, 0.035, 0, 0.067, 0.017, r === 'A' ? [2, 0.035, 0.017] : gold);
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
   const echo = buildEcho(root);
   const l = glove(root, -1, false),
      r = glove(root, 1, false);
   const wrist = root.add();
   disk(wrist, 0, 0, 0, 0.051, 0.014, steel);
   disk(wrist, 0, 0.016, 0, 0.044, 0.004, cyan);
   disk(wrist, 0, 0.021, 0, 0.039, 0.004, glass);
   box(wrist, 0, 0.026, -0.013, 0.002, 0.002, 0.018, cyan);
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
      const k = w.tick,
         other = role === 'A' ? 'B' : 'A';
      const past = g[other][clamp(k, 0, g[other].length - 1)];
      const pose = past && (past.pose || desktopPose(other, past));
      echo(
         k < 0 || g.mode === 'READY B' ? null : pose,
         other === 'A' || w.owner === 'GRIPPER',
         clamp(1 - (k - (w.delivered ?? 1e8) - 120) / 150, 0, 1)
      );
      const travel = role === 'A' && !input.viewing ? input.lever : g.A[k]?.lever || 0;
      lever.identity().move(0.235, 1.155, -0.478 - 0.16 * travel);
      for (const side of ['A', 'B'])
         buttons[side]
            .identity()
            .move(side === 'A' ? -0.41 : 0.39, 1.018 - (input.press === side ? 0.008 : 0), -0.63);
      l(live.left, false);
      r(live.right, !showWatch && (role === 'A' || input.closed));
      wrist.setMatrix(live.left).move(0, 0.055, 0.083).turnX(-0.47);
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
      panel.setMatrix(station(role)).move(-0.066, 1.055, -0.668).turnX(-0.98);
      const message = input.ready ? hint(g) : 'Use both controllers';
      const count = g.edits === 1 ? '1 edit' : g.edits + ' edits';
      const detail = g.mode === 'COMPLETE' ? seconds(w.delivered) + ' s / ' + count : role + '  ' + time;
      if (message + detail !== last) {
         status.textBox(message, 0.072);
         info.textBox(detail, 0.068);
         last = message + detail;
      }
   }
   return { draw, lever, buttons, dial };
}
