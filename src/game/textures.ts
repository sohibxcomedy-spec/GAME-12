import * as THREE from 'three';
import { CharacterDef, EmblemType } from './types';

export interface ProceduralTextures {
  trackBed: THREE.CanvasTexture;
  barrierStripes: THREE.CanvasTexture;
  platformTile: THREE.CanvasTexture;
  tunnelWall: THREE.CanvasTexture;
  buildingFacades: THREE.CanvasTexture[];
  contactShadow: THREE.CanvasTexture;
  mysteryCrate: THREE.CanvasTexture;
  rampDeck: THREE.CanvasTexture;
  trainSideExpress: THREE.CanvasTexture;
  trainSideSilver: THREE.CanvasTexture;
  trainSideTeal: THREE.CanvasTexture;
  trainRoof: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function drawEmblemPath(
  ctx: CanvasRenderingContext2D,
  type: EmblemType,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  if (type === 'crown') {
    const w = size;
    const h = size * 0.78;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, h * 0.34);
    ctx.lineTo(-w * 0.56, -h * 0.25);
    ctx.lineTo(-w * 0.22, h * 0.04);
    ctx.lineTo(0, -h * 0.44);
    ctx.lineTo(w * 0.22, h * 0.04);
    ctx.lineTo(w * 0.56, -h * 0.25);
    ctx.lineTo(w * 0.5, h * 0.34);
    ctx.closePath();
    ctx.fill();
    // Base band
    ctx.fillRect(-w * 0.48, h * 0.42, w * 0.96, h * 0.14);
  } else if (type === 'flame') {
    const s = size * 0.55;
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.15);
    ctx.quadraticCurveTo(s * 0.9, -s * 0.2, s * 0.68, s * 0.55);
    ctx.quadraticCurveTo(s * 0.35, s * 1.0, 0, s * 0.92);
    ctx.quadraticCurveTo(-s * 0.6, s * 0.95, -s * 0.7, s * 0.35);
    ctx.quadraticCurveTo(-s * 0.78, -s * 0.25, -s * 0.22, -s * 0.42);
    ctx.quadraticCurveTo(-s * 0.12, -s * 0.02, 0, -s * 1.15);
    ctx.fill();
  } else {
    // Bold lightning bolt
    const s = size * 0.52;
    ctx.beginPath();
    ctx.moveTo(s * 0.16, -s * 1.1);
    ctx.lineTo(-s * 0.65, s * 0.12);
    ctx.lineTo(s * 0.02, s * 0.12);
    ctx.lineTo(-s * 0.18, s * 1.1);
    ctx.lineTo(s * 0.68, -s * 0.16);
    ctx.lineTo(s * 0.05, -s * 0.16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function createCharacterShirtTexture(def: CharacterDef): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = def.shirt;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle fabric shading
  const shade = ctx.createLinearGradient(0, 0, 256, 256);
  shade.addColorStop(0, 'rgba(255,255,255,0.2)');
  shade.addColorStop(1, 'rgba(15,23,42,0.1)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp crew neckline shadow
  ctx.strokeStyle = 'rgba(15,23,42,0.18)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, -8, 62, 0.25, Math.PI - 0.25);
  ctx.stroke();

  // Signature chest emblem
  drawEmblemPath(ctx, def.emblem, 128, 118, 92, def.emblemColor);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createHoodieBackTexture(def: CharacterDef): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = def.hoodieBase;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle shoulder color-block stripes
  ctx.fillStyle = def.hoodieAccent;
  ctx.fillRect(0, 0, 24, 256);
  ctx.fillRect(232, 0, 24, 256);
  // Bottom ribbed blue/accent hem
  ctx.fillRect(0, 224, 256, 32);

  // Subtle fabric seams
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 8, 208, 216);

  // Large iconic white crown/emblem on the BACK of the hoodie!
  drawEmblemPath(ctx, def.emblem, 128, 122, 124, def.backEmblemColor);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCargoLogoTexture(def: CharacterDef): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = def.pants;
  ctx.fillRect(0, 0, 128, 128);

  // Pocket seam stitching
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 108, 108);

  // Crisp angled white initial letter ("Z", "A", "K")
  ctx.save();
  ctx.translate(64, 68);
  ctx.rotate(-0.08);
  ctx.fillStyle = def.strapColor;
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.initialLetter, 3, 3);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(def.initialLetter, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeTrackBedCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Natural warm-gray crushed stone ballast
  ctx.fillStyle = '#6c6862';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 1 + Math.random() * 3.0;
    const v = 78 + Math.floor(Math.random() * 56);
    const warm = Math.floor(Math.random() * 10);
    ctx.fillStyle = `rgb(${v + warm},${v + 2},${v - 3})`;
    ctx.fillRect(x, y, s, s);
  }

  // Three lane weathered gravel beds + realistic oak sleepers
  const laneCenters = [85, 256, 427];
  for (const cx of laneCenters) {
    ctx.fillStyle = 'rgba(42, 36, 30, 0.36)';
    ctx.fillRect(cx - 60, 0, 120, 512);

    for (let y = 6; y < 512; y += 32) {
      // Drop shadow beneath wooden tie
      ctx.fillStyle = 'rgba(15, 12, 10, 0.42)';
      ctx.fillRect(cx - 50, y + 10, 100, 6);

      // Rich weathered oak sleeper
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(cx - 50, y, 100, 13);
      ctx.fillStyle = '#755336';
      ctx.fillRect(cx - 50, y, 100, 4);
      // Subtle wood grain line
      ctx.fillStyle = '#47311e';
      ctx.fillRect(cx - 42, y + 7, 84, 2);

      // Cast-iron tie plates & spikes
      ctx.fillStyle = '#272a30';
      ctx.fillRect(cx - 38, y + 1, 16, 11);
      ctx.fillRect(cx + 22, y + 1, 16, 11);
      ctx.fillStyle = '#525866';
      ctx.fillRect(cx - 35, y + 3, 3, 3);
      ctx.fillRect(cx + 32, y + 3, 3, 3);
    }

    // Subtle oil/brake-dust shading directly beneath steel rails
    ctx.fillStyle = 'rgba(20, 18, 16, 0.35)';
    ctx.fillRect(cx - 34, 0, 10, 512);
    ctx.fillRect(cx + 24, 0, 10, 512);
  }

  // Concrete ballast curb dividers between tracks
  ctx.fillStyle = '#9aa0a6';
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(164, 0, 12, 512);
  ctx.fillRect(336, 0, 12, 512);
  ctx.fillRect(498, 0, 14, 512);

  // Subtle concrete edge bevel
  ctx.fillStyle = '#c4cbd1';
  ctx.fillRect(12, 0, 3, 512);
  ctx.fillRect(496, 0, 3, 512);

  return c;
}

function makeBarrierStripesCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#ea580c';
  for (let x = -128; x < 384; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x - 16, 128);
    ctx.lineTo(x - 48, 128);
    ctx.closePath();
    ctx.fill();
  }
  // Scuffed steel top & bottom frames
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, 256, 10);
  ctx.fillRect(0, 118, 256, 10);
  // Subtle grime
  ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.fillRect(0, 0, 256, 128);
  return c;
}

function makeRampDeckCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 512);

  // Caution yellow side borders
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 24, 512);
  ctx.fillRect(232, 0, 24, 512);
  ctx.fillStyle = '#0f172a';
  for (let y = -32; y < 544; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(24, y + 18);
    ctx.lineTo(24, y + 36);
    ctx.lineTo(0, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(256, y);
    ctx.lineTo(232, y + 18);
    ctx.lineTo(232, y + 36);
    ctx.lineTo(256, y + 18);
    ctx.closePath();
    ctx.fill();
  }

  // Up-arrow chevrons guiding runner onto train roof!
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 90; y < 480; y += 110) {
    ctx.beginPath();
    ctx.moveTo(76, y + 26);
    ctx.lineTo(128, y - 16);
    ctx.lineTo(180, y + 26);
    ctx.stroke();
  }
  return c;
}

function makePlatformTileCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c8ced4';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#9aa3ac';
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(51,65,85,0.1)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2.5, 2.5);
  }

  // Tactile yellow safety edge stripe
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 30, 256);
  ctx.fillStyle = '#ca8a04';
  for (let y = 8; y < 256; y += 18) {
    ctx.fillRect(6, y, 18, 6);
  }
  return c;
}

function makeTunnelWallCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2f3844';
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 32;
  const colW = 64;
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : colW / 2;
    for (let col = -1; col < 5; col++) {
      const shade = 48 + ((row * 19 + col * 29) & 15);
      ctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 12})`;
      ctx.fillRect(col * colW + offset + 2, row * rowH + 2, colW - 4, rowH - 4);
    }
  }
  // Caution rail band near bottom
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 208, 256, 18);
  ctx.fillStyle = '#1f2937';
  for (let x = -32; x < 288; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 208);
    ctx.lineTo(x + 16, 208);
    ctx.lineTo(x + 6, 226);
    ctx.lineTo(x - 10, 226);
    ctx.closePath();
    ctx.fill();
  }
  return c;
}

function makeBuildingFacadeCanvas(baseColor: string, windowLit: string, trimColor: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle architectural stone/brick horizontal texture
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.04)';
    ctx.fillRect(0, y, 256, 2);
  }

  // Floor ledges
  ctx.fillStyle = trimColor;
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(0, y, 256, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, y + 7, 256, 4);
    ctx.fillStyle = trimColor;
  }

  // Realistic recessed windows with subtle sky reflection
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * 64 + 14;
      const y = row * 64 + 18;
      const w = 36;
      const h = 36;
      // Window frame shadow
      ctx.fillStyle = trimColor;
      ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
      // Glass gradient
      const lit = Math.random() > 0.3;
      const g = ctx.createLinearGradient(x, y, x, y + h);
      if (lit) {
        g.addColorStop(0, windowLit);
        g.addColorStop(1, '#334155');
      } else {
        g.addColorStop(0, '#334155');
        g.addColorStop(1, '#0f172a');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);

      // Mullion divider
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + w / 2 - 1, y, 2, h);
      // Window sill
      ctx.fillStyle = trimColor;
      ctx.fillRect(x - 4, y + h, w + 8, 5);
    }
  }
  return c;
}

function makeContactShadowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(10, 15, 30, 0.72)');
  grad.addColorStop(0.55, 'rgba(10, 15, 30, 0.28)');
  grad.addColorStop(1, 'rgba(10, 15, 30, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

function makeMysteryCrateCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Vibrant golden-yellow crate matching the attached hero art!
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(0.5, '#fbbf24');
  grad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Beveled orange-amber outer rim
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, 232, 232);

  // Crisp highlight inner frame
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 28, 200, 200);

  // Corner bolts
  ctx.fillStyle = '#92400e';
  for (const [bx, by] of [[38, 38], [218, 38], [38, 218], [218, 218]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bold white question mark with warm drop shadow
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 165px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(146, 64, 14, 0.55)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 7;
  ctx.fillText('?', 128, 138);
  return c;
}

function makeRealisticTrainSideCanvas(
  upperColor: string,
  windowBandColor: string,
  stripeColor: string,
  lowerSkirtColor: string,
  carLabel: string,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  // 1. Upper roof fascia
  ctx.fillStyle = upperColor;
  ctx.fillRect(0, 0, 1024, 96);

  // 2. Clean window band
  ctx.fillStyle = windowBandColor;
  ctx.fillRect(0, 96, 1024, 136);

  // 3. Bold express livery accent stripes
  ctx.fillStyle = stripeColor;
  ctx.fillRect(0, 232, 1024, 34);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 224, 1024, 8);

  // 4. Lower metallic/painted skirt body
  ctx.fillStyle = lowerSkirtColor;
  ctx.fillRect(0, 266, 1024, 118);

  // Subtle stainless-steel corrugated horizontal ribs on lower skirt
  for (let y = 278; y < 372; y += 12) {
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fillRect(0, y, 1024, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, y + 3, 1024, 3);
  }

  // Soft vertical body curvature sheen
  const bodySheen = ctx.createLinearGradient(0, 0, 0, 384);
  bodySheen.addColorStop(0, 'rgba(255,255,255,0.22)');
  bodySheen.addColorStop(0.2, 'rgba(255,255,255,0.0)');
  bodySheen.addColorStop(0.85, 'rgba(0,0,0,0.05)');
  bodySheen.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = bodySheen;
  ctx.fillRect(0, 0, 1024, 384);

  // Vertical car panel seams
  ctx.strokeStyle = 'rgba(15,23,42,0.22)';
  ctx.lineWidth = 3;
  for (const sx of [16, 206, 306, 512, 718, 818, 1008]) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, 384);
    ctx.stroke();
  }

  // Double sliding passenger doors (x = 206..306 and 718..818)
  for (const dx of [206, 718]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(dx, 92, 100, 276);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.strokeRect(dx + 2, 94, 96, 272);
    // Center rubber gasket seam
    ctx.fillStyle = '#111827';
    ctx.fillRect(dx + 48, 94, 4, 272);
    // Twin rounded-feel tall door windows
    for (const wx of [dx + 10, dx + 56]) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(wx, 114, 34, 98);
      ctx.fillStyle = '#93c5fd';
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.moveTo(wx + 2, 212);
      ctx.lineTo(wx + 16, 114);
      ctx.lineTo(wx + 24, 114);
      ctx.lineTo(wx + 10, 212);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Safety stripe at door bottom
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(dx + 4, 356, 92, 8);
  }

  // Recessed tinted panoramic passenger windows with warm interior glow hint
  const winPositions = [42, 122, 336, 422, 536, 622, 848, 928];
  for (const wx of winPositions) {
    const wy = 116;
    const ww = 66;
    const wh = 88;
    // Aluminum frame bevel
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
    // Tinted glass with warm interior + cool sky reflection gradient
    const wg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    wg.addColorStop(0, '#0f172a');
    wg.addColorStop(0.45, '#1e3a5f');
    wg.addColorStop(0.85, '#3b2e26');
    wg.addColorStop(1, '#1e293b');
    ctx.fillStyle = wg;
    ctx.fillRect(wx, wy, ww, wh);
    // Diagonal sunlit reflection slash
    ctx.fillStyle = 'rgba(224, 242, 254, 0.28)';
    ctx.beginPath();
    ctx.moveTo(wx + 6, wy + wh);
    ctx.lineTo(wx + 30, wy);
    ctx.lineTo(wx + 44, wy);
    ctx.lineTo(wx + 20, wy + wh);
    ctx.closePath();
    ctx.fill();
    // Subtle aluminum rim
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(wx, wy, ww, wh);
  }

  // Crisp rail car number / express lettering
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(carLabel, 48, 326);
  ctx.fillText(carLabel, 844, 326);

  return c;
}

function makeTrainRoofCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9aa3ad';
  ctx.fillRect(0, 0, 256, 512);
  // Subtle roof ribbing & anti-slip walkway strip down center
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.14)';
    ctx.fillRect(0, y, 256, 3);
  }
  ctx.fillStyle = '#64748b';
  ctx.fillRect(68, 0, 120, 512);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.strokeRect(68, 0, 120, 512);
  return c;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const trackBed = finalizeTexture(makeTrackBedCanvas(), maxAnisotropy, 1, 6);
  const barrierStripes = finalizeTexture(makeBarrierStripesCanvas(), maxAnisotropy);
  const platformTile = finalizeTexture(makePlatformTileCanvas(), maxAnisotropy, 1, 5);
  const tunnelWall = finalizeTexture(makeTunnelWallCanvas(), maxAnisotropy, 4, 2);
  const contactShadow = finalizeTexture(makeContactShadowCanvas(), maxAnisotropy);
  const mysteryCrate = finalizeTexture(makeMysteryCrateCanvas(), maxAnisotropy);
  const rampDeck = finalizeTexture(makeRampDeckCanvas(), maxAnisotropy);
  const trainRoof = finalizeTexture(makeTrainRoofCanvas(), maxAnisotropy);

  // Realistic, rich architectural building facades (warm limestone, terracotta, steel glass, sage stone)
  const buildingFacades = [
    finalizeTexture(makeBuildingFacadeCanvas('#dfd4c3', '#a8d5f5', '#b8a993'), maxAnisotropy, 1, 2),
    finalizeTexture(makeBuildingFacadeCanvas('#5f7894', '#fde68a', '#3d5168'), maxAnisotropy, 1, 2),
    finalizeTexture(makeBuildingFacadeCanvas('#b96f56', '#fed7aa', '#8c4c38'), maxAnisotropy, 1, 2),
    finalizeTexture(makeBuildingFacadeCanvas('#7c9487', '#e0f2fe', '#566b60'), maxAnisotropy, 1, 2),
  ];

  // Three realistic train liveries — starting with classic Red/Cream/Amber Express like the user's attached art!
  const trainSideExpress = finalizeTexture(
    makeRealisticTrainSideCanvas('#b91c1c', '#f5e9cf', '#f59e0b', '#1e3a5f', 'EXPRESS 104'),
    maxAnisotropy,
  );
  const trainSideSilver = finalizeTexture(
    makeRealisticTrainSideCanvas('#475569', '#e2e8f0', '#0284c7', '#64748b', 'METRO 208'),
    maxAnisotropy,
  );
  const trainSideTeal = finalizeTexture(
    makeRealisticTrainSideCanvas('#0f766e', '#ecfdf5', '#ea580c', '#1f2937', 'COASTAL 312'),
    maxAnisotropy,
  );

  const all: THREE.CanvasTexture[] = [
    trackBed,
    barrierStripes,
    platformTile,
    tunnelWall,
    contactShadow,
    mysteryCrate,
    rampDeck,
    trainRoof,
    trainSideExpress,
    trainSideSilver,
    trainSideTeal,
    ...buildingFacades,
  ];

  return {
    trackBed,
    barrierStripes,
    platformTile,
    tunnelWall,
    buildingFacades,
    contactShadow,
    mysteryCrate,
    rampDeck,
    trainSideExpress,
    trainSideSilver,
    trainSideTeal,
    trainRoof,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
