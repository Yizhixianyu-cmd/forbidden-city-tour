import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createPalaceTextures() {
  // 1. Golden glazed roof tiles (琉璃瓦) - sunny & snowy variants + bump map
  const roofClean = createRoofCanvas(0);
  const roofSnow = createRoofCanvas(0.58);
  const roofBump = createRoofBumpCanvas();

  // 2. Vermilion palace wall (朱红宫墙)
  const wallCanvas = createVermilionWallCanvas();

  // 3. Fortress grey brick wall (城墙青砖)
  const fortressCanvas = createFortressBrickCanvas();

  // 4. White marble (汉白玉)
  const marbleCanvas = createMarbleCanvas();

  // 5. Dragon carved marble ramp (丹陛御路)
  const dragonRampCanvas = createDragonRampCanvas();

  // 6. Courtyard brick paving (金砖/城砖墁地) - clean & snowy
  const pavingClean = createCourtyardPavingCanvas(0);
  const pavingSnow = createCourtyardPavingCanvas(0.55);

  // 7. Hexi polychrome painted beams & dougong eaves (和玺彩画斗拱)
  const hexiCanvas = createHexiBeamCanvas();

  // 8. Palace vermilion doors with 9x9 golden studs + lattice windows & night glow
  const gateDoorCanvas = createPalaceGateDoorCanvas();
  const latticeFacade = createLatticeFacadeCanvas(false);
  const latticeGlow = createLatticeFacadeCanvas(true);

  return {
    roofClean: finalizeTexture(roofClean, { repeatX: 6, repeatY: 3 }),
    roofSnow: finalizeTexture(roofSnow, { repeatX: 6, repeatY: 3 }),
    roofBump: finalizeTexture(roofBump, { repeatX: 6, repeatY: 3, srgb: false }),
    wall: finalizeTexture(wallCanvas, { repeatX: 3, repeatY: 1 }),
    fortress: finalizeTexture(fortressCanvas, { repeatX: 8, repeatY: 2 }),
    marble: finalizeTexture(marbleCanvas, { repeatX: 3, repeatY: 2 }),
    dragonRamp: finalizeTexture(dragonRampCanvas, { repeatX: 1, repeatY: 1 }),
    pavingClean: finalizeTexture(pavingClean, { repeatX: 46, repeatY: 96 }),
    pavingSnow: finalizeTexture(pavingSnow, { repeatX: 46, repeatY: 96 }),
    hexi: finalizeTexture(hexiCanvas, { repeatX: 4, repeatY: 1 }),
    gateDoor: finalizeTexture(gateDoorCanvas, { repeatX: 1, repeatY: 1 }),
    latticeFacade: finalizeTexture(latticeFacade, { repeatX: 5, repeatY: 1 }),
    latticeGlow: finalizeTexture(latticeGlow, { repeatX: 5, repeatY: 1 })
  };
}

