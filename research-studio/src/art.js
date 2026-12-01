// Local canvas artwork is shared by the desktop and immersive surfaces.
export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function line(g, pts, color, width = 2) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}
function words(g, str, x, y, size, color, weight = 500) {
  g.font = weight + ' ' + size + 'px system-ui,sans-serif';
  g.fillStyle = color;
  g.fillText(str, x, y);
}
export function landscape(i) {
  const c = canvas(960, 520),
    g = c.getContext('2d');
  const palettes = [
    ['#82adbc', '#f9dbc3', '#edac72', '#96b9b5', '#73999c', '#416d71', '#2d525a'],
    ['#a8a5c8', '#ffd2ab', '#ffac70', '#ac99a7', '#8b92a5', '#5d8293', '#447589'],
    ['#19354d', '#81768a', '#ffcb99', '#687c8e', '#435a72', '#334b60', '#223c50'],
    ['#b9d5da', '#e5f2eb', '#f4f2dc', '#d6e6e3', '#c2d5d6', '#b5cbd0', '#adbfbd'],
  ];
  const p = palettes[i],
    grad = g.createLinearGradient(0, 0, 0, 400);
  grad.addColorStop(0, p[0]);
  grad.addColorStop(1, p[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, 960, 520);
  if (i === 3) {
    // Anonymous daylight buildings represent the exterior in the desktop preview.
    const skyline = ['#d5d5c4', '#c5c8bd', '#b5bdb1', '#9daaa1'];
    const rand = (n) => {
      const v = Math.sin(n * 76.21) * 5833.43;
      return v - Math.floor(v);
    };
    for (let layer = 0; layer < skyline.length; layer++) {
      const ground = 360 + layer * 51;
      for (let x = -12, j = 0; x < 960; j++) {
        const n = j + 77 * layer;
        const w = 12 + rand(n + 3) * (23 + layer * 6),
          h = 16 + rand(n + 9) * (55 + layer * 10);
        const y = ground - h;
        g.fillStyle = skyline[layer];
        g.fillRect(x, y, w + 1, 521 - y);
        g.fillStyle = layer > 1 ? '#e2dcc3' : '#eee9d6';
        g.fillRect(x, y, w, 2);
        if (layer > 0)
          for (let yy = y + 7; yy < ground; yy += 10)
            for (let xx = x + 4; xx < x + w - 3; xx += 8) g.fillRect(xx, yy, 3, 4);
        x += w;
      }
    }
    return c;
  }
  g.fillStyle = p[2];
  g.beginPath();
  g.arc(i === 1 ? 570 : 710, i === 1 ? 236 : 138, 44, 0, Math.PI * 2);
  g.fill();
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.moveTo(0, 520);
    for (let x = 0; x <= 966; x += 6) {
      let y =
        260 +
        k * 45 +
        Math.sin(x * 0.007 + k) * 42 +
        Math.cos(x * 0.016 + k * 1.9) * 21 +
        Math.sin(x * 0.044 + k) * 6;
      if (i === 1) y = 285 + k * 47 + Math.sin(x * 0.006 + k) * 4;
      if (i === 2)
        y = 260 + k * 47 - (Math.sin(Math.floor(x / (36 + k * 3)) * 56.3 + k) * 0.5 + 0.5) * 100;
      g.lineTo(x, y);
    }
    g.lineTo(966, 520);
    g.closePath();
    g.fillStyle = p[3 + k];
    g.fill();
  }
  if (i === 1)
    for (let j = 0; j < 23; j++) {
      let x = 90 + ((j * 129) % 830),
        y = 300 + ((j * 23) % 190);
      line(
        g,
        [
          [x, y],
          [x + 18 + (j % 55), y],
        ],
        '#c4c0b1',
        2,
      );
    }
  return c;
}
export function monitor(i, s) {
  const c = canvas(480, 284),
    g = c.getContext('2d');
  g.fillStyle = ['#183a41', '#123e42', '#233746'][i];
  g.fillRect(0, 0, c.width, c.height);
  const tint = ['#91d7c8', '#f5b273', '#8ac9da'][i];
  words(g, ['KINEMATICS', 'MODEL VIEW', 'WORK QUEUE'][i], 24, 40, 24, '#eff7ee', 650);
  line(
    g,
    [
      [24, 57],
      [456, 57],
    ],
    '#557477',
  );
  if (i === 0) {
    for (let y = 100; y < 240; y += 38)
      line(
        g,
        [
          [26, y],
          [450, y],
        ],
        '#355a5d',
      );
    for (let x = 50; x < 460; x += 55)
      line(
        g,
        [
          [x, 80],
          [x, 238],
        ],
        '#355a5d',
      );
    // Forward kinematics of the two links shown on the desk. The ghosted arc
    // sweeps the elbow joint while keeping the current shoulder angle fixed.
    const rad = (d) => (d * Math.PI) / 180;
    const base = [166, 220],
      sh = rad(s.shoulder);
    const joint = [base[0] + Math.sin(sh) * 80, base[1] - Math.cos(sh) * 80];
    const tip = (e) => [
      joint[0] + Math.sin(sh - rad(e)) * 67,
      joint[1] - Math.cos(sh - rad(e)) * 67,
    ];
    line(
      g,
      Array.from({ length: 32 }, (_, j) => tip(-35 + j * 5)),
      '#719489',
      2,
    );
    const end = tip(s.elbow);
    line(g, [base, joint, end], tint, 7);
    for (const [x, y] of [base, joint, end]) {
      g.fillStyle = '#edb47f';
      g.beginPath();
      g.arc(x, y, 6, 0, Math.PI * 2);
      g.fill();
    }
    words(g, 'SHOULDER  ' + s.shoulder + '°     ELBOW  ' + s.elbow + '°', 25, 264, 16, '#c9d7d2');
  } else if (i === 1) {
    const cx = 245,
      cy = 155,
      r = 46 * s.size,
      angle = (s.spin * Math.PI) / 180;
    const project = ([x, y, z]) => {
      const dx = x * Math.cos(angle) + z * Math.sin(angle),
        dz = -x * Math.sin(angle) + z * Math.cos(angle);
      return [cx + r * dx, cy + r * (-y * 0.87 + dz * 0.43)];
    };
    if (s.shape === 2) {
      for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
        const pts = Array.from({ length: 61 }, (_, j) => {
          const t = (j * Math.PI) / 30,
            r0 = 1.15 + 0.29 * Math.cos(a);
          return project([r0 * Math.cos(t), r0 * Math.sin(t), 0.29 * Math.sin(a)]);
        });
        line(g, pts, tint, 2);
      }
    } else {
      let verts = [];
      if (s.shape === 0) {
        const phi = (1 + Math.sqrt(5)) / 2;
        for (const a of [-1, 1])
          for (const b of [-phi, phi]) verts.push([0, a, b], [a, b, 0], [b, 0, a]);
      } else {
        for (const x of [-1, 1])
          for (const y of [-1, 1]) for (const z of [-1, 1]) verts.push([x, y, z]);
      }
      for (let j = 0; j < verts.length; j++)
        for (let k = j + 1; k < verts.length; k++) {
          const d = Math.hypot(...verts[j].map((v, n) => v - verts[k][n]));
          if (Math.abs(d - 2) > 0.001) continue;
          const normalized = (v) => v.map((n) => n / (s.shape === 0 ? 1.45 : 1));
          line(g, [project(normalized(verts[j])), project(normalized(verts[k]))], tint, 2);
        }
    }
    words(g, ['ICOSAHEDRON', 'CUBE', 'TORUS'][s.shape], 25, 260, 17, '#c9ded7');
  } else {
    s.tasks.slice(0, 3).forEach((t, j) => {
      let y = 100 + j * 54;
      g.strokeStyle = tint;
      g.strokeRect(25, y - 13, 16, 16);
      if (t.done)
        line(
          g,
          [
            [26, y - 4],
            [32, y + 1],
            [41, y - 13],
          ],
          tint,
          3,
        );
      words(g, t.text.slice(0, 18), 59, y + 1, 19, '#cce1dd');
    });
  }
  return c;
}
export const WALL_TABS = ['board', 'paper', 'tasks'];
export function wallArt(s, img) {
  const c = canvas(900, 480),
    g = c.getContext('2d');
  g.fillStyle = '#f5f3e8';
  g.fillRect(0, 0, 900, 480);
  g.fillStyle = '#264c49';
  g.fillRect(0, 0, 900, 66);
  ['白板', '论文', '任务'].forEach((v, i) => {
    words(g, v, 40 + i * 270, 44, 27, WALL_TABS[i] === s.wall ? '#fff9e8' : '#acc5bc', 600);
    if (WALL_TABS[i] === s.wall) {
      g.fillStyle = '#efab66';
      g.fillRect(32 + i * 270, 59, 110, 5);
    }
  });
  const y0 = 66,
    h = 414;
  if (s.wall === 'board') {
    for (let y = 88; y < 480; y += 25)
      for (let x = 20; x < 900; x += 25) {
        g.fillStyle = '#bacac0';
        g.fillRect(x, y, 2, 2);
      }
    if (!s.strokes.length) {
      words(g, '研究草图', 42, 135, 38, '#426c61', 600);
      words(g, '在这里写下第一个想法', 42, 184, 24, '#889a8c');
    }
    g.lineJoin = 'round';
    g.lineCap = 'round';
    for (const stroke of s.strokes) {
      if (stroke.length === 1) {
        const [x, y] = stroke[0];
        g.fillStyle = '#22675d';
        g.beginPath();
        g.arc(x * 900, y0 + y * h, 2.5, 0, 7);
        g.fill();
      } else
        line(
          g,
          stroke.map(([x, y]) => [x * 900, y0 + y * h]),
          '#22675d',
          5,
        );
    }
  } else if (s.wall === 'paper') {
    if (img) {
      const scale = Math.min(886 / img.width, 400 / img.height);
      g.drawImage(
        img,
        (900 - img.width * scale) / 2,
        73 + (400 - img.height * scale) / 2,
        img.width * scale,
        img.height * scale,
      );
    } else {
      words(g, 'STUDIO METHODS     /     FIG. 01', 36, 111, 18, '#ad673a', 650);
      words(g, '双点配准', 36, 176, 51, '#234741', 650);
      words(g, 'Two-point desk registration', 38, 223, 24, '#61756b');
      words(g, '采集桌前沿的两个端点，确定位置与朝向。', 38, 288, 21, '#425e54');
      line(
        g,
        [
          [525, 320],
          [756, 320],
          [814, 220],
          [589, 220],
          [525, 320],
        ],
        '#75928b',
        4,
      );
      for (const [v, x] of [
        ['L', 525],
        ['R', 756],
      ]) {
        g.fillStyle = '#b96c44';
        g.beginPath();
        g.arc(x, 320, 9, 0, 7);
        g.fill();
        words(g, v, x - 6, 361, 22, '#426258');
      }
      words(g, '方法示意 · 内置样页', 38, 438, 17, '#647b71');
    }
  } else {
    if (!s.tasks.length) words(g, '暂无任务', 42, 140, 34, '#63776d');
    s.tasks.slice(0, 6).forEach((t, i) => {
      const y = 108 + i * 62;
      g.strokeStyle = '#759487';
      g.lineWidth = 3;
      g.strokeRect(38, y - 17, 24, 24);
      if (t.done)
        line(
          g,
          [
            [41, y - 5],
            [48, y + 2],
            [60, y - 16],
          ],
          '#27806a',
          4,
        );
      words(g, t.text.slice(0, 31), 85, y + 4, 26, t.done ? '#879a8d' : '#25453c');
    });
  }
  return c;
}
export function panelArt(s) {
  const c = canvas(460, 310),
    g = c.getContext('2d');
  g.fillStyle = '#183936';
  g.fillRect(0, 0, 460, 310);
  words(g, 'ROOM CONTROL', 22, 40, 26, '#b4d6bc', 650);
  ['科研模式', '休闲模式', '普通模式'].forEach((t, i) => {
    g.fillStyle = s.mode === ['research', 'leisure', 'normal'][i] ? '#347868' : '#284a46';
    g.fillRect(18, 58 + i * 79, 424, 66);
    words(g, t, 43, 101 + i * 79, 30, '#eef4e2', 580);
  });
  return c;
}
