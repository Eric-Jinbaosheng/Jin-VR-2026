import { clamp, rack } from './game.js';
import { drive, fault } from './gate.js';

export const cap = [0, 1.225, 0];
export const reactorHome = [0, 1.43, 0];
export const droneTarget = ([, y, z]) => [-0.4, clamp(y, 1.9, 2.65), clamp(z, -0.8, 0.8)];
export const beacon = (u) => [-0.4, 2.18 + 0.12 * Math.sin(Math.PI * u), 0.4 - 0.8 * u];
export const progress = ([x, , z]) => clamp((0.66 * x - 0.48 * z) / (0.66 ** 2 + 0.48 ** 2), 0, 1);
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
export function reactorStart() {
   return {
      tick: -1,
      x: -2.14,
      phase: 'START',
      grounded: false,
      owner: 'ROVER',
      claw: reactorHome.slice(),
      closed: false,
      drone: beacon(0),
      target: beacon(0),
      beamHeld: false,
      valid: false,
      armed: false,
      streak: 0,
      gap: 0,
      u: 0,
      events: [],
   };
}
export function armTarget([x, y, z], w) {
   const carrying = w.owner === 'GRIPPER';
   const nearCar = Math.hypot(x, z) < 0.08;
   const nearSlot = Math.hypot(x - rack[0], z - rack[2]) < 0.085;
   // A large mouse or controller delta cannot jump straight from cap to socket.
   // Allow small alignment corrections inside the current opening.
   if (carrying && w.claw[1] < 1.305) {
      const atCar = Math.hypot(w.claw[0], w.claw[2]) < 0.08;
      if (atCar ? !nearCar : !nearSlot) return [w.claw[0], clamp(y, 1.225, 1.56), w.claw[2]];
   }
   const floor = carrying && !nearCar && !nearSlot ? 1.305 : 1.225;
   return [clamp(x, -0.14, 0.88), clamp(y, floor, 1.56), clamp(z, -0.65, 0.24)];
}
export function offset(p) {
   return { horizontal: Math.hypot(p[0] - rack[0], p[2] - rack[2]), height: p[1] - 0.255 - rack[1] };
}
function signal(w, c) {
   w.u = w.owner === 'ROVER' ? 0 : w.owner === 'SOCKET' ? 1 : progress(w.claw);
   w.target = beacon(w.u);
   if (c) w.drone = droneTarget(c.drone);
   w.beamHeld = !!c?.beamHeld;
   w.valid = w.beamHeld && distance(w.drone, w.target) <= 0.1 + 1e-9;
   if (w.valid) {
      w.streak++;
      w.gap = 0;
      if (w.streak >= 30 && !w.armed) {
         w.armed = true;
         w.lock = w.tick;
         w.events.push('LINK');
      }
   } else {
      w.streak = 0;
      if (w.armed && ++w.gap > 12) w.armed = false;
   }
}
export function stepReactor(previous, a, b, c, stage = 'joint') {
   if (previous.fault) return previous;
   const k = previous.tick + 1,
      w = { ...previous, tick: k, events: [] };
   drive(w, a, 144);
   w.grounded = w.phase === 'DOCKED';
   if (stage === 'ground') return w;

   // Servo limits apply at the controller. Replay the recorded TCP at this tick,
   // then derive the link target from the actual owner and current cell position.
   if (b) w.claw = b.claw.slice();
   const practice = stage === 'transfer';
   signal(w, practice ? null : c);
   if (w.power != null) return w;
   const link = practice || (w.valid && w.armed);
   const lostGround = () => fault(w, 'GROUND_LOST', 'Keep the rover grounded', 'A', (w.dispatch ?? k) - 30);
   const needLink = () => fault(w, 'NEED_LINK', 'Lock the beacon first', 'C', k - 90);
   if (w.pick != null) {
      if (!w.grounded) return lostGround();
      if (!practice && !w.armed) {
         if (w.seat != null) return fault(w, 'LINK_LOST', 'Hold until the ring closes', 'C', w.seat - 30);
         return fault(w, 'LINK_LOST', 'Follow the beacon', 'C', k - w.gap + 1 - 60);
      }
   }
   for (const edge of b?.actions || []) {
      if (edge === 'close') {
         w.closed = true;
         if (w.owner !== 'ROVER') continue;
         if (w.dispatch != null) return lostGround();
         if (!w.grounded) return fault(w, 'WAIT_ROVER', 'Wait for the rover', w.sent == null ? 'A' : 'B', k - 60);
         if (!link) return needLink();
         if (distance(w.claw, cap) > 0.05 + 1e-9) return fault(w, 'ALIGN_CAP', 'Align with the cap', 'B', k - 60);
         w.owner = 'GRIPPER';
         w.pick = k;
         w.events.push('GRAB');
      }
      if (edge === 'release' && w.closed) {
         w.closed = false;
         if (w.owner !== 'GRIPPER') continue;
         const { horizontal, height } = offset(w.claw);
         if (horizontal > 0.045 + 1e-9 || height < -1e-9 || height > 0.035 + 1e-9)
            return fault(w, 'ALIGN_SOCKET', 'Align the cell', 'B', k - 60);
         if (!link) return needLink();
         w.owner = 'SOCKET';
         w.seat = k;
         w.events.push('SEAT');
      }
   }
   if (!b && w.owner !== 'SOCKET') return fault(w, 'B_ENDED', 'Continue transfer B', 'B', k - 30);
   if (w.seat != null && k >= w.seat + 60 && link) {
      if (practice) w.rehearsed = k;
      else {
         w.delivered = w.power = k;
         w.events.push('POWER_ON');
      }
   }
   return w;
}

