import * as THREE from 'three';
import { ProceduralTextures } from './textures';
import { MapId } from './types';

export interface StaticPlatform {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotY?: number; // optional Y rotation for angled zig-zag walkways
  shape?: 'disc'; // true circular footprint collision
  friction?: number; // < 1 for ice/slide
  boostZ?: number; // extra forward velocity
  bounceY?: number; // vertical bounce velocity
  fallingTile?: {
    fake: boolean;
    triggered: boolean;
    timer: number;
    fallen: boolean;
    mesh: THREE.Mesh;
    origY: number;
    turnRedOnTrigger?: boolean;
    origColor?: number;
    regenAfter?: number;
    regenTimer?: number;
  };
  lavaBlock?: {
    group: THREE.Group;
    topMat: THREE.MeshStandardMaterial;
    rimMat: THREE.MeshStandardMaterial;
    origX: number;
    origZ: number;
    upY: number;
    downY: number;
    state: 'up' | 'shaking' | 'sinking' | 'down' | 'rising';
    timer: number;
    duration: number;
  };
}

export interface MovingObstacle {
  mesh: THREE.Object3D;
  kind: 'sweeper' | 'slider' | 'hammer' | 'wall' | 'laser' | 'ball' | 'side_laser' | 'track_laser';
  x: number;
  y: number;
  z: number;
  radius: number;
  halfW: number;
  halfH: number;
  halfD: number;
  speed: number;
  phase: number;
  range: number;
  angle: number;
  knockForce: number;
  breakable?: boolean;
  broken?: boolean;
  spiky?: boolean;
  bumper?: boolean;
  laserMode?: 'horizontal' | 'vertical';
  forwardSpeed?: number;
  loopSpan?: number;
  activateAt?: number;
  active?: boolean;
}

export interface MapBuildResult {
  group: THREE.Group;
  platforms: StaticPlatform[];
  obstacles: MovingObstacle[];
  spawnPoints: THREE.Vector3[];
  finishZ: number | null;
  killY: number;
  lavaMesh: THREE.Mesh | null;
  lavaBaseY: number;
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  ambientSky: number;
  ambientGround: number;
  keyColor: number;
  arenaRadius: number | null;
  snowParticles: THREE.Points | null;
  isRace: boolean;
  update: (time: number, dt: number, matchElapsed: number) => void;
  dispose: () => void;
}

function addDecorCloud(group: THREE.Group, x: number, y: number, z: number, scale: number, mat: THREE.Material) {
  const c = new THREE.Group();
  c.position.set(x, y, z);
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), mat);
  const s2 = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 8), mat);
  s2.position.set(2.0, -0.3, 0.2);
  const s3 = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 8), mat);
  s3.position.set(-1.9, -0.4, -0.2);
  c.add(s1, s2, s3);
  c.scale.setScalar(scale);
  group.add(c);
}

function addFinishGate(
  group: THREE.Group,
  z: number,
  y: number,
  width: number,
  checkerTex: THREE.CanvasTexture,
  mats: THREE.Material[],
  geos: THREE.BufferGeometry[],
  candyTex?: THREE.CanvasTexture
) {
  const lineGeo = new THREE.PlaneGeometry(width, 4.2);
  geos.push(lineGeo);
  const lineMat = new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1 });
  mats.push(lineMat);
  const line = new THREE.Mesh(lineGeo, lineMat);
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, y + 0.03, z);
  line.receiveShadow = true;
  group.add(line);

  const pillarGeo = new THREE.CylinderGeometry(0.55, 0.65, 8.5, 14);
  geos.push(pillarGeo);
  const pillarMat = candyTex
    ? new THREE.MeshStandardMaterial({ map: candyTex, roughness: 0.32, metalness: 0.12 })
    : new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.72, emissive: 0xd97706, emissiveIntensity: 0.25 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  mats.push(pillarMat, goldMat, snowCapMat);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(pillarGeo, pillarMat);
    p.position.set(s * (width / 2 - 0.5), y + 4.2, z);
    p.castShadow = true;
    group.add(p);
  }

  const archGeo = new THREE.BoxGeometry(width + 0.6, 1.8, 1.1);
  geos.push(archGeo);
  const archMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, emissive: 0x991b1b, emissiveIntensity: 0.32 });
  mats.push(archMat);
  const arch = new THREE.Mesh(archGeo, archMat);
  arch.position.set(0, y + 8.6, z);
  group.add(arch);

  // Thick white snow cap blanket across top of finish arch
  const archSnowGeo = new THREE.BoxGeometry(width + 0.9, 0.36, 1.28);
  geos.push(archSnowGeo);
  const archSnow = new THREE.Mesh(archSnowGeo, snowCapMat);
  archSnow.position.set(0, y + 9.62, z);
  group.add(archSnow);

  const crownGeo = new THREE.OctahedronGeometry(1.3);
  geos.push(crownGeo);
  const crown = new THREE.Mesh(crownGeo, goldMat);
  crown.position.set(0, y + 10.85, z);
  group.add(crown);
}

