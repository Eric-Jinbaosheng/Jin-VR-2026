// All clocks are 60 Hz. Positions used by both gate sensors are integer centimetres.
import { clamp } from './game.js';

export const handle = [0.7, 1.26, 0.59];
export const gateHome = [0.7, 1.35, 0.59];
export function gateTarget([x, y, z], attached) {
   if (attached) return [0.7, clamp(y, 1.26, 1.46), 0.59];
   return [clamp(x, 0.35, 0.86), clamp(y, 1.26, 1.55), clamp(z, 0.39, 0.88)];
}
export const nearHandle = (p) => Math.hypot(...handle.map((v, i) => p[i] - v)) <= 0.060001;
export function gateStart() {
   return {
      tick: -1,
      phase: 'START',
      owner: 'ROVER',
      x: -2.14,
      claw: gateHome.slice(),
      closed: false,
      attached: false,
      travel: 0,
      lift: 0,
      open: false,
      cleared: false,
      events: [],
   };
}

// The first leg is the same three-second approach as Bay 01.
export function drive(w, a, duration) {
   const k = w.tick;
   if (w.phase === 'APPROACH') {
      const t = (k - w.sent) / 180;
      w.x = -2.14 * (1 - t * t * (3 - 2 * t));
      if (k === w.sent + 180) {
         w.phase = 'DOCKED';
         w.dock = k;
         w.events.push('DOCK');
      }
   }
   if (a?.push && w.phase === 'START') {
      w.phase = 'APPROACH';
      w.sent = k;
      w.events.push('SEND');
   } else if (a?.push && w.phase === 'DOCKED') {
      w.phase = 'OUTBOUND';
      w.dispatch = k;
      w.events.push('LEAVE');
   }
   if (w.phase === 'OUTBOUND') {
      w.x = (2.14 * (k - w.dispatch)) / duration;
      if (k === w.dispatch + duration) {
         w.phase = 'END';
         w.x = 2.14;
      }
   }
}

export function fault(w, code, error, role, tick) {
   w.fault = code;
   w.error = error;
   w.fix = role;
   w.rewind = Math.max(0, tick);
   w.events.push('MISS');
   return w;
}

export function stepGate(prev, a, b, practice = false) {
   if (prev.fault) return prev;
   const k = prev.tick + 1,
      w = { ...prev, tick: k, events: [] };
   w.claw = gateTarget(b?.claw || w.claw, w.attached);
   for (const edge of b?.actions || []) {
      w.closed = edge === 'close';
      if (!w.closed) {
         w.attached = false;
         if (w.opened != null) w.released = k;
      } else if (nearHandle(w.claw)) {
         w.attached = true;
         w.grab = k;
         w.claw = handle.slice();
         w.events.push('GRAB');
      }
   }
   if (!b && w.attached && prev.delivered == null) return fault(w, 'B_ENDED', 'Continue recording B', 'B', k - 30);
   const pull = w.attached ? (w.claw[1] - 1.26) / 0.2 : 0;
   w.travel = w.attached ? (pull >= 0.9 - 1e-8 ? 1 : pull) : Math.max(0, w.travel - 0.08);
   if (w.attached) w.claw = [0.7, 1.26 + 0.2 * w.travel, 0.59];
   if (pull < 0.75 - 1e-8) w.pull = null;
   if (w.pull == null && w.travel === 1 && w.attached) {
      w.pull = w.lastPull = k;
      w.events.push('PULL');
   }
   w.open = w.pull != null && k - w.pull >= 48;
   if (w.open && !prev.open) {
      w.opened = k;
      w.events.push('OPEN');
   }
   w.lift = w.pull == null ? Math.max(0, w.lift - 1 / 36) : Math.min(1, w.lift + 1 / 48);
   if (practice) return w;
   drive(w, a, 214);
   if (w.dispatch == null) return w;
   const cm = clamp(k - w.dispatch, 0, 214);
   w.x = cm / 100;
   // Centre 52..162 inclusive: half a car + half a door + safety margin.
   if (cm >= 52 && cm <= 162) {
      if (!w.open) {
         w.x = prev.x;
         if (w.entered == null) return fault(w, 'NOT_OPEN', 'Gate not ready', 'A', w.dispatch - 30);
         w.lift = Math.max(w.lift, 0.78);
         w.shortBy = 163 - cm;
         return fault(w, 'TAIL_BLOCKED', 'Hold until the rear clears', 'B', k - 30);
      }
      if (cm === 52) {
         w.entered = k;
         w.events.push('ENTER');
      }
   }
   if (cm === 163 && w.entered != null) {
      w.cleared = true;
      w.clear = k;
      w.events.push('CLEAR');
   }
   if (w.phase === 'END' && w.cleared && w.delivered == null) {
      w.delivered = k;
      w.events.push('GATE_COMPLETE');
   }
   return w;
}
export function gateSample(release = 420, dispatch = 300, pull = 240) {
   const A = [],
      B = [];
   for (let k = 0; k <= Math.max(release + 30, dispatch + 214); k++) {
      const d = k < 150 ? k - 30 : k - dispatch;
      A.push({ push: d === 0, lever: clamp(1 - Math.abs(d) / 14, 0, 1) });
      const lower = clamp((pull - 54 - k) / 44, 0, 1);
      const lift = clamp((k - pull + 36) / 40, 0, 1);
      const y = k < release ? 1.26 + 0.09 * lower + 0.2 * lift : 1.46 - 0.11 * clamp((k - release) / 30, 0, 1);
      B.push({
         claw: [0.7, y, 0.59],
         actions: k === pull - 50 ? ['close'] : k === release ? ['release'] : [],
         wave: k - 12,
      });
   }
   return { A, B };
}
