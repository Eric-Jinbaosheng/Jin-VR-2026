// Same module loading pattern as tests/neon_city.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const source = await fs.readFile(new URL('../js/scenes/chronos/game.js', import.meta.url), 'utf8');
const { game, action, advance, sample, seek, pause, step, cellPosition } = await import(
   'data:text/javascript,' + encodeURIComponent(source)
);

function playTo(g, tick, input) {
   for (let i = g.world.tick + 1; i <= tick; i++) {
      advance(g, input && input(i));
      assert.equal(g.world.tick, i);
   }
}
function miss() {
   const g = game();
   action(g, 'jump');
   assert.equal(g.mode, 'PAUSED');
   assert.equal(g.world.tick, 492);
   assert.equal(g.world.late, 72);
   assert.equal(g.world.owner, 'GRIPPER');
   assert.equal(g.world.x, 1.07);
   return g;
}
const wait = game();
action(wait, 'story');
action(wait, 'confirm');
playTo(wait, 850, (i) => ({ push: i === 1 || i === 151 }));
assert.equal(wait.world.phase, 'DOCKED');
assert.equal(wait.world.dock, 181);
assert.equal(wait.mode, 'RECORD');

const first = game(),
   correct = sample(600);
action(first, 'story');
action(first, 'confirm');
playTo(first, 744, (i) => correct.A[i]);
assert.equal(first.mode, 'SAVED');
assert.equal(first.world.delivered, undefined);
action(first, 'confirm');
assert.equal(first.mode, 'READY B');
action(first, 'confirm');
playTo(first, 744, (i) => correct.B[i] || { claw: first.world.claw, actions: [] });
assert.equal(first.world.delivered, 744);
assert.equal(first.edits, 0);
console.log('PASS  Story, empty trip, ignored mid-trip push, first-try delivery');

const g = miss();
const oldA = g.A,
   oldB = g.B;
let w = game().world;
for (let i = 0; i <= 492; i++) {
   w = step(w, oldA[i], oldB[i]);
   assert.deepEqual(g.frames[i], w);
}
for (const k of [240, 396, 0, 492]) {
   seek(g, k);
   assert.deepEqual(g.world, g.frames[k]);
   assert.equal(g.edits, 0);
}
action(g, 'before');
assert.equal(g.world.tick, 419);
action(g, 'back');
assert.equal(g.world.tick, 492);
assert.equal(g.A, oldA);
assert.equal(g.B, oldB);
pause(g);
action(g, 'dock');
action(g, 'confirm');
assert.equal(g.A.length, 300);
playTo(g, 1164, (i) => ({ push: i === 600 }));
assert.deepEqual(g.B, sample().B);
assert.equal(g.frames[492].locked, 492);
assert.ok(g.frames[528].claw[1] > 1.43);
assert.equal(g.frames[744].delivered, 744);
assert.deepEqual(cellPosition(g.frames[744]), [2.14, 0.97, 0]);
assert.equal(g.frames.filter((f) => f.event === 'DELIVER').length, 1);
assert.equal(g.mode, 'COMPLETE');
assert.equal(g.edits, 1);
action(g, 'replay');
playTo(g, 1164);
assert.equal(g.world.delivered, 744);
assert.equal(g.edits, 1);
action(g, 'original');
playTo(g, 492);
assert.equal(g.world.late, 72);
assert.deepEqual(g.A, sample().A);
console.log('PASS  Miss at 492, preview and cancel, retake A, lock at 492, deliver at 744, both replays');

const b = miss(),
   aTrack = b.A;
action(b, 'dock');
action(b, 'B');
action(b, 'confirm');
const lower = (i) => ({ claw: [0, 1.255, 0], actions: i === 370 ? ['release'] : [] });
playTo(b, 564, lower);
assert.equal(b.A, aTrack);
assert.equal(b.world.locked, 370);
assert.equal(b.world.left, 420);
assert.equal(b.world.delivered, 564);
pause(b);
action(b, 'before');
action(b, 'confirm');
assert.equal(b.A.length, 419 + 1);
playTo(b, 644, (i) => ({ push: i === 500 }));
assert.equal(b.world.delivered, 644);
assert.equal(b.edits, 2);
assert.deepEqual(b.failed, sample());
action(b, 'retry');
assert.equal(b.A.length + b.B.length + b.frames.length, 0);
assert.equal(b.mode, 'READY A');
console.log('PASS  Retake B, second retake at departure, original recording preserved, retry');

const frames = miss().frames;
const release = (k, claw) => step(frames[k - 1], oldA[k], { claw, actions: ['release'] });
assert.equal(release(20, [0, 1.255, 0]).owner, 'RACK');
assert.equal(release(300, [0, 1.255, 0]).event, 'LOCK');
assert.equal(release(420, [0, 1.255, 0]).event, 'MISS');
for (const p of [
   [0.08, 1.255, 0],
   [0, 1.355, 0],
]) {
   const off = release(380, p);
   assert.equal(off.error, 'Align above socket');
   assert.equal(off.owner, 'GRIPPER');
   assert.equal(off.late, undefined);
   const grip = step(off, null, { claw: [0, 1.255, 0], actions: ['close'] });
   assert.equal(step(grip, null, lower(370)).event, 'LOCK');
}
console.log('PASS  Early release, same-frame dock/departure, horizontal and vertical misses, re-grip');

for (const hz of [30, 60, 72, 90]) {
   const demo = game();
   action(demo, 'demo');
   for (let i = 0; i < hz * 9 && demo.mode === 'DEMO'; i++) {
      demo.time += 60 / hz;
      while (demo.time >= 1) {
         demo.time--;
         advance(demo);
      }
   }
   assert.deepEqual(demo.frames, frames);
   assert.equal(demo.time, 0);
}
console.log('PASS  Same demo frames at 30, 60, 72 and 90 Hz');
