// Small desktop panel like the other homework scenes. The same actions are
// available in VR on Clay squares selected with ControllerBeam.
import * as cg from '../../render/core/cg.js';
import { droneTarget, offset } from './reactor.js';
import { clamp } from './game.js';
import { hint, seek, pause, available, roles, movable, target, canSave, titles, canSeek } from './campaign.js';
import { station, white, dark, steel, orange, pi } from './bay.js';

function choices(g) {
   if (g.mode === 'SELECT')
      return titles
         .slice(1)
         .map((_, i) => 'bay' + (i + 1))
         .concat('home');
   if (g.mode === 'MENU') return ['story', 'demo', 'jump', 'example', 'missions', 'center'];
   if (g.mode === 'COMPLETE')
      return [
         ...(titles[g.mission + 1] ? ['next'] : []),
         'replay',
         ...(g.failed ? ['original'] : []),
         'retry',
         'missions',
         'home',
      ];
   if (g.mode === 'PAUSED' && g.mission > 1 && g.before !== 'RECORD') {
      const failed = g.frames.at(-1)?.fault;
      return [
         'dock',
         'before',
         'watch',
         ...available(g),
         ...(g.selected ? ['confirm'] : failed ? [] : ['resume']),
         'redo',
         'back',
         ...(g.success ? ['replay'] : []),
         'retry',
         'home',
      ];
   }
   if (canSave(g)) return ['confirm', 'pause', 'home'];
   if (g.mode === 'PAUSED') {
      if (g.before === 'RECORD') return ['resume', 'redo', 'retry'];
      return ['dock', 'before', 'watch', 'A', 'B', g.selected ? 'confirm' : 'resume', 'redo', 'back', 'retry'];
   }
   if (g.mode === 'SAVED' || g.mode.startsWith('READY')) return ['confirm', 'home'];
   if (g.delay > 0) return [];
   return ['pause', 'home'];
}
const names = {
   story: 'Story',
   missions: 'Missions',
   center: 'Recenter',
   demo: 'Demo',
   jump: 'Jump to miss',
   example: 'Sample A',
   pause: 'Freeze',
   resume: 'Resume',
   before: 'Before exit',
   dock: 'At dock',
   watch: 'Watch',
   A: 'Take A',
   B: 'Take B',
   C: 'Take C',
   confirm: 'Confirm',
   back: 'Cancel',
   redo: 'Redo',
   home: 'Menu',
   retry: 'Retry',
   replay: 'Replay',
   original: 'Original',
};

