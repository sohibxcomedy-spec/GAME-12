import * as THREE from 'three';
import { CharacterDef, HoverboardDef, PowerUpType } from './types';
import {
  createCargoLogoTexture,
  createCharacterShirtTexture,
  createHoodieBackTexture,
  ProceduralTextures,
} from './textures';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  shoeGlowL: THREE.Mesh;
  shoeGlowR: THREE.Mesh;
  jetpack: THREE.Group;
  flameL: THREE.Mesh;
  flameR: THREE.Mesh;
  magnetAura: THREE.Group;
  shieldDome: THREE.Mesh;
  boardMount: THREE.Group;
}

export function buildHoverboardModel(def: HoverboardDef): THREE.Group {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(0, -1.18);
  shape.quadraticCurveTo(0.46, -0.95, 0.44, -0.1);
  shape.lineTo(0.42, 0.65);
  shape.quadraticCurveTo(0.36, 1.15, 0, 1.24);
  shape.quadraticCurveTo(-0.36, 1.15, -0.42, 0.65);
  shape.lineTo(-0.44, -0.1);
  shape.quadraticCurveTo(-0.46, -0.95, 0, -1.18);

  const deckGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  deckGeo.rotateX(Math.PI / 2);
  deckGeo.center();

  const deckMat = new THREE.MeshStandardMaterial({
    color: def.primary,
    roughness: def.style === 'gold' ? 0.2 : 0.34,
    metalness: def.style === 'gold' ? 0.88 : 0.28,
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = 0.22;
  deck.castShadow = true;
  group.add(deck);

  const stripeMat = new THREE.MeshStandardMaterial({
    color: def.secondary,
    roughness: 0.5,
    metalness: 0.15,
  });
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 1.85), stripeMat);
  stripe.position.y = 0.29;
  group.add(stripe);

  const trimMat = new THREE.MeshStandardMaterial({
    color: def.trim,
    roughness: 0.35,
    metalness: 0.65,
  });
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 1.65), trimMat);
  railL.position.set(-0.44, 0.22, 0);
  const railR = railL.clone();
  railR.position.x = 0.44;
  group.add(railL, railR);

  const podGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.08, 12);
  const podMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.8 });
  const glowMat = new THREE.MeshBasicMaterial({ color: def.glow });
  for (const z of [-0.62, 0.62]) {
    const pod = new THREE.Mesh(podGeo, podMat);
    pod.position.set(0, 0.12, z);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12), glowMat);
    ring.position.set(0, 0.075, z);
    group.add(pod, ring);
  }

  if (def.style === 'turbine' || def.style === 'solar' || def.style === 'bolt') {
    const coneGeo = new THREE.CylinderGeometry(0.07, 0.12, 0.36, 10);
    coneGeo.rotateX(Math.PI / 2);
    for (const x of [-0.26, 0.26]) {
      const jet = new THREE.Mesh(coneGeo, podMat);
      jet.position.set(x, 0.2, 1.04);
      const flare = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), glowMat);
      flare.scale.set(1, 0.8, 1.8);
      flare.position.set(x, 0.2, 1.24);
      group.add(jet, flare);
    }
  }

  if (def.style === 'solar') {
    const finGeo = new THREE.BoxGeometry(0.06, 0.26, 0.42);
    for (const x of [-0.36, 0, 0.36]) {
      const fin = new THREE.Mesh(finGeo, trimMat);
      fin.position.set(x, 0.34, 0.92);
      fin.rotation.x = -0.35;
      group.add(fin);
    }
  }

  return group;
}

