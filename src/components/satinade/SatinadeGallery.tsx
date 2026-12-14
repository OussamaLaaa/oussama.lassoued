import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  SATINADE_PRINTS,
  SATINADE_SHEET_URL,
  type SatinadePrint,
} from '../../data/satinadeData';
import {
  computeCameraVectors,
  computeDiveCameraPose,
  computeDomCropStyle,
  computeFocusPose,
  computeSlotSnapAngle,
  computeWalkOffset,
  computeWalkPose,
  computeWebGLCrop,
  easeOutCubic,
  easeOutExpo,
  easeOutQuad,
  easeOutQuart,
  INNER_PRINT_COUNT,
  OUTER_PRINT_COUNT,
  PRINT_ART_HEIGHT,
  PRINT_ART_WIDTH,
  PRINT_CENTER_Y,
  PRINT_HEIGHT,
  PRINT_WIDTH,
  ROOM_INNER_RADIUS,
  ROOM_OUTER_RADIUS,
  ROOM_WALL_HEIGHT,
  WALK_STEP_RAD,
  wrapShortAngle,
  type CameraPose,
} from '../../utils/satinadeMath';
import { SatinadeBagDrawer, type SatinadeBagItem } from './SatinadeBagDrawer';
import { SatinadeCropThumb } from './SatinadeCropThumb';
import {
  SatinadeProductPage,
  type SelectedPrintOptions,
} from './SatinadeProductPage';

const SMALL_SCREEN_QUERY =
  '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)';

interface PrintInstanceRef {
  printIdx: number;
  th: number;
  wall: 'outer' | 'inner';
  group: THREE.Group;
  plane: THREE.Mesh;
}

interface FocusTarget {
  printIdx: number;
  th: number;
  wall: 'outer' | 'inner';
}

interface GlideState {
  startTime: number;
  durationMs: number;
  from: CameraPose;
  to: CameraPose;
}

export interface SatinadeDiveHandle {
  setDiveProgress: (progress: number) => void;
}

interface SatinadeGalleryProps {
  mounted: boolean;
  active: boolean;
  diveOpen?: boolean;
  diveHandleRef?: React.RefObject<SatinadeDiveHandle | null>;
  clipPath?: string;
  onPreviewCapture?: (dataUrl: string) => void;
  onExitToPortfolio?: () => void;
  onSheetOpenChange?: (open: boolean) => void;
  resetViewRef?: React.RefObject<(() => void) | null>;
}

const _projCorners = [
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
];
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

