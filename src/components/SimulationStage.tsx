import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { SimulationType } from '../types';
import { DiagramSvg } from './DiagramSvg';

interface SimulationStageProps {
  type: SimulationType;
  enabled3D: boolean;
  darkMode?: boolean;
  angle: number;
  friction: number;
  mass: number;
  velocity: number;
  upperBound: number;
  resistance: number;
  isPlaying: boolean;
  resetSignal: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createArrowMesh(colorHex: number, length = 1.1): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.3,
    metalness: 0.2,
  });

  const shaftLen = Math.max(0.25, length - 0.22);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, shaftLen, 14), mat);
  shaft.position.y = shaftLen / 2;
  shaft.castShadow = true;

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 16), mat);
  head.position.y = shaftLen + 0.11;
  head.castShadow = true;

  group.add(shaft, head);
  return group;
}

export const SimulationStage: React.FC<SimulationStageProps> = ({
  type,
  enabled3D,
  darkMode = false,
  angle,
  friction,
  mass,
  velocity,
  upperBound,
  resistance,
  isPlaying,
  resetSignal,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const darkModeRef = useRef(darkMode);
  darkModeRef.current = darkMode;
  const paramsRef = useRef({ angle, friction, mass, velocity, upperBound, resistance, isPlaying, type });
  paramsRef.current = { angle, friction, mass, velocity, upperBound, resistance, isPlaying, type };

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const bgHex = darkMode ? 0x161614 : 0xf2f1ee;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 8, 22);
  }, [darkMode]);

  const simProgressRef = useRef({ t: 0 });
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    simProgressRef.current.t = 0;
    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }
    if (isPlaying) {
      tweenRef.current = gsap.to(simProgressRef.current, {
        t: 1,
        duration: 2.2,
        ease: 'power2.inOut',
        repeat: -1,
        repeatDelay: 0.4,
      });
    }
    return () => {
      if (tweenRef.current) {
        tweenRef.current.kill();
        tweenRef.current = null;
      }
    };
  }, [isPlaying, resetSignal, type]);

  useEffect(() => {
    if (!enabled3D || !mountRef.current) return;

    const container = mountRef.current;
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 154);

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialBg = darkModeRef.current ? 0x161614 : 0xf2f1ee;
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.Fog(initialBg, 8, 22);
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(3.1, 2.2, 4.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(0, 0.7, 0);

    // Three-point warm/cool studio rig
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0xd8d3c8, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.8);
    keyLight.position.set(4.5, 6.5, 4.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc5e0fc, 0.75);
    rimLight.position.set(-4.0, 3.0, -3.5);
    scene.add(rimLight);

    // Ground plane + subtle architectural grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: 0xeae8e3, roughness: 0.92, metalness: 0.02 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(10, 20, 0xd5d4d2, 0xe3e1de);
    grid.position.y = 0.004;
    scene.add(grid);

    // Root stage group rebuilt per simulation type
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const disposables: { dispose: () => void }[] = [];

    // Shared incline handles
    let wedgeMesh: THREE.Mesh | null = null;
    let railMesh: THREE.Mesh | null = null;
    let blockGroup: THREE.Group | null = null;
    let normalArrow: THREE.Group | null = null;
    let gravityArrow: THREE.Group | null = null;
    let frictionArrow: THREE.Group | null = null;

    // Shared projectile handles
    let projectileMesh: THREE.Group | null = null;
    let projCurvePoints: THREE.Vector3[] = [];
    let projTube: THREE.Mesh | null = null;

    // Shared integral handles
    let areaRibbon: THREE.Mesh | null = null;

    // Shared circuit handles
    let indicatorRing: THREE.Mesh | null = null;

    function buildSceneForType(simType: SimulationType) {
      stageGroup.clear();
      wedgeMesh = null;
      railMesh = null;
      blockGroup = null;
      normalArrow = null;
      gravityArrow = null;
      frictionArrow = null;
      projectileMesh = null;
      projTube = null;
      areaRibbon = null;
      indicatorRing = null;

      if (simType === 'incline') {
        const basePlate = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 0.1, 1.5),
          new THREE.MeshStandardMaterial({ color: 0xd5d4d2, roughness: 0.7, metalness: 0.2 }),
        );
        basePlate.position.set(0, 0.05, 0);
        basePlate.receiveShadow = true;
        stageGroup.add(basePlate);

        const shape = new THREE.Shape();
        shape.moveTo(-1.4, 0);
        shape.lineTo(1.4, 0);
        shape.lineTo(1.4, 1.55);
        shape.closePath();

        const wedgeGeo = new THREE.ExtrudeGeometry(shape, {
          depth: 1.1,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.03,
          bevelSegments: 2,
        });
        wedgeGeo.translate(0, 0, -0.55);
        disposables.push(wedgeGeo);

        wedgeMesh = new THREE.Mesh(
          wedgeGeo,
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.08 }),
        );
        wedgeMesh.position.set(0, 0.1, 0);
        wedgeMesh.castShadow = true;
        wedgeMesh.receiveShadow = true;
        stageGroup.add(wedgeMesh);

        // Dark metal slope rail trim
        railMesh = new THREE.Mesh(
          new THREE.BoxGeometry(3.15, 0.05, 0.08),
          new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.35, metalness: 0.65 }),
        );
        railMesh.position.set(0, 0.9, 0.58);
        stageGroup.add(railMesh);

        // Composite 4-part sliding block
        blockGroup = new THREE.Group();
        const blockBody = new THREE.Mesh(
          new THREE.BoxGeometry(0.58, 0.36, 0.52),
          new THREE.MeshStandardMaterial({ color: 0x3f96f3, roughness: 0.35, metalness: 0.25 }),
        );
        blockBody.position.y = 0.21;
        blockBody.castShadow = true;

        const frictionPad = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.06, 0.50),
          new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.85, metalness: 0.05 }),
        );
        frictionPad.position.y = 0.03;

        const topBracket = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.08, 0.24),
          new THREE.MeshStandardMaterial({ color: 0xe3e1de, roughness: 0.25, metalness: 0.8 }),
        );
        topBracket.position.y = 0.42;

        const pin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 0.14, 14),
          new THREE.MeshStandardMaterial({ color: 0xe96e3a, roughness: 0.3, metalness: 0.5 }),
        );
        pin.position.y = 0.47;

        blockGroup.add(frictionPad, blockBody, topBracket, pin);

        // Force arrows attached to block center
        normalArrow = createArrowMesh(0x3f96f3, 0.95);
        normalArrow.position.set(0, 0.25, 0);

        gravityArrow = createArrowMesh(0xe96e3a, 0.85);
        gravityArrow.position.set(0, 0.25, 0);
        gravityArrow.rotation.z = Math.PI / 2;

        frictionArrow = createArrowMesh(0xed6f68, 0.6);
        frictionArrow.position.set(0, 0.25, 0);
        frictionArrow.rotation.z = -Math.PI / 2;

        blockGroup.add(normalArrow, gravityArrow, frictionArrow);
        stageGroup.add(blockGroup);

        camera.position.set(2.9, 2.1, 4.1);
        controls.target.set(0, 0.75, 0);
      } else if (simType === 'projectile') {
        const cliff = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 1.0, 1.3),
          new THREE.MeshStandardMaterial({ color: 0xe3e1de, roughness: 0.8, metalness: 0.05 }),
        );
        cliff.position.set(-1.35, 0.5, 0);
        cliff.castShadow = true;
        cliff.receiveShadow = true;
        stageGroup.add(cliff);

        const launcher = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.09, 0.55, 16),
          new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3, metalness: 0.8 }),
        );
        launcher.position.set(-0.95, 1.15, 0);
        launcher.rotation.z = -Math.PI / 3;
        stageGroup.add(launcher);

        projectileMesh = new THREE.Group();
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 24, 24),
          new THREE.MeshStandardMaterial({ color: 0xe96e3a, roughness: 0.25, metalness: 0.4 }),
        );
        ball.castShadow = true;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.02, 10, 24),
          new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3, metalness: 0.7 }),
        );
        projectileMesh.add(ball, ring);
        stageGroup.add(projectileMesh);

        camera.position.set(0.2, 2.2, 4.6);
        controls.target.set(0.3, 0.8, 0);
      } else if (simType === 'integral') {
        const axisMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 });
        const xAxis = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.03, 0.03), axisMat);
        xAxis.position.set(0, 0.05, 0);
        const yAxis = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.2, 0.03), axisMat);
        yAxis.position.set(-0.5, 1.1, 0);
        stageGroup.add(xAxis, yAxis);

        // Parabolic curve bars (3D Riemann slabs)
        const slabGroup = new THREE.Group();
        const count = 14;
        for (let i = 0; i < count; i++) {
          const xNorm = -1 + (i / (count - 1)) * 4;
          const yLow = xNorm * xNorm * 0.16;
          const yHigh = (2 * xNorm + 3) * 0.16;
          const h = Math.max(0.05, yHigh - yLow);
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, h, 0.48),
            new THREE.MeshStandardMaterial({
              color: i % 2 === 0 ? 0x3f96f3 : 0xa27aff,
              roughness: 0.35,
              metalness: 0.15,
            }),
          );
          bar.position.set(-0.5 + xNorm * 0.55, 0.05 + yLow + h / 2, 0);
          bar.castShadow = true;
          slabGroup.add(bar);
        }
        areaRibbon = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.04, 0.04),
          new THREE.MeshStandardMaterial({ visible: false }),
        );
        stageGroup.add(slabGroup, areaRibbon);

        camera.position.set(1.8, 2.1, 4.1);
        controls.target.set(0.2, 0.8, 0);
      } else {
        // Circuit 3D board
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 0.14, 1.9),
          new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.65, metalness: 0.15 }),
        );
        board.position.set(0, 0.07, 0);
        board.receiveShadow = true;
        stageGroup.add(board);

        const source = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.65, 24),
          new THREE.MeshStandardMaterial({ color: 0xffa800, roughness: 0.35, metalness: 0.45 }),
        );
        source.position.set(-1.0, 0.46, 0);
        source.castShadow = true;

        const r1 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.6, 18),
          new THREE.MeshStandardMaterial({ color: 0xe96e3a, roughness: 0.4, metalness: 0.2 }),
        );
        r1.rotation.z = Math.PI / 2;
        r1.position.set(0, 0.32, -0.45);
        r1.castShadow = true;

        const r2 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.6, 18),
          new THREE.MeshStandardMaterial({ color: 0x3f96f3, roughness: 0.4, metalness: 0.2 }),
        );
        r2.rotation.x = Math.PI / 2;
        r2.position.set(0.65, 0.32, 0);
        r2.castShadow = true;

        indicatorRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.26, 0.05, 14, 32),
          new THREE.MeshStandardMaterial({ color: 0x3aa65e, roughness: 0.25, metalness: 0.5 }),
        );
        indicatorRing.position.set(1.15, 0.42, 0);

        stageGroup.add(source, r1, r2, indicatorRing);
        camera.position.set(0.4, 2.4, 3.8);
        controls.target.set(0, 0.3, 0);
      }
    }

    buildSceneForType(paramsRef.current.type);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    function updateDynamicTransforms() {
      const p = paramsRef.current;
      const t = simProgressRef.current.t;

      if (p.type === 'incline' && wedgeMesh && blockGroup && normalArrow && gravityArrow && frictionArrow && railMesh) {
        const thetaRad = THREE.MathUtils.degToRad(p.angle);
        const tanVal = Math.tan(thetaRad);
        const scaleY = THREE.MathUtils.clamp(tanVal / Math.tan(THREE.MathUtils.degToRad(30)), 0.4, 1.9);

        wedgeMesh.scale.set(1, scaleY, 1);

        const slopeLen = Math.hypot(2.8, 1.55 * scaleY);
        railMesh.scale.set(slopeLen / 3.15, 1, 1);
        railMesh.position.set(0, 0.1 + (1.55 * scaleY) / 2, 0.58);
        railMesh.rotation.z = Math.atan2(1.55 * scaleY, 2.8);

        const slopeAngle = Math.atan2(1.55 * scaleY, 2.8);
        const slideOffset = THREE.MathUtils.lerp(0.65, -0.75, t);

        const xMid = slideOffset * Math.cos(slopeAngle);
        const yMid = 0.1 + (1.55 * scaleY) / 2 + slideOffset * Math.sin(slopeAngle);

        blockGroup.position.set(xMid, yMid, 0);
        blockGroup.rotation.z = slopeAngle;

        const scaleMass = THREE.MathUtils.clamp(0.85 + (p.mass - 5) * 0.04, 0.75, 1.25);
        normalArrow.scale.set(1, Math.cos(thetaRad) * scaleMass, 1);
        gravityArrow.scale.set(1, Math.max(0.35, Math.sin(thetaRad) * 1.4 * scaleMass), 1);
        frictionArrow.scale.set(1, Math.max(0.15, p.friction * Math.cos(thetaRad) * 2.2 * scaleMass), 1);
      } else if (p.type === 'projectile' && projectileMesh) {
        const rad = THREE.MathUtils.degToRad(p.angle);
        const v0 = p.velocity * 0.11;
        const vx = v0 * Math.cos(rad);
        const vy = v0 * Math.sin(rad);
        const g = 1.6;
        const tMax = (vy + Math.sqrt(vy * vy + 2 * g * 1.05)) / g;
        const curT = t * tMax;

        const px = -0.8 + vx * curT;
        const py = Math.max(0.15, 1.15 + vy * curT - 0.5 * g * curT * curT);
        projectileMesh.position.set(px, py, 0);
        projectileMesh.rotation.z -= 0.08;

        if (!projTube || projCurvePoints.length === 0) {
          projCurvePoints = [];
          for (let i = 0; i <= 20; i++) {
            const st = (i / 20) * tMax;
            projCurvePoints.push(new THREE.Vector3(-0.8 + vx * st, Math.max(0.12, 1.15 + vy * st - 0.5 * g * st * st), 0));
          }
          const curve = new THREE.CatmullRomCurve3(projCurvePoints);
          const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.025, 8, false);
          projTube = new THREE.Mesh(
            tubeGeo,
            new THREE.MeshStandardMaterial({ color: 0x3f96f3, roughness: 0.4 }),
          );
          stageGroup.add(projTube);
        }
      } else if (p.type === 'circuit' && indicatorRing) {
        indicatorRing.rotation.y += 0.02;
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      controls.update();
      updateDynamicTransforms();
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 154);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      envTex.dispose();
      renderer.dispose();
      sceneRef.current = null;
    };
  }, [enabled3D, type]);

  if (!enabled3D) {
    return (
      <div className="bg-surface rounded-base border border-hairline p-sm">
        <DiagramSvg
          kind={type}
          angle={angle}
          friction={friction}
          mass={mass}
          velocity={velocity}
          upperBound={upperBound}
          resistance={resistance}
        />
      </div>
    );
  }

  return (
    <div className="relative bg-surface rounded-base border border-hairline overflow-hidden">
      <div
        ref={mountRef}
        className="w-full h-[156px] sm:h-[176px] cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D Physics & Calculus Simulation Viewport"
      />
      <div className="pointer-events-none absolute bottom-2 right-2.5 bg-card/90 border border-hairline rounded-pill px-2.5 py-0.5 text-[10px] font-mono text-ink2">
        Drag to orbit · 3D Live
      </div>
    </div>
  );
};