function buildSpikyHair(hairMat: THREE.MeshStandardMaterial, highlightMat: THREE.MeshStandardMaterial, variant: CharacterDef['hairStyle']): THREE.Group {
  const hair = new THREE.Group();

  // Inner hair dome hugging top/back of head
  const baseDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hairMat,
  );
  baseDome.position.set(0, 0.31, 0.03);
  baseDome.rotation.x = 0.28;
  baseDome.castShadow = true;
  hair.add(baseDome);

  // Sculpted dynamic anime-style swept spikes (matches Zayn Storm silhouette!)
  const addSpike = (
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    r: number,
    h: number,
    useHighlight = false,
  ) => {
    const s = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), useHighlight ? highlightMat : hairMat);
    s.position.set(x, y, z);
    s.rotation.set(rx, ry, rz);
    s.castShadow = true;
    hair.add(s);
  };

  // Crown & top windswept spikes
  addSpike(0.0, 0.66, 0.04, -0.35, 0, 0.08, 0.13, 0.34, true);
  addSpike(-0.14, 0.62, -0.02, -0.45, 0, 0.42, 0.11, 0.3, false);
  addSpike(0.16, 0.63, 0.02, -0.38, 0, -0.36, 0.115, 0.32, true);
  addSpike(-0.22, 0.54, 0.12, -0.25, 0, 0.72, 0.1, 0.28, false);
  addSpike(0.24, 0.54, 0.1, -0.28, 0, -0.68, 0.105, 0.28, false);

  // Iconic front spiky bangs sweeping over forehead (leaving expressive eyes fully visible!)
  addSpike(-0.12, 0.53, -0.2, -1.02, 0.25, 0.28, 0.085, 0.26, true);
  addSpike(0.06, 0.55, -0.22, -1.05, -0.15, -0.22, 0.08, 0.25, false);
  addSpike(0.2, 0.5, -0.16, -0.9, -0.4, -0.48, 0.075, 0.24, true);

  // Back spiky tufts (key silhouette seen during gameplay!)
  addSpike(0.0, 0.56, 0.24, 0.85, 0, 0.0, 0.12, 0.3, false);
  addSpike(-0.15, 0.5, 0.26, 0.95, 0, 0.35, 0.105, 0.26, true);
  addSpike(0.15, 0.5, 0.26, 0.95, 0, -0.35, 0.105, 0.26, false);
  addSpike(0.0, 0.38, 0.3, 1.35, 0, 0.0, 0.11, 0.22, false);
  addSpike(-0.18, 0.36, 0.25, 1.25, 0, 0.5, 0.085, 0.2, false);
  addSpike(0.18, 0.36, 0.25, 1.25, 0, -0.5, 0.085, 0.2, false);

  // Subtle variant flare for companion runners
  if (variant === 'blaze-spiky') {
    addSpike(0.0, 0.72, -0.05, -0.55, 0, -0.05, 0.11, 0.38, true);
  } else if (variant === 'volt-spiky') {
    addSpike(-0.26, 0.58, -0.05, -0.5, 0, 0.85, 0.095, 0.32, true);
    addSpike(0.26, 0.58, -0.05, -0.5, 0, -0.85, 0.095, 0.32, true);
  }

  return hair;
}

