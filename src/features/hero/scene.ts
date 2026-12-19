/** Rendering adapter: owns the WebGL lifecycle and scroll-controlled transforms. */
import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { createEmerald, createSetting } from './jewellery';
import { createChain } from './chain';
import type { GemLook } from './gem-looks';
import { getScenePose } from './choreography';
import { transition } from './story';

const MAX_PIXEL_RATIO = 1.75;
const PORTRAIT_WIDTH = 1_536;
const PORTRAIT_HEIGHT = 1_024;
const PORTRAIT_GEM_CENTER_Y = 840;
const PORTRAIT_GEM_HEIGHT = 130;

/** Lets another page reuse the story with its own stone and photograph. */
export interface JewellerySceneOptions {
  readonly look?: GemLook;
  readonly portraitSelector?: string;
}

export interface JewelleryScene {
  update: (progress: number) => void;
  resize: () => void;
  dispose: () => void;
}

function createShadow(): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(0,0,0,0.16)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  }
  const shadow = new Mesh(
    new PlaneGeometry(5, 0.75),
    new MeshBasicMaterial({
      map: new CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.set(0, -1.9, -1);
  return shadow;
}

/** Creates a disposable scene; renderer failures are handled by the UI boundary. */
export function createJewelleryScene(
  container: HTMLElement,
  options: JewellerySceneOptions = {},
): JewelleryScene {
  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor('#f8eee1', 0);
  container.appendChild(renderer.domElement);
  const scene = new Scene();
  const camera = new PerspectiveCamera(31, 1, 0.1, 60);
  camera.position.set(0, 0.6, 12);
  camera.lookAt(0, 0.15, 0);
  const environment = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const environmentTarget = generator.fromScene(environment, 0.04);
  scene.environment = environmentTarget.texture;
  scene.environmentIntensity = 1.5;
  environment.dispose();
  generator.dispose();
  scene.add(new AmbientLight('#fffaf1', 0.6));
  const key = new DirectionalLight('#fff5dc', 2.5);
  key.position.set(-4, 5, 6);
  scene.add(key);
  const rim = new DirectionalLight('#edf2ff', 2.3);
  rim.position.set(4, 1, -2);
  scene.add(rim);
  const gold = new MeshStandardMaterial({
    color: '#b6904c',
    metalness: 1,
    roughness: 0.17,
    envMapIntensity: 0.85,
  });
  const assembly = new Group();
  const emerald = createEmerald(options.look);
  const settingGold = gold.clone();
  settingGold.transparent = true;
  const setting = createSetting(settingGold);
  assembly.add(emerald, setting);
  scene.add(assembly);
  const chain = createChain(gold);
  assembly.add(chain);
  const shadow = createShadow();
  scene.add(shadow);

  let photoPose = { scale: 0.53, y: -1.1 };

  function alignToPhotograph(): void {
    const portrait = container.parentElement?.querySelector<HTMLElement>(
      options.portraitSelector ?? '.portrait',
    );
    const image = portrait?.querySelector('img');
    if (!portrait || !image || container.clientHeight === 0) return;
    const imageScale = Math.max(
      portrait.clientWidth / PORTRAIT_WIDTH,
      portrait.clientHeight / PORTRAIT_HEIGHT,
    );
    const objectPosition =
      Number.parseFloat(getComputedStyle(image).objectPosition.split(' ')[1]) /
      100;
    const cropTop =
      (PORTRAIT_HEIGHT * imageScale - portrait.clientHeight) * objectPosition;
    const targetY =
      portrait.offsetTop +
      PORTRAIT_GEM_CENTER_Y * imageScale -
      cropTop -
      container.offsetTop;
    const ray = new Vector3(0, 1 - (2 * targetY) / container.clientHeight, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize();
    const point = camera.position
      .clone()
      .addScaledVector(ray, -camera.position.z / ray.z);
    const bottom = new Vector3(0, point.y - 1.32, 0).project(camera);
    const top = new Vector3(0, point.y + 1.32, 0).project(camera);
    const renderedHeight =
      (Math.abs(top.y - bottom.y) * container.clientHeight) / 2;
    photoPose = {
      scale: (PORTRAIT_GEM_HEIGHT * imageScale) / renderedHeight,
      y: point.y,
    };
  }

  function resize(): void {
    const { width, height } = container.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.position.z = camera.aspect < 0.75 ? 15 : 12;
    camera.lookAt(0, 0.15, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    alignToPhotograph();
  }

  function update(progress: number): void {
    const pose = getScenePose(progress);
    const handoff = transition(progress, 0.82, 0.9);
    assembly.scale.setScalar(
      pose.scale + (photoPose.scale - pose.scale) * handoff,
    );
    assembly.position.y =
      pose.assemblyY + (photoPose.y - pose.assemblyY) * handoff;
    emerald.position.y = pose.stoneY;
    emerald.rotation.set(
      0.1 * (1 - Math.min(progress / 0.36, 1)),
      pose.stoneRotationY,
      pose.stoneRotationZ,
    );
    setting.position.set(0, pose.settingY, pose.settingZ);
    settingGold.opacity = pose.settingOpacity;
    setting.visible = pose.settingOpacity > 0;
    chain.count = pose.chainCount;
    shadow.material.opacity = pose.shadowOpacity;
    scene.updateMatrixWorld(true);
    emerald.material.uniforms.uCameraLocal.value.copy(camera.position);
    emerald.worldToLocal(emerald.material.uniforms.uCameraLocal.value);
    emerald.material.uniforms.uWorldMatrix.value.copy(emerald.matrixWorld);
    renderer.render(scene, camera);
  }

  function dispose(): void {
    scene.traverse((object: Object3D): void => {
      if (object instanceof Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        for (const material of materials) material.dispose();
      }
    });
    shadow.material.map?.dispose();
    environmentTarget.dispose();
    scene.environment = null;
    scene.background = new Color('#f8eee1');
    renderer.dispose();
    renderer.domElement.remove();
  }
  resize();
  update(0);
  return { update, resize, dispose };
}
