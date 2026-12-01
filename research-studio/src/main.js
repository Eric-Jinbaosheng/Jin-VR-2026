import {
  newState,
  DEFAULT_LAYOUT,
  modes,
  views,
  shapes,
  planets,
  storageKey,
  fields,
  validate,
  limit,
  screenCenter,
  rotateXZ,
  restoreLayout,
  LAYOUT_REVISION,
} from './model.js';
import { canvas, wallArt, WALL_TABS } from './art.js';
import { viewer } from './viewer.js';
import { floorPlan } from './plan.js';
const $ = (s) => document.querySelector(s);
const state = newState();
try {
  const data = JSON.parse(localStorage.getItem(storageKey));
  if (data?.layout) data.layout = restoreLayout(data.layout, data.layoutRevision);
  if (
    data?.version === 1 &&
    !validate(data.layout) &&
    Object.hasOwn(modes, data.mode) &&
    Array.isArray(data.screens) &&
    data.screens.length === 3 &&
    data.screens.every((p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)) &&
    Array.isArray(data.tasks) &&
    data.tasks.every((t) => typeof t?.text === 'string') &&
    Array.isArray(data.strokes) &&
    WALL_TABS.includes(data.wall) &&
    views[data.view] &&
    shapes[data.shape] &&
    planets[data.planet]
  )
    Object.assign(state, data, { layoutRevision: LAYOUT_REVISION });
} catch {}
const devices = [
  ['desk', '研究桌', '机械臂与 3D 模型', 'M3 15h18M5 15v5m14-5v5M6 13l3-5 5 1 3-5m-1 0h3v3'],
  ['screens', '虚拟屏幕', '三块独立显示屏', 'M2 8h5v8H2zM9 5h7v9H9zM18 8h4v8h-4zM10 18h5'],
  ['wall', '床侧墙面', '白板、论文与任务', 'M3 4h18v14H3zM8 21l3-3m5 3-3-3M7 12l3-3 3 2 4-4'],
  ['window', '窗景', '山间晨雾', 'M3 4h18v16H3zM12 4v16M4 15l5-5 5 5 3-3 4 4'],
  ['sky', '天花板', '太阳系与星空', 'M12 5a7 7 0 1 0 .01 0M4 17c-4 3 3 3 10-1s11-9 7-8'],
  ['panel', '门旁控制面板', '切换全屋模式', 'M6 2h12v20H6zM9 7h6m-6 5h6m-6 5h4'],
];
const root = $('#inspector'),
  dialog = $('#dialog');
let active = '',
  screen = 0,
  world = null,
  photo = null,
  view = '3d',
  savedBlocked = false,
  toastTimer = 0,
  dragStroke = false,
  renderQueued = false;