export function buildCharacterModel(def: CharacterDef, boardDef: HoverboardDef): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.98;
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: def.skin, roughness: 0.62, metalness: 0.0 });
  const hoodieMat = new THREE.MeshStandardMaterial({ color: def.hoodieBase, roughness: 0.72, metalness: 0.04 });
  const accentMat = new THREE.MeshStandardMaterial({ color: def.hoodieAccent, roughness: 0.55, metalness: 0.08 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: def.pants, roughness: 0.82, metalness: 0.02 });
  const strapMat = new THREE.MeshStandardMaterial({ color: def.strapColor, roughness: 0.52, metalness: 0.08 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: def.gloveColor, roughness: 0.65, metalness: 0.1 });
  const gloveAccMat = new THREE.MeshStandardMaterial({ color: def.gloveAccent, roughness: 0.45, metalness: 0.15 });
  const shoeMainMat = new THREE.MeshStandardMaterial({ color: def.shoePrimary, roughness: 0.42, metalness: 0.1 });
  const shoeSecMat = new THREE.MeshStandardMaterial({ color: def.shoeSecondary, roughness: 0.4, metalness: 0.12 });
  const soleMat = new THREE.MeshStandardMaterial({ color: def.shoeSole, roughness: 0.65, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: def.hair, roughness: 0.68, metalness: 0.05 });
  const hairHiMat = new THREE.MeshStandardMaterial({ color: def.hairHighlight, roughness: 0.58, metalness: 0.08 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45, metalness: 0.0 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0b0f19', roughness: 0.4, metalness: 0.15 });
  const eyeColorMat = new THREE.MeshBasicMaterial({ color: def.eyeColor });

  // Procedural emblem textures for chest tee, hoodie back, and cargo pocket logo!
  const shirtTex = createCharacterShirtTexture(def);
  const backTex = createHoodieBackTexture(def);
  const cargoTex = createCargoLogoTexture(def);

  const shirtFrontMat = new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.78, metalness: 0.0 });
  const backHoodieMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.7, metalness: 0.04 });
  const cargoPocketMat = new THREE.MeshStandardMaterial({ map: cargoTex, roughness: 0.76, metalness: 0.04 });

  // === TORSO: Open Black Hoodie with Blue Lining, White Crown Tee & Big Back Crown Emblem! ===
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.64, 0.34),
    [
      hoodieMat,     // right
      hoodieMat,     // left
      hoodieMat,     // top
      accentMat,     // bottom hem
      backHoodieMat, // +Z (BACK facing camera during endless run!)
      hoodieMat,     // -Z (front base, layered below)
    ],
  );
  torso.position.y = 0.25;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Open hoodie front lapels framing the crisp white crown t-shirt
  const innerTee = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.6, 0.03), shirtFrontMat);
  innerTee.position.set(0, 0.24, -0.175);
  bodyPivot.add(innerTee);

  for (const side of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.055), hoodieMat);
    lapel.position.set(side * 0.22, 0.25, -0.175);
    lapel.castShadow = true;
    const lining = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.62, 0.06), accentMat);
    lining.position.set(side * 0.145, 0.25, -0.178);
    bodyPivot.add(lapel, lining);
  }

  // Sculpted resting blue/accent hood draped behind the neck & upper back!
  const hoodBack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.26, 12), accentMat);
  hoodBack.position.set(0, 0.57, 0.12);
  hoodBack.rotation.x = 0.58;
  hoodBack.castShadow = true;
  bodyPivot.add(hoodBack);

  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.058, 8, 18, Math.PI * 1.45), accentMat);
  hoodRim.position.set(0, 0.58, 0.02);
  hoodRim.rotation.x = Math.PI * 0.48;
  hoodRim.rotation.z = -Math.PI * 0.22;
  bodyPivot.add(hoodRim);

  // Waist hem / ribbed belt band
  const waistHem = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.11, 0.36), accentMat);
  waistHem.position.y = -0.06;
  bodyPivot.add(waistHem);

  // === HEAD: Expressive Cartoon-Anime Face + Bright Colored Eyes + Spiky Hair ===
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.66;
  bodyPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.13, 10), skinMat);
  neck.position.y = 0.04;
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 16), skinMat);
  head.position.y = 0.28;
  head.scale.set(0.98, 1.05, 0.96);
  head.castShadow = true;
  headPivot.add(head);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
    ear.position.set(side * 0.265, 0.27, 0.02);
    ear.scale.set(0.55, 1, 0.8);
    headPivot.add(ear);
  }

  // Expressive anime-style large eyes facing forward (-Z)
  for (const x of [-0.095, 0.095]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), whiteMat);
    sclera.position.set(x, 0.29, -0.228);
    sclera.scale.set(0.95, 1.12, 0.55);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.041, 10, 10), eyeColorMat);
    iris.position.set(x, 0.285, -0.246);
    iris.scale.set(0.9, 1.05, 0.45);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), darkMat);
    pupil.position.set(x, 0.285, -0.258);
    pupil.scale.set(1, 1.05, 0.45);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), whiteMat);
    shine.position.set(x + 0.014, 0.304, -0.266);
    headPivot.add(sclera, iris, pupil, shine);

    // Bold expressive eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.026, 0.03), hairMat);
    brow.position.set(x, 0.37, -0.235);
    brow.rotation.z = x < 0 ? -0.18 : 0.18;
    headPivot.add(brow);
  }

  // Subtle confident smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.009, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#9c4c3e' }),
  );
  smile.position.set(0, 0.205, -0.248);
  smile.rotation.z = Math.PI;
  headPivot.add(smile);

  // Sculpted spiky hair
  headPivot.add(buildSpikyHair(hairMat, hairHiMat, def.hairStyle));

  // === ARMS: Rolled Hoodie Sleeves + Blue Stripes + Fingerless Tactical Gloves ===
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.37, 0.5, 0);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.36, 10), hoodieMat);
    upper.position.y = -0.16;
    upper.castShadow = true;

    // Electric-blue sleeve accent band & stripe running down outer sleeve
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.33, 0.075), accentMat);
    stripe.position.set(side * 0.082, -0.16, 0);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.07, 10), accentMat);
    cuff.position.y = -0.34;

    // Forearm skin
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.18, 10), skinMat);
    forearm.position.y = -0.45;

    // Fingerless black glove with blue/accent wrist strap
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.12), gloveMat);
    glove.position.y = -0.56;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.036, 0.132), gloveAccMat);
    strap.position.y = -0.525;
    const fingers = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), skinMat);
    fingers.position.set(0, -0.625, -0.01);
    fingers.scale.set(1, 0.72, 0.9);

    pivot.add(upper, stripe, cuff, forearm, glove, strap, fingers);
    bodyPivot.add(pivot);
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // === LEGS: Black Cargo Joggers + Side Pockets + "Z" Logo + Dangling Straps + Blue/Orange/White High-Tops ===
  const shoeGlowMat = new THREE.MeshBasicMaterial({ color: '#34d399' });
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.165, -0.06, 0);

    // Tapered cargo jogger leg
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.102, 0.66, 10), pantsMat);
    thigh.position.y = -0.33;
    thigh.castShadow = true;

    // Ribbed jogger ankle cuff
    const ankleCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.09, 10), darkMat);
    ankleCuff.position.y = -0.66;

    // Cargo pocket on outer thigh (left leg carries the signature "Z"/"A"/"K" logo!)
    const pocketMat = side === -1 ? cargoPocketMat : pantsMat;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.18), pocketMat);
    pocket.position.set(side * 0.12, -0.28, -0.01);
    pocket.castShadow = true;

    // Dangling accent side strap loop off the cargo pocket!
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.28, 0.06), strapMat);
    strap.position.set(side * 0.145, -0.44, 0.04);
    strap.rotation.z = side * 0.22;

    // High-top sneaker: white chunky sole + blue upper + orange heel collar + white swoosh/side accent!
    const shoeBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.4), shoeMainMat);
    shoeBase.position.set(0, -0.78, -0.065);
    shoeBase.castShadow = true;

    const heelCollar = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.13, 0.18), shoeSecMat);
    heelCollar.position.set(0, -0.71, 0.04);

    const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.085, 0.13), whiteMat);
    toeCap.position.set(0, -0.81, -0.22);

    const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.238, 0.045, 0.22), whiteMat);
    sideStripe.position.set(0, -0.77, -0.05);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.242, 0.065, 0.42), soleMat);
    sole.position.set(0, -0.875, -0.065);

    const superGlow = new THREE.Mesh(new THREE.BoxGeometry(0.265, 0.09, 0.45), shoeGlowMat);
    superGlow.position.set(0, -0.9, -0.065);
    superGlow.visible = false;

    pivot.add(thigh, ankleCuff, pocket, strap, shoeBase, heelCollar, toeCap, sideStripe, sole, superGlow);
    bodyPivot.add(pivot);
    return { pivot, superGlow };
  };
  const legLObj = makeLeg(-1);
  const legRObj = makeLeg(1);

  // Attachable Jetpack power-up visual
  const jetpack = new THREE.Group();
  jetpack.position.set(0, 0.26, 0.3);
  jetpack.visible = false;
  const tankMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.25, metalness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.18, metalness: 0.92 });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  const createTank = (x: number) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 12), tankMat);
    tank.position.x = x;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), chromeMat);
    cap.position.set(x, 0.28, 0);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.16, 10), chromeMat);
    nozzle.position.set(x, -0.32, 0);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 10), flameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(x, -0.66, 0);
    jetpack.add(tank, cap, nozzle, flame);
    return flame;
  };
  const flameL = createTank(-0.15);
  const flameR = createTank(0.15);
  bodyPivot.add(jetpack);

  // Magnet floating halo visual
  const magnetAura = new THREE.Group();
  magnetAura.position.y = 1.18;
  magnetAura.visible = false;
  const magRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  magRing.rotation.x = Math.PI / 2;
  magnetAura.add(magRing);
  bodyPivot.add(magnetAura);

  // Hoverboard shield dome
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 16, 12),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  );
  shieldDome.position.y = 1.05;
  shieldDome.visible = false;
  root.add(shieldDome);

  // Hoverboard mount under feet
  const boardMount = new THREE.Group();
  boardMount.visible = false;
  boardMount.add(buildHoverboardModel(boardDef));
  root.add(boardMount);

  return {
    root,
    bodyPivot,
    headPivot,
    armL,
    armR,
    legL: legLObj.pivot,
    legR: legRObj.pivot,
    shoeGlowL: legLObj.superGlow,
    shoeGlowR: legRObj.superGlow,
    jetpack,
    flameL,
    flameR,
    magnetAura,
    shieldDome,
    boardMount,
  };
}

