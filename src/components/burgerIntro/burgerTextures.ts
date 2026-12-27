import * as THREE from 'three';

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

// Fast deterministic PRNG so textures look richly organic yet reproducible
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeat = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeat > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export interface BurgerTextureSet {
  bunTopMap: THREE.CanvasTexture;
  bunTopBump: THREE.CanvasTexture;
  bunCrumbMap: THREE.CanvasTexture;
  pattyMap: THREE.CanvasTexture;
  pattyBump: THREE.CanvasTexture;
  pattyRough: THREE.CanvasTexture;
  cheeseMap: THREE.CanvasTexture;
  cheeseBump: THREE.CanvasTexture;
  lettuceMap: THREE.CanvasTexture;
  lettuceBump: THREE.CanvasTexture;
  tomatoTopMap: THREE.CanvasTexture;
  tomatoSkinMap: THREE.CanvasTexture;
  sauceMap: THREE.CanvasTexture;
  pedestalMap: THREE.CanvasTexture;
  pedestalRough: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  steamSpriteMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createBurgerTextures(anisotropy: number): BurgerTextureSet {
  const all: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // ---- 1. Golden Brioche Bun (Top & outer dome) ----
  const bunSize = 512;
  const [bunC, bunCtx] = createCanvas(bunSize);
  const [bunBC, bunBCtx] = createCanvas(bunSize);
  const randBun = mulberry32(101);

  const bunGrad = bunCtx.createLinearGradient(0, 0, 0, bunSize);
  bunGrad.addColorStop(0.0, '#D48A34'); // Rich browned crown
  bunGrad.addColorStop(0.32, '#C87826');
  bunGrad.addColorStop(0.68, '#B8641C');
  bunGrad.addColorStop(0.9, '#A0551A');
  bunGrad.addColorStop(1.0, '#E8C58E'); // Lighter baked rim where it sits
  bunCtx.fillStyle = bunGrad;
  bunCtx.fillRect(0, 0, bunSize, bunSize);

  bunBCtx.fillStyle = '#808080';
  bunBCtx.fillRect(0, 0, bunSize, bunSize);

  for (let i = 0; i < 3200; i++) {
    const x = randBun() * bunSize;
    const y = randBun() * bunSize;
    const r = 0.8 + randBun() * 4.5;
    const shade = randBun();
    bunCtx.fillStyle =
      shade > 0.55
        ? `rgba(246, 198, 118, ${0.06 + randBun() * 0.12})`
        : `rgba(112, 48, 12, ${0.05 + randBun() * 0.12})`;
    bunCtx.beginPath();
    bunCtx.arc(x, y, r, 0, Math.PI * 2);
    bunCtx.fill();

    const bv = Math.floor(105 + shade * 45);
    bunBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bunBCtx.beginPath();
    bunBCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bunBCtx.fill();
  }
  const bunTopMap = track(finalizeTexture(bunC, true, anisotropy));
  const bunTopBump = track(finalizeTexture(bunBC, false, anisotropy));

  // ---- 2. Toasted Bun Crumb (Cut surface) ----
  const [crumbC, crumbCtx] = createCanvas(512);
  const randCrumb = mulberry32(202);
  crumbCtx.fillStyle = '#E8C88F';
  crumbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    const x = randCrumb() * 512;
    const y = randCrumb() * 512;
    const r = 1 + randCrumb() * 3.8;
    const d = Math.hypot(x - 256, y - 256) / 256;
    crumbCtx.fillStyle =
      randCrumb() > 0.45
        ? `rgba(168, 102, 42, ${0.18 + d * 0.28})`
        : `rgba(255, 232, 186, ${0.16})`;
    crumbCtx.beginPath();
    crumbCtx.arc(x, y, r, 0, Math.PI * 2);
    crumbCtx.fill();
  }
  const bunCrumbMap = track(finalizeTexture(crumbC, true, anisotropy));

  // ---- 3. Juicy Chargrilled Patty (Albedo + Bump + Roughness) ----
  const [pattyC, pattyCtx] = createCanvas(512);
  const [pattyBC, pattyBCtx] = createCanvas(512);
  const [pattyRC, pattyRCtx] = createCanvas(512);
  const randPatty = mulberry32(303);

  pattyCtx.fillStyle = '#4B2818';
  pattyCtx.fillRect(0, 0, 512, 512);
  pattyBCtx.fillStyle = '#707070';
  pattyBCtx.fillRect(0, 0, 512, 512);
  pattyRCtx.fillStyle = '#C8C8C8';
  pattyRCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const x = randPatty() * 512;
    const y = randPatty() * 512;
    const r = 1.5 + randPatty() * 6.5;
    const k = randPatty();
    if (k < 0.25) {
      pattyCtx.fillStyle = 'rgba(30, 14, 8, 0.48)'; // Deep sear char
      pattyBCtx.fillStyle = 'rgb(70,70,70)';
      pattyRCtx.fillStyle = 'rgb(215,215,215)';
    } else if (k < 0.65) {
      pattyCtx.fillStyle = 'rgba(104, 52, 26, 0.38)'; // Caramelized beef
      pattyBCtx.fillStyle = 'rgb(150,150,150)';
      pattyRCtx.fillStyle = 'rgb(145,145,145)';
    } else if (k < 0.9) {
      pattyCtx.fillStyle = 'rgba(138, 72, 34, 0.32)'; // Warm seared crust
      pattyBCtx.fillStyle = 'rgb(185,185,185)';
      pattyRCtx.fillStyle = 'rgb(100,100,100)';
    } else {
      pattyCtx.fillStyle = 'rgba(182, 118, 66, 0.30)'; // Juicy glisten
      pattyBCtx.fillStyle = 'rgb(205,205,205)';
      pattyRCtx.fillStyle = 'rgb(62,62,62)';
    }
    pattyCtx.beginPath();
    pattyCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyCtx.fill();
    pattyBCtx.beginPath();
    pattyBCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyBCtx.fill();
    pattyRCtx.beginPath();
    pattyRCtx.arc(x, y, r, 0, Math.PI * 2);
    pattyRCtx.fill();
  }

  // Diagonal chargrill marks across top surface
  pattyCtx.save();
  pattyCtx.globalAlpha = 0.52;
  pattyCtx.fillStyle = '#180B06';
  for (let i = -3; i < 8; i++) {
    pattyCtx.beginPath();
    pattyCtx.rect(0, i * 82, 512, 18);
    pattyCtx.rotate(-0.08);
    pattyCtx.fill();
    pattyCtx.setTransform(1, 0, 0, 1, 0, 0);
  }
  pattyCtx.restore();

  const pattyMap = track(finalizeTexture(pattyC, true, anisotropy));
  const pattyBump = track(finalizeTexture(pattyBC, false, anisotropy));
  const pattyRough = track(finalizeTexture(pattyRC, false, anisotropy));

  // ---- 4. Melted Aged Cheddar ----
  const [cheeseC, cheeseCtx] = createCanvas(512);
  const [cheeseBC, cheeseBCtx] = createCanvas(512);
  const randCheese = mulberry32(404);

  const chGrad = cheeseCtx.createRadialGradient(256, 256, 40, 256, 256, 360);
  chGrad.addColorStop(0, '#FFB82E');
  chGrad.addColorStop(0.65, '#F59E0B');
  chGrad.addColorStop(1, '#D97706');
  cheeseCtx.fillStyle = chGrad;
  cheeseCtx.fillRect(0, 0, 512, 512);

  cheeseBCtx.fillStyle = '#808080';
  cheeseBCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 800; i++) {
    const x = randCheese() * 512;
    const y = randCheese() * 512;
    const r = 4 + randCheese() * 16;
    cheeseCtx.fillStyle =
      randCheese() > 0.5 ? 'rgba(255, 224, 130, 0.14)' : 'rgba(194, 98, 6, 0.10)';
    cheeseCtx.beginPath();
    cheeseCtx.arc(x, y, r, 0, Math.PI * 2);
    cheeseCtx.fill();
    const v = Math.floor(118 + randCheese() * 20);
    cheeseBCtx.fillStyle = `rgb(${v},${v},${v})`;
    cheeseBCtx.beginPath();
    cheeseBCtx.arc(x, y, r, 0, Math.PI * 2);
    cheeseBCtx.fill();
  }
  const cheeseMap = track(finalizeTexture(cheeseC, true, anisotropy));
  const cheeseBump = track(finalizeTexture(cheeseBC, false, anisotropy));

  // ---- 5. Fresh Crisp Green Lettuce ----
  const [letC, letCtx] = createCanvas(512);
  const [letBC, letBCtx] = createCanvas(512);
  const randLet = mulberry32(505);

  const lGrad = letCtx.createRadialGradient(256, 256, 30, 256, 256, 260);
  lGrad.addColorStop(0.0, '#BEF264'); // Pale crisp heart
  lGrad.addColorStop(0.35, '#65A30D');
  lGrad.addColorStop(0.78, '#3F8214');
  lGrad.addColorStop(1.0, '#2B6210'); // Rich vibrant leaf edge
  letCtx.fillStyle = lGrad;
  letCtx.fillRect(0, 0, 512, 512);

  letBCtx.fillStyle = '#707070';
  letBCtx.fillRect(0, 0, 512, 512);

  // Branching crisp veins
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2 + (randLet() - 0.5) * 0.1;
    letCtx.strokeStyle = 'rgba(220, 252, 160, 0.35)';
    letCtx.lineWidth = 3 + randLet() * 3;
    letCtx.beginPath();
    letCtx.moveTo(256, 256);
    const ex = 256 + Math.cos(angle) * 240;
    const ey = 256 + Math.sin(angle) * 240;
    const cx = 256 + Math.cos(angle + 0.12) * 120;
    const cy = 256 + Math.sin(angle + 0.12) * 120;
    letCtx.quadraticCurveTo(cx, cy, ex, ey);
    letCtx.stroke();

    letBCtx.strokeStyle = 'rgba(215, 215, 215, 0.55)';
    letBCtx.lineWidth = 4;
    letBCtx.beginPath();
    letBCtx.moveTo(256, 256);
    letBCtx.quadraticCurveTo(cx, cy, ex, ey);
    letBCtx.stroke();
  }
  const lettuceMap = track(finalizeTexture(letC, true, anisotropy));
  const lettuceBump = track(finalizeTexture(letBC, false, anisotropy));

  // ---- 6. Ripe Tomato Slice (Top fleshy radial cross-section) ----
  const [tomC, tomCtx] = createCanvas(512);
  tomCtx.fillStyle = '#B91C1C';
  tomCtx.fillRect(0, 0, 512, 512);

  const tGrad = tomCtx.createRadialGradient(256, 256, 20, 256, 256, 250);
  tGrad.addColorStop(0.0, '#F87171');
  tGrad.addColorStop(0.28, '#EF4444');
  tGrad.addColorStop(0.76, '#DC2626');
  tGrad.addColorStop(0.92, '#B91C1C');
  tGrad.addColorStop(1.0, '#7F1D1D');
  tomCtx.fillStyle = tGrad;
  tomCtx.beginPath();
  tomCtx.arc(256, 256, 256, 0, Math.PI * 2);
  tomCtx.fill();

  // 4 glossy seed locules
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + 0.4;
    tomCtx.save();
    tomCtx.translate(256 + Math.cos(a) * 118, 256 + Math.sin(a) * 118);
    tomCtx.rotate(a);
    tomCtx.fillStyle = 'rgba(127, 29, 29, 0.55)';
    tomCtx.beginPath();
    tomCtx.ellipse(0, 0, 54, 68, 0, 0, Math.PI * 2);
    tomCtx.fill();
    // Tiny cream-gold seeds
    tomCtx.fillStyle = '#FDE68A';
    for (let s = 0; s < 5; s++) {
      const sa = (s - 2) * 0.42;
      tomCtx.beginPath();
      tomCtx.ellipse(
        Math.cos(sa) * 18,
        Math.sin(sa) * 32,
        6,
        3.6,
        sa,
        0,
        Math.PI * 2,
      );
      tomCtx.fill();
    }
    tomCtx.restore();
  }
  const tomatoTopMap = track(finalizeTexture(tomC, true, anisotropy));

  const [tomSC, tomSCtx] = createCanvas(128);
  const tsGrad = tomSCtx.createLinearGradient(0, 0, 0, 128);
  tsGrad.addColorStop(0, '#991B1B');
  tsGrad.addColorStop(0.5, '#DC2626');
  tsGrad.addColorStop(1, '#7F1D1D');
  tomSCtx.fillStyle = tsGrad;
  tomSCtx.fillRect(0, 0, 128, 128);
  const tomatoSkinMap = track(finalizeTexture(tomSC, true, anisotropy));

  // ---- 7. Special Creamy Signature Sauce ----
  const [sauceC, sauceCtx] = createCanvas(256);
  const randSauce = mulberry32(707);
  sauceCtx.fillStyle = '#F6DFB8';
  sauceCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = randSauce() * 256;
    const y = randSauce() * 256;
    const k = randSauce();
    if (k < 0.35) {
      sauceCtx.fillStyle = 'rgba(217, 70, 20, 0.55)'; // Smoked paprika speck
      sauceCtx.beginPath();
      sauceCtx.arc(x, y, 1.3 + randSauce() * 1.4, 0, Math.PI * 2);
      sauceCtx.fill();
    } else if (k < 0.55) {
      sauceCtx.fillStyle = 'rgba(22, 101, 52, 0.45)'; // Micro herb fleck
      sauceCtx.beginPath();
      sauceCtx.arc(x, y, 1.2 + randSauce() * 1.5, 0, Math.PI * 2);
      sauceCtx.fill();
    } else {
      sauceCtx.fillStyle = 'rgba(255, 248, 232, 0.35)';
      sauceCtx.beginPath();
      sauceCtx.arc(x, y, 3 + randSauce() * 5, 0, Math.PI * 2);
      sauceCtx.fill();
    }
  }
  const sauceMap = track(finalizeTexture(sauceC, true, anisotropy, 2));

  // ---- 8. Dark Charcoal Slate Pedestal ----
  const [pedC, pedCtx] = createCanvas(512);
  const [pedRC, pedRCtx] = createCanvas(512);
  const randPed = mulberry32(808);
  const pGrad = pedCtx.createRadialGradient(256, 256, 20, 256, 256, 260);
  pGrad.addColorStop(0, '#2A2724');
  pGrad.addColorStop(0.65, '#1D1B19');
  pGrad.addColorStop(1, '#121110');
  pedCtx.fillStyle = pGrad;
  pedCtx.fillRect(0, 0, 512, 512);

  pedRCtx.fillStyle = '#909090';
  pedRCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = randPed() * 512;
    const y = randPed() * 512;
    const r = 1 + randPed() * 9;
    const v = 22 + Math.floor(randPed() * 24);
    pedCtx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    pedCtx.beginPath();
    pedCtx.arc(x, y, r, 0, Math.PI * 2);
    pedCtx.fill();
    const rv = 95 + Math.floor(randPed() * 90);
    pedRCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    pedRCtx.beginPath();
    pedRCtx.arc(x, y, r, 0, Math.PI * 2);
    pedRCtx.fill();
  }
  const pedestalMap = track(finalizeTexture(pedC, true, anisotropy));
  const pedestalRough = track(finalizeTexture(pedRC, false, anisotropy));

  // ---- 9. Soft Radial Contact Shadow ----
  const [shC, shCtx] = createCanvas(256);
  const shGrad = shCtx.createRadialGradient(128, 128, 10, 128, 128, 120);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.68)');
  shGrad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = track(finalizeTexture(shC, true, anisotropy));

  // ---- 10. Soft Warm Steam / Ambient Glow Sprite ----
  const [stC, stCtx] = createCanvas(128);
  const stGrad = stCtx.createRadialGradient(64, 64, 2, 64, 64, 60);
  stGrad.addColorStop(0, 'rgba(255, 224, 178, 0.72)');
  stGrad.addColorStop(0.45, 'rgba(255, 200, 132, 0.25)');
  stGrad.addColorStop(1, 'rgba(255, 200, 132, 0)');
  stCtx.fillStyle = stGrad;
  stCtx.fillRect(0, 0, 128, 128);
  const steamSpriteMap = track(finalizeTexture(stC, true, anisotropy));

  return {
    bunTopMap,
    bunTopBump,
    bunCrumbMap,
    pattyMap,
    pattyBump,
    pattyRough,
    cheeseMap,
    cheeseBump,
    lettuceMap,
    lettuceBump,
    tomatoTopMap,
    tomatoSkinMap,
    sauceMap,
    pedestalMap,
    pedestalRough,
    contactShadowMap,
    steamSpriteMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
