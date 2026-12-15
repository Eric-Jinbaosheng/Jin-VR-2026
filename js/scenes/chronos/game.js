// Each index is 1/60 second. A records the lever. B records the claw.
// We always play the two inputs together, even after editing one recording.
export const rack = [0.66, 0.97, -0.48];
export const home = [0.66, 1.415, -0.48];
export const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const seconds = (k) => (Math.max(0, k) / 60).toFixed(1);

export function target([x, y, z], carrying) {
   const nearRack = Math.hypot(x - rack[0], z - rack[2]) < 0.1;
   const nearCar = Math.hypot(x, z) < 0.1;
   const bottom = carrying && !nearRack && !nearCar ? 1.31 : 1.225;
   return [clamp(x, -0.1, 0.86), clamp(y, bottom, 1.56), clamp(z, -0.6, 0.2)];
}

function start() {
   return { tick: -1, phase: 'START', x: -2.14, owner: 'RACK', claw: home, closed: false, event: '' };
}
function ease(t) {
   t = clamp(t, 0, 1);
   return t * t * (3 - 2 * t);
}

// Make a new frame, leaving the previous one available to the watch.
export function step(previous, a, b) {
   const k = previous.tick + 1;
   const w = { ...previous, tick: k, event: '' };
   if (w.phase === 'APPROACH') {
      w.x = -2.14 * (1 - ease((k - w.sent) / 180));
      if (k === w.sent + 180) {
         w.phase = 'DOCKED';
         w.dock = k;
         w.event = 'DOCK';
      }
   }
   if (w.phase === 'OUTBOUND') {
      w.x = 2.14 * ease((k - w.left) / 144);
      if (k === w.left + 144) {
         w.phase = 'END';
         if (w.owner === 'ROVER') {
            w.delivered = k;
            w.event = 'DELIVER';
         }
      }
   }
   // Departure takes effect before we check a release on the same frame.
   if (a?.push && w.phase === 'START') {
      w.sent = k;
      w.phase = 'APPROACH';
      w.event = 'SEND';
   } else if (a?.push && w.phase === 'DOCKED') {
      w.left = k;
      w.phase = 'OUTBOUND';
      w.event = 'LEAVE';
   }
   if (w.owner === 'ROVER') {
      w.claw = [0, 1.255 + 0.18 * ease((k - w.locked - 6) / 24), 0];
      return w;
   }
   if (b) w.claw = target(b.claw, w.owner === 'GRIPPER');
   for (const action of b?.actions || []) {
      const [x, y, z] = w.claw;
      if (action === 'close') {
         w.closed = true;
         w.error = '';
         if (w.owner === 'RACK' && Math.hypot(x - 0.66, y - 1.225, z + 0.48) < 0.05) {
            w.owner = 'GRIPPER';
            w.claw = [0.66, 1.225, -0.48];
            w.event = 'GRAB';
         }
      } else if (action === 'release' && w.closed) {
         w.closed = false;
         if (w.owner !== 'GRIPPER') continue;
         if (Math.hypot(x, z) > 0.045 || y > 1.26) w.error = 'Align above socket';
         else if (w.left !== undefined) {
            w.late = k - w.left;
            w.error = w.late ? 'Car left ' + seconds(w.late) + ' s early' : 'Hold the car longer';
         } else if (w.phase !== 'DOCKED') w.error = 'Wait for the car';
         else {
            w.owner = 'ROVER';
            w.locked = k;
            w.event = 'LOCK';
         }
         // A missed release keeps the cell in the claw until the next squeeze.
         if (w.error) w.event = 'MISS';
      }
   }
   return w;
}

export function cellPosition(w) {
   if (w.owner === 'ROVER') return [w.x, 0.97, 0];
   if (w.owner === 'RACK') return rack;
   return [w.claw[0], w.claw[1] - 0.255, w.claw[2]];
}

