// CHRONOS / Three bays. One course scene, one animation loop.
import * as cg from '../render/core/cg.js';
import { ControllerBeam, controllerMatrix, buttonState, joyStickState } from '../render/core/controllerInput.js';
import { loadSound, playSoundAtPosition, resonance } from '../util/positional-audio.js';
import { action, active, advance, game, movable, pause, seek, target } from './chronos/campaign.js';
import { stepGate } from './chronos/gate.js';
import { droneTarget } from './chronos/reactor.js';
import { buildReactor } from './chronos/reactorBay.js';
import { buildGate } from './chronos/gateBay.js';
import { buildBay, eye, yaw, station } from './chronos/bay.js';
import { operators, desktopPose } from './chronos/operators.js';
import { controls } from './chronos/controls.js';

let cleanup = () => {};
export const deinit = () => cleanup();
export const onReload = async (scene, model, ctx) => {
   model.clear();
   await scene.init(model, ctx);
};

export const init = async (model, ctx = {}) => {
   model._chronosCleanup?.();
   const g = (ctx.version === 2 && ctx.game) || game();
   ctx.version = 2;
   ctx.game = g;
   pause(g);
   const root = model.add();
   let draw, people, ui, mission;
   const beam = new ControllerBeam(model, 'right');
   const veil = model.add('square').color(0, 0, 0).dull();
   const sound = {};
   for (const [event, note] of Object.entries({
      SEND: 'c4',
      DOCK: 'd4',
      LEAVE: 'g4',
      GRAB: 'e4',
      MISS: 'c3',
      LOCK: 'g5',
      DELIVER: 'c6',

      OPEN: 'g4',
      ENTER: 'd4',
      CLEAR: 'g5',
      GATE_COMPLETE: 'c6',
      LINK: 'g4',
      SEAT: 'e4',
      POWER_ON: 'c6',
   }))
      loadSound('media/sound/pianoNotes/' + note + '.mp3', (buffer) => (sound[event] = buffer));

   loadSound('media/sound/SFXs/demoPuzzle/SFX_Puzzle_Move_Mono_01.wav', (buffer) => (sound.PULL = buffer));

   let role = g.role,
      frame,
      lastVR = false,
      transition = 0,
      old = {},
      grab,
      waiting = true,
      tracked = false;
   const input = { claw: g.world.claw.slice(), lever: 0, actions: [], push: false, closed: false };
   function send(id) {
      if (transition > 0) return;
      if (id === 'center') {
         frame = null;
         return;
      }
      if (id === 'confirm') {
         input.press = g.role;
         input.pressEnd = model.time + 0.16;
      }
      if (id === 'confirm' && g.mode === 'READY B' && mission === 1) g.practice = input.claw;
      if (id === 'confirm' && g.mode === 'READY C') g.flight = input.drone;
      action(g, id);
      if (mission !== g.mission) {
         mount();
         if (id === 'next' || window.isXR()) transition = 0.18;
      } else if (g.role !== role) transition = 0.36;
      if (g.controlsChanged) resetInput();
   }
   function resetInput() {
      input.rehearsal = null;
      input.claw = (g.practice || g.world.claw).slice();
      input.drone = (g.flight || g.world.drone)?.slice();
      g.flight = null;
      input.closed = false;
      input.bound = false;
      ui?.reset();
      input.lever = 0;
      input.held = false;
      input.fired = false;
      input.actions = [];
      input.push = false;
      grab = null;
      old = {};
      waiting = true;
      g.controlsChanged = false;
      g.practice = null;
   }
   // Clay allocates a texture channel for each textBox. Release just the room's
   // channels before constructing the next set of signs and watch displays.
   let roomChannels = [];
   function unmount() {
      ui?.remove();
      if (window.txtrChannel) window.txtrChannel = window.txtrChannel.filter((c) => !roomChannels.includes(c));
      roomChannels = [];
   }
   function mount() {
      unmount();
      const used = window.txtrChannel?.slice() || [];
      root.clear();
      mission = g.mission;
      role = g.role;
      frame = null;
      eye.B = mission === 2 ? [-0.42, 1.55, 1.88] : [-0.57, 1.55, 1.6];
      yaw.B = mission === 2 ? -0.46 : Math.atan2(-0.51, 1.6);
      draw = mission === 1 ? buildBay(root) : mission === 2 ? buildGate(root) : buildReactor(root);
      people = operators(root, g);
      ui = controls(g, root, people, input, send);
      roomChannels = window.txtrChannel.filter((c) => !used.includes(c));
      resetInput();
   }
   mount();
   const position = (m) => m.slice(12, 15);

   // Like neon_city_2099, place the room once on entering each station.
   // In VR use only the initial yaw. Head tilt and movement remain live.
   function placeRoom(head, vr) {
      const origin = cg.mTranslate(position(head));
      const horizontal = cg.mRotateY(Math.atan2(head[8], head[10]));
      root.setMatrix(cg.mInverse(model.getGlobalMatrix()));
      if (vr) root.setMatrix(cg.mMultiply(root.getMatrix(), cg.mMultiply(origin, horizontal)));
      else {
         root.setMatrix(cg.mMultiply(root.getMatrix(), head));
         const zoom = Math.min(
            role === 'C' ? 1.98 : mission === 1 ? 1.65 : 1.52,
            (innerWidth / innerHeight) * (role === 'C' ? 1.17 : 1)
         );
         root
            .scale(zoom, zoom, 1)
            .turnX(role === 'C' ? 0.061 : mission === 1 ? 0.3 : mission === 3 ? 0.26 : 0.186);
      }
      root.turnY(-yaw[role]).move(cg.scale(eye[role], -1));
      frame = cg.mInverse(root.getGlobalMatrix());
   }

   function controllerInput(pose, dt) {
      const down = (hand, i) => !!buttonState[hand]?.[i]?.pressed;
      const b = {
         trigger: down('right', 0),
         grip: down('right', 1),
         ok: down('right', 4),
         back: down('right', 5),
         watch: down('left', 0),
         pause: down('left', 4),
         menu: down('left', 5),
      };
      const pressed = (k) => b[k] && !old[k];
      const hand = position(pose.right);
      beam.update();
      const hit = (node) => beam.hitRect(node.getGlobalMatrix());
      const choice = ui.hover(hit);
      // Release the old buttons before starting a new recording or resuming.
      if (waiting) {
         if (old.watch && !b.watch && g.mode === 'PAUSED') g.dial = false;
         waiting = Object.values(b).some(Boolean);
         return;
      }
      if (g.rebind || (input.bound && g.delay > 0)) {
         if (b.grip) grab = { start: hand, claw: input.claw.slice(), drone: input.drone?.slice() };
         if (!b.grip) grab = null;
         if (pressed('pause')) send('pause');
         else if (g.role !== 'C' || grab || input.bound) ui.squeeze(b.trigger);
         old = b;
         return;
      }
      if (pressed('back')) send('back');
      else if (pressed('pause')) send('pause');
      else if (pressed('ok')) send('confirm');
      else if (pressed('menu')) send('center');
      else if (pressed('watch')) {
         if (g.mode !== 'PAUSED') send('pause');
         if (g.mode === 'PAUSED' && g.before !== 'RECORD') g.dial = true;
      } else if (g.mode === 'PAUSED') {
         if (old.watch && !b.watch) g.dial = false;
         const x = joyStickState.left?.x || 0;
         if (Math.abs(x) > 0.2) seek(g, g.cursor + Math.sign(x) * Math.max(1, Math.round(160 * dt * x * x)));
         if (g.dial && b.grip) {
            const p = hit(people.dial);
            if (p) ui.turn(p[0], p[1]);
         } else ui.endTurn();
         if (pressed('trigger') && choice) send(choice);
      } else if (g.mode === 'POWER' && g.tail && input.closed) ui.squeeze(b.trigger);
      else if (pressed('trigger') && choice && !grab && !input.closed) send(choice);
      else if (movable(g)) {
         if (pressed('grip') || (role !== 'A' && b.grip && !grab)) {
            if (role === 'C') grab = { start: hand, drone: input.drone.slice() };
            else if (role === 'B') grab = { start: hand, claw: input.claw.slice() };
            else if (cg.distance(hand, cg.mTransform(station('A'), [0.235, 1.155, -0.478])) < 0.115)
               grab = { start: hand };
         }
         if (!b.grip) {
            grab = null;
            input.held = false;
         }
         if (grab) {
            // Grip stores a starting point. Only the movement since then counts.
            const d = cg.subtract(hand, grab.start);
            if (role === 'A') ui.lever((-Math.sin(yaw.A) * d[0] - Math.cos(yaw.A) * d[2]) / 0.16);
            else if (role === 'C')
               input.drone = droneTarget([-0.4, grab.drone[1] + 1.4 * d[1], grab.drone[2] + 2 * d[2]]);
            else input.claw = target(g, cg.add(grab.claw, [2 * d[0], 1.3 * d[1], 2 * d[2]]));
         }
         if (role === 'B' || role === 'C') ui.squeeze(b.trigger);
      }
      old = b;
   }

   model._chronosCleanup = cleanup = () => {
      unmount();
      delete model._chronosCleanup;
   };
   model.animate(() => {
      let dt = model.deltaTime;
      if (dt > 0.55) {
         pause(g);
         dt = 0;
      }
      const vr = window.isXR();
      if (vr !== lastVR) {
         pause(g);
         resetInput();
         frame = null;
         lastVR = vr;
      }
      if (transition > 0) {
         transition = Math.max(0, transition - dt);
         if (transition <= 0.18 && role !== g.role) {
            role = g.role;
            frame = null;
         }
      }
      const head = clay.root().inverseViewMatrix(0).slice();
      if (vr) {
         const right = clay.root().inverseViewMatrix(1);
         for (let i = 12; i < 15; i++) head[i] = (head[i] + right[i]) / 2;
      }
      if (!frame) placeRoom(head, vr);
      veil
         .setMatrix(cg.mMultiply(cg.mInverse(model.getGlobalMatrix()), head))
         .move(0, 0, -0.15)
         .scale(0.65, 0.65, 1)
         .opacity(1 - Math.abs(transition - 0.18) / 0.18);
      if (g.controlsChanged) resetInput();
      const ready =
         !vr ||
         (controllerMatrix.left?.length === 16 &&
            controllerMatrix.right?.length === 16 &&
            clay.xrFrame?.session.inputSources.length >= 2 &&
            !window.handtracking);
      if (!ready && tracked) {
         pause(g);
         resetInput();
      }
      tracked = ready;
      let pose;
      if (vr && ready) {
         pose = {
            head: cg.mMultiply(frame, head),
            left: cg.mMultiply(frame, controllerMatrix.left),
            right: cg.mMultiply(frame, controllerMatrix.right),
         };
         if (!transition) controllerInput(pose, dt);
      }
      if (!vr && !transition) ui.keyboard(dt);
      beam.isEnabled = vr && ready;
      if (!beam.isEnabled) beam.update();
      if (model.time > input.pressEnd) input.press = null;
      if (!input.held) {
         input.lever = Math.max(0, input.lever - dt / 0.15);
         if (input.lever < 0.2) input.fired = false;
      }
      if (!ready || transition > 0 || g.rebind) dt = 0;
      if (g.delay > 0 && active(g)) {
         g.delay = Math.max(0, g.delay - dt);
         dt = 0;
      }
      if (mission === 2 && g.mode === 'READY B') {
         g.time += 60 * dt;
         while (g.time >= 1) {
            g.time--;
            input.rehearsal = stepGate(input.rehearsal || g.world, null, input, true);
            input.actions = [];
         }
      }
      if (active(g)) {
         // At 30 frames per second, for example, take two steps per drawing.
         g.time += 60 * dt;
         while (g.time >= 1 && active(g)) {
            g.time--;
            const record = {
               lever: input.lever,
               push: input.push,
               claw: input.claw.slice(),
               actions: input.actions,
               drone: input.drone,
               beamHeld: input.closed,
               wave: g.world.tick + 1 - g.wave,
               pose,
            };
            input.actions = [];
            input.push = false;
            for (const event of advance(g, record)) {
               if (sound[event] && resonance) playSoundAtPosition(sound[event], position(head));
               if (
                  vr &&
                  ['LOCK', 'GRAB', 'SEND', 'LEAVE', 'PULL', 'CLEAR', 'LINK', 'SEAT', 'POWER_ON'].includes(event)
               ) {
                  const right = Array.from(clay.xrFrame.session.inputSources).find(
                     (s) => s.handedness === 'right'
                  );
                  if (right?.gamepad?.hapticActuators?.length) window.vibrate?.('right', 0.4, 30);
               }
            }
         }
      }
      let w = g.world;
      if (g.mode === 'READY B')
         w = mission === 2 ? input.rehearsal || w : { ...w, claw: input.claw, closed: input.closed };
      if (g.mode === 'READY C') w = { ...w, drone: input.drone, beamHeld: input.closed };
      const frozen = g.mode === 'PAUSED',
         watch = frozen && g.dial;
      input.viewing = frozen || g.mode === 'REPLAY' || g.mode === 'DEMO';
      input.ready = ready;
      const recorded = g[role][w.tick];
      const live =
         pose ||
         desktopPose(role, input.viewing && recorded ? recorded : { ...input, wave: w.tick - g.wave }, watch);
      draw(w, frozen, role, role === 'B' && movable(g), g, input);
      people.draw(g, role, w, live, input, watch);
      ui.update(vr, ready);
   });
};
