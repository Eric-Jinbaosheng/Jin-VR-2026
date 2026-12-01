import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { landscape, monitor, wallArt, panelArt, canvas } from './art.js';
import { screenCenter, planets } from './model.js';

const palette = new Map();
function paint(hex) {
  if (!palette.has(hex))
    palette.set(hex, new T.MeshStandardMaterial({ color: hex, roughness: 0.78 }));
  return palette.get(hex);
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function mesh(parent, geo, mat, x, y, z) {
  const m = new T.Mesh(geo, typeof mat === 'string' ? paint(mat) : mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function box(p, x, y, z, w, h, d, mat, r = 0) {
  return mesh(
    p,
    r
      ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2))
      : new T.BoxGeometry(w, h, d),
    mat,
    x,
    y,
    z,
  );
}
function cylinder(p, x, y, z, rt, rb, h, mat) {
  return mesh(p, new T.CylinderGeometry(rt, rb, h, 24), mat, x, y, z);
}
function ball(p, x, y, z, r, mat) {
  return mesh(p, new T.SphereGeometry(r, 18, 12), mat, x, y, z);
}
function texture(c) {
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function surface(p, x, y, z, w, h, c, yaw = 0) {
  const mat = new T.MeshBasicMaterial({ map: texture(c), side: T.DoubleSide });
  const face = mesh(p, new T.PlaneGeometry(w, h), mat, x, y, z);
  face.castShadow = false;
  face.rotation.y = yaw;
  return face;
}
function replace(face, c) {
  face.material.map.dispose();
  face.material.map = texture(c);
  face.material.needsUpdate = true;
}
function clear(g) {
  const geos = new Set(),
    mats = new Set();
  g.traverse((o) => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material && ![...palette.values()].includes(o.material)) mats.add(o.material);
  });
  for (const geo of geos) geo.dispose();
  for (const m of mats) {
    m.map?.dispose();
    m.dispose();
  }
  g.clear();
}
function polyline(p, points, color) {
  const geometry = new T.BufferGeometry().setFromPoints(points.map((a) => new T.Vector3(...a)));
  const line = new T.Line(geometry, new T.LineBasicMaterial({ color }));
  p.add(line);
  return line;
}

// Seamless grey-green check, generated locally for the blanket.
function blanketMaterial() {
  const swatch = canvas(256, 256),
    g = swatch.getContext('2d');
  g.fillStyle = '#aeb9b7';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 4) {
    g.fillStyle = i % 8 === 0 ? '#ffffff0d' : '#2034330b';
    g.fillRect(i, 0, 1, 256);
    g.fillRect(0, i, 256, 1);
  }
  for (const i of [3, 8, 247, 252]) {
    g.fillStyle = '#e3e7daaa';
    g.fillRect(i, 0, 2, 256);
    g.fillRect(0, i, 256, 2);
  }
  const map = texture(swatch);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(5, 7);
  return new T.MeshStandardMaterial({ map, roughness: 1, side: T.DoubleSide });
}

