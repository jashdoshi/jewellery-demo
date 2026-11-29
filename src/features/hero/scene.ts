/** Rendering adapter: owns the WebGL lifecycle and scroll-controlled transforms. */
import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  TorusGeometry,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { createEmerald, createSetting } from './jewellery';
import { transition } from './story';

const CHAIN_LINK_COUNT = 180;
const MAX_PIXEL_RATIO = 1.75;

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
    gradient.addColorStop(0, 'rgba(0,65,42,0.22)');
    gradient.addColorStop(1, 'rgba(0,65,42,0)');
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
export function createJewelleryScene(container: HTMLElement): JewelleryScene {
  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor('#f4f1e9', 0);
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
  const rim = new DirectionalLight('#d5fff3', 2.3);
  rim.position.set(4, 1, -2);
  scene.add(rim);
  const gold = new MeshStandardMaterial({
    color: '#b6904c',
    metalness: 1,
    roughness: 0.17,
    envMapIntensity: 0.85,
  });
  const assembly = new Group();
  const emerald = createEmerald();
  const setting = createSetting(gold);
  assembly.add(emerald, setting);
  scene.add(assembly);
  const chain = new InstancedMesh(
    new TorusGeometry(0.062, 0.014, 7, 10),
    gold,
    CHAIN_LINK_COUNT,
  );
  chain.frustumCulled = false;
  scene.add(chain);
  const link = new Object3D();
  const shadow = createShadow();
  scene.add(shadow);

  function resize(): void {
    const { width, height } = container.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.position.z = camera.aspect < 0.75 ? 15 : 12;
    camera.updateProjectionMatrix();
  }

  function update(progress: number): void {
    const seated = transition(progress, 0.35, 0.5);
    const necklace = transition(progress, 0.5, 0.71);
    const sweep = transition(progress, 0.1, 0.3);
    const scale = 1.45 - necklace * 0.94;
    assembly.scale.setScalar(scale);
    assembly.position.y = -necklace * 1.05;
    emerald.position.y = (1 - seated) * transition(progress, 0.29, 0.38) * 1.25;
    emerald.rotation.set(
      (1 - seated) * 0.18,
      (1 - seated) * (-0.65 + progress * 7.3),
      (1 - seated) * -0.24,
    );
    setting.visible = progress > 0.3;
    setting.position.y = (1 - seated) * -1.7;
    setting.rotation.x = (1 - seated) * 1.4;
    chain.visible = progress > 0.1;
    // O(n), bounded at 180 instances; all links share one geometry and material.
    for (let index = 0; index < CHAIN_LINK_COUNT; index += 1) {
      const fraction = index / (CHAIN_LINK_COUNT - 1);
      const angle = fraction * Math.PI * 2;
      const sweepX = fraction * 12 - 6 + (1 - sweep) * 12;
      const sweepY =
        Math.sin(fraction * Math.PI * 3 + progress * 5) * 0.8 + 0.6;
      const necklaceX = Math.sin(angle) * 2.1;
      const necklaceY = (1 - Math.cos(angle)) * 1.45 - 0.33;
      link.position.set(
        sweepX * (1 - necklace) + necklaceX * necklace,
        sweepY * (1 - necklace) + necklaceY * necklace,
        0.8 * (1 - necklace) - 0.12 * necklace,
      );
      link.rotation.set(
        0,
        index % 2 === 0 ? 0 : Math.PI / 2.6,
        necklace * Math.atan2(-2.1 * Math.cos(angle), 1.45 * Math.sin(angle)),
      );
      link.scale.set(0.78, 1.15, 1);
      link.updateMatrix();
      chain.setMatrixAt(index, link.matrix);
    }
    chain.instanceMatrix.needsUpdate = true;
    shadow.material.opacity = 1 - necklace;
    shadow.scale.x = 1 - necklace * 0.4;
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
    scene.background = new Color('#f4f1e9');
    renderer.dispose();
    renderer.domElement.remove();
  }
  resize();
  update(0);
  return { update, resize, dispose };
}
