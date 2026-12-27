import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import gsap from 'gsap';
import { ArrowRight, Play, Sparkles } from 'lucide-react';
import fallbackBurgerImg from '../assets/images/dish_smash_burger_1798013795285.jpg';
import { buildGourmetBurger, type BurgerAssemblyRefs } from './burgerIntro/burgerModel.ts';

interface BurgerIntroOverlayProps {
  brandName: string;
  onComplete: () => void;
}

const SOFTWARE_GL_RE = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return SOFTWARE_GL_RE.test(rendererStr);
  } catch {
    return true;
  }
}

function prefersReducedMotion(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export const BurgerIntroOverlay: React.FC<BurgerIntroOverlayProps> = ({
  brandName,
  onComplete,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const exitingRef = useRef(false);
  const completedRef = useRef(false);

  const [reducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const [webglFailed, setWebglFailed] = useState(false);
  const [copyVisible, setCopyVisible] = useState<boolean>(() => prefersReducedMotion());
  const [isExiting, setIsExiting] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState<string>(() =>
    prefersReducedMotion() ? 'Signature Craft' : 'Artisan brioche',
  );

  const triggerExit = useCallback(() => {
    if (exitingRef.current || completedRef.current) return;
    exitingRef.current = true;
    setIsExiting(true);
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }, 520);
  }, [onComplete]);

  // Allow Escape key to skip intro smoothly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerExit();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerExit]);

  // Lock body scroll while intro overlay is mounted
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Three.js + GSAP cinematic assembly stage
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      setCopyVisible(true);
      return;
    }

    const getSize = () => ({
      w: Math.max(1, mount.clientWidth || window.innerWidth),
      h: Math.max(1, mount.clientHeight || window.innerHeight),
    });

    const initialSize = getSize();
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialSize.w, initialSize.h, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
      setCopyVisible(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    // Scene & luxurious dark charcoal studio atmosphere
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#121110');
    scene.fog = new THREE.FogExp2('#121110', 0.042);

    // Camera with dynamic aspect framing so mobile portrait never clips exploded stack
    const camera = new THREE.PerspectiveCamera(34, initialSize.w / initialSize.h, 0.1, 60);
    const camState = {
      distScale: 1.0,
      lookY: 1.15,
      camYOffset: 1.1,
    };

    const getResponsiveDistance = (aspect: number) => {
      if (aspect < 0.72) return 12.6;
      if (aspect < 1.0) return 10.6;
      if (aspect < 1.35) return 8.8;
      return 7.6;
    };

    const updateCameraProjection = () => {
      const { w, h } = getSize();
      const aspect = w / h;
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    };

    // Mandatory studio environment reflections (works on both GPU and software GL)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Subtle dark charcoal studio floor plane below pedestal
    const floorGeo = new THREE.CircleGeometry(18, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#171513',
      roughness: 0.78,
      metalness: 0.18,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.27;
    floor.receiveShadow = true;
    scene.add(floor);

    // Studio Lighting Rig
    const hemi = new THREE.HemisphereLight('#F3EAE0', '#1E1A16', 0.55);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF0D4', 2.65);
    keyLight.position.set(4.5, 8.2, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -4.2;
      keyLight.shadow.camera.right = 4.2;
      keyLight.shadow.camera.top = 4.8;
      keyLight.shadow.camera.bottom = -2.8;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Warm golden rim light sculpting the sesame crown & sauce sheen from behind
    const rimLight = new THREE.DirectionalLight('#F5B763', 1.65);
    rimLight.position.set(-4.6, 4.2, -5.0);
    scene.add(rimLight);

    // Subtle cool studio edge fill for appetizing contrast
    const fillLight = new THREE.DirectionalLight('#C7D6EA', 0.58);
    fillLight.position.set(-5.2, 2.2, 3.8);
    scene.add(fillLight);

    // GPU-only studio softboxes for food commercial glossy clearcoat highlights
    const rectLights: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const warmSoftbox = new THREE.RectAreaLight('#FFEAD0', 3.4, 5.5, 3.2);
      warmSoftbox.position.set(4.2, 4.0, 2.8);
      warmSoftbox.lookAt(0, 1.3, 0);
      scene.add(warmSoftbox);
      rectLights.push(warmSoftbox);

      const coolStrip = new THREE.RectAreaLight('#DDE7F5', 1.9, 2.2, 6.2);
      coolStrip.position.set(-4.6, 2.8, 0.8);
      coolStrip.lookAt(0, 1.2, 0);
      scene.add(coolStrip);
      rectLights.push(coolStrip);
    }

    // Build realistic procedural 3D gourmet burger
    const anisotropy = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const burger: BurgerAssemblyRefs = buildGourmetBurger(anisotropy);
    scene.add(burger.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const { restY } = burger;
    const steamAttr = burger.steamParticles.geometry.attributes.position as THREE.BufferAttribute;
    const steamCount = burger.steamBaseY.length;
    const steamBase = burger.steamBaseY;
    const shadowMat = burger.contactShadow.material as THREE.MeshBasicMaterial;
    const steamMat = burger.steamParticles.material as THREE.PointsMaterial;

    // Collect references to every ingredient layer
    const layers = {
      bottomBun: burger.bottomBun,
      lettuce: burger.lettuce,
      tomatoes: burger.tomatoes,
      patty: burger.patty,
      cheese: burger.cheese,
      sauce: burger.sauce,
      topBun: burger.topBun,
    };

    const setAllVisible = (visible: boolean) => {
      layers.bottomBun.visible = visible;
      layers.lettuce.visible = visible;
      layers.tomatoes.visible = visible;
      layers.patty.visible = visible;
      layers.cheese.visible = visible;
      layers.sauce.visible = visible;
      layers.topBun.visible = visible;
    };

    // Subtle idle float amplitude (only active during exploded stage)
    const floatState = { amp: 0, heroSpin: 0 };

    if (reducedMotion) {
      // Calm static presentation respecting prefers-reduced-motion
      setAllVisible(true);
      layers.bottomBun.position.y = restY.bottomBun;
      layers.lettuce.position.y = restY.lettuce;
      layers.tomatoes.position.y = restY.tomatoes;
      layers.patty.position.y = restY.patty;
      layers.cheese.position.y = restY.cheese;
      layers.sauce.position.y = restY.sauce;
      layers.topBun.position.y = restY.topBun;
      burger.root.rotation.y = 0.45;
      shadowMat.opacity = 0.65;
      steamMat.opacity = 0.14;
      camState.distScale = 0.94;
      camState.lookY = 1.05;
      camState.camYOffset = 0.85;
      setCopyVisible(true);
    } else {
      // Hide lower ingredients initially so golden sesame top bun opens alone in center
      setAllVisible(false);
      layers.topBun.visible = true;
      layers.topBun.position.set(0, 2.35, 0);
      layers.topBun.rotation.set(0.08, -0.35, 0.04);
      layers.topBun.scale.setScalar(0.92);

      // Prepare other ingredients offscreen / compact for dramatic reveal into exploded stack
      layers.bottomBun.position.set(0, -1.65, 0);
      layers.bottomBun.scale.setScalar(0.85);
      layers.lettuce.position.set(0, -0.9, 0);
      layers.lettuce.scale.setScalar(0.85);
      layers.tomatoes.position.set(0, -0.1, 0);
      layers.tomatoes.rotation.set(0, -0.9, 0);
      layers.tomatoes.scale.setScalar(0.85);
      layers.patty.position.set(0, 0.7, 0);
      layers.patty.scale.setScalar(0.85);
      layers.cheese.position.set(0, 1.5, 0);
      layers.cheese.rotation.set(0.08, -0.45, -0.06);
      layers.cheese.scale.setScalar(0.85);
      layers.sauce.position.set(0, 2.15, 0);
      layers.sauce.scale.setScalar(0.65);

      shadowMat.opacity = 0.12;
      steamMat.opacity = 0.0;
      burger.root.rotation.y = -0.32;

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
      });
      timelineRef.current = tl;

      // Sync thin bottom progress indicator across ~13.2s cinematic run
      if (progressBarRef.current) {
        gsap.set(progressBarRef.current, { scaleX: 0, transformOrigin: 'left center' });
        tl.to(progressBarRef.current, { scaleX: 1, duration: 13.4, ease: 'none' }, 0);
      }

      // ---- Act 1: Golden sesame top bun floats into the studio spotlight (0.0s - 1.5s) ----
      tl.to(
        layers.topBun.position,
        { y: 1.55, duration: 1.25, ease: 'power2.out' },
        0.1,
      )
        .to(
          layers.topBun.rotation,
          { x: 0.02, y: 0.25, z: -0.02, duration: 1.35, ease: 'power2.out' },
          0.1,
        )
        .to(
          layers.topBun.scale,
          { x: 1, y: 1, z: 1, duration: 1.15, ease: 'back.out(1.2)' },
          0.1,
        );

      // ---- Act 2: Exploded 3D view fanning every ingredient cleanly apart (1.5s - 3.3s) ----
      tl.call(
        () => {
          setAllVisible(true);
          setPhaseLabel('Exploded Craft View');
        },
        undefined,
        1.48,
      )
        .to(camState, { distScale: 1.16, lookY: 1.92, camYOffset: 1.15, duration: 1.3, ease: 'power2.inOut' }, 1.5)
        .to(floatState, { amp: 0.06, duration: 0.8, ease: 'power2.out' }, 1.7)
        .to(layers.topBun.position, { y: 4.18, duration: 1.1, ease: 'power3.out' }, 1.55)
        .to(layers.sauce.position, { y: 3.45, duration: 1.05, ease: 'power3.out' }, 1.6)
        .to(layers.sauce.scale, { x: 1, y: 1, z: 1, duration: 0.9, ease: 'back.out(1.3)' }, 1.62)
        .to(layers.cheese.position, { y: 2.75, duration: 1.02, ease: 'power3.out' }, 1.65)
        .to(layers.cheese.scale, { x: 1, y: 1, z: 1, duration: 0.9 }, 1.65)
        .to(layers.patty.position, { y: 1.96, duration: 1.0, ease: 'power3.out' }, 1.7)
        .to(layers.patty.scale, { x: 1, y: 1, z: 1, duration: 0.9 }, 1.7)
        .to(layers.tomatoes.position, { y: 1.24, duration: 0.98, ease: 'power3.out' }, 1.75)
        .to(layers.tomatoes.scale, { x: 1, y: 1, z: 1, duration: 0.9 }, 1.75)
        .to(layers.lettuce.position, { y: 0.64, duration: 0.95, ease: 'power3.out' }, 1.8)
        .to(layers.lettuce.scale, { x: 1, y: 1, z: 1, duration: 0.9 }, 1.8)
        .to(layers.bottomBun.position, { y: 0.08, duration: 0.92, ease: 'power3.out' }, 1.85)
        .to(layers.bottomBun.scale, { x: 1, y: 1, z: 1, duration: 0.85 }, 1.85)
        .to(burger.root.rotation, { y: 0.55, duration: 1.9, ease: 'power1.inOut' }, 1.55);

      // ---- Act 3: Physics-based sequential assembly (3.5s - 7.5s) ----
      tl.to(floatState, { amp: 0, duration: 0.4 }, 3.45)
        .to(camState, { distScale: 0.96, lookY: 1.12, camYOffset: 0.92, duration: 3.4, ease: 'power2.inOut' }, 3.5);

      // 1. Bottom bun seats firmly on the slate plinth
      tl.call(() => setPhaseLabel('Toasted Brioche Base'), undefined, 3.55)
        .to(layers.bottomBun.position, { y: restY.bottomBun, duration: 0.48, ease: 'bounce.out' }, 3.55)
        .to(shadowMat, { opacity: 0.52, duration: 0.45 }, 3.6);

      // 2. Crisp green lettuce gently drops onto the bun
      tl.call(() => setPhaseLabel('Crisp Garden Lettuce'), undefined, 4.02)
        .to(layers.lettuce.position, { y: restY.lettuce, duration: 0.62, ease: 'power2.out' }, 4.02)
        .to(layers.lettuce.rotation, { y: 0.12, duration: 0.62, ease: 'power2.out' }, 4.02);

      // 3. Ripe tomato slices rotate and settle naturally
      tl.call(() => setPhaseLabel('Vine-Ripened Tomatoes'), undefined, 4.55)
        .to(layers.tomatoes.position, { y: restY.tomatoes, duration: 0.58, ease: 'back.out(1.25)' }, 4.55)
        .to(layers.tomatoes.rotation, { y: 0.15, duration: 0.62, ease: 'power2.out' }, 4.55);

      // 4. Juicy chargrilled patty lands with subtle weighty squash
      tl.call(() => setPhaseLabel('Flame-Grilled Patty'), undefined, 5.1)
        .to(layers.patty.position, { y: restY.patty, duration: 0.46, ease: 'power4.in' }, 5.1)
        .to(
          layers.patty.scale,
          { x: 1.045, y: 0.92, z: 1.045, duration: 0.12, ease: 'power2.out' },
          5.55,
        )
        .to(
          layers.patty.scale,
          { x: 1, y: 1, z: 1, duration: 0.28, ease: 'elastic.out(1, 0.55)' },
          5.67,
        )
        .to(shadowMat, { opacity: 0.64, duration: 0.25 }, 5.55);

      // 5. Melted aged cheddar slowly descends and drapes over the sizzling patty
      tl.call(() => setPhaseLabel('Melted Aged Cheddar'), undefined, 5.82)
        .to(layers.cheese.position, { y: restY.cheese, duration: 0.68, ease: 'power2.out' }, 5.82)
        .to(layers.cheese.rotation, { x: 0, y: 0.1, z: 0, duration: 0.68, ease: 'power2.out' }, 5.82);

      // 6. Special creamy house sauce swirls and spreads across
      tl.call(() => setPhaseLabel('House Creamy Sauce'), undefined, 6.42)
        .to(layers.sauce.position, { y: restY.sauce, duration: 0.52, ease: 'power2.out' }, 6.42)
        .to(layers.sauce.rotation, { y: Math.PI * 0.45, duration: 0.62, ease: 'power2.out' }, 6.42)
        .to(steamMat, { opacity: 0.22, duration: 0.9 }, 6.2);

      // 7. Golden sesame top bun crowns the burger with crisp settle
      tl.call(() => setPhaseLabel('Golden Sesame Crown'), undefined, 6.95)
        .to(layers.topBun.position, { y: restY.topBun, duration: 0.56, ease: 'power3.in' }, 6.95)
        .to(layers.topBun.rotation, { x: 0, y: 0, z: 0, duration: 0.56, ease: 'power2.out' }, 6.95)
        .to(
          layers.topBun.scale,
          { x: 1.03, y: 0.94, z: 1.03, duration: 0.11, ease: 'power2.out' },
          7.5,
        )
        .to(
          layers.topBun.scale,
          { x: 1, y: 1, z: 1, duration: 0.3, ease: 'elastic.out(1, 0.55)' },
          7.61,
        )
        .to(shadowMat, { opacity: 0.72, duration: 0.3 }, 7.5);

      // ---- Act 4: Full 360-degree hero rotation + elegant typography reveal (7.8s - 13.4s) ----
      tl.call(
        () => {
          setPhaseLabel('Freshly Made');
          setCopyVisible(true);
        },
        undefined,
        7.85,
      )
        .to(camState, { distScale: 0.92, lookY: 1.02, camYOffset: 0.78, duration: 1.4, ease: 'power2.out' }, 7.8)
        .to(burger.root.rotation, { y: 0.55 + Math.PI * 2, duration: 5.5, ease: 'power1.inOut' }, 7.85)
        .call(() => triggerExit(), undefined, 13.6);
    }

    // Continuous render loop (zero allocations per frame)
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    const gl = renderer.getContext();
    const startTime = performance.now();

    const afterDraw = (next: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        rafId = window.requestAnimationFrame(next);
        return;
      }
      // Pace software WebGL via fenceSync so headless/software devices stay responsive
      const gl2 = gl as WebGL2RenderingContext;
      if (typeof gl2.fenceSync === 'function' && gl2.SYNC_GPU_COMMANDS_COMPLETE) {
        const fence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        if (fence) {
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(fence);
              return;
            }
            const status = gl2.getSyncParameter(fence, gl2.SYNC_STATUS);
            if (status === gl2.SIGNALED || status === gl2.UNSIGNALED) {
              if (status === gl2.SIGNALED) {
                gl2.deleteSync(fence);
                timerId = window.setTimeout(next, 80);
                return;
              }
            } else {
              gl2.deleteSync(fence);
              timerId = window.setTimeout(next, 80);
              return;
            }
            timerId = window.setTimeout(poll, 5);
          };
          timerId = window.setTimeout(poll, 5);
          return;
        }
      }
      timerId = window.setTimeout(next, 80);
    };

    const tick = () => {
      if (disposed) return;
      const elapsed = (performance.now() - startTime) * 0.001;

      // Update camera smoothly for current viewport aspect ratio
      const aspect = Math.max(0.4, camera.aspect);
      const baseDist = getResponsiveDistance(aspect) * camState.distScale;
      const swayX = reducedMotion ? 0 : Math.sin(elapsed * 0.35) * 0.22;
      camera.position.set(swayX, camState.lookY + camState.camYOffset, baseDist);
      camera.lookAt(0, camState.lookY, 0);

      // Gentle upward drifting warm steam & spice bokeh motes
      if (!reducedMotion && steamMat.opacity > 0.01) {
        for (let i = 0; i < steamCount; i++) {
          const drift = ((elapsed * 0.28 + i * 0.37) % 2.4);
          steamAttr.setY(i, steamBase[i] + drift * 0.55);
        }
        steamAttr.needsUpdate = true;
        burger.steamParticles.rotation.y = elapsed * 0.08;
      }

      // Subtle breathing levitation only during exploded showcase
      if (floatState.amp > 0.001) {
        const amp = floatState.amp;
        layers.topBun.position.y += Math.sin(elapsed * 2.2) * amp * 0.05;
        layers.sauce.position.y += Math.sin(elapsed * 2.0 + 0.8) * amp * 0.04;
        layers.cheese.position.y += Math.sin(elapsed * 2.1 + 1.6) * amp * 0.04;
        layers.patty.position.y += Math.sin(elapsed * 1.9 + 2.4) * amp * 0.04;
        layers.tomatoes.position.y += Math.sin(elapsed * 2.3 + 3.2) * amp * 0.035;
      }

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    const onResize = () => {
      updateCameraProjection();
    };
    window.addEventListener('resize', onResize);

    // Kick off first frame
    tick();

    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      if (timelineRef.current) {
        timelineRef.current.kill();
        timelineRef.current = null;
      }
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      burger.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      rectLights.forEach((l) => l.dispose());
      if (scene.environment) scene.environment.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion, triggerExit]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${brandName} cinematic burger intro`}
      className={`fixed inset-0 z-50 bg-[#121110] text-[#FAF3E8] overflow-hidden transition-opacity duration-500 ease-out ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Isolated full-viewport 3D WebGL stage */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Warm studio radial vignette framing the dark charcoal stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 44%, rgba(212,165,89,0.08) 0%, rgba(18,17,16,0.18) 54%, rgba(10,9,8,0.82) 100%)',
        }}
      />

      {/* Graceful fallback if WebGL is unavailable */}
      {webglFailed && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#121110] p-6">
          <div className="relative w-full max-w-md aspect-square rounded-3xl overflow-hidden border border-[#D4A559]/25 shadow-2xl">
            <img
              src={fallbackBurgerImg}
              alt={`${brandName} signature burger`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121110] via-[#121110]/20 to-transparent" />
          </div>
        </div>
      )}

      {/* Top minimal chrome: brand mark + Skip Intro button (NO backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-0 inset-x-0 z-10 flex items-center justify-between px-5 sm:px-8 pt-5 sm:pt-7">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-2 w-2 rounded-full bg-[#D4A559]" aria-hidden="true" />
          <span className="text-[11px] sm:text-xs font-semibold tracking-[0.26em] uppercase text-[#E8D5B5]">
            {brandName}
          </span>
        </div>

        <button
          type="button"
          onClick={triggerExit}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#D4A559]/45 bg-[#1C1917]/90 hover:bg-[#D4A559] text-[#F5E6CC] hover:text-[#121110] px-4 py-2 text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase transition-colors cursor-pointer"
        >
          <span>Skip Intro</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Subtle live craft chapter indicator (quiet above bottom copy) */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center text-center px-6 pb-8 sm:pb-12 pt-16`}
        style={{
          background:
            'linear-gradient(to top, rgba(12,11,10,0.92) 0%, rgba(12,11,10,0.52) 55%, rgba(12,11,10,0) 100%)',
        }}
      >
        {/* Phase micro-label before final headline lands */}
        {!copyVisible && (
          <div className="mb-3 inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.22em] uppercase text-[#D4A559]">
            <Sparkles className="w-3 h-3" />
            <span>{phaseLabel}</span>
          </div>
        )}

        {/* Final headline & CTA revealed after assembly */}
        <div
          className={`flex flex-col items-center transition-all duration-700 ease-out ${
            copyVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
          }`}
        >
          <p className="mb-2 text-[10px] sm:text-[11px] font-semibold tracking-[0.3em] uppercase text-[#D4A559]">
            {brandName.toUpperCase()} SIGNATURE KITCHEN
          </p>
          <h1 className="font-display text-2xl sm:text-4xl md:text-[42px] font-bold tracking-[0.06em] leading-tight text-[#FAF3E8] max-w-3xl">
            FRESHLY MADE. PERFECTLY SERVED.
          </h1>

          <div className="mt-5 sm:mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={triggerExit}
              className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-[#D4A559] hover:bg-[#E4BB73] text-[#121110] px-7 py-3 text-xs sm:text-sm font-bold tracking-[0.16em] uppercase shadow-xl transition-all hover:scale-[1.02] cursor-pointer"
            >
              <span>EXPLORE OUR MENU</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quiet fallback hint while assembling so mobile users know it's interactive */}
        {!copyVisible && (
          <button
            type="button"
            onClick={triggerExit}
            className="pointer-events-auto mt-1 inline-flex items-center gap-1.5 text-[11px] text-[#A89F91] hover:text-[#FAF3E8] transition-colors cursor-pointer"
          >
            <Play className="w-3 h-3" />
            <span>Enter kitchen menu anytime</span>
          </button>
        )}
      </div>

      {/* Ultra-thin golden timeline progress edge */}
      {!reducedMotion && !webglFailed && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 z-20 h-[2px] bg-[#292524]"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-gradient-to-r from-[#C2410C] via-[#D4A559] to-[#F5E6CC]"
          />
        </div>
      )}
    </div>
  );
};
