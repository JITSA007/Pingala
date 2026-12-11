import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function createCyberRenderer(width: number, height: number): {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
} {
  const isSoftwareGl = detectSoftwareGl();
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(Math.max(1, width), Math.max(1, height), false);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  return { renderer, isSoftwareGl };
}

export function attachStudioLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
  scene.environment = envTex;
  roomEnv.dispose();
  pmremGenerator.dispose();

  // Warm key light + cool hemisphere fill + crisp cyan rim light
  const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.2);
  keyLight.position.set(5, 7, 6);
  scene.add(keyLight);

  const hemiLight = new THREE.HemisphereLight(0x6366f1, 0x0b1120, 0.95);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.5);
  rimLight.position.set(-6, 3, -5);
  scene.add(rimLight);

  return envTex;
}

export function scheduleNextFrame(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  cb: () => void,
  setHandle: (id: number, isTimeout: boolean) => void,
  isDisposed?: () => boolean,
) {
  if (isDisposed?.()) return;

  if (!isSoftwareGl) {
    const rafId = requestAnimationFrame(cb);
    setHandle(rafId, false);
    return;
  }

  const gl = renderer.getContext() as WebGL2RenderingContext | null;
  if (!gl || typeof gl.fenceSync !== 'function') {
    const tId = window.setTimeout(cb, 90);
    setHandle(tId, true);
    return;
  }

  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    if (isDisposed?.()) {
      if (sync) {
        try {
          gl.deleteSync(sync);
        } catch {
          // ignore if context lost
        }
      }
      return;
    }
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
    if (state === gl.UNSIGNALED) {
      const tId = window.setTimeout(poll, 6);
      setHandle(tId, true);
    } else {
      if (sync) gl.deleteSync(sync);
      const tId = window.setTimeout(cb, 85);
      setHandle(tId, true);
    }
  };
  const tId = window.setTimeout(poll, 6);
  setHandle(tId, true);
}
