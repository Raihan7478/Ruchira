import * as THREE from 'three';
import { createBurgerTextures, type BurgerTextureSet } from './burgerTextures.ts';

export interface BurgerAssemblyRefs {
  root: THREE.Group;
  bottomBun: THREE.Group;
  lettuce: THREE.Group;
  tomatoes: THREE.Group;
  cheese: THREE.Group;
  patty: THREE.Group;
  sauce: THREE.Group;
  topBun: THREE.Group;
  contactShadow: THREE.Mesh;
  steamParticles: THREE.Points;
  steamBaseY: Float32Array;
  restY: {
    bottomBun: number;
    lettuce: number;
    tomatoes: number;
    cheese: number;
    patty: number;
    sauce: number;
    topBun: number;
  };
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _up = new THREE.Vector3(0, 1, 0);
const _normal = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _tint = new THREE.Color();

export function buildGourmetBurger(anisotropy: number): BurgerAssemblyRefs {
  const textures: BurgerTextureSet = createBurgerTextures(anisotropy);
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const root = new THREE.Group();

  // ---- Studio Pedestal (grounded dark slate plinth) ----
  const plinthGeo = trackGeo(new THREE.CylinderGeometry(3.45, 3.65, 0.24, 64));
  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pedestalMap,
      roughnessMap: textures.pedestalRough,
      roughness: 0.72,
      metalness: 0.14,
    }),
  );
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.14;
  plinth.receiveShadow = true;
  root.add(plinth);

  // Subtle brushed-brass trim ring accent around plinth rim
  const rimGeo = trackGeo(new THREE.TorusGeometry(3.46, 0.022, 16, 96));
  const rimMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#D4A559',
      metalness: 0.92,
      roughness: 0.24,
      clearcoat: 0.4,
    }),
  );
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.02;
  root.add(rim);

  // Soft contact shadow directly underneath burger (offset slightly above plinth to avoid z-fighting)
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(4.4, 4.4));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.004;
  root.add(contactShadow);

  // Shared PBR Materials (distinct roughness contrast between adjacent layers >= 0.25)
  const bunOuterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.bunTopMap,
      bumpMap: textures.bunTopBump,
      bumpScale: 0.028,
      roughness: 0.36,
      metalness: 0.0,
      clearcoat: 0.32, // glossy golden egg wash
      clearcoatRoughness: 0.38,
    }),
  );
  const bunCrumbMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.bunCrumbMap,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );

  // ---- 1. Bottom Bun (rounded toasted heel + matte cut top) ----
  const bottomBun = new THREE.Group();
  const botProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.42, 0.0),
    new THREE.Vector2(1.62, 0.06),
    new THREE.Vector2(1.74, 0.2),
    new THREE.Vector2(1.76, 0.36),
    new THREE.Vector2(1.71, 0.48),
    new THREE.Vector2(1.62, 0.5),
  ];
  const botGeo = trackGeo(new THREE.LatheGeometry(botProfile, 64));
  botGeo.computeVertexNormals();
  const botMesh = new THREE.Mesh(botGeo, bunOuterMat);
  botMesh.castShadow = true;
  botMesh.receiveShadow = true;
  bottomBun.add(botMesh);

  const botCapGeo = trackGeo(new THREE.CircleGeometry(1.63, 64));
  const botCap = new THREE.Mesh(botCapGeo, bunCrumbMat);
  botCap.rotation.x = -Math.PI / 2;
  botCap.position.y = 0.502;
  botCap.receiveShadow = true;
  bottomBun.add(botCap);
  root.add(bottomBun);

  // ---- 2. Fresh Green Lettuce (two overlapping ruffled organic leaves) ----
  const lettuce = new THREE.Group();
  const lettuceMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.lettuceMap,
      bumpMap: textures.lettuceBump,
      bumpScale: 0.032,
      roughness: 0.42,
      metalness: 0.0,
      clearcoat: 0.22,
      clearcoatRoughness: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  const createLeaf = (outerR: number, waveAmp: number, phase: number, yOff: number) => {
    const segs = 96;
    const rings = 10;
    const geo = new THREE.RingGeometry(0.18, outerR, segs, rings);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r = Math.hypot(x, y);
      const a = Math.atan2(y, x);
      const edge = Math.max(0, (r - 0.55) / (outerR - 0.55));
      const ruffle =
        Math.sin(a * 7 + phase) * waveAmp * edge * edge +
        Math.sin(a * 13 - phase * 1.4) * (waveAmp * 0.52) * edge * edge +
        Math.cos(a * 4 + phase * 0.6) * 0.06 * edge;
      const radialFlare = 1 + Math.sin(a * 6 + phase) * 0.08 * edge;
      pos.setXYZ(i, x * radialFlare, ruffle, -y * radialFlare);
    }
    geo.computeVertexNormals();
    trackGeo(geo);
    const mesh = new THREE.Mesh(geo, lettuceMat);
    mesh.position.y = yOff;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  lettuce.add(createLeaf(2.02, 0.22, 0.2, 0.06));
  lettuce.add(createLeaf(1.88, 0.19, 1.85, 0.13));
  root.add(lettuce);

  // ---- 3. Ripe Tomato Slices (3 thick glossy overlapping slices) ----
  const tomatoes = new THREE.Group();
  const tomTopMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.tomatoTopMap,
      roughness: 0.16,
      metalness: 0.0,
      clearcoat: 0.78, // juicy wet sheen
      clearcoatRoughness: 0.12,
    }),
  );
  const tomSideMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.tomatoSkinMap,
      roughness: 0.22,
      metalness: 0.0,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    }),
  );
  const tomGeo = trackGeo(new THREE.CylinderGeometry(0.92, 0.9, 0.18, 48));
  const tomPlacements = [
    { x: -0.68, z: 0.36, y: 0.09, ry: 0.3, rz: 0.03 },
    { x: 0.68, z: 0.28, y: 0.12, ry: 1.5, rz: -0.025 },
    { x: 0.02, z: -0.66, y: 0.105, ry: 2.7, rz: 0.02 },
  ];
  for (const p of tomPlacements) {
    const slice = new THREE.Mesh(tomGeo, [tomSideMat, tomTopMat, tomTopMat]);
    slice.position.set(p.x, p.y, p.z);
    slice.rotation.set(p.rz, p.ry, 0);
    slice.castShadow = true;
    slice.receiveShadow = true;
    tomatoes.add(slice);
  }
  root.add(tomatoes);

  // ---- 4. Melted Aged Cheddar Cheese (draped corners hanging gently down) ----
  const cheese = new THREE.Group();
  const cheeseGeo = trackGeo(new THREE.BoxGeometry(3.08, 0.085, 3.08, 36, 1, 36));
  const cPos = cheeseGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    const dist = Math.hypot(x, z);
    const cornerDroop = dist > 1.38 ? Math.pow((dist - 1.38) / 0.85, 1.55) * 0.68 : 0;
    const ripple = Math.sin(x * 2.4) * Math.cos(z * 2.4) * 0.025;
    cPos.setY(i, y - cornerDroop + ripple);
  }
  cheeseGeo.computeVertexNormals();
  const cheeseMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.cheeseMap,
      bumpMap: textures.cheeseBump,
      bumpScale: 0.015,
      roughness: 0.24,
      metalness: 0.0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    }),
  );
  const cheeseMesh = new THREE.Mesh(cheeseGeo, cheeseMat);
  cheeseMesh.rotation.y = Math.PI * 0.2;
  cheeseMesh.castShadow = true;
  cheeseMesh.receiveShadow = true;
  cheese.add(cheeseMesh);
  root.add(cheese);

  // ---- 5. Juicy Chargrilled Patty (organic thick hand-pressed silhouette) ----
  const patty = new THREE.Group();
  const pattyGeo = trackGeo(new THREE.CylinderGeometry(1.76, 1.72, 0.56, 72, 8));
  const pPos = pattyGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pPos.count; i++) {
    let x = pPos.getX(i);
    const y = pPos.getY(i);
    let z = pPos.getZ(i);
    const r = Math.hypot(x, z);
    const a = Math.atan2(z, x);
    if (r > 0.2) {
      // Soft pillowed belly + organic hand-formed rim bumpiness
      const midBulge = Math.cos((y / 0.28) * (Math.PI * 0.45)) * 0.12;
      const edgeNoise =
        (Math.sin(a * 9 + y * 5) * 0.045 + Math.cos(a * 17 - y * 8) * 0.028) *
        (r / 1.76);
      const scale = 1 + (midBulge + edgeNoise) / Math.max(0.8, r);
      x *= scale;
      z *= scale;
    }
    const topBump = (Math.sin(x * 5) * Math.cos(z * 5) * 0.022 + Math.sin(x * 11 + z * 9) * 0.012);
    pPos.setXYZ(i, x, y + (y > 0 ? topBump : -topBump * 0.5), z);
  }
  pattyGeo.computeVertexNormals();
  const pattyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pattyMap,
      bumpMap: textures.pattyBump,
      bumpScale: 0.055,
      roughnessMap: textures.pattyRough,
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  const pattyMesh = new THREE.Mesh(pattyGeo, pattyMat);
  pattyMesh.castShadow = true;
  pattyMesh.receiveShadow = true;
  patty.add(pattyMesh);
  root.add(patty);

  // ---- 6. Special Creamy Sauce (sculpted swirl + hanging glossy drips) ----
  const sauce = new THREE.Group();
  const sauceMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.sauceMap,
      color: '#FFF2DC',
      roughness: 0.15,
      metalness: 0.0,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
    }),
  );

  // Lush swirling pool on top
  const spiralPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 52; i++) {
    const t = i / 52;
    const angle = t * Math.PI * 5.2;
    const radius = 0.14 + t * 1.38;
    spiralPts.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(t * 14) * 0.018 + 0.04, Math.sin(angle) * radius));
  }
  const swirlGeo = trackGeo(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 96, 0.115, 14, false),
  );
  swirlGeo.scale(1, 0.56, 1);
  const swirlMesh = new THREE.Mesh(swirlGeo, sauceMat);
  swirlMesh.castShadow = true;
  swirlMesh.receiveShadow = true;
  sauce.add(swirlMesh);

  // Creamy center dollop disc
  const poolGeo = trackGeo(new THREE.CylinderGeometry(1.18, 1.34, 0.075, 48));
  const pool = new THREE.Mesh(poolGeo, sauceMat);
  pool.position.y = 0.015;
  pool.receiveShadow = true;
  sauce.add(pool);

  // Organic drips overhanging the rim
  const dripAngles = [0.35, 1.25, 2.2, 3.05, 4.15, 5.2];
  for (let i = 0; i < dripAngles.length; i++) {
    const a = dripAngles[i];
    const len = 0.24 + (i % 3) * 0.11;
    const dripCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.25, 0.03, Math.sin(a) * 1.25),
      new THREE.Vector3(Math.cos(a) * 1.66, -0.02, Math.sin(a) * 1.66),
      new THREE.Vector3(Math.cos(a) * 1.72, -len, Math.sin(a) * 1.72),
    ]);
    const dripGeo = trackGeo(new THREE.TubeGeometry(dripCurve, 12, 0.078, 10, false));
    const drip = new THREE.Mesh(dripGeo, sauceMat);
    drip.castShadow = true;
    sauce.add(drip);
  }
  root.add(sauce);

  // ---- 7. Golden Sesame Top Bun (domed LatheGeometry + InstancedMesh seeds) ----
  const topBun = new THREE.Group();
  const topProfile: THREE.Vector2[] = [];
  const crownRadius = 1.76;
  const crownHeight = 1.12;
  topProfile.push(new THREE.Vector2(0.0, 0.0));
  topProfile.push(new THREE.Vector2(1.66, 0.0));
  topProfile.push(new THREE.Vector2(1.75, 0.12));
  for (let i = 1; i <= 24; i++) {
    const u = i / 24;
    const theta = u * (Math.PI / 2);
    const r = Math.cos(theta) * crownRadius;
    const y = 0.14 + Math.pow(Math.sin(theta), 0.88) * crownHeight;
    topProfile.push(new THREE.Vector2(r, y));
  }
  const topGeo = trackGeo(new THREE.LatheGeometry(topProfile, 72));
  topGeo.computeVertexNormals();
  const topMesh = new THREE.Mesh(topGeo, bunOuterMat);
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  topBun.add(topMesh);

  // Cut underside of top bun
  const topBaseCap = trackGeo(new THREE.CircleGeometry(1.66, 64));
  const topCapMesh = new THREE.Mesh(topBaseCap, bunCrumbMat);
  topCapMesh.rotation.x = Math.PI / 2;
  topCapMesh.position.y = 0.002;
  topBun.add(topCapMesh);

  // 180 Toasted Sesame Seeds via InstancedMesh oriented to exact dome normals
  const seedCount = 180;
  const seedGeo = trackGeo(new THREE.SphereGeometry(0.048, 10, 8));
  seedGeo.scale(0.68, 0.42, 1.48); // teardrop sesame silhouette
  const seedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.48,
      metalness: 0.02,
    }),
  );
  const seeds = new THREE.InstancedMesh(seedGeo, seedMat, seedCount);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const palette = ['#FDE6B8', '#F5D69B', '#EBC17B', '#FBF0D3'];
  for (let i = 0; i < seedCount; i++) {
    const frac = (i + 0.5) / seedCount;
    // Place seeds from upper side to crown (avoid very bottom rim)
    const phi = 0.06 + frac * 1.18;
    const theta = i * goldenAngle;
    const r = Math.sin(phi) * (crownRadius - 0.02);
    const y = 0.14 + Math.pow(Math.cos(phi), 0.88) * crownHeight;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    _normal.set(x / crownRadius, (y - 0.14) / crownHeight, z / crownRadius).normalize();
    _quat.setFromUnitVectors(_up, _normal);
    _dummy.position.set(x, y, z).addScaledVector(_normal, 0.012);
    _dummy.quaternion.copy(_quat);
    _dummy.rotateY(theta * 1.7 + (i % 5) * 0.4);
    const s = 0.86 + ((i * 37) % 10) * 0.03;
    _dummy.scale.set(s, s, s);
    _dummy.updateMatrix();
    seeds.setMatrixAt(i, _dummy.matrix);
    _tint.set(palette[i % palette.length]);
    seeds.setColorAt(i, _tint);
  }
  seeds.instanceMatrix.needsUpdate = true;
  if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
  seeds.computeBoundingSphere();
  seeds.castShadow = true;
  topBun.add(seeds);
  root.add(topBun);

  // ---- Ambient Warm Steam & Spice Bokeh Motes ----
  const moteCount = 34;
  const motePos = new Float32Array(moteCount * 3);
  const steamBaseY = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const a = (i / moteCount) * Math.PI * 2 + (i % 3) * 0.5;
    const rad = 1.1 + (i % 7) * 0.42;
    motePos[i * 3] = Math.cos(a) * rad;
    const yy = 0.6 + (i % 9) * 0.48;
    motePos[i * 3 + 1] = yy;
    steamBaseY[i] = yy;
    motePos[i * 3 + 2] = Math.sin(a) * rad;
  }
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = trackMat(
    new THREE.PointsMaterial({
      map: textures.steamSpriteMap,
      size: 0.42,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const steamParticles = new THREE.Points(moteGeo, moteMat);
  root.add(steamParticles);

  // Exact rest Y-stacking heights so every layer seats flush with zero gaps or clipping
  const restY = {
    bottomBun: 0.0,
    lettuce: 0.46,
    tomatoes: 0.58,
    patty: 1.04,
    cheese: 1.36,
    sauce: 1.44,
    topBun: 1.46,
  };

  // Start assembled flush (timeline immediately moves to intro choreography)
  bottomBun.position.y = restY.bottomBun;
  lettuce.position.y = restY.lettuce;
  tomatoes.position.y = restY.tomatoes;
  patty.position.y = restY.patty;
  cheese.position.y = restY.cheese;
  sauce.position.y = restY.sauce;
  topBun.position.y = restY.topBun;

  return {
    root,
    bottomBun,
    lettuce,
    tomatoes,
    cheese,
    patty,
    sauce,
    topBun,
    contactShadow,
    steamParticles,
    steamBaseY,
    restY,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.dispose();
    },
  };
}