export const TRAIN_ROOF_TOP_Y = 3.0;

export function buildTrainModel(
  textures: ProceduralTextures,
  variant: 0 | 1 | 2,
  length = 14,
  withRamp = false,
): THREE.Group {
  const group = new THREE.Group();
  const sideTex = [
    textures.trainSideExpress,
    textures.trainSideSilver,
    textures.trainSideTeal,
  ][variant];
  const noseColors = [0xb91c1c, 0x475569, 0x0f766e];
  const bandColors = [0xf5e9cf, 0xe2e8f0, 0xecfdf5];
  const stripeColors = [0xf59e0b, 0x0284c7, 0xea580c];
  const skirtColors = [0x1e3a5f, 0x475569, 0x1f2937];

  const width = 2.18;
  const bodyH = 2.48;
  const wheelLift = 0.34;
  const roofCurveH = 0.2;

  const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.32, metalness: 0.32 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.trainRoof, roughness: 0.48, metalness: 0.5 });
  const noseMat = new THREE.MeshStandardMaterial({ color: noseColors[variant], roughness: 0.28, metalness: 0.34 });
  const bandMat = new THREE.MeshStandardMaterial({ color: bandColors[variant], roughness: 0.36, metalness: 0.16 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColors[variant], roughness: 0.3, metalness: 0.25 });
  const skirtMat = new THREE.MeshStandardMaterial({ color: skirtColors[variant], roughness: 0.48, metalness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#0b1220', roughness: 0.08, metalness: 0.92 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.45, metalness: 0.78 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.22, metalness: 0.92 });

  // Main car body hull
  const bodyGeo = new THREE.BoxGeometry(width, bodyH, length);
  const body = new THREE.Mesh(bodyGeo, [
    sideMat,
    sideMat,
    roofMat,
    steelMat,
    noseMat,
    noseMat,
  ]);
  body.position.y = wheelLift + bodyH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Curved stainless-steel roof cap (makes train read way more authentic than a boxy cube!)
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.14, roofCurveH, length - 0.08),
    roofMat,
  );
  roofCap.position.y = wheelLift + bodyH + roofCurveH / 2;
  roofCap.receiveShadow = true;
  group.add(roofCap);

  // Subtle side rain gutters along roofline
  const gutterGeo = new THREE.BoxGeometry(0.06, 0.08, length);
  for (const x of [-width / 2 - 0.01, width / 2 + 0.01]) {
    const g = new THREE.Mesh(gutterGeo, chromeMat);
    g.position.set(x, wheelLift + bodyH - 0.04, 0);
    group.add(g);
  }

  // Front cab facing player (+Z) — layered realistic commuter locomotive nose!
  const frontZ = length / 2;

  // Cream/silver window band across nose
  const noseBand = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.88, 0.12), bandMat);
  noseBand.position.set(0, wheelLift + bodyH * 0.62, frontZ + 0.02);
  group.add(noseBand);

  // Deep recessed panoramic dual windshield + center pillar
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.72, 0.1), glassMat);
  windshield.position.set(0, wheelLift + bodyH * 0.62, frontZ + 0.06);
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.12), steelMat);
  pillar.position.set(0, wheelLift + bodyH * 0.62, frontZ + 0.07);
  group.add(windshield, pillar);

  // Windshield wipers
  for (const wx of [-0.42, 0.42]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.04), steelMat);
    wiper.position.set(wx, wheelLift + bodyH * 0.56, frontZ + 0.12);
    wiper.rotation.z = 0.25;
    group.add(wiper);
  }

  // Glowing LED route matrix above cab
  const destHousing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.12), steelMat);
  destHousing.position.set(0, wheelLift + bodyH - 0.22, frontZ + 0.04);
  const destGlow = new THREE.Mesh(
    new THREE.BoxGeometry(1.04, 0.14, 0.06),
    new THREE.MeshBasicMaterial({ color: variant === 0 ? '#fde047' : '#7dd3fc' }),
  );
  destGlow.position.set(0, wheelLift + bodyH - 0.22, frontZ + 0.09);
  group.add(destHousing, destGlow);

  // Lower skirt, livery stripe, twin LED headlights & red marker lamps
  const lowerNose = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.78, 0.12), skirtMat);
  lowerNose.position.set(0, wheelLift + 0.39, frontZ + 0.02);
  const frontStripe = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.2, 0.14), stripeMat);
  frontStripe.position.set(0, wheelLift + 0.9, frontZ + 0.03);
  group.add(lowerNose, frontStripe);

  const headLampMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
  const markerMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  for (const x of [-0.7, 0.7]) {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.1, 14), chromeMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(x, wheelLift + 0.56, frontZ + 0.06);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 12), headLampMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(x, wheelLift + 0.56, frontZ + 0.1);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), markerMat);
    tail.position.set(x * 1.15, wheelLift + 0.32, frontZ + 0.1);
    group.add(bezel, bulb, tail);
  }

  // Heavy ribbed cowcatcher bumper & coupler
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.26, 0.26), steelMat);
  bumper.position.set(0, wheelLift + 0.06, frontZ + 0.12);
  const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.3), chromeMat);
  coupler.position.set(0, wheelLift + 0.08, frontZ + 0.24);
  group.add(bumper, coupler);

  // Realistic rooftop HVAC air-conditioning units & pantograph frame
  const acCount = Math.max(2, Math.floor(length / 5.2));
  for (let i = 0; i < acCount; i++) {
    const zPos = -length / 2 + 2.8 + i * ((length - 5.6) / Math.max(1, acCount - 1));
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.22, 1.9), chromeMat);
    ac.position.set(0, wheelLift + bodyH + roofCurveH + 0.08, acCount === 1 ? 0 : zPos);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.06, 1.45), steelMat);
    vent.position.set(0, wheelLift + bodyH + roofCurveH + 0.2, acCount === 1 ? 0 : zPos);
    group.add(ac, vent);
  }

  // Realistic twin heavy wheel bogies (4 wheels per bogie + axle frame!)
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.13, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const bogieFrameGeo = new THREE.BoxGeometry(width - 0.14, 0.22, 2.2);
  for (const bZ of [-length * 0.33, length * 0.33]) {
    const frame = new THREE.Mesh(bogieFrameGeo, steelMat);
    frame.position.set(0, 0.3, bZ);
    group.add(frame);
    for (const wz of [-0.72, 0.72]) {
      for (const wx of [-0.88, 0.88]) {
        const wheel = new THREE.Mesh(wheelGeo, chromeMat);
        wheel.position.set(wx, 0.28, bZ + wz);
        group.add(wheel);
      }
    }
  }

  // Realistic inclined boarding ramp with caution stripes & chevrons
  if (withRamp) {
    const rampLen = 6.6;
    const rampTop = TRAIN_ROOF_TOP_Y;
    const rampAngle = Math.atan2(rampTop, rampLen);
    const hyp = Math.hypot(rampLen, rampTop);
    const rampMat = new THREE.MeshStandardMaterial({
      map: textures.rampDeck,
      roughness: 0.62,
      metalness: 0.35,
    });
    const rampGroup = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(width - 0.06, 0.22, hyp), rampMat);
    deck.position.set(0, rampTop / 2 - 0.06, frontZ + rampLen / 2);
    deck.rotation.x = rampAngle;
    deck.castShadow = true;
    deck.receiveShadow = true;
    rampGroup.add(deck);

    // Side safety steel handrails on ramp
    for (const x of [-width / 2 + 0.08, width / 2 - 0.08]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.36, hyp), steelMat);
      rail.position.set(x, rampTop / 2 + 0.14, frontZ + rampLen / 2);
      rail.rotation.x = rampAngle;
      rampGroup.add(rail);
    }
    group.add(rampGroup);
  }

  return group;
}

