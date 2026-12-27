/**
 * Rendering adapter: a turntable view of a plain band. It turns on its own, and the shopper can drag to spin or tilt
 * it. Renders only while on screen. Failures (no WebGL) are left to the caller, which keeps the photograph.
 */
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  DirectionalLight,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Vector2,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { bandProfile, METAL_TINTS } from './band-model';
import type { BandDimensions, MetalColour } from './band-model';

export const BAND_VIEW = {
  maxPixelRatio: 2,
  /** Around the ring; more segments keep the reflections smooth as it turns. */
  latheSegments: 160,
  /** Camera framing, in millimetres: far enough that a 21 mm ring fills about two thirds of the frame. */
  camera: { fov: 28, distance: 62, height: 7 },
  /** The ring leans back a little, as it does in the photograph, so the inside of the band shows. */
  restTilt: -0.32,
  /** Radians a second while left alone: one turn in about 14 seconds, slow enough to read the highlights. */
  autoSpin: 0.45,
  /** After a drag, the ring waits this long before it turns on its own again. */
  resumeAfterMs: 2_500,
  /** Radians per pixel dragged. */
  dragSpeed: 0.008,
  /** How far up or down the shopper may tilt it, either way. */
  maxTilt: 0.7,
  /** Share of the fling speed kept each frame after letting go. */
  inertia: 0.93,
  /** Share of the tilt kept each frame once it turns on its own, so it eases back upright. */
  tiltReturn: 0.96,
  metal: { roughness: 0.1, envMapIntensity: 1.6, clearcoat: 0.3 },
  /** Lifted so polished gold reads bright like the photographs, not bronze. */
  exposure: 1.35,
} as const;

export interface BandViewer {
  setColour: (colour: MetalColour) => void;
  resize: () => void;
  dispose: () => void;
}