// The demo is a pair of sample recordings. Only the second push differs.
export function sample(depart = 420) {
   const A = [],
      B = [];
   for (let i = 0; i <= depart + 144; i++) {
      const t = i < 200 ? i - 120 : i - depart;
      A.push({ push: t === 0, lever: Math.max(0, 1 - Math.abs(t) / 14), wave: i < 200 ? i - 22 : i - 350 });
   }
   const path = [
      [0, ...home],
      [120, ...home],
      [228, 0.66, 1.225, -0.48],
      [240, 0.66, 1.225, -0.48],
      [288, 0.66, 1.405, -0.48],
      [360, 0.29, 1.405, -0.21],
      [396, 0, 1.335, 0],
      [432, 0, 1.335, 0],
      [492, 0, 1.255, 0],
      [528, 0, 1.435, 0],
      [570, 0.4, 1.435, -0.28],
   ];
   for (let j = 1; j < path.length; j++) {
      const p = path[j - 1],
         q = path[j];
      for (let k = p[0]; k <= q[0]; k++) {
         const t = (k - p[0]) / (q[0] - p[0]);
         const claw = p.slice(1).map((v, i) => v + t * (q[i + 1] - v));
         const actions = k === 240 ? ['close'] : k === 492 ? ['release'] : [];
         B[k] = { claw, actions };
      }
   }
   return { A, B };
}

export function game() {
   return { role: 'A', mode: 'MENU', A: [], B: [], frames: [], world: start(), edits: 0, time: 0, wave: -100 };
}
export function run(g, mode, delay = 0) {
   g.mode = mode;
   g.delay = delay;
   g.time = 0;
   g.dial = false;
   g.selected = '';
   g.wave = -100;
   g.controlsChanged = true;
}

export function advance(g, input) {
   if (!['RECORD', 'LIVE', 'DEMO', 'REPLAY', 'POWER'].includes(g.mode)) return;
   const k = g.world.tick + 1;
   if (g.mode === 'RECORD' || g.mode === 'LIVE') g[g.role][k] = input;
   const w = step(g.world, g.A[k], g.B[k]);
   g.world = w;
   g.frames.push(w);
   if (g.mode === 'RECORD' && w.phase === 'END') run(g, 'SAVED');
   if (w.event === 'MISS' && w.late !== undefined) {
      g.failed = { A: g.A, B: g.B };
      if (g.mode === 'DEMO') pause(g);
   }
   if (w.event === 'DELIVER') {
      g.success = { A: g.A, B: g.B };
      run(g, 'POWER');
   }
   if (w.delivered !== undefined && k - w.delivered >= 420) run(g, 'COMPLETE');
   if (k >= 36000 && !w.delivered) pause(g);
   return w.event;
}

export function pause(g) {
   if (!['LIVE', 'RECORD', 'DEMO', 'REPLAY', 'POWER'].includes(g.mode)) return;
   g.before = g.mode;
   g.mode = 'PAUSED';
   g.time = 0;
   g.cursor = g.world.tick;
   g.cut = Math.max(0, g.cursor);
   g.selected = '';
   g.dial = g.before !== 'RECORD';
   g.controlsChanged = true;
}
export function seek(g, tick, before = false) {
   if (g.mode !== 'PAUSED' || g.before === 'RECORD' || !g.frames.length) return;
   g.cut = clamp(Math.round(tick), 0, g.frames.length - 1);
   g.cursor = before ? g.cut - 1 : g.cut;
   g.world = g.frames[g.cursor] || start();
}