export function buildLowBarrier(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.72 });
  const plankMat = new THREE.MeshStandardMaterial({ map: textures.barrierStripes, roughness: 0.55, metalness: 0.12 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });

  for (const x of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), metalMat);
    post.position.set(x, 0.575, 0);
    post.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.65), metalMat);
    foot.position.set(x, 0.05, 0);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), beaconMat);
    beacon.position.set(x, 1.22, 0);
    group.add(post, foot, beacon);
  }
  const plank = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.56, 0.14), plankMat);
  plank.position.set(0, 0.78, 0);
  plank.castShadow = true;
  group.add(plank);
  return group;
}

export function buildHighBarrier(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.72 });
  const plankMat = new THREE.MeshStandardMaterial({ map: textures.barrierStripes, roughness: 0.5, metalness: 0.12 });
  const warnMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });

  for (const x of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.55, 0.16), metalMat);
    post.position.set(x, 1.275, 0);
    post.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.62), metalMat);
    foot.position.set(x, 0.06, 0);
    group.add(post, foot);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.08, 0.18), plankMat);
  board.position.set(0, 1.88, 0);
  board.castShadow = true;
  group.add(board);

  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.22), warnMat);
  bar.position.set(0, 1.32, 0);
  group.add(bar);

  return group;
}

export function buildCoinMesh(): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(0.4, 0.4, 0.11, 16);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#92400e',
    emissiveIntensity: 0.2,
    roughness: 0.16,
    metalness: 0.92,
  });
  return new THREE.Mesh(geo, mat);
}