/** A soft round shadow under the ring, so it sits on the backdrop instead of floating. */
function createContactShadow(width: number): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(40,30,25,0.22)');
    gradient.addColorStop(1, 'rgba(40,30,25,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  }
  const shadow = new Mesh(
    new PlaneGeometry(width, width * 0.35),
    new MeshBasicMaterial({
      map: new CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  return shadow;
}

function createBandMesh(
  band: BandDimensions,
  material: MeshPhysicalMaterial,
): Mesh {
  const points = bandProfile(band).map(
    (point) => new Vector2(point.radius, point.height),
  );
  const mesh = new Mesh(
    new LatheGeometry(points, BAND_VIEW.latheSegments),
    material,
  );
  // The lathe spins round Y, which lays the ring flat; stand it up so its opening faces the camera.
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

interface Turntable {
  /** Advances the turn by `seconds` and returns the pose to draw. */
  step: (seconds: number, now: number) => { yaw: number; tilt: number };
  dispose: () => void;
}

/** Tracks the drag and the turn; kept apart from rendering so the frame loop stays short. */
function createTurntable(element: HTMLElement, isReduced: boolean): Turntable {
  let yaw = 0.6;
  let tilt = 0;
  let velocity = 0;
  let lastX = 0;
  let lastY = 0;
  let dragging = false;
  let idleSince = isReduced ? Number.POSITIVE_INFINITY : 0;

  function handleDown(event: PointerEvent): void {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    velocity = 0;
    element.setPointerCapture(event.pointerId);
  }
  function handleMove(event: PointerEvent): void {
    if (!dragging) return;
    const deltaX = event.clientX - lastX;
    const deltaY = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    velocity = deltaX * BAND_VIEW.dragSpeed;
    yaw += velocity;
    tilt = Math.max(
      -BAND_VIEW.maxTilt,
      Math.min(BAND_VIEW.maxTilt, tilt + deltaY * BAND_VIEW.dragSpeed),
    );
  }
  function handleUp(event: PointerEvent): void {
    dragging = false;
    idleSince = isReduced ? Number.POSITIVE_INFINITY : performance.now();
    if (element.hasPointerCapture(event.pointerId)) {
      element.releasePointerCapture(event.pointerId);
    }
  }
  element.addEventListener('pointerdown', handleDown);
  element.addEventListener('pointermove', handleMove);
  element.addEventListener('pointerup', handleUp);
  element.addEventListener('pointercancel', handleUp);

  return {
    step(seconds: number, now: number): { yaw: number; tilt: number } {
      if (!dragging) {
        velocity *= BAND_VIEW.inertia;
        yaw += velocity;
        if (now - idleSince > BAND_VIEW.resumeAfterMs) {
          yaw += BAND_VIEW.autoSpin * seconds;
          // Ease the tilt back to rest while it turns on its own.
          tilt *= BAND_VIEW.tiltReturn;
        }
      }
      return { yaw, tilt };
    },
    dispose(): void {
      element.removeEventListener('pointerdown', handleDown);
      element.removeEventListener('pointermove', handleMove);
      element.removeEventListener('pointerup', handleUp);
      element.removeEventListener('pointercancel', handleUp);
    },
  };
}

/** Creates the viewer inside `container`. Throws if WebGL is unavailable; the caller keeps the photo then. */
export function createBandViewer(
  container: HTMLElement,
  band: BandDimensions,
  colour: MetalColour,
): BandViewer {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, BAND_VIEW.maxPixelRatio),
  );
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = BAND_VIEW.exposure;
  renderer.setClearColor('#000000', 0);
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const generator = new PMREMGenerator(renderer);
  const environment = new RoomEnvironment();
  const environmentTarget = generator.fromScene(environment, 0.03);
  scene.environment = environmentTarget.texture;
  environment.dispose();
  generator.dispose();
  const key = new DirectionalLight('#fff6e6', 1.6);
  key.position.set(-30, 50, 40);
  scene.add(key);

  const material = new MeshPhysicalMaterial({
    color: METAL_TINTS[colour],
    metalness: 1,
    ...BAND_VIEW.metal,
  });
  const ring = new Group();
  ring.add(createBandMesh(band, material));
  const pivot = new Group();
  pivot.rotation.x = BAND_VIEW.restTilt;
  pivot.add(ring);
  scene.add(pivot);
  const outerRadius = band.innerDiameterMm / 2 + band.thicknessMm;
  const shadow = createContactShadow(outerRadius * 1.9);
  shadow.position.y = -outerRadius - 0.4;
  scene.add(shadow);

  const camera = new PerspectiveCamera(BAND_VIEW.camera.fov, 1, 1, 400);
  camera.position.set(0, BAND_VIEW.camera.height, BAND_VIEW.camera.distance);
  camera.lookAt(0, -1, 0);

  const isReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  const turntable = createTurntable(renderer.domElement, isReduced);

  let frame = 0;
  let last = performance.now();
  let isVisible = false;
  function render(now: number): void {
    const seconds = Math.min((now - last) / 1_000, 0.1);
    last = now;
    const pose = turntable.step(seconds, now);
    ring.rotation.y = pose.yaw;
    pivot.rotation.x = BAND_VIEW.restTilt + pose.tilt;
    renderer.render(scene, camera);
    frame = isVisible ? requestAnimationFrame(render) : 0;
  }
  const observer = new IntersectionObserver(([entry]): void => {
    isVisible = entry?.isIntersecting ?? false;
    if (isVisible && frame === 0) {
      last = performance.now();
      frame = requestAnimationFrame(render);
    }
  });
  observer.observe(container);

  function resize(): void {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (frame === 0) renderer.render(scene, camera);
  }
  resize();

  return {
    setColour(next: MetalColour): void {
      material.color.set(METAL_TINTS[next]);
      if (frame === 0) renderer.render(scene, camera);
    },
    resize,
    dispose(): void {
      cancelAnimationFrame(frame);
      observer.disconnect();
      turntable.dispose();
      scene.traverse((object): void => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          for (const item of materials) {
            if (item instanceof MeshBasicMaterial) item.map?.dispose();
            item.dispose();
          }
        }
      });
      environmentTarget.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