export function buildMap(
  mapId: MapId,
  textures: ProceduralTextures,
  themeOverride?: 'sushi' | 'christmas' | 'infected' | 'newyear'
): MapBuildResult {
  const group = new THREE.Group();
  const platforms: StaticPlatform[] = [];
  const obstacles: MovingObstacle[] = [];
  const spawnPoints: THREE.Vector3[] = [];
  const mats: THREE.Material[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const texs: THREE.Texture[] = [];

  const mkMat = (params: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(params);
    mats.push(m);
    return m;
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const addPlat = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    opts?: Partial<StaticPlatform>
  ): THREE.Mesh => {
    const g = trackGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.set(x, y - h / 2, z);
    if (opts?.rotY) mesh.rotation.y = opts.rotY;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);
    const plat: StaticPlatform = { x, y, z, w, h, d, ...opts };
    platforms.push(plat);
    return mesh;
  };

  const addDiscPlat = (
    x: number,
    y: number,
    z: number,
    radius: number,
    h: number,
    mat: THREE.Material,
    opts?: Partial<StaticPlatform>
  ): THREE.Mesh => {
    const g = trackGeo(new THREE.CylinderGeometry(radius, radius * 0.94, h, 36));
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.set(x, y - h / 2, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);
    const plat: StaticPlatform = { x, y, z, w: radius * 2, h, d: radius * 2, shape: 'disc', ...opts };
    platforms.push(plat);
    return mesh;
  };

  const cloudMat = mkMat({ color: 0xffffff, roughness: 0.9, metalness: 0.0 });
  const hazMat = mkMat({ map: textures.hazardStripe, roughness: 0.42, metalness: 0.15 });
  const arrowMat = mkMat({ map: textures.trackArrow, roughness: 0.3, emissive: 0x0284c7, emissiveIntensity: 0.35 });
  const bounceMat = mkMat({ color: 0xf43f5e, roughness: 0.25, emissive: 0xbe123c, emissiveIntensity: 0.45 });

  // Shared snowy & Christmas festive materials
  const xmasSnowMat = mkMat({
    color: 0xf8fafc,
    roughness: 0.84,
    metalness: 0.02,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.08,
  });
  const xmasSnowCapMat = mkMat({
    color: 0xffffff,
    roughness: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const xmasIceTrimMat = mkMat({
    color: 0xbae6fd,
    roughness: 0.24,
    metalness: 0.12,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.14,
  });
  const xmasPineMat = mkMat({ color: 0x15803d, roughness: 0.72 });
  const xmasPineLightMat = mkMat({ color: 0x16a34a, roughness: 0.68 });
  const xmasTrunkMat = mkMat({ color: 0x78350f, roughness: 0.88 });
  const xmasGoldMat = mkMat({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.4,
  });
  const xmasRedMat = mkMat({
    color: 0xef4444,
    roughness: 0.28,
    emissive: 0x991b1b,
    emissiveIntensity: 0.32,
  });
  const xmasBlueMat = mkMat({
    color: 0x38bdf8,
    roughness: 0.22,
    emissive: 0x0284c7,
    emissiveIntensity: 0.36,
  });
  const xmasCoalMat = mkMat({ color: 0x0f172a, roughness: 0.55 });
  const xmasCarrotMat = mkMat({ color: 0xf97316, roughness: 0.5 });
  const xmasCandyMat = mkMat({ map: textures.candyStripe, roughness: 0.3 });

  const addChristmasTree = (x: number, y: number, z: number, scale = 1) => {
    const tg = new THREE.Group();
    tg.position.set(x, y, z);
    tg.scale.setScalar(scale);

    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 1.1, 8)), xmasTrunkMat);
    trunk.position.y = 0.55;
    trunk.castShadow = true;
    tg.add(trunk);

    const tiers = [
      { cy: 1.85, r: 1.65, h: 1.85, mat: xmasPineMat },
      { cy: 2.95, r: 1.32, h: 1.65, mat: xmasPineLightMat },
      { cy: 3.95, r: 0.96, h: 1.45, mat: xmasPineMat },
    ];
    for (let ti = 0; ti < tiers.length; ti++) {
      const t = tiers[ti];
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(t.r, t.h, 10)), t.mat);
      cone.position.y = t.cy;
      cone.castShadow = true;
      tg.add(cone);

      const snowTip = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(t.r * 0.68, t.h * 0.52, 10)),
        xmasSnowMat
      );
      snowTip.position.y = t.cy + t.h * 0.25 + 0.03;
      tg.add(snowTip);

      // Glowing Christmas baubles around tier rim
      const ornCount = 4 - ti;
      for (let oi = 0; oi < ornCount; oi++) {
        const oa = (oi / ornCount) * Math.PI * 2 + ti * 0.8;
        const ornMat = (ti + oi) % 3 === 0 ? xmasRedMat : (ti + oi) % 3 === 1 ? xmasGoldMat : xmasBlueMat;
        const bauble = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 8)), ornMat);
        bauble.position.set(Math.cos(oa) * (t.r * 0.78), t.cy - t.h * 0.28, Math.sin(oa) * (t.r * 0.78));
        tg.add(bauble);
      }
    }

    const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.36)), xmasGoldMat);
    star.position.y = 4.92;
    tg.add(star);
    group.add(tg);
  };

  const addSnowman = (x: number, y: number, z: number, yaw = 0, scale = 1) => {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = yaw;
    sg.scale.setScalar(scale);

    const b1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.62, 12, 10)), xmasSnowMat);
    b1.position.y = 0.56;
    b1.castShadow = true;
    const b2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 12, 10)), xmasSnowMat);
    b2.position.y = 1.38;
    b2.castShadow = true;
    const b3 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.33, 12, 10)), xmasSnowMat);
    b3.position.y = 2.02;
    b3.castShadow = true;

    const scarf = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.34, 0.09, 8, 14)), xmasRedMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.72;

    const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.28, 6)), xmasCarrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.01, 0.39);

    for (const sx of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 6, 6)), xmasCoalMat);
      eye.position.set(sx, 2.1, 0.29);
      sg.add(eye);
    }

    const hatBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 12)), xmasCoalMat);
    hatBrim.position.y = 2.3;
    const hatBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 12)), xmasRedMat);
    hatBand.position.y = 2.37;
    const hatTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.23, 0.28, 12)), xmasCoalMat);
    hatTop.position.y = 2.52;

    sg.add(b1, b2, b3, scarf, nose, hatBrim, hatBand, hatTop);
    group.add(sg);
  };

  const addGiftBox = (x: number, y: number, z: number, boxColor: number, ribbonColor: number, size = 1, yaw = 0) => {
    const gg = new THREE.Group();
    gg.position.set(x, y, z);
    gg.rotation.y = yaw;
    gg.scale.setScalar(size);

    const bMat = mkMat({ color: boxColor, roughness: 0.32, metalness: 0.08 });
    const rMat = mkMat({ color: ribbonColor, roughness: 0.25, emissive: ribbonColor, emissiveIntensity: 0.16 });
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1, 0.9, 1)), bMat);
    box.position.y = 0.45;
    box.castShadow = true;
    const r1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.04, 0.94, 0.2)), rMat);
    r1.position.y = 0.45;
    const r2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.94, 1.04)), rMat);
    r2.position.y = 0.45;
    const bow = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.05, 6, 12)), rMat);
    bow.position.y = 0.98;
    gg.add(box, r1, r2, bow);
    group.add(gg);
  };

  const addCandyCane = (x: number, y: number, z: number, scale = 1, yaw = 0) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.y = yaw;
    cg.scale.setScalar(scale);

    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 2.6, 10)), xmasCandyMat);
    stem.position.y = 1.3;
    const crook = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.18, 8, 12, Math.PI)), xmasCandyMat);
    crook.position.set(0.45, 2.6, 0);
    const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), xmasRedMat);
    tip.position.set(0.9, 2.6, 0);
    cg.add(stem, crook, tip);
    group.add(cg);
  };

  const addSnowCapRect = (x: number, y: number, z: number, w: number, d: number, rotY = 0) => {
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.08, d)), xmasSnowCapMat);
    cap.position.set(x, y - 0.01, z);
    if (rotY) cap.rotation.y = rotY;
    cap.receiveShadow = true;
    group.add(cap);
  };

  const addSnowCapDisc = (x: number, y: number, z: number, r: number) => {
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, 0.08, 32)), xmasSnowCapMat);
    cap.position.set(x, y - 0.01, z);
    cap.receiveShadow = true;
    group.add(cap);
  };

  let finishZ: number | null = null;
  let killY = -14;
  let lavaMesh: THREE.Mesh | null = null;
  let lavaBaseY = -8;
  let skyTop = 0x1d9bf0;
  let skyBottom = 0xbae6fd;
  let fogColor = 0x8ad0ff;
  let fogNear = 55;
  let fogFar = 190;
  let ambientSky = 0xdbeafe;
  let ambientGround = 0x3b82f6;
  let keyColor = 0xfff7ed;
  let arenaRadius: number | null = null;
  let snowParticles: THREE.Points | null = null;
  let isRace = true;
  const sidePendulums: { pivot: THREE.Group; speed: number; phase: number; amp: number }[] = [];

  // Helper to spawn 16 starting positions in a neat 4x4 grid
  const fillRaceSpawns = (startZ: number, y: number) => {
    for (let i = 0; i < 16; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      spawnPoints.push(new THREE.Vector3((col - 1.5) * 2.5, y + 0.1, startZ + row * 2.2));
    }
  };
  const fillRingSpawns = (radius: number, y: number) => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      spawnPoints.push(new THREE.Vector3(Math.cos(a) * radius, y + 0.1, Math.sin(a) * radius));
    }
  };

  if (mapId === 'humble') {
    // Humble Stumble — Winter Christmas Snowy Edition
    skyTop = 0x1e40af;
    skyBottom = 0xe0f2fe;
    fogColor = 0xbfdbfe;
    ambientSky = 0xeff6ff;
    ambientGround = 0x60a5fa;
    fillRaceSpawns(2, 0);
    finishZ = -126;

    const cyanDiscMat = mkMat({ color: 0x38bdf8, roughness: 0.3, metalness: 0.08 });
    const cyanTrimMat = mkMat({ color: 0x0284c7, roughness: 0.35 });
    const pinkPadMat = mkMat({ color: 0xec4899, roughness: 0.32 });
    const candyMat = mkMat({ map: textures.candyStripe, roughness: 0.32 });
    const beamMat = mkMat({ color: 0xbae6fd, roughness: 0.25, metalness: 0.15 });
    const hubCapMat = mkMat({ color: 0xf8fafc, roughness: 0.25 });

    // Snowy starting deck
    addPlat(0, 0, 2, 16, 2, 16, cyanDiscMat);
    addSnowCapRect(0, 0, 2, 15.6, 15.6);
    addChristmasTree(-6.5, 0, 7.6, 0.95);
    addChristmasTree(6.5, 0, 7.6, 0.95);
    addSnowman(-6.4, 0, -4.4, 0.6, 0.85);
    addGiftBox(6.3, 0, -4.5, 0xef4444, 0xfacc15, 1.0, 0.3);
    addGiftBox(5.1, 0, -5.0, 0x22c55e, 0xf8fafc, 0.78, -0.4);

    // 5 Staggered Circular Snowy Platforms with pink centers & candy-cane hammers
    const discs = [
      { x: -4.2, z: -18, r: 6.2, dir: 1 },
      { x: 4.5, z: -32, r: 6.2, dir: -1 },
      { x: -4.2, z: -48, r: 6.2, dir: 1 },
      { x: 4.5, z: -64, r: 6.2, dir: -1 },
      { x: -2.0, z: -80, r: 6.5, dir: 1 },
    ];

    const addBeamConnector = (x1: number, z1: number, x2: number, z2: number, y: number) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);
      const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, len, 12)), beamMat);
      cyl.rotation.x = Math.PI / 2;
      cyl.rotation.z = -angle;
      cyl.position.set((x1 + x2) / 2, y - 0.3, (z1 + z2) / 2);
      cyl.castShadow = true;
      group.add(cyl);
      platforms.push({
        x: (x1 + x2) / 2,
        y,
        z: (z1 + z2) / 2,
        w: 2.1,
        h: 0.8,
        d: len,
        rotY: angle,
      });
    };

    addBeamConnector(0, -6, discs[0].x, discs[0].z + 5.2, 0);
    for (let i = 0; i < discs.length - 1; i++) {
      addBeamConnector(discs[i].x, discs[i].z, discs[i + 1].x, discs[i + 1].z, 0);
    }
    addBeamConnector(discs[discs.length - 1].x, discs[discs.length - 1].z - 5.2, 0, -94, 0);

    discs.forEach((dc, idx) => {
      addDiscPlat(dc.x, 0, dc.z, dc.r, 1.9, cyanDiscMat);
      addSnowCapDisc(dc.x, 0, dc.z, dc.r - 0.25);
      const pinkPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 0.09, 28)), pinkPadMat);
      pinkPad.position.set(dc.x, 0.045, dc.z);
      pinkPad.receiveShadow = true;
      group.add(pinkPad);

      const sw = new THREE.Group();
      sw.position.set(dc.x, 0.05, dc.z);
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.68, 2.35, 16)), pinkPadMat);
      post.position.y = 1.18;
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.64, 0.64, 0.25, 16)), hubCapMat);
      cap.position.y = 2.4;
      const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, dc.r * 1.68, 12)), candyMat);
      arm.rotation.z = Math.PI / 2;
      arm.position.y = 1.12;
      arm.castShadow = true;
      sw.add(post, cap, arm);
      group.add(sw);

      obstacles.push({
        mesh: sw,
        kind: 'sweeper',
        x: dc.x,
        y: 1.12,
        z: dc.z,
        radius: dc.r * 0.84,
        halfW: dc.r * 0.84,
        halfH: 0.65,
        halfD: 0.55,
        speed: dc.dir * (1.75 + (idx % 2) * 0.35),
        phase: idx * 1.2,
        range: 0,
        angle: 0,
        knockForce: 17,
      });
    });

    // Final snowy deck + frosted ice ramp up to Christmas Finish Gate
    addPlat(0, 0, -104, 14, 1.8, 22, cyanTrimMat);
    addSnowCapRect(0, 0, -104, 13.6, 21.6);
    addPlat(0, 0.05, -104, 4.5, 0.16, 12, arrowMat, { boostZ: -20 });
    addPlat(0, 0.6, -124, 17, 2.2, 20, cyanDiscMat);
    addSnowCapRect(0, 0.6, -124, 16.6, 19.6);
    const ramp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.5, 10)), xmasSnowMat);
    ramp.position.set(0, 0.35, -114);
    ramp.rotation.x = 0.08;
    group.add(ramp);
    addFinishGate(group, -126, 0.6, 16, textures.checker, mats, geos, textures.candyStripe);
    addChristmasTree(-6.8, 0.6, -130, 1.15);
    addChristmasTree(6.8, 0.6, -130, 1.15);
    addSnowman(-6.5, 0.6, -117, 0.4, 0.9);
    addGiftBox(6.6, 0.6, -117, 0xef4444, 0xfacc15, 1.05, -0.2);

    // Fluffy winter sky clouds below & around + snow mounds with trees
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const cx = side * (18 + (i % 4) * 7);
      const cy = -4 + (i % 3) * 3.5;
      const cz = -i * 9 + 6;
      addDecorCloud(group, cx, cy, cz, 1.4 + (i % 3) * 0.5, cloudMat);
      if (i % 3 === 0) {
        addChristmasTree(cx, cy + 1.1, cz, 1.1);
      }
    }
  } else if (mapId === 'blockdash' || mapId === 'blockdash_respawn') {
    isRace = false;
    const isRespawn = mapId === 'blockdash_respawn';
    const isInfected = themeOverride === 'infected';
    const isNewYear = themeOverride === 'newyear';
    skyTop = isNewYear ? 0x050824 : isRespawn ? 0x160a3a : isInfected ? 0x0f2e1f : 0x0c1445;
    skyBottom = isNewYear ? 0x3b1d6a : isRespawn ? 0x38bdf8 : isInfected ? 0x4ade80 : 0x7dd3fc;
    fogColor = isNewYear ? 0x16123f : isRespawn ? 0x1e294b : isInfected ? 0x133824 : 0x172554;
    fogNear = 42;
    fogFar = 148;
    ambientSky = isNewYear ? 0xc7d2fe : 0xe0f2fe;
    ambientGround = isNewYear ? 0x1e1b4b : 0x0f172a;
    arenaRadius = 11.5;

    for (let i = 0; i < 16; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      spawnPoints.push(new THREE.Vector3((col - 1.5) * 3.0, 0.1, (row - 1.5) * 3.0 + 3));
    }

    const deckMat = mkMat({
      map: textures.blockDashNeonGrid,
      color: isNewYear ? 0xe9d5ff : isInfected ? 0x86efac : 0xe0f2fe,
      roughness: 0.22,
      metalness: 0.2,
      emissive: isNewYear ? 0x4c1d95 : 0x0c4a6e,
      emissiveIntensity: isNewYear ? 0.42 : 0.34,
    });
    addPlat(0, 0, 0, 22, 2.2, 26, deckMat);

    // Frosty snow & ice trim along the 4 edges of the Block Dash deck
    for (const tz of [-13.0, 13.0]) {
      const snowTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22.5, 0.28, 0.44)), xmasSnowMat);
      snowTrim.position.set(0, 0.06, tz);
      group.add(snowTrim);
    }
    for (const sx of [-11.0, 11.0]) {
      const sideSnowTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.28, 26.5)), xmasSnowMat);
      sideSnowTrim.position.set(sx, 0.06, 0);
      group.add(sideSnowTrim);
    }

    // Flanking snowy Christmas islands alongside the neon Block Dash arena
    for (const sx of [-1, 1]) {
      for (const lz of [-9, 4]) {
        const ledge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.1, 1.4, 12)), xmasIceTrimMat);
        ledge.position.set(sx * 14.8, -0.7, lz);
        const ledgeSnow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.65, 2.65, 0.35, 12)), xmasSnowMat);
        ledgeSnow.position.set(sx * 14.8, 0.05, lz);
        group.add(ledge, ledgeSnow);
        addChristmasTree(sx * 14.8, 0.22, lz, 0.95);
        if (lz > 0) {
          addSnowman(sx * 14.6, 0.22, lz + 1.5, -sx * 0.9, 0.75);
        } else {
          addGiftBox(sx * 14.6, 0.22, lz + 1.4, 0xef4444, 0xfacc15, 0.95, 0.3);
          addCandyCane(sx * 15.2, 0.22, lz - 1.3, 0.85, sx > 0 ? Math.PI : 0);
        }
      }
    }

    // Glowing NEON GREEN side laser rails (twin for Classic, triple for Respawn)
    const sideLaserMat = mkMat({
      color: 0x4ade80,
      emissive: 0x22ff44,
      emissiveIntensity: 2.2,
      roughness: 0.12,
    });
    const sideLaserCoreMat = mkMat({
      color: 0xf0fdf4,
      emissive: 0x86efac,
      emissiveIntensity: 2.6,
    });
    const edgeLipMat = mkMat({
      color: 0xec4899,
      emissive: 0xdb2777,
      emissiveIntensity: 0.72,
    });
    const railHeights = isRespawn ? [0.75, 1.55, 2.38] : [0.95, 2.15];
    for (const s of [-1, 1]) {
      const lx = s * 10.95;
      // Collision beam box
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 2.8, 26.5)), sideLaserMat);
      beam.position.set(lx, 1.45, 0);
      beam.visible = false;
      group.add(beam);

      for (const hy of railHeights) {
        const outerTube = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(isRespawn ? 0.16 : 0.18, isRespawn ? 0.16 : 0.18, 27.6, 10)),
          sideLaserMat
        );
        outerTube.rotation.x = Math.PI / 2;
        outerTube.position.set(lx + (isRespawn ? s * (hy - 1.55) * 0.28 : 0), hy, 0);
        const coreTube = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 27.6, 8)),
          sideLaserCoreMat
        );
        coreTube.rotation.x = Math.PI / 2;
        coreTube.position.set(lx + (isRespawn ? s * (hy - 1.55) * 0.28 : 0), hy, 0);
        group.add(outerTube, coreTube);
      }
      // Glowing green sphere emitter caps at rear & front ends
      for (const ez of [-13.7, 13.7]) {
        const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55, 12, 12)), sideLaserMat);
        orb.position.set(lx, 1.55, ez);
        group.add(orb);
      }

      obstacles.push({
        mesh: beam,
        kind: 'side_laser',
        x: lx,
        y: 1.55,
        z: 0,
        radius: 0,
        halfW: 0.35,
        halfH: 1.55,
        halfD: 13.25,
        speed: 1,
        phase: s === -1 ? 0 : Math.PI * 0.5,
        range: 0,
        angle: 0,
        knockForce: 22,
      });
    }
    // Rear edge lip for back salvadas
    addPlat(0, -1.15, 13.7, 22, 0.4, 1.5, edgeLipMat);

    // Block Dash materials: Cobalt Blue (Classic) vs Lime Green (Respawn)
    const primaryCubeTex = isRespawn ? textures.limeCubeWall : textures.blueCubeWall;
    const wallColors = isRespawn
      ? [0xffffff, 0xd9f99d, 0xf0fdf4]
      : isInfected
        ? [0x84cc16, 0xfacc15, 0x22c55e]
        : [0xffffff, 0xe0f2fe, 0x93c5fd];
    const mainWallMat = mkMat({
      map: primaryCubeTex,
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.08,
      emissive: isRespawn ? 0x3f6212 : 0x1d4ed8,
      emissiveIntensity: isRespawn ? 0.22 : 0.28,
    });
    const connectorBarMat = mkMat({
      color: 0xfdba74,
      emissive: 0xea580c,
      emissiveIntensity: 0.26,
      roughness: 0.26,
      metalness: 0.08,
    });
    const connectorCapMat = mkMat({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.72,
    });
    const trackLaserBeamMat = mkMat({
      color: 0xff1a1a,
      emissive: 0xff1100,
      emissiveIntensity: 2.1,
      roughness: 0.12,
    });
    const trackLaserCoreMat = mkMat({
      color: 0xfef08a,
      emissive: 0xff5500,
      emissiveIntensity: 2.4,
      roughness: 0.1,
    });
    const emitterMat = mkMat({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.7,
    });
    const breakableMatPrimary = mkMat({
      map: isRespawn ? textures.crackedBlock : textures.blueCrackedBlock,
      color: isRespawn ? 0xa3e635 : 0xffffff,
      emissive: isRespawn ? 0x4d7c0f : 0x1d4ed8,
      emissiveIntensity: 0.32,
      roughness: 0.22,
      transparent: true,
      opacity: 0.94,
    });
    const breakableMatAlt = mkMat({
      map: isRespawn ? textures.crackedBlock : textures.blueCrackedBlock,
      color: isRespawn ? 0x84cc16 : 0x93c5fd,
      emissive: isRespawn ? 0x3f6212 : 0x2563eb,
      emissiveIntensity: 0.34,
      roughness: 0.22,
      transparent: true,
      opacity: 0.92,
    });

    // Helper for chunky peach-orange horizontal connector cylinders (Block Dash Respawn!)
    const addConnectorBar = (
      minX: number,
      maxX: number,
      z: number,
      speed: number,
      phase: number,
      loopLen: number,
      barY = 0.95
    ) => {
      const span = maxX - minX;
      if (span <= 1.1) return;
      const cx = (minX + maxX) / 2;
      const bg = new THREE.Group();
      bg.position.set(cx, barY, z);
      const cyl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.54, 0.54, Math.max(0.5, span - 0.55), 14)),
        connectorBarMat
      );
      cyl.rotation.z = Math.PI / 2;
      cyl.castShadow = true;
      bg.add(cyl);
      for (const s of [-1, 1]) {
        const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 10)), connectorCapMat);
        rod.rotation.z = Math.PI / 2;
        rod.position.x = s * (span / 2 - 0.14);
        const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 12)), connectorCapMat);
        collar.rotation.z = Math.PI / 2;
        collar.position.x = s * (span / 2 - 0.32);
        bg.add(rod, collar);
      }
      group.add(bg);
      obstacles.push({
        mesh: bg,
        kind: 'wall',
        x: cx,
        y: barY,
        z,
        radius: 0,
        halfW: span / 2,
        halfH: 0.54,
        halfD: 0.58,
        speed,
        phase,
        range: 46,
        angle: 0,
        knockForce: 22,
        spiky: true,
        bumper: true,
        loopSpan: loopLen,
      });
    };

    const spikeBlockMat = mkMat({
      map: primaryCubeTex,
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.3,
    });
    const spikeMetalMat = mkMat({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.85,
    });
    const spikeBaseMat = mkMat({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.65,
    });
    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.72, 4));
    const spikeBaseGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.3, 0.09, 4));

    const createSpikeBlock = (w: number, h: number, d: number): THREE.Group => {
      const sg = new THREE.Group();
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), spikeBlockMat);
      body.castShadow = true;
      body.receiveShadow = true;
      sg.add(body);

      const addSpike = (
        px: number,
        py: number,
        pz: number,
        rx: number,
        ry: number,
        rz: number
      ) => {
        const holder = new THREE.Group();
        holder.position.set(px, py, pz);
        holder.rotation.set(rx, ry, rz);
        const base = new THREE.Mesh(spikeBaseGeo, spikeBaseMat);
        base.position.y = 0.03;
        const cone = new THREE.Mesh(spikeGeo, spikeMetalMat);
        cone.position.y = 0.38;
        holder.add(base, cone);
        sg.add(holder);
      };

      const cols = Math.max(2, Math.floor((w - 0.6) / 1.35));
      const xStep = cols > 1 ? (w - 1.2) / (cols - 1) : 0;
      const xStart = cols > 1 ? -(w - 1.2) / 2 : 0;

      for (let c = 0; c < cols; c++) {
        const sx = xStart + c * xStep;
        for (const sy of [-0.55, 0.55]) {
          addSpike(sx, sy, d / 2, Math.PI / 2, Math.PI / 4, 0);
          addSpike(sx, sy, -d / 2, -Math.PI / 2, Math.PI / 4, 0);
        }
        addSpike(sx, h / 2, 0, 0, Math.PI / 4, 0);
      }
      for (const s of [-1, 1]) {
        for (const sy of [-0.45, 0.45]) {
          addSpike(s * (w / 2), sy, 0, 0, 0, -s * (Math.PI / 2));
        }
      }
      return sg;
    };

    const addSpikeWall = (minX: number, maxX: number, z: number, speed: number, phase: number, loopLen: number) => {
      const rw = maxX - minX;
      if (rw <= 1.0) return;
      const cx = (minX + maxX) / 2;
      const spikeMesh = createSpikeBlock(rw, 2.7, 2.2);
      spikeMesh.position.set(cx, 1.15, z);
      group.add(spikeMesh);
      obstacles.push({
        mesh: spikeMesh,
        kind: 'wall',
        x: cx,
        y: 1.15,
        z,
        radius: 0,
        halfW: rw / 2 + 0.04,
        halfH: 1.35,
        halfD: 1.18,
        speed,
        phase,
        range: 46,
        angle: 0,
        knockForce: 22,
        spiky: true,
        loopSpan: loopLen,
      });
    };

    const addSolidWall = (
      minX: number,
      maxX: number,
      z: number,
      speed: number,
      phase: number,
      loopLen: number,
      mat: THREE.Material,
      h = 2.7,
      cy = 1.15
    ) => {
      const rw = maxX - minX;
      if (rw <= 1.0) return;
      const cx = (minX + maxX) / 2;
      const wg = new THREE.Group();
      wg.position.set(cx, cy, z);
      const block = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, h, 2.2)), mat);
      block.castShadow = true;
      block.receiveShadow = true;
      const snowTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw + 0.08, 0.22, 2.28)), xmasSnowMat);
      snowTop.position.y = h / 2 + 0.09;
      wg.add(block, snowTop);
      group.add(wg);
      obstacles.push({
        mesh: wg,
        kind: 'wall',
        x: cx,
        y: cy,
        z,
        radius: 0,
        halfW: rw / 2 + 0.04,
        halfH: h / 2,
        halfD: 1.18,
        speed,
        phase,
        range: 46,
        angle: 0,
        knockForce: 19,
        loopSpan: loopLen,
      });
    };

    const totalWaves = 25;
    const waveSpacing = 19;
    const loopSpan = totalWaves * waveSpacing;
    const initialWaveSpeed = isRespawn ? 8.0 : 8.6;

    for (let w = 0; w < totalWaves; w++) {
      const startZ = -18 - w * waveSpacing;
      // Keep every wave at the same base speed (ramped globally in update) so waves never bunch up or leave empty gaps
      const waveSpeed = initialWaveSpeed;

      const wm = mkMat({
        map: primaryCubeTex,
        color: wallColors[w % wallColors.length],
        roughness: 0.22,
        emissive: isRespawn ? 0x3f6212 : 0x1d4ed8,
        emissiveIntensity: 0.26 + w * 0.03,
      });

      // Formation selection based on wave index w (0 to 9)
      const formType = w % 8;

      if (formType === 0) {
        // 1. MURO CON ROMPIBLES: 1-block high wall with breakable blocks
        addSolidWall(-10.5, -2.5, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
        const brk1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 1.35, 2.18)), breakableMatPrimary);
        brk1.castShadow = true;
        brk1.position.set(0, 0.675, startZ);
        group.add(brk1);
        obstacles.push({
          mesh: brk1, kind: 'wall', x: 0, y: 0.675, z: startZ, radius: 0,
          halfW: 2.5, halfH: 0.675, halfD: 1.14, speed: waveSpeed, phase: w, range: 46, angle: 0,
          knockForce: 14, breakable: true, broken: false, loopSpan
        });
        addSolidWall(2.5, 10.5, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
      } else if (formType === 1) {
        // 2. ESCALERAS / HUECO CENTRAL: 1-block high wall with center opening
        addSolidWall(-10.5, -2.0, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
        addSolidWall(2.0, 10.5, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
      } else if (formType === 2) {
        // 3. MURO BAJO COMPLETO: 1-block high barrier across track
        addSolidWall(-10.5, 10.5, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
      } else if (formType === 3) {
        // 4. MURO CON PINCHOS: 1-block high wall with top spike hazard
        addSolidWall(-10.5, -3.5, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
        addSpikeWall(-3.5, 3.5, startZ, waveSpeed, w, loopSpan);
        addSolidWall(3.5, 10.5, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
      } else if (formType === 4) {
        // 5. COLUMNAS EN ZIG-ZAG: 1-block high walls staggered
        addSolidWall(-10.5, -2.5, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
        addSolidWall(-2.5, 2.5, startZ - 5.0, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
      } else if (formType === 5) {
        // 6. LABERINTO ROSA / ROMPIBLE: 1-block high wall with breakable center
        addSolidWall(-10.5, -2.2, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
        const mazeBrk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 1.35, 2.18)), breakableMatAlt);
        mazeBrk.castShadow = true;
        mazeBrk.position.set(0, 0.675, startZ);
        group.add(mazeBrk);
        obstacles.push({
          mesh: mazeBrk, kind: 'wall', x: 0, y: 0.675, z: startZ, radius: 0,
          halfW: 2.2, halfH: 0.675, halfD: 1.14, speed: waveSpeed, phase: w, range: 46, angle: 0,
          knockForce: 14, breakable: true, broken: false, loopSpan
        });
        addSolidWall(2.2, 10.5, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
      } else if (formType === 6) {
        // 7. MURO CON BLOQUES BOMBA: 1-block high wall with bomb block
        addSolidWall(-10.5, -3.0, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
        const bombMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 1.35, 2.2)), emitterMat);
        bombMesh.castShadow = true;
        bombMesh.position.set(0, 0.675, startZ);
        group.add(bombMesh);
        obstacles.push({
          mesh: bombMesh, kind: 'wall', x: 0, y: 0.675, z: startZ, radius: 0,
          halfW: 1.5, halfH: 0.675, halfD: 1.14, speed: waveSpeed, phase: w, range: 46, angle: 0,
          knockForce: 25, spiky: true, bumper: true, loopSpan
        });
        addSolidWall(3.0, 10.5, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
      } else {
        // 8. DOBLE MURO DESFASADO: Two successive 1-block high walls
        addSolidWall(-10.5, 10.5, startZ, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
        addSolidWall(-8.0, 8.0, startZ - 5.5, waveSpeed, w, loopSpan, wm, 1.35, 0.675);
      }
    }

    // Backdrop panorama cylinder: Synthwave city skyline (Respawn) vs Starry curved magenta rings (Classic)
    const skyWallMat = new THREE.MeshBasicMaterial({
      map: isRespawn ? textures.synthwaveSkyline : textures.arenaRingsSky,
      side: THREE.BackSide,
      fog: false,
    });
    mats.push(skyWallMat);
    const skyCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(86, 86, 72, 48, 1, true)), skyWallMat);
    skyCyl.position.set(0, 14, -8);
    group.add(skyCyl);

    // Glowing curved magenta concentric arena rings framing the sky
    const skyRingMat = mkMat({
      color: 0xf472b6,
      emissive: 0xd946ef,
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: isRespawn ? 0.28 : 0.45,
    });
    for (const ry of [6, 12, 18, 25]) {
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(48, 0.32, 6, 64)), skyRingMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      group.add(ring);
    }
  } else if (mapId === 'lavaland' || mapId === 'lavaland_respawn') {
    // Lava Land & Lava Land Respawn — Ice & Snow Christmas Edition
    isRace = false;
    skyTop = 0x1e1b4b;
    skyBottom = 0x38bdf8;
    fogColor = 0x3b2f63;
    ambientSky = 0xdbeafe;
    ambientGround = 0x7f1d1d;
    keyColor = 0xffedd5;
    arenaRadius = 16.5;
    killY = -4.6;
    lavaBaseY = -2.2;

    fillRingSpawns(5.2, 2.0);

    // Bubbling glowing lava ocean
    const lavaGeo = trackGeo(new THREE.PlaneGeometry(180, 180));
    const lavaMat = mkMat({ map: textures.lava, emissive: 0xea580c, emissiveIntensity: 0.95, roughness: 0.32 });
    lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
    lavaMesh.rotation.x = -Math.PI / 2;
    lavaMesh.position.y = lavaBaseY;
    group.add(lavaMesh);

    // Snow-capped volcanic spires + outer holiday snow ledges with Christmas trees & gift boxes
    const spireMat = mkMat({ color: 0x334155, roughness: 0.85 });
    for (let si = 0; si < 10; si++) {
      const sa = (si / 10) * Math.PI * 2;
      const dist = 25 + (si % 3) * 4;
      const sh = 9 + (si % 4) * 3.5;
      const sx = Math.cos(sa) * dist;
      const sz = Math.sin(sa) * dist;
      const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.2, sh, 6)), spireMat);
      spire.position.set(sx, sh * 0.32 - 3, sz);
      const spireSnow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.9, sh * 0.48, 6)), xmasSnowMat);
      spireSnow.position.set(sx, sh * 0.58 - 3, sz);
      group.add(spire, spireSnow);

      if (si % 2 === 0) {
        const islandX = Math.cos(sa) * 19.5;
        const islandZ = Math.sin(sa) * 19.5;
        const island = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 1.4, 2.6, 8)), xmasIceTrimMat);
        island.position.set(islandX, -1.0, islandZ);
        const islandCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.15, 2.15, 0.32, 8)), xmasSnowMat);
        islandCap.position.set(islandX, 0.38, islandZ);
        group.add(island, islandCap);
        addChristmasTree(islandX, 0.54, islandZ, 0.88);
        addGiftBox(islandX + 0.9, 0.54, islandZ + 0.5, 0xef4444, 0xfacc15, 0.8, sa);
      }
    }

    const hexSideMat = mkMat({ color: 0x38bdf8, roughness: 0.45, emissive: 0x0284c7, emissiveIntensity: 0.22 });
    const hexR = 2.64;
    const spacing = 4.75;
    const colGeo = trackGeo(new THREE.CylinderGeometry(hexR, hexR * 1.04, 6.4, 6));
    const rimGeo = trackGeo(new THREE.CylinderGeometry(hexR * 1.03, hexR * 1.03, 0.22, 6));
    const snowCollarGeo = trackGeo(new THREE.TorusGeometry(hexR * 0.96, 0.14, 6, 6));

    // Cohesive 19-block frosted hexagonal magma platform (rings 0..2)
    for (let q = -2; q <= 2; q++) {
      for (let r = -2; r <= 2; r++) {
        if (Math.abs(q + r) > 2) continue;
        const x = spacing * (q + r * 0.5);
        const z = spacing * (r * Math.sqrt(3) * 0.5);
        const upY = 1.45 + ((Math.abs(q * 3 + r * 5) % 3) * 0.14);

        const blockGroup = new THREE.Group();
        blockGroup.position.set(x, upY, z);

        const topMat = mkMat({ map: textures.lavaHexTop, roughness: 0.52, metalness: 0.1 });
        const rimMat = mkMat({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.65 });

        const col = new THREE.Mesh(colGeo, [hexSideMat, topMat, hexSideMat]);
        col.position.y = -3.2;
        col.receiveShadow = true;
        col.castShadow = true;
        blockGroup.add(col);

        const lavaRing = new THREE.Mesh(rimGeo, rimMat);
        lavaRing.position.y = -0.35;
        const snowCollar = new THREE.Mesh(snowCollarGeo, xmasSnowMat);
        snowCollar.rotation.x = Math.PI / 2;
        snowCollar.position.y = -0.02;
        blockGroup.add(lavaRing, snowCollar);

        group.add(blockGroup);
        platforms.push({
          x,
          y: upY,
          z,
          w: hexR * 1.85,
          h: 6.4,
          d: hexR * 1.85,
          shape: 'disc',
          lavaBlock: {
            group: blockGroup,
            topMat,
            rimMat,
            origX: x,
            origZ: z,
            upY,
            downY: -4.0,
            state: 'up',
            timer: 0,
            duration: 1.15,
          },
        });
      }
    }
  } else if (mapId === 'tilefall') {
    // Tile Fall — Snowy Christmas Winter Edition
    skyTop = 0x1d4ed8;
    skyBottom = 0xe0f2fe;
    fogColor = 0xbae6fd;
    ambientSky = 0xf0f9ff;
    fillRaceSpawns(2, 0);
    finishZ = -88;

    const snowDeckMat = mkMat({ color: 0xf8fafc, roughness: 0.8 });
    const iceCurbMat = mkMat({ color: 0x38bdf8, roughness: 0.35 });
    addPlat(0, 0, 3, 20, 2.4, 14, snowDeckMat);
    const startCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20.4, 0.8, 14.4)), iceCurbMat);
    startCurb.position.set(0, -1.5, 3);
    group.add(startCurb);
    addChristmasTree(-8.4, 0, 8.2, 0.95);
    addChristmasTree(8.4, 0, 8.2, 0.95);
    addSnowman(-8.2, 0, -2.5, 0.55, 0.85);
    addGiftBox(8.2, 0, -2.5, 0xef4444, 0xfacc15, 0.95, 0.25);

    // Grid of 5 columns x 14 rows: frosty icy-white & Christmas pine-green glossy tiles (fake ones flash RED when stepped on!)
    const safeCols = [2, 2, 1, 1, 2, 3, 3, 2, 1, 0, 1, 2, 3, 2];
    for (let row = 0; row < 14; row++) {
      for (let col = 0; col < 5; col++) {
        const isSafe =
          col === safeCols[row] ||
          (row > 0 && col === safeCols[row - 1]) ||
          (col + row) % 4 === 0;
        const baseColor = (col + row) % 2 === 0 ? 0xe0f2fe : 0x22c55e;
        const tMat = mkMat({ color: baseColor, roughness: 0.24, metalness: 0.06 });
        const x = (col - 2) * 3.45;
        const z = -7 - row * 5.2;
        const m = addPlat(x, 0, z, 3.2, 0.72, 4.9, tMat);
        const platRef = platforms[platforms.length - 1];
        if (!isSafe) {
          platRef.fallingTile = {
            fake: true,
            triggered: false,
            timer: 0,
            fallen: false,
            mesh: m,
            origY: m.position.y,
            turnRedOnTrigger: true,
            origColor: baseColor,
          };
        }
      }
    }

    addPlat(0, 0, -87, 18, 2.2, 16, snowDeckMat);
    addFinishGate(group, -88, 0, 17, textures.checker, mats, geos, textures.candyStripe);
    addChristmasTree(-7.4, 0, -92.5, 1.1);
    addChristmasTree(7.4, 0, -92.5, 1.1);
    addGiftBox(-6.6, 0, -82, 0xef4444, 0xf8fafc, 0.9, 0.2);
    addSnowman(7.2, 0, -82, -0.5, 0.85);
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const cx = side * 22;
      const cy = 3 + (i % 3) * 4;
      const cz = -i * 12;
      addDecorCloud(group, cx, cy, cz, 1.3, cloudMat);
      if (i % 2 === 0) addChristmasTree(cx, cy + 1.0, cz, 0.95);
    }
  } else if (mapId === 'honeydrop' || mapId === 'honeydrop_respawn') {
    // Honey Drop & Honey Drop Respawn — Snowy Christmas Honeycomb Edition
    isRace = false;
    const isHoneyRespawn = mapId === 'honeydrop_respawn';
    skyTop = isHoneyRespawn ? 0x0f172a : 0x1d4ed8;
    skyBottom = 0xe0f2fe;
    fogColor = 0xbae6fd;
    ambientSky = 0xf0f9ff;
    ambientGround = 0x3b82f6;
    arenaRadius = 15;
    killY = -17;

    fillRingSpawns(6.8, 5.2);

    // Frosted icy snow floor below
    const snowVoid = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(95, 48)),
      mkMat({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.22, roughness: 0.65 })
    );
    snowVoid.rotation.x = -Math.PI / 2;
    snowVoid.position.y = -15;
    group.add(snowVoid);

    // Distant snowy ice cliff rim + thick snow top
    const cliffRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(48, 52, 18, 24, 1, true)),
      mkMat({ color: 0x64748b, roughness: 0.85, side: THREE.BackSide })
    );
    cliffRing.position.y = -8;
    const cliffSnowRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(48, 1.6, 8, 32)),
      xmasSnowMat
    );
    cliffSnowRim.rotation.x = Math.PI / 2;
    cliffSnowRim.position.y = 1.0;
    group.add(cliffRing, cliffSnowRim);

    // Central giant trunk turned into a colossal snow-topped Christmas Tree!
    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.95, 1.45, 28, 12)),
      xmasTrunkMat
    );
    trunk.position.set(0, -1, 0);
    trunk.castShadow = true;
    group.add(trunk);
    addChristmasTree(0, 8.8, 0, 2.35);

    // Perimeter snowy holiday islands holding snowmen & gift boxes
    for (let pi = 0; pi < 6; pi++) {
      const pa = (pi / 6) * Math.PI * 2;
      const px = Math.cos(pa) * 18.5;
      const pz = Math.sin(pa) * 18.5;
      const isl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 1.4, 2.2, 8)), xmasIceTrimMat);
      isl.position.set(px, 3.6, pz);
      const islCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.25, 2.25, 0.32, 8)), xmasSnowMat);
      islCap.position.set(px, 4.82, pz);
      group.add(isl, islCap);
      if (pi % 2 === 0) {
        addChristmasTree(px, 4.98, pz, 0.9);
      } else {
        addSnowman(px, 4.98, pz, -pa - Math.PI / 2, 0.8);
        addGiftBox(px + 0.8, 4.98, pz + 0.4, 0xef4444, 0xfacc15, 0.75, pa);
      }
    }

    const layers = [
      { y: 5.0, topColor: 0xe0f2fe, rimColor: 0x38bdf8 },
      { y: -1.0, topColor: 0x22c55e, rimColor: 0x15803d },
      { y: -7.0, topColor: 0xef4444, rimColor: 0xfacc15 },
    ];
    for (const layer of layers) {
      const baseTopMat = mkMat({ color: layer.topColor, roughness: 0.28 });
      const rimMat = mkMat({ color: layer.rimColor, roughness: 0.35 });
      for (let gx = -3; gx <= 3; gx++) {
        for (let gz = -3; gz <= 3; gz++) {
          const x = gx * 3.15 + (gz % 2 !== 0 ? 1.55 : 0);
          const z = gz * 2.8;
          const dist = Math.hypot(x, z);
          if (dist > 12.2 || dist < 1.8) continue;
          const hexGroup = new THREE.Group();
          hexGroup.position.set(x, layer.y - 0.34, z);
          const hexGeo = trackGeo(new THREE.CylinderGeometry(1.66, 1.66, 0.36, 6));
          const hexMat = baseTopMat.clone();
          mats.push(hexMat);
          const topMesh = new THREE.Mesh(hexGeo, hexMat);
          topMesh.position.y = 0.16;
          topMesh.receiveShadow = true;
          const rimMesh = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(1.7, 1.64, 0.36, 6)),
            rimMat
          );
          rimMesh.position.y = -0.18;
          hexGroup.add(topMesh, rimMesh);
          group.add(hexGroup);
          platforms.push({
            x,
            y: layer.y,
            z,
            w: 3.0,
            h: 0.72,
            d: 3.0,
            fallingTile: {
              fake: false,
              triggered: false,
              timer: 0,
              fallen: false,
              mesh: topMesh,
              origY: layer.y - 0.34,
              origColor: layer.topColor,
              regenAfter: undefined,
              regenTimer: 0,
            },
          });
        }
      }
    }
  } else if (mapId === 'superslide') {
    // Super Slide — Snowy Christmas Winter Wonderland Edition (snow-covered start & shoreline, icy water, Christmas pines & candy rails!)
    const isSushi = themeOverride === 'sushi';
    skyTop = isSushi ? 0x0f766e : 0x0369a1;
    skyBottom = 0xe0f2fe;
    fogColor = 0xbae6fd;
    fogNear = 70;
    fogFar = 235;
    ambientSky = 0xf0f9ff;
    ambientGround = 0x38bdf8;
    killY = -6.5;
    fillRaceSpawns(1.5, 1.18);
    finishZ = -132;

    // Frosted icy Arctic caustic water plane
    const sea = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(340, 340)),
      mkMat({
        map: textures.waterCaustics,
        color: isSushi ? 0x5eead4 : 0x7dd3fc,
        roughness: 0.14,
        metalness: 0.1,
        emissive: 0x0284c7,
        emissiveIntensity: 0.18,
      })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, 0.0, -55);
    group.add(sea);

    // Snow-capped winter hills & frosty ridges wrapping the horizon
    const rockMat = mkMat({ color: 0x475569, roughness: 0.88 });
    const rockDarkMat = mkMat({ color: 0x334155, roughness: 0.92 });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const dist = 112 + (i % 3) * 10;
      const bx = Math.cos(a) * dist;
      const bz = -48 + Math.sin(a) * dist;
      const w = 26 + (i % 4) * 8;
      const h = 5 + (i % 4) * 3.2;
      const rock = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w, h, 14)),
        i % 2 === 0 ? rockMat : rockDarkMat
      );
      rock.position.set(bx, h * 0.42 - 0.5, bz);
      rock.rotation.y = -a + Math.PI / 2;
      group.add(rock);

      const snowDrift = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 1.2, 1.8, 15.2)), xmasSnowMat);
      snowDrift.position.set(bx, h * 0.84 - 0.2, bz);
      snowDrift.rotation.y = -a + Math.PI / 2;
      group.add(snowDrift);
    }

    // Fluffy winter horizon clouds
    for (let ci = 0; ci < 12; ci++) {
      const cx = -90 + ci * 17;
      const cz = -92 - (ci % 3) * 18;
      addDecorCloud(group, cx, 13 + (ci % 3) * 4.5, cz, 2.2 + (ci % 2) * 0.8, cloudMat);
    }

    // Shared snowy Christmas Super Slide materials
    const padSnowMat = mkMat({
      color: 0xf8fafc,
      roughness: 0.72,
      metalness: 0.04,
      emissive: 0xdbeafe,
      emissiveIntensity: 0.08,
    });
    const frostTrimMat = mkMat({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.14,
      roughness: 0.24,
    });
    const pillarBadgeMat = mkMat({
      map: textures.slideLogoBadge,
      roughness: 0.25,
      metalness: 0.06,
      transparent: true,
    });
    const hammerRedMat = mkMat({ color: 0xf43f5e, roughness: 0.26, emissive: 0xbe123c, emissiveIntensity: 0.18 });
    const hammerCapMat = mkMat({ color: 0xfef08a, roughness: 0.3 });
    const strapOrangeMat = mkMat({ color: 0xef4444, roughness: 0.34 });
    const jointYellowMat = mkMat({ color: 0xfacc15, roughness: 0.28 });
    const slideBlueMat = mkMat({ color: 0x2563eb, roughness: 0.22, metalness: 0.08 });
    const slideWhiteMat = mkMat({ color: 0xf8fafc, roughness: 0.45, metalness: 0.05 });
    const slideMat = mkMat({
      map: isSushi ? textures.sushiMat : textures.waterSlide,
      color: 0xe0f2fe,
      roughness: 0.14,
      metalness: 0.08,
    });
    const railRedMat = mkMat({ color: 0xef4444, roughness: 0.3 });

    // 1. Crisp snowy starting platform with icy-blue rounded border trim
    const startW = 14.4;
    const startD = 15.0;
    const startZ = 2.5;
    addPlat(0, 1.15, startZ, startW, 1.4, startD, padSnowMat, { friction: 0.92 });
    const borderR = 0.78;
    const addBorderTube = (x: number, y: number, z: number, len: number, rotZ = 0, rotX = 0) => {
      const m = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(borderR, borderR, len, 14)), frostTrimMat);
      m.position.set(x, y, z);
      m.rotation.z = rotZ;
      m.rotation.x = rotX;
      m.castShadow = true;
      group.add(m);
    };
    addBorderTube(0, 0.72, startZ + startD / 2, startW, Math.PI / 2, 0);
    addBorderTube(0, 0.72, startZ - startD / 2, startW, Math.PI / 2, 0);
    addBorderTube(-startW / 2, 0.72, startZ, startD, 0, Math.PI / 2);
    addBorderTube(startW / 2, 0.72, startZ, startD, 0, Math.PI / 2);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(borderR, 12, 12)), frostTrimMat);
        corner.position.set(sx * (startW / 2), 0.72, startZ + sz * (startD / 2));
        group.add(corner);
      }
    }
    // Snowman & wrapped gifts on the start pad corners
    addSnowman(-5.8, 1.15, 7.6, 0.5, 0.78);
    addGiftBox(5.8, 1.15, 7.6, 0xef4444, 0xfacc15, 0.9, -0.3);
    addGiftBox(4.7, 1.15, 8.2, 0x16a34a, 0xf8fafc, 0.7, 0.4);

    // 2. Left & right snowy-capped frosted pillars with circular logo emblems
    const addLogoPillar = (px: number, pz: number, scale = 1) => {
      const pg = new THREE.Group();
      pg.position.set(px, 0, pz);
      pg.scale.setScalar(scale);

      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.75, 5.8, 4)), frostTrimMat);
      base.rotation.y = Math.PI / 4;
      base.scale.set(1.05, 1, 0.75);
      base.position.y = 2.8;
      base.castShadow = true;
      pg.add(base);

      const topCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.9, 0.75, 16)), xmasSnowMat);
      topCap.scale.set(1.2, 1, 0.85);
      topCap.position.y = 5.78;
      pg.add(topCap);

      const badge = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.42, 28)), pillarBadgeMat);
      badge.position.set(0, 3.6, 1.62);
      pg.add(badge);
      group.add(pg);
    };
    addLogoPillar(-8.2, -4.6, 1.0);
    addLogoPillar(8.2, -4.6, 1.0);
    addLogoPillar(-4.4, -27.5, 0.62);
    addLogoPillar(4.4, -27.5, 0.62);

    // 3. Curved candy-cane / frosted arch poles holding swinging red pendulum hammers
    const addSideHammerArch = (side: -1 | 1, anchorZ: number, phaseOffset: number) => {
      const archX = side * 9.8;
      const pivotX = side * 7.0;
      const pivotY = 8.4;

      const vPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 7.6, 10)), xmasCandyMat);
      vPole.position.set(archX, 3.8, anchorZ);
      const elbow = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.4, 0.24, 8, 16, Math.PI / 2)), xmasCandyMat);
      elbow.position.set(archX - side * 1.4, 7.6, anchorZ);
      elbow.rotation.z = side === -1 ? Math.PI / 2 : 0;
      const hArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 1.5, 10)), xmasCandyMat);
      hArm.rotation.z = Math.PI / 2;
      hArm.position.set(archX - side * 2.1, 8.95, anchorZ);
      const joint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.56, 12, 12)), jointYellowMat);
      joint.position.set(pivotX, pivotY, anchorZ);
      group.add(vPole, elbow, hArm, joint);

      const pivot = new THREE.Group();
      pivot.position.set(pivotX, pivotY, anchorZ);
      const strapLen = 4.6;
      const strap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, strapLen, 8)), strapOrangeMat);
      strap.position.y = -strapLen / 2;
      const head = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 2.55, 16)), hammerRedMat);
      head.rotation.z = Math.PI / 2;
      head.position.y = -strapLen;
      head.castShadow = true;
      for (const s of [-1, 1]) {
        const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 16)), hammerCapMat);
        cap.rotation.z = Math.PI / 2;
        cap.position.set(s * 1.25, -strapLen, 0);
        pivot.add(cap);
      }
      pivot.add(strap, head);
      pivot.rotation.z = side * 0.22;
      group.add(pivot);

      sidePendulums.push({ pivot, speed: 1.85, phase: phaseOffset, amp: 0.36 });
    };
    addSideHammerArch(-1, -10.5, 0);
    addSideHammerArch(1, -10.5, Math.PI * 0.5);
    addSideHammerArch(-1, -21.0, Math.PI);
    addSideHammerArch(1, -21.0, Math.PI * 1.5);

    // 4. Snowy-rimmed icy slide pool leading into the giant slide funnel
    const poolFloorW = 14.0;
    const poolFloorD = 16.5;
    const poolZ = -13.2;
    addPlat(0, 0.92, poolZ, poolFloorW, 1.1, poolFloorD, slideMat, { friction: 0.18, boostZ: -12.0 });
    for (const sx of [-1, 1]) {
      const curbTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.42, poolFloorD + 0.8)), slideWhiteMat);
      curbTop.position.set(sx * (poolFloorW / 2 + 0.4), 1.08, poolZ);
      const curbBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.6, poolFloorD + 1.0)), frostTrimMat);
      curbBot.position.set(sx * (poolFloorW / 2 + 0.4), 0.58, poolZ);
      group.add(curbTop, curbBot);
    }
    const frontPoolRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(poolFloorW + 2.0, 0.42, 1.1)), slideWhiteMat);
    frontPoolRim.position.set(0, 1.08, poolZ - poolFloorD / 2);
    const frontPoolRimBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(poolFloorW + 2.2, 0.6, 1.3)), frostTrimMat);
    frontPoolRimBot.position.set(0, 0.58, poolZ - poolFloorD / 2);
    group.add(frontPoolRim, frontPoolRimBot);

    // 5. Giant vertical CHRISTMAS RED/WHITE & BLUE frosted slide funnel landmark
    const funnelGroup = new THREE.Group();
    funnelGroup.position.set(0, 0.8, -29.5);
    const funnelCup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.4, 2.35, 3.0, 22, 1, true)),
      railRedMat
    );
    funnelCup.position.y = 14.2;
    const funnelRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.4, 0.46, 12, 28)), slideWhiteMat);
    funnelRim.rotation.x = Math.PI / 2;
    funnelRim.position.y = 15.65;
    const chuteBlue = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.55, 2.55, 11.5, 20)), slideBlueMat);
    chuteBlue.position.set(0, 7.6, -1.2);
    const chuteCurve = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.5, 1.65, 14, 24, Math.PI * 0.55)), railRedMat);
    chuteCurve.position.set(1.8, 3.4, -1.0);
    chuteCurve.rotation.y = Math.PI * 0.5;
    const chuteBlueCurve = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.5, 1.4, 12, 24, Math.PI * 0.45)), slideWhiteMat);
    chuteBlueCurve.position.set(1.6, 8.8, -0.6);
    chuteBlueCurve.rotation.y = Math.PI * 0.42;
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.82, 13.8, 12)), slideWhiteMat);
      leg.position.set(sx * 2.35, 6.8, 0.6);
      funnelGroup.add(leg);
    }
    funnelGroup.add(funnelCup, funnelRim, chuteBlue, chuteCurve, chuteBlueCurve);
    group.add(funnelGroup);

    // 6. Snow-blanketed Christmas Pine Trees on floating icebergs framing the entire Super Slide
    const xmasPines = [
      { x: -8.6, z: -28.0, s: 1.55 },
      { x: 9.2, z: -33.5, s: 1.35 },
      { x: -18.5, z: -48.0, s: 1.45 },
      { x: 19.0, z: -58.0, s: 1.55 },
      { x: -19.5, z: -88.0, s: 1.5 },
      { x: 18.5, z: -96.0, s: 1.45 },
    ];
    for (const xp of xmasPines) {
      const floe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 2.5, 0.7, 10)), xmasSnowMat);
      floe.position.set(xp.x, 0.15, xp.z);
      group.add(floe);
      addChristmasTree(xp.x, 0.5, xp.z, xp.s);
    }

    const addSlideChute = (x: number, y: number, z: number, w: number, d: number, idx: number) => {
      addPlat(x, y, z, w, 1.6, d, slideMat, { friction: 0.14, boostZ: -14.5 });
      const segs = 3;
      const sd = d / segs;
      for (let si = 0; si < segs; si++) {
        const sz = z - d / 2 + sd * (si + 0.5);
        const rMat = (idx + si) % 2 === 0 ? slideWhiteMat : railRedMat;
        for (const s of [-1, 1]) {
          const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.15, sd + 0.1)), rMat);
          wall.position.set(x + s * (w / 2 + 0.45), y + 0.55, sz);
          wall.castShadow = true;
          group.add(wall);
        }
      }
      for (const s of [-1, 1]) {
        obstacles.push({
          mesh: group,
          kind: 'wall',
          x: x + s * (w / 2 + 0.45),
          y: y + 0.55,
          z,
          radius: 1,
          halfW: 0.58,
          halfH: 0.58,
          halfD: d / 2,
          speed: 0,
          phase: 0,
          range: 0,
          angle: 0,
          knockForce: 0,
        });
      }
    };

    // Continuing icy chutes & triple circular snowy splash pools
    addSlideChute(0, 0.9, -30.5, 14, 19, 1);
    addPlat(0, 0.96, -29, 4.2, 0.14, 8, arrowMat, { friction: 0.12, boostZ: -25 });

    const poolCenters = [
      { x: 0, z: -47, y: 0.85, r: 7.5 },
      { x: -5.4, z: -60, y: 0.8, r: 7.4 },
      { x: 5.4, z: -60, y: 0.8, r: 7.4 },
    ];
    for (const pc of poolCenters) {
      addDiscPlat(pc.x, pc.y, pc.z, pc.r, 1.4, slideMat, { friction: 0.17, boostZ: -11.5 });
      const ring = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(pc.r, 0.72, 10, 32)),
        pc.x < 0 ? railRedMat : slideWhiteMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(pc.x, pc.y + 0.35, pc.z);
      group.add(ring);
    }
    const snowOrnament = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.75, 16, 14)),
      xmasRedMat
    );
    snowOrnament.position.set(0, 2.0, -57);
    group.add(snowOrnament);

    addSlideChute(0, 0.78, -84, 15, 32, 2);
    addPlat(0, 0.85, -86, 4.2, 0.14, 9, arrowMat, { friction: 0.12, boostZ: -25 });
    addSlideChute(0, 0.72, -112, 15, 24, 3);
    addPlat(0, 0.82, -132, 18, 1.6, 18, xmasSnowMat);
    addFinishGate(group, -132, 0.82, 17, textures.checker, mats, geos, textures.candyStripe);
    addChristmasTree(-6.9, 0.82, -136.5, 1.15);
    addChristmasTree(6.9, 0.82, -136.5, 1.15);
    addSnowman(-6.5, 0.82, -126, 0.45, 0.85);
    addGiftBox(6.5, 0.82, -126, 0xef4444, 0xfacc15, 1.0, -0.35);

    // Floating bumpers on the lower chutes
    const buoySpecs = [
      { z: -47, y: 0.85 },
      { z: -86, y: 0.78 },
    ];
    for (let i = 0; i < buoySpecs.length; i++) {
      const { z, y } = buoySpecs[i];
      const bumper = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.35, 1.35, 2.5, 16)),
        isSushi ? mkMat({ color: 0xf97316, roughness: 0.35 }) : hazMat
      );
      bumper.position.set(0, y + 1.25, z);
      group.add(bumper);
      obstacles.push({
        mesh: bumper,
        kind: 'slider',
        x: 0,
        y: y + 1.25,
        z,
        radius: 1.5,
        halfW: 1.45,
        halfH: 1.25,
        halfD: 1.45,
        speed: 2.1 + i * 0.3,
        phase: i * 1.5,
        range: 4.0,
        angle: 0,
        knockForce: 15,
      });
    }
  } else if (mapId === 'lasertracer' || mapId === 'lasertracer_respawn') {
    // Laser Tracer & Laser Tracer Respawn — Snowy Christmas Edition
    isRace = false;
    const isRespawn = mapId === 'lasertracer_respawn';
    skyTop = isRespawn ? 0x0f172a : 0x1e1b4b;
    skyBottom = isRespawn ? 0x38bdf8 : 0x7dd3fc;
    fogColor = isRespawn ? 0x1e3a8a : 0x1e40af;
    ambientSky = 0xe0f2fe;
    ambientGround = 0x1e293b;
    arenaRadius = 14.0;
    killY = -6.0;

    fillRingSpawns(7.0, 0.2);

    const steelMat = mkMat({
      map: textures.laserSteelFloor,
      color: isRespawn ? 0xdbeafe : 0xe0f2fe,
      roughness: 0.32,
      metalness: 0.42,
    });
    const hazardRingMat = mkMat({
      map: textures.laserHazardRing,
      roughness: 0.4,
      metalness: 0.15,
    });
    addDiscPlat(0, 0, 0, 14.2, 2.2, hazardRingMat);
    const steelCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(12.2, 12.2, 2.24, 36)), steelMat);
    steelCap.position.y = -1.1;
    steelCap.receiveShadow = true;
    group.add(steelCap);

    // Crisp snowy frost ring hugging the outer edge of the deck
    const deckFrostRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(13.85, 0.26, 8, 40)), xmasSnowMat);
    deckFrostRim.rotation.x = Math.PI / 2;
    deckFrostRim.position.y = 0.02;
    group.add(deckFrostRim);

    // Icy winter glowing moat surrounding the deck
    const winterMoat = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(13.5, 22.5, 48)),
      mkMat({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.72, roughness: 0.22 })
    );
    winterMoat.rotation.x = -Math.PI / 2;
    winterMoat.position.y = -3.4;
    group.add(winterMoat);

    // Snow-topped outer arena wall + Christmas trees, snowmen & gift stacks around the perimeter!
    const outerWallMat = mkMat({ color: isRespawn ? 0x1d4ed8 : 0x4338ca, roughness: 0.45, metalness: 0.2 });
    const outerWall = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(20.5, 21.5, 6.2, 40, 1, true)),
      outerWallMat
    );
    outerWall.position.y = -0.8;
    group.add(outerWall);
    const rimCap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(20.5, 0.9, 8, 40)), xmasSnowMat);
    rimCap.rotation.x = Math.PI / 2;
    rimCap.position.y = 2.25;
    group.add(rimCap);

    const colMat = mkMat({ map: textures.laserHazardRing, roughness: 0.45 });
    const turretRedMat = mkMat({ color: 0xff2244, emissive: 0xff0033, emissiveIntensity: 1.8 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const cx = Math.cos(a) * 20.6;
      const cz = Math.sin(a) * 20.6;
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 7.5, 1.7)), colMat);
      col.position.set(cx, 0.8, cz);
      col.rotation.y = -a;
      const colSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.36, 1.86)), xmasSnowMat);
      colSnow.position.set(cx, 4.68, cz);
      colSnow.rotation.y = -a;
      group.add(col, colSnow);

      const emitter = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 10)), turretRedMat);
      emitter.position.set(Math.cos(a) * 19.3, 1.8, Math.sin(a) * 19.3);
      group.add(emitter);

      // Christmas trees & snowmen sitting atop the snowy outer rim between columns
      const decAngle = a + Math.PI / 8;
      const dx = Math.cos(decAngle) * 20.5;
      const dz = Math.sin(decAngle) * 20.5;
      if (i % 2 === 0) {
        addChristmasTree(dx, 2.75, dz, 1.0);
        addGiftBox(dx + 1.1, 2.75, dz + 0.6, 0xef4444, 0xfacc15, 0.85, decAngle);
      } else {
        addSnowman(dx, 2.75, dz, -decAngle - Math.PI / 2, 0.9);
      }
    }

    const lGlowMat = mkMat({ color: 0xff2e63, emissive: 0xff1e56, emissiveIntensity: 1.9, roughness: 0.1 });
    const lCoreMat = mkMat({ color: 0xffffff, emissive: 0xffc0cb, emissiveIntensity: 2.3 });
    const laserConfigs = [
      { activateAt: 0, speed: 0.72, phase: 0, y: 0.68 },
      { activateAt: 9, speed: -0.82, phase: Math.PI * 0.5, y: 0.68 },
      { activateAt: 18, speed: 0.96, phase: Math.PI * 0.25, y: 0.72 },
      { activateAt: 28, speed: -1.1, phase: Math.PI * 0.75, y: 0.65 },
      { activateAt: 38, speed: 1.24, phase: Math.PI * 0.14, y: 0.70 },
      { activateAt: 48, speed: -1.35, phase: Math.PI * 0.62, y: 0.66 },
    ];
    for (const cfg of laserConfigs) {
      const piv = new THREE.Group();
      piv.position.set(0, cfg.y, 0);
      piv.visible = cfg.activateAt === 0;
      const beam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 28.0, 10)), lGlowMat);
      beam.rotation.z = Math.PI / 2;
      const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 28.0, 8)), lCoreMat);
      core.rotation.z = Math.PI / 2;
      piv.add(beam, core);
      piv.rotation.y = cfg.phase;
      group.add(piv);
      obstacles.push({
        mesh: piv,
        kind: 'laser',
        x: 0,
        y: cfg.y,
        z: 0,
        radius: 13.8,
        halfW: 13.8,
        halfH: 0.34,
        halfD: 0.36,
        speed: cfg.speed,
        phase: cfg.phase,
        range: 0,
        angle: cfg.phase,
        knockForce: 19,
        activateAt: cfg.activateAt,
        active: cfg.activateAt === 0,
      });
    }
  } else if (
    mapId === 'midnight_arena_2027' ||
    mapId === 'firework_dash_2027' ||
    mapId === 'starlight_tiles_2027'
  ) {
    // Shared festive New Year 2027 materials & props
    const nyGoldMat = mkMat({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.72,
    });
    const nyDeckMat = mkMat({
      color: 0x1e1b4b,
      roughness: 0.3,
      metalness: 0.35,
      emissive: 0x312e81,
      emissiveIntensity: 0.28,
    });
    const nyPurpleDeckMat = mkMat({
      color: 0x3b0764,
      roughness: 0.28,
      metalness: 0.38,
      emissive: 0x581c87,
      emissiveIntensity: 0.32,
    });
    const nyCyanMat = mkMat({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.95,
      roughness: 0.16,
      metalness: 0.3,
    });
    const nyPinkMat = mkMat({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.95,
      roughness: 0.16,
      metalness: 0.3,
    });
    const nyBounceMat = mkMat({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.45,
    });

    const create2027BannerTexture = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 192;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, c.width, c.height);
      const bg = ctx.createLinearGradient(0, 0, 512, 192);
      bg.addColorStop(0, 'rgba(30,27,75,0.92)');
      bg.addColorStop(0.5, 'rgba(88,28,135,0.92)');
      bg.addColorStop(1, 'rgba(30,27,75,0.92)');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(12, 12, 488, 168, 28);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 26px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('✨ FELIZ AÑO NUEVO ✨', 256, 48);

      const g = ctx.createLinearGradient(0, 74, 0, 162);
      g.addColorStop(0, '#fef9c3');
      g.addColorStop(0.5, '#facc15');
      g.addColorStop(1, '#d97706');
      ctx.font = '900 92px Fredoka, Nunito, sans-serif';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#451a03';
      ctx.strokeText('2027', 256, 122);
      ctx.fillStyle = g;
      ctx.fillText('2027', 256, 122);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const nyBannerTex = create2027BannerTexture();
    texs.push(nyBannerTex);
    const nyBannerMat = new THREE.MeshBasicMaterial({
      map: nyBannerTex,
      transparent: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    mats.push(nyBannerMat);

    const add2027Arch = (z: number, y: number, width: number, height: number) => {
      const colH = height;
      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.48, 0.58, colH, 12)),
          nyGoldMat
        );
        pillar.position.set(side * (width / 2), y + colH / 2, z);
        pillar.castShadow = true;
        group.add(pillar);

        const cap = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.68, 12, 12)),
          side === -1 ? nyCyanMat : nyPinkMat
        );
        cap.position.set(side * (width / 2), y + colH + 0.45, z);
        group.add(cap);
      }
      const beam = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width + 1.4, 0.65, 0.65)),
        nyGoldMat
      );
      beam.position.set(0, y + colH, z);
      group.add(beam);

      const banner = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(Math.min(11.5, width * 0.72), 4.0)),
        nyBannerMat
      );
      banner.position.set(0, y + colH + 2.35, z);
      group.add(banner);
    };

    const addFireworkTower = (x: number, y: number, z: number, h: number, orbMat: THREE.Material) => {
      const base = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.8, 1.05, h, 10)),
        nyDeckMat
      );
      base.position.set(x, y + h / 2, z);
      const trim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.92, 0.14, 8, 20)),
        nyGoldMat
      );
      trim.rotation.x = Math.PI / 2;
      trim.position.set(x, y + h - 0.1, z);
      const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.75, 1)), orbMat);
      orb.position.set(x, y + h + 0.9, z);
      group.add(base, trim, orb);
    };

    skyTop = 0x050824;
    skyBottom = 0x3b1d6a;
    fogColor = 0x16123f;
    fogNear = 48;
    fogFar = 190;
    ambientSky = 0xc7d2fe;
    ambientGround = 0x1e1b4b;

    if (mapId === 'midnight_arena_2027') {
      // Map 1: Arena Medianoche 2027 — Circular rooftop clock survival arena
      isRace = false;
      arenaRadius = 14.0;
      killY = -6.0;
      fillRingSpawns(8.2, 0.2);

      // Outer golden rim & midnight clock deck
      addDiscPlat(0, 0, 0, 14.2, 2.2, nyGoldMat);
      const innerDeck = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(12.9, 12.9, 2.26, 48)),
        nyDeckMat
      );
      innerDeck.position.y = -1.1;
      innerDeck.receiveShadow = true;
      group.add(innerDeck);

      // Glowing concentric clock rings on deck
      for (const [r, mat] of [
        [13.9, nyGoldMat],
        [9.5, nyCyanMat],
        [5.0, nyPinkMat],
      ] as const) {
        const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 0.18, 8, 56)), mat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.04;
        group.add(ring);
      }

      // 12 golden clock-hour ticks around the arena edge
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const tick = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(i % 3 === 0 ? 0.55 : 0.3, 0.12, i % 3 === 0 ? 2.1 : 1.2)),
          i % 3 === 0 ? nyGoldMat : nyCyanMat
        );
        tick.position.set(Math.sin(a) * 11.4, 0.05, Math.cos(a) * 11.4);
        tick.rotation.y = a;
        group.add(tick);
      }

      // Floating glowing moat underneath
      const glowMoat = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(13.5, 24.5, 48)),
        mkMat({ color: 0x4c1d95, emissive: 0x7e22ce, emissiveIntensity: 0.55, roughness: 0.25 })
      );
      glowMoat.rotation.x = -Math.PI / 2;
      glowMoat.position.y = -3.4;
      group.add(glowMoat);

      // Center pedestal hub
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 2.0, 2.8, 16)), nyGoldMat);
      hub.position.set(0, 1.35, 0);
      group.add(hub);
      const hubOrb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.95, 0)), nyCyanMat);
      hubOrb.position.set(0, 3.35, 0);
      group.add(hubOrb);

      // 8 perimeter firework towers + giant 2027 arch backdrop
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        addFireworkTower(
          Math.cos(a) * 18.6,
          -2.4,
          Math.sin(a) * 18.6,
          6.8 + (i % 2) * 1.4,
          i % 3 === 0 ? nyGoldMat : i % 3 === 1 ? nyCyanMat : nyPinkMat
        );
      }
      add2027Arch(-18.5, -1.2, 16.5, 8.2);

      // Rotating golden sweeper bar + 3 staggered midnight neon lasers
      const swPiv = new THREE.Group();
      swPiv.position.set(0, 0.92, 0);
      const swBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 24.8, 12)), nyGoldMat);
      swBar.rotation.z = Math.PI / 2;
      swBar.castShadow = true;
      swPiv.add(swBar);
      for (const side of [-1, 1]) {
        const endCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55, 10, 10)), nyPinkMat);
        endCap.position.set(side * 12.2, 0, 0);
        swPiv.add(endCap);
      }
      group.add(swPiv);
      obstacles.push({
        mesh: swPiv,
        kind: 'sweeper',
        x: 0,
        y: 0.92,
        z: 0,
        radius: 12.2,
        halfW: 12.2,
        halfH: 0.55,
        halfD: 0.48,
        speed: 0.62,
        phase: 0,
        range: 0,
        angle: 0,
        knockForce: 17,
      });

      const laserConfigs2027 = [
        { activateAt: 0, speed: -0.7, phase: Math.PI * 0.5, y: 0.7, mat: nyCyanMat },
        { activateAt: 9, speed: 0.9, phase: Math.PI * 0.25, y: 0.7, mat: nyPinkMat },
        { activateAt: 19, speed: -1.12, phase: Math.PI * 0.75, y: 0.72, mat: nyGoldMat },
      ];
      for (const cfg of laserConfigs2027) {
        const lPiv = new THREE.Group();
        lPiv.position.set(0, cfg.y, 0);
        lPiv.visible = cfg.activateAt === 0;
        const beam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 28.0, 10)), cfg.mat);
        beam.rotation.z = Math.PI / 2;
        const core = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 28.0, 8)),
          mkMat({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.0 })
        );
        core.rotation.z = Math.PI / 2;
        lPiv.add(beam, core);
        lPiv.rotation.y = cfg.phase;
        group.add(lPiv);
        obstacles.push({
          mesh: lPiv,
          kind: 'laser',
          x: 0,
          y: cfg.y,
          z: 0,
          radius: 13.8,
          halfW: 13.8,
          halfH: 0.34,
          halfD: 0.36,
          speed: cfg.speed,
          phase: cfg.phase,
          range: 0,
          angle: cfg.phase,
          knockForce: 19,
          activateAt: cfg.activateAt,
          active: cfg.activateAt === 0,
        });
      }
    } else if (mapId === 'firework_dash_2027') {
      // Map 2: Carrera Pirotecnia 2027 — Fast skyline race with boosts, trampolines, sliders & sweepers
      fillRaceSpawns(2.5, 0);
      finishZ = -112;
      killY = -7.5;

      // Start deck
      addPlat(0, 0, 3, 20, 2.2, 14, nyDeckMat);
      add2027Arch(-3.5, 0, 18, 6.6);

      // Section 1: Boost sprint track with side rails & sliding barriers
      addPlat(0, 0, -18, 16, 2.0, 28, nyPurpleDeckMat);
      addPlat(0, 0.04, -12, 8.5, 0.2, 9.0, arrowMat, { boostZ: -17.5 });
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.55, 0.85, 28)),
          side === -1 ? nyCyanMat : nyGoldMat
        );
        rail.position.set(side * 7.8, 0.42, -18);
        group.add(rail);
      }
      for (let i = 0; i < 2; i++) {
        const sz = -19 - i * 8.5;
        const block = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.2, 2.0)), nyGoldMat);
        block.position.set(0, 1.1, sz);
        block.castShadow = true;
        group.add(block);
        obstacles.push({
          mesh: block,
          kind: 'slider',
          x: 0,
          y: 1.1,
          z: sz,
          radius: 1.7,
          halfW: 1.6,
          halfH: 1.1,
          halfD: 1.0,
          speed: 2.2 + i * 0.45,
          phase: i * Math.PI,
          range: 5.5,
          angle: 0,
          knockForce: 15,
        });
      }

      // Golden bounce pad over midnight gap
      addPlat(0, 0.15, -35.5, 8.2, 0.6, 5.2, nyBounceMat, { bounceY: 16.5 });

      // Section 2: Twin disc sweeper zone
      const sweepCenters = [
        { x: 0, z: -50, r: 8.6, dir: 1 },
        { x: 0, z: -69, r: 8.6, dir: -1 },
      ];
      sweepCenters.forEach((sc, idx) => {
        addDiscPlat(sc.x, 0, sc.z, sc.r, 2.0, idx === 0 ? nyDeckMat : nyPurpleDeckMat);
        const rim = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(sc.r, 0.2, 8, 40)),
          idx === 0 ? nyGoldMat : nyCyanMat
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.set(sc.x, 0.06, sc.z);
        group.add(rim);

        const piv = new THREE.Group();
        piv.position.set(sc.x, 0.95, sc.z);
        const arm = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.32, 0.32, sc.r * 1.68, 10)),
          idx === 0 ? nyPinkMat : nyGoldMat
        );
        arm.rotation.z = Math.PI / 2;
        arm.castShadow = true;
        piv.add(arm);
        const centerHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.1, 1.6, 12)), nyGoldMat);
        piv.add(centerHub);
        group.add(piv);
        obstacles.push({
          mesh: piv,
          kind: 'sweeper',
          x: sc.x,
          y: 0.95,
          z: sc.z,
          radius: sc.r * 0.84,
          halfW: sc.r * 0.84,
          halfH: 0.65,
          halfD: 0.55,
          speed: sc.dir * (1.55 + idx * 0.25),
          phase: idx * 1.3,
          range: 0,
          angle: 0,
          knockForce: 16,
        });
      });
      add2027Arch(-59.5, 0, 16, 6.4);

      // Section 3: Final disco-ball gauntlet with speed boost straight to finish
      addPlat(0, 0, -93, 15, 2.0, 29, nyDeckMat);
      addPlat(0, 0.04, -84, 7.5, 0.2, 7.5, arrowMat, { boostZ: -18.5 });
      for (let i = 0; i < 2; i++) {
        const bz = -92 - i * 8.0;
        const ball = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(1.6, 18, 16)),
          i === 0 ? nyCyanMat : nyPinkMat
        );
        ball.position.set(0, 1.6, bz);
        ball.castShadow = true;
        group.add(ball);
        obstacles.push({
          mesh: ball,
          kind: 'ball',
          x: 0,
          y: 1.6,
          z: bz,
          radius: 1.7,
          halfW: 1.6,
          halfH: 1.6,
          halfD: 1.6,
          speed: 2.3 + i * 0.4,
          phase: i * 2.1,
          range: 5.2,
          angle: 0,
          knockForce: 17,
        });
      }

      // Finish deck + grand 2027 arch & towers
      addPlat(0, 0, -113, 19, 2.2, 16, nyPurpleDeckMat);
      addFinishGate(group, -112, 0, 17, textures.checker, mats, geos);
      add2027Arch(-119.5, 0, 18, 7.0);

      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        addFireworkTower(
          side * 14.5,
          -2.2,
          -6 - i * 11.5,
          5.5 + (i % 3) * 1.4,
          i % 3 === 0 ? nyGoldMat : i % 3 === 1 ? nyCyanMat : nyPinkMat
        );
      }
    } else {
      // Map 3: Estrellas 2027 — Midnight falling star-tile crossing race
      fillRaceSpawns(2, 0);
      finishZ = -88;
      killY = -7.0;

      addPlat(0, 0, 3, 20, 2.4, 14, nyDeckMat);
      const startTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20.5, 0.35, 14.5)), nyGoldMat);
      startTrim.position.set(0, -0.2, 3);
      group.add(startTrim);
      add2027Arch(-2.5, 0, 18, 6.4);

      // 5x14 grid of alternating golden & neon-purple crystal tiles (fake tiles turn red and drop!)
      const safeCols = [2, 2, 3, 2, 1, 1, 2, 3, 4, 3, 2, 1, 2, 2];
      for (let row = 0; row < 14; row++) {
        for (let col = 0; col < 5; col++) {
          const isSafe =
            col === safeCols[row] ||
            (row > 0 && col === safeCols[row - 1]) ||
            (col + row) % 4 === 0;
          const baseColor = (col + row) % 2 === 0 ? 0xfacc15 : 0x8b5cf6;
          const tMat = mkMat({
            color: baseColor,
            emissive: baseColor === 0xfacc15 ? 0x92400e : 0x4c1d95,
            emissiveIntensity: 0.25,
            roughness: 0.22,
            metalness: 0.35,
          });
          const x = (col - 2) * 3.45;
          const z = -7 - row * 5.2;
          const m = addPlat(x, 0, z, 3.2, 0.72, 4.9, tMat);
          const platRef = platforms[platforms.length - 1];
          if (!isSafe) {
            platRef.fallingTile = {
              fake: true,
              triggered: false,
              timer: 0,
              fallen: false,
              mesh: m,
              origY: m.position.y,
              turnRedOnTrigger: true,
              origColor: baseColor,
            };
          }
        }
      }

      addPlat(0, 0, -87, 19, 2.2, 16, nyPurpleDeckMat);
      const endTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.5, 0.35, 16.5)), nyGoldMat);
      endTrim.position.set(0, -0.2, -87);
      group.add(endTrim);
      addFinishGate(group, -88, 0, 17, textures.checker, mats, geos);
      add2027Arch(-93.5, 0, 18, 6.8);

      // Flanking floating golden star rings & firework towers along the crossing
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const fz = -8 - i * 11;
        addFireworkTower(
          side * 15.2,
          -2.4,
          fz,
          5.6 + (i % 2) * 1.6,
          i % 2 === 0 ? nyCyanMat : nyPinkMat
        );
        const halo = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(2.2, 0.16, 8, 24)),
          i % 2 === 0 ? nyGoldMat : nyCyanMat
        );
        halo.position.set(side * 18.5, 3.5 + (i % 3) * 1.8, fz);
        halo.rotation.y = side * 0.4;
        group.add(halo);
      }
    }
  } else {
    // Icy Heights — Snowy Christmas Winter Edition
    skyTop = 0x1e3a8a;
    skyBottom = 0xbfdbfe;
    fogColor = 0x93c5fd;
    ambientSky = 0xeff6ff;
    fillRaceSpawns(2, 0);
    finishZ = -124;

    const iceMat = mkMat({ map: textures.ice, color: 0x7dd3fc, roughness: 0.16, metalness: 0.12 });
    const iceSideMat = mkMat({ color: 0x0284c7, roughness: 0.32 });
    const railMat = mkMat({ color: 0xfacc15, roughness: 0.28, metalness: 0.2 });

    const addIceWalkway = (x: number, y: number, z: number, w: number, d: number, rotY = 0) => {
      addPlat(x, y, z, w, 2.0, d, iceMat, { friction: 0.34, rotY });
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = rotY;
      for (const s of [-1, 1]) {
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.22, d)), railMat);
        rail.position.set(s * (w / 2 - 0.15), 0.72, 0);
        g.add(rail);
        const postCount = Math.max(2, Math.round(d / 6));
        for (let pi = 0; pi <= postCount; pi++) {
          const pz = -d / 2 + (pi / postCount) * d;
          const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.8, 8)), xmasCandyMat);
          post.position.set(s * (w / 2 - 0.15), 0.4, pz);
          g.add(post);
        }
      }
      group.add(g);
    };

    addIceWalkway(0, 0, 2, 14, 16, 0);
    addChristmasTree(-5.6, 0, 7.6, 0.9);
    addChristmasTree(5.6, 0, 7.6, 0.9);
    addSnowman(-5.5, 0, -3.5, 0.5, 0.8);
    addGiftBox(5.5, 0, -3.5, 0xef4444, 0xfacc15, 0.9, -0.3);

    addIceWalkway(-3.2, 0.6, -18, 9.5, 24, 0.32);
    addIceWalkway(2.8, 1.3, -40, 10.5, 24, -0.34);
    addIceWalkway(-2.8, 2.0, -64, 10.5, 26, 0.32);
    addIceWalkway(2.4, 2.7, -88, 10.5, 24, -0.28);
    addIceWalkway(0, 3.1, -118, 17, 26, 0);
    addFinishGate(group, -124, 3.1, 16, textures.checker, mats, geos, textures.candyStripe);
    addChristmasTree(-6.8, 3.1, -128.5, 1.15);
    addChristmasTree(6.8, 3.1, -128.5, 1.15);
    addSnowman(-6.5, 3.1, -116, 0.4, 0.9);
    addGiftBox(6.5, 3.1, -116, 0x16a34a, 0xf8fafc, 0.95, 0.25);

    const cannonBlueMat = mkMat({ color: 0x0284c7, roughness: 0.35 });
    const cannonRedMat = mkMat({ color: 0xe11d48, roughness: 0.35 });
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const cz = -20 - i * 24;
      const cy = 0.6 + i * 0.7;
      const pil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.5, 14, 12)), iceSideMat);
      pil.position.set(side * 12.2, cy - 5.2, cz);
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.25, 2.25, 0.9, 12)), xmasSnowMat);
      cap.position.set(side * 12.2, cy + 1.85, cz);
      const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.1, 2.8, 12)), cannonBlueMat);
      barrel.rotation.z = side * Math.PI * 0.42;
      barrel.position.set(side * 11.4, cy + 3.0, cz);
      const muzzle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.22, 8, 16)), cannonRedMat);
      muzzle.rotation.y = Math.PI / 2;
      muzzle.position.set(side * 10.0, cy + 3.3, cz);
      group.add(pil, cap, barrel, muzzle);
      addChristmasTree(side * 12.5, cy + 2.3, cz + (i % 2 === 0 ? 1.1 : -1.1), 0.75);
    }

    for (let i = 0; i < 4; i++) {
      const z = -20 - i * 24;
      const y = 0.6 + i * 0.7;
      const ball = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.55, 16, 14)),
        i % 2 === 0 ? xmasRedMat : xmasSnowMat
      );
      ball.position.set(0, y + 1.55, z);
      ball.castShadow = true;
      group.add(ball);
      obstacles.push({
        mesh: ball,
        kind: 'ball',
        x: 0,
        y: y + 1.55,
        z,
        radius: 1.7,
        halfW: 1.55,
        halfH: 1.55,
        halfD: 1.55,
        speed: 2.0 + i * 0.3,
        phase: i * 1.4,
        range: 5.5,
        angle: 0,
        knockForce: 17,
      });
    }

    const mtnMat = mkMat({ color: 0x0284c7, roughness: 0.75 });
    for (let i = 0; i < 8; i++) {
      const s = i % 2 === 0 ? -1 : 1;
      const mz = -15 - i * 16;
      const mh = 12 + (i % 3) * 4;
      const peak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8 + (i % 2) * 3, mh, 12)), mtnMat);
      peak.position.set(s * 26, -2, mz);
      const snowTop = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.2, mh * 0.45, 12)), xmasSnowMat);
      snowTop.position.set(s * 26, mh * 0.28 - 2, mz);
      group.add(peak, snowTop);
      addDecorCloud(group, s * 18, -3 + (i % 3) * 2.5, mz, 1.5, cloudMat);
      if (i % 2 === 1) {
        addChristmasTree(s * 18, -1.6 + (i % 3) * 2.5, mz, 1.15);
      }
    }
  }

  // Universal New Year 2027 nocturnal stars & animated sky fireworks when themeOverride === 'newyear'
  interface MatchFireworkSpark {
    active: boolean;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    maxLife: number;
    color: THREE.Color;
  }
  const nyMaxSparks = 180;
  let nyFireworksMesh: THREE.InstancedMesh | null = null;
  let nySparks: MatchFireworkSpark[] = [];
  let nySpawnTimer = 0.2;
  const nyDummy = new THREE.Object3D();
  const nyPalette = [0xfacc15, 0xf472b6, 0x38bdf8, 0x4ade80, 0xc084fc, 0xfef08a];

  const isNewYear2027Map =
    mapId === 'midnight_arena_2027' ||
    mapId === 'firework_dash_2027' ||
    mapId === 'starlight_tiles_2027';
  const useNewYearTheme = themeOverride === 'newyear' || isNewYear2027Map;

  if (useNewYearTheme) {
    skyTop = 0x050824;
    skyBottom = 0x3b1d6a;
    fogColor = 0x16123f;
    ambientSky = 0xc7d2fe;
    ambientGround = 0x1e1b4b;

    const starCount = 240;
    const starPos = new Float32Array(starCount * 3);
    const starCols = new Float32Array(starCount * 3);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 140;
      starPos[i * 3 + 1] = 10 + Math.random() * 44;
      starPos[i * 3 + 2] = isRace ? -Math.random() * 190 + 25 : (Math.random() - 0.5) * 130 - 15;
      const pick = i % 4 === 0 ? 0xfef08a : i % 4 === 1 ? 0xbae6fd : 0xffffff;
      tmpCol.setHex(pick);
      starCols[i * 3] = tmpCol.r;
      starCols[i * 3 + 1] = tmpCol.g;
      starCols[i * 3 + 2] = tmpCol.b;
    }
    const starGeo = trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.68,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      toneMapped: false,
    });
    mats.push(starMat);
    group.add(new THREE.Points(starGeo, starMat));

    const fwGeo = trackGeo(new THREE.OctahedronGeometry(0.28, 0));
    const fwMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    mats.push(fwMat);
    nyFireworksMesh = new THREE.InstancedMesh(fwGeo, fwMat, nyMaxSparks);
    nyFireworksMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    nyFireworksMesh.frustumCulled = false;
    nySparks = Array.from({ length: nyMaxSparks }, () => ({
      active: false,
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      color: new THREE.Color(0xfacc15),
    }));
    nyDummy.position.set(0, -999, 0);
    nyDummy.scale.setScalar(0.001);
    nyDummy.updateMatrix();
    for (let i = 0; i < nyMaxSparks; i++) {
      nyFireworksMesh.setMatrixAt(i, nyDummy.matrix);
      nyFireworksMesh.setColorAt(i, nySparks[i].color);
    }
    nyFireworksMesh.instanceMatrix.needsUpdate = true;
    if (nyFireworksMesh.instanceColor) nyFireworksMesh.instanceColor.needsUpdate = true;
    group.add(nyFireworksMesh);
  }

  // Universal Christmas snowfall across ALL 12 maps (gold-tinted in New Year mode)
  {
    const snowCount = isRace ? 360 : 280;
    const pos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * (isRace ? 54 : 52);
      pos[i * 3 + 1] = Math.random() * 26 - 2;
      pos[i * 3 + 2] = isRace ? -Math.random() * 165 + 18 : (Math.random() - 0.5) * 52;
    }
    const pGeo = trackGeo(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: useNewYearTheme ? 0xfef08a : 0xffffff,
      size: useNewYearTheme ? 0.36 : 0.46,
      transparent: true,
      opacity: useNewYearTheme ? 0.72 : 0.88,
    });
    mats.push(pMat);
    snowParticles = new THREE.Points(pGeo, pMat);
    group.add(snowParticles);
  }

  let lavaCycleStart = 0;
  let lavaNextTriggerAt = 2.6;
  let lavaSinkWait = 0;

  const update = (time: number, dt: number, matchElapsed: number) => {
    if (nyFireworksMesh) {
      nySpawnTimer -= dt;
      if (nySpawnTimer <= 0) {
        nySpawnTimer = 0.65 + Math.random() * 0.75;
        const bx = (Math.random() - 0.5) * 44;
        const by = 13 + Math.random() * 12;
        const bz = isRace ? -Math.random() * 110 - 15 : -14 - Math.random() * 24;
        const c1 = nyPalette[Math.floor(Math.random() * nyPalette.length)];
        const c2 = nyPalette[Math.floor(Math.random() * nyPalette.length)];
        let spawned = 0;
        for (let i = 0; i < nyMaxSparks && spawned < 26; i++) {
          const sp = nySparks[i];
          if (sp.active) continue;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const spd = 6.5 + Math.random() * 6.5;
          sp.active = true;
          sp.x = bx;
          sp.y = by;
          sp.z = bz;
          sp.vx = Math.sin(phi) * Math.cos(theta) * spd;
          sp.vy = Math.cos(phi) * spd + 2.4;
          sp.vz = Math.sin(phi) * Math.sin(theta) * spd;
          sp.life = 0;
          sp.maxLife = 1.1 + Math.random() * 0.65;
          sp.color.setHex(spawned % 2 === 0 ? c1 : c2);
          nyFireworksMesh.setColorAt(i, sp.color);
          spawned++;
        }
        if (nyFireworksMesh.instanceColor) nyFireworksMesh.instanceColor.needsUpdate = true;
      }

      for (let i = 0; i < nyMaxSparks; i++) {
        const sp = nySparks[i];
        if (!sp.active) continue;
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sp.active = false;
          nyDummy.position.set(0, -999, 0);
          nyDummy.scale.setScalar(0.001);
          nyDummy.updateMatrix();
          nyFireworksMesh.setMatrixAt(i, nyDummy.matrix);
          continue;
        }
        sp.vy -= 5.8 * dt;
        sp.vx *= 0.985;
        sp.vz *= 0.985;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        const t = sp.life / sp.maxLife;
        nyDummy.position.set(sp.x, sp.y, sp.z);
        nyDummy.rotation.set(sp.life * 4, sp.life * 3, 0);
        nyDummy.scale.setScalar(Math.max(0.05, 1 - t * 0.85));
        nyDummy.updateMatrix();
        nyFireworksMesh.setMatrixAt(i, nyDummy.matrix);
      }
      nyFireworksMesh.instanceMatrix.needsUpdate = true;
    }
    // Animate scrolling boost arrows / water / lava
    textures.trackArrow.offset.y = -time * 1.4;
    textures.waterSlide.offset.y = -time * 0.9;
    textures.sushiMat.offset.y = -time * 0.7;
    textures.lava.offset.x = Math.sin(time * 0.3) * 0.08;
    textures.lava.offset.y = time * 0.06;

    // Gentle bubbling lava sea on Lava Land
    if (lavaMesh) {
      lavaMesh.position.y = lavaBaseY + Math.sin(time * 2.1) * 0.12;
    }

    // Lava Land & Lava Land Respawn: rising & sinking magma blocks; at 2:00 (120s) ONLY sinking, NO rising!
    if (mapId === 'lavaland' || mapId === 'lavaland_respawn') {
      const isLavaRespawn = mapId === 'lavaland_respawn';
      const lavaElapsed = matchElapsed - lavaCycleStart;
      const sinkOnlyMode = lavaElapsed >= 120;

      const upBlocks: StaticPlatform[] = [];
      let risingCount = 0;
      let downCount = 0;
      let totalLavaBlocks = 0;

      for (const p of platforms) {
        const lb = p.lavaBlock;
        if (!lb) continue;
        totalLavaBlocks++;

        if (lb.state === 'up') {
          upBlocks.push(p);
          lb.group.position.set(lb.origX, p.y, lb.origZ);
          lb.topMat.color.setHex(0xffffff);
          lb.topMat.emissive.setHex(0x000000);
          lb.topMat.emissiveIntensity = 0;
          lb.rimMat.color.setHex(0xf97316);
          lb.rimMat.emissiveIntensity = 0.65;
        } else if (lb.state === 'shaking') {
          lb.timer += dt;
          lb.group.position.x = lb.origX + Math.sin(time * 48) * 0.09;
          lb.group.position.z = lb.origZ + Math.cos(time * 41) * 0.06;
          const warnPulse = 0.5 + 0.5 * Math.sin(time * 24);
          lb.topMat.color.setHex(0xfda4af);
          lb.topMat.emissive.setHex(0xf43f5e);
          lb.topMat.emissiveIntensity = 0.35 + warnPulse * 0.45;
          lb.rimMat.color.setHex(0xf43f5e);
          lb.rimMat.emissiveIntensity = 1.1;
          if (lb.timer >= lb.duration) {
            lb.state = 'sinking';
            lb.timer = 0;
            lb.group.position.x = lb.origX;
            lb.group.position.z = lb.origZ;
          }
        } else if (lb.state === 'sinking') {
          const sinkSpeed = sinkOnlyMode ? 3.2 : 3.6;
          p.y -= sinkSpeed * dt;
          lb.group.position.set(lb.origX, p.y, lb.origZ);
          lb.topMat.color.setHex(0xfb7185);
          lb.topMat.emissive.setHex(0xea580c);
          lb.topMat.emissiveIntensity = 0.65;
          if (p.y <= lb.downY) {
            p.y = lb.downY;
            lb.group.position.y = lb.downY;
            lb.state = 'down';
            lb.timer = 0;
            lb.duration = 1.5 + Math.random() * 1.4;
          }
        } else if (lb.state === 'down') {
          downCount++;
          lb.timer += dt;
          if (!sinkOnlyMode && lb.timer >= lb.duration) {
            lb.state = 'rising';
            lb.timer = 0;
          }
        } else if (lb.state === 'rising') {
          if (sinkOnlyMode) {
            // After 2:00, NO blocks may rise — force any rising block to sink immediately
            lb.state = 'sinking';
            lb.timer = 0;
          } else {
            risingCount++;
            p.y += 3.2 * dt;
            lb.group.position.set(lb.origX, p.y, lb.origZ);
            lb.topMat.color.setHex(0xc7d2fe);
            lb.topMat.emissive.setHex(0x38bdf8);
            lb.topMat.emissiveIntensity = 0.25;
            if (p.y >= lb.upY) {
              p.y = lb.upY;
              lb.group.position.y = lb.upY;
              lb.state = 'up';
              lb.timer = 0;
            }
          }
        }
      }

      if (lavaElapsed >= 2.5 && lavaElapsed >= lavaNextTriggerAt) {
        if (!sinkOnlyMode) {
          const busyCount = totalLavaBlocks - upBlocks.length;
          const targetBusy = 5 + Math.floor((lavaElapsed / 120) * 5);
          const safeCount = upBlocks.length + risingCount;
          if (busyCount < targetBusy && safeCount > 5 && upBlocks.length > 0) {
            const pickCount = busyCount + 2 <= targetBusy && upBlocks.length > 6 ? 2 : 1;
            for (let k = 0; k < pickCount && upBlocks.length > 0; k++) {
              const idx = Math.floor(Math.random() * upBlocks.length);
              const chosen = upBlocks.splice(idx, 1)[0];
              if (chosen.lavaBlock) {
                chosen.lavaBlock.state = 'shaking';
                chosen.lavaBlock.timer = 0;
                chosen.lavaBlock.duration = 1.15;
              }
            }
          }
          lavaNextTriggerAt = lavaElapsed + Math.max(0.65, 1.05 - (lavaElapsed / 120) * 0.35);
        } else {
          // Sink-only phase (>= 2:00): sink remaining raised blocks cleanly until none remain
          if (upBlocks.length > 0) {
            const pickCount = upBlocks.length > 10 ? 2 : 1;
            for (let k = 0; k < pickCount && upBlocks.length > 0; k++) {
              const idx = Math.floor(Math.random() * upBlocks.length);
              const chosen = upBlocks.splice(idx, 1)[0];
              if (chosen.lavaBlock) {
                chosen.lavaBlock.state = 'shaking';
                chosen.lavaBlock.timer = 0;
                chosen.lavaBlock.duration = 0.95;
              }
            }
          }
          lavaNextTriggerAt = lavaElapsed + 0.85;
        }
      }

      // In Lava Land Respawn (7d practice), if every single block has sunk after 2:00, erupt back up for a new cycle
      if (isLavaRespawn && sinkOnlyMode && totalLavaBlocks > 0 && downCount === totalLavaBlocks) {
        lavaSinkWait += dt;
        if (lavaSinkWait >= 1.6) {
          lavaSinkWait = 0;
          lavaCycleStart = matchElapsed;
          lavaNextTriggerAt = 2.6;
          for (const p of platforms) {
            if (p.lavaBlock) {
              p.lavaBlock.state = 'rising';
              p.lavaBlock.timer = 0;
            }
          }
        }
      } else {
        lavaSinkWait = 0;
      }
    }

    // Update snow drift
    if (snowParticles) {
      const attr = snowParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - dt * 3.8;
        if (y < -4) y = 24;
        const x = attr.getX(i) + Math.sin(time * 0.9 + i * 0.7) * dt * 0.65;
        attr.setXY(i, x, y);
      }
      attr.needsUpdate = true;
    }

    // Progressive speed multiplier for Laser Tracer: Slow start -> Medium (18s) -> High (38s+)
    const laserSpeedMult =
      matchElapsed < 18
        ? 1.0 + (matchElapsed / 18) * 0.38
        : matchElapsed < 38
        ? 1.38 + ((matchElapsed - 18) / 20) * 0.68
        : Math.min(3.25, 2.06 + ((matchElapsed - 38) / 28) * 1.19);

    // Animate Super Slide side pendulum hammers
    for (const sp of sidePendulums) {
      sp.pivot.rotation.z = Math.sin(time * sp.speed + sp.phase) * sp.amp;
    }

    const isBDMap = mapId === 'blockdash' || mapId === 'blockdash_respawn';
    const bdSyncSpeed = isBDMap
      ? Math.min(
          mapId === 'blockdash_respawn' ? 14.5 : 15.2,
          (mapId === 'blockdash_respawn' ? 8.0 : 8.6) + Math.max(0, matchElapsed) * 0.045
        )
      : 0;

    // Update moving obstacles
    for (const o of obstacles) {
      if (o.kind === 'sweeper') {
        o.angle = time * o.speed + o.phase;
        o.mesh.rotation.y = o.angle;
      } else if (o.kind === 'laser') {
        const actAt = o.activateAt ?? 0;
        if (actAt > 0 && matchElapsed < actAt) {
          o.active = false;
          o.mesh.visible = false;
          continue;
        }
        if (actAt > 0 && matchElapsed < actAt + 1.2) {
          // 1.2s thin flicker warning before beam becomes lethal
          o.active = false;
          o.mesh.visible = Math.floor(time * 12) % 2 === 0;
          o.mesh.scale.set(1, 0.35, 0.35);
          o.angle += o.speed * laserSpeedMult * 0.5 * dt;
          o.mesh.rotation.y = o.angle;
          continue;
        }
        o.active = true;
        o.mesh.visible = true;
        o.mesh.scale.set(1, 1, 1);
        o.angle += o.speed * laserSpeedMult * dt;
        o.mesh.rotation.y = o.angle;
      } else if (o.kind === 'slider' || o.kind === 'ball') {
        const nx = Math.sin(time * o.speed + o.phase) * o.range;
        o.x = nx;
        o.mesh.position.x = nx;
        if (o.kind === 'ball') {
          o.mesh.rotation.z = -nx * 0.65;
        }
      } else if (o.kind === 'hammer') {
        o.angle = Math.sin(time * o.speed + o.phase) * o.range;
        o.mesh.rotation.z = o.angle;
        o.x = Math.sin(o.angle) * 6.0;
        o.y = 8.2 - Math.cos(o.angle) * 6.0;
      } else if (o.kind === 'wall') {
        if (o.speed <= 0) continue;
        if (isBDMap) o.speed = bdSyncSpeed;
        o.z += o.speed * dt;
        const span = o.loopSpan || 475;
        while (o.z > 18) {
          o.z -= span;
          if (o.breakable && o.broken) {
            o.broken = false;
            o.mesh.visible = true;
          }
        }
        o.mesh.position.z = o.z;
      } else if (o.kind === 'track_laser') {
        o.z += (o.forwardSpeed || 11.5) * dt;
        if (o.z > 18) {
          o.z -= o.loopSpan || 126;
        }
        if (o.laserMode === 'vertical') {
          o.x = Math.sin(time * o.speed + o.phase) * o.range;
        }
        o.mesh.position.set(o.x, o.y, o.z);
      } else if (o.kind === 'side_laser') {
        if (o.mesh instanceof THREE.Mesh) {
          const mat = o.mesh.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = 1.45 + Math.sin(time * 14 + o.phase) * 0.55;
        }
      }
    }

    // Update cracking/falling tiles (Tile Fall fake tiles turn RED and drop; Honey Drop tiles fall away permanently)
    for (const p of platforms) {
      const ft = p.fallingTile;
      if (!ft) continue;
      const targetObj = ft.mesh.parent && ft.mesh.parent !== group ? ft.mesh.parent : ft.mesh;
      const m = ft.mesh.material as THREE.MeshStandardMaterial;

      if (ft.fallen) {
        if (ft.regenAfter !== undefined) {
          ft.regenTimer = (ft.regenTimer ?? 0) + dt;
          if (ft.regenTimer >= ft.regenAfter) {
            ft.triggered = false;
            ft.fallen = false;
            ft.timer = 0;
            ft.regenTimer = 0;
            targetObj.visible = true;
            targetObj.position.set(p.x, ft.origY, p.z);
            targetObj.rotation.set(0, 0, 0);
            m.color.setHex(ft.origColor ?? 0xfacc15);
            m.emissive.setHex(0x000000);
            m.emissiveIntensity = 0;
          }
        }
        continue;
      }

      if (!ft.triggered) continue;

      ft.timer += dt;
      if (ft.timer < 0.55) {
        if (ft.turnRedOnTrigger) {
          m.color.setHex(0xef4444);
          m.emissive.setHex(0xb91c1c);
          m.emissiveIntensity = 0.65;
          ft.mesh.rotation.z = Math.sin(ft.timer * 32) * 0.08;
        } else {
          targetObj.position.x = p.x + Math.sin(ft.timer * 55) * 0.08;
          m.emissive.setHex(0xffffff);
          m.emissiveIntensity = ft.timer * 0.6;
        }
      } else {
        targetObj.position.y -= dt * 16;
        targetObj.rotation.x += dt * 1.4;
        if (targetObj.position.y < ft.origY - 12) {
          ft.fallen = true;
          ft.regenTimer = 0;
          targetObj.visible = false;
        }
      }
    }
  };

  return {
    group,
    platforms,
    obstacles,
    spawnPoints,
    finishZ,
    killY,
    lavaMesh,
    lavaBaseY,
    skyTop,
    skyBottom,
    fogColor,
    fogNear,
    fogFar,
    ambientSky,
    ambientGround,
    keyColor,
    arenaRadius,
    snowParticles,
    isRace,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
