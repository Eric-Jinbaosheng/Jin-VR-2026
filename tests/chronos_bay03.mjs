import assert from 'node:assert/strict';
import { armTarget, stepReactor, reactorStart, reactorSample, beacon } from '../js/scenes/chronos/reactor.js';
import { action, game, advance, seek } from '../js/scenes/chronos/campaign.js';

function simulate({ A, B, C }) {
   let w = reactorStart(),
      n = 0;
   for (let k = 0; k <= 900 && !w.fault; k++) {
      w = stepReactor(w, A[k], B[k], C[k]);
      if (w.events.includes('POWER_ON')) n++;
   }
   assert.equal(n, w.power == null ? 0 : 1);
   return w;
}
let w = simulate(reactorSample());
assert.deepEqual(
   [w.dock, w.lock, w.pick, w.seat, w.tick, w.gap, w.fault, w.owner],
   [240, 329, 360, 600, 624, 13, 'LINK_LOST', 'SOCKET']
);
assert.equal(simulate(reactorSample(690)).power, 660);
assert.equal(simulate(reactorSample(690, 660)).fault, 'GROUND_LOST');
assert.equal(simulate(reactorSample(690, 661)).power, 660);
assert.equal(simulate(reactorSample(690, 780, 332)).fault, 'NEED_LINK');
assert.equal(simulate(reactorSample(690, 780, 331)).power, 660);
assert.equal(simulate(reactorSample(690, 411)).owner, 'GRIPPER');
assert.equal(simulate({ ...reactorSample(690), C: [] }).fault, 'NEED_LINK');
const fixed = reactorSample(690);
for (const input of fixed.C) input.drone = beacon(0);
w = simulate(fixed);
assert.equal(w.fault, 'LINK_LOST');
assert.ok(w.tick > 408 && w.tick < 600);
console.log(
   'PASS  Ground at 240, prelock 29/30, missing C, stationary C loses target at',
   w.tick,
   'and early dispatch 660/661'
);
const gap = (start, n) => {
   const tracks = reactorSample(690);
   for (let k = start; k < start + n; k++) tracks.C[k].beamHeld = false;
   return simulate(tracks);
};
assert.equal(gap(440, 12).power, 660);
assert.equal(gap(440, 13).tick, 452);
assert.equal(gap(360, 1).owner, 'ROVER');
assert.equal(gap(600, 1).owner, 'GRIPPER');
assert.equal(gap(660, 1).power, 661);
assert.equal(gap(660, 13).fault, 'LINK_LOST');
for (const p of [
   [0.61, 1.225, -0.48],
   [0.66, 1.27, -0.48],
   [0.66, 1.22, -0.48],
]) {
   const tracks = reactorSample(690);
   tracks.B[600].claw = p;
   const state = simulate(tracks);
   assert.equal(state.fault, 'ALIGN_SOCKET');
   assert.equal(state.owner, 'GRIPPER');
}
const moved = reactorSample(690);
const flight = structuredClone(moved.C);
for (let k = 409; k <= 493; k++) moved.B[k].claw = moved.B[408].claw;
assert.equal(simulate(moved).fault, 'LINK_LOST');
assert.deepEqual(moved.C, flight);
console.log(
   'PASS  Grace 12/13, invalid pickup, invalid release, socket tolerances, delayed power, retimed B breaks unchanged C'
);

const g = game(3),
   { A, B, C } = reactorSample(690);
action(g, 'story');
action(g, 'confirm');
while (g.mode === 'RECORD') advance(g, A[g.frames.length]);
assert.equal(g.world.tick, 780);
assert.equal(g.mode, 'SAVED');
action(g, 'confirm');
action(g, 'confirm');
while (g.mode === 'LIVE') advance(g, B[g.frames.length]);
assert.equal(g.mode, 'SAVED');
assert.equal(g.C.length, 0);
assert.equal(g.world.rehearsed, 660);
assert.equal(g.world.power, undefined);
action(g, 'confirm');
action(g, 'confirm');
assert.equal(g.world.tick, -1);
assert.equal(g.world.owner, 'ROVER');
assert.equal(g.world.armed, false);
while (g.mode === 'LIVE') advance(g, C[g.frames.length]);
assert.equal(g.world.power, 660);
assert.equal(g.edits, 0);
assert.ok(!g.failed);
console.log('PASS  Story from empty tracks, B practice never supplies C, first try live power');

action(g, 'jump');
const partners = structuredClone([g.A, g.B]);
action(g, 'dock');
assert.equal(g.cut, 570);
assert.equal(g.selected, 'C');
action(g, 'confirm');
assert.equal(g.world.tick, 569);
assert.equal(g.rebind, true);
advance(g, C[570]);
assert.equal(g.world.tick, 569);
g.rebind = false;
while (g.mode === 'LIVE') advance(g, C[g.frames.length]);
assert.equal(g.world.power, 660);
assert.deepEqual([g.A, g.B], partners);
assert.equal(g.failed.C[612].beamHeld, false);
assert.equal(g.success.C[612].beamHeld, true);
for (let i = 0; i < 2; i++) {
   action(g, 'original');
   while (g.mode === 'DEMO') advance(g);
   assert.equal(g.world.tick, 624);
   action(g, 'replay');
   while (g.mode === 'REPLAY') advance(g);
   assert.equal(g.world.power, 660);
}
console.log('PASS  Take C at 570, A and B unchanged, Original 624, Replay 660 twice');

action(g, 'replay');
while (g.world.tick < 500) advance(g);
action(g, 'pause');
seek(g, 450);
action(g, 'A');
action(g, 'confirm');
advance(g, { push: true });
assert.equal(g.world.fault, 'GROUND_LOST');
assert.equal(g.world.owner, 'GRIPPER');
action(g, 'dock');
action(g, 'confirm');
while (g.mode === 'LIVE') advance(g, A[g.frames.length]);
assert.equal(g.world.power, 660);
assert.equal(g.failed.C[612].beamHeld, false);
console.log('PASS  Two more retakes at A, ground loss does not destroy cell or overwrite first failure');
const tail = game(3);
action(tail, 'jump');
action(tail, 'dock');
action(tail, 'confirm');
tail.rebind = false;
tail.delay = 0;
for (let k = 570; k <= 690; k++) advance(tail, C[k]);
assert.equal(tail.world.power, 660);
assert.equal(tail.success.C[689].beamHeld, true);
assert.equal(tail.success.C[690].beamHeld, false);
assert.equal(tail.failed.C[612].beamHeld, false);
console.log('PASS  Actual pilot release at 690 recorded after the relay latches at 660');

const carrying = { owner: 'GRIPPER', claw: [0, 1.225, 0] };
assert.deepEqual(armTarget([0.66, 1.225, -0.48], carrying), carrying.claw);
assert.deepEqual(armTarget([0.35, 1.225, -0.21], carrying), carrying.claw);
carrying.claw = armTarget([0, 1.435, 0], carrying);
assert.deepEqual(armTarget([0.33, 1.225, -0.24], carrying), [0.33, 1.305, -0.24]);
carrying.claw = armTarget([0.66, 1.435, -0.48], carrying);
assert.deepEqual(armTarget([0.66, 1.225, -0.48], carrying), [0.66, 1.225, -0.48]);
console.log('PASS  The arm cannot skip the lifting motion with a single large drag');
