import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Brand-new 3D WebGL Landscape Hero:
 * An expansive, bilaterally symmetrical 3D kinetic particle wave canyon
 * flanked by twin receding rows of slender illuminated architectural monolith beams
 * over deep midnight obsidian (#06070B) with vermilion (#FF4D2E) & silver-blue crests.
 */
export function WebGLParticleWave() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const rect = container.getBoundingClientRect();
    const width = Math.max(rect.width, window.innerWidth);
    const height = Math.max(rect.height, window.innerHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06070b);
    scene.fog = new THREE.FogExp2(0x06070b, 0.062);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 80);
    camera.position.set(0, 2.35, 8.2);
    camera.lookAt(0, 0.25, -6);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // 1. Symmetrical 3D Kinetic Wave Terrain Particle Matrix (9,216 particles on hardware GPU)
    const cols = isSoftwareGl ? 60 : 128;
    const rows = isSoftwareGl ? 36 : 72;
    const totalPts = cols * rows;
    const positions = new Float32Array(totalPts * 3);

    const spanX = 22.0;
    const spanZ = 22.0;
    let ptr = 0;
    for (let iz = 0; iz < rows; iz++) {
      const z = 4.5 - (iz / (rows - 1)) * spanZ;
      for (let ix = 0; ix < cols; ix++) {
        // Strictly symmetric grid centered on X = 0
        const x = ((ix / (cols - 1)) - 0.5) * spanX;
        positions[ptr * 3 + 0] = x;
        positions[ptr * 3 + 1] = 0;
        positions[ptr * 3 + 2] = z;
        ptr++;
      }
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const particleUniforms = {
      uTime: { value: 0 },
      uMouseSym: { value: new THREE.Vector2(0.25, 0.5) },
      uPulse: { value: 0 },
      uPixelRatio: { value: dpr },
    };

    const particleMat = new THREE.ShaderMaterial({
      uniforms: particleUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uTime;
        uniform vec2 uMouseSym;
        uniform float uPulse;
        uniform float uPixelRatio;

        varying float vCrest;
        varying float vDepthAlpha;

        void main() {
          vec3 pos = position;
          float ax = abs(pos.x);

          // Central calm corridor opens cleanly around x=0 so hero typography reads with maximum contrast
          float valley = smoothstep(0.8, 5.2, ax);

          // Symmetrical dual-harmonic ocean swells moving smoothly away along Z
          float waveA = sin(ax * 0.85 - uTime * 1.15) * cos(pos.z * 0.55 + uTime * 0.75);
          float waveB = cos((ax * 0.55 - pos.z * 0.48) - uTime * 0.9) * 0.65;
          float ripple = sin(length(vec2(ax, pos.z + 2.0)) * 1.2 - uTime * 2.4) * (0.35 + uPulse * 0.85);

          float heightVal = (waveA + waveB + ripple * 0.4) * (0.45 + valley * 1.35);
          pos.y = heightVal - 0.8 + valley * 0.95;

          vCrest = clamp((heightVal + 0.6) / 2.2, 0.0, 1.0);

          // Depth + outer X edge dissolve
          float distFade = smoothstep(-17.5, -3.5, pos.z);
          float nearFade = 1.0 - smoothstep(1.8, 4.6, pos.z);
          float sideFade = 1.0 - smoothstep(7.2, 11.0, ax);
          vDepthAlpha = distFade * nearFade * sideFade * (0.28 + valley * 0.68);

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = (1.6 + vCrest * 2.6 + uMouseSym.y * 0.8) * uPixelRatio * (8.5 / max(-mvPos.z, 1.0));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying float vCrest;
        varying float vDepthAlpha;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float soft = smoothstep(0.5, 0.08, d);

          vec3 steelBlue = vec3(0.45, 0.56, 0.76);
          vec3 alabaster = vec3(0.96, 0.95, 0.92);
          vec3 vermilion = vec3(1.0, 0.30, 0.18);

          vec3 col = mix(steelBlue, alabaster, smoothstep(0.18, 0.72, vCrest));
          col = mix(col, vermilion, smoothstep(0.68, 1.0, vCrest));

          gl_FragColor = vec4(col, soft * vDepthAlpha * 0.88);
        }
      `,
    });
    const particleTerrain = new THREE.Points(particleGeo, particleMat);
    scene.add(particleTerrain);

    // 2. Twin Receding Architectural Light Pillars (7 symmetrical left/right pairs = 14 pillars)
    const pillarGroup = new THREE.Group();
    scene.add(pillarGroup);

    const pillarCountPairs = 7;
    const pillarGeo = new THREE.BoxGeometry(0.055, 4.8, 0.055);
    const pillarEdgeGeo = new THREE.EdgesGeometry(pillarGeo);

    const pillarCoreMat = new THREE.MeshBasicMaterial({
      color: 0xff4d2e,
      transparent: true,
      opacity: 0.22,
    });
    const pillarEdgeMat = new THREE.LineBasicMaterial({
      color: 0xf5f2eb,
      transparent: true,
      opacity: 0.42,
    });

    const pillarPairs: { left: THREE.Group; right: THREE.Group; baseX: number; baseZ: number; idx: number }[] = [];
    for (let i = 0; i < pillarCountPairs; i++) {
      const z = 0.8 - i * 2.35;
      const x = 3.2 + i * 0.32;
      const makePillar = (side: -1 | 1) => {
        const g = new THREE.Group();
        const box = new THREE.Mesh(pillarGeo, pillarCoreMat);
        const edge = new THREE.LineSegments(pillarEdgeGeo, pillarEdgeMat);
        g.add(box, edge);
        g.position.set(side * x, 0.4, z);
        pillarGroup.add(g);
        return g;
      };
      pillarPairs.push({
        left: makePillar(-1),
        right: makePillar(1),
        baseX: x,
        baseZ: z,
        idx: i,
      });
    }

    // Symmetrical Pointer Tracking
    const ptrTarget = new THREE.Vector2(0.25, 0.5);
    const ptrSmooth = new THREE.Vector2(0.25, 0.5);
    let pulse = 0;

    const onPointerMove = (e: PointerEvent) => {
      const bounds = container.getBoundingClientRect();
      if (e.clientY > bounds.bottom + 80) return;
      const sx = Math.abs((e.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5) * 2.0;
      const ny = 1.0 - (e.clientY - bounds.top) / Math.max(bounds.height, 1);
      ptrTarget.set(Math.min(1, sx), Math.max(0, Math.min(1, ny)));
    };

    const onPointerDown = (e: PointerEvent) => {
      const bounds = container.getBoundingClientRect();
      if (e.clientY <= bounds.bottom) {
        pulse = 1.0;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    const onResize = () => {
      const r = container.getBoundingClientRect();
      const w = Math.max(r.width, window.innerWidth);
      const h = Math.max(r.height, window.innerHeight);
      const nextDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(nextDpr);
      particleUniforms.uPixelRatio.value = nextDpr;
      pillarGroup.visible = w >= 640;
    };
    onResize();
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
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

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      ptrSmooth.x = THREE.MathUtils.damp(ptrSmooth.x, ptrTarget.x, 3.5, delta);
      ptrSmooth.y = THREE.MathUtils.damp(ptrSmooth.y, ptrTarget.y, 3.5, delta);
      pulse = THREE.MathUtils.damp(pulse, 0, 1.4, delta);

      particleUniforms.uTime.value = elapsed;
      particleUniforms.uMouseSym.value.copy(ptrSmooth);
      particleUniforms.uPulse.value = pulse;

      // Subtle symmetrical camera hover float
      camera.position.y = 2.35 + (ptrSmooth.y - 0.5) * 0.45 + Math.sin(elapsed * 0.4) * 0.08;
      camera.lookAt(0, 0.25, -6);

      // Pillars breathe in subtle symmetrical elevation waves
      for (const pair of pillarPairs) {
        const lift = Math.sin(elapsed * 0.9 - pair.idx * 0.55) * 0.28 + pulse * 0.45;
        const spreadX = pair.baseX + ptrSmooth.x * 0.35;
        pair.left.position.set(-spreadX, 0.3 + lift, pair.baseZ);
        pair.right.position.set(spreadX, 0.3 + lift, pair.baseZ);
      }
      pillarCoreMat.opacity = 0.18 + pulse * 0.25;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);

      particleGeo.dispose();
      particleMat.dispose();
      pillarGeo.dispose();
      pillarEdgeGeo.dispose();
      pillarCoreMat.dispose();
      pillarEdgeMat.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-[#06070B]" />
    </div>
  );
}