export function buildMysteryBoxMesh(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({
    map: textures.mysteryCrate,
    roughness: 0.28,
    metalness: 0.22,
    emissive: '#b45309',
    emissiveIntensity: 0.18,
  });
  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.96, 0.96), boxMat);
  cube.castShadow = true;
  group.add(cube);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.045, 8, 20),
    new THREE.MeshBasicMaterial({ color: '#fef08a' }),
  );
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  return group;
}

export function buildPowerUpMesh(type: PowerUpType): THREE.Group {
  const group = new THREE.Group();

  const colors: Record<PowerUpType, string> = {
    jetpack: '#ef4444',
    magnet: '#0284c7',
    sneakers: '#10b981',
    multiplier: '#f59e0b',
  };

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.055, 8, 22),
    new THREE.MeshBasicMaterial({ color: colors[type] }),
  );
  group.add(ring);

  const metalMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.22, metalness: 0.82 });
  const colorMat = new THREE.MeshStandardMaterial({
    color: colors[type],
    roughness: 0.28,
    metalness: 0.35,
    emissive: colors[type],
    emissiveIntensity: 0.24,
  });

  if (type === 'jetpack') {
    for (const x of [-0.18, 0.18]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.62, 10), colorMat);
      t.position.x = x;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 10), metalMat);
      cap.position.set(x, 0.42, 0);
      group.add(t, cap);
    }
  } else if (type === 'magnet') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 10, 18, Math.PI), colorMat);
    arc.rotation.z = Math.PI;
    arc.position.y = 0.06;
    const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), metalMat);
    tipL.position.set(-0.32, 0.2, 0);
    const tipR = tipL.clone();
    tipR.position.x = 0.32;
    group.add(arc, tipL, tipR);
  } else if (type === 'sneakers') {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.66), colorMat);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.72), metalMat);
    sole.position.y = -0.18;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.14), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
    wing.position.set(0, 0.1, 0.15);
    group.add(shoe, sole, wing);
  } else {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.18, 6), colorMat);
    disc.rotation.x = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 6), metalMat);
    inner.rotation.x = Math.PI / 2;
    group.add(disc, inner);
  }

  return group;
}

