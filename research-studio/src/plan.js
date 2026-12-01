// Draw in metre coordinates so every footprint uses the same scale as the 3D scene.
export function floorPlan(l) {
  const scale = 600 / l.width,
    depth = l.length * scale;
  const text = (x, z, label, size = 18) =>
    `<text x="${x * scale}" y="${z * scale}" font-size="${size}" text-anchor="middle" dominant-baseline="central">${label}</text>`;
  const furniture = (x, z, yaw, items) =>
    `<g transform="translate(${x} ${z}) rotate(${-yaw})">${items}</g>`;
  const rect = (x, z, w, d, fill, r = 0) =>
    `<rect x="${x}" y="${z}" width="${w}" height="${d}" fill="${fill}" rx="${r}"/>`;
  const bed = furniture(
    l.bedX,
    l.bedZ,
    l.bedYaw,
    rect(-l.bedW / 2, -l.bedD / 2, l.bedW, l.bedD, '#b8c9c4', 0.045) +
      rect(-l.bedW * 0.37, -l.bedD * 0.43, l.bedW * 0.68, l.bedD * 0.14, '#e4e9e4', 0.028),
  );
  const desk = furniture(
    l.deskX,
    l.deskZ,
    l.deskYaw,
    rect(-l.deskW / 2, -l.deskD / 2, l.deskW, l.deskD, '#f5f3e9', 0.02),
  );
  const chair = furniture(
    l.chairX,
    l.chairZ,
    l.chairYaw,
    '<rect x="-.23" y="-.22" width=".46" height=".44" rx=".07" fill="#62736e"/><rect x="-.23" y=".13" width=".46" height=".09" rx=".035" fill="#394841"/>',
  );
  const doorRight = l.doorX + l.doorW / 2,
    doorLeft = l.doorX - l.doorW / 2;
  const winLeft = l.windowX - l.windowW / 2,
    winRight = l.windowX + l.windowW / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="从门口向窗墙看，床在左边，桌在窗下，座椅在桌子右侧。房门和衣柜为暂定位置。" viewBox="-87 -88 750 ${depth + 188}" font-family="system-ui,sans-serif" fill="#37524b">
    <g transform="scale(${scale})" stroke="#52695e" stroke-width=".012">
      <rect width="${l.width}" height="${l.length}" fill="#f4eee4" stroke="#36534d" stroke-width=".035"/>
      <path d="M${winLeft} 0 H${winRight}" stroke="#d3e7e2" stroke-width=".045"/>
      <path d="M${winLeft} -.012 H${winRight} M${winLeft} .012 H${winRight}" stroke="#56897c" stroke-width=".009"/>
      ${bed}${desk}${chair}
      <circle cx="${l.lampX}" cy="${l.lampZ}" r=".13" fill="#e6d5b3"/>
      <g stroke="#79887c" stroke-width=".011" stroke-dasharray=".036 .025">
        ${rect(l.closetX - l.closetW / 2, l.length - l.closetD, l.closetW, l.closetD, '#e2e4d9')}
        <path d="M${doorRight} ${l.length} v-${l.doorW} A${l.doorW} ${l.doorW} 0 0 0 ${doorLeft} ${l.length}" fill="none"/>
      </g>
      <path d="M${doorLeft} ${l.length} H${doorRight}" stroke="#f4eee4" stroke-width=".045"/>
    </g>
    ${text(l.windowX, -0.09, '窗', 15)}${text(l.deskX, l.deskZ, '书桌')}${text(l.bedX, l.bedZ, '床')}
    <g fill="#fff">${text(l.chairX, l.chairZ, '椅', 15)}</g>${text(l.lampX, l.lampZ, '灯', 14)}
    ${text(l.closetX, l.length - l.closetD / 2, '衣柜 · 待核实', 15)}${text(l.doorX, l.length + 0.13, '房门 · 待核实', 15)}
    <path d="M0 -44 H600 M0 -52 V-36 M600 -52 V-36 M-42 0 V${depth} M-51 0 H-33 M-51 ${depth} H-33" fill="none" stroke="#81998a" stroke-width="1.6"/>
    <text x="300" y="-55" font-size="20" text-anchor="middle">${l.width.toFixed(4)} m</text>
    <text transform="translate(-54 ${depth / 2}) rotate(-90)" font-size="20" text-anchor="middle">${l.length.toFixed(4)} m</text>
    <text x="300" y="${depth + 66}" text-anchor="middle" font-size="15">家具位置按照片估放 · 长宽沿用参考户型</text>
  </svg>`;
}
