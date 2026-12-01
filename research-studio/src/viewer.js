import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRoom } from './room.js';
import { measureDesk, registerDesk, screenCenter, limit } from './model.js';
import { canvas } from './art.js';

export function viewer(state, actions) {
  const stage = document.querySelector('#scene');
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  stage.append(renderer.domElement);
  const scene = new T.Scene(),
    root = new T.Group();
  scene.add(root);
  const camera = new T.PerspectiveCamera(33, 1, 0.025, 70);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.minDistance = 2.0;
  controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI * 0.49;
  const hemi = new T.HemisphereLight('#fffdf6', '#d5d0c9', 2.5);
  scene.add(hemi);
  const key = new T.DirectionalLight('#fff4e4', 1.55);
  key.position.set(4, 7, 3);
  scene.add(key);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 20 });
  key.shadow.normalBias = 0.009;
  key.shadow.radius = 3;
  key.shadow.bias = -0.00025;
  const fill = new T.DirectionalLight('#d7f1e6', 0.65);
  fill.position.set(-2, 3, -3);
  scene.add(fill);
  let room = createRoom(root, state),
    immersive = false,
    paper = null,
    revision = 0,
    gesture = null,
    ready = false,
    leftCorner = null;
  const ray = new T.Raycaster(),
    mouse = new T.Vector2(),
    tmp = new T.Vector3();
  const dom = renderer.domElement;
  let needsFrame = true,
    perspective = '3d';
  controls.addEventListener('change', () => {
    needsFrame = true;
  });
  function update() {
    needsFrame = true;
    room.update(state, immersive, paper, revision);
    room.setEntry(!immersive && perspective === 'entry');
    root.updateMatrixWorld(true);
  }
  let renderedDeskWidth = state.layout.deskW;
  function rebuildRoom(layout = state.layout) {
    room.dispose();
    room = createRoom(root, { ...state, layout });
    renderedDeskWidth = layout.deskW;
    revision++;
    update();
  }
  function size() {
    if (immersive || !stage.clientWidth || !stage.clientHeight) return;
    needsFrame = true;
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    camera.aspect = stage.clientWidth / stage.clientHeight;
    camera.updateProjectionMatrix();
  }
  function home() {
    needsFrame = true;
    if (perspective === 'entry') {
      const l = state.layout;
      const eyeX = limit(l.doorX - l.doorW * 0.3, 0.1, l.width - 0.1);
      camera.position.set(eyeX, Math.min(1.58, l.height * 0.72), l.length + 0.05);
      controls.target.set(l.windowX - 0.1, Math.min(1.14, l.height * 0.51), 0.05);
      camera.fov = Math.min(
        98,
        Math.max(69, T.MathUtils.radToDeg(2 * Math.atan(1.27 / camera.aspect))),
      );
      camera.updateProjectionMatrix();
      camera.lookAt(controls.target);
      camera.updateMatrixWorld();
      return;
    }
    camera.fov = 33;
    camera.updateProjectionMatrix();
    const l = state.layout,
      target = new T.Vector3(l.width * 0.48, l.height * 0.35, l.length * 0.48);
    const direction = new T.Vector3(0.84, 0.75, 1.1).normalize();
    const effective = Math.min(1, camera.aspect / 1.13);
    const distance = (Math.max(l.width, l.length, l.height * 1.16) * 2.83) / effective;
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(direction, distance);
    controls.maxDistance = Math.max(16, distance * 1.8);
    controls.update();
  }
  let lastRatio = 0;
  new ResizeObserver(() => {
    if (!immersive) {
      size();
      const ratio = camera.aspect;
      if (perspective === 'entry' || !lastRatio || Math.abs(ratio - lastRatio) > 0.45) home();
      lastRatio = ratio;
    }
  }).observe(stage);
  size();
  home();
  update();
  function fromPointer(ev) {
    const rect = dom.getBoundingClientRect();
    mouse.set(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((ev.clientY - rect.top) / rect.height) * 2,
    );
    ray.setFromCamera(mouse, camera);
    return ray.ray;
  }
  function fromController(c) {
    c.updateWorldMatrix(true, false);
    ray.ray.origin.setFromMatrixPosition(c.matrixWorld);
    ray.ray.direction.set(0, 0, -1).transformDirection(c.matrixWorld);
    return ray.ray;
  }
  function pick(r) {
    ray.ray.copy(r);
    return ray.intersectObjects(
      room.objects().filter((o) => {
        for (let p = o; p; p = p.parent) if (!p.visible) return false;
        return true;
      }),
      false,
    )[0];
  }
  function wallUV(hit) {
    return [limit(hit.uv.x, 0, 1), limit(((1 - hit.uv.y) * 480 - 66) / 414, 0, 1)];
  }
  function down(r, owner) {
    if (gesture) return false;
    const hit = pick(r);
    if (!hit) return false;
    const { kind, id } = hit.object.userData.pick;
    if (kind === 'screen') {
      const local = root.worldToLocal(hit.point.clone());
      const p = screenCenter(state, id);
      gesture = { kind, id, owner, dist: hit.distance, offset: new T.Vector3(...p).sub(local) };
      actions.selectedScreen(id);
    } else if (kind === 'wall' && (1 - hit.uv.y) * 480 > 66 && state.wall === 'board') {
      gesture = { kind, owner };
      actions.startStroke(wallUV(hit));
    } else actions.activate(kind, id, hit.uv);
    return true;
  }
  function move(r, owner) {
    if (!gesture || gesture.owner !== owner) return;
    if (gesture.kind === 'screen') {
      r.at(gesture.dist, tmp);
      root.worldToLocal(tmp).add(gesture.offset);
      const l = state.layout;
      state.screens[gesture.id] = [
        limit(tmp.x, 0.2, l.width - 0.2) - l.deskX,
        limit(tmp.y, 0.18, l.height - 0.18) - l.deskH,
        limit(tmp.z, 0.05, l.length - 0.05) - l.deskZ,
      ];
      needsFrame = true;
      room.screens[gesture.id].position.fromArray(screenCenter(state, gesture.id));
      actions.screenReadout();
    } else {
      ray.ray.copy(r);
      const hit = ray.intersectObject(room.wall, false)[0];
      if (hit && (1 - hit.uv.y) * 480 >= 66) actions.extendStroke(wallUV(hit));
    }
  }
  function end(owner) {
    if (gesture?.owner !== owner) return;
    gesture = null;
    actions.persist();
  }
  let desktopOwner = null;
  dom.addEventListener(
    'pointerdown',
    (e) => {
      if (immersive || e.button !== 0) return;
      if (down(fromPointer(e), e.pointerId)) {
        desktopOwner = e.pointerId;
        controls.enabled = false;
        dom.setPointerCapture(e.pointerId);
        e.stopImmediatePropagation();
      }
    },
    { capture: true },
  );
  dom.addEventListener('pointermove', (e) => {
    if (desktopOwner === e.pointerId) move(fromPointer(e), e.pointerId);
  });
  function up(e) {
    if (desktopOwner === e.pointerId) {
      end(e.pointerId);
      desktopOwner = null;
      controls.enabled = !immersive && perspective !== 'entry';
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    dom.addEventListener(type, up);
  const hudCanvas = canvas(960, 252),
    hudMap = new T.CanvasTexture(hudCanvas);
  hudMap.colorSpace = T.SRGBColorSpace;
  const hud = new T.Mesh(
    new T.PlaneGeometry(0.72, 0.189),
    new T.MeshBasicMaterial({ map: hudMap, depthTest: false, depthWrite: false, toneMapped: false }),
  );
  hud.renderOrder = 10;
  hud.visible = false;
  scene.add(hud);
  let lastText = '';
  function instructions(title, reading, detail, action) {
    const key = [title, reading, detail, action].join('\n');
    if (key === lastText) return;
    lastText = key;
    const g = hudCanvas.getContext('2d');
    g.fillStyle = '#143934';
    g.fillRect(0, 0, 960, 252);
    g.fillStyle = '#aeead9';
    g.font = '600 30px system-ui';
    g.fillText(title, 30, 42, 900);
    g.fillStyle = '#fff8df';
    g.font = 'bold 49px system-ui';
    g.fillText(reading, 30, 110, 900);
    g.font = '32px system-ui';
    g.fillText(detail, 30, 169, 900);
    g.fillStyle = '#cde1d9';
    g.font = '28px system-ui';
    g.fillText(action, 30, 226, 900);
    hudMap.needsUpdate = true;
  }
  const leftMark = new T.Mesh(
    new T.SphereGeometry(0.012, 12, 8),
    new T.MeshBasicMaterial({ color: '#85ead8' }),
  );
  const tape = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
    new T.LineBasicMaterial({ color: '#85ead8' }),
  );
  tape.frustumCulled = false;
  leftMark.visible = tape.visible = false;
  scene.add(leftMark, tape);
  const probe = new T.Vector3();
  let measuringHand = null, retry = false, lastRead = 0, confirmationUntil = 0;
  const cm = (metres) => Math.round(Math.abs(metres) * 1000) / 10;
  function showMeasurement(sample, placed = false) {
    const width = cm(sample.widthDelta);
    const height = cm(sample.rise);
    const widthText = width ? `${sample.widthDelta < 0 ? '短' : '长'} ${width} cm` : '宽度吻合';
    const heightText = height ? `右角${sample.rise < 0 ? '低' : '高'} ${height} cm` : '两角同高';
    instructions(
      placed ? '已进入工作室' : `校准 2 / 2 · 参考桌宽 ${cm(state.layout.deskW)} cm`,
      placed ? `已采用实测桌宽 ${cm(sample.span)} cm` : `实测 ${cm(sample.span)} cm · ${widthText}`,
      heightText + (height > 10 ? '　· 桌面取两角平均高度' : ''),
      placed ? '按侧握键可重新校准' : sample.hasDirection ? '橙点对准右前角后，按扳机用这个宽度进入' :
        retry ? '两点太近，左角已保留。移到右前角再按扳机' : '用同一手柄把橙点移到右前桌角',
    );
  }
  function trackRight() {
    tape.visible = false;
    if (!measuringHand.grip.visible) {
      instructions('校准 2 / 2', '手柄定位暂时中断', '左角已固定，恢复后可继续', '把刚才的手柄移回头显能看见的位置');
      return;
    }
    measuringHand.dot.getWorldPosition(probe);
    const sample = measureDesk(leftCorner, probe, state.layout);
    if (!sample) return;
    const positions = tape.geometry.getAttribute('position');
    positions.setXYZ(0, leftCorner.x, leftCorner.y, leftCorner.z);
    positions.setXYZ(1, probe.x, probe.y, probe.z);
    positions.needsUpdate = true;
    tape.visible = true;
    const now = performance.now();
    if (now - lastRead >= 90) {
      showMeasurement(sample);
      lastRead = now;
    }
  }
  function calibrate() {
    if (gesture) end(gesture.owner);
    ready = false;
    root.visible = false;
    leftCorner = null;
    measuringHand = null;
    retry = false;
    confirmationUntil = lastRead = 0;
    leftMark.visible = tape.visible = false;
    hud.visible = true;
    instructions(
      '校准 1 / 2 · 按实测桌宽进入',
      '把橙点对准左前桌角',
      '选靠近身体的那条桌边，按一次扳机',
      '橙点在手柄前方，手柄无需碰到桌面',
    );
  }
  const controllers = [0, 1].map((i) => {
    const c = renderer.xr.getController(i),
      grip = renderer.xr.getControllerGrip(i);
    scene.add(c, grip);
    const dot = new T.Mesh(
      new T.SphereGeometry(0.012, 12, 8),
      new T.MeshBasicMaterial({ color: '#f29c51' }),
    );
    dot.position.z = -0.06;
    grip.add(dot);
    const hand = { grip, dot };
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, -1)]),
      new T.LineBasicMaterial({ color: '#6cc9af' }),
    );
    line.visible = false;
    c.add(line);
    c.addEventListener('selectstart', () => {
      if (!immersive) return;
      if (!ready) {
        if (measuringHand && measuringHand !== hand) return;
        if (!grip.visible) {
          if (!leftCorner) instructions('校准 1 / 2', '正在等待手柄定位', '让头显看见手柄上的橙点', '橙点对准左前桌角后按扳机');
          return;
        }
        const pt = dot.getWorldPosition(probe);
        if (!leftCorner) {
          leftCorner = pt.clone();
          measuringHand = hand;
          leftMark.position.copy(leftCorner);
          leftMark.visible = true;
          trackRight();
          return;
        }
        const sample = measureDesk(leftCorner, pt, state.layout);
        if (!sample) return;
        const reg = registerDesk(leftCorner, pt, state.layout);
        if (!reg) {
          retry = true;
          showMeasurement(sample);
          return;
        }
        if (reg.deskW !== state.layout.deskW) actions.adoptDeskWidth(reg.deskW);
        if (reg.deskW !== renderedDeskWidth) rebuildRoom({ ...state.layout, deskW: reg.deskW });
        root.rotation.set(0, reg.yaw, 0);
        root.position.set(reg.x, reg.y, reg.z);
        root.visible = true;
        root.updateMatrixWorld(true);
        ready = true;
        leftMark.visible = tape.visible = false;
        showMeasurement(sample, true);
        confirmationUntil = performance.now() + 3000;
        return;
      }
      down(fromController(c), c);
    });
    c.addEventListener('selectend', () => end(c));
    c.addEventListener('disconnected', () => {
      end(c);
      line.visible = false;
      if (immersive && !ready && measuringHand === hand) calibrate();
    });
    c.addEventListener('squeezestart', () => {
      if (immersive) calibrate();
    });
    return { c, hand, dot, line };
  });
  let pose = null,
    floorSpace = null;
  renderer.xr.addEventListener('sessionstart', () => {
    pose = {
      p: camera.position.clone(),
      q: camera.quaternion.clone(),
      target: controls.target.clone(),
    };
    immersive = true;
    controls.enabled = false;
    renderer.shadowMap.enabled = false;
    floorSpace = renderer.xr.getReferenceSpace();
    floorSpace?.addEventListener('reset', calibrate);
    camera.position.set(0, 0, 0);
    camera.quaternion.identity();
    camera.updateMatrixWorld();
    calibrate();
    update();
  });
  renderer.xr.addEventListener('sessionend', () => {
    floorSpace?.removeEventListener('reset', calibrate);
    floorSpace = null;
    if (gesture) end(gesture.owner);
    immersive = false;
    ready = false;
    root.visible = true;
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    if (renderedDeskWidth !== state.layout.deskW) rebuildRoom();
    hud.visible = false;
    leftMark.visible = tape.visible = false;
    for (const { dot, line } of controllers) dot.visible = line.visible = false;
    renderer.shadowMap.enabled = true;
    controls.enabled = perspective !== 'entry';
    if (pose) {
      camera.position.copy(pose.p);
      camera.quaternion.copy(pose.q);
      controls.target.copy(pose.target);
    }
    size();
    if (perspective === 'entry') home();
    else controls.update();
    update();
    actions.xrEnded();
  });
  let prev = 0;
  renderer.setAnimationLoop((t) => {
    const dt = Math.min(0.06, Math.max(0, (t - prev) / 1000));
    prev = t;
    if (!immersive && (!stage.clientWidth || stage.hidden)) return;
    if (
      !immersive &&
      !needsFrame &&
      !(state.mode === 'leisure' && state.sky === 'solar' && state.running)
    )
      return;
    needsFrame = false;
    room.tick(state, dt);
    if (immersive) {
      if (!ready && leftCorner) trackRight();
      hud.visible = !ready || performance.now() < confirmationUntil;
      if (hud.visible) {
        const eye = renderer.xr.getCamera();
        eye.getWorldPosition(hud.position);
        eye.getWorldQuaternion(hud.quaternion);
        hud.translateY(0.19);
        hud.translateZ(-0.88);
      }
      controllers.forEach(({ c, hand, dot, line }) => {
        dot.visible = !ready && (!measuringHand || measuringHand === hand);
        line.visible = ready && c.visible;
        if (!line.visible) return;
        const r = fromController(c);
        move(r, c);
        const hit = pick(r);
        line.scale.z = hit ? hit.distance : 2;
      });
    }
    renderer.render(scene, camera);
  });
  return {
    home,
    setPerspective(next) {
      if (immersive) return;
      const changed = perspective !== next;
      perspective = next;
      controls.enabled = next !== 'entry';
      size();
      if (changed || next === 'entry') home();
      update();
    },
    update,
    rebuild() {
      rebuildRoom();
      if (!immersive) home();
    },
    art(img) {
      paper = img;
      revision++;
      update();
    },
    dirtyWall() {
      revision++;
      update();
    },
    async enter() {
      const session = await navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: ['local-floor'],
      });
      try {
        await renderer.xr.setSession(session);
      } catch (e) {
        await session.end();
        throw e;
      }
    },
  };
}
