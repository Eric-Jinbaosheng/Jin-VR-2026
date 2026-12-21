import assert from 'node:assert/strict';
import { game, advance, action, seek } from '../js/scenes/chronos/campaign.js';
import { gateSample, gateStart, stepGate } from '../js/scenes/chronos/gate.js';
function simulate(...args) {
   let w = gateStart();
   const { A, B } = gateSample(...args);
   for (let k = 0; k < 600 && !w.fault; k++) w = stepGate(w, A[k], B[k]);
   return w;
}
const original = simulate();
assert.deepEqual(
   [
      original.dock,
      original.lastPull,
      original.opened,
      original.entered,
      original.tick,
      original.shortBy,
      original.fault,
   ],
   [210, 240, 288, 352, 420, 43, 'TAIL_BLOCKED']
);
assert.equal(simulate(480).delivered, 514);
assert.equal(simulate(420, 246).delivered, 460);
assert.equal(simulate(462).fault, 'TAIL_BLOCKED');
assert.equal(simulate(463).clear, 463);
assert.equal(simulate(480, 300, 305).fault, 'NOT_OPEN');
assert.equal(simulate(480, 300, 304).delivered, 514);
assert.equal(simulate(480, 209).delivered, undefined);
console.log('PASS  Gate occupancy 352..462, tail blocked at 420, both boundary ticks and dispatch timing');
for (const r of ['B', 'A']) {
   const g = game(2);
   action(g, 'jump');
   const other = r === 'A' ? 'B' : 'A';
   const saved = structuredClone(g[other]);
   action(g, 'dock');
   assert.equal(g.cut, 390);
   action(g, 'back');
   assert.equal(g.world.tick, 420);
   assert.equal(g.edits, 0);
   action(g, r === 'B' ? 'dock' : 'before');
   if (r === 'A') seek(g, 220);
   action(g, 'confirm');
   if (r === 'B') {
      assert.equal(g.world.tick, 389);
      assert.ok(g.rebind);
      advance(g);
      assert.equal(g.world.tick, 389);
      g.rebind = false;
   }
   const samples = gateSample(480, r === 'A' ? 246 : 300);
   let events = [];
   while (g.mode === 'LIVE') events.push(...advance(g, samples[r][g.frames.length]));
   assert.equal(g.world.delivered, r === 'B' ? 514 : 460);
   assert.deepEqual(g[other], saved);
   assert.equal(events.filter((e) => e === 'GATE_COMPLETE').length, 1);
   action(g, 'original');
   while (g.mode === 'DEMO') advance(g);
   assert.equal(g.world.tick, 420);
   action(g, 'replay');
   while (g.mode === 'REPLAY') advance(g);
   assert.equal(g.world.delivered, r === 'B' ? 514 : 460);
}
console.log('PASS  Take B at 390 or A at 220, cancel, hold, immutable partner and both replays');
const g = game(2),
   { A, B } = gateSample(480);
action(g, 'story');
action(g, 'confirm');
for (let k = 0; k <= 480; k++) {
   advance(g, B[k]);
   if (k === 300) action(g, 'confirm');
   if (k === 350) {
      action(g, 'pause');
      action(g, 'resume');
      assert.ok(g.rebind);
      g.rebind = false;
   }
}
assert.equal(g.A.length, 0);
assert.ok(!g.world.delivered);
action(g, 'confirm');
assert.equal(g.mode, 'SAVED');
action(g, 'confirm');
action(g, 'confirm');
for (let k = 0; k <= 514; k++) advance(g, A[k]);
assert.equal(g.world.delivered, 514);
assert.equal(g.edits, 0);
assert.ok(!g.failed);
console.log('PASS  Empty B rehearsal, release required, first try without edits');
for (const hz of [30, 60, 72, 90]) {
   const game2 = game(2);
   action(game2, 'demo');
   let time = 0;
   while (game2.mode === 'DEMO') {
      time += 60 / hz;
      while (time >= 1) {
         advance(game2);
         time--;
      }
   }
   assert.equal(game2.world.tick, 420);
}
const trial = game(2);
action(trial, 'jump');
action(trial, 'dock');
action(trial, 'confirm');
trial.rebind = false;
while (trial.mode === 'LIVE') advance(trial, B[400]);
assert.equal(trial.world.delivered, 514);
while (trial.mode === 'POWER') advance(trial);
assert.equal(trial.mode, 'COMPLETE');
console.log('PASS  30/60/72/90 Hz and holding through the finish');