const escapeHtml = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
function toast(msg) {
  $('#toast').textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('#toast').textContent = ''), 3300);
}
function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    savedBlocked = false;
  } catch {
    if (!savedBlocked) toast('浏览器存储空间不足或不可用，本次编辑仍在当前页面。');
    savedBlocked = true;
  }
}
function modal(title, text) {
  $('#dialog-body').innerHTML = '<h2>' + escapeHtml(title) + '</h2><p>' + escapeHtml(text) + '</p>';
  dialog.showModal();
}
$('#close-dialog').onclick = () => dialog.close();
function setView(next) {
  if (next !== 'plan' && !world) {
    modal('三维预览不可用', '请在支持 WebGL 2 的浏览器中打开。平面图和空间校准仍可使用。');
    return;
  }
  view = next;
  $('#scene').hidden = next === 'plan';
  $('#plan').hidden = next !== 'plan';
  $('#reset-view').hidden = next !== '3d';
  if (next !== 'plan') world?.setPerspective(next);
  $('#stage-title').textContent =
    next === 'plan' ? '参考平面' : next === 'entry' ? '门口看向窗户' : '空间模型';
  $('#hint').textContent =
    next === 'plan'
      ? '窗墙在上 · 虚线为待核实位置'
      : next === 'entry'
        ? '固定视点 · 可切换工作室模式'
        : '拖动旋转 · 滚轮缩放';
  document
    .querySelectorAll('[data-view]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === next));
}
$('#views').onclick = (e) => {
  const b = e.target.closest('[data-view]');
  if (b) setView(b.dataset.view);
};
$('#reset-view').onclick = () => world?.home();
function measures() {
  const l = state.layout;
  $('#mw').textContent = l.width.toFixed(4);
  $('#ml').textContent = l.length.toFixed(4);
  $('#mh').textContent = l.height.toFixed(2);
  $('#ma').textContent = (l.width * l.length).toFixed(2);
  $('#plan').innerHTML = floorPlan(l);
  $('#mh').previousElementSibling.textContent =
    l.height === DEFAULT_LAYOUT.height ? '暂定净高' : '房间净高';
}
const btn = (key, value, label, pressed) =>
  '<button type="button" data-key="' +
  key +
  '" data-val="' +
  value +
  '"' +
  (pressed === undefined ? '' : ' aria-pressed="' + pressed + '"') +
  '>' +
  label +
  '</button>';
const pills = (key, labels, selected) =>
  '<div class="pills">' + labels.map((v, i) => btn(key, i, v, selected === i)).join('') + '</div>';
const modePicker = () =>
  '<div class="mode-group">' +
  Object.entries(modes)
    .map(([k, v]) => btn('mode', k, v, state.mode === k))
    .join('') +
  '</div>';
function range(key, label, val, min, max, step, suffix) {
  return (
    '<label class="slider">' +
    label +
    '<output data-out="' +
    key +
    '">' +
    val +
    suffix +
    '</output><input aria-label="' +
    label +
    '" type="range" data-range="' +
    key +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    val +
    '"></label>'
  );
}
function openStation(key) {
  active = key;
  render();
  root.scrollTop = 0;
}
function syncScreen() {
  if (active !== 'screens') return;
  ['左右', '上下', '前后'].forEach((_, i) => {
    const key = 'axis' + i,
      input = root.querySelector('[data-range="' + key + '"]'),
      out = root.querySelector('[data-out="' + key + '"]');
    const value = Math.round(state.screens[screen][i] * 100);
    if (input) {
      input.value = value;
      out.textContent = value + ' cm';
    }
  });
}
function selectMode(mode) {
  state.mode = mode;
  world?.update();
  persist();
  render();
}
function hintMode(mode) {
  if (state.mode === mode) return '';
  return (
    '<div class="note">此设备在' +
    modes[mode] +
    '模式中显示。 ' +
    btn('mode', mode, '启用' + modes[mode] + '模式') +
    '</div>'
  );
}
function wallDetails() {
  let html =
    '<div class="pills">' +
    ['白板', '论文', '任务']
      .map((v, i) => btn('wall', i, v, state.wall === WALL_TABS[i]))
      .join('') +
    '</div><canvas class="board-editor" aria-label="床侧墙面编辑区" width="900" height="480"></canvas>';
  if (state.wall === 'board')
    html +=
      '<p class="help">在白板上拖动绘制，也可在头显中按住扳机书写。</p><div class="pills">' +
      btn('undo', 0, '撤销笔画') +
      '</div>';
  if (state.wall === 'paper')
    html +=
      '<p class="help">' +
      (state.paperLabel ? escapeHtml(state.paperLabel) : '当前展示一张内置方法示意页。') +
      '</p><label class="upload">载入论文页图片<input id="paper-file" type="file" accept="image/png,image/jpeg,image/webp"></label>' +
      (state.paperImage
        ? '<div class="pills">' + btn('paper-reset', 0, '恢复示例页') + '</div>'
        : '');
  if (state.wall === 'tasks') {
    html += state.tasks
      .map(
        (t, i) =>
          '<label class="task"><input type="checkbox" data-task="' +
          i +
          '" ' +
          (t.done ? 'checked' : '') +
          '><span>' +
          escapeHtml(t.text) +
          '</span><button type="button" data-key="delete-task" data-val="' +
          i +
          '" aria-label="删除任务">×</button></label>',
      )
      .join('');
    if (state.tasks.length < 6)
      html +=
        '<form class="small-row" id="task-form"><input class="text-input" aria-label="任务内容" maxlength="70" required placeholder="添加一项任务"><button class="mini">添加</button></form>';
  }
  return html;
}
function calibration() {
  let html =
    '<p class="help">单位为米。以窗墙左端的地面为原点，X 向右，Z 从窗墙指向门墙。位置为物件中心。朝向 0° 时面向窗墙，从上往下看逆时针为正。</p><form id="cal-form">';
  for (const [group, list] of fields) {
    html +=
      '<details class="cal-group" ' +
      (group === '房间' ? 'open' : '') +
      '><summary>' +
      group +
      '</summary>';
    for (const [id, name] of list)
      html +=
        '<label class="cal-field">' +
        name +
        '<input type="number" step="any" required name="' +
        id +
        '" value="' +
        state.layout[id] +
        '"></label>';
    html += '</details>';
  }
  return (
    html +
    '<p class="error" id="cal-error" role="alert"></p><div class="actions"><button class="primary">应用尺寸</button>' +
    btn('plan', 0, '查看平面图') +
    '</div></form>'
  );
}
function render() {
  if (!active) {
    root.innerHTML =
      '<h2>工作室模式</h2>' +
      modePicker() +
      '<div class="devices-head"><h2>空间设备</h2></div>' +
      devices
        .map(
          ([key, name, sub, path]) =>
            '<button class="device" data-key="open" data-val="' +
            key +
            '"><span class="glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.45"><path d="' +
            path +
            '"/></svg></span><span><b>' +
            name +
            '</b><small>' +
            (key === 'window' ? views[state.view] : sub) +
            '</small></span><span class="go">›</span></button>',
        )
        .join('');
    return;
  }
  let html =
    '<button class="back" data-key="home">← 空间设备</button><h2>' +
    (active === 'cal' ? '空间校准' : devices.find((d) => d[0] === active)[1]) +
    '</h2>';
  if (active === 'cal') html += calibration();
  if (active === 'desk')
    html +=
      hintMode('research') +
      '<h3>虚拟机械臂</h3>' +
      range('shoulder', '肩关节', state.shoulder, -60, 80, 1, '°') +
      range('elbow', '肘关节', state.elbow, -35, 120, 1, '°') +
      '<h3>3D 模型编辑器</h3>' +
      pills('shape', shapes, state.shape) +
      range('size', '缩放', state.size, 0.5, 1.7, 0.05, '×') +
      range('spin', '旋转', state.spin, 0, 360, 1, '°');
  if (active === 'screens') {
    html +=
      hintMode('research') +
      '<p class="help">拖动场景中的屏幕，或调整它相对桌面中心、沿房间坐标轴的位移。</p>' +
      pills('screen', ['关节姿态', '模型预览', '任务清单'], screen);
    const l = state.layout,
      bounds = [
        [0.2 - l.deskX, l.width - 0.2 - l.deskX],
        [0.18 - l.deskH, l.height - 0.18 - l.deskH],
        [0.05 - l.deskZ, l.length - 0.05 - l.deskZ],
      ];
    ['左右 X', '上下 Y', '前后 Z'].forEach(
      (t, i) =>
        (html += range(
          'axis' + i,
          t,
          Math.round(state.screens[screen][i] * 100),
          Math.ceil(bounds[i][0] * 100),
          Math.floor(bounds[i][1] * 100),
          1,
          ' cm',
        )),
    );
  }
  if (active === 'wall') html += hintMode('research') + wallDetails();
  if (active === 'window')
    html +=
      (state.mode === 'normal' ? hintMode('leisure') : '') +
      '<p class="help">选择窗内的景观。「真实窗景」在 MR 中显示现实窗户。</p>' +
      pills('window', views, state.view);
  if (active === 'sky')
    html +=
      hintMode('leisure') +
      pills('sky', ['太阳系', '星空'], state.sky === 'solar' ? 0 : 1) +
      (state.sky === 'solar'
        ? '<h3>选择行星</h3>' +
          pills('planet', planets, state.planet) +
          '<div class="actions"><button class="plain" data-key="play">' +
          (state.running ? '暂停公转' : '继续公转') +
          '</button></div>'
        : '<h3>星座示意</h3>' +
          pills('constellation', ['北斗七星', '仙后座'], state.constellation) +
          '<p class="help" style="margin-top:12px">点亮星点切换星座，点击窗墙上的切换牌返回太阳系。</p>');
  if (active === 'panel')
    html +=
      '<p class="help">门旁面板在三种模式下均可操作。在头显中指向对应的一行，按下扳机。</p>' +
      modePicker();
  root.innerHTML = html;
  if (active === 'wall') {
    paintPad();
    bindPad();
  }
}
function paintPad() {
  const pad = root.querySelector('.board-editor');
  if (pad) pad.getContext('2d').drawImage(wallArt(state, photo), 0, 0);
}
function startStroke(p) {
  if (state.strokes.length >= 160) state.strokes.shift();
  state.strokes.push([p]);
  dirtyInk();
}
function extendStroke(p) {
  const s = state.strokes.at(-1);
  if (!s || s.length >= 1600) return;
  const last = s.at(-1);
  if (Math.hypot(last[0] - p[0], last[1] - p[1]) < 0.002) return;
  s.push(p);
  dirtyInk();
}
function dirtyInk() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    world?.dirtyWall();
    paintPad();
  });
}
function bindPad() {
  const pad = root.querySelector('.board-editor');
  const coord = (e) => {
    const r = pad.getBoundingClientRect();
    return [
      limit((e.clientX - r.left) / r.width, 0, 1),
      (((e.clientY - r.top) / r.height) * 480 - 66) / 414,
    ];
  };
  pad.onpointerdown = (e) => {
    let [x, y] = coord(e);
    if (y < 0) {
      doWallTab(x);
      return;
    }
    if (state.wall === 'tasks') {
      toggleTask(Math.floor((y * 414) / 62));
      return;
    }
    if (state.wall !== 'board') return;
    dragStroke = true;
    pad.setPointerCapture(e.pointerId);
    startStroke([x, limit(y, 0, 1)]);
  };
  pad.onpointermove = (e) => {
    if (dragStroke) {
      const [x, y] = coord(e);
      if (y >= 0) extendStroke([x, limit(y, 0, 1)]);
    }
  };
  pad.onpointerup = pad.onpointercancel = () => {
    if (dragStroke) {
      dragStroke = false;
      persist();
    }
  };
}
function changeWall() {
  world?.dirtyWall();
  persist();
  render();
}
function doWallTab(x) {
  state.wall = WALL_TABS[Math.min(2, Math.floor((x * 900) / 270))];
  changeWall();
}
function toggleTask(i) {
  if (!state.tasks[i]) return;
  state.tasks[i].done = !state.tasks[i].done;
  changeWall();
}
root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-key]');
  if (!b) return;
  const k = b.dataset.key,
    v = b.dataset.val,
    n = Number(v);
  switch (k) {
    case 'open':
      openStation(v);
      return;
    case 'home':
      openStation('');
      return;
    case 'mode':
      selectMode(v);
      return;
    case 'shape':
      state.shape = n;
      break;
    case 'screen':
      screen = n;
      render();
      return;
    case 'wall':
      state.wall = WALL_TABS[n];
      changeWall();
      return;
    case 'undo':
      state.strokes.pop();
      changeWall();
      return;
    case 'delete-task':
      state.tasks.splice(n, 1);
      changeWall();
      return;
    case 'paper-reset':
      state.paperImage = '';
      state.paperLabel = '';
      photo = null;
      world?.art(null);
      changeWall();
      return;
    case 'window':
      state.view = n;
      break;
    case 'sky':
      state.sky = n === 0 ? 'solar' : 'stars';
      break;
    case 'constellation':
      state.constellation = n;
      break;
    case 'planet':
      state.planet = n;
      break;
    case 'play':
      state.running = !state.running;
      break;
    case 'plan':
      setView('plan');
      return;
    default:
      return;
  }
  world?.update();
  persist();
  render();
});
root.addEventListener('input', (e) => {
  const key = e.target.dataset.range;
  if (!key) return;
  const v = Number(e.target.value);
  if (key.startsWith('axis')) {
    state.screens[screen][Number(key.at(-1))] = v / 100;
    syncScreen();
  } else {
    state[key] = v;
    root.querySelector('[data-out="' + key + '"]').textContent = v + (key === 'size' ? '×' : '°');
  }
  world?.update();
});
root.addEventListener('change', async (e) => {
  if (e.target.dataset.range) {
    persist();
    return;
  }
  if (e.target.hasAttribute('data-task')) {
    toggleTask(Number(e.target.dataset.task));
    return;
  }
  if (e.target.id === 'paper-file' && e.target.files[0]) {
    const f = e.target.files[0],
      url = URL.createObjectURL(f);
    const img = new Image();
    try {
      img.src = url;
      await img.decode();
      const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
      const c = canvas(
        Math.max(1, Math.round(img.width * scale)),
        Math.max(1, Math.round(img.height * scale)),
      );
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      state.paperImage = c.toDataURL('image/jpeg', 0.82);
      state.paperLabel = f.name;
      photo = c;
      world?.art(c);
      changeWall();
    } catch {
      toast('无法读取图片，请选择 PNG、JPEG 或 WebP 文件。');
    } finally {
      URL.revokeObjectURL(url);
    }
  }
});
root.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'task-form') {
    const text = e.target.querySelector('input').value.trim();
    if (text && state.tasks.length < 6) {
      state.tasks.push({ text, done: false });
      changeWall();
    }
    return;
  }
  if (e.target.id === 'cal-form') {
    const data = new FormData(e.target),
      l = Object.fromEntries(Object.keys(DEFAULT_LAYOUT).map((k) => [k, Number(data.get(k))]));
    const err = validate(l);
    if (err) {
      $('#cal-error').textContent = err;
      return;
    }
    const turn = l.deskYaw - state.layout.deskYaw;
    state.screens = state.screens.map(([x, y, z]) => {
      const [rx, rz] = rotateXZ(x, z, turn);
      return [rx, y, rz];
    });
    state.layout = l;
    state.screens = state.screens.map((_, i) => {
      const [x, y, z] = screenCenter(state, i);
      return [x - l.deskX, y - l.deskH, z - l.deskZ];
    });
    world?.rebuild();
    measures();
    persist();
    render();
    toast('尺寸已应用');
  }
});
$('#cal').onclick = () => {
  openStation('cal');
  if (innerWidth < 651) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
function activate(kind, i, uv) {
  switch (kind) {
    case 'wall':
      if ((1 - uv.y) * 480 <= 66) doWallTab(uv.x);
      else if (state.wall === 'tasks') toggleTask(Math.floor(((1 - uv.y) * 480 - 66) / 62));
      return;
    case 'panel': {
      const row = Math.floor(((1 - uv.y) * 310 - 58) / 79);
      if (row >= 0 && row < 3) selectMode(Object.keys(modes)[row]);
      return;
    }
    case 'arm':
      state.shoulder = state.shoulder >= 70 ? -50 : state.shoulder + 10;
      break;
    case 'model':
      state.shape = (state.shape + 1) % shapes.length;
      break;
    case 'sky':
      state.sky = state.sky === 'solar' ? 'stars' : 'solar';
      break;
    case 'sun':
      state.running = !state.running;
      break;
    case 'constellation':
      state.constellation = 1 - state.constellation;
      break;
    case 'planet':
      state.planet = i;
      toast(planets[i]);
      break;
    case 'window':
      if (state.mode === 'normal') return;
      state.view = (state.view + 1) % views.length;
      break;
    default:
      return;
  }
  world?.update();
  persist();
  render();
}
let xrAvailable = false;
$('#xr').onclick = async () => {
  if (!xrAvailable || !world) {
    modal(
      '在头显中进入 MR',
      '请在支持沉浸式 AR 的头显浏览器中，通过 HTTPS 或 USB 转发的 localhost 打开本页。进入后，按提示采集书桌左右前角。',
    );
    return;
  }
  try {
    await world.enter();
  } catch (e) {
    modal(
      '未能启动 MR',
      e.name === 'NotAllowedError' ? '浏览器未获得本次沉浸式会话的权限。' : e.message,
    );
  }
};
async function checkXR() {
  try {
    xrAvailable = !!(isSecureContext && (await navigator.xr?.isSessionSupported('immersive-ar')));
  } catch {
    xrAvailable = false;
  }
}
navigator.xr?.addEventListener('devicechange', checkXR);
checkXR();
render();
measures();
try {
  world = viewer(state, {
    persist,
    adoptDeskWidth(deskW) {
      const layout = { ...state.layout, deskW };
      // A desk outside the editable floor plan can still be used in this XR session.
      if (validate(layout)) return;
      state.layout = layout;
      measures();
      render();
      persist();
    },
    startStroke,
    extendStroke,
    activate,
    screenReadout: syncScreen,
    selectedScreen(i) {
      if (screen !== i && active === 'screens') {
        screen = i;
        render();
      } else screen = i;
    },
    xrEnded() {
      toast('已返回桌面预览');
    },
  });
  if (location.hash === '#entry') setView('entry');
} catch (e) {
  console.warn('3D preview unavailable', e);
  setView('plan');
  $('#hint').textContent = '平面预览 · 三维视图需要 WebGL 2';
}
if (state.paperImage) {
  const img = new Image();
  img.onload = () => {
    photo = img;
    world?.art(img);
    paintPad();
  };
  img.src = state.paperImage;
}
