import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import {
  BIOMES,
  CHARACTERS,
  getUpgradeDuration,
  HOVERBOARDS,
  LANE_POSITIONS,
} from './data';
import {
  buildCharacterModel,
  buildCoinMesh,
  buildHighBarrier,
  buildHoverboardModel,
  buildLowBarrier,
  buildMysteryBoxMesh,
  buildOverheadGantry,
  buildPowerUpMesh,
  buildStylizedTree,
  buildTrainModel,
  buildTunnelSegment,
  CharacterRig,
  TRAIN_ROOF_TOP_Y,
} from './models';
import { createProceduralTextures, ProceduralTextures } from './textures';
import {
  ActivePowerUpHud,
  CharacterDef,
  GamePhase,
  HoverboardDef,
  LiveHudState,
  PowerUpType,
  PreviewAngle,
  RunSummary,
} from './types';

interface ObstacleEntity {
  kind: 'low' | 'high' | 'train';
  lane: number;
  mesh: THREE.Group;
  width: number;
  height: number;
  length: number;
  speed: number; // >0 means oncoming toward +Z
  hasRamp: boolean;
  rampLen: number;
  passed: boolean;
  dodgedCounted: boolean;
  blasted: boolean;
  blastVx: number;
  blastVy: number;
  blastVz: number;
}

interface CollectibleEntity {
  kind: 'coin' | 'box' | 'powerup';
  powerUpType?: PowerUpType;
  mesh: THREE.Object3D;
  lane: number;
  baseY: number;
  spinOffset: number;
  collected: boolean;
  magnetized: boolean;
}

interface SceneryProp {
  mesh: THREE.Object3D;
  length: number;
}

interface Particle {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: LiveHudState) => void;
  onGameOver: (summary: RunSummary) => void;
  onConsumeHoverboard: () => boolean;
  onToast: (message: string) => void;
  onAutoPause?: () => void;
  getUpgradeLevels: () => Record<PowerUpType, number>;
  getShakeEnabled: () => boolean;
}

const CHUNK_LEN = 32;
const CHUNK_COUNT = 6;
const TRAIN_ROOF_Y = TRAIN_ROOF_TOP_Y;
const GRAVITY = 38;
const NORMAL_JUMP_VEL = 14.4;
const SUPER_JUMP_VEL = 18.8;
const BASE_SPEED = 21;
const MAX_SPEED = 45;
const SPEED_RAMP_PER_SEC = 0.24;
const HOVERBOARD_DURATION = 22;