function titleFor(g, id) {
   if (id.startsWith('bay')) return '0' + id.slice(3) + ' ' + titles[+id.slice(3)];
   if (id === 'next') return 'Next · ' + titles[g.mission + 1];
   if (g.mission === 3) {
      if (id === 'jump') return 'Jump to link loss';
      if (id === 'dock') return g.frames.at(-1)?.fault === 'LINK_LOST' ? 'Before loss' : 'Repair';
      if (id === 'before') return 'Before transfer';
      if (id === 'confirm' && g.mode === 'SAVED' && g.stage === 'transfer') return 'Record C';
      if (id === 'confirm' && g.mode === 'READY C') return 'GO';
   }
   if (g.mission === 2) {
      if (id === 'dock' && g.frames.at(-1)?.fix !== 'B') return 'Repair';
      const gate = {
         jump: 'Jump to gate stop',
         example: 'Sample B',
         dock: 'Before release',
         before: 'Before dispatch',
      };
      if (gate[id]) return gate[id];
      if (id === 'confirm')
         return (
            { 'READY B': 'REC B', RECORD: 'Save B', SAVED: 'Switch to A', 'READY A': 'Start A' }[g.mode] ||
            'Confirm'
         );
   }
   if (id === 'confirm')
      return { 'READY A': 'Record A', 'READY B': 'Start B', SAVED: 'Switch to B' }[g.mode] || 'Confirm';
   return names[id];
}
export function controls(g, root, people, input, send) {
   const header = document.getElementById('header');
   const visibility = header.style.visibility;
   const ui = document.createElement('section');
   ui.id = 'chronos';
   ui.style.cssText =
      'position:fixed;z-index:8;bottom:12px;left:50%;transform:translateX(-50%);width:max-content;max-width:94vw;text-align:center;background:#081726ed;color:#e0f7ff;border:1px solid #6fcde1;border-radius:9px;padding:10px 15px;font:14px system-ui';
   ui.innerHTML =
      '<b style="color:#75f1ff">CHRONOS · BAY 01</b> &nbsp; <span></span><div style="margin:6px 0"></div><input type="range" aria-label="Rewind" min="0" step="1" style="width:95%"><br><small></small>';
   document.body.appendChild(ui);
   const slider = ui.querySelector('input'),
      row = ui.querySelector('div');
   slider.oninput = () => seek(g, +slider.value);
   slider.onchange = () => slider.blur();
   const keys = {};
   let drag,
      turnAngle,
      turnTick,
      lastMenu = '',
      items = [],
      hidden = false;
   const menu = root.add(),
      pads = [];
   for (let i = 0; i < 12; i++) {
      const group = menu.add();
      const node = group.add('square').scale(0.104, 0.039, 1).color(steel).dull();
      const text = group.add('label').info(' ').color(white).dull();
      pads.push({ group, node, text });
   }
   const echoHit = {};
   const leverHit = people.lever.add('square').turnX(-0.5).scale(0.14, 0.08, 1).opacity(0);
   const buttonHit = {};
   for (const role of roles(g)) {
      echoHit[role] = root
         .add('square')
         .opacity(0)
         .setMatrix(station(role))
         .move(0, 1.34, -0.05)
         .scale(0.31, 0.42, 1);
      buttonHit[role] = people.buttons[role]
         .add('square')
         .move(0, 0.054, 0)
         .turnX(-pi / 2)
         .scale(0.104, 0.104, 1)
         .opacity(0);
   }
   const pickRole = (hit) => available(g).find((r) => (r !== g.role && hit(echoHit[r])) || hit(buttonHit[r]));
   ui.querySelector('b').textContent = 'CHRONOS · BAY 0' + g.mission + ' / ' + titles[g.mission];
   function update(vr, ready) {
      ui.hidden = vr || hidden;
      const w = g.world,
         k = w.tick;
      const t = (Math.max(0, k) / 60).toFixed(1);
      const message = (g.example ? 'Sample · ' : '') + g.role + ' · ' + t + ' s · ' + hint(g);
      ui.querySelector('span').textContent = message;
      slider.hidden = !canSeek(g);
      slider.nextElementSibling.hidden = slider.hidden;
      if (!slider.hidden) {
         slider.max = Math.max(0, g.frames.length - 1);
         slider.value = g.cursor;
      }
      let help = 'Enter · Confirm     /     H · Hide controls';
      if (g.mode === 'MENU')
         help = 'Story · Record both stations     /     Demo · Rewind a miss     /     H · Hide menus';
      if (g.mode === 'DEMO') help = 'Sample recording · Watch the car and the claw. The watch opens on a miss.';
      if (g.mode === 'PAUSED')
         help =
            g.before === 'RECORD'
               ? 'F · Resume recording'
               : 'J · At dock   /   Arrows · Scrub   /   A or B · Choose   /   Enter · Take over   /   Esc · Cancel';
      if (g.mode === 'RECORD' || g.mode === 'LIVE' || g.mode === 'READY B') {
         const [x, y, z] = input.claw;
         const offset = w.owner === 'RACK' ? Math.hypot(x - 0.66, z + 0.48) : Math.hypot(x, z);
         help =
            g.role === 'A'
               ? 'V · Wave   /   W · Push lever   /   F · Freeze'
               : 'Drag or arrows · Move   /   Q ↓ E ↑   /   Space · Grip   /   Offset ' +
                 Math.round(100 * offset) +
                 ' cm   /   Height ' +
                 Math.round((y - 1.225) * 100) +
                 ' cm';
      }
      if (g.mode === 'COMPLETE')
         help = 'Delivered in ' + (w.delivered / 60).toFixed(1) + ' s · Corrections ' + g.edits;
      if (g.mission === 2) {
         if (g.mode === 'DEMO') help = 'Watch the rear wheel as B releases the gate.';
         if (g.mode === 'READY B' || g.mode === 'RECORD' || (g.mode === 'LIVE' && g.role === 'B'))
            help = 'Q lower · Space grip · E lift · Hold Space until both sensors clear';
         if (g.mode === 'PAUSED' && canSeek(g))
            help =
               (w.shortBy ? 'Tail needs ' + (w.shortBy / 60).toFixed(2) + ' s · ' : '') +
               'J repair / K dispatch A · Arrows scrub · A / B choose · Enter confirm · Esc cancel';
      }
      if (g.mission === 3) {
         if (g.mode === 'MENU') help = 'A grounds the rover · B moves the cell · C maintains the beam';
         if (g.mode === 'DEMO')
            help = 'Two recorded operators · Follow the beacon and keep the link until the ring closes';
         const cm = (n) => Math.round(n * 100);
         if (g.role === 'B' && movable(g)) {
            const errors = offset(input.claw);
            if (w.owner === 'GRIPPER')
               help =
                  'Move right and away · Q lower · Offset ' +
                  cm(errors.horizontal) +
                  ' cm · Height ' +
                  cm(errors.height) +
                  ' cm';
            if (g.stage === 'transfer') help = 'Practice link · C required   /   ' + help;
         }
         if (g.role === 'C' && (movable(g) || g.mode === 'PAUSED' || g.mode === 'DEMO')) {
            const d = g.mode === 'READY C' ? input.drone : w.drone;
            const dy = cm(w.target[1] - d[1]),
               dz = cm(w.target[2] - d[2]);
            help =
               'Drag / arrows · Space beam · ΔY ' +
               dy +
               ' cm · ΔZ ' +
               dz +
               ' cm · Lock ' +
               Math.min(w.streak, 30) +
               '/30 · Grace ' +
               Math.min(w.gap, 12) +
               '/12';
         }
         if (canSeek(g)) {
            help =
               'J repair · Arrows scrub · ' + available(g).join(' / ') + ' choose · Enter confirm · Esc cancel';
            if (w.fault === 'ALIGN_SOCKET')
               help +=
                  ' · Offset ' +
                  cm(offset(w.claw).horizontal) +
                  ' cm · Height ' +
                  cm(offset(w.claw).height) +
                  ' cm';
            if (w.fault === 'LINK_LOST')
               help +=
                  ' · ΔY ' + cm(w.target[1] - w.drone[1]) + ' cm · ΔZ ' + cm(w.target[2] - w.drone[2]) + ' cm';
         }
      }
      if (g.rebind) help = 'Match the recorded grip · Hold Space through the countdown';
      ui.querySelector('small').textContent = help;
      const list = choices(g);
      const key = list.join(',') + g.mode + g.selected + g.mission;
      if (lastMenu !== key) {
         items = list;
         row.innerHTML = '';
         for (const [i, id] of items.entries()) {
            const b = document.createElement('button');
            const text = titleFor(g, id);
            b.textContent = text;
            b.style.cssText =
               'margin:2px;border-radius:4px;padding:5px 10px;cursor:pointer;border:1px solid #7c9db1;background:#173148;color:white';
            if (id === g.selected || id === 'confirm' || id === 'story') b.style.background = '#ac5119';
            b.onclick = () => {
               b.blur();
               send(id);
            };
            row.appendChild(b);
            const title = id === 'jump' ? 'Skip' : id === 'next' ? 'Next' : text;
            pads[i].text
               .info(title)
               .identity()
               .move(0, 0, 0.004)
               .scale(Math.min(0.025, 0.184 / title.length));
         }
         lastMenu = key;
      }
      // Keep the controls to the side while the player aims at the socket.
      menu.setMatrix(station(g.role));
      if (items[0] === 'pause') menu.move(-0.55, 1.25, -0.82).turnY(0.54);
      else if (g.mode === 'PAUSED') menu.move(0.73, 1.59, -0.84).turnY(-0.72);
      else menu.move(0, 1.15, -0.8);
      for (let i = 0; i < pads.length; i++) {
         const cols = items.length > 4 ? 3 : Math.max(1, items.length);
         pads[i].group
            .identity()
            .move(((i % cols) - (cols - 1) / 2) * 0.232, 0.1 - 0.092 * Math.floor(i / cols), 0)
            .turnX(-0.39)
            .scale(vr && ready && i < items.length ? 1 : 0);
      }
   }
   function hover(hit) {
      let selected = '';
      for (let i = 0; i < items.length; i++) {
         const over = hit(pads[i].node);
         if (over) selected = items[i];
         pads[i].node.color(over || g.selected === items[i] ? orange : dark);
      }
      if (selected) return selected;
      if (canSeek(g) && !g.dial) return pickRole(hit);
      if (g.mode.startsWith('READY') && hit(buttonHit[g.role])) return 'confirm';
   }
   function lever(x) {
      if (!['LIVE', 'RECORD'].includes(g.mode) || g.role !== 'A' || g.delay > 0) return;
      input.held = true;
      input.lever = clamp(x, 0, 1);
      if (x > 0.85 && !input.fired) {
         input.fired = true;
         input.push = true;
      }
   }
   function squeeze(on) {
      if (g.rebind) {
         if (on) {
            g.rebind = false;
            input.closed = true;
            input.bound = true;
         }
         return;
      }
      if (input.bound && g.delay > 0 && !on) {
         g.rebind = true;
         g.delay = 3;
         input.closed = false;
         input.bound = false;
         return;
      }
      if (g.role === 'C' && (movable(g) || (g.mode === 'POWER' && g.tail))) {
         input.closed = on;
         return;
      }
      if (!movable(g) || g.role !== 'B' || (g.mission === 1 && g.mode !== 'LIVE') || input.closed === on) return;
      input.closed = on;
      input.actions.push(on ? 'close' : 'release');
   }
   function turn(x, y) {
      if (Math.hypot(x, y) < 0.035 || Math.hypot(x, y) > 0.14) return;
      const a = Math.atan2(y, x);
      if (turnAngle === undefined) turnTick = g.cursor;
      else {
         let change = a - turnAngle;
         if (change > pi) change -= 2 * pi;
         if (change < -pi) change += 2 * pi;
         turnTick = clamp(turnTick - (480 * change) / (2 * pi), 0, g.frames.length - 1);
         const dock = g.frames.at(-1)?.dock;
         seek(g, Math.abs(turnTick - dock) < 7 ? dock : turnTick);
      }
      turnAngle = a;
   }
   function endTurn() {
      turnAngle = undefined;
   }
   function keyboard(dt) {
      if (g.mode === 'PAUSED') {
         if (keys.ArrowRight || keys.ArrowLeft)
            seek(g, g.cursor + Math.max(1, Math.round(dt * 65)) * (keys.ArrowRight ? 1 : -1));
         return;
      }
      if (g.role === 'A' || !movable(g)) return;
      const [x, y, z] = input.claw,
         speed = dt * 0.34;
      const diff = (a, b) => speed * ((keys[a] ? 1 : 0) - (keys[b] ? 1 : 0));
      if (g.role === 'C') {
         const [, height, lateral] = input.drone;
         input.drone = droneTarget([
            -0.4,
            height + 0.66 * diff('ArrowUp', 'ArrowDown'),
            lateral + diff('ArrowRight', 'ArrowLeft'),
         ]);
         return;
      }
      input.claw = target(g, [
         x + diff('ArrowRight', 'ArrowLeft'),
         y + diff('KeyE', 'KeyQ'),
         z + diff('ArrowDown', 'ArrowUp'),
      ]);
   }

   const commands = {
      Enter: 'confirm',
      Escape: 'back',
      KeyF: 'pause',
      KeyJ: 'dock',
      KeyK: 'before',
      KeyT: 'watch',
      KeyV: 'wave',
      KeyA: 'A',
      KeyB: 'B',
      KeyC: 'C',
   };
   function key(e) {
      if (window.isXR() || e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.code;
      if (e.target.isContentEditable || e.target.tagName === 'TEXTAREA' || (k === 'KeyC' && g.mission !== 3))
         return;
      if (
         !commands[k] &&
         !['Space', 'KeyW', 'KeyQ', 'KeyE', 'KeyH', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)
      )
         return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      const on = e.type === 'keydown';
      keys[k] = on;
      if (k === 'Space') squeeze(on);
      if (k === 'KeyW') {
         if (on) lever(1);
         else input.held = false;
      }
      if (on && k === 'KeyH') {
         hidden = !hidden;
         header.style.visibility = hidden ? 'hidden' : visibility;
      }
      if (on && commands[k]) send(commands[k]);
   }
   function mouse(e) {
      if (window.isXR()) return;
      if (e.type === 'mouseup') {
         if (drag) input.held = false;
         drag = null;
         endTurn();
         return;
      }
      if (e.type === 'mousedown' && e.target.tagName !== 'CANVAS') return;
      if (e.type === 'mousemove' && !drag) return;
      const x = e.clientX,
         y = e.clientY;
      const ray = cg.mMultiply(
         clay.root().inverseViewMatrix(0),
         cg.mAimZ([(innerWidth - 2 * x) / innerHeight, (2 * y) / innerHeight - 1, 1])
      );
      const hit = (n) => cg.mHitRect(ray, n.getGlobalMatrix());
      if (e.type === 'mousedown') {
         if (g.mode === 'PAUSED') {
            if (!g.dial && pickRole(hit)) send(pickRole(hit));
            else if (g.dial) drag = { type: 'dial' };
         } else if (g.mode.startsWith('READY') && hit(buttonHit[g.role])) send('confirm');
         else if (g.role === 'C' && movable(g)) drag = { type: 'flight', x, y, start: input.drone };
         else if (g.role === 'B' && movable(g)) drag = { type: 'arm', x, y, start: input.claw };
         else if (g.role === 'A' && hit(leverHit)) drag = { type: 'lever', y };
      }
      if (!drag) return;
      e.stopPropagation();
      if (drag.type === 'lever') lever((drag.y - y) / (0.16 * innerHeight));
      if (drag.type === 'dial') {
         const uv = hit(people.dial);
         if (uv) turn(uv[0], uv[1]);
      }
      if (drag.type === 'flight') {
         input.drone = droneTarget([
            -0.4,
            drag.start[1] + (drag.y - y) / innerHeight,
            drag.start[2] + (1.6 * (x - drag.x)) / innerWidth,
         ]);
      }
      if (drag.type === 'arm') {
         const [a, b, c] = drag.start;
         input.claw = target(g, [
            a + (1.92 * (x - drag.x)) / innerWidth,
            b,
            c + (1.25 * (y - drag.y)) / innerHeight,
         ]);
      }
   }
   function wheel(e) {
      if (window.isXR() || e.target.tagName !== 'CANVAS') return;
      if (g.mode === 'PAUSED') seek(g, g.cursor - 4 * Math.sign(e.deltaY));
      else if (g.role === 'B' && movable(g)) {
         const [x, y, z] = input.claw;
         input.claw = target(g, [x, y - 0.02 * Math.sign(e.deltaY), z]);
      }
   }
   function reset() {
      for (const k in keys) keys[k] = false;
      drag = null;
      endTurn();
   }
   function blur(e) {
      if (e.target !== window) return;
      reset();
      pause(g);
   }
   const events = { keydown: key, keyup: key, mousedown: mouse, mousemove: mouse, mouseup: mouse, wheel, blur };
   for (const name in events) window.addEventListener(name, events[name], true);
   function remove() {
      ui.remove();
      header.style.visibility = visibility;
      for (const name in events) window.removeEventListener(name, events[name], true);
   }
   return { reset, update, hover, keyboard, turn, endTurn, lever, squeeze, remove };
}