export function buildTunnelSegment(textures: ProceduralTextures, length = 30): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.tunnelWall,
    roughness: 0.85,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const portalMat = new THREE.MeshStandardMaterial({
    color: '#525c69',
    roughness: 0.72,
    metalness: 0.22,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    roughness: 0.45,
    metalness: 0.28,
  });

  const wallGeo = new THREE.BoxGeometry(1.1, 5.5, length);
  const wallL = new THREE.Mesh(wallGeo, wallMat);
  wallL.position.set(-5.0, 2.75, 0);
  const wallR = new THREE.Mesh(wallGeo, wallMat);
  wallR.position.set(5.0, 2.75, 0);
  group.add(wallL, wallR);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.9, length), portalMat);
  roof.position.set(0, 5.9, 0);
  group.add(roof);

  for (const z of [-length / 2, length / 2]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.2, 0.85), trimMat);
    beam.position.set(0, 6.0, z);
    group.add(beam);
  }

  const stripMat = new THREE.MeshBasicMaterial({ color: '#fef3c7' });
  for (let z = -length / 2 + 4; z < length / 2; z += 7.5) {
    const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.5), stripMat);
    lightStrip.position.set(0, 5.38, z);
    group.add(lightStrip);
  }

  return group;
}

export function buildOverheadGantry(): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.78 });
  const pillarGeo = new THREE.BoxGeometry(0.42, 7.2, 0.42);
  const pL = new THREE.Mesh(pillarGeo, steelMat);
  pL.position.set(-4.65, 3.6, 0);
  const pR = pL.clone();
  pR.position.x = 4.65;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.58, 0.52), steelMat);
  beam.position.set(0, 6.8, 0);
  group.add(pL, pR, beam);

  const greenMat = new THREE.MeshBasicMaterial({ color: '#22c55e' });
  const amberMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  [-2.6, 0, 2.6].forEach((x, idx) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.88, 0.34), steelMat);
    housing.position.set(x, 6.25, 0.24);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), idx === 1 ? amberMat : greenMat);
    lens.position.set(x, 6.25, 0.42);
    group.add(housing, lens);
  });

  return group;
}

export function buildStylizedTree(foliageColor: number): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.9, metalness: 0.0 });
  const leafMat = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.78, metalness: 0.0 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.1, 8), trunkMat);
  trunk.position.y = 1.05;
  trunk.castShadow = true;
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), leafMat);
  c1.position.y = 2.6;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), leafMat);
  c2.position.set(0.45, 3.45, 0.2);
  group.add(trunk, c1, c2);
  return group;
}