// Module-scope scratch math helpers (zero GC inside render loop)
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _vec3 = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class RailRushEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio: GameAudio;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextures;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial;
  private groundMesh: THREE.Mesh;
  private contactShadow: THREE.Mesh;

  private trackChunks: THREE.Group[] = [];
  private sideDecorChunks: THREE.Group[] = [];
  private cloudGroup: THREE.Group;
  private obstacles: ObstacleEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private sceneryProps: SceneryProp[] = [];
  private particles: Particle[] = [];
  private obstacleGroup = new THREE.Group();
  private collectibleGroup = new THREE.Group();
  private sceneryGroup = new THREE.Group();
  private particleGroup = new THREE.Group();

  private currentCharDef: CharacterDef = CHARACTERS[0];
  private currentBoardDef: HoverboardDef = HOVERBOARDS[0];
  private rig: CharacterRig;

  // Game loop state
  private frameId = 0;
  private lastTimestamp = 0;
  private disposed = false;
  private elapsedTime = 0;
  private hitstopTimer = 0;
  private hudEmitAccum = 0;

  // Phase & simulation state
  private phase: GamePhase = 'menu';
  private lane = 1; // 0, 1, 2
  private prevLane = 1;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private onGround = true;
  private groundY = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private slideTimer = 0;
  private stumbleTimer = 0;
  private invulnTimer = 0;
  private footstepAccum = 0;
  private runCycle = 0;

  private speed = BASE_SPEED;
  private distance = 0;
  private scoreFloat = 0;
  private runCoins = 0;
  private boxesCollectedThisRun = 0;
  private runJumps = 0;
  private runSlides = 0;
  private runPowerUps = 0;
  private runTrainsDodged = 0;

  private nextSpawnZ = -48;
  private nextSceneryZ = -70;
  private currentBiomeIndex = 0;
  private targetBiomeIndex = 0;
  private biomeBlend = 1;

  private activePowerUps: Map<PowerUpType, { remaining: number; duration: number }> = new Map();
  private hoverboardActive = false;
  private hoverboardRemaining = 0;
  private jetpackCoinTimer = 0;

  private cameraShake = 0;
  private menuOrbitTime = 0;
  private previewActive = false;
  private previewAngle: PreviewAngle = 'front';

  // Touch swipe tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private touchStartTime = 0;
  private touchSwiped = false;
  private lastTapTime = 0;

  // Bound listeners
  private onResizeBound: () => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;
  private onTouchStartBound: (e: TouchEvent) => void;
  private onTouchMoveBound: (e: TouchEvent) => void;
  private onTouchEndBound: (e: TouchEvent) => void;

  // Shared materials / geometries for tracks
  private railMat: THREE.MeshStandardMaterial;
  private particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);

  constructor(container: HTMLElement, callbacks: EngineCallbacks, audio: GameAudio) {
    this.container = container;
    this.callbacks = callbacks;
    this.audio = audio;

    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const initialBiome = BIOMES[0];
    this.scene.fog = new THREE.Fog(initialBiome.fogColor, initialBiome.fogNear, initialBiome.fogFar);

    // Studio environment reflection map on every device
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, width / Math.max(1, height), 0.1, 260);
    this.camera.position.set(0, 5.2, 8.8);
    this.camera.lookAt(0, 2.0, -10);

    // Sky dome shader for crisp vertical daylight/sunset/dusk gradients
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(initialBiome.skyTop) },
        bottomColor: { value: new THREE.Color(initialBiome.skyBottom) },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          float t = clamp(pow(max(h, 0.0), 0.55), 0.0, 1.0);
          gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(220, 20, 12), this.skyMat);
    this.scene.add(skyDome);

    // Stylized cartoon clouds in sky
    this.cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0.0 });
    for (let i = 0; i < 14; i++) {
      const c = new THREE.Group();
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 + (j === 1 ? 1.0 : 0), 8, 8), cloudMat);
        puff.position.set((j - 1) * 2.4, j === 1 ? 0.5 : 0, 0);
        puff.scale.set(1.2, 0.68, 0.85);
        c.add(puff);
      }
      c.position.set(
        (Math.random() - 0.5) * 140,
        24 + Math.random() * 18,
        -35 - Math.random() * 130,
      );
      this.cloudGroup.add(c);
    }
    this.scene.add(this.cloudGroup);

    // 3-point warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight(
      initialBiome.hemiSky,
      initialBiome.hemiGround,
      initialBiome.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(initialBiome.sunColor, initialBiome.sunIntensity);
    this.sunLight.position.set(16, 28, 18);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 85;
    this.sunLight.shadow.camera.left = -22;
    this.sunLight.shadow.camera.right = 22;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -24;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xa5f3fc, 0.55);
    this.rimLight.position.set(-14, 10, -18);
    this.scene.add(this.rimLight);

    // Procedural textures
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.88 });

    // Wide extended outdoor ground plane beyond the tracks (no void!)
    this.groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 420),
      new THREE.MeshStandardMaterial({ color: initialBiome.groundColor, roughness: 0.92, metalness: 0.0 }),
    );
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.position.set(0, -0.06, -90);
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    // Build scrolling railway tracks & colorful city/station sides
    this.buildTrackAndCity();

    // Scene entity containers
    this.scene.add(this.sceneryGroup, this.obstacleGroup, this.collectibleGroup, this.particleGroup);

    // Build pooled particles
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.visible = false;
      this.particleGroup.add(mesh);
      this.particles.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.5 });
    }

    // Contact shadow beneath runner
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.45),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      }),
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.025;
    this.scene.add(this.contactShadow);

    // Build initial character rig
    this.rig = buildCharacterModel(this.currentCharDef, this.currentBoardDef);
    this.scene.add(this.rig.root);

    // Pre-seed scenic menu trains far back so world feels alive immediately
    this.seedMenuScenery();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.onResizeBound = () => this.handleResize();
    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onBlurBound = () => this.handleBlur();
    this.onContextLostBound = (e) => e.preventDefault();
    this.onContextRestoredBound = () => {};
    this.onTouchStartBound = (e) => this.handleTouchStart(e);
    this.onTouchMoveBound = (e) => this.handleTouchMove(e);
    this.onTouchEndBound = () => this.handleTouchEnd();

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('blur', this.onBlurBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);
    this.renderer.domElement.addEventListener('touchstart', this.onTouchStartBound, { passive: false });
    this.renderer.domElement.addEventListener('touchmove', this.onTouchMoveBound, { passive: false });
    this.renderer.domElement.addEventListener('touchend', this.onTouchEndBound, { passive: true });

    // Start loop
    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  private buildTrackAndCity(): void {
    const bedGeo = new THREE.PlaneGeometry(9.0, CHUNK_LEN);
    bedGeo.rotateX(-Math.PI / 2);
    const bedMat = new THREE.MeshStandardMaterial({
      map: this.textures.trackBed,
      roughness: 0.9,
      metalness: 0.05,
    });
    const railGeo = new THREE.BoxGeometry(0.11, 0.14, CHUNK_LEN);
    const platformGeo = new THREE.BoxGeometry(3.8, 0.65, CHUNK_LEN);
    const platformMat = new THREE.MeshStandardMaterial({
      map: this.textures.platformTile,
      roughness: 0.8,
      metalness: 0.05,
    });

    const buildingColors = [0xd8c8b0, 0xa8b8c8, 0xb87760, 0x8ea397, 0x9aa4b2, 0xc9b191, 0x7b8c9c, 0xb59b84];
    const awningColors = [0x991b1b, 0x1e40af, 0x0f766e, 0x334155];

    for (let i = 0; i < CHUNK_COUNT; i++) {
      const z = 18 - i * CHUNK_LEN;

      // Track bed + gleaming dual rails per lane
      const trackChunk = new THREE.Group();
      trackChunk.position.z = z;
      const bed = new THREE.Mesh(bedGeo, bedMat);
      bed.receiveShadow = true;
      trackChunk.add(bed);

      for (const laneX of LANE_POSITIONS) {
        for (const offset of [-0.62, 0.62]) {
          const rail = new THREE.Mesh(railGeo, this.railMat);
          rail.position.set(laneX + offset, 0.07, 0);
          trackChunk.add(rail);
        }
      }
      this.scene.add(trackChunk);
      this.trackChunks.push(trackChunk);

      // Side station platforms, canopies, colorful city buildings & trees
      const sideChunk = new THREE.Group();
      sideChunk.position.z = z;

      for (const side of [-1, 1]) {
        const plat = new THREE.Mesh(platformGeo, platformMat);
        plat.position.set(side * 6.4, 0.325, 0);
        plat.receiveShadow = true;
        sideChunk.add(plat);

        // Station canopy every other chunk
        if (i % 2 === 0) {
          const pillarMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.65 });
          const roofMat = new THREE.MeshStandardMaterial({
            color: awningColors[(i + (side === 1 ? 1 : 0)) % awningColors.length],
            roughness: 0.5,
            metalness: 0.1,
          });
          for (const pz of [-9, 9]) {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.1, 8), pillarMat);
            p.position.set(side * 6.2, 2.7, pz);
            p.castShadow = true;
            sideChunk.add(p);
          }
          const roof = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.28, 22), roofMat);
          roof.position.set(side * 6.3, 4.75, 0);
          roof.castShadow = true;
          sideChunk.add(roof);
          // Warm station ceiling strip lamp
          const lamp = new THREE.Mesh(
            new THREE.BoxGeometry(0.4, 0.08, 12),
            new THREE.MeshBasicMaterial({ color: '#fef9c3' }),
          );
          lamp.position.set(side * 5.4, 4.58, 0);
          sideChunk.add(lamp);
        } else {
          // Street trees & warm lamp posts between station canopies
          const tree = buildStylizedTree(i % 3 === 0 ? 0x16a34a : 0x22c55e);
          tree.position.set(side * 6.9, 0.65, -7);
          const tree2 = buildStylizedTree(0x10b981);
          tree2.position.set(side * 7.1, 0.65, 8);
          tree2.scale.setScalar(0.86);
          sideChunk.add(tree, tree2);

          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.1, 4.6, 8),
            new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.7 }),
          );
          pole.position.set(side * 5.2, 2.95, 0);
          const bulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 8, 8),
            new THREE.MeshBasicMaterial({ color: '#fef08a' }),
          );
          bulb.position.set(side * 5.2, 5.25, 0);
          sideChunk.add(pole, bulb);
        }

        // Colorful cartoon city skyscrapers behind the station platform
        for (let b = 0; b < 2; b++) {
          const w = 6.5 + ((i * 3 + b * 5) % 4);
          const h = 11 + ((i * 7 + b * 11 + (side === 1 ? 5 : 0)) % 14);
          const d = 11 + ((i + b) % 4);
          const facadeTex = this.textures.buildingFacades[(i + b + (side === 1 ? 2 : 0)) % this.textures.buildingFacades.length];
          const wallColor = buildingColors[(i * 2 + b + (side === 1 ? 3 : 0)) % buildingColors.length];
          const bMat = new THREE.MeshStandardMaterial({
            map: facadeTex,
            color: b === 0 ? 0xffffff : wallColor,
            roughness: 0.65,
            metalness: 0.1,
          });
          const roofTrimMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6, metalness: 0.25 });
          const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
          bldg.position.set(side * (12.8 + w * 0.5 + b * 0.8), h / 2, b === 0 ? -7.5 : 8.5);
          bldg.castShadow = !this.isSoftwareGl && b === 0;
          bldg.receiveShadow = true;
          sideChunk.add(bldg);

          // Rooftop cap & AC unit
          const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.55, d + 0.35), roofTrimMat);
          cap.position.set(bldg.position.x, h + 0.275, bldg.position.z);
          sideChunk.add(cap);
          if ((i + b) % 2 === 0) {
            const ac = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 2.2), roofTrimMat);
            ac.position.set(bldg.position.x + side * -0.8, h + 1.15, bldg.position.z);
            sideChunk.add(ac);
          }
        }
      }

      this.scene.add(sideChunk);
      this.sideDecorChunks.push(sideChunk);
    }
  }

  private seedMenuScenery(): void {
    this.clearDynamicEntities();
    // Scenic parked colorful trains far down the outer lanes
    const tL = buildTrainModel(this.textures, 0, 14, false);
    tL.position.set(LANE_POSITIONS[0], 0, -28);
    this.obstacleGroup.add(tL);
    this.obstacles.push({
      kind: 'train',
      lane: 0,
      mesh: tL,
      width: 2.16,
      height: TRAIN_ROOF_Y,
      length: 14,
      speed: 0,
      hasRamp: false,
      rampLen: 0,
      passed: false,
      dodgedCounted: false,
      blasted: false,
      blastVx: 0,
      blastVy: 0,
      blastVz: 0,
    });

    const tR = buildTrainModel(this.textures, 1, 14, false);
    tR.position.set(LANE_POSITIONS[2], 0, -40);
    this.obstacleGroup.add(tR);
    this.obstacles.push({
      kind: 'train',
      lane: 2,
      mesh: tR,
      width: 2.16,
      height: TRAIN_ROOF_Y,
      length: 14,
      speed: 0,
      hasRamp: false,
      rampLen: 0,
      passed: false,
      dodgedCounted: false,
      blasted: false,
      blastVx: 0,
      blastVy: 0,
      blastVz: 0,
    });

    // Overhead signal gantry ahead
    const gantry = buildOverheadGantry();
    gantry.position.z = -24;
    this.sceneryGroup.add(gantry);
    this.sceneryProps.push({ mesh: gantry, length: 4 });

    // A short trail of shimmering gold coins leading into the distance
    for (let i = 0; i < 6; i++) {
      this.spawnCoin(1, 0.85, -10 - i * 2.5);
    }
  }

  public setPreviewMode(active: boolean, angle: PreviewAngle = 'front'): void {
    this.previewActive = active;
    this.previewAngle = angle;
  }

  public setEquippedLook(charId: string, boardId: string): void {
    const charDef = CHARACTERS.find((c) => c.id === charId) || CHARACTERS[0];
    const boardDef = HOVERBOARDS.find((b) => b.id === boardId) || HOVERBOARDS[0];
    const charChanged = charDef.id !== this.currentCharDef.id;
    const boardChanged = boardDef.id !== this.currentBoardDef.id;
    this.currentCharDef = charDef;
    this.currentBoardDef = boardDef;

    if (charChanged) {
      const prevPos = this.rig.root.position.clone();
      const prevRot = this.rig.root.rotation.clone();
      this.scene.remove(this.rig.root);
      this.rig = buildCharacterModel(charDef, boardDef);
      this.rig.root.position.copy(prevPos);
      this.rig.root.rotation.copy(prevRot);
      this.scene.add(this.rig.root);
    } else if (boardChanged) {
      while (this.rig.boardMount.children.length > 0) {
        this.rig.boardMount.remove(this.rig.boardMount.children[0]);
      }
      this.rig.boardMount.add(buildHoverboardModel(boardDef));
    }
  }

  public startGame(): void {
    this.audio.unlock();
    this.audio.startMusic();
    this.clearDynamicEntities();

    this.phase = 'playing';
    this.lane = 1;
    this.prevLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.onGround = true;
    this.groundY = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.hitstopTimer = 0;
    this.speed = BASE_SPEED;
    this.distance = 0;
    this.scoreFloat = 0;
    this.runCoins = 0;
    this.boxesCollectedThisRun = 0;
    this.runJumps = 0;
    this.runSlides = 0;
    this.runPowerUps = 0;
    this.runTrainsDodged = 0;
    this.activePowerUps.clear();
    this.hoverboardActive = false;
    this.hoverboardRemaining = 0;
    this.jetpackCoinTimer = 0;
    this.currentBiomeIndex = 0;
    this.targetBiomeIndex = 0;
    this.biomeBlend = 1;
    this.applyBiomeColors(0, 0, 1);

    this.nextSpawnZ = -38;
    this.nextSceneryZ = -58;
    this.cameraShake = 0;

    this.rig.root.position.set(0, 0, 0);
    this.rig.root.rotation.set(0, 0, 0);
    this.rig.bodyPivot.position.set(0, 0.95, 0);
    this.rig.bodyPivot.rotation.set(0, 0, 0);
    this.rig.bodyPivot.scale.set(1, 1, 1);
    this.rig.boardMount.visible = false;
    this.rig.shieldDome.visible = false;
    this.rig.jetpack.visible = false;
    this.rig.magnetAura.visible = false;
    this.rig.shoeGlowL.visible = false;
    this.rig.shoeGlowR.visible = false;

    // Friendly starter coin arc straight ahead!
    for (let i = 0; i < 6; i++) {
      this.spawnCoin(1, 0.85, -14 - i * 2.5);
    }
    this.spawnAheadPatterns();
    this.emitHud();
  }

  public pauseGame(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.button();
    }
  }

  public resumeGame(): void {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTimestamp = performance.now();
      this.audio.button();
    }
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    this.lane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.groundY = 0;
    this.slideTimer = 0;
    this.activePowerUps.clear();
    this.hoverboardActive = false;
    this.rig.root.position.set(0, 0, 0);
    this.rig.root.rotation.set(0, 0, 0);
    this.rig.bodyPivot.rotation.set(0, 0, 0);
    this.rig.bodyPivot.scale.set(1, 1, 1);
    this.rig.jetpack.visible = false;
    this.rig.magnetAura.visible = false;
    this.rig.shieldDome.visible = false;
    this.rig.boardMount.visible = false;
    this.rig.shoeGlowL.visible = false;
    this.rig.shoeGlowR.visible = false;
    this.currentBiomeIndex = 0;
    this.targetBiomeIndex = 0;
    this.applyBiomeColors(0, 0, 1);
    this.seedMenuScenery();
  }

  public triggerHoverboard(): void {
    if (this.phase !== 'playing' || this.hoverboardActive) return;
    if (this.callbacks.onConsumeHoverboard()) {
      this.hoverboardActive = true;
      this.hoverboardRemaining = HOVERBOARD_DURATION;
      this.rig.boardMount.visible = true;
      this.rig.shieldDome.visible = true;
      this.spawnBurst(this.playerX, this.playerY + 0.4, 0, 0x38bdf8, 14);
      this.audio.hoverboardOn();
      this.callbacks.onToast('Hoverboard Shield Active!');
    } else {
      this.callbacks.onToast('No hoverboards left — visit Shop!');
    }
  }

  public moveLane(dir: -1 | 1): void {
    if (this.phase !== 'playing') return;
    const next = Math.max(0, Math.min(2, this.lane + dir));
    if (next !== this.lane) {
      this.prevLane = this.lane;
      this.lane = next;
      this.audio.laneSwitch();
    }
  }

  public triggerJump(): void {
    if (this.phase !== 'playing') return;
    if (this.activePowerUps.has('jetpack')) return;
    this.jumpBufferTimer = 0.14;
  }

  public triggerSlide(): void {
    if (this.phase !== 'playing') return;
    if (this.activePowerUps.has('jetpack')) return;
    if (!this.onGround) {
      // Fast-fall straight down into slide!
      this.playerVy = Math.min(this.playerVy, -26);
    }
    if (this.slideTimer <= 0.15) {
      this.runSlides++;
      this.audio.slide();
    }
    this.slideTimer = 0.68;
  }

  private clearDynamicEntities(): void {
    for (const o of this.obstacles) this.obstacleGroup.remove(o.mesh);
    this.obstacles = [];
    for (const c of this.collectibles) this.collectibleGroup.remove(c.mesh);
    this.collectibles = [];
    for (const s of this.sceneryProps) this.sceneryGroup.remove(s.mesh);
    this.sceneryProps = [];
    for (const p of this.particles) {
      p.active = false;
      p.mesh.visible = false;
    }
  }

  private spawnCoin(lane: number, y: number, z: number): void {
    const mesh = buildCoinMesh();
    mesh.position.set(LANE_POSITIONS[lane], y, z);
    this.collectibleGroup.add(mesh);
    this.collectibles.push({
      kind: 'coin',
      mesh,
      lane,
      baseY: y,
      spinOffset: z * 0.25,
      collected: false,
      magnetized: false,
    });
  }

  private spawnCoinArc(lane: number, startZ: number, count: number, peakY: number, baseY = 0.85): void {
    const spacing = 2.15;
    for (let i = 0; i < count; i++) {
      const t = count <= 1 ? 0.5 : i / (count - 1);
      const y = baseY + Math.sin(t * Math.PI) * (peakY - baseY);
      this.spawnCoin(lane, y, startZ - i * spacing);
    }
  }

  private spawnMysteryBox(lane: number, y: number, z: number): void {
    const mesh = buildMysteryBoxMesh(this.textures);
    mesh.position.set(LANE_POSITIONS[lane], y, z);
    this.collectibleGroup.add(mesh);
    this.collectibles.push({
      kind: 'box',
      mesh,
      lane,
      baseY: y,
      spinOffset: Math.random() * 6,
      collected: false,
      magnetized: false,
    });
  }

  private spawnPowerUp(type: PowerUpType, lane: number, y: number, z: number): void {
    const mesh = buildPowerUpMesh(type);
    mesh.position.set(LANE_POSITIONS[lane], y, z);
    this.collectibleGroup.add(mesh);
    this.collectibles.push({
      kind: 'powerup',
      powerUpType: type,
      mesh,
      lane,
      baseY: y,
      spinOffset: Math.random() * 6,
      collected: false,
      magnetized: false,
    });
  }

  private spawnObstacleLow(lane: number, z: number): void {
    const mesh = buildLowBarrier(this.textures);
    mesh.position.set(LANE_POSITIONS[lane], 0, z);
    this.obstacleGroup.add(mesh);
    this.obstacles.push({
      kind: 'low',
      lane,
      mesh,
      width: 2.1,
      height: 1.05,
      length: 0.7,
      speed: 0,
      hasRamp: false,
      rampLen: 0,
      passed: false,
      dodgedCounted: false,
      blasted: false,
      blastVx: 0,
      blastVy: 0,
      blastVz: 0,
    });
  }

  private spawnObstacleHigh(lane: number, z: number): void {
    const mesh = buildHighBarrier(this.textures);
    mesh.position.set(LANE_POSITIONS[lane], 0, z);
    this.obstacleGroup.add(mesh);
    this.obstacles.push({
      kind: 'high',
      lane,
      mesh,
      width: 2.15,
      height: 2.45,
      length: 0.75,
      speed: 0,
      hasRamp: false,
      rampLen: 0,
      passed: false,
      dodgedCounted: false,
      blasted: false,
      blastVx: 0,
      blastVy: 0,
      blastVz: 0,
    });
  }

  private spawnTrain(lane: number, z: number, moving: boolean, withRamp: boolean, length = 14): void {
    const variant = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    const mesh = buildTrainModel(this.textures, variant, length, withRamp);
    mesh.position.set(LANE_POSITIONS[lane], 0, z);
    this.obstacleGroup.add(mesh);
    this.obstacles.push({
      kind: 'train',
      lane,
      mesh,
      width: 2.18,
      height: TRAIN_ROOF_Y,
      length,
      speed: moving ? 10 + Math.random() * 6 : 0,
      hasRamp: withRamp,
      rampLen: withRamp ? 6.6 : 0,
      passed: false,
      dodgedCounted: false,
      blasted: false,
      blastVx: 0,
      blastVy: 0,
      blastVz: 0,
    });
  }

  private spawnAheadPatterns(): void {
    while (this.nextSpawnZ > -145) {
      this.spawnPatternAt(this.nextSpawnZ);
    }

    while (this.nextSceneryZ > -160) {
      if (Math.random() < 0.36 && this.distance > 40) {
        const tunnel = buildTunnelSegment(this.textures, 30);
        tunnel.position.z = this.nextSceneryZ - 15;
        this.sceneryGroup.add(tunnel);
        this.sceneryProps.push({ mesh: tunnel, length: 30 });
        this.nextSceneryZ -= 68;
      } else {
        const gantry = buildOverheadGantry();
        gantry.position.z = this.nextSceneryZ;
        this.sceneryGroup.add(gantry);
        this.sceneryProps.push({ mesh: gantry, length: 4 });
        this.nextSceneryZ -= 42 + Math.random() * 14;
      }
    }
  }

  private spawnPatternAt(startZ: number): void {
    const pattern = Math.floor(Math.random() * 6);
    const lanes = [0, 1, 2];
    const shuffle = () => lanes.sort(() => Math.random() - 0.5);
    const powerTypes: PowerUpType[] = ['jetpack', 'magnet', 'sneakers', 'multiplier'];

    if (pattern === 0) {
      // Classic barrier mix with guaranteed open coin lane
      shuffle();
      this.spawnObstacleLow(lanes[0], startZ);
      this.spawnCoinArc(lanes[0], startZ + 4.2, 5, 2.55, 0.85);
      if (Math.random() < 0.65) {
        this.spawnObstacleHigh(lanes[1], startZ);
        for (let i = 0; i < 4; i++) this.spawnCoin(lanes[1], 0.55, startZ + 3 - i * 2.2);
      }
      // Always keep lanes[2] open & inviting
      for (let i = 0; i < 5; i++) this.spawnCoin(lanes[2], 0.85, startZ + 3 - i * 2.3);
      this.nextSpawnZ = startZ - 26;
    } else if (pattern === 1) {
      // Parked train with front ramp leading up to roof coins & maybe a Mystery Box!
      shuffle();
      const rampLane = lanes[0];
      this.spawnTrain(rampLane, startZ - 9, false, true, 14);
      // Coin trail on ramp & roof
      for (let i = 0; i < 3; i++) {
        this.spawnCoin(rampLane, 1.4 + i * 0.75, startZ + 2 - i * 1.9);
      }
      for (let i = 0; i < 5; i++) {
        this.spawnCoin(rampLane, TRAIN_ROOF_Y + 0.85, startZ - 4.5 - i * 2.2);
      }
      if (Math.random() < 0.34) {
        this.spawnMysteryBox(rampLane, TRAIN_ROOF_Y + 1.0, startZ - 14);
      }
      // Adjacent stationary or moving train
      this.spawnTrain(lanes[1], startZ - 11, this.distance > 90 && Math.random() < 0.5, false, 14);
      // Open ground lane with low barrier to jump
      this.spawnObstacleLow(lanes[2], startZ - 7);
      this.nextSpawnZ = startZ - 32;
    } else if (pattern === 2) {
      // Oncoming moving express trains — dramatic & readable, always 1 open lane!
      shuffle();
      const allowMoving = this.distance > 40;
      this.spawnTrain(lanes[0], startZ - 10, allowMoving, false, 13);
      this.spawnTrain(lanes[1], startZ - 15, allowMoving && Math.random() < 0.65, false, 13);
      // Safe lane gets bonus coins or a power-up!
      for (let i = 0; i < 6; i++) {
        this.spawnCoin(lanes[2], 0.85, startZ + 2 - i * 2.4);
      }
      if (Math.random() < 0.45) {
        const pt = powerTypes[Math.floor(Math.random() * powerTypes.length)];
        this.spawnPowerUp(pt, lanes[2], 1.15, startZ - 14);
      }
      this.nextSpawnZ = startZ - 32;
    } else if (pattern === 3) {
      // Slide-under overhead gate corridor across 2 lanes
      shuffle();
      this.spawnObstacleHigh(lanes[0], startZ);
      this.spawnObstacleHigh(lanes[1], startZ);
      this.spawnCoin(lanes[0], 0.55, startZ);
      this.spawnCoin(lanes[1], 0.55, startZ);
      this.spawnObstacleLow(lanes[2], startZ - 9);
      this.spawnCoinArc(lanes[2], startZ - 4.8, 5, 2.55, 0.85);
      this.nextSpawnZ = startZ - 24;
    } else if (pattern === 4) {
      // Double-lane sprint reward: coins + Mystery Box or Power-Up!
      shuffle();
      for (let i = 0; i < 5; i++) {
        this.spawnCoin(lanes[0], 0.85, startZ + 2 - i * 2.4);
        this.spawnCoin(lanes[1], 0.85, startZ + 2 - i * 2.4);
      }
      this.spawnObstacleLow(lanes[2], startZ - 3);
      if (Math.random() < 0.42) {
        this.spawnMysteryBox(lanes[1], 1.05, startZ - 11);
      } else {
        const pt = powerTypes[Math.floor(Math.random() * powerTypes.length)];
        this.spawnPowerUp(pt, lanes[0], 1.15, startZ - 11);
      }
      this.nextSpawnZ = startZ - 25;
    } else {
      // Staggered hurdle weave
      const order = [0, 1, 2];
      if (Math.random() < 0.5) order.reverse();
      this.spawnObstacleLow(order[0], startZ);
      this.spawnObstacleLow(order[1], startZ - 8);
      this.spawnObstacleHigh(order[2], startZ - 16);
      this.spawnCoinArc(order[1], startZ + 2, 4, 1.0, 0.85);
      this.spawnCoin(order[2], 0.55, startZ - 16);
      this.nextSpawnZ = startZ - 28;
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(colorHex);
      mat.opacity = 1;
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 5.2;
      p.vx = Math.cos(angle) * spd;
      p.vy = 2.2 + Math.random() * 5.5;
      p.vz = Math.sin(angle) * spd;
      p.life = 0;
      p.maxLife = 0.32 + Math.random() * 0.25;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private activatePowerUp(type: PowerUpType): void {
    const levels = this.callbacks.getUpgradeLevels();
    const duration = getUpgradeDuration(type, levels[type] || 1);
    this.activePowerUps.set(type, { remaining: duration, duration });
    this.runPowerUps++;
    this.audio.powerUp();

    if (type === 'jetpack') {
      this.slideTimer = 0;
      this.onGround = false;
      this.callbacks.onToast('Jetpack Boost!');
    } else if (type === 'magnet') {
      this.callbacks.onToast('Coin Magnet!');
    } else if (type === 'sneakers') {
      this.callbacks.onToast('Super Sneakers!');
    } else {
      this.callbacks.onToast('2X Score Multiplier!');
    }
  }

  private applyBiomeColors(idxA: number, idxB: number, t: number): void {
    const a = BIOMES[idxA];
    const b = BIOMES[idxB];

    _colorA.setHex(a.skyTop).lerp(_colorB.setHex(b.skyTop), t);
    this.skyMat.uniforms.topColor.value.copy(_colorA);

    _colorA.setHex(a.skyBottom).lerp(_colorB.setHex(b.skyBottom), t);
    this.skyMat.uniforms.bottomColor.value.copy(_colorA);

    _colorA.setHex(a.fogColor).lerp(_colorB.setHex(b.fogColor), t);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(_colorA);
    fog.near = THREE.MathUtils.lerp(a.fogNear, b.fogNear, t);
    fog.far = THREE.MathUtils.lerp(a.fogFar, b.fogFar, t);

    _colorA.setHex(a.sunColor).lerp(_colorB.setHex(b.sunColor), t);
    this.sunLight.color.copy(_colorA);
    this.sunLight.intensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);

    _colorA.setHex(a.hemiSky).lerp(_colorB.setHex(b.hemiSky), t);
    this.hemiLight.color.copy(_colorA);
    _colorA.setHex(a.hemiGround).lerp(_colorB.setHex(b.hemiGround), t);
    this.hemiLight.groundColor.copy(_colorA);
    this.hemiLight.intensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);

    _colorA.setHex(a.groundColor).lerp(_colorB.setHex(b.groundColor), t);
    (this.groundMesh.material as THREE.MeshStandardMaterial).color.copy(_colorA);
  }

  private handleCrash(obstacle: ObstacleEntity): void {
    if (this.invulnTimer > 0) return;

    // Hoverboard Shield absorbs lethal hit & blasts nearby obstacles away!
    if (this.hoverboardActive) {
      this.hoverboardActive = false;
      this.hoverboardRemaining = 0;
      this.invulnTimer = 1.45;
      this.hitstopTimer = 0.06;
      this.cameraShake = 0.55;
      this.rig.boardMount.visible = false;
      this.rig.shieldDome.visible = false;
      this.audio.shieldBreak();
      this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 0x38bdf8, 22);
      this.callbacks.onToast('Hoverboard Saved You!');

      for (const o of this.obstacles) {
        if (Math.abs(o.mesh.position.z) < 18 && !o.blasted) {
          o.blasted = true;
          o.blastVx = (o.mesh.position.x >= this.playerX ? 1 : -1) * (10 + Math.random() * 6);
          o.blastVy = 9 + Math.random() * 5;
          o.blastVz = -14;
        }
      }
      void obstacle;
      return;
    }

    // Game Over!
    this.phase = 'gameover';
    this.hitstopTimer = 0.08;
    this.cameraShake = 0.72;
    this.audio.crash();
    this.spawnBurst(this.playerX, this.playerY + 1.1, 0, 0xef4444, 24);
    this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 0xfbbf24, 14);

    this.callbacks.onGameOver({
      score: Math.floor(this.scoreFloat),
      distance: Math.floor(this.distance),
      coins: this.runCoins,
      boxes: this.boxesCollectedThisRun,
      newHighScore: false, // Filled by App against saved high score
      previousHighScore: 0,
      powerUpsUsed: this.runPowerUps,
      jumps: this.runJumps,
      slides: this.runSlides,
      trainsDodged: this.runTrainsDodged,
    });
  }

  private updateMenu(dt: number): void {
    this.menuOrbitTime += dt;
    // Gentle track glide & drifting clouds on the live Title/Menu stage
    const scroll = this.previewActive ? 1.8 * dt : 6.2 * dt;
    this.scrollWorldTracks(scroll);

    if (this.previewActive) {
      // Crisp turnaround showcase (Front / Back / Side) for inspecting Zayn Storm & crew!
      this.runCycle += dt * 2.4;
      this.rig.legL.rotation.x = THREE.MathUtils.damp(this.rig.legL.rotation.x, 0.04, 10, dt);
      this.rig.legR.rotation.x = THREE.MathUtils.damp(this.rig.legR.rotation.x, -0.04, 10, dt);
      this.rig.armL.rotation.x = THREE.MathUtils.damp(this.rig.armL.rotation.x, 0.08, 10, dt);
      this.rig.armR.rotation.x = THREE.MathUtils.damp(this.rig.armR.rotation.x, -0.08, 10, dt);
      this.rig.bodyPivot.position.y = 0.98 + Math.sin(this.runCycle) * 0.025;
      this.rig.bodyPivot.rotation.set(0, 0, 0);

      const targetYaw =
        this.previewAngle === 'back'
          ? 0
          : this.previewAngle === 'side'
            ? -Math.PI / 2
            : Math.PI;
      this.rig.root.rotation.y = THREE.MathUtils.damp(this.rig.root.rotation.y, targetYaw, 8, dt);

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, 0.0, 6, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 1.85, 6, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 4.3, 6, dt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 48, 6, dt);
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(0, 1.05, 0);
    } else {
      // Subtle heroic idle/jog animation on equipped character
      this.runCycle += dt * 7.2;
      this.rig.legL.rotation.x = Math.sin(this.runCycle) * 0.42;
      this.rig.legR.rotation.x = -Math.sin(this.runCycle) * 0.42;
      this.rig.armL.rotation.x = -Math.sin(this.runCycle) * 0.36;
      this.rig.armR.rotation.x = Math.sin(this.runCycle) * 0.36;
      this.rig.bodyPivot.position.y = 0.98 + Math.abs(Math.sin(this.runCycle)) * 0.075;
      this.rig.root.rotation.y = THREE.MathUtils.damp(
        this.rig.root.rotation.y,
        Math.PI + Math.sin(this.menuOrbitTime * 0.55) * 0.25,
        6,
        dt,
      );
      this.rig.bodyPivot.rotation.set(0, 0, 0);

      // Scenic camera framing showing runner + sunlit tracks behind them
      const targetCamX = Math.sin(this.menuOrbitTime * 0.35) * 1.0;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 3, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 2.55, 3, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 5.45, 3, dt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 54, 4, dt);
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(0, 1.4, -2.5);
    }

    // Spin preview coins
    for (const c of this.collectibles) {
      c.mesh.rotation.y += dt * 2.4;
    }
    this.contactShadow.position.set(0, 0.03, 0);
  }

  private scrollWorldTracks(dz: number): void {
    for (const chunk of this.trackChunks) {
      chunk.position.z += dz;
      if (chunk.position.z > 42) {
        chunk.position.z -= CHUNK_LEN * CHUNK_COUNT;
      }
    }
    for (const side of this.sideDecorChunks) {
      side.position.z += dz;
      if (side.position.z > 42) {
        side.position.z -= CHUNK_LEN * CHUNK_COUNT;
      }
    }
    for (const cloud of this.cloudGroup.children) {
      cloud.position.z += dz * 0.14;
      if (cloud.position.z > 25) {
        cloud.position.z = -165;
        cloud.position.x = (Math.random() - 0.5) * 140;
      }
    }
  }

  private updatePlaying(dt: number): void {
    // Hitstop freeze frame for juicy impacts
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Progressive speed ramp
    const jetpackActive = this.activePowerUps.has('jetpack');
    const magnetActive = this.activePowerUps.has('magnet');
    const sneakersActive = this.activePowerUps.has('sneakers');
    const multActive = this.activePowerUps.has('multiplier');

    this.speed = Math.min(MAX_SPEED, this.speed + SPEED_RAMP_PER_SEC * dt);
    const effectiveSpeed = jetpackActive ? this.speed * 1.32 : this.speed;
    const dz = effectiveSpeed * dt;

    this.distance += dz;
    const mult = multActive ? 2 : 1;
    this.scoreFloat += dz * 1.15 * mult;

    // Biome progression every ~320 meters
    const desiredBiome = Math.floor(this.distance / 320) % BIOMES.length;
    if (desiredBiome !== this.targetBiomeIndex) {
      this.currentBiomeIndex = this.targetBiomeIndex;
      this.targetBiomeIndex = desiredBiome;
      this.biomeBlend = 0;
      this.callbacks.onToast(`Entering ${BIOMES[desiredBiome].name}`);
    }
    if (this.biomeBlend < 1) {
      this.biomeBlend = Math.min(1, this.biomeBlend + dt * 0.35);
      this.applyBiomeColors(this.currentBiomeIndex, this.targetBiomeIndex, this.biomeBlend);
    }

    // Update power-up timers
    for (const [k, v] of this.activePowerUps.entries()) {
      v.remaining -= dt;
      if (v.remaining <= 0) {
        this.activePowerUps.delete(k);
        if (k === 'jetpack') {
          this.invulnTimer = Math.max(this.invulnTimer, 1.35);
        }
      }
    }
    if (this.hoverboardActive) {
      this.hoverboardRemaining -= dt;
      if (this.hoverboardRemaining <= 0) {
        this.hoverboardActive = false;
        this.rig.boardMount.visible = false;
        this.rig.shieldDome.visible = false;
      }
    }
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);

    // Toggle power-up attachments on character rig
    this.rig.jetpack.visible = jetpackActive;
    this.rig.magnetAura.visible = magnetActive;
    this.rig.shoeGlowL.visible = sneakersActive;
    this.rig.shoeGlowR.visible = sneakersActive;
    if (magnetActive) {
      this.rig.magnetAura.rotation.y += dt * 5;
    }
    if (jetpackActive) {
      const flick = 0.85 + Math.random() * 0.45;
      this.rig.flameL.scale.set(1, flick, 1);
      this.rig.flameR.scale.set(1, flick, 1);
    }

    // Scroll world & advance spawn trackers
    this.scrollWorldTracks(dz);
    this.nextSpawnZ += dz;
    this.nextSceneryZ += dz;
    this.spawnAheadPatterns();

    // Update player horizontal lane damping
    const targetX = LANE_POSITIONS[this.lane];
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, 15, dt);
    const lateralVel = (this.playerX - prevX) / Math.max(0.001, dt);

    // Determine ground height beneath player (train roofs & front ramps!)
    let supportY = 0;
    for (const o of this.obstacles) {
      if (o.kind !== 'train' || o.blasted) continue;
      if (Math.abs(this.playerX - o.mesh.position.x) > o.width * 0.54) continue;
      const halfLen = o.length * 0.5;
      const frontZ = o.mesh.position.z + halfLen;
      const backZ = o.mesh.position.z - halfLen;
      if (0 <= frontZ + 0.45 && 0 >= backZ - 0.35) {
        if (this.playerY >= o.height - 0.8) {
          supportY = Math.max(supportY, o.height);
        }
      } else if (o.hasRamp && 0 > frontZ && 0 <= frontZ + o.rampLen + 0.65) {
        const rampT = 1 - (0 - frontZ) / o.rampLen;
        const rampY = THREE.MathUtils.clamp(rampT, 0, 1) * o.height;
        if (this.playerY >= rampY - 0.95) {
          supportY = Math.max(supportY, rampY);
        }
      }
    }
    this.groundY = supportY;

    // Vertical physics: Jetpack flight OR normal gravity/jump/coyote
    if (jetpackActive) {
      this.playerY = THREE.MathUtils.damp(this.playerY, 6.2, 6, dt);
      this.playerVy = 0;
      this.onGround = false;
      this.jetpackCoinTimer -= dt;
      if (this.jetpackCoinTimer <= 0) {
        this.jetpackCoinTimer = 0.28;
        const coinLane = Math.floor(Math.random() * 3);
        this.spawnCoin(coinLane, 6.8, -58);
        this.spawnCoin(coinLane, 6.8, -60.5);
        this.spawnCoin(coinLane, 6.8, -63);
      }
      if (Math.random() < 0.55) {
        this.spawnBurst(this.playerX + (Math.random() - 0.5) * 0.35, this.playerY + 0.6, 0.55, 0xfb923c, 1);
      }
    } else {
      if (this.onGround) {
        this.coyoteTimer = 0.11;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        if (this.coyoteTimer > 0) {
          const jVel = sneakersActive ? SUPER_JUMP_VEL : NORMAL_JUMP_VEL;
          this.playerVy = jVel;
          this.onGround = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.slideTimer = 0;
          this.runJumps++;
          this.audio.jump(sneakersActive);
          this.spawnBurst(this.playerX, this.playerY + 0.1, 0, 0xe2e8f0, 6);
        }
      }

      if (!this.onGround) {
        this.playerVy -= GRAVITY * dt;
      }
      this.playerY += this.playerVy * dt;

      if (this.playerY <= this.groundY) {
        if (!this.onGround && this.playerVy < -8) {
          this.audio.land();
          this.spawnBurst(this.playerX, this.groundY + 0.08, 0, 0xd6d3d1, 5);
        }
        this.playerY = this.groundY;
        this.playerVy = 0;
        this.onGround = true;
      } else if (this.playerY > this.groundY + 0.08) {
        this.onGround = false;
      }
    }

    // Slide timer
    if (this.slideTimer > 0) this.slideTimer = Math.max(0, this.slideTimer - dt);

    // Move scenery props (tunnels & signal gantries)
    for (let i = this.sceneryProps.length - 1; i >= 0; i--) {
      const s = this.sceneryProps[i];
      s.mesh.position.z += dz;
      if (s.mesh.position.z - s.length * 0.5 > 24) {
        this.sceneryGroup.remove(s.mesh);
        this.sceneryProps.splice(i, 1);
      }
    }

    // Update obstacles & check collisions
    const sliding = this.slideTimer > 0;
    const playerHalfW = 0.34;
    const playerHeight = sliding ? 0.78 : 1.72;
    const pBottom = this.playerY + 0.05;
    const pTop = this.playerY + playerHeight;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      if (o.blasted) {
        o.mesh.position.x += o.blastVx * dt;
        o.mesh.position.y += o.blastVy * dt;
        o.mesh.position.z += (o.blastVz + dz) * dt;
        o.blastVy -= 22 * dt;
        o.mesh.rotation.x += dt * 4;
        o.mesh.rotation.z += dt * 5;
        if (o.mesh.position.y < -10 || o.mesh.position.z > 30) {
          this.obstacleGroup.remove(o.mesh);
          this.obstacles.splice(i, 1);
        }
        continue;
      }

      o.mesh.position.z += dz + o.speed * dt;
      const halfL = o.length * 0.5;
      const frontZ = o.mesh.position.z + halfL;
      const backZ = o.mesh.position.z - halfL;

      if (o.kind === 'train' && !o.dodgedCounted && backZ > 1.5) {
        o.dodgedCounted = true;
        this.runTrainsDodged++;
      }

      // Skip collision while soaring on jetpack
      if (!jetpackActive && 0 <= frontZ + 0.25 && 0 >= backZ - 0.25) {
        const dx = Math.abs(this.playerX - o.mesh.position.x);
        const hitX = dx < playerHalfW + o.width * 0.44;
        if (hitX) {
          if (o.kind === 'low') {
            if (pBottom < o.height - 0.14) {
              this.handleCrash(o);
            }
          } else if (o.kind === 'high') {
            // Clearance gap under high barrier is y = 0..1.25; sliding fits easily!
            if (pTop > 1.24 && pBottom < o.height) {
              this.handleCrash(o);
            }
          } else if (o.kind === 'train') {
            // Smooth ramp entry or running atop train roof
            const onTop = pBottom >= o.height - 0.72;
            const onRamp = o.hasRamp && 0 >= frontZ - 1.2 && 0 <= frontZ + o.rampLen + 0.65;
            if (!onTop && !onRamp) {
              // Forgiving side-bump stumble when switching into train's side (with cooldown guard)
              const sideImpact =
                this.stumbleTimer <= 0 &&
                Math.abs(this.lane - o.lane) === 0 &&
                Math.abs(lateralVel) > 4.0 &&
                0 < frontZ - 1.1;
              if (sideImpact && this.lane !== this.prevLane) {
                this.lane = this.prevLane;
                this.stumbleTimer = 0.45;
                this.cameraShake = 0.26;
                this.audio.stumble();
              } else {
                this.handleCrash(o);
              }
            }
          }
        }
      }

      if (backZ > 24) {
        this.obstacleGroup.remove(o.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // Update collectibles & magnet attraction
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      if (c.collected) {
        this.collectibleGroup.remove(c.mesh);
        this.collectibles.splice(i, 1);
        continue;
      }

      c.mesh.position.z += dz;
      c.mesh.rotation.y += dt * (c.kind === 'coin' ? 3.2 : 2.1);
      if (c.kind !== 'coin') {
        c.mesh.position.y = c.baseY + Math.sin(this.elapsedTime * 3.8 + c.spinOffset) * 0.16;
      }

      if (c.kind === 'coin' && magnetActive) {
        const distSq =
          Math.pow(c.mesh.position.x - this.playerX, 2) +
          Math.pow(c.mesh.position.y - (this.playerY + 1.0), 2) +
          Math.pow(c.mesh.position.z, 2);
        if (distSq < 196 || c.magnetized) {
          c.magnetized = true;
          _vec3.set(this.playerX, this.playerY + 1.05, 0);
          c.mesh.position.lerp(_vec3, Math.min(1, dt * 13));
        }
      }

      const dx = Math.abs(c.mesh.position.x - this.playerX);
      const dy = Math.abs(c.mesh.position.y - (this.playerY + (sliding ? 0.55 : 0.95)));
      const dzAbs = Math.abs(c.mesh.position.z);
      const pickupR = c.kind === 'coin' ? 0.95 : 1.1;

      if (dx < pickupR && dy < 1.25 && dzAbs < 1.05) {
        c.collected = true;
        if (c.kind === 'coin') {
          this.runCoins++;
          this.scoreFloat += 10 * mult;
          this.audio.coin();
          this.spawnBurst(c.mesh.position.x, c.mesh.position.y, 0, 0xfacc15, 4);
        } else if (c.kind === 'box') {
          this.boxesCollectedThisRun++;
          this.audio.boxCollect();
          this.spawnBurst(c.mesh.position.x, c.mesh.position.y, 0, 0xa78bfa, 14);
          this.callbacks.onToast('Mystery Box Collected!');
        } else if (c.kind === 'powerup' && c.powerUpType) {
          this.activatePowerUp(c.powerUpType);
          this.spawnBurst(c.mesh.position.x, c.mesh.position.y, 0, 0x38bdf8, 12);
        }
      } else if (c.mesh.position.z > 14) {
        this.collectibleGroup.remove(c.mesh);
        this.collectibles.splice(i, 1);
      }
    }

    // Update character rig kinematics & animations
    this.rig.root.position.set(this.playerX, this.playerY, 0);
    // Slight bank/tilt when changing lanes
    this.rig.root.rotation.set(0, 0, THREE.MathUtils.clamp(-lateralVel * 0.028, -0.26, 0.26));

    // Flicker gently during post-shield invulnerability
    this.rig.bodyPivot.visible = this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;

    if (jetpackActive) {
      this.rig.bodyPivot.position.y = 1.05;
      this.rig.bodyPivot.rotation.x = -0.35;
      this.rig.bodyPivot.scale.set(1, 1, 1);
      this.rig.armL.rotation.x = -2.4;
      this.rig.armR.rotation.x = -2.4;
      this.rig.legL.rotation.x = 0.2;
      this.rig.legR.rotation.x = 0.35;
    } else if (this.hoverboardActive) {
      // Dynamic surf stance on hoverboard
      this.rig.bodyPivot.position.y = 1.12 + Math.sin(this.elapsedTime * 7) * 0.05;
      this.rig.bodyPivot.rotation.x = sliding ? 0.5 : -0.08;
      this.rig.bodyPivot.scale.set(1, sliding ? 0.65 : 1, 1);
      this.rig.armL.rotation.x = 0.3;
      this.rig.armR.rotation.x = -0.35;
      this.rig.legL.rotation.x = 0.12;
      this.rig.legR.rotation.x = -0.18;
      this.rig.boardMount.rotation.z = THREE.MathUtils.clamp(-lateralVel * 0.02, -0.2, 0.2);
    } else if (sliding) {
      this.rig.bodyPivot.position.y = 0.52;
      this.rig.bodyPivot.rotation.x = 0.85;
      this.rig.bodyPivot.scale.set(1.06, 0.68, 1.06);
      this.rig.legL.rotation.x = -0.7;
      this.rig.legR.rotation.x = -0.45;
      this.rig.armL.rotation.x = -0.6;
      this.rig.armR.rotation.x = 0.5;
    } else if (!this.onGround) {
      this.rig.bodyPivot.position.y = 0.98;
      this.rig.bodyPivot.rotation.x = -0.12;
      this.rig.bodyPivot.scale.set(0.95, 1.06, 0.95);
      this.rig.legL.rotation.x = 0.55;
      this.rig.legR.rotation.x = -0.5;
      this.rig.armL.rotation.x = -0.85;
      this.rig.armR.rotation.x = 0.7;
    } else {
      const cycleSpeed = 10 + (effectiveSpeed - BASE_SPEED) * 0.32;
      this.runCycle += dt * cycleSpeed;
      this.rig.bodyPivot.position.y = 0.95 + Math.abs(Math.sin(this.runCycle)) * 0.12;
      this.rig.bodyPivot.rotation.x = -0.14 - (this.stumbleTimer > 0 ? Math.sin(this.stumbleTimer * 28) * 0.22 : 0);
      this.rig.bodyPivot.scale.set(1, 1, 1);
      this.rig.legL.rotation.x = Math.sin(this.runCycle) * 0.95;
      this.rig.legR.rotation.x = -Math.sin(this.runCycle) * 0.95;
      this.rig.armL.rotation.x = -Math.sin(this.runCycle) * 0.85;
      this.rig.armR.rotation.x = Math.sin(this.runCycle) * 0.85;

      // Rhythmic footsteps synced to run cycle
      this.footstepAccum += dt * cycleSpeed;
      if (this.footstepAccum >= Math.PI) {
        this.footstepAccum -= Math.PI;
        this.audio.footstep(1);
      }
    }

    // Contact shadow tracks player horizontally & shrinks softly as they jump
    const shadowHeight = Math.max(0, this.playerY - this.groundY);
    const sScale = Math.max(0.35, 1 - shadowHeight * 0.12);
    this.contactShadow.position.set(this.playerX, this.groundY + 0.025, 0);
    this.contactShadow.scale.set(sScale, sScale, 1);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.12, 0.55 - shadowHeight * 0.07);

    // Chase camera with subtle speed FOV widening & decaying impact shake
    const targetFov = 58 + THREE.MathUtils.clamp((effectiveSpeed - BASE_SPEED) * 0.35, 0, 9);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4, dt);
    this.camera.updateProjectionMatrix();

    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 2.2);
      if (this.callbacks.getShakeEnabled()) {
        shakeX = (Math.random() - 0.5) * this.cameraShake;
        shakeY = (Math.random() - 0.5) * this.cameraShake;
      }
    }

    const desiredCamX = this.playerX * 0.72 + shakeX;
    const desiredCamY = (jetpackActive ? 9.2 : 4.95 + this.playerY * 0.62) + shakeY;
    const desiredCamZ = jetpackActive ? 9.8 : 8.1;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredCamX, 8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredCamY, 7, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredCamZ, 5, dt);
    this.camera.lookAt(this.playerX * 0.38, 1.85 + this.playerY * 0.55, -10.5);

    // Throttled HUD updates to React (keeps 60fps loop zero-React-overhead!)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 14 * dt;
      const t = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(t);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = t;
    }
  }

  private emitHud(): void {
    const powerUps: ActivePowerUpHud[] = [];
    for (const [type, data] of this.activePowerUps.entries()) {
      powerUps.push({ type, remaining: data.remaining, duration: data.duration });
    }
    const biome = BIOMES[this.targetBiomeIndex];
    this.callbacks.onHudUpdate({
      score: Math.floor(this.scoreFloat),
      distance: Math.floor(this.distance),
      runCoins: this.runCoins,
      multiplier: this.activePowerUps.has('multiplier') ? 2 : 1,
      speedKmh: Math.round(this.speed * 1.9),
      biome: biome.id,
      biomeName: biome.name,
      hoverboardActive: this.hoverboardActive,
      hoverboardRemaining: this.hoverboardRemaining,
      hoverboardDuration: HOVERBOARD_DURATION,
      powerUps,
      boxesCollectedThisRun: this.boxesCollectedThisRun,
      runJumps: this.runJumps,
      runSlides: this.runSlides,
      runPowerUps: this.runPowerUps,
      runTrainsDodged: this.runTrainsDodged,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = window.requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsedTime += dt;

    if (this.phase === 'menu') {
      this.updateMenu(dt);
    } else if (this.phase === 'playing') {
      this.updatePlaying(dt);
    } else if (this.phase === 'gameover') {
      // Gentle shake decay on game over screen
      if (this.cameraShake > 0) {
        this.cameraShake = Math.max(0, this.cameraShake - dt * 1.8);
      }
    }
    this.updateParticles(dt);

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.phase !== 'playing') return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.moveLane(-1);
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.moveLane(1);
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        this.triggerJump();
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.triggerSlide();
        break;
      case 'KeyB':
      case 'KeyH':
      case 'ShiftLeft':
      case 'ShiftRight':
        this.triggerHoverboard();
        break;
    }
  }

  private handleBlur(): void {
    // Pause automatically on tab blur during active run so player never loses unfairly
    if (this.phase === 'playing') {
      this.pauseGame();
      this.callbacks.onAutoPause?.();
    }
  }

  private handleTouchStart(e: TouchEvent): void {
    if (this.phase !== 'playing') return;
    if (e.touches.length === 0) return;
    e.preventDefault();
    const t = e.touches[0];
    this.touchStartX = t.clientX;
    this.touchStartY = t.clientY;
    this.touchStartTime = performance.now();
    this.touchSwiped = false;
  }

  private handleTouchMove(e: TouchEvent): void {
    if (this.phase !== 'playing' || this.touchSwiped || e.touches.length === 0) return;
    e.preventDefault();
    const t = e.touches[0];
    const dx = t.clientX - this.touchStartX;
    const dy = t.clientY - this.touchStartY;
    const threshold = 28;
    if (Math.hypot(dx, dy) < threshold) return;

    this.touchSwiped = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.moveLane(dx > 0 ? 1 : -1);
    } else if (dy < 0) {
      this.triggerJump();
    } else {
      this.triggerSlide();
    }
  }

  private handleTouchEnd(): void {
    if (this.phase !== 'playing') return;
    if (!this.touchSwiped && performance.now() - this.touchStartTime < 220) {
      const now = performance.now();
      if (now - this.lastTapTime < 310) {
        this.triggerHoverboard();
        this.lastTapTime = 0;
      } else {
        this.lastTapTime = now;
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('blur', this.onBlurBound);
    const dom = this.renderer.domElement;
    dom.removeEventListener('webglcontextlost', this.onContextLostBound);
    dom.removeEventListener('webglcontextrestored', this.onContextRestoredBound);
    dom.removeEventListener('touchstart', this.onTouchStartBound);
    dom.removeEventListener('touchmove', this.onTouchMoveBound);
    dom.removeEventListener('touchend', this.onTouchEndBound);
    this.textures.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
