// One set of tracks per room. Bay 01 keeps its original simulation and controls.
import * as first from './game.js';
import { gateStart, gateSample, stepGate, gateTarget } from './gate.js';

export const titles = ['', 'The Handover', 'The Gate'];
export const roles = (g) => ['A', 'B'];
export const active = (g) => ['LIVE', 'RECORD', 'DEMO', 'REPLAY', 'POWER'].includes(g.mode);
export const movable = (g) => ['LIVE', 'RECORD', 'READY B'].includes(g.mode) && !g.delay;
export const target = (g, p) =>
   g.mission === 2 ? gateTarget(p, g.world.attached) : first.target(p, g.world.owner === 'GRIPPER');
const { run, clamp } = first;
const initial = (g) => gateStart();
export function game(mission = 1) {
   const g = { ...first.game(), mission, completed: {}, stage: 'joint' };
   if (mission === 2) Object.assign(g, { world: gateStart(), role: 'B', stage: 'gate' });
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
   run(g, mode, delay);
}
function play(g, tracks, mode) {
   for (const r of roles(g)) g[r] = tracks[r].slice();
   begin(g, mode === 'DEMO' ? 'A' : g.role, 'joint', mode);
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
   const w = stepGate(g.world, g.A[k], g.B[k], g.stage === 'gate');
   g.world = w;
   g.frames.push(w);
   if (w.fault) {
      if (!g.failed && g.stage === 'joint') g.failed = snapshot(g);
      pause(g);
      g.dial = false;
   } else if (w.delivered === k) {
      if (g.mode !== 'REPLAY') g.success = snapshot(g);
      g.completed[g.mission] = true;
      run(g, 'POWER');
   } else if (w.delivered != null && k >= w.delivered + 144) run(g, 'COMPLETE');
   else if (k >= 36000) pause(g);
   return w.events;
}
export function canSave(g) {
   return g.stage === 'gate' && g.mode === 'RECORD' && g.world.released != null && !g.world.closed;
}
function restoreHold(g) {
   if (!['LIVE', 'RECORD'].includes(g.mode)) return;
   g.rebind = g.role === 'B' && g.world.closed;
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
      seek(g, suggested ? end.rewind ?? end.dock ?? 0 : Math.max(0, (end.dispatch ?? end.tick) - 30));
      g.selected = suggested ? end.fix || g.role : 'A';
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
      return reset(g, g.mission, 'READY B');
   if (['demo', 'jump', 'example'].includes(id)) {
      reset(g, g.mission);
      g.example = true;
      const tracks = gateSample();
      if (id === 'example') {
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
   if (g.mode === 'PAUSED') return g.selected ? 'Take over ' + g.selected + '?' : w.error || 'Time paused';
   if (g.rebind) return 'Hold trigger / Space';
   if (g.delay > 0) return 'Ready in ' + Math.ceil(g.delay);
   if (g.mode === 'REPLAY') return 'Replay';
   if (g.mode === 'SAVED') return 'B saved - Switch to A';
   if (w.cleared) return w.delivered != null ? 'Route clear' : 'Tail clear';
   if (g.mode === 'READY B') return 'Try grip + lift / REC B';
   if (g.mode === 'READY A') return 'Start rover run';
   if (g.role === 'B') {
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