function createRoofCanvas(snowLevel) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#c2831a');
  grad.addColorStop(0.5, '#d99c26');
  grad.addColorStop(1, '#ba7a14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const cols = 24;
  const colW = 512 / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * colW;
    const cg = ctx.createLinearGradient(x, 0, x + colW, 0);
    cg.addColorStop(0, 'rgba(65, 34, 4, 0.45)');
    cg.addColorStop(0.25, 'rgba(255, 224, 130, 0.36)');
    cg.addColorStop(0.5, 'rgba(255, 240, 175, 0.48)');
    cg.addColorStop(0.8, 'rgba(170, 108, 18, 0.25)');
    cg.addColorStop(1, 'rgba(55, 26, 2, 0.52)');
    ctx.fillStyle = cg;
    ctx.fillRect(x, 0, colW, 512);
  }

  // Horizontal tile lap seams
  const rows = 20;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.fillStyle = 'rgba(72, 36, 5, 0.36)';
    ctx.fillRect(0, y, 512, 2.2);
    ctx.fillStyle = 'rgba(255, 232, 158, 0.22)';
    ctx.fillRect(0, y + 2.2, 512, 1.4);
  }

  // Eave round drip tiles (瓦当) along bottom band
  ctx.fillStyle = '#8b580c';
  ctx.fillRect(0, 488, 512, 24);
  for (let i = 0; i < cols; i++) {
    const cx = i * colW + colW * 0.5;
    ctx.beginPath();
    ctx.arc(cx, 500, colW * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c357';
    ctx.fill();
    ctx.strokeStyle = '#6f4206';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (snowLevel > 0) {
    // Organic winter snow resting in tile flutes and upper slopes
    for (let i = 0; i < cols; i++) {
      const x = i * colW;
      const sg = ctx.createLinearGradient(0, 0, 0, 512);
      sg.addColorStop(0, `rgba(246, 250, 255, ${0.88 * snowLevel})`);
      sg.addColorStop(0.62, `rgba(242, 247, 253, ${0.76 * snowLevel})`);
      sg.addColorStop(0.86, `rgba(235, 242, 250, ${0.42 * snowLevel})`);
      sg.addColorStop(1, 'rgba(235, 242, 250, 0.08)');
      ctx.fillStyle = sg;
      ctx.fillRect(x + 2, 0, colW - 4, 485);
    }
    // Delicate snow drifts & speckles so golden ridges still peek through
    for (let s = 0; s < 320; s++) {
      const sx = ((s * 73) % 512);
      const sy = ((s * 139) % 470);
      const r = 3 + (s % 11);
      ctx.fillStyle = `rgba(252, 254, 255, ${0.18 * snowLevel})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return canvas;
}

function createRoofBumpCanvas() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  const cols = 16;
  const colW = 256 / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * colW;
    const g = ctx.createLinearGradient(x, 0, x + colW, 0);
    g.addColorStop(0, '#303030');
    g.addColorStop(0.5, '#f0f0f0');
    g.addColorStop(1, '#303030');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, colW, 256);
  }
  for (let r = 0; r < 14; r++) {
    ctx.fillStyle = 'rgba(20,20,20,0.45)';
    ctx.fillRect(0, r * (256 / 14), 256, 2);
  }
  return canvas;
}

function createVermilionWallCanvas() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#8d231b');
  grad.addColorStop(0.45, '#9d2920');
  grad.addColorStop(0.84, '#882119');
  grad.addColorStop(0.85, '#6a6560');
  grad.addColorStop(1, '#58544f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mineral plaster warmth
  for (let i = 0; i < 1800; i++) {
    const x = (i * 97) % 512;
    const y = (i * 151) % 432;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 195, 160, 0.045)' : 'rgba(42, 8, 5, 0.05)';
    ctx.fillRect(x, y, 4 + (i % 7), 3 + (i % 5));
  }

  // Subtle top cornice shadow
  const topShadow = ctx.createLinearGradient(0, 0, 0, 36);
  topShadow.addColorStop(0, 'rgba(30, 8, 5, 0.35)');
  topShadow.addColorStop(1, 'rgba(30, 8, 5, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 0, 512, 36);

  // Stone base seam
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 434, 512, 3);
  return canvas;
}

function createFortressBrickCanvas() {
  const { canvas, ctx } = makeCanvas(512, 512);
  // Forbidden City outer/Meridian gate walls are deep crimson-terracotta plaster over grey brick base
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#81221b');
  grad.addColorStop(0.76, '#8e2820');
  grad.addColorStop(0.78, '#6e6a65');
  grad.addColorStop(1, '#55524e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Faint brick course lines showing through plaster
  const rows = 24;
  const rh = 512 / rows;
  ctx.strokeStyle = 'rgba(38, 12, 10, 0.16)';
  ctx.lineWidth = 1;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    const offset = (r % 2) * 24;
    for (let x = offset; x < 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rh);
      ctx.stroke();
    }
  }
  return canvas;
}

function createMarbleCanvas() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#ece6db';
  ctx.fillRect(0, 0, 512, 512);

  // Soft jade-ivory veining
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(182, 174, 160, 0.24)' : 'rgba(255, 253, 248, 0.34)';
    ctx.lineWidth = 1.5 + (i % 4);
    ctx.beginPath();
    let y = (i * 23) % 512;
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      y += Math.sin(x * 0.02 + i) * 7;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Carved stone block seams
  ctx.strokeStyle = 'rgba(130, 122, 110, 0.24)';
  ctx.lineWidth = 1.5;
  for (let r = 0; r < 6; r++) {
    const y = r * (512 / 6);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let c = 0; c < 4; c++) {
    const x = c * 128;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  return canvas;
}

function createDragonRampCanvas() {
  const { canvas, ctx } = makeCanvas(256, 512);
  ctx.fillStyle = '#e8e2d6';
  ctx.fillRect(0, 0, 256, 512);

  // Carved border frame
  ctx.strokeStyle = '#b4aa98';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 488);
  ctx.strokeStyle = '#c8bfb0';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 208, 464);

  // Cloud & Dragon bas-relief abstraction (丹陛云龙浮雕)
  for (let y = 52; y < 470; y += 54) {
    ctx.strokeStyle = 'rgba(145, 136, 122, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, y, 42, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 252, 245, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(128, y - 3, 40, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Stylized dragon coil & flame pearl
    ctx.fillStyle = 'rgba(176, 166, 148, 0.45)';
    ctx.beginPath();
    ctx.arc(128, y - 14, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(128, 118, 104, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(56, y - 8);
    ctx.bezierCurveTo(86, y - 34, 170, y + 14, 200, y - 12);
    ctx.stroke();
  }

  // Sea wave mountains (海水江崖) at bottom
  ctx.fillStyle = 'rgba(160, 152, 138, 0.35)';
  ctx.beginPath();
  ctx.moveTo(28, 480);
  ctx.lineTo(128, 420);
  ctx.lineTo(228, 480);
  ctx.closePath();
  ctx.fill();
  return canvas;
}

function createCourtyardPavingCanvas(snowLevel) {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#8b8a87';
  ctx.fillRect(0, 0, 512, 512);

  const size = 64;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const shade = 128 + (((row * 17 + col * 31) % 21) - 10);
      ctx.fillStyle = `rgb(${shade}, ${shade - 1}, ${shade - 3})`;
      ctx.fillRect(col * size + 1, row * size + 1, size - 2, size - 2);
      ctx.strokeStyle = 'rgba(56, 54, 52, 0.38)';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * size + 1, row * size + 1, size - 2, size - 2);
    }
  }

  if (snowLevel > 0) {
    // Frost & snow powder settled in brick joints and random drifts
    ctx.fillStyle = `rgba(238, 244, 250, ${0.42 * snowLevel})`;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 48; i++) {
      const x = (i * 107) % 512;
      const y = (i * 193) % 512;
      const rad = 28 + (i % 45);
      const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
      g.addColorStop(0, `rgba(248, 251, 255, ${0.42 * snowLevel})`);
      g.addColorStop(1, 'rgba(248, 251, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas;
}

function createHexiBeamCanvas() {
  const { canvas, ctx } = makeCanvas(512, 128);
  // Deep lapis blue and malachite green imperial Hexi painted beams (青绿和玺彩画)
  ctx.fillStyle = '#143c52';
  ctx.fillRect(0, 0, 512, 128);

  // Upper bracket rhythm (斗拱)
  ctx.fillStyle = '#1f5b4a';
  ctx.fillRect(0, 0, 512, 54);
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = '#0c2939';
    ctx.fillRect(x + 4, 6, 24, 42);
    ctx.fillStyle = '#dfae45';
    ctx.fillRect(x + 8, 12, 16, 8);
    ctx.fillStyle = '#2d7a62';
    ctx.fillRect(x + 6, 24, 20, 12);
    ctx.fillStyle = '#e5bc5c';
    ctx.fillRect(x + 11, 38, 10, 6);
  }

  // Gold dividing bands & dragon medallion motifs
  ctx.fillStyle = '#e2b144';
  ctx.fillRect(0, 54, 512, 6);
  ctx.fillRect(0, 118, 512, 6);

  for (let x = 32; x < 512; x += 128) {
    ctx.fillStyle = '#226552';
    ctx.fillRect(x - 24, 66, 112, 46);
    ctx.strokeStyle = '#e8bd59';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 20, 70, 104, 38);

    // Golden scroll motif
    ctx.beginPath();
    ctx.arc(x + 32, 89, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 10, 89);
    ctx.quadraticCurveTo(x + 12, 74, x + 32, 89);
    ctx.quadraticCurveTo(x + 52, 104, x + 74, 89);
    ctx.stroke();
  }
  return canvas;
}

function createPalaceGateDoorCanvas() {
  const { canvas, ctx } = makeCanvas(256, 384);
  // Deep vermilion palace doors with 9x9 golden studs (九行九列金钉)
  ctx.fillStyle = '#7e1a14';
  ctx.fillRect(0, 0, 256, 384);

  // Center split between twin doors
  ctx.fillStyle = '#330907';
  ctx.fillRect(125, 0, 6, 384);

  // Gold brass trim at bottom & frame
  ctx.fillStyle = '#b9892d';
  ctx.fillRect(0, 356, 256, 28);
  ctx.strokeStyle = '#d8aa45';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 112, 342);
  ctx.strokeRect(136, 8, 112, 342);

  // 9x9 golden door studs on each door leaf
  for (const offsetX of [18, 146]) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cx = offsetX + c * 11.5;
        const cy = 28 + r * 26;
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#f2c95d';
        ctx.fill();
        ctx.fillStyle = '#8b5e12';
        ctx.beginPath();
        ctx.arc(cx + 1, cy + 1, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Bronze beast knocker ring (铺首衔环)
    ctx.strokeStyle = '#e5b84b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(offsetX + 46, 286, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c9932c';
    ctx.beginPath();
    ctx.arc(offsetX + 46, 276, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

function createLatticeFacadeCanvas(emissiveOnly) {
  const { canvas, ctx } = makeCanvas(256, 256);
  if (emissiveOnly) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 256, 256);
  } else {
    ctx.fillStyle = '#731b15';
    ctx.fillRect(0, 0, 256, 256);
  }

  // Four palace lattice doors/windows per bay (隔扇门窗)
  const panelW = 64;
  for (let i = 0; i < 4; i++) {
    const x = i * panelW;
    // Upper glowing paper lattice window
    ctx.fillStyle = emissiveOnly ? '#ffb957' : '#d9c8a2';
    ctx.fillRect(x + 7, 18, panelW - 14, 142);

    // Fine traditional diamond-flower wooden lattice muntins (三交六椀菱花)
    ctx.strokeStyle = emissiveOnly ? '#2b1204' : '#7b1d17';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(x + 7, 18, panelW - 14, 142);
    for (let y = 36; y < 160; y += 22) {
      ctx.beginPath();
      ctx.moveTo(x + 7, y);
      ctx.lineTo(x + panelW - 7, y);
      ctx.stroke();
    }
    for (let gx = x + 19; gx < x + panelW - 8; gx += 14) {
      ctx.beginPath();
      ctx.moveTo(gx, 18);
      ctx.lineTo(gx, 160);
      ctx.stroke();
    }

    // Lower solid vermilion wainscot skirt panel (裙板)
    if (!emissiveOnly) {
      ctx.fillStyle = '#8b211a';
      ctx.fillRect(x + 6, 168, panelW - 12, 78);
      ctx.strokeStyle = '#c8963e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 11, 174, panelW - 22, 66);
    }
  }
  return canvas;
}

export function createPlaqueTexture(text, vertical = false) {
  const w = vertical ? 160 : 384;
  const h = vertical ? 320 : 144;
  const { canvas, ctx } = makeCanvas(w, h);

  // Royal lapis-blue lacquer background with gilded dragon-gold double border
  ctx.fillStyle = '#122c4a';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e5b74e';
  ctx.lineWidth = 10;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  ctx.strokeStyle = '#9c6e18';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  // Corner gold accents
  ctx.fillStyle = '#f3cc6c';
  for (const [cx, cy] of [
    [16, 16],
    [w - 16, 16],
    [16, h - 16],
    [w - 16, h - 16]
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f8d778';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (vertical) {
    const chars = Array.from(text);
    const fontSize = chars.length > 3 ? 46 : 56;
    ctx.font = `700 ${fontSize}px "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif`;
    const spacing = (h - 72) / chars.length;
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, w / 2, 36 + spacing * (idx + 0.5));
    });
  } else {
    const fontSize = text.length > 3 ? 52 : 62;
    ctx.font = `700 ${fontSize}px "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif`;
    ctx.fillText(text, w / 2, h / 2 + 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
