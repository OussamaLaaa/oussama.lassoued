import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PC_MODEL_URL } from '../data/phosphorData';
import {
  computeCoinTransform,
  computeFloppyTransform,
  lerp,
  samplePcKeyframe,
  type CrtScreenMode,
} from '../utils/phosphorMath';

interface PhosphorComputerCanvasProps {
  scrollProgressRef: MutableRefObject<number>;
}

const PIXEL_COIN_ART = [
  '....RRRRRR....',
  '..RRFFFFFFRR..',
  '.RFFHHHHHHFFR.',
  '.RFHFFFFFFHFR.',
  'RFHFFPPPPFFHFR',
  'RFHFPPFFPPFHFR',
  'RFHFPPFFPPFHFR',
  'RFHFPPPPPFHFR.',
  'RFHFPPFFFFHFR.',
  '.RFHFFPPFFHFR.',
  '.RFFHHHHHHFFR.',
  '..RRFFFFFFRR..',
  '....RRRRRR....',
];

function createFloppyLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1c1a19';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#ff8a3d';
  ctx.fillRect(24, 18, 208, 128);

  ctx.fillStyle = '#f2ede6';
  ctx.fillRect(24, 18, 208, 34);

  ctx.fillStyle = '#101010';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PHOSPHOR', 34, 42);

  ctx.fillStyle = '#101010';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('WORLD_01', 34, 88);
  ctx.font = 'bold 16px monospace';
  ctx.fillText('64K  OPEN', 34, 118);

  // Metal shutter on the opposite end (rotated 180° when mounted so shutter leads in)
  ctx.fillStyle = '#8f8a84';
  ctx.fillRect(62, 174, 132, 82);
  ctx.fillStyle = '#2d2a28';
  ctx.fillRect(142, 188, 30, 52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawCrtScreen(
  ctx: CanvasRenderingContext2D,
  mode: CrtScreenMode,
  t: number,
  glitchStrength: number
) {
  const w = 640;
  const h = 400;

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#050100';
  ctx.fillRect(0, 0, w, h);

  // Subtle CRT corner clip so the entire bezel edge stays opaque dark obsidian
  const r = 16;
  const pad = 0;
  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(w - pad - r, pad);
  ctx.quadraticCurveTo(w - pad, pad, w - pad, pad + r);
  ctx.lineTo(w - pad, h - pad - r);
  ctx.quadraticCurveTo(w - pad, h - pad, w - pad - r, h - pad);
  ctx.lineTo(pad + r, h - pad);
  ctx.quadraticCurveTo(pad, h - pad, pad, h - pad - r);
  ctx.lineTo(pad, pad + r);
  ctx.quadraticCurveTo(pad, pad, pad + r, pad);
  ctx.closePath();
  ctx.clip();

  const grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 360);
  grad.addColorStop(0, '#4a1a06');
  grad.addColorStop(1, '#120400');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ffb36b';
  ctx.shadowColor = '#ff5a10';
  ctx.shadowBlur = 14;

  if (mode === 'load') {
    ctx.textAlign = 'left';
    ctx.font = '700 42px "Sometype Mono", monospace';
    ctx.fillText('> LOAD WORLD', 114, 140);
    ctx.fillText('> READY', 114, 200);

    if (Math.floor(t * 2.2) % 2 === 0) {
      ctx.fillRect(116, 228, 24, 8);
    }

    ctx.globalAlpha = 0.7;
    ctx.font = '500 20px "Sometype Mono", monospace';
    ctx.fillText('DSK WORLD_01  64K OK', 116, 318);
    ctx.globalAlpha = 1;
  } else if (mode === 'logo') {
    ctx.textAlign = 'center';
    ctx.font = '700 82px "Sometype Mono", monospace';
    ctx.fillText('PHOSPHOR', w / 2, 205);

    ctx.globalAlpha = 0.75;
    ctx.font = '500 22px "Sometype Mono", monospace';
    ctx.fillText('OPEN CREATIVE WEB  v1.0', w / 2, 252);
    ctx.globalAlpha = 1;

    // 4 slanted parallelogram bars centered at y=300
    ctx.save();
    ctx.translate(w / 2 - 58, 286);
    ctx.transform(1, 0, -0.5, 1, 0, 0);
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(i * 30, 0, 22, 26);
    }
    ctx.restore();
  } else {
    // mode === 'coin': pixel flames + pixel coin + 1UP CREDIT 01
    const cols = 22;
    const cell = 13;
    const startX = (w - cols * cell) / 2;
    const baseY = 308;

    for (let i = 0; i < cols; i++) {
      const d = (i - (cols - 1) / 2) / ((cols - 1) / 2);
      const colH = Math.max(
        1,
        Math.round(
          (1 - d * d) * (9 + 3 * Math.sin(9 * t + 1.7 * i) + 2 * Math.sin(13.3 * t + 0.6 * i))
        )
      );
      for (let row = 0; row < colH; row++) {
        if (row < 3) ctx.fillStyle = '#ffd27a';
        else if (row < 7) ctx.fillStyle = '#ff8a3d';
        else ctx.fillStyle = '#d8380c';
        ctx.fillRect(startX + i * cell, baseY - (row + 1) * cell, cell - 1, cell - 1);
      }
    }

    const coinCell = 12;
    const coinW = 14 * coinCell;
    const coinX = (w - coinW) / 2;
    const coinBob = Math.sin(t * 4) * 2;
    const coinY = 98 + coinBob;

    for (let rIdx = 0; rIdx < PIXEL_COIN_ART.length; rIdx++) {
      const line = PIXEL_COIN_ART[rIdx];
      for (let cIdx = 0; cIdx < line.length; cIdx++) {
        const ch = line[cIdx];
        if (ch === '.') continue;
        if (ch === 'R') ctx.fillStyle = '#c2500e';
        else if (ch === 'F') ctx.fillStyle = '#ffb347';
        else if (ch === 'H') ctx.fillStyle = '#fff0c9';
        else ctx.fillStyle = '#fff6dc';
        ctx.fillRect(
          coinX + cIdx * coinCell,
          coinY + rIdx * coinCell,
          coinCell - 0.5,
          coinCell - 0.5
        );
      }
    }

    ctx.fillStyle = '#ffb36b';
    ctx.textAlign = 'center';
    ctx.font = '700 26px "Sometype Mono", monospace';
    ctx.fillText('1UP  CREDIT 01', w / 2, 352);
  }

  // Rolling scanlines
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  const offset = (t * 30) % 4;
  for (let y = offset; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1.6);
  }

  // Radial dark vignette
  const vig = ctx.createRadialGradient(w / 2, h / 2, 120, w / 2, h / 2, 380);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Mode transition glitch bars
  if (glitchStrength > 0.04) {
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = `rgba(255, 138, 61, ${0.55 * glitchStrength})`;
      const gy = Math.random() * h;
      const gh = 4 + Math.random() * 14;
      const gx = (Math.random() - 0.2) * w * 0.4;
      const gw = w * (0.4 + Math.random() * 0.6);
      ctx.fillRect(gx, gy, gw, gh);
    }
  }

  ctx.restore();
}

