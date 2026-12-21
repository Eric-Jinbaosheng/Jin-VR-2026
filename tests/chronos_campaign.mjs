import assert from 'node:assert/strict';
import { game, advance, action, seek, available } from '../js/scenes/chronos/campaign.js';
import { sample } from '../js/scenes/chronos/game.js';
import { gateSample } from '../js/scenes/chronos/gate.js';
import { reactorSample, beacon } from '../js/scenes/chronos/reactor.js';

const dispatch = (g, ...ids) => ids.forEach((id) => action(g, id));
function finish(g, track) {
   g.delay = 0;
   g.rebind = false;
   for (let i = 0; i < 2000 && ['LIVE', 'POWER', 'DEMO', 'REPLAY', 'RECORD'].includes(g.mode); i++)
      advance(g, track?.[g.frames.length]);
}
const g = game();
for (let i = 0; i < 3; i++) {
   dispatch(g, 'jump', 'dock', 'confirm');
   finish(g, sample(600).A);
   assert.equal(g.mode, 'COMPLETE');
   assert.equal(g.world.delivered, 744);
   action(g, 'next');
   assert.deepEqual(
      [g.mission, g.role, g.mode, g.world.owner, g.world.tick, g.A.length, g.B.length, g.edits, g.time],
      [2, 'B', 'READY B', 'ROVER', -1, 0, 0, 0, 0]
   );
   dispatch(g, 'jump', 'dock', 'confirm');
   finish(g, gateSample(480).B);
   assert.equal(g.mode, 'COMPLETE');
   assert.equal(g.world.delivered, 514);
   action(g, 'next');
   assert.deepEqual(
      [g.mission, g.role, g.mode, g.world.owner, g.world.tick, g.C.length, g.frames.length, g.edits],
      [3, 'A', 'READY A', 'ROVER', -1, 0, 0, 0]
   );
   dispatch(g, 'jump', 'dock', 'confirm');
   finish(g, reactorSample(690).C);
   assert.equal(g.world.power, 660);
   assert.equal(g.mode, 'COMPLETE');
   action(g, 'retry');
   assert.equal(g.mode, 'READY A');
   assert.deepEqual(g.completed, { 1: true, 2: true, 3: true });
   assert.ok(!g.success && !g.failed && !g.world.beamHeld && !g.world.grounded);
   dispatch(g, 'home', 'missions', 'bay1');
   assert.equal(g.mission, 1);
   assert.equal(g.world.owner, 'RACK');
   assert.equal(g.C, undefined);
   assert.ok(!g.frames.length && !g.edits);
}
console.log('PASS  01 → 02 → 03 → Retry → 01 three times, fresh roles, clocks and cells');

for (const hz of [30, 60, 72, 90]) {
   const state = game(3);
   action(state, 'demo');
   const loop = () => {
      let time = 0;
      for (let frame = 0; frame < hz * 15 && ['DEMO', 'LIVE'].includes(state.mode); frame++) {
         time += 60 / hz;
         while (time >= 1) {
            time--;
            const k = state.frames.length;
            advance(state, { drone: beacon(1), beamHeld: k < 690 });
         }
      }
   };
   loop();
   assert.equal(state.world.fault, 'LINK_LOST');
   assert.equal(state.world.tick, 624);
   const original = structuredClone(state.failed);
   dispatch(state, 'dock', 'B', 'back');
   assert.equal(state.edits, 0);
   assert.equal(state.world.tick, 624);
   dispatch(state, 'dock', 'confirm');
   state.rebind = false;
   state.delay = 0;
   loop();
   assert.equal(state.world.power, 660);
   assert.deepEqual(state.failed, original);
}
console.log('PASS  Reactor loss and retake at 30/60/72/90 Hz, preview and cancel');

const trial = game(3);
dispatch(trial, 'example', 'confirm');
const tracks = reactorSample(690);
assert.deepEqual(available(trial), ['A', 'B']);
while (trial.frames.length < 450) advance(trial, tracks.B[trial.frames.length]);
dispatch(trial, 'pause', 'C');
assert.equal(trial.selected, '');
seek(trial, 411);
dispatch(trial, 'B', 'confirm');
assert.ok(trial.rebind && trial.world.owner === 'GRIPPER');
finish(trial, tracks.B);
assert.equal(trial.world.rehearsed, 660);
assert.ok(!trial.C.length && !trial.world.power);
dispatch(trial, 'confirm', 'confirm');
for (let k = 0; k < 412; k++) advance(trial, tracks.C[k]);
dispatch(trial, 'pause', 'B', 'confirm');
assert.equal(trial.stage, 'joint');
assert.ok(trial.rebind);
finish(trial, tracks.B);
assert.equal(trial.world.fault, 'LINK_LOST');
assert.equal(trial.world.tick, 424);
console.log('PASS  B retake during practice and live run, no simulated link in live, truncated C expires');

const copy = game(3);
dispatch(copy, 'jump', 'dock', 'confirm');
copy.rebind = false;
const frame = { drone: beacon(1), beamHeld: true, pose: { head: [1], left: [2], right: [3] } };
advance(copy, frame);
frame.drone[1] = 0;
frame.pose.right[0] = 0;
assert.equal(copy.C[570].pose.right[0], 3);
assert.deepEqual(copy.C[570].drone, beacon(1));
action(copy, 'pause');
const w = copy.world;
seek(copy, 200);
action(copy, 'back');
assert.equal(copy.world, w);
assert.ok(copy.rebind);
advance(copy, frame);
assert.equal(copy.world.tick, 570);
console.log('PASS  Independent hand matrices and pilot samples, pause while illuminating');
