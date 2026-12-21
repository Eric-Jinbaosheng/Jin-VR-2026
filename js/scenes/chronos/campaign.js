// One set of tracks per room. Bay 01 keeps its original simulation and controls.
import * as first from './game.js';
import { gateStart, gateSample, stepGate, gateTarget } from './gate.js';
import { armTarget, reactorStart, reactorSample, stepReactor, reactorHint } from './reactor.js';

export const titles = ['', 'The Handover', 'The Gate', 'Reactor Recovery'];
export const roles = (g) => (g.mission === 3 ? ['A', 'B', 'C'] : ['A', 'B']);
export const active = (g) => ['LIVE', 'RECORD', 'DEMO', 'REPLAY', 'POWER'].includes(g.mode);
export const movable = (g) => ['LIVE', 'RECORD', 'READY B', 'READY C'].includes(g.mode) && !g.delay;
export const target = (g, p) =>
   g.mission === 2
      ? gateTarget(p, g.world.attached)
      : g.mission === 3
      ? armTarget(p, g.world)
      : first.target(p, g.world.owner === 'GRIPPER');
const { run, clamp } = first;
const initial = (g) => (g.mission === 3 ? reactorStart() : gateStart());
export function game(mission = 1) {
   const g = { ...first.game(), mission, completed: {}, stage: 'joint' };
   if (mission === 2) Object.assign(g, { world: gateStart(), role: 'B', stage: 'gate' });
   if (mission === 3) Object.assign(g, { world: reactorStart(), stage: 'ground', C: [] });
   return g;
}
function reset(g, mission, mode) {
   const completed = g.completed;
   for (const key in g) delete g[key];
   Object.assign(g, game(mission), { completed });
   run(g, mode || 'MENU');
}
function begin(g, role, stage, mode, delay = 0) {
   g.world = initial(g);
   g.frames = [];
   g.role = role;
   g.stage = stage;
   g.rebind = false;
   g.tail = false;
   run(g, mode, delay);
}
function play(g, tracks, mode) {
   for (const r of roles(g)) g[r] = tracks[r].slice();
   begin(g, g.mission === 3 ? 'C' : mode === 'DEMO' ? 'A' : g.role, 'joint', mode);
}
// Saved samples never change. Editing truncates only the array of the selected operator.
function snapshot(g) {
   const saved = {};
   for (const role of roles(g)) saved[role] = g[role].slice();
   return saved;
}
function record(role, input) {
   const frame = { wave: input.wave };
   if (input.pose) {
      frame.pose = {};
      for (const part of ['head', 'left', 'right']) frame.pose[part] = input.pose[part].slice();
   }
   if (role === 'A') return { ...frame, push: !!input.push, lever: input.lever || 0 };
   if (role === 'C') return { ...frame, drone: input.drone.slice(), beamHeld: !!input.beamHeld };
   return { ...frame, claw: input.claw.slice(), actions: input.actions.slice() };
}
export function pause(g) {
   if (!active(g)) return;
   first.pause(g);
   g.rebind = false;
}
export const canSeek = (g) => g.mode === 'PAUSED' && g.before !== 'RECORD' && g.frames.length > 0;
export function seek(g, k, before = false) {
   if (!canSeek(g)) return;
   if (g.mission === 1) return first.seek(g, k, before);
   g.cut = clamp(Math.round(k), 0, g.frames.length - 1);
   g.cursor = g.cut - (before ? 1 : 0);
   g.world = g.frames[g.cursor] || initial(g);
}
export function advance(g, input) {
   if (!active(g) || g.rebind) return [];
   if (g.mission === 1) {
      const event = first.advance(g, input);
      if (event === 'DELIVER') g.completed[1] = true;
      return event ? [event] : [];
   }
   const k = g.world.tick + 1;
   if (g.mode === 'RECORD' || g.mode === 'LIVE') g[g.role][k] = record(g.role, input);
   // Keep the pilot's real release after the relay latches. It has no effect
   // on power, and replay never writes or synthesizes pilot samples.
   if (g.mode === 'POWER' && g.tail && input?.drone) {
      g.C[k] = record('C', input);
      if (!input.beamHeld) {
         g.success = snapshot(g);
         g.tail = false;
      }
   }
   const w =
      g.mission === 3
         ? stepReactor(g.world, g.A[k], g.B[k], g.C[k], g.stage)
         : stepGate(g.world, g.A[k], g.B[k], g.stage === 'gate');
   g.world = w;
   g.frames.push(w);
   if (w.fault) {
      if (!g.failed && g.stage === 'joint') g.failed = snapshot(g);
      pause(g);
      g.dial = false;
   } else if ((g.stage === 'ground' && w.dispatch != null) || w.rehearsed != null) {
      run(g, 'SAVED');
   } else if (w.delivered === k) {
      g.tail = g.mode === 'LIVE' && g.role === 'C';
      if (g.mode !== 'REPLAY') g.success = snapshot(g);
      g.completed[g.mission] = true;
      run(g, 'POWER');
      if (g.tail) g.controlsChanged = false;
   } else if (w.delivered != null && k >= w.delivered + 144) {
      if (g.tail) g.success = snapshot(g);
      g.tail = false;
      run(g, 'COMPLETE');
   } else if (k >= 36000) pause(g);
   return w.events;
}
export function canSave(g) {
   return g.stage === 'gate' && g.mode === 'RECORD' && g.world.released != null && !g.world.closed;
}
function restoreHold(g) {
   if (!['LIVE', 'RECORD'].includes(g.mode)) return;
   g.rebind = (g.role === 'B' && g.world.closed) || (g.role === 'C' && g.world.beamHeld);
   if (g.rebind) g.delay = 3;
}
export const available = (g) => roles(g).filter((r) => g[r].length || g.role === r);
function edit(g, id) {
   const end = g.frames.at(-1);
   if (['back', 'resume', 'pause'].includes(id)) {
      if (id === 'pause' && (g.selected || g.cursor !== g.frames.length - 1)) return;
      g.world = end || initial(g);
      if (end?.fault) {
         g.cut = g.cursor = end.tick;
         g.selected = '';
         g.dial = false;
         return;
      }
      run(g, g.before, g.delay);
      restoreHold(g);
      return;
   }
   if (id === 'redo' && g.before === 'RECORD') return action(g, 'retry');
   if (!canSeek(g)) return;
   if (id === 'watch') g.dial = !g.dial;
   if (id === 'dock' || id === 'before') {
      const suggested = id === 'dock';
      const event = g.mission === 3 ? end.seat ?? end.pick ?? end.dock : end.dispatch;
      seek(g, suggested ? end.rewind ?? end.dock ?? 0 : Math.max(0, (event ?? end.tick) - 30));
      g.selected = suggested ? end.fix || g.role : g.mission === 3 ? 'B' : 'A';
      g.dial = false;
   }
   if (available(g).includes(id)) {
      g.selected = id;
      g.dial = false;
   }
   if (id === 'redo') {
      g.selected = g.role;
      g.cut = 0;
   }
   if (!g.selected || !['confirm', 'redo'].includes(id)) return;
   g.role = g.selected;
   g[g.role] = g[g.role].slice(0, g.cut);
   g.frames = g.frames.slice(0, g.cut);
   g.world = g.frames.at(-1) || initial(g);
   g.tail = false;
   g.edits++;
   run(g, 'LIVE', 3);
   restoreHold(g);
}