export function PhosphorComputerCanvas({
  scrollProgressRef,
}: PhosphorComputerCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 30);

    const keyLight = new THREE.DirectionalLight(0xffe1c4, 2.4);
    keyLight.position.set(-1.6, 2.4, 2.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff8a3d, 2.2);
    rimLight.position.set(2.2, 1.2, -1.8);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xff9d5c, 0.6);
    fillLight.position.set(1.5, -0.4, 2);
    scene.add(fillLight);

    const ambientLight = new THREE.AmbientLight(0x6b3a20, 0.6);
    scene.add(ambientLight);

    // Hierarchy: pcGroup -> rawGroup
    const pcGroup = new THREE.Group();
    pcGroup.rotation.order = 'YXZ';
    scene.add(pcGroup);

    const rawGroup = new THREE.Group();
    rawGroup.position.set(0.004, -0.2985, -0.045);
    pcGroup.add(rawGroup);

    // Screen canvas texture + curved CRT plane
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 640;
    screenCanvas.height = 400;
    const screenCtx = screenCanvas.getContext('2d')!;
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    const sampleDomeLocalZ = (lx: number, ly: number) =>
      -0.0077 - 0.42 * lx * lx - 0.55 * ly * ly;

    const screenGeo = new THREE.PlaneGeometry(0.484, 0.264, 72, 44);
    const posAttr = screenGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const u = posAttr.getX(i);
      const v = posAttr.getY(i);
      posAttr.setZ(i, sampleDomeLocalZ(u, v));
    }
    screenGeo.computeVertexNormals();

    const screenMat = new THREE.MeshBasicMaterial({
      map: screenTex,
      transparent: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(-0.032, 0.395, 0.108);
    screenMesh.rotation.x = -0.185;
    rawGroup.add(screenMesh);

    const screenPointLight = new THREE.PointLight(0xff6a1a, 0.45, 1.4, 1.6);
    screenPointLight.position.set(-0.032, 0.35, 0.35);
    rawGroup.add(screenPointLight);

    // Floppy disk
    const floppyTex = createFloppyLabelTexture();
    const floppyDarkMat = new THREE.MeshStandardMaterial({
      color: 0x1c1a19,
      roughness: 0.55,
      metalness: 0.1,
    });
    const floppyTopMat = new THREE.MeshStandardMaterial({
      map: floppyTex,
      roughness: 0.48,
      metalness: 0.15,
    });
    const floppyGeo = new THREE.BoxGeometry(0.112, 0.0045, 0.116);
    const floppyMesh = new THREE.Mesh(floppyGeo, [
      floppyDarkMat,
      floppyDarkMat,
      floppyTopMat,
      floppyDarkMat,
      floppyDarkMat,
      floppyDarkMat,
    ]);
    floppyMesh.rotation.order = 'YXZ';
    rawGroup.add(floppyMesh);

    // Gold coin
    const coinGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.008, 32);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffc65c,
      metalness: 1,
      roughness: 0.28,
      emissive: 0x3a1200,
    });
    const coinMesh = new THREE.Mesh(coinGeo, coinMat);
    coinMesh.rotation.x = Math.PI / 2;
    coinMesh.visible = false;
    rawGroup.add(coinMesh);

    // Coin slot bezel placeholder (adjusted once GLB raycast lands)
    const slotGroup = new THREE.Group();
    const bezelGeo = new THREE.BoxGeometry(0.11, 0.004, 0.03);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x8d877f,
      roughness: 0.5,
      metalness: 0.2,
    });
    const slotHoleGeo = new THREE.BoxGeometry(0.092, 0.005, 0.011);
    const slotHoleMat = new THREE.MeshBasicMaterial({ color: 0x060504 });
    slotGroup.add(new THREE.Mesh(bezelGeo, bezelMat));
    slotGroup.add(new THREE.Mesh(slotHoleGeo, slotHoleMat));
    slotGroup.position.set(-0.02, 0.597, -0.12);
    rawGroup.add(slotGroup);

    let monitorTopY = 0.592;
    let gltfRoot: THREE.Object3D | null = null;
    let disposed = false;

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(
      PC_MODEL_URL,
      (gltf) => {
        if (disposed) return;
        gltfRoot = gltf.scene;
        rawGroup.add(gltfRoot);

        rawGroup.updateMatrixWorld(true);
        const worldOrigin = rawGroup.localToWorld(new THREE.Vector3(-0.02, 1.5, -0.12));
        const worldTarget = rawGroup.localToWorld(new THREE.Vector3(-0.02, -0.5, -0.12));
        const worldDir = worldTarget.sub(worldOrigin).normalize();
        const raycaster = new THREE.Raycaster(worldOrigin, worldDir);
        const hits = raycaster.intersectObject(gltfRoot, true);
        if (hits.length > 0) {
          const localHit = rawGroup.worldToLocal(hits[0].point.clone());
          monitorTopY = localHit.y;
          slotGroup.position.set(-0.02, monitorTopY + 0.002, -0.12);
        }

        // Conform CRT screen mesh vertices onto the GLB curved glass cavity via a fast 2D spatial grid (<5ms)
        screenMesh.updateMatrixWorld(true);
        const invScreenMat = new THREE.Matrix4().copy(screenMesh.matrixWorld).invert();
        const toScreenLocal = new THREE.Matrix4();
        const vA = new THREE.Vector3();
        const vB = new THREE.Vector3();
        const vC = new THREE.Vector3();
        const e1 = new THREE.Vector3();
        const e2 = new THREE.Vector3();
        const triNormal = new THREE.Vector3();

        const GRID_W = 24;
        const GRID_H = 16;
        const MIN_X = -0.26;
        const MAX_X = 0.26;
        const MIN_Y = -0.15;
        const MAX_Y = 0.15;

        interface ScreenTri {
          ax: number; ay: number; az: number;
          bx: number; by: number; bz: number;
          cx: number; cy: number; cz: number;
          nz: number;
        }
        const cells: ScreenTri[][] = Array.from({ length: GRID_W * GRID_H }, () => []);

        gltfRoot.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
          const geom = obj.geometry as THREE.BufferGeometry;
          const gPos = geom.attributes.position;
          if (!gPos) return;

          toScreenLocal.multiplyMatrices(invScreenMat, obj.matrixWorld);
          const idx = geom.index;
          const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(gPos.count / 3);

          for (let t = 0; t < triCount; t++) {
            const i0 = idx ? idx.getX(t * 3) : t * 3;
            const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
            const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

            vA.fromBufferAttribute(gPos, i0).applyMatrix4(toScreenLocal);
            vB.fromBufferAttribute(gPos, i1).applyMatrix4(toScreenLocal);
            vC.fromBufferAttribute(gPos, i2).applyMatrix4(toScreenLocal);

            const tMinX = Math.min(vA.x, vB.x, vC.x);
            const tMaxX = Math.max(vA.x, vB.x, vC.x);
            const tMinY = Math.min(vA.y, vB.y, vC.y);
            const tMaxY = Math.max(vA.y, vB.y, vC.y);
            const tMaxZ = Math.max(vA.z, vB.z, vC.z);
            const tMinZ = Math.min(vA.z, vB.z, vC.z);

            if (tMaxX < MIN_X || tMinX > MAX_X || tMaxY < MIN_Y || tMinY > MAX_Y) continue;
            if (tMaxZ < -0.05 || tMinZ > 0.04) continue;

            e1.subVectors(vB, vA);
            e2.subVectors(vC, vA);
            triNormal.crossVectors(e1, e2);
            const len = triNormal.length();
            if (len < 1e-8) continue;
            const nz = triNormal.z / len;
            if (nz <= 0) continue;

            const tri: ScreenTri = {
              ax: vA.x, ay: vA.y, az: vA.z,
              bx: vB.x, by: vB.y, bz: vB.z,
              cx: vC.x, cy: vC.y, cz: vC.z,
              nz,
            };

            const gx0 = Math.max(0, Math.floor(((tMinX - MIN_X) / (MAX_X - MIN_X)) * GRID_W));
            const gx1 = Math.min(GRID_W - 1, Math.floor(((tMaxX - MIN_X) / (MAX_X - MIN_X)) * GRID_W));
            const gy0 = Math.max(0, Math.floor(((tMinY - MIN_Y) / (MAX_Y - MIN_Y)) * GRID_H));
            const gy1 = Math.min(GRID_H - 1, Math.floor(((tMaxY - MIN_Y) / (MAX_Y - MIN_Y)) * GRID_H));
            for (let gy = gy0; gy <= gy1; gy++) {
              for (let gx = gx0; gx <= gx1; gx++) {
                cells[gy * GRID_W + gx].push(tri);
              }
            }
          }
        });

        for (let i = 0; i < posAttr.count; i++) {
          const lx = posAttr.getX(i);
          const ly = posAttr.getY(i);
          const gx = Math.max(0, Math.min(GRID_W - 1, Math.floor(((lx - MIN_X) / (MAX_X - MIN_X)) * GRID_W)));
          const gy = Math.max(0, Math.min(GRID_H - 1, Math.floor(((ly - MIN_Y) / (MAX_Y - MIN_Y)) * GRID_H)));
          const bucket = cells[gy * GRID_W + gx];

          let bestZ = -Infinity;
          let bestNz = 0;

          for (let k = 0; k < bucket.length; k++) {
            const tr = bucket[k];
            const denom = (tr.by - tr.cy) * (tr.ax - tr.cx) + (tr.cx - tr.bx) * (tr.ay - tr.cy);
            if (Math.abs(denom) < 1e-10) continue;
            const w1 = ((tr.by - tr.cy) * (lx - tr.cx) + (tr.cx - tr.bx) * (ly - tr.cy)) / denom;
            const w2 = ((tr.cy - tr.ay) * (lx - tr.cx) + (tr.ax - tr.cx) * (ly - tr.cy)) / denom;
            const w3 = 1 - w1 - w2;
            if (w1 >= -1e-4 && w2 >= -1e-4 && w3 >= -1e-4) {
              const zHit = w1 * tr.az + w2 * tr.bz + w3 * tr.cz;
              if (zHit > bestZ) {
                bestZ = zHit;
                bestNz = tr.nz;
              }
            }
          }

          if (bestZ > -Infinity) {
            if (bestZ > -0.048 && bestZ <= 0.006 && bestNz >= 0.35) {
              posAttr.setZ(i, bestZ + 0.0016);
            } else {
              posAttr.setZ(i, Math.min(sampleDomeLocalZ(lx, ly), bestZ) - 0.003);
            }
          }
        }
        posAttr.needsUpdate = true;
        screenGeo.computeVertexNormals();
        screenGeo.computeBoundingBox();
        screenGeo.computeBoundingSphere();
      },
      undefined,
      (err) => {
        console.warn('GLB load warning:', err);
      }
    );

    const updateSize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      const aspect = w / h;
      const isDesktop = window.innerWidth >= 991;
      const dist = isDesktop
        ? aspect < 0.75
          ? 3.45
          : 3.05
        : aspect >= 1
          ? 2.75
          : 3.0;
      camera.aspect = aspect;
      camera.position.set(0, 0.34 * dist, dist);
      camera.lookAt(0, isDesktop ? -0.03 : -0.02, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    updateSize();
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(host);
    window.addEventListener('resize', updateSize, { passive: true });

    // Animation loop + IntersectionObserver pause
    let inView = true;
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(host);

    const damped = {
      rotY: -0.78,
      rotX: 0.16,
      y: 0,
      scale: 0.94,
      floppy: 0,
      coin: 0,
    };

    let lastMode: CrtScreenMode = 'load';
    let glitchStrength = 0;
    let lastDrawCanvasTime = 0;
    let lastFrameTime = performance.now();
    let rafId = 0;
    let swTimerId = 0;

    const afterDraw = (delayMs: number, cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        swTimerId = window.setTimeout(cb, delayMs);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          swTimerId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          swTimerId = window.setTimeout(cb, delayMs);
        }
      };
      poll();
    };

    const tick = (now: number) => {
      if (disposed) return;

      if (!inView) {
        if (isSoftwareGl) {
          swTimerId = window.setTimeout(() => tick(performance.now()), 200);
        } else {
          rafId = window.requestAnimationFrame(tick);
        }
        return;
      }

      const dt = Math.min(50, Math.max(1, now - lastFrameTime));
      lastFrameTime = now;
      const tSec = now * 0.001;

      const target = samplePcKeyframe(scrollProgressRef.current);
      if (target.screenMode !== lastMode) {
        lastMode = target.screenMode;
        glitchStrength = 1;
      }

      const k = 1 - Math.pow(1 - 0.085, dt / 16.7);
      const kProp = Math.min(1, k * 1.3);

      damped.rotY = lerp(damped.rotY, target.rotY, k);
      damped.rotX = lerp(damped.rotX, target.rotX, k);
      damped.y = lerp(damped.y, target.y, k);
      damped.scale = lerp(damped.scale, target.scale, k);
      damped.floppy = lerp(damped.floppy, target.floppyProgress, kProp);
      damped.coin = lerp(damped.coin, target.coinProgress, kProp);

      const isSettled =
        Math.abs(target.rotY - damped.rotY) < 0.004 &&
        Math.abs(target.rotX - damped.rotX) < 0.004 &&
        Math.abs(target.y - damped.y) < 0.004 &&
        Math.abs(target.floppyProgress - damped.floppy) < 0.004 &&
        Math.abs(target.coinProgress - damped.coin) < 0.004 &&
        glitchStrength < 0.02;

      const floatY = prefersReducedMotion ? 0 : 0.012 * Math.sin(1.4 * tSec);
      const floatZ = prefersReducedMotion ? 0 : 0.012 * Math.sin(0.9 * tSec);

      pcGroup.rotation.set(damped.rotX, damped.rotY, floatZ);
      pcGroup.position.set(0, damped.y + floatY, 0);
      pcGroup.scale.setScalar(damped.scale);

      const floppy = computeFloppyTransform(damped.floppy, tSec);
      floppyMesh.visible = floppy.visible;
      floppyMesh.position.set(floppy.x, floppy.y, floppy.z);
      floppyMesh.rotation.set(floppy.rotX, floppy.rotY + Math.PI, floppy.rotZ);

      const coin = computeCoinTransform(damped.coin, monitorTopY);
      coinMesh.visible = coin.visible;
      coinMesh.position.set(coin.x, coin.y, coin.z);
      coinMesh.rotation.set(Math.PI / 2, coin.rotY, 0);

      screenPointLight.intensity = 0.45 + 0.1 * Math.sin(7 * tSec) + glitchStrength * 0.6;

      const canvasInterval = isSoftwareGl ? 180 : 41;
      if (now - lastDrawCanvasTime >= canvasInterval) {
        lastDrawCanvasTime = now;
        drawCrtScreen(screenCtx, lastMode, tSec, glitchStrength);
        screenTex.needsUpdate = true;
        glitchStrength *= 0.85;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(isSettled ? 220 : 80, () => tick(performance.now()));
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    // Initial screen paint + kick off loop
    drawCrtScreen(screenCtx, 'load', 0, 0);
    screenTex.needsUpdate = true;

    if (isSoftwareGl) {
      swTimerId = window.setTimeout(() => tick(performance.now()), 40);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (swTimerId) window.clearTimeout(swTimerId);
      io.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateSize);

      screenGeo.dispose();
      screenMat.dispose();
      screenTex.dispose();
      floppyGeo.dispose();
      floppyDarkMat.dispose();
      floppyTopMat.dispose();
      floppyTex.dispose();
      coinGeo.dispose();
      coinMat.dispose();
      bezelGeo.dispose();
      bezelMat.dispose();
      slotHoleGeo.dispose();
      slotHoleMat.dispose();
      envTarget.dispose();

      if (gltfRoot) {
        gltfRoot.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material?.dispose();
            }
          }
        });
      }

      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef]);

  return <div ref={hostRef} className="w-full h-full" />;
}
