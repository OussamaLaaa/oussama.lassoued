import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

interface NovaRobotProps {
  progressRef: MutableRefObject<number>;
  cinematicTransitionRef: MutableRefObject<boolean>;
  ariaLabel: string;
  started: boolean;
  isSpeaking: boolean;
}

interface Pose {
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  bodyX: number;
  bodyYaw: number;
  headYaw: number;
  headPitch: number;
  headRoll: number;
}

const INTRO_POSE: Pose = {
  cameraX: 0,
  cameraY: 0.2,
  cameraZ: 13.8,
  lookX: 0,
  lookY: 0.55,
  lookZ: 0,
  bodyX: 0,
  bodyYaw: -0.18,
  headYaw: -0.36,
  headPitch: 0.1,
  headRoll: 0.16,
};

const WELCOME_POSE: Pose = {
  cameraX: -0.02,
  cameraY: 1.58,
  cameraZ: 8.2,
  lookX: 0.16,
  lookY: 1.48,
  lookZ: 0,
  bodyX: 0.18,
  bodyYaw: -0.06,
  headYaw: 0,
  headPitch: 0.02,
  headRoll: 0,
};

const FACE_APPROACH_POSE: Pose = {
  cameraX: 0.18,
  cameraY: 1.63,
  cameraZ: 6.8,
  lookX: 0.18,
  lookY: 1.56,
  lookZ: 0.68,
  bodyX: 0.18,
  bodyYaw: 0,
  headYaw: 0,
  headPitch: 0,
  headRoll: 0,
};

function smoothstep(value: number): number {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(value: number): number {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function interpolatePose(from: Pose, to: Pose, amount: number): Pose {
  const t = easeInOutCubic(amount);
  return {
    cameraX: THREE.MathUtils.lerp(from.cameraX, to.cameraX, t),
    cameraY: THREE.MathUtils.lerp(from.cameraY, to.cameraY, t),
    cameraZ: THREE.MathUtils.lerp(from.cameraZ, to.cameraZ, t),
    lookX: THREE.MathUtils.lerp(from.lookX, to.lookX, t),
    lookY: THREE.MathUtils.lerp(from.lookY, to.lookY, t),
    lookZ: THREE.MathUtils.lerp(from.lookZ, to.lookZ, t),
    bodyX: THREE.MathUtils.lerp(from.bodyX, to.bodyX, t),
    bodyYaw: THREE.MathUtils.lerp(from.bodyYaw, to.bodyYaw, t),
    headYaw: THREE.MathUtils.lerp(from.headYaw, to.headYaw, t),
    headPitch: THREE.MathUtils.lerp(from.headPitch, to.headPitch, t),
    headRoll: THREE.MathUtils.lerp(from.headRoll, to.headRoll, t),
  };
}

function poseAt(progress: number, experienceBlend: number): Pose {
  const startingPose = interpolatePose(INTRO_POSE, WELCOME_POSE, experienceBlend);
  return interpolatePose(startingPose, FACE_APPROACH_POSE, progress / 0.22);
}

function roundedRectPath(
  width: number,
  height: number,
  radius: number,
  reverse = false
): THREE.Shape {
  const left = -width / 2;
  const right = width / 2;
  const bottom = -height / 2;
  const top = height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const path = new THREE.Shape();

  if (!reverse) {
    path.moveTo(left + r, bottom);
    path.lineTo(right - r, bottom);
    path.quadraticCurveTo(right, bottom, right, bottom + r);
    path.lineTo(right, top - r);
    path.quadraticCurveTo(right, top, right - r, top);
    path.lineTo(left + r, top);
    path.quadraticCurveTo(left, top, left, top - r);
    path.lineTo(left, bottom + r);
    path.quadraticCurveTo(left, bottom, left + r, bottom);
  } else {
    path.moveTo(left + r, bottom);
    path.quadraticCurveTo(left, bottom, left, bottom + r);
    path.lineTo(left, top - r);
    path.quadraticCurveTo(left, top, left + r, top);
    path.lineTo(right - r, top);
    path.quadraticCurveTo(right, top, right, top - r);
    path.lineTo(right, bottom + r);
    path.quadraticCurveTo(right, bottom, right - r, bottom);
    path.lineTo(left + r, bottom);
  }

  return path;
}

function makeFrameGeometry(
  outerWidth: number,
  outerHeight: number,
  outerRadius: number,
  innerWidth: number,
  innerHeight: number,
  innerRadius: number,
  depth: number,
  bevel: number
): THREE.ExtrudeGeometry {
  const shape = roundedRectPath(outerWidth, outerHeight, outerRadius);
  shape.holes.push(roundedRectPath(innerWidth, innerHeight, innerRadius, true));

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 8,
  });
  const positions = geometry.attributes.position;
  const uvs = geometry.attributes.uv;

  for (let i = 0; i < positions.count; i += 1) {
    uvs.setXY(
      i,
      (positions.getX(i) + outerWidth / 2) / outerWidth,
      (positions.getY(i) + outerHeight / 2) / outerHeight
    );
  }
  uvs.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function disposeTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materialSet = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;

    geometries.add(object.geometry);
    const objectMaterials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    for (const material of objectMaterials) {
      materialSet.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) textures.add(value);
      }
    }
  });

  geometries.forEach((geometry) => geometry.dispose());
  textures.forEach((texture) => texture.dispose());
  materialSet.forEach((material) => material.dispose());
}

