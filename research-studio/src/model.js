// Metres. X increases from the left wall; Z increases from the window wall.
export const ROOM = {
  width: 3.4036,
  length: 3.4544,
  height: 2.7,
  desk: { width: 1, depth: 0.6, height: 0.75 },
};
export const DEFAULT_LAYOUT = {
  width: ROOM.width,
  length: ROOM.length,
  height: ROOM.height,
  deskW: ROOM.desk.width,
  deskD: ROOM.desk.depth,
  deskH: ROOM.desk.height,
  deskYaw: 0,
  deskX: 1.91,
  deskZ: 0.35,
  bedW: 1.54,
  bedD: 1.98,
  bedYaw: 0,
  bedX: 0.83,
  bedZ: 1.83,
  chairX: 2.76,
  chairZ: 1.05,
  chairYaw: 48,
  lampX: 0.32,
  lampZ: 0.42,
  closetX: 0.8,
  closetW: 1.45,
  closetD: 0.52,
  doorX: 2.75,
  doorW: 0.82,
  windowX: 1.67,
  windowW: 1.82,
  sill: 0.87,
  windowH: 1.67,
};
export const modes = { research: '科研', leisure: '休闲', normal: '普通' };
export const views = ['山间晨雾', '海上日落', '城市夜景', '真实窗景'];
export const shapes = ['二十面体', '立方体', '圆环'];
export const planets = ['水星', '金星', '地球', '火星', '木星', '土星', '天王星', '海王星'];
export const limit = (v, a, b) => Math.max(a, Math.min(b, v));
export const LAYOUT_REVISION = 3;
export const newState = () => ({
  version: 1,
  layoutRevision: LAYOUT_REVISION,
  layout: { ...DEFAULT_LAYOUT },
  mode: 'research',
  view: 0,
  shape: 0,
  size: 1,
  spin: 25,
  shoulder: 25,
  elbow: 68,
  screens: [
    [-0.4, 0.43, -0.1],
    [0, 0.62, -0.15],
    [0.4, 0.43, -0.1],
  ],
  wall: 'board',
  strokes: [],
  paperImage: '',
  paperLabel: '',
  tasks: [
    { text: '校准书桌位置', done: false },
    { text: '检查机械臂姿态', done: false },
  ],
  sky: 'solar',
  constellation: 0,
  running: true,
  planet: 2,
});
export const storageKey = 'personal-research-studio-v1';
export const fields = [
  [
    '房间',
    [
      ['width', '宽'],
      ['length', '长'],
      ['height', '净高'],
    ],
  ],
  [
    '书桌',
    [
      ['deskW', '宽'],
      ['deskD', '深'],
      ['deskH', '高'],
      ['deskX', '中心 X'],
      ['deskZ', '中心 Z'],
      ['deskYaw', '朝向（度）'],
    ],
  ],
  [
    '床',
    [
      ['bedW', '宽'],
      ['bedD', '长'],
      ['bedX', '中心 X'],
      ['bedZ', '中心 Z'],
      ['bedYaw', '朝向（度）'],
    ],
  ],
  [
    '座椅与落地灯',
    [
      ['chairX', '椅子中心 X'],
      ['chairZ', '椅子中心 Z'],
      ['chairYaw', '椅子朝向（度）'],
      ['lampX', '灯座中心 X'],
      ['lampZ', '灯座中心 Z'],
    ],
  ],
  [
    '衣柜与房门',
    [
      ['closetX', '衣柜中心 X'],
      ['closetW', '衣柜宽'],
      ['closetD', '衣柜凸出'],
      ['doorX', '房门中心 X'],
      ['doorW', '门洞宽'],
    ],
  ],
  [
    '窗户',
    [
      ['windowX', '中心 X'],
      ['windowW', '宽'],
      ['sill', '窗台高'],
      ['windowH', '窗高'],
    ],
  ],
];
export function rotateXZ(x, z, degrees) {
  const a = (degrees * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  return [x * c + z * s, -x * s + z * c];
}
export function validate(l) {
  if (Object.keys(DEFAULT_LAYOUT).some((k) => !Number.isFinite(l[k])))
    return '请填全尺寸，单位为米。';
  if (l.width < 2 || l.width > 8 || l.length < 2 || l.length > 8 || l.height < 1.9 || l.height > 5)
    return '房间长宽支持 2–8 米，净高支持 1.9–5 米。';
  const inside = (center, size, extent) =>
    size > 0 && center - size / 2 >= -0.00001 && center + size / 2 <= extent + 0.00001;
  for (const [name, x, z, w, d, yaw] of [
    ['书桌', l.deskX, l.deskZ, l.deskW, l.deskD, l.deskYaw],
    ['床', l.bedX, l.bedZ, l.bedW, l.bedD, l.bedYaw],
  ]) {
    const [wx, wz] = rotateXZ(w, 0, yaw),
      [dx, dz] = rotateXZ(0, d, yaw);
    if (
      !inside(x, Math.abs(wx) + Math.abs(dx), l.width) ||
      !inside(z, Math.abs(wz) + Math.abs(dz), l.length)
    )
      return name + '超出房间边界。';
  }
  if (
    l.deskW < 0.5 ||
    l.deskD < 0.3 ||
    l.deskH < 0.35 ||
    l.deskH > l.height - 0.65 ||
    l.bedW < 0.5 ||
    l.bedD < 0.7
  )
    return '请检查书桌和床的尺寸。';
  if (!inside(l.chairX, 0.56, l.width) || !inside(l.chairZ, 0.56, l.length))
    return '座椅超出房间边界。';
  if (!inside(l.lampX, 0.26, l.width) || !inside(l.lampZ, 0.26, l.length))
    return '灯座超出房间边界。';
  if (!inside(l.closetX, l.closetW, l.width) || l.closetD <= 0 || l.closetD >= l.length)
    return '请检查衣柜位置和凸出深度。';
  if (!inside(l.doorX, l.doorW, l.width) || l.doorW < 0.4) return '请检查门洞位置和宽度。';
  if (Math.abs(l.doorX - l.closetX) < (l.doorW + l.closetW) / 2)
    return '房门和衣柜在同一段墙上重叠。';
  if (
    !inside(l.windowX, l.windowW, l.width) ||
    l.sill < 0 ||
    l.windowH < 0.2 ||
    l.sill + l.windowH > l.height
  )
    return '窗户超出了窗墙范围。';
  return '';
}
export function restoreLayout(saved, revision) {
  const original = { ...DEFAULT_LAYOUT, ...saved };
  if (revision >= LAYOUT_REVISION) return original;
  const layout = revision === 2 ? original : restorePhotoLayout(saved, original);
  if (layout.deskW === 1.2) layout.deskW = DEFAULT_LAYOUT.deskW;
  return layout;
}
// Replace earlier estimates only when the entire fixture still matches that preset.
function restorePhotoLayout(saved, original) {
  original.chairX = limit(original.chairX, 0.28, original.width - 0.28);
  original.chairZ = limit(original.chairZ, 0.28, original.length - 0.28);
  const next = { ...original };
  const previousFixtures = [
    { deskX: 2.48, deskZ: 0.48, deskW: 1.2, deskD: 0.6, deskH: 0.75, deskYaw: 0 },
    { bedX: 0.64, bedZ: 1.5, bedW: 1.02, bedD: 1.94, bedYaw: 0 },
    { windowX: 1.46, windowW: 1.9, sill: 1.04, windowH: 1.2 },
  ];
  for (const fixture of previousFixtures) {
    if (Object.entries(fixture).every(([k, v]) => (saved[k] ?? v) === v)) {
      const candidate = { ...next };
      for (const key of Object.keys(fixture)) candidate[key] = DEFAULT_LAYOUT[key];
      if (!validate(candidate)) Object.assign(next, candidate);
    }
  }
  return next;
}
export function screenCenter(s, index) {
  const l = s.layout,
    p = s.screens[index];
  return [
    limit(l.deskX + p[0], 0.2, l.width - 0.2),
    limit(l.deskH + p[1], 0.18, l.height - 0.18),
    limit(l.deskZ + p[2], 0.05, l.length - 0.05),
  ];
}
export function measureDesk(left, right, layout) {
  if (
    !left ||
    !right ||
    ![left.x, left.y, left.z, right.x, right.y, right.z].every(Number.isFinite)
  )
    return null;
  const span = Math.hypot(right.x - left.x, right.z - left.z);
  const widthDelta = span - layout.deskW;
  const rise = right.y - left.y;
  // Nearly coincident samples cannot give the desk a reliable front-edge direction.
  return { span, widthDelta, rise, hasDirection: span >= 0.01 };
}
// Find the rigid transform from the model's desk corners into local-floor space.
// The desk adopts the horizontal span. All other objects retain their metre scale.
export function registerDesk(left, right, l) {
  const sample = measureDesk(left, right, l);
  if (!sample?.hasDirection) return null;
  const dx = right.x - left.x,
    dz = right.z - left.z;
  const [frontX, frontZ] = rotateXZ(0, l.deskD / 2, l.deskYaw);
  const yaw = Math.atan2(-dz, dx) - (l.deskYaw * Math.PI) / 180,
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    z = l.deskZ + frontZ,
    x = l.deskX + frontX;
  return {
    deskW: Math.round(sample.span * 1000) / 1000,
    yaw,
    x: (left.x + right.x) / 2 - c * x - s * z,
    y: (left.y + right.y) / 2 - l.deskH,
    z: (left.z + right.z) / 2 + s * x - c * z,
  };
}
