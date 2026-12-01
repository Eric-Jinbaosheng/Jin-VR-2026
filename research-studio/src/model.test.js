import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LAYOUT as l,
  newState,
  validate,
  registerDesk,
  measureDesk,
  screenCenter,
  restoreLayout,
} from './model.js';
import { floorPlan } from './plan.js';

test('reference dimensions, default fixtures and plan agree in metres', () => {
  assert.equal(validate(l), '');
  assert.equal((l.width * l.length).toFixed(2), '11.76');
  const plan = floorPlan(l);
  for (const label of ['3.4036 m', '3.4544 m', '房门', '衣柜', '窗', '书桌'])
    assert.ok(plan.includes(label));
});
test('door, window and furniture stay within editable room limits', () => {
  for (const change of [
    { doorX: l.closetX },
    { closetD: -0.3 },
    { deskX: 0 },
    { sill: l.height },
    { bedW: 9 },
    { length: NaN },
  ])
    assert.ok(validate({ ...l, ...change }));
  assert.equal(validate({ ...l, closetD: 0.62, deskH: 0.79, deskX: 2.55 }), '');
});
test('desk registration preserves scale, yaw, height and both model corners', () => {
  for (const angle of [0, 0.7, -1.4, Math.PI]) {
    const c = Math.cos(angle),
      s = Math.sin(angle),
      z = l.deskZ + l.deskD / 2;
    function world(x, z) {
      return { x: x * c + z * s + 0.4, y: l.deskH + 0.08, z: -x * s + z * c - 2.1 };
    }
    const transform = registerDesk(
      world(l.deskX - l.deskW / 2, z),
      world(l.deskX + l.deskW / 2, z),
      l,
    );
    for (const [key, expected] of Object.entries({ x: 0.4, y: 0.08, z: -2.1 }))
      assert.ok(Math.abs(transform[key] - expected) < 1e-10);
    assert.ok(Math.abs(Math.sin(transform.yaw) - s) < 1e-10);
    assert.ok(Math.abs(Math.cos(transform.yaw) - c) < 1e-10);
  }
  assert.equal(registerDesk({ x: 0, y: 0.75, z: 0 }, { x: 0.002, y: 0.75, z: 0 }, l), null);
  assert.equal(registerDesk(null, { x: 1.2, y: 0.75, z: 0 }, l), null);
});
test('all three displays have independent desk-relative placement and room bounds', () => {
  const s = newState(),
    original = screenCenter(s, 1);
  s.screens[0] = [20, -7, 22];
  assert.deepEqual(screenCenter(s, 0), [l.width - 0.2, 0.18, l.length - 0.05]);
  assert.deepEqual(screenCenter(s, 1), original);
  s.layout.deskH += 0.1;
  assert.ok(Math.abs(screenCenter(s, 1)[1] - original[1] - 0.1) < 1e-10);
});

test('a desk turned to a side wall aligns the room without rotating the window wall', () => {
  const layout = { ...l, deskYaw: 90, deskZ: 1.2 };
  assert.equal(validate(layout), '');
  const x = layout.deskX + layout.deskD / 2;
  const left = { x, y: layout.deskH, z: layout.deskZ + layout.deskW / 2 };
  const right = { x, y: layout.deskH, z: layout.deskZ - layout.deskW / 2 };
  const placement = registerDesk(left, right, layout);
  for (const key of ['x', 'y', 'z', 'yaw']) assert.ok(Math.abs(placement[key]) < 1e-10);
  assert.ok(validate({ ...layout, deskZ: 0.34 }));
});

test('old defaults adopt the observed layout and customized fixture groups keep their calibration', () => {
  const old = {
    ...l,
    deskW: 1.2,
    deskX: 2.48,
    deskZ: 0.48,
    bedX: 0.64,
    bedZ: 1.5,
    bedW: 1.02,
    bedD: 1.94,
    windowX: 1.46,
    windowW: 1.9,
    sill: 1.04,
    windowH: 1.2,
  };
  for (const key of ['chairX', 'chairZ', 'chairYaw', 'lampX', 'lampZ']) delete old[key];
  assert.deepEqual(restoreLayout(old, undefined), l);
  const custom = restoreLayout({ ...old, bedX: 0.81, deskH: 0.81 }, undefined);
  assert.equal(custom.bedX, 0.81);
  assert.equal(custom.bedW, 1.02);
  assert.equal(custom.deskX, 2.48);
  assert.equal(custom.deskH, 0.81);
  assert.equal(custom.windowX, l.windowX);
  assert.deepEqual(restoreLayout(custom, 2), custom);
  assert.ok(l.bedX + l.bedW / 2 < l.chairX - 0.28);
  assert.ok(Math.abs(l.deskX - l.windowX) + l.deskW / 2 < l.windowW / 2);
  assert.ok(l.lampX < l.windowX - l.windowW / 2 && l.chairX > l.deskX);
});

test('one-metre desk calibrates; existing layouts update the old estimated width only once', () => {
  const left = { x: -0.5, y: 0.75, z: 0 },
    right = { x: 0.5, y: 0.75, z: 0 };
  assert.equal(l.deskW, 1);
  assert.ok(registerDesk(left, right, l));
  const old = { ...l, deskW: 1.2, deskH: 0.82, deskYaw: 7, deskZ: 0.45 };
  assert.deepEqual(restoreLayout(old, 2), { ...old, deskW: 1 });
  assert.equal(restoreLayout({ ...old, deskW: 0.97 }, 2).deskW, 0.97);
  assert.equal(restoreLayout(old, 3).deskW, 1.2);
});

test('desk readout uses signed horizontal width and independent vertical error', () => {
  const left = { x: 0, y: 0.75, z: 0 };
  function measure(x, y, z) { return measureDesk(left, { x, y, z }, l); }
  const short = measure(0, 0.95, -0.8);
  assert.equal(short.span, 0.8);
  assert.ok(Math.abs(short.widthDelta + 0.2) < 1e-8);
  assert.ok(Math.abs(short.rise - 0.2) < 1e-8);
  assert.ok(short.hasDirection);
  const long = measure(1.12, 0.65, 0);
  assert.ok(long.widthDelta > 0 && long.rise < 0);
  assert.equal(measure(0.6, 0.75, 0.8).widthDelta, 0);
  assert.equal(measure(NaN, 0.75, 0), null);
});

test('measured desk widths place both ends without a reference-width or height gate', () => {
  const left = { x: 0.1, y: 0.72, z: -0.2 };
  for (const width of [0.42, 0.82, 1.24]) {
    const right = { x: left.x, y: 0.98, z: left.z - width };
    const pose = registerDesk(left, right, l);
    assert.equal(pose.deskW, width);
    for (const [corner, offset] of [[left, -width / 2], [right, width / 2]]) {
      const x = l.deskX + offset, z = l.deskZ + l.deskD / 2;
      assert.ok(Math.abs(pose.x + x * Math.cos(pose.yaw) + z * Math.sin(pose.yaw) - corner.x) < 1e-8);
      assert.ok(Math.abs(pose.z - x * Math.sin(pose.yaw) + z * Math.cos(pose.yaw) - corner.z) < 1e-8);
    }
    assert.ok(Math.abs(pose.y + l.deskH - (left.y + right.y) / 2) < 1e-8);
  }
});