function play(g, tracks, mode) {
   g.A = tracks.A;
   g.B = tracks.B;
   g.frames = [];
   g.world = start();
   run(g, mode);
}
export function action(g, id) {
   if (id === 'home' || id === 'retry' || id === 'story') {
      for (const key in g) delete g[key];
      Object.assign(g, game());
      run(g, id === 'home' ? 'MENU' : 'READY A');
   }
   if (['demo', 'jump', 'example'].includes(id)) {
      action(g, 'home');
      g.example = true;
      g.role = 'B';
      const tracks = sample();
      if (id === 'example') tracks.B = [];
      play(g, tracks, id === 'example' ? 'READY B' : 'DEMO');
      if (id === 'jump') while (g.mode === 'DEMO' && g.world.tick < 492) advance(g);
   }
   if (id === 'replay' && g.success) play(g, g.success, 'REPLAY');
   if (id === 'original' && g.failed) {
      g.role = 'B';
      play(g, g.failed, 'DEMO');
   }
   if (id === 'wave') g.wave = g.world.tick;
   if (id === 'pause' && g.mode !== 'PAUSED') return pause(g);
   if (g.mode === 'PAUSED') {
      if (id === 'back' || id === 'resume' || id === 'pause') {
         if (id === 'pause' && (g.selected || g.cursor !== g.frames.length - 1)) return;
         g.world = g.frames.at(-1) || start();
         run(g, g.before);
         return;
      }
      if (g.before === 'RECORD') {
         if (id === 'redo') action(g, 'retry');
         return;
      }
      const end = g.frames.at(-1);
      if (id === 'watch') g.dial = !g.dial;
      if (id === 'before' || id === 'dock') {
         seek(g, id === 'before' ? end?.left || 0 : end?.dock || 0, id === 'before');
         g.selected = 'A';
      }
      if (id === 'A' || id === 'B') {
         g.selected = id;
         g.dial = false;
      }
      if (id === 'redo') {
         g.selected = g.role;
         g.cut = 0;
      }
      if ((id === 'confirm' || id === 'redo') && g.selected) {
         // Keep the other person's entire input. Redo our input from the cut onward.
         g.role = g.selected;
         g[g.role] = g[g.role].slice(0, g.cut);
         g.frames = g.frames.slice(0, g.cut);
         g.world = g.frames.at(-1) || start();
         g.edits++;
         run(g, 'LIVE', 3);
      }
      return;
   }
   if (id !== 'confirm') return;
   if (g.mode === 'MENU') action(g, 'story');
   else if (g.mode === 'READY A') run(g, 'RECORD');
   else if (g.mode === 'SAVED') {
      g.role = 'B';
      play(g, { A: g.A, B: [] }, 'READY B');
   } else if (g.mode === 'READY B') run(g, 'LIVE', 3);
   else if (g.mode === 'COMPLETE') action(g, 'replay');
}

export function hint(g) {
   const w = g.world;
   if (g.delay > 0) return 'Ready in ' + Math.ceil(g.delay);
   if (g.mode === 'MENU') return 'Deliver the energy cell';
   if (g.mode === 'READY A') return 'Press REC to start';
   if (g.mode === 'SAVED') return 'A saved - Switch to B';
   if (g.mode === 'READY B') return 'Test arm - Press GO';
   if (g.mode === 'COMPLETE') return 'Power restored';
   if (g.mode === 'POWER') return 'Restoring power';
   if (g.mode === 'REPLAY') return 'Replay';
   if (g.mode === 'PAUSED') {
      if (w.tick >= 36000) return 'Recording full - Redo';
      if (g.selected) return 'Take over ' + g.selected + '?';
      return w.error || 'Time paused';
   }
   if (w.owner === 'ROVER')
      return w.phase === 'DOCKED' && g.role === 'A' ? 'Secured - Push now' : 'Payload secured';
   if (w.error) return w.error;
   if (g.role === 'A') {
      if (w.phase === 'START') return 'Push once to dock';
      if (w.phase === 'APPROACH') return 'Car approaching';
      if (w.phase === 'DOCKED') return g.mode === 'RECORD' ? 'Wait then push again' : 'Wait for green';
      return g.mode === 'RECORD' ? 'Saving A' : 'Rewind to retry';
   }
   if (w.phase === 'END') return 'Rewind or retry B';
   if (w.owner === 'RACK') return 'Lower and grip cap';
   if (Math.hypot(w.claw[0], w.claw[2]) > 0.045) return 'Move above car';
   if (w.claw[1] > 1.26) return 'Lower the cell';
   return w.phase === 'DOCKED' ? 'Release to lock' : 'Wait for car';
}