export function NovaRobot({
  progressRef,
  cinematicTransitionRef,
  ariaLabel,
  started,
  isSpeaking,
}: NovaRobotProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(started);
  const speakingRef = useRef(isSpeaking);
  startedRef.current = started;
  speakingRef.current = isSpeaking;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = host?.querySelector('canvas');
    if (!host || !canvas) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const pixelRatioLimit = window.innerWidth < 900 ? 1.25 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioLimit));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnvironment = new RoomEnvironment();
    const environmentTarget = pmremGenerator.fromScene(roomEnvironment, 0.04);
    scene.environment = environmentTarget.texture;
    scene.environmentIntensity = 0.9;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 50);

    const hemisphereLight = new THREE.HemisphereLight(0xfff6ee, 0xd9d2c8, 0.7);
    scene.add(hemisphereLight);

    const keyLight = new THREE.DirectionalLight(0xfff3e6, 1.7);
    keyLight.position.set(-3, 5, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.radius = 6;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfff0e6, 1.2);
    rimLight.position.set(4, 2, -4);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xff9a6a, 2.2, 6);
    fillLight.position.set(-3.2, 1.2, 0.6);
    scene.add(fillLight);

    const shellMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xeeebe6,
      roughness: 0.38,
      clearcoat: 0.45,
      clearcoatRoughness: 0.3,
    });
    const shellLightMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xf8f6f2,
      roughness: 0.34,
      clearcoat: 0.45,
      clearcoatRoughness: 0.3,
    });
    const jointMaterial = new THREE.MeshStandardMaterial({
      color: 0x1b1b1f,
      roughness: 0.55,
      metalness: 0.3,
    });
    const deepDarkMaterial = new THREE.MeshStandardMaterial({
      color: 0x0f0f12,
      roughness: 0.7,
    });
    const pedestalMaterial = new THREE.MeshStandardMaterial({
      color: 0x2a2928,
      roughness: 0.9,
    });

    const gradientCanvas = document.createElement('canvas');
    gradientCanvas.width = 512;
    gradientCanvas.height = 512;
    const gradientContext = gradientCanvas.getContext('2d');
    if (!gradientContext) {
      renderer.dispose();
      environmentTarget.dispose();
      disposeTree(roomEnvironment);
      throw new Error('Unable to create the robot ring gradient texture.');
    }
    const gradient = gradientContext.createConicGradient(
      (200 * Math.PI) / 180,
      256,
      256
    );
    gradient.addColorStop(0, '#ff3d8b');
    gradient.addColorStop(0.17, '#ff5a5f');
    gradient.addColorStop(0.34, '#ff8a3d');
    gradient.addColorStop(0.5, '#ffb347');
    gradient.addColorStop(0.67, '#ff8a3d');
    gradient.addColorStop(0.84, '#ff5a5f');
    gradient.addColorStop(1, '#ff3d8b');
    gradientContext.fillStyle = gradient;
    gradientContext.fillRect(0, 0, 512, 512);

    const ringTexture = new THREE.CanvasTexture(gradientCanvas);
    ringTexture.colorSpace = THREE.SRGBColorSpace;
    const ringMaterial = new THREE.MeshPhysicalMaterial({
      map: ringTexture,
      emissive: 0xffffff,
      emissiveMap: ringTexture,
      emissiveIntensity: 0.22,
      roughness: 0.5,
      clearcoat: 0.35,
    });

    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 512;
    faceCanvas.height = 512;
    const faceContext = faceCanvas.getContext('2d');
    if (!faceContext) {
      renderer.dispose();
      environmentTarget.dispose();
      ringTexture.dispose();
      disposeTree(roomEnvironment);
      throw new Error('Unable to create the robot face texture.');
    }
    const faceTexture = new THREE.CanvasTexture(faceCanvas);
    faceTexture.colorSpace = THREE.SRGBColorSpace;

    let faceMode: 'eyes' | 'speaking' = 'eyes';
    let faceAlpha = 1;
    let blinkAmount = 1;
    let nextBlinkAt = 2.5;
    const drawFace = (phase = 0) => {
      faceContext.clearRect(0, 0, 512, 512);
      faceContext.fillStyle = '#000000';
      faceContext.fillRect(0, 0, 512, 512);
      faceContext.save();
      faceContext.globalAlpha = faceAlpha;
      faceContext.fillStyle = '#ffffff';
      faceContext.shadowColor = '#ffffff';
      faceContext.shadowBlur = 18;

      if (faceMode === 'eyes') {
        faceContext.beginPath();
        faceContext.ellipse(196, 262, 30, 38 * blinkAmount, 0, 0, Math.PI * 2);
        faceContext.ellipse(316, 252, 30, 38 * blinkAmount, 0, 0, Math.PI * 2);
        faceContext.fill();
      } else {
        faceContext.strokeStyle = '#ffffff';
        faceContext.lineWidth = 24;
        faceContext.lineCap = 'round';
        faceContext.shadowBlur = 42;
        for (let index = 0; index < 9; index += 1) {
          const x = 82 + index * 43;
          const height =
            48 + (0.5 + 0.5 * Math.sin(phase * 5 + index * 0.72)) * 120;
          faceContext.beginPath();
          faceContext.moveTo(x, 256 - height / 2);
          faceContext.lineTo(x, 256 + height / 2);
          faceContext.stroke();
        }
      }

      faceContext.restore();
      faceTexture.needsUpdate = true;
    };
    drawFace();

    const robot = new THREE.Group();
    scene.add(robot);

    const makeRoundedBox = (
      width: number,
      height: number,
      depth: number,
      radius: number,
      material: THREE.Material
    ) => {
      const mesh = new THREE.Mesh(
        new RoundedBoxGeometry(width, height, depth, 4, radius),
        material
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    const makeSphere = (
      radius: number,
      material: THREE.Material,
      segments = 20
    ) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius, segments, segments),
        material
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    const headPivot = new THREE.Group();
    headPivot.position.y = 0.78;
    headPivot.rotation.order = 'YXZ';
    robot.add(headPivot);
    const projectedEyeAnchor = new THREE.Vector3();
    const rightEyeAnchor = new THREE.Vector3(0.105, 0.786, 0.68);
    const screenCenterAnchor = new THREE.Vector3(0, 0.78, 0.68);
    const eyeWorld = new THREE.Vector3();
    const screenCenterWorld = new THREE.Vector3();
    const cameraTarget = new THREE.Vector3();
    const eyeBloom =
      host.parentElement?.querySelector<HTMLElement>('.hero-eye-bloom') ?? null;

    const skull = makeRoundedBox(1.5, 1.42, 1.3, 0.2, shellMaterial);
    skull.position.y = 0.78;
    headPivot.add(skull);

    const rearBlock = makeRoundedBox(1.28, 1.14, 0.9, 0.16, jointMaterial);
    rearBlock.position.set(0, 0.78, -0.18);
    headPivot.add(rearBlock);

    for (let i = 0; i < 26; i += 1) {
      const width = 0.035 + Math.random() * 0.08;
      const bar = makeRoundedBox(width, 0.016, 0.015, 0.007, deepDarkMaterial);
      const x = (Math.random() - 0.5) * 1.2;
      const y = 0.3 + Math.random() * 0.96;
      const onTop = i % 3 === 0;
      bar.position.set(x, onTop ? 1.49 : y, onTop ? -0.12 : -0.65);
      bar.rotation.y = Math.random() * 0.4 - 0.2;
      headPivot.add(bar);
    }

    const faceRing = new THREE.Mesh(
      makeFrameGeometry(1.5, 1.44, 0.3, 1.08, 1.02, 0.2, 0.1, 0.03),
      ringMaterial
    );
    faceRing.position.set(0, 0.78, 0.6);
    faceRing.castShadow = true;
    headPivot.add(faceRing);

    const bezelMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xf8f6f2,
      roughness: 0.3,
      clearcoat: 0.6,
    });
    const bezel = new THREE.Mesh(
      makeFrameGeometry(1.08, 1.02, 0.2, 0.98, 0.92, 0.16, 0.045, 0.012),
      bezelMaterial
    );
    bezel.position.set(0, 0.78, 0.62);
    bezel.castShadow = true;
    headPivot.add(bezel);

    const screenMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x08080a,
      roughness: 0.12,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      emissive: 0xffffff,
      emissiveMap: faceTexture,
      emissiveIntensity: 1.6,
    });
    const screen = makeRoundedBox(0.9, 0.84, 0.025, 0.14, screenMaterial);
    screen.position.set(0, 0.78, 0.66);
    headPivot.add(screen);

    const screenRecess = makeRoundedBox(0.94, 0.88, 0.025, 0.16, deepDarkMaterial);
    screenRecess.position.set(0, 0.78, 0.645);
    headPivot.add(screenRecess);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.2, 24),
        shellLightMaterial
      );
      ear.rotation.z = Math.PI / 2;
      ear.position.set(side * 0.82, 0.78, 0);
      ear.castShadow = true;
      headPivot.add(ear);

      const cap = makeSphere(0.12, shellLightMaterial);
      cap.scale.set(0.55, 1, 1);
      cap.position.set(side * 0.94, 0.78, 0);
      headPivot.add(cap);
    }

    const earCable = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.035, 8, 24, Math.PI),
      deepDarkMaterial
    );
    earCable.rotation.set(0, 0, Math.PI);
    earCable.position.set(1.04, 0.53, -0.04);
    headPivot.add(earCable);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.27, 0.34, 20),
      jointMaterial
    );
    neck.position.set(0, 0.5, 0);
    neck.castShadow = true;
    robot.add(neck);

    const torso = makeRoundedBox(1.22, 1.12, 0.92, 0.24, shellMaterial);
    torso.position.y = -0.06;
    robot.add(torso);

    const chestTop = makeRoundedBox(0.92, 0.15, 0.68, 0.07, shellLightMaterial);
    chestTop.position.set(0, 0.48, 0.1);
    robot.add(chestTop);

    const ledColors = [0xff8a3d, 0xff5a5f, 0xff3d8b];
    for (let i = 0; i < ledColors.length; i += 1) {
      const ledMaterial = new THREE.MeshStandardMaterial({
        color: ledColors[i],
        emissive: ledColors[i],
        emissiveIntensity: 1.3,
      });
      const led = makeSphere(0.045, ledMaterial, 14);
      led.position.set((i - 1) * 0.14, 0.15, 0.48);
      robot.add(led);
    }

    for (const side of [-1, 1]) {
      const slot = makeRoundedBox(0.09, 0.28, 0.025, 0.04, jointMaterial);
      slot.position.set(side * 0.25, -0.16, 0.48);
      robot.add(slot);

      const slotLip = new THREE.Mesh(
        new THREE.TorusGeometry(0.07, 0.025, 8, 20, Math.PI),
        deepDarkMaterial
      );
      slotLip.rotation.z = Math.PI;
      slotLip.position.set(side * 0.25, 0.015, 0.49);
      robot.add(slotLip);
    }

    const pelvis = makeRoundedBox(0.86, 0.32, 0.68, 0.12, jointMaterial);
    pelvis.position.set(0, -0.72, 0);
    robot.add(pelvis);

    const arms: Array<{
      side: number;
      shoulderGroup: THREE.Group;
      forearmGroup: THREE.Group;
    }> = [];
    for (const side of [-1, 1]) {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.66, 0.31, 0);
      shoulderGroup.rotation.z = side * 0.16;
      robot.add(shoulderGroup);

      const shoulder = makeSphere(0.2, jointMaterial);
      shoulderGroup.add(shoulder);

      const upperArm = makeRoundedBox(0.26, 0.48, 0.3, 0.12, shellMaterial);
      upperArm.position.y = -0.34;
      shoulderGroup.add(upperArm);

      const elbow = makeSphere(0.15, jointMaterial);
      elbow.position.y = -0.65;
      shoulderGroup.add(elbow);

      const forearmGroup = new THREE.Group();
      forearmGroup.position.y = -0.65;
      forearmGroup.rotation.z = -0.35 * side;
      shoulderGroup.add(forearmGroup);

      const forearm = makeRoundedBox(0.25, 0.48, 0.29, 0.11, shellLightMaterial);
      forearm.position.y = -0.25;
      forearmGroup.add(forearm);

      const hand = makeRoundedBox(0.3, 0.22, 0.32, 0.08, shellLightMaterial);
      hand.position.set(0, -0.55, 0.02);
      forearmGroup.add(hand);

      const thumb = makeRoundedBox(0.12, 0.2, 0.14, 0.05, shellMaterial);
      thumb.position.set(side * -0.15, -0.53, 0.1);
      forearmGroup.add(thumb);

      arms.push({ side, shoulderGroup, forearmGroup });
    }

    for (const side of [-1, 1]) {
      const hip = makeSphere(0.19, jointMaterial);
      hip.position.set(side * 0.34, -0.78, 0);
      robot.add(hip);

      const thigh = makeRoundedBox(0.33, 0.4, 0.38, 0.12, shellMaterial);
      thigh.position.set(side * 0.34, -0.75, 0);
      robot.add(thigh);

      const knee = makeSphere(0.145, jointMaterial);
      knee.position.set(side * 0.34, -0.98, 0.015);
      robot.add(knee);

      const shin = makeRoundedBox(0.31, 0.39, 0.35, 0.105, shellMaterial);
      shin.position.set(side * 0.34, -1, 0.015);
      robot.add(shin);

      const shinPlate = makeRoundedBox(0.16, 0.21, 0.035, 0.045, shellLightMaterial);
      shinPlate.position.set(side * 0.34, -1, 0.198);
      robot.add(shinPlate);

      const ankle = makeSphere(0.12, jointMaterial);
      ankle.position.set(side * 0.34, -1.2, 0.035);
      robot.add(ankle);

      const foot = makeRoundedBox(0.48, 0.22, 0.64, 0.09, shellLightMaterial);
      foot.position.set(side * 0.34, -1.31, 0.12);
      robot.add(foot);

      const toePlate = makeRoundedBox(0.26, 0.045, 0.035, 0.016, shellMaterial);
      toePlate.position.set(side * 0.34, -1.32, 0.445);
      robot.add(toePlate);
    }

    const pedestal = makeRoundedBox(1.7, 1.6, 1.7, 0.08, pedestalMaterial);
    pedestal.position.y = -2.22;
    robot.add(pedestal);

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let active = true;
    let rafId = 0;
    let previousTime = 0;
    let smoothProgress = 0;
    let inView = true;
    let shadowDetailEnabled = true;
    let hostWidth = 1;
    let hostHeight = 1;

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      hostWidth = width;
      hostHeight = height;
      const ratioLimit = window.innerWidth < 900 ? 1.25 : 1.5;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratioLimit));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    window.addEventListener('resize', resize, { passive: true });
    resize();

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (!inView && rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (inView && !rafId && active) {
          rafId = window.requestAnimationFrame(renderFrame);
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(host);

    const onPointerMove = (event: PointerEvent) => {
      pointer.targetX = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.targetY = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let blinkStartedAt = 0;
    let experienceBlend = 0;
    let lastBloomAmount = 0;
    const renderFrame = (now: number) => {
      if (!active || !inView) return;
      const dt = previousTime
        ? Math.min(0.05, Math.max(1 / 120, (now - previousTime) / 1000))
        : 1 / 60;
      previousTime = now;
      const elapsed = now * 0.001;
      const damping = 1 - Math.pow(1 - 0.08, dt / (1 / 60));
      const pointerDamping = 1 - Math.pow(1 - 0.06, dt / (1 / 60));
      pointer.x += (pointer.targetX - pointer.x) * pointerDamping;
      pointer.y += (pointer.targetY - pointer.y) * pointerDamping;

      const progressTarget = THREE.MathUtils.clamp(progressRef.current, 0, 1);
      if (cinematicTransitionRef.current) {
        smoothProgress = progressTarget;
      } else {
        smoothProgress += (progressTarget - smoothProgress) * damping;
      }
      const progress = smoothProgress;
      if (progress >= 0.22 && shadowDetailEnabled) {
        renderer.shadowMap.enabled = false;
        shadowDetailEnabled = false;
      } else if (progress < 0.18 && !shadowDetailEnabled) {
        renderer.shadowMap.enabled = true;
        shadowDetailEnabled = true;
      }

      const startedTarget = startedRef.current ? 1 : 0;
      experienceBlend += (startedTarget - experienceBlend) * damping;
      const pose = poseAt(progress, experienceBlend);
      const targetPose =
        speakingRef.current && progress < 0.02 ? 'speaking' : 'eyes';
      if (targetPose !== faceMode) {
        faceMode = targetPose;
        faceAlpha = 0;
      }
      if (faceAlpha < 1) {
        faceAlpha = Math.min(1, faceAlpha + dt * 4);
        drawFace(elapsed);
      }

      if (faceMode === 'speaking') {
        drawFace(elapsed);
      } else {
        if (!blinkStartedAt && elapsed >= nextBlinkAt) blinkStartedAt = elapsed;
        if (blinkStartedAt) {
          const blinkProgress = (elapsed - blinkStartedAt) / 0.18;
          if (blinkProgress >= 1) {
            blinkAmount = 1;
            blinkStartedAt = 0;
            nextBlinkAt = elapsed + 2.5 + Math.random() * 3;
          } else {
            blinkAmount = 0.1 + Math.abs(1 - 2 * blinkProgress) * 0.9;
          }
          drawFace();
        }
      }

      const reducedMotionFactor = prefersReducedMotion ? 0 : 1;
      const idleY = Math.sin(elapsed * 1.4) * 0.02 * reducedMotionFactor;
      const idleHeadPitch = Math.sin(elapsed * 0.9) * 0.02 * reducedMotionFactor;
      const idleHeadRoll = Math.sin(elapsed * 0.7) * 0.02 * reducedMotionFactor;
      const isMobile = window.innerWidth < 900;
      const mobileCameraFactor = isMobile ? 1.25 : 1;

      robot.position.x = pose.bodyX * (isMobile ? 0.12 : 1);
      robot.position.y = idleY;
      const pointerInfluence = cinematicTransitionRef.current ? 0 : 1;
      robot.rotation.y = pose.bodyYaw + pointer.x * 0.12 * pointerInfluence;

      headPivot.rotation.y =
        pose.headYaw + pointer.x * 0.45 * pointerInfluence;
      headPivot.rotation.x =
        pose.headPitch + pointer.y * 0.18 * pointerInfluence + idleHeadPitch;
      headPivot.rotation.z =
        pose.headRoll * (1 - smoothstep(progress)) + idleHeadRoll;

      for (const arm of arms) {
        const phase = elapsed * 1.4 + (arm.side < 0 ? 0 : Math.PI);
        arm.shoulderGroup.rotation.z =
          arm.side * 0.16 + Math.sin(phase) * 0.05 * reducedMotionFactor;
        arm.forearmGroup.rotation.z =
          -0.35 * arm.side + Math.sin(phase + 0.7) * 0.06 * reducedMotionFactor;
      }

      robot.updateMatrixWorld(true);
      eyeWorld.copy(rightEyeAnchor);
      headPivot.localToWorld(eyeWorld);
      screenCenterWorld.copy(screenCenterAnchor);
      headPivot.localToWorld(screenCenterWorld);

      let bloomAmount = 0;
      if (progress <= 0.22) {
        camera.position.set(
          pose.cameraX + pointer.x * 0.25 * pointerInfluence,
          pose.cameraY - pointer.y * 0.1 * pointerInfluence,
          pose.cameraZ * mobileCameraFactor
        );
        cameraTarget.set(pose.lookX, pose.lookY, pose.lookZ);
      } else {
        const alignAmount = smoothstep((progress - 0.22) / 0.42);
        const enterAmount = smoothstep((progress - 0.64) / 0.32);
        const distance =
          progress <= 0.64
            ? THREE.MathUtils.lerp(6.15, 1.35, alignAmount)
            : THREE.MathUtils.lerp(1.35, 0.055, enterAmount);

        camera.position.set(
          eyeWorld.x,
          eyeWorld.y,
          eyeWorld.z + distance * mobileCameraFactor
        );
        cameraTarget.lerpVectors(
          screenCenterWorld,
          eyeWorld,
          alignAmount
        );
        if (progress > 0.64) cameraTarget.copy(eyeWorld);
        bloomAmount = smoothstep((progress - 0.9) / 0.1);
      }

      camera.lookAt(cameraTarget);
      camera.updateMatrixWorld();
      projectedEyeAnchor.copy(eyeWorld).project(camera);
      const eyeX =
        (projectedEyeAnchor.x * 0.5 + 0.5) * hostWidth;
      const eyeY =
        (-projectedEyeAnchor.y * 0.5 + 0.5) * hostHeight;
      if (eyeBloom && (bloomAmount > 0 || lastBloomAmount > 0)) {
        eyeBloom.style.opacity = String(bloomAmount);
        eyeBloom.style.clipPath =
          `circle(${(bloomAmount * 160).toFixed(1)}% at ${eyeX.toFixed(1)}px ${eyeY.toFixed(1)}px)`;
      }
      lastBloomAmount = bloomAmount;

      renderer.render(scene, camera);
      if (progress >= 0.999 && !cinematicTransitionRef.current) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const wakeForScroll = () => {
      if (!active || !inView || rafId) return;
      const heroStage = host.closest<HTMLElement>('#hero-stage');
      if (!heroStage) return;
      const scrollable = Math.max(1, heroStage.offsetHeight - window.innerHeight);
      const stageProgress = THREE.MathUtils.clamp(
        -heroStage.getBoundingClientRect().top / scrollable,
        0,
        1
      );
      if (stageProgress >= 0.999 && !cinematicTransitionRef.current) return;
      previousTime = 0;
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    window.addEventListener('scroll', wakeForScroll, { passive: true });

    return () => {
      active = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', wakeForScroll);
      environmentTarget.dispose();
      disposeTree(scene);
      disposeTree(roomEnvironment);
      renderer.dispose();
    };
  }, [cinematicTransitionRef, progressRef]);

  return (
    <div ref={hostRef} className="absolute inset-0 z-0 pointer-events-none">
      <canvas
        data-testid="hero-tv-canvas"
        aria-label={ariaLabel}
        className="absolute inset-0 block h-full w-full"
      />
    </div>
  );
}