function bedroom(shell, l) {
  const w = l.width,
    d = l.length,
    h = l.height;
  const wood = ['#916f54', '#98795e', '#92745b', '#9d7e63', '#8e7058'];
  box(shell, w / 2, -0.09, d / 2, w + 0.13, 0.17, d + 0.13, '#364e49', 0.03);
  // Stagger the joints between adjacent rows of oak floorboards.
  const rows = Math.ceil(d / 0.19);
  for (let j = 0; j < rows; j++) {
    const step = d / rows,
      ends = [0, (0.22 + (j % 4) * 0.14) * w, Math.min(w, (0.63 + (j % 3) * 0.08) * w), w];
    for (let k = 0; k < 3; k++)
      box(
        shell,
        (ends[k] + ends[k + 1]) / 2,
        -0.006,
        (j + 0.5) * step,
        ends[k + 1] - ends[k] - 0.006,
        0.018,
        step - 0.006,
        wood[(j * 3 + k) % 5],
      );
  }
  const left = l.windowX - l.windowW / 2,
    right = l.windowX + l.windowW / 2,
    top = l.sill + l.windowH;
  const wall = '#e4e2d8',
    trim = '#bdbeb5',
    plaster = '#e8e4d8';
  function back(x0, x1, y0, y1) {
    if (x1 > x0 && y1 > y0)
      box(shell, (x0 + x1) / 2, (y0 + y1) / 2, -0.045, x1 - x0, y1 - y0, 0.09, wall);
  }
  back(-0.045, w + 0.045, 0, l.sill);
  back(-0.045, w + 0.045, top, h);
  back(-0.045, left, l.sill, top);
  back(right, w + 0.045, l.sill, top);
  box(shell, -0.045, h / 2, d / 2, 0.09, h, d + 0.09, plaster);
  box(shell, w / 2, h + 0.013, -0.045, w + 0.12, 0.031, 0.105, trim);
  box(shell, -0.045, h + 0.013, d / 2, 0.112, 0.031, d + 0.12, trim);
  box(shell, w + 0.031, 0.072, d / 2, 0.062, 0.145, d + 0.06, wall);
  // Door opening stays visible in the cutaway south wall.
  const a = l.doorX - l.doorW / 2,
    b = l.doorX + l.doorW / 2;
  if (a > 0) box(shell, a / 2, 0.074, d + 0.03, a, 0.148, 0.06, wall);
  if (w > b) box(shell, (b + w) / 2, 0.074, d + 0.03, w - b, 0.148, 0.06, wall);
  box(shell, l.doorX, 0.014, d, l.doorW, 0.024, 0.08, '#aa6d45');
  const arc = [];
  for (let i = 0; i <= 24; i++) {
    let t = (i * Math.PI) / 48;
    arc.push([b - l.doorW * Math.cos(t), 0.016, d - l.doorW * Math.sin(t)]);
  }
  polyline(shell, arc, '#a38b6c');
  box(shell, b - 0.027, 0.13, d - l.doorW / 2, 0.045, 0.26, l.doorW, '#d6c4a8');
  box(shell, w / 2, 0.066, 0.014, w, 0.13, 0.03, '#d1d0c6');
  box(shell, 0.014, 0.066, d / 2, 0.03, 0.13, d, '#d1d0c6');
  for (const x of [left, right, left + l.windowW * 0.36])
    box(shell, x, l.sill + l.windowH / 2, 0.008, 0.033, l.windowH + 0.045, 0.073, trim);
  for (const y of [l.sill, top])
    box(shell, l.windowX, y, 0.012, l.windowW + 0.085, 0.052, 0.08, trim);
  box(shell, l.windowX, l.sill - 0.026, 0.035, l.windowW + 0.18, 0.049, 0.16, '#e4e1d3', 0.008);

  const shadeH = l.windowH * 0.23;
  box(
    shell,
    l.windowX,
    top - shadeH / 2,
    0.066,
    l.windowW + 0.025,
    shadeH,
    0.025,
    '#d6d7ce',
    0.008,
  );
  box(shell, l.windowX, top + 0.022, 0.073, l.windowW + 0.06, 0.055, 0.065, '#e1e0d6', 0.012);
  box(shell, l.windowX, top - shadeH, 0.069, l.windowW + 0.025, 0.013, 0.032, '#b6bab1');

  const cabinetWidth = Math.min(l.windowW * 0.31, 0.56);
  box(
    shell,
    left + cabinetWidth / 2,
    l.sill * 0.4,
    0.105,
    cabinetWidth,
    l.sill * 0.77,
    0.2,
    '#7e8782',
    0.012,
  );
  box(
    shell,
    left + cabinetWidth / 2,
    l.sill * 0.79,
    0.11,
    cabinetWidth + 0.025,
    0.035,
    0.22,
    '#aaa99d',
    0.009,
  );
  for (let i = 0; i < 6; i++) {
    box(
      shell,
      left + cabinetWidth / 2,
      l.sill * 0.69 - i * 0.026,
      0.209,
      cabinetWidth * 0.77,
      0.007,
      0.006,
      '#636f6b',
    );
  }
  const interior = group(shell);
  const rightWall = box(interior, w + 0.048, h / 2, d / 2, 0.096, h, d + 0.09, plaster);
  const ceiling = box(interior, w / 2, h + 0.047, d / 2, w + 0.16, 0.09, d + 0.15, '#e4e3da');
  // Keep the cutaway's studio lighting when the entry view closes the shell.
  rightWall.castShadow = false;
  ceiling.castShadow = false;
  box(interior, w - 0.012, 0.061, d / 2, 0.026, 0.12, d, '#c9c9be');
  interior.visible = false;

  const lamp = group(shell, l.lampX, 0, l.lampZ),
    lampH = Math.min(1.77, h - 0.19);
  cylinder(lamp, 0, 0.024, 0, 0.13, 0.14, 0.044, '#57584f');
  cylinder(lamp, 0, lampH * 0.5, 0, 0.014, 0.014, lampH, '#777a70');
  cylinder(lamp, 0, lampH, 0, 0.144, 0.041, 0.115, '#e7e5d7');
  cylinder(lamp, 0, lampH + 0.06, 0, 0.143, 0.144, 0.009, '#f5f0dc');
  const reading = group(lamp, 0.034, lampH * 0.73, 0.036);
  reading.rotation.x = 1.02;
  reading.rotation.z = -0.4;
  cylinder(reading, 0, 0.024, 0, 0.065, 0.029, 0.054, '#e2dfd2');

  // Low front section exposes the interior in the architectural overview.
  const cz = d - l.closetD / 2;
  box(shell, l.closetX, 0.19, cz, l.closetW, 0.38, l.closetD, '#a5b09b', 0.018);
  for (let k = 0; k < 4; k++) {
    const x = l.closetX + ((k - 1.5) * l.closetW) / 4;
    box(shell, x, 0.2, d - l.closetD - 0.012, l.closetW / 4 - 0.012, 0.35, 0.025, '#bbc3ae', 0.008);
    box(shell, x, 0.24, d - l.closetD - 0.03, 0.013, 0.065, 0.018, trim);
  }
  const bed = group(shell, l.bedX, 0, l.bedZ),
    bw = l.bedW,
    bd = l.bedD;
  bed.rotation.y = T.MathUtils.degToRad(l.bedYaw);
  for (const side of [-1, 1]) {
    box(bed, side * (bw / 2 - 0.03), 0.39, 0, 0.035, 0.07, bd, '#313633');
    for (const z of [-bd / 2 + 0.045, 0, bd / 2 - 0.045])
      box(bed, side * (bw / 2 - 0.045), 0.195, z, 0.035, 0.39, 0.035, '#2d3331');
    box(bed, 0, 0.39, side * (bd / 2 - 0.03), bw, 0.07, 0.035, '#313633');
  }
  box(bed, 0, 0.49, 0, bw, 0.22, bd, '#dcdfd2', 0.065);
  box(bed, 0, 0.59, 0, bw + 0.03, 0.095, bd + 0.012, '#adc1b4', 0.035);
  box(
    bed,
    -bw * 0.1,
    0.693,
    -bd * 0.365,
    bw * 0.61,
    0.15,
    bd * 0.155,
    '#c1c7bd',
    0.064,
  ).rotation.y = -0.07;
  // A shallow cloth surface makes the folds readable in the eye-level view.
  const cloth = new T.PlaneGeometry(1, 1, 48, 56);
  cloth.rotateX(-Math.PI / 2);
  const vertices = cloth.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const u = vertices.getX(i) + 0.5,
      v = vertices.getZ(i) + 0.5;
    const edge = 0.86 + 0.053 * Math.sin(v * 11 + 0.6);
    const x = -bw * 0.51 + u * bw * edge,
      z = (v - 0.4) * bd * 0.87;
    const folds =
      0.03 * Math.sin(u * 22 + v * 9) +
      0.022 * Math.sin(u * 8 - v * 19) +
      0.018 * Math.cos(u * 13 + v * 24);
    const envelope = Math.min(1, 9 * u, 10 * (1 - u), 12 * (1 - v), 11 * v);
    const tucked = 0.075 * Math.exp(-((u - 0.47) ** 2 / 0.055 + (v - 0.19) ** 2 / 0.018));
    const hem = 0.638 + 0.008 * Math.sin(v * 24);
    vertices.setXYZ(i, x, hem + envelope * (0.076 + folds + tucked), z);
  }
  cloth.computeVertexNormals();
  const linen = blanketMaterial();
  mesh(bed, cloth, linen, 0, 0, 0);

  const desk = group(shell, l.deskX, 0, l.deskZ),
    dw = l.deskW,
    dd = l.deskD,
    dh = l.deskH;
  desk.rotation.y = T.MathUtils.degToRad(l.deskYaw);
  box(desk, 0, dh - 0.027, 0, dw, 0.054, dd, '#f0efe8', 0.012);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      box(
        desk,
        x * (dw * 0.5 - 0.047),
        dh * 0.48,
        z * (dd * 0.5 - 0.044),
        0.042,
        dh * 0.96,
        0.042,
        '#d6d8d0',
        0.006,
      );
  const drawers = group(desk, -dw * 0.32, 0, 0);
  box(drawers, 0, dh * 0.48, 0, dw * 0.3, dh * 0.94, dd * 0.93, '#e3e5df', 0.008);
  for (let row = 0; row < 3; row++) {
    const y = dh * (0.22 + row * 0.285);
    box(drawers, 0, y, dd * 0.47, dw * 0.29, dh * 0.267, 0.015, '#f1f0e9', 0.006);
    box(drawers, 0, y + 0.051, dd * 0.492, dw * 0.071, 0.011, 0.012, '#999e96');
  }
  const laptop = group(desk, 0.035, dh + 0.006, -dd * 0.08);
  box(laptop, 0, 0.008, 0, 0.32, 0.013, 0.215, '#b9bfbc', 0.005);
  box(laptop, 0, 0.016, -0.021, 0.27, 0.004, 0.114, '#555d5b', 0.004);
  const hinge = group(laptop, 0, 0.014, -0.102);
  hinge.rotation.x = -0.14;
  box(hinge, 0, 0.099, 0, 0.319, 0.2, 0.011, '#48514e', 0.008);
  box(hinge, 0, 0.099, 0.007, 0.299, 0.179, 0.003, '#778b91');
  const chair = group(shell, l.chairX, 0, l.chairZ);
  chair.rotation.y = T.MathUtils.degToRad(l.chairYaw);
  cylinder(chair, 0, 0.22, 0, 0.025, 0.035, 0.35, '#30433e');
  for (let i = 0; i < 5; i++) {
    const leg = group(chair);
    leg.rotation.y = (i * Math.PI * 2) / 5;
    box(leg, 0, 0.062, 0.102, 0.026, 0.028, 0.21, '#344941');
    ball(leg, 0, 0.044, 0.19, 0.032, '#343c36');
  }
  box(chair, 0, 0.46, 0, 0.49, 0.083, 0.43, '#3e4441', 0.038);
  box(chair, 0, 0.75, 0.172, 0.47, 0.55, 0.069, '#3b403e', 0.033).rotation.x = 0.07;
  for (const side of [-1, 1]) {
    box(chair, side * 0.241, 0.521, 0, 0.025, 0.13, 0.03, '#414944');
    box(chair, side * 0.241, 0.598, -0.025, 0.044, 0.027, 0.22, '#373c39', 0.01);
  }
  return interior;
}
function makeArm(g) {
  cylinder(g, 0, 0.027, 0, 0.095, 0.105, 0.052, '#334b46');
  const shoulder = group(g, 0, 0.085, 0),
    elbow = group(shoulder, 0, 0.19, 0);
  const gold = '#e39845',
    dark = '#334b4e';
  for (const [p, length] of [
    [shoulder, 0.19],
    [elbow, 0.16],
  ]) {
    box(p, 0, length / 2, 0, 0.054, length, 0.061, gold, 0.017);
    for (const side of [-1, 1]) {
      const axis = cylinder(p, 0, 0, side * 0.034, 0.038, 0.038, 0.019, dark);
      axis.rotation.x = Math.PI / 2;
    }
  }
  const tool = group(elbow, 0, 0.16, 0);
  ball(tool, 0, 0, 0, 0.034, dark);
  for (const side of [-1, 1])
    box(tool, 0.024, 0.034, side * 0.023, 0.018, 0.076, 0.012, gold, 0.005).rotation.z = -0.4;
  return { shoulder, elbow };
}
function makeModel(parent, shape) {
  const geom = [
    () => new T.IcosahedronGeometry(0.088),
    () => new T.BoxGeometry(0.14, 0.14, 0.14),
    () => new T.TorusGeometry(0.078, 0.022, 12, 40),
  ][shape]();
  const core = mesh(parent, geom, '#308d8b', 0, 0, 0);
  const edge = new T.LineSegments(
    new T.EdgesGeometry(geom),
    new T.LineBasicMaterial({ color: '#b1f1d8' }),
  );
  parent.add(edge);
  return core;
}
export function createRoom(root, state) {
  const physical = group(root),
    research = group(root),
    sky = group(root);
  const objects = [],
    addHit = (obj, kind, id = 0) => {
      obj.userData.pick = { kind, id };
      objects.push(obj);
      return obj;
    };
  const l = state.layout,
    shelf = group(research, l.deskX, l.deskH, l.deskZ);
  shelf.rotation.y = T.MathUtils.degToRad(l.deskYaw);
  const interior = bedroom(physical, l);
  const win = addHit(
    surface(
      root,
      l.windowX,
      l.sill + l.windowH / 2,
      -0.037,
      l.windowW,
      l.windowH,
      landscape(state.view),
    ),
    'window',
  );
  function tag(text) {
    const c = canvas(720, 116),
      g = c.getContext('2d');
    g.fillStyle = '#244a43';
    g.fillRect(0, 0, 720, 116);
    g.fillStyle = '#f1f2df';
    g.font = '600 44px system-ui';
    g.textAlign = 'center';
    g.fillText(text, 360, 74, 690);
    return c;
  }
  const windowSwitch = addHit(
    surface(root, l.windowX, l.sill + 0.06, 0.065, 0.34, 0.058, tag('切换窗景')),
    'window',
  );
  const skySwitch = addHit(
    surface(sky, l.width / 2, Math.min(l.height - 0.35, 1.88), 0.09, 0.65, 0.105, tag('')),
    'sky',
  );
  const boardGroup = group(research, 0.045, Math.min(1.54, l.height - 0.45), l.bedZ);
  boardGroup.rotation.y = Math.PI / 2;
  const boardW = Math.min(1.35, l.length * 0.48),
    boardH = (boardW * 480) / 900;
  box(boardGroup, 0, 0, 0, boardW + 0.045, boardH + 0.045, 0.033, '#39564e', 0.014);
  const wall = addHit(
    surface(boardGroup, 0, 0, 0.019, boardW, boardH, wallArt(state, null)),
    'wall',
  );
  const panelX =
    l.doorX > l.width / 2
      ? Math.max(0.23, l.doorX - l.doorW / 2 - 0.16)
      : Math.min(l.width - 0.23, l.doorX + l.doorW / 2 + 0.16);
  const controls = group(root, panelX, 1.15, l.length - 0.041);
  controls.rotation.y = Math.PI;
  box(controls, 0, 0, 0, 0.34, 0.24, 0.035, '#3d554f', 0.015);
  const panel = addHit(surface(controls, 0, 0, 0.021, 0.324, 0.221, panelArt(state)), 'panel');
  const screens = [0, 1, 2].map((i) => {
    const g = group(research);
    g.rotation.y = T.MathUtils.degToRad(l.deskYaw) + (1 - i) * 0.18;
    const faceW = i === 1 ? 0.45 : 0.35;
    box(g, 0, 0, 0, faceW + 0.02, faceW * 0.59 + 0.02, 0.018, '#344e4c', 0.012);
    addHit(surface(g, 0, 0, 0.012, faceW, faceW * 0.59, monitor(i, state)), 'screen', i);
    return g;
  });
  const armBase = group(shelf, -l.deskW * 0.27, 0, l.deskD * 0.1),
    arm = makeArm(armBase);
  armBase.traverse((o) => {
    if (o.isMesh) addHit(o, 'arm');
  });
  const model = group(shelf, l.deskW * 0.15, 0.18, 0);
  makeModel(model, state.shape);
  const dais = cylinder(shelf, l.deskW * 0.15, 0.016, 0, 0.11, 0.13, 0.032, '#537772');
  addHit(dais, 'model');
  const skyCenter = group(sky, l.width * 0.53, l.height - 0.25, l.length * 0.54);
  const starGroup = group(sky, l.width * 0.5, l.height - 0.07, l.length * 0.5);
  const stars = [];
  for (let i = 0; i < 105; i++) {
    const hash = (n) => {
      const a = Math.sin(n * 127.1) * 43758.545;
      return a - Math.floor(a);
    };
    stars.push(
      (hash(i + 1) - 0.5) * l.width * 0.91,
      hash(i + 423) * 0.04,
      (hash(i + 161) - 0.5) * l.length * 0.91,
    );
  }
  // Stylised star charts, intentionally compressed to ceiling scale.
  const paths = [
    [
      [-0.64, 0.24],
      [-0.36, 0.2],
      [-0.13, 0.04],
      [0.09, -0.12],
      [0.46, -0.05],
      [0.47, 0.22],
      [0.17, 0.29],
      [0.09, -0.12],
    ],
    [
      [-0.62, -0.2],
      [-0.33, 0.24],
      [-0.02, -0.08],
      [0.27, 0.27],
      [0.58, -0.2],
    ],
  ];
  const charts = paths.map((points) => {
    const chart = group(starGroup);
    polyline(
      chart,
      points.map(([x, z]) => [x, -0.05, z]),
      '#dca465',
    );
    points
      .slice(0, points === paths[0] ? -1 : points.length)
      .forEach(([x, z]) => addHit(ball(chart, x, -0.05, z, 0.028, '#ffbb6e'), 'constellation'));
    return chart;
  });
  const starGeo = new T.BufferGeometry();
  starGeo.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
  starGroup.add(new T.Points(starGeo, new T.PointsMaterial({ color: '#e2ae70', size: 0.018 })));
  const sun = addHit(ball(skyCenter, 0, 0, 0, 0.093, '#eca846'), 'sun');
  const orbit = [],
    colors = [
      '#aaa196',
      '#da985f',
      '#5593bb',
      '#c57b5f',
      '#d4ae87',
      '#c4af80',
      '#85c5c7',
      '#5487b1',
    ];
  const radii = [0.22, 0.33, 0.45, 0.56, 0.72, 0.88, 1.01, 1.14],
    sizes = [0.019, 0.032, 0.036, 0.025, 0.065, 0.057, 0.043, 0.042];
  colors.forEach((color, i) => {
    const axis = group(skyCenter);
    axis.rotation.y = i * 0.86;
    const r = radii[i] * Math.min(1, l.width / 2.65, l.length / 2.65);
    const planet = addHit(ball(axis, r, 0, 0, sizes[i], color), 'planet', i);
    orbit.push(axis);
    if (i === 5) {
      const ring = mesh(planet, new T.TorusGeometry(0.083, 0.007, 6, 40), color, 0, 0, 0);
      ring.rotation.x = 1.25;
      addHit(ring, 'planet', i);
    }
    const pts = Array.from({ length: 75 }, (_, j) => [
      r * Math.cos((j * 2 * Math.PI) / 74),
      0,
      r * Math.sin((j * 2 * Math.PI) / 74),
    ]);
    polyline(skyCenter, pts, '#93aba2');
  });
  const highlight = mesh(skyCenter, new T.TorusGeometry(0.082, 0.005, 6, 40), '#f2b265', 0, 0, 0);
  highlight.rotation.x = Math.PI / 2;
  let oldShape = state.shape,
    artKeys = {},
    wallRevision = -1;
  function update(s, immersive, paper, revision) {
    physical.visible = !immersive;
    research.visible = s.mode === 'research';
    sky.visible = s.mode === 'leisure';
    skyCenter.visible = s.sky === 'solar';
    starGroup.visible = s.sky === 'stars';
    charts.forEach((g, i) => {
      g.visible = i === s.constellation;
    });
    win.visible = !(immersive && (s.view === 3 || s.mode === 'normal'));
    windowSwitch.visible = immersive && s.mode !== 'normal';
    const skyTitle =
      s.sky === 'stars'
        ? ['北斗七星', '仙后座'][s.constellation] + ' · 切换至太阳系'
        : '太阳系 · ' + planets[s.planet] + ' · 切换至星空';
    if (artKeys.skyTitle !== skyTitle) {
      replace(skySwitch, tag(skyTitle));
      artKeys.skyTitle = skyTitle;
    }
    arm.shoulder.rotation.z = -T.MathUtils.degToRad(s.shoulder);
    arm.elbow.rotation.z = T.MathUtils.degToRad(s.elbow);
    if (s.shape !== oldShape) {
      clear(model);
      makeModel(model, s.shape);
      oldShape = s.shape;
    }
    if (!model.children[0].userData.pick)
      model.children[0].userData.pick = { kind: 'model', id: 0 };
    model.scale.setScalar(s.size);
    model.rotation.set(0.25, T.MathUtils.degToRad(s.spin), 0.18);
    screens.forEach((o, i) => o.position.fromArray(screenCenter(s, i)));
    const visual = s.mode === 'normal' ? 3 : s.view;
    if (artKeys.view !== visual) {
      replace(win, landscape(visual));
      artKeys.view = visual;
    }
    if (artKeys.mode !== s.mode) {
      replace(panel, panelArt(s));
      artKeys.mode = s.mode;
    }
    const screenData = [
      s.shoulder + '/' + s.elbow,
      [s.shape, s.spin, s.size].join('/'),
      JSON.stringify(s.tasks),
    ];
    screens.forEach((g, i) => {
      if (artKeys['s' + i] !== screenData[i]) {
        replace(g.children[1], monitor(i, s));
        artKeys['s' + i] = screenData[i];
      }
    });
    if (revision !== wallRevision) {
      replace(wall, wallArt(s, paper));
      wallRevision = revision;
    }
  }
  function tick(s, dt) {
    if (s.mode !== 'leisure' || s.sky !== 'solar') return;
    if (s.running) orbit.forEach((o, i) => (o.rotation.y += dt * (0.4 / (1 + i * 0.56))));
    const p = orbit[s.planet].children[0];
    highlight.position
      .copy(p.position)
      .applyAxisAngle(new T.Vector3(0, 1, 0), orbit[s.planet].rotation.y);
  }
  return {
    update,
    setEntry(visible) {
      interior.visible = visible;
    },
    tick,
    objects: () => [...objects, model.children[0]],
    screens,
    wall,
    dispose: () => clear(root),
  };
}