export function action(g, id) {
   if (id === 'missions') {
      g.mode = 'SELECT';
      return;
   }
   if (id === 'back' && g.mode === 'SELECT') {
      g.mode = 'MENU';
      return;
   }
   if (id.startsWith('bay') && titles[+id.slice(3)]) return reset(g, +id.slice(3));
   if (id === 'next' && g.mode === 'COMPLETE' && titles[g.mission + 1]) {
      reset(g, g.mission + 1);
      return action(g, 'story');
   }
   if (g.mission === 1) {
      const completed = g.completed;
      first.action(g, id);
      Object.assign(g, { mission: 1, completed });
      return;
   }
   if (id === 'home') return reset(g, g.mission);
   if (id === 'retry' || id === 'story' || (id === 'confirm' && g.mode === 'MENU'))
      return reset(g, g.mission, g.mission === 3 ? 'READY A' : 'READY B');
   if (['demo', 'jump', 'example'].includes(id)) {
      reset(g, g.mission);
      g.example = true;
      const tracks = g.mission === 3 ? reactorSample() : gateSample();
      if (id === 'example') {
         if (g.mission === 3) {
            g.A = tracks.A;
            return begin(g, 'B', 'transfer', 'READY B');
         }
         g.B = tracks.B;
         return begin(g, 'A', 'joint', 'READY A');
      }
      play(g, tracks, 'DEMO');
      if (id === 'jump') while (g.mode === 'DEMO') advance(g);
      return;
   }
   if (id === 'replay' && g.success) return play(g, g.success, 'REPLAY');
   if (id === 'original' && g.failed) return play(g, g.failed, 'DEMO');
   if (id === 'pause' && g.mode !== 'PAUSED') return pause(g);
   if (g.mode === 'PAUSED') return edit(g, id);
   if (id === 'wave') g.wave = g.world.tick;
   if (id !== 'confirm') return;
   if (g.mission === 3) {
      if (g.mode === 'READY A') begin(g, 'A', 'ground', 'RECORD', 3);
      else if (g.mode === 'SAVED' && g.stage === 'ground') begin(g, 'B', 'transfer', 'READY B');
      else if (g.mode === 'READY B') begin(g, 'B', 'transfer', 'LIVE', 3);
      else if (g.mode === 'SAVED') begin(g, 'C', 'joint', 'READY C');
      else if (g.mode === 'READY C') begin(g, 'C', 'joint', 'LIVE', 3);
      else if (g.mode === 'COMPLETE') action(g, 'replay');
      return;
   }
   if (g.mode === 'READY B') begin(g, 'B', 'gate', 'RECORD', 3);
   else if (canSave(g)) run(g, 'SAVED');
   else if (g.mode === 'SAVED') begin(g, 'A', 'joint', 'READY A');
   else if (g.mode === 'READY A') begin(g, 'A', 'joint', 'LIVE', 3);
   else if (g.mode === 'COMPLETE') action(g, 'replay');
}
export function hint(g) {
   if (g.mode === 'SELECT') return 'Select mission';
   if (g.mission === 1) return first.hint(g);
   const w = g.world;
   if (g.mode === 'MENU') return titles[g.mission];
   if (g.mode === 'PAUSED' && w.tick >= 36000) return 'Recording full - Redo';
   if (g.mode === 'PAUSED') return g.selected ? 'Take over ' + g.selected + '?' : w.error || 'Time paused';
   if (g.rebind) return 'Hold trigger / Space';
   if (g.delay > 0) return 'Ready in ' + Math.ceil(g.delay);
   if (g.mode === 'REPLAY') return 'Replay';
   if (g.mission === 3) return reactorHint(g);
   if (g.mode === 'SAVED') return 'B saved - Switch to A';
   if (w.cleared)
      return w.delivered != null
         ? w.attached && g.role === 'B' && g.mode === 'POWER'
            ? 'Route clear - release'
            : 'Route clear'
         : 'Tail clear';
   if (g.mode === 'READY B') return 'Try grip + lift / REC B';
   if (g.mode === 'READY A') return 'Start rover run';
   if (g.role === 'B') {
      if (g.stage === 'joint' && g.A.length <= w.tick && w.dispatch == null) return 'Take A to dispatch';
      if (canSave(g)) return 'Save B or try again';
      if (w.open)
         return g.stage === 'gate'
            ? 'Held ' + ((w.tick - w.opened) / 60).toFixed(1) + ' s - release'
            : 'Hold until tail clears';
      if (w.attached) return w.pull != null ? 'Opening' : 'Lift the handle';
      if (w.released != null) return 'Watch the tail';
      return 'Lower and grip handle';
   }
   if (w.phase === 'START') return 'Push once to dock';
   if (w.phase === 'APPROACH') return 'Approaching gate';
   if (w.phase === 'DOCKED')
      return w.open ? 'Green - push again' : w.released != null ? 'Rewind to extend gate' : 'Wait for green';
   return w.entered != null ? 'Crossing' : 'Watch the gate';
}