function makeVerticalGradientTexture(stops: [number, string][]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeFloorGradientTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rInner = (512 * ROOM_INNER_RADIUS) / ROOM_OUTER_RADIUS;
    const grad = ctx.createRadialGradient(512, 512, rInner, 512, 512, 512);
    grad.addColorStop(0, '#16141A');
    grad.addColorStop(0.55, '#1F1D24');
    grad.addColorStop(1, '#18161C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePictureLightTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.translate(128, 186);
    ctx.scale(1, 1.3);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255, 196, 120, 0.95)');
    grad.addColorStop(0.32, 'rgba(255, 196, 120, 0.59)');
    grad.addColorStop(0.66, 'rgba(255, 196, 120, 0.19)');
    grad.addColorStop(1, 'rgba(255, 196, 120, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-128, -200, 256, 460);
    ctx.restore();

    ctx.globalCompositeOperation = 'destination-in';
    const mask = ctx.createLinearGradient(0, 0, 0, 512);
    mask.addColorStop(0, 'rgba(255, 255, 255, 1)');
    mask.addColorStop(0.4, 'rgba(255, 255, 255, 1)');
    mask.addColorStop(0.7, 'rgba(255, 255, 255, 0.16)');
    mask.addColorStop(0.9, 'rgba(255, 255, 255, 0)');
    mask.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, 256, 512);
    ctx.globalCompositeOperation = 'source-over';
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRadialEffectTexture(
  innerColor: string,
  stopPct: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(stopPct, innerColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawLabelCanvas(canvas: HTMLCanvasElement, print: SatinadePrint): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, 640, 260);
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#F2ECE2';
  ctx.font = '500 58px "Newsreader Variable", "Newsreader", Georgia, serif';
  ctx.fillText(print.artist, 30, 82);

  ctx.font = 'italic 400 54px "Newsreader", "Newsreader Variable", Georgia, serif';
  ctx.fillText(print.title, 30, 150);

  ctx.fillStyle = 'rgba(242, 236, 226, 0.7)';
  ctx.font = '400 30px "DM Mono", ui-monospace, monospace';
  ctx.fillText(`${print.year} · PRINT`, 30, 215);
}

export function SatinadeGallery({
  mounted,
  active,
  diveOpen = false,
  diveHandleRef,
  clipPath,
  onPreviewCapture,
  onExitToPortfolio,
  onSheetOpenChange,
  resetViewRef,
}: SatinadeGalleryProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const flyerHostRef = useRef<HTMLDivElement>(null);
  const pageArtworkTargetRef = useRef<HTMLDivElement>(null);
  const pageScrollRef = useRef<HTMLElement>(null);
  const listCardArtRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const headlineRowRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const enterLinkRef = useRef<HTMLButtonElement>(null);

  // UI state
  const [introStarted, setIntroStarted] = useState(false);
  const [veilHidden, setVeilHidden] = useState(false);
  const [resourcesReady, setResourcesReady] = useState(false);

  const [focusedPrint, setFocusedPrint] = useState<FocusTarget | null>(null);
  const [hoverPrint, setHoverPrint] = useState<PrintInstanceRef | null>(null);
  const [pillPos, setPillPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });

  const [activePrintId, setActivePrintId] = useState<number>(0);
  const [pageOpen, setPageOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [artworkHidden, setArtworkHidden] = useState(false);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(SMALL_SCREEN_QUERY).matches : false
  );

  const [bagItems, setBagItems] = useState<SatinadeBagItem[]>([]);
  const [freshBagKey, setFreshBagKey] = useState<string | null>(null);

  // Latest state refs for event handlers & Three.js render loop
  const activeRef = useRef(active);
  activeRef.current = active;
  const diveOpenRef = useRef(diveOpen);
  diveOpenRef.current = diveOpen;
  const pageOpenRef = useRef(pageOpen);
  pageOpenRef.current = pageOpen;
  const listOpenRef = useRef(listOpen);
  listOpenRef.current = listOpen;
  const drawerOpenRef = useRef(drawerOpen);
  drawerOpenRef.current = drawerOpen;
  const focusedRef = useRef<FocusTarget | null>(focusedPrint);
  focusedRef.current = focusedPrint;
  const onExitRef = useRef(onExitToPortfolio);
  onExitRef.current = onExitToPortfolio;
  const onPreviewCaptureRef = useRef(onPreviewCapture);
  onPreviewCaptureRef.current = onPreviewCapture;

  const hoverRef = useRef<PrintInstanceRef | null>(null);
  const lastHoverRaycastMsRef = useRef(0);
  const introStartPoseRef = useRef<{ th: number; r: number } | null>(null);

  const introTimerDoneRef = useRef(false);
  const detailsTimerRef = useRef<number | null>(null);
  const flyerAnimRef = useRef<Animation | null>(null);
  const lastPrintIdRef = useRef(0);

  // Three.js mutable refs
  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    printInstances: PrintInstanceRef[];
    raycastTargets: THREE.Object3D[];
    walkOffset: number;
    isPortraitSmall: boolean;
    pose: CameraPose;
    targetTh: number;
    glide: GlideState | null;
    introCameraStartMs: number | null;
    needsRender: boolean;
    previewCaptured: boolean;
    wakeLoop: () => void;
    stepToFocus: (inst: { printIdx: number; th: number; wall: 'outer' | 'inner' }) => void;
    stepBackToWalk: () => void;
  } | null>(null);

  useEffect(() => {
    const syncLayout = () => {
      setIsSmallScreen(window.matchMedia(SMALL_SCREEN_QUERY).matches);
      const rowEl = headlineRowRef.current;
      const hEl = headlineRef.current;
      const linkEl = enterLinkRef.current;
      if (!rowEl || !hEl || !linkEl) return;
      if (window.matchMedia(SMALL_SCREEN_QUERY).matches) {
        linkEl.style.left = '';
        return;
      }
      const u = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
      const hRect = hEl.getBoundingClientRect();
      const rowRect = rowEl.getBoundingClientRect();
      if (hRect.width > 0) {
        linkEl.style.left = `${(hRect.right - rowRect.left + 26 * u).toFixed(2)}px`;
      }
    };
    syncLayout();
    window.addEventListener('resize', syncLayout, { passive: true });
    document.fonts?.ready?.then(syncLayout).catch(() => {});
    return () => window.removeEventListener('resize', syncLayout);
  }, []);

  // Expose zero-re-render imperative camera plunge handler for parent scroll rAF
  useEffect(() => {
    if (!diveHandleRef) return;
    diveHandleRef.current = {
      setDiveProgress: (dp: number) => {
        const engine = threeRef.current;
        if (!engine || activeRef.current) return;
        engine.introCameraStartMs = null;
        engine.pose = computeDiveCameraPose(engine.walkOffset, dp, engine.isPortraitSmall);
        engine.targetTh = engine.pose.th;
        engine.needsRender = true;
        engine.wakeLoop();
      },
    };
    return () => {
      diveHandleRef.current = null;
    };
  }, [diveHandleRef]);

  // Helper to run slower 520ms flyer + reveal product page
  const openProductPageFromSource = useCallback(
    (
      printIdx: number,
      getSourceRect: () => DOMRect | { left: number; top: number; width: number; height: number } | null
    ) => {
      if (detailsTimerRef.current !== null) {
        window.clearTimeout(detailsTimerRef.current);
        detailsTimerRef.current = null;
      }
      if (flyerAnimRef.current) {
        try {
          flyerAnimRef.current.cancel();
        } catch {
          // Ignore
        }
        flyerAnimRef.current = null;
      }

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      lastPrintIdRef.current = printIdx;
      setActivePrintId(printIdx);
      setListOpen(false);
      setPageOpen(true);

      const srcRect = getSourceRect();
      if (reduced || !srcRect || srcRect.width <= 0 || srcRect.height <= 0) {
        setArtworkHidden(false);
        setDetailsVisible(true);
        return;
      }

      setArtworkHidden(true);
      setDetailsVisible(false);

      // Delay details fade-in 1000ms after click
      detailsTimerRef.current = window.setTimeout(() => {
        setDetailsVisible(true);
        detailsTimerRef.current = null;
      }, 1000);

      // Measure destination box next animation frame after page is visible
      window.requestAnimationFrame(() => {
        const dstEl = pageArtworkTargetRef.current;
        const flyerHost = flyerHostRef.current;
        if (!dstEl || !flyerHost) {
          setArtworkHidden(false);
          return;
        }
        const dstRect = dstEl.getBoundingClientRect();
        if (dstRect.width <= 0 || dstRect.height <= 0) {
          setArtworkHidden(false);
          return;
        }

        const flyer = document.createElement('div');
        const crop = computeDomCropStyle(printIdx, dstRect.width, dstRect.height);
        flyer.style.position = 'fixed';
        flyer.style.left = `${dstRect.left}px`;
        flyer.style.top = `${dstRect.top}px`;
        flyer.style.width = `${dstRect.width}px`;
        flyer.style.height = `${dstRect.height}px`;
        flyer.style.transformOrigin = 'top left';
        flyer.style.backgroundImage = `url("${SATINADE_SHEET_URL}")`;
        flyer.style.backgroundSize = crop.backgroundSize;
        flyer.style.backgroundPosition = crop.backgroundPosition;
        flyer.style.backgroundRepeat = crop.backgroundRepeat;
        flyer.style.boxShadow =
          '0 0 0 calc(10 * var(--w)) #B8893E, 0 calc(2 * var(--w)) calc(10 * var(--w)) calc(10 * var(--w)) rgba(0, 0, 0, 0.28)';
        flyer.style.pointerEvents = 'none';
        flyer.style.zIndex = '28';
        flyerHost.appendChild(flyer);

        const dx = srcRect.left - dstRect.left;
        const dy = srcRect.top - dstRect.top;
        const sx = srcRect.width / dstRect.width;
        const sy = srcRect.height / dstRect.height;

        const anim = flyer.animate(
          [
            { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
            { transform: 'translate(0px, 0px) scale(1, 1)' },
          ],
          {
            duration: 300,
            easing: 'cubic-bezier(0.25, 0.75, 0.25, 1)',
            fill: 'forwards',
          }
        );
        flyerAnimRef.current = anim;

        anim.finished
          .then(() => {
            flyer.remove();
            setArtworkHidden(false);
          })
          .catch(() => {
            flyer.remove();
            setArtworkHidden(false);
          });
      });
    },
    []
  );

  // Project inner portrait print corners without per-frame allocations
  const projectPrintScreenRect = useCallback((inst: PrintInstanceRef) => {
    const engine = threeRef.current;
    if (!engine) return null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    inst.group.updateMatrixWorld(true);

    _projCorners[0].set(-PRINT_ART_WIDTH / 2, PRINT_CENTER_Y + PRINT_ART_HEIGHT / 2, 0.078);
    _projCorners[1].set(PRINT_ART_WIDTH / 2, PRINT_CENTER_Y + PRINT_ART_HEIGHT / 2, 0.078);
    _projCorners[2].set(-PRINT_ART_WIDTH / 2, PRINT_CENTER_Y - PRINT_ART_HEIGHT / 2, 0.078);
    _projCorners[3].set(PRINT_ART_WIDTH / 2, PRINT_CENTER_Y - PRINT_ART_HEIGHT / 2, 0.078);

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const c of _projCorners) {
      c.applyMatrix4(inst.group.matrixWorld).project(engine.camera);
      const sx = (c.x * 0.5 + 0.5) * vw;
      const sy = (-c.y * 0.5 + 0.5) * vh;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }

    return {
      left: minX,
      top: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    };
  }, []);

  // Build & manage Three.js Silk Room scene
  useEffect(() => {
    if (!mounted) return;
    const container = canvasMountRef.current;
    if (!container) return;

    let isDisposed = false;

    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const glProbe = probe.getContext('webgl2') || probe.getContext('webgl');
      if (glProbe) {
        const ext = glProbe.getExtension('WEBGL_debug_renderer_info');
        if (ext) {
          const rName = String(glProbe.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
          isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rName);
        }
        glProbe.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      isSoftwareGl = false;
    }

    const vw0 = window.innerWidth;
    const vh0 = window.innerHeight;
    const mq0 = window.matchMedia(SMALL_SCREEN_QUERY);
    const isPortraitSmall0 = mq0.matches && vw0 < vh0;
    const walkOffset0 = computeWalkOffset(isPortraitSmall0);
    const initialDivePose = computeDiveCameraPose(walkOffset0, 0, isPortraitSmall0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(vw0, vh0, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#26232C');
    scene.fog = new THREE.Fog('#26232C', 10, 46);

    const camera = new THREE.PerspectiveCamera(
      vw0 >= vh0 ? 56 : 70,
      Math.max(0.1, vw0 / Math.max(1, vh0)),
      0.05,
      100
    );

    const hemiLight = new THREE.HemisphereLight(0xfffdf6, 0xe9cfa6, 1.55);
    const ambLight = new THREE.AmbientLight(0xfff6e6, 0.55);
    scene.add(hemiLight, ambLight);

    const disposables: { dispose: () => void }[] = [];

    const outerTex = makeVerticalGradientTexture([
      [0, '#1C1A21'],
      [0.2, '#2A2730'],
      [0.6, '#2A2730'],
      [0.86, '#25222B'],
      [1, '#18161C'],
    ]);
    const outerGeo = new THREE.CylinderGeometry(
      ROOM_OUTER_RADIUS,
      ROOM_OUTER_RADIUS,
      ROOM_WALL_HEIGHT,
      160,
      1,
      true
    );
    const outerMat = new THREE.MeshBasicMaterial({ map: outerTex, side: THREE.BackSide });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    outerMesh.position.y = ROOM_WALL_HEIGHT / 2;
    scene.add(outerMesh);
    disposables.push(outerTex, outerGeo, outerMat);

    const innerTex = makeVerticalGradientTexture([
      [0, '#1E1C23'],
      [0.3, '#2E2B35'],
      [0.8, '#2A2730'],
      [1, '#1A181F'],
    ]);
    const innerGeo = new THREE.CylinderGeometry(
      ROOM_INNER_RADIUS,
      ROOM_INNER_RADIUS,
      ROOM_WALL_HEIGHT,
      120,
      1,
      true
    );
    const innerMat = new THREE.MeshBasicMaterial({ map: innerTex, side: THREE.FrontSide });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    innerMesh.position.y = ROOM_WALL_HEIGHT / 2;
    scene.add(innerMesh);
    disposables.push(innerTex, innerGeo, innerMat);

    const floorTex = makeFloorGradientTexture();
    const floorGeo = new THREE.CircleGeometry(ROOM_OUTER_RADIUS, 160);
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    scene.add(floorMesh);
    disposables.push(floorTex, floorGeo, floorMat);

    const ceilGeo = new THREE.CircleGeometry(ROOM_OUTER_RADIUS, 160);
    const ceilMat = new THREE.MeshBasicMaterial({ color: '#211E26', side: THREE.BackSide });
    const ceilMesh = new THREE.Mesh(ceilGeo, ceilMat);
    ceilMesh.rotation.x = -Math.PI / 2;
    ceilMesh.position.y = ROOM_WALL_HEIGHT;
    scene.add(ceilMesh);
    disposables.push(ceilGeo, ceilMat);

    // Bent picture-light glow geometry hugging outer concave / inner convex cylinder walls
    const makeBentGlowGeo = (rr: number, sign: 1 | -1) => {
      const geo = new THREE.PlaneGeometry(1.75 * PRINT_WIDTH, 1.6 * PRINT_HEIGHT, 32, 1);
      const pos = geo.attributes.position;
      for (let vi = 0; vi < pos.count; vi++) {
        const x = pos.getX(vi);
        const z = sign * (rr - Math.sqrt(Math.max(0, rr * rr - x * x)));
        pos.setZ(vi, z);
      }
      pos.needsUpdate = true;
      return geo;
    };

    const haloOuterGeo = makeBentGlowGeo(17.98, 1);
    const haloInnerGeo = makeBentGlowGeo(12.22, -1);
    const shadowGeo = new THREE.PlaneGeometry(1.25 * PRINT_WIDTH, 1.18 * PRINT_HEIGHT);
    const frameGeo = new THREE.BoxGeometry(PRINT_WIDTH + 0.07, PRINT_HEIGHT + 0.07, 0.06);
    const labelGeo = new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640);

    const haloTex = makePictureLightTexture();
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });

    const shadowTex = makeRadialEffectTexture('rgba(0, 0, 0, 0.5)', 0.25);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });

    const frameMat = new THREE.MeshBasicMaterial({ color: '#B8893E' });

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const baseSheetTex = new THREE.Texture();
    baseSheetTex.colorSpace = THREE.SRGBColorSpace;
    baseSheetTex.anisotropy = maxAniso;
    baseSheetTex.minFilter = THREE.LinearMipmapLinearFilter;
    baseSheetTex.magFilter = THREE.LinearFilter;

    const sharedPrintMat = new THREE.MeshBasicMaterial({
      color: '#B8893E',
      map: null,
    });

    disposables.push(
      haloOuterGeo,
      haloInnerGeo,
      shadowGeo,
      frameGeo,
      labelGeo,
      haloTex,
      haloMat,
      shadowTex,
      shadowMat,
      frameMat,
      baseSheetTex,
      sharedPrintMat
    );

    const printGeos: THREE.PlaneGeometry[] = [];
    const labelCanvases: HTMLCanvasElement[] = [];
    const labelTextures: THREE.CanvasTexture[] = [];

    for (let i = 0; i < 9; i++) {
      const crop = computeWebGLCrop(i);
      const geo = new THREE.PlaneGeometry(PRINT_ART_WIDTH, PRINT_ART_HEIGHT);
      const uv = geo.attributes.uv;
      for (let vi = 0; vi < uv.count; vi++) {
        uv.setXY(
          vi,
          crop.offsetX + uv.getX(vi) * crop.repeatX,
          crop.offsetY + uv.getY(vi) * crop.repeatY
        );
      }
      uv.needsUpdate = true;
      printGeos.push(geo);

      const lc = document.createElement('canvas');
      lc.width = 640;
      lc.height = 260;
      drawLabelCanvas(lc, SATINADE_PRINTS[i]);
      const lTex = new THREE.CanvasTexture(lc);
      lTex.colorSpace = THREE.SRGBColorSpace;
      labelCanvases.push(lc);
      labelTextures.push(lTex);
      disposables.push(geo, lTex);
    }

    const labelMaterials = labelTextures.map(
      (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
    );
    disposables.push(...labelMaterials);

    const printInstances: PrintInstanceRef[] = [];
    const raycastTargets: THREE.Object3D[] = [];

    const addFrameGroup = (wall: 'outer' | 'inner', th: number, printIdx: number) => {
      const group = new THREE.Group();
      const radius = wall === 'outer' ? 17.98 : 12.22;
      const px = radius * Math.cos(th);
      const pz = radius * Math.sin(th);
      group.position.set(px, 0, pz);
      if (wall === 'outer') {
        group.lookAt(0, 0, 0);
      } else {
        group.lookAt(2 * px, 0, 2 * pz);
      }

      const halo = new THREE.Mesh(
        wall === 'outer' ? haloOuterGeo : haloInnerGeo,
        haloMat
      );
      halo.position.set(0, PRINT_CENTER_Y + 0.276 * PRINT_HEIGHT, 0.005);

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(0.05, PRINT_CENTER_Y - 0.06, 0.01);

      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, PRINT_CENTER_Y, 0.045);

      const plane = new THREE.Mesh(printGeos[printIdx], sharedPrintMat);
      plane.position.set(0, PRINT_CENTER_Y, 0.077);

      const label = new THREE.Mesh(labelGeo, labelMaterials[printIdx]);
      label.position.set(-PRINT_WIDTH / 2 + 0.46, PRINT_CENTER_Y - PRINT_HEIGHT / 2 - 0.42, 0.02);

      group.add(halo, shadow, frame, plane, label);
      scene.add(group);

      const ref: PrintInstanceRef = { printIdx, th, wall, group, plane };
      frame.userData = ref;
      plane.userData = ref;
      printInstances.push(ref);
      raycastTargets.push(frame, plane);
    };

    for (let s = 0; s < OUTER_PRINT_COUNT; s++) {
      addFrameGroup('outer', s * WALK_STEP_RAD, s % 9);
    }

    for (let k = 0; k < INNER_PRINT_COUNT; k++) {
      const th = ((k + 0.5) * Math.PI * 2) / INNER_PRINT_COUNT;
      addFrameGroup('inner', th, (k + 4) % 9);
    }

    const engine = {
      renderer,
      scene,
      camera,
      printInstances,
      raycastTargets,
      walkOffset: walkOffset0,
      isPortraitSmall: isPortraitSmall0,
      pose: { ...initialDivePose },
      targetTh: walkOffset0,
      glide: null as GlideState | null,
      introCameraStartMs: null as number | null,
      needsRender: true,
      previewCaptured: false,
      wakeLoop: () => {},
      stepToFocus: (inst: { printIdx: number; th: number; wall: 'outer' | 'inner' }) => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const shortestTh = wrapShortAngle(inst.th, engine.pose.th);
        const destPose = computeFocusPose(shortestTh, inst.wall, engine.isPortraitSmall);
        lastPrintIdRef.current = inst.printIdx;
        engine.introCameraStartMs = null;
        setFocusedPrint({ printIdx: inst.printIdx, th: shortestTh, wall: inst.wall });

        if (reduced) {
          engine.pose = { ...destPose };
          engine.targetTh = shortestTh;
          engine.glide = null;
        } else {
          engine.targetTh = shortestTh;
          engine.glide = {
            startTime: performance.now(),
            durationMs: 950,
            from: { ...engine.pose },
            to: destPose,
          };
        }
        engine.needsRender = true;
        engine.wakeLoop();
      },
      stepBackToWalk: () => {
        if (!focusedRef.current) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const nextWalkTh = engine.pose.th + engine.walkOffset;
        const destPose = computeWalkPose(nextWalkTh, engine.isPortraitSmall);
        engine.introCameraStartMs = null;
        setFocusedPrint(null);
        setHoverPrint(null);
        setPillPos((prev) => ({ ...prev, visible: false }));

        if (reduced) {
          engine.pose = { ...destPose };
          engine.targetTh = nextWalkTh;
          engine.glide = null;
        } else {
          engine.targetTh = nextWalkTh;
          engine.glide = {
            startTime: performance.now(),
            durationMs: 950,
            from: { ...engine.pose },
            to: destPose,
          };
        }
        engine.needsRender = true;
        engine.wakeLoop();
      },
    };
    threeRef.current = engine;

    const applyCameraPose = (pose: CameraPose) => {
      const v = computeCameraVectors(pose);
      camera.position.set(v.posX, v.posY, v.posZ);
      camera.lookAt(v.lookX, v.lookY, v.lookZ);
    };

    const capturePreviewIfPossible = () => {
      try {
        const url = renderer.domElement.toDataURL('image/jpeg', 0.86);
        if (url && url.startsWith('data:image')) {
          engine.previewCaptured = true;
          onPreviewCaptureRef.current?.(url);
        }
      } catch {
        // Ignore if CDN forbids canvas pixel readback
      }
    };

    const renderSceneNow = () => {
      applyCameraPose(engine.pose);
      renderer.render(scene, camera);
    };

    renderSceneNow();
    capturePreviewIfPossible();

    let sheetReady = false;
    let fontsDone = false;

    const maybeMarkReady = () => {
      if (!isDisposed && sheetReady && fontsDone) {
        setResourcesReady(true);
      }
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      try {
        await img.decode?.();
      } catch {
        // Ignore decode rejection and upload directly
      }
      if (isDisposed) return;

      baseSheetTex.image = img;
      baseSheetTex.needsUpdate = true;
      sharedPrintMat.color.set('#ffffff');
      sharedPrintMat.map = baseSheetTex;
      sharedPrintMat.needsUpdate = true;

      if (!isSoftwareGl) {
        try {
          renderer.compile(scene, camera);
        } catch {
          // Proceed normally if compile fails
        }
      }

      sheetReady = true;
      engine.needsRender = true;
      renderSceneNow();
      capturePreviewIfPossible();
      engine.wakeLoop();
      maybeMarkReady();
    };
    img.onerror = () => {
      if (isDisposed) return;
      sheetReady = true;
      maybeMarkReady();
    };
    img.src = SATINADE_SHEET_URL;

    (document.fonts?.ready ?? Promise.resolve())
      .then(() => {
        if (isDisposed) return;
        for (let i = 0; i < 9; i++) {
          drawLabelCanvas(labelCanvases[i], SATINADE_PRINTS[i]);
          labelTextures[i].needsUpdate = true;
        }
        fontsDone = true;
        engine.needsRender = true;
        renderSceneNow();
        capturePreviewIfPossible();
        engine.wakeLoop();
        maybeMarkReady();
      })
      .catch(() => {
        fontsDone = true;
        maybeMarkReady();
      });

    const failsafeTimer = window.setTimeout(() => {
      if (!isDisposed) {
        sheetReady = true;
        fontsDone = true;
        setResourcesReady(true);
      }
    }, 4000);

    const onResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mq = window.matchMedia(SMALL_SCREEN_QUERY);
      engine.isPortraitSmall = mq.matches && vw < vh;
      engine.walkOffset = computeWalkOffset(engine.isPortraitSmall);

      camera.fov = vw >= vh ? 56 : 70;
      camera.aspect = Math.max(0.1, vw / Math.max(1, vh));
      camera.updateProjectionMatrix();

      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(vw, vh, false);

      if (focusedRef.current) {
        engine.pose = computeFocusPose(
          focusedRef.current.th,
          focusedRef.current.wall,
          engine.isPortraitSmall
        );
      } else if (activeRef.current) {
        const currentWalk = computeWalkPose(engine.pose.th, engine.isPortraitSmall);
        engine.pose.r = currentWalk.r;
        engine.pose.yaw = currentWalk.yaw;
        engine.pose.y = currentWalk.y;
        engine.pose.pitch = currentWalk.pitch;
      }

      engine.needsRender = true;
      engine.wakeLoop();
    };
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = 0;
    let syncTimerId = 0;
    let lastTs = performance.now();
    const rawGl = renderer.getContext();
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' && rawGl instanceof WebGL2RenderingContext;

    const afterDraw = (onReady: () => void) => {
      if (!isSoftwareGl || !isWebGL2) {
        onReady();
        return;
      }
      const gl2 = rawGl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        onReady();
        return;
      }
      gl2.flush();
      const deadline = performance.now() + 80;
      const check = () => {
        if (isDisposed) {
          gl2.deleteSync(sync);
          return;
        }
        const status = gl2.clientWaitSync(sync, 0, 0);
        if (
          status === gl2.ALREADY_SIGNALED ||
          status === gl2.CONDITION_SATISFIED ||
          performance.now() >= deadline
        ) {
          gl2.deleteSync(sync);
          onReady();
        } else {
          syncTimerId = window.setTimeout(check, 5);
        }
      };
      syncTimerId = window.setTimeout(check, 0);
    };

    const tick = (now: number) => {
      rafId = 0;
      if (isDisposed) return;

      const dt = Math.min(0.08, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      let stillMoving = false;
      const wp = computeWalkPose(engine.targetTh, engine.isPortraitSmall);

      // Pause kinetic loops whenever Haunted Hall portal is hidden or covered by a sheet
      if ((!activeRef.current && !diveOpenRef.current) || pageOpenRef.current || listOpenRef.current) {
        engine.introCameraStartMs = null;
        engine.glide = null;
      } else if (engine.introCameraStartMs !== null) {
        // 1) Seamless opening glide from current dive pose into corridor walk pose
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const elapsed = now - engine.introCameraStartMs;
        const t = reduced ? 1 : Math.min(1, elapsed / 1400);
        const e = easeOutExpo(t);
        const startTh = introStartPoseRef.current?.th ?? engine.walkOffset + 0.16;
        const startR = introStartPoseRef.current?.r ?? wp.r - 0.35;
        engine.pose.th = startTh + (engine.walkOffset - startTh) * e;
        engine.pose.r = startR + (wp.r - startR) * e;
        engine.pose.yaw = wp.yaw;
        engine.pose.y = wp.y;
        engine.pose.pitch = wp.pitch;
        engine.targetTh = engine.walkOffset;
        engine.needsRender = true;
        if (t >= 1) {
          engine.introCameraStartMs = null;
          introStartPoseRef.current = null;
        } else {
          stillMoving = true;
        }
      } else if (engine.glide) {
        // 2) Focus / Walk transition glide (0.95s staggered easing per channel)
        const elapsed = now - engine.glide.startTime;
        const t = Math.min(1, elapsed / engine.glide.durationMs);
        const eTh = easeOutQuart(t);
        const eYaw = easeOutQuad(t);
        const eBody = easeOutCubic(t);

        const { from, to } = engine.glide;
        engine.pose.th = from.th + (to.th - from.th) * eTh;
        engine.pose.yaw = from.yaw + (to.yaw - from.yaw) * eYaw;
        engine.pose.r = from.r + (to.r - from.r) * eBody;
        engine.pose.y = from.y + (to.y - from.y) * eBody;
        engine.pose.pitch = from.pitch + (to.pitch - from.pitch) * eBody;
        engine.needsRender = true;

        if (t >= 1) {
          engine.pose = { ...to };
          engine.glide = null;
        } else {
          stillMoving = true;
        }
      } else if (activeRef.current && !focusedRef.current) {
        // 3) Free walking exponential follow (0.36s time constant)
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const diff = engine.targetTh - engine.pose.th;
        if (reduced) {
          if (Math.abs(diff) > 1e-6) {
            engine.pose.th = engine.targetTh;
            engine.needsRender = true;
          }
        } else if (Math.abs(diff) > 1e-5) {
          engine.pose.th += diff * (1 - Math.exp(-dt / 0.36));
          engine.needsRender = true;
          stillMoving = true;
        }
      }

      if (engine.needsRender) {
        engine.needsRender = false;
        renderSceneNow();

        if (focusedRef.current) {
          const inst = printInstances.find(
            (p) =>
              p.wall === focusedRef.current?.wall &&
              Math.abs(wrapShortAngle(p.th, focusedRef.current.th) - focusedRef.current.th) < 0.01
          );
          if (inst && window.matchMedia(SMALL_SCREEN_QUERY).matches) {
            const rect = projectPrintScreenRect(inst);
            if (rect) {
              setPillPos({
                x: rect.left + rect.width * 0.5,
                y: rect.top + rect.height * 0.55,
                visible: true,
              });
            }
          }
        }
      }

      afterDraw(() => {
        if (!isDisposed && stillMoving && !rafId) {
          rafId = window.requestAnimationFrame(tick);
        }
      });
    };

    engine.wakeLoop = () => {
      if (isDisposed) return;
      if (!rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    engine.wakeLoop();

    return () => {
      isDisposed = true;
      window.clearTimeout(failsafeTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (syncTimerId) window.clearTimeout(syncTimerId);
      window.removeEventListener('resize', onResize);

      threeRef.current = null;
      for (const item of disposables) {
        try {
          item.dispose();
        } catch {
          // Ignore double-disposal
        }
      }
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [mounted, projectPrintScreenRect]);

  // Clear load veil smoothly once resources are ready during the pill dive
  useEffect(() => {
    if (resourcesReady && diveOpen) {
      setVeilHidden(true);
    }
  }, [resourcesReady, diveOpen]);

  // Start opening animation seamlessly from current dive pose once room is entered
  useEffect(() => {
    if (!active || !resourcesReady || introTimerDoneRef.current) return;
    introTimerDoneRef.current = true;
    setIntroStarted(true);

    const engine = threeRef.current;
    if (engine) {
      introStartPoseRef.current = { th: engine.pose.th, r: engine.pose.r };
      engine.introCameraStartMs = performance.now();
      engine.needsRender = true;
      engine.wakeLoop();
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setVeilHidden(true);
    } else {
      window.requestAnimationFrame(() => {
        setVeilHidden(true);
      });
    }
  }, [active, resourcesReady]);

  // Position mobile auto-pill when entering focus on small screen
  useEffect(() => {
    if (!focusedPrint) {
      setPillPos((prev) => ({ ...prev, visible: false }));
      return;
    }
    const mq = window.matchMedia(SMALL_SCREEN_QUERY);
    if (!mq.matches) return;

    const engine = threeRef.current;
    if (!engine) return;
    const inst = engine.printInstances.find(
      (p) =>
        p.wall === focusedPrint.wall &&
        Math.abs(wrapShortAngle(p.th, focusedPrint.th) - focusedPrint.th) < 0.01
    );
    if (!inst) return;
    const rect = projectPrintScreenRect(inst);
    if (rect) {
      setPillPos({
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.55,
        visible: true,
      });
    }
  }, [focusedPrint, projectPrintScreenRect]);

  const handleBackToRoom = useCallback(() => {
    setListOpen(false);
    setPageOpen(false);
    setDrawerOpen(false);

    const engine = threeRef.current;
    if (!engine) return;
    const printIdx = lastPrintIdRef.current;
    const outerMatches = engine.printInstances.filter(
      (p) => p.wall === 'outer' && p.printIdx === printIdx
    );
    if (outerMatches.length > 0) {
      let best = outerMatches[0];
      let bestDist = Infinity;
      for (const cand of outerMatches) {
        const diff = Math.abs(wrapShortAngle(cand.th, engine.pose.th) - engine.pose.th);
        if (diff < bestDist) {
          bestDist = diff;
          best = cand;
        }
      }
      engine.stepToFocus(best);
    }
  }, []);

  // Wheel + Keyboard navigation inside Satinade room
  useEffect(() => {
    if (!mounted) return;

    const handleWheel = (e: WheelEvent) => {
      if (!activeRef.current) return;
      if (pageOpenRef.current || listOpenRef.current || drawerOpenRef.current) return;

      e.preventDefault();
      const engine = threeRef.current;
      if (!engine) return;

      if (focusedRef.current) {
        engine.stepBackToWalk();
        return;
      }

      const delta = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;

      if (delta < 0 && engine.targetTh >= engine.walkOffset - 0.01) {
        onExitRef.current?.();
        return;
      }

      engine.introCameraStartMs = null;
      engine.targetTh = Math.min(engine.walkOffset, engine.targetTh - delta * 0.0016);
      engine.needsRender = true;
      engine.wakeLoop();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeRef.current) return;

      if (e.key === 'Escape') {
        if (drawerOpenRef.current) {
          setDrawerOpen(false);
          return;
        }
        if (pageOpenRef.current || listOpenRef.current) {
          handleBackToRoom();
          return;
        }
        if (focusedRef.current) {
          threeRef.current?.stepBackToWalk();
        }
        return;
      }

      if (pageOpenRef.current || listOpenRef.current || drawerOpenRef.current) return;

      const engine = threeRef.current;
      if (!engine) return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (focusedRef.current) {
          engine.stepBackToWalk();
          return;
        }
        engine.introCameraStartMs = null;
        engine.targetTh = computeSlotSnapAngle(
          engine.targetTh,
          1,
          engine.walkOffset,
          WALK_STEP_RAD
        );
        engine.needsRender = true;
        engine.wakeLoop();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (focusedRef.current) {
          engine.stepBackToWalk();
          return;
        }
        engine.introCameraStartMs = null;
        engine.targetTh = Math.min(
          engine.walkOffset,
          computeSlotSnapAngle(engine.targetTh, -1, engine.walkOffset, WALK_STEP_RAD)
        );
        engine.needsRender = true;
        engine.wakeLoop();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleBackToRoom, mounted]);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startTh: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startTh: 0,
    moved: false,
  });

  const raycastAtPoint = useCallback((clientX: number, clientY: number): PrintInstanceRef | null => {
    const engine = threeRef.current;
    if (!engine) return null;
    _ndc.set(
      (clientX / Math.max(1, window.innerWidth)) * 2 - 1,
      -(clientY / Math.max(1, window.innerHeight)) * 2 + 1
    );
    _raycaster.setFromCamera(_ndc, engine.camera);
    const hits = _raycaster.intersectObjects(engine.raycastTargets, false);
    if (hits.length === 0) return null;
    const ref = hits[0].object.userData as PrintInstanceRef | undefined;
    return ref ?? null;
  }, []);

  const handleGalleryPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!active || pageOpen || listOpen || drawerOpen) return;
    const engine = threeRef.current;
    if (!engine) return;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTh: engine.targetTh,
      moved: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without capture id
    }
  };

  const handleGalleryPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!active || pageOpen || listOpen || drawerOpen) return;
    const engine = threeRef.current;
    if (!engine) return;

    if (dragRef.current.active && dragRef.current.pointerId === e.pointerId) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const dist = Math.hypot(dx, dy);

      if (dist > 6) {
        dragRef.current.moved = true;
        setIsDragging((prev) => (prev ? prev : true));
        if (focusedRef.current) {
          engine.stepBackToWalk();
          dragRef.current.startTh = engine.targetTh;
          dragRef.current.startX = e.clientX;
          dragRef.current.startY = e.clientY;
          return;
        }
        const deltaPrimary = Math.abs(dx) > Math.abs(dy) ? dx : dy;
        const sens = window.matchMedia(SMALL_SCREEN_QUERY).matches ? 0.0042 : 0.0022;
        engine.introCameraStartMs = null;
        engine.targetTh = Math.min(
          engine.walkOffset,
          dragRef.current.startTh + deltaPrimary * sens
        );
        engine.needsRender = true;
        engine.wakeLoop();
      }
      return;
    }

    if (engine.glide || engine.introCameraStartMs !== null) return;

    const nowMs = performance.now();
    if (nowMs - lastHoverRaycastMsRef.current < 32) return;
    lastHoverRaycastMsRef.current = nowMs;

    const hit = raycastAtPoint(e.clientX, e.clientY);
    if (hoverRef.current !== hit) {
      hoverRef.current = hit;
      setHoverPrint(hit);
    }

    const isHitFocused =
      !!hit &&
      !!focusedPrint &&
      hit.wall === focusedPrint.wall &&
      Math.abs(wrapShortAngle(hit.th, focusedPrint.th) - focusedPrint.th) < 0.01;

    if (isHitFocused) {
      setPillPos({ x: e.clientX, y: e.clientY, visible: true });
    } else if (!window.matchMedia(SMALL_SCREEN_QUERY).matches) {
      setPillPos((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    }
  };

  const handleGalleryPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (!active) return;
    if (dragRef.current.pointerId !== e.pointerId) return;

    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    setIsDragging(false);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (wasMoved || pageOpen || listOpen || drawerOpen) return;

    const hit = raycastAtPoint(e.clientX, e.clientY);
    const engine = threeRef.current;
    if (!engine) return;

    if (!hit) {
      if (focusedPrint) {
        engine.stepBackToWalk();
      }
      return;
    }

    const sameFocused =
      !!focusedPrint &&
      hit.wall === focusedPrint.wall &&
      Math.abs(wrapShortAngle(hit.th, focusedPrint.th) - focusedPrint.th) < 0.01;

    if (sameFocused) {
      openProductPageFromSource(hit.printIdx, () => projectPrintScreenRect(hit));
    } else {
      engine.stepToFocus(hit);
    }
  };

  const handleArrowStep = (dir: 1 | -1) => {
    const engine = threeRef.current;
    if (!engine) return;
    if (focusedRef.current) {
      engine.stepBackToWalk();
      return;
    }
    engine.introCameraStartMs = null;
    engine.targetTh = Math.min(
      engine.walkOffset,
      computeSlotSnapAngle(engine.targetTh, dir, engine.walkOffset, WALK_STEP_RAD)
    );
    engine.needsRender = true;
    engine.wakeLoop();
  };

  const handleOpenList = () => {
    setPageOpen(false);
    setListOpen(true);
  };

  const handleAddToBag = (print: SatinadePrint, options: SelectedPrintOptions) => {
    const key = `${print.id}|${options.paper}|${options.size}|${options.signature}|${options.frame}`;
    setBagItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, qty: Math.min(9, item.qty + options.qty) }
            : item
        );
      }
      return [
        ...prev,
        {
          key,
          print,
          paper: options.paper,
          size: options.size,
          signature: options.signature,
          frame: options.frame,
          qty: options.qty,
        },
      ];
    });
    setFreshBagKey(key);
    setDrawerOpen(true);
    window.setTimeout(() => {
      setFreshBagKey((cur) => (cur === key ? null : cur));
    }, 1500);
  };

  const handleUpdateBagQty = (key: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, qty: Math.min(9, item.qty + delta) } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveBagItem = (key: string) => {
    setBagItems((prev) => prev.filter((item) => item.key !== key));
  };

  const currentPrint = SATINADE_PRINTS[activePrintId] ?? SATINADE_PRINTS[0];
  const sheetOpen = pageOpen || listOpen;

  useEffect(() => {
    onSheetOpenChange?.(active && sheetOpen);
  }, [active, sheetOpen, onSheetOpenChange]);

  useEffect(() => {
    if (!resetViewRef) return;
    resetViewRef.current = () => {
      setPageOpen(false);
      setListOpen(false);
      setDrawerOpen(false);
    };
    return () => {
      if (resetViewRef) resetViewRef.current = null;
    };
  }, [resetViewRef]);

  if (!mounted) return null;

  return (
    <div
      ref={rootRef}
      data-testid="satinade-silk-room"
      className={`satinade-root ${active ? 'is-room-entered' : ''} ${
        pageOpen ? 'is-page-open' : ''
      } ${listOpen ? 'is-list-open' : ''} ${introStarted ? 'is-intro-active' : ''}`}
      style={{
        clipPath: clipPath && clipPath !== 'none' ? clipPath : undefined,
        pointerEvents: active ? 'auto' : 'none',
      }}
    >
      {/* Main 3D WebGL Gallery */}
      <main
        id="gallery"
        ref={galleryRef}
        onPointerDown={handleGalleryPointerDown}
        onPointerMove={handleGalleryPointerMove}
        onPointerUp={handleGalleryPointerUp}
        onPointerCancel={handleGalleryPointerUp}
        className={`sat-gallery ${isDragging ? 'is-dragging' : ''} ${
          hoverPrint && !isDragging ? 'is-hovering-print' : ''
        }`}
      >
        <div ref={canvasMountRef} className="w-full h-full" />
        <div
          id="veil"
          aria-hidden="true"
          className="sat-veil"
          style={{ opacity: veilHidden ? 0 : 1 }}
        />
      </main>

      {/* Gallery HUD (.sat-gui) — persistent SiteNavbar stays pinned cleanly above */}
      <div className="sat-gui">
        <div className="sat-arrows">
          <button
            type="button"
            aria-label="Previous print"
            onClick={() => handleArrowStep(-1)}
            className="sat-arrow-btn"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              style={{ width: 'max(14px, calc(20 * var(--u)))', height: 'max(14px, calc(20 * var(--u)))' }}
              aria-hidden="true"
            >
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Next print"
            onClick={() => handleArrowStep(1)}
            className="sat-arrow-btn"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              style={{ width: 'max(14px, calc(20 * var(--u)))', height: 'max(14px, calc(20 * var(--u)))' }}
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>

        <div className="sat-hint">
          <span className="sat-mask">
            <span
              className="sat-rise-target inline-block"
              style={{ '--sat-idx': 0 } as React.CSSProperties}
            >
              {focusedPrint
                ? 'Click the painting to open it'
                : 'Scroll or drag to walk round'}
            </span>
          </span>
          <span className="sat-mask">
            <span
              className="sat-rise-target inline-block"
              style={{ '--sat-idx': 1 } as React.CSSProperties}
            >
              {focusedPrint
                ? 'Esc or click away to step back'
                : 'Click a painting to look closer'}
            </span>
          </span>
        </div>

        <div className="sat-toggle-group">
          {bagItems.length > 0 && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="sat-bag-shortcut"
            >
              BAG ({bagItems.reduce((sum, item) => sum + item.qty, 0)})
            </button>
          )}
          <div className="sat-toggle" role="tablist" aria-label="View mode">
            <button
              type="button"
              role="tab"
              aria-selected={!listOpen && !pageOpen}
              onClick={handleBackToRoom}
              className={`sat-toggle-btn ${!listOpen ? 'is-active' : ''}`}
            >
              GALLERY
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={listOpen}
              onClick={handleOpenList}
              className={`sat-toggle-btn ${listOpen ? 'is-active' : ''}`}
            >
              LIST
            </button>
          </div>
        </div>

        <div className="sat-caption">
          <p className="sat-kicker">
            <span className="sat-mask">
              <span
                className="sat-rise-target inline-block"
                style={{ '--sat-idx': 2 } as React.CSSProperties}
              >
                YOU ARE WALKING PAST
              </span>
            </span>
          </p>
          <div ref={headlineRowRef} className="sat-headline-row">
            <h1 ref={headlineRef} className="sat-headline">
              <span className="sat-mask-inline">
                <span
                  className="sat-rise-target inline-block"
                  style={{ '--sat-idx': 3 } as React.CSSProperties}
                >
                  {isSmallScreen ? (
                    <>
                      HAUNTED
                      <br />
                      HALL
                    </>
                  ) : (
                    'HAUNTED HALL'
                  )}
                </span>
              </span>
            </h1>
            <button
              ref={enterLinkRef}
              type="button"
              onClick={handleOpenList}
              className="sat-enter-link"
            >
              <span className="sat-mask-inline">
                <span
                  className="sat-rise-target inline-block"
                  style={{ '--sat-idx': 4 } as React.CSSProperties}
                >
                  ENTER THE COLLECTION →
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* OPEN THE PRINT cursor/focus pill */}
      <div
        aria-hidden="true"
        className="sat-open-pill"
        style={{
          opacity: pillPos.visible && !sheetOpen && !drawerOpen ? 1 : 0,
          transform: `translate3d(${pillPos.x}px, ${pillPos.y}px, 0) translate(-50%, -50%)`,
        }}
      >
        OPEN THE PRINT
      </div>

      {/* Print Product Page (#page) */}
      <SatinadeProductPage
        open={pageOpen}
        print={currentPrint}
        artworkHidden={artworkHidden}
        detailsVisible={detailsVisible}
        artworkTargetRef={pageArtworkTargetRef}
        pageScrollRef={pageScrollRef}
        bagCount={bagItems.reduce((sum, item) => sum + item.qty, 0)}
        onOpenBag={() => setDrawerOpen(true)}
        onAddToBag={handleAddToBag}
        onSelectCollectionPrint={(id, cardEl) => {
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          pageScrollRef.current?.scrollTo({
            top: 0,
            behavior: reduced ? 'auto' : 'smooth',
          });
          openProductPageFromSource(id, () =>
            cardEl ? cardEl.getBoundingClientRect() : null
          );
        }}
        onBackToRoom={handleBackToRoom}
      />

      {/* List view (#list) */}
      <section
        id="list"
        data-testid="satinade-list-view"
        aria-hidden={!listOpen}
        className="sat-list"
        style={{
          opacity: listOpen ? 1 : 0,
          pointerEvents: listOpen ? 'auto' : 'none',
          visibility: listOpen ? 'visible' : 'hidden',
        }}
      >
        <div className="sat-list-header-row">
          <h2 className="sat-list-heading">HAUNTED HALL — ALL PRINTS</h2>
          {bagItems.length > 0 && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="sat-bag-shortcut"
            >
              BAG ({bagItems.reduce((sum, item) => sum + item.qty, 0)})
            </button>
          )}
        </div>
        <div className="sat-list-grid">
          {SATINADE_PRINTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="sat-card"
              onClick={() =>
                openProductPageFromSource(item.id, () =>
                  listCardArtRefs.current[item.id]?.getBoundingClientRect() ?? null
                )
              }
            >
              <SatinadeCropThumb
                innerRef={{
                  get current() {
                    return listCardArtRefs.current[item.id] ?? null;
                  },
                  set current(node: HTMLDivElement | null) {
                    listCardArtRefs.current[item.id] = node;
                  },
                } as React.RefObject<HTMLDivElement | null>}
                printIdx={item.id}
                className="sat-card-art"
              />
              <div className="sat-card-title">{item.title}</div>
              <div className="sat-card-artist">{item.artist}</div>
              <div className="sat-card-price">$ {item.price.toFixed(2)}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Bag Drawer (aside.drawer) */}
      <SatinadeBagDrawer
        open={drawerOpen}
        items={bagItems}
        freshItemKey={freshBagKey}
        onClose={() => setDrawerOpen(false)}
        onUpdateQty={handleUpdateBagQty}
        onRemoveItem={handleRemoveBagItem}
      />

      {/* WAAPI Flyer mount point */}
      <div ref={flyerHostRef} aria-hidden="true" />
    </div>
  );
}