// The sample flight is recorded once, against the original B path. Changing
// a B sample afterwards moves the target without correcting the pilot's input.
const path = [
   [0, ...reactorHome],
   [300, ...reactorHome],
   [354, ...cap],
   [360, ...cap],
   [408, 0, 1.435, 0],
   [480, 0.33, 1.435, -0.24],
   [552, 0.66, 1.435, -0.48],
   [600, 0.66, 1.25, -0.48],
   [636, 0.66, 1.435, -0.48],
];
function tcp(k) {
   for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
         b = path[j];
      if (k <= b[0]) return a.slice(1).map((v, i) => v + ((b[i + 1] - v) * (k - a[0])) / (b[0] - a[0]));
   }
   return path.at(-1).slice(1);
}
export function reactorSample(off = 612, dispatch = 780, on = 300) {
   const A = [],
      B = [],
      C = [];
   for (let k = 0; k <= Math.max(dispatch + 144, off, 720); k++) {
      const t = k < 240 ? k - 60 : k - dispatch;
      A.push({ push: t === 0, lever: clamp(1 - Math.abs(t) / 14, 0, 1) });
      B.push({ claw: tcp(k), actions: k === 360 ? ['close'] : k === 600 ? ['release'] : [] });
      C.push({ drone: beacon(progress(tcp(Math.min(k, 600)))), beamHeld: k >= on && k < off });
   }
   return { A, B, C };
}
export function reactorHint(g) {
   const w = g.world;
   if (g.mode === 'COMPLETE') return 'Three operators. One person.';
   if (w.power != null) return 'Link secure';
   if (g.mode === 'SAVED') return g.stage === 'ground' ? 'A saved - Switch to B' : 'B saved - Record C';
   if (g.mode === 'READY C') return 'Test flight - GO';
   if (g.mode === 'READY A') return 'Record A - Ground';
   if (g.mode === 'READY B') return 'Practice link - C required';
   if (g.role === 'A') {
      if (w.phase === 'START') return 'Push once to dock';
      if (w.phase === 'APPROACH') return 'Rover approaching';
      if (!w.grounded) return 'Ground released';
      if (g.stage !== 'ground') return 'Stay grounded';
      const wait = 9 - (w.tick - w.dock) / 60;
      return wait > 0 ? 'Grounded - wait ' + Math.ceil(wait) + ' s' : 'Push again to save';
   }
   if (g.role === 'B') {
      if (w.owner === 'SOCKET') return 'Closing ring';
      if (w.owner === 'ROVER')
         return !w.grounded ? 'Wait for the rover' : w.claw[1] > 1.27 ? 'Lower to cap' : 'Grip the cap';
      const { horizontal, height } = offset(w.claw);
      if (horizontal > 0.045) return w.claw[1] < 1.305 ? 'Lift the cell' : 'Move to socket';
      return height > 0.035 ? 'Lower to socket' : 'Release to seat';
   }
   if (w.seat != null) return 'Hold for lock';
   if (!w.valid) return w.beamHeld ? 'Follow the beacon' : 'Hold trigger / Space';
   if (!w.armed) return 'Locking ' + w.streak + ' / 30';
   return 'Track the green ring';
}
