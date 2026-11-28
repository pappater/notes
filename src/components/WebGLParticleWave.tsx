import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _colDeep = new THREE.Color(0x162038);
const _colSteel = new THREE.Color(0x9db4d0);
const _colVermilion = new THREE.Color(0xff4d2e);
const _colAlabaster = new THREE.Color(0xf5f2eb);

/**
 * Symmetrical 3D Kinetic Crystalline Sanctuary & Volumetric Wave Canvas
 * - 220 beveled PBR metallic diamond prisms arranged in mirrored cathedral wings
 * - Studio RoomEnvironment reflections + warm vermilion key & cool steel rim lighting
 * - Custom GLSL upper & lower symmetrical wireframe canopies
 * - 6 composite multi-part architectural pylons receding along depth
 * - Interactive pointer banking & click-triggered radial shockwave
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
    scene.fog = new THREE.FogExp2(0x06070b, 0.056);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 90);
    camera.position.set(0, 1.4, 9.2);
    camera.lookAt(0, 0.1, -6.0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // Mandatory Studio Reflection Environment for crisp metallic highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Warm/Cool 3-Point + Horizon Core Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x9db4d0, 0x0b0e18, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xff6b4a, 3.0);
    keyLight.position.set(0, 7.5, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb8d0ee, 2.4);
    rimLight.position.set(0, 3.8, -14);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0xff4d2e, 7.5, 22, 1.35);
    coreLight.position.set(0, 0.2, -3.2);
    scene.add(coreLight);

    // -------------------------------------------------------------------------
    // 1. MIRRORED KINETIC PRISM WINGS (220 Beveled PBR Extruded Diamond Blades)
    // -------------------------------------------------------------------------
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0.56);
    bladeShape.lineTo(0.24, 0);
    bladeShape.lineTo(0, -0.56);
    bladeShape.lineTo(-0.24, 0);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    bladeGeo.center();

    const bladeMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 0.95,
      clearcoatRoughness: 0.1,
      reflectivity: 1.0,
    });

    const colsPerSide = 10;
    const rowsZ = 11;
    const totalBlades = colsPerSide * rowsZ * 2;
    const bladeMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, totalBlades);
    bladeMesh.frustumCulled = false;

    interface BladeMeta {
      side: -1 | 1;
      col: number;
      row: number;
      baseX: number;
      baseY: number;
      baseZ: number;
      scale: number;
      distCenter: number;
    }

    const bladesMeta: BladeMeta[] = [];
    let bIdx = 0;
    for (let r = 0; r < rowsZ; r++) {
      const z = 2.6 - r * 1.48;
      for (let c = 0; c < colsPerSide; c++) {
        // Leave central cathedral aisle clear right behind the center wordmark while curving up cleanly
        const colNorm = c / (colsPerSide - 1);
        const absX = 1.45 + c * 0.72 + r * 0.16;
        const archY = -1.25 + Math.pow(colNorm, 1.45) * 3.15 - r * 0.04;
        const scale = 0.65 + colNorm * 0.62;

        for (const side of [-1, 1] as const) {
          const x = side * absX;
          const distCenter = Math.hypot(absX, z + 3.0);
          bladesMeta.push({
            side,
            col: c,
            row: r,
            baseX: x,
            baseY: archY,
            baseZ: z,
            scale,
            distCenter,
          });

          // Color progression: deep cobalt inner ribs -> steel silver mid -> vermilion tipped wings
          if (colNorm < 0.45) {
            _color.copy(_colDeep).lerp(_colSteel, colNorm / 0.45);
          } else {
            _color.copy(_colSteel).lerp(_colVermilion, Math.pow((colNorm - 0.45) / 0.55, 1.3));
          }
          bladeMesh.setColorAt(bIdx, _color);
          bIdx++;
        }
      }
    }
    if (bladeMesh.instanceColor) bladeMesh.instanceColor.needsUpdate = true;
    scene.add(bladeMesh);

    // -------------------------------------------------------------------------
    // 2. UPPER & LOWER SYMMETRICAL PARAMETRIC WAVE LATTICE CANOPIES
    // -------------------------------------------------------------------------
    const canopyUniforms = {
      uTime: { value: 0 },
      uMouseSym: { value: new THREE.Vector2(0.25, 0.5) },
      uPulse: { value: 0 },
      uPulseAge: { value: 9.0 },
    };

    const makeCanopy = (isUpper: boolean) => {
      const geo = new THREE.PlaneGeometry(24, 20, 88, 60);
      geo.rotateX(-Math.PI / 2);

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          ...canopyUniforms,
          uDir: { value: isUpper ? -1.0 : 1.0 },
          uBaseY: { value: isUpper ? 3.85 : -2.15 },
        },
        transparent: true,
        depthWrite: false,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          uniform float uTime;
          uniform vec2 uMouseSym;
          uniform float uPulse;
          uniform float uPulseAge;
          uniform float uDir;
          uniform float uBaseY;

          varying float vEnergy;
          varying float vFade;

          void main() {
            vec3 pos = position;
            float ax = abs(pos.x);
            float zOff = pos.z - 4.0;

            float swell = sin(ax * 0.85 - uTime * 1.15) * cos(zOff * 0.55 + uTime * 0.8);
            float crossFold = cos(ax * 0.48 + zOff * 0.42 - uTime * 0.7) * 0.42;

            float radial = length(vec2(ax * 0.7, zOff + 2.5));
            float shock = exp(-pow(radial - uPulseAge * 9.5, 2.0) * 0.35) * uPulse * 1.1;

            float archCurve = smoothstep(0.5, 9.5, ax) * 1.65 * uDir;
            pos.y = uBaseY + archCurve + (swell * 0.42 + crossFold * 0.25 + shock) * (0.45 + uMouseSym.y * 0.45);

            vEnergy = clamp(abs(swell) * 0.55 + shock * 0.9, 0.0, 1.0);

            float distFade = smoothstep(-14.0, -2.5, zOff) * (1.0 - smoothstep(2.5, 5.5, zOff));
            float edgeFade = 1.0 - smoothstep(6.5, 11.8, ax);
            float centerOpen = smoothstep(0.3, 2.8, ax);
            vFade = distFade * edgeFade * (0.2 + centerOpen * 0.8);

            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          varying float vEnergy;
          varying float vFade;

          void main() {
            vec3 steel = vec3(0.55, 0.68, 0.86);
            vec3 vermilion = vec3(1.0, 0.30, 0.18);
            vec3 alabaster = vec3(0.96, 0.95, 0.92);

            vec3 col = mix(steel, alabaster, smoothstep(0.3, 0.72, vEnergy));
            col = mix(col, vermilion, smoothstep(0.62, 0.98, vEnergy));

            gl_FragColor = vec4(col, vFade * (0.16 + vEnergy * 0.34));
          }
        `,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, 0, -4.0);
      return { mesh, geo, mat };
    };

    const lowerCanopy = makeCanopy(false);
    const upperCanopy = makeCanopy(true);
    scene.add(lowerCanopy.mesh, upperCanopy.mesh);

    // -------------------------------------------------------------------------
    // 3. COMPOSITE 4-PART SYMMETRICAL ARCHITECTURAL MONOLITH PYLONS (6 Towers)
    // -------------------------------------------------------------------------
    const pylonGroup = new THREE.Group();
    scene.add(pylonGroup);

    const plinthGeo = new THREE.BoxGeometry(0.46, 0.42, 0.46);
    const shaftGeo = new THREE.BoxGeometry(0.18, 5.4, 0.18);
    const shaftEdges = new THREE.EdgesGeometry(shaftGeo);
    const slitGeo = new THREE.BoxGeometry(0.032, 4.9, 0.2);
    const crownGeo = new THREE.OctahedronGeometry(0.18, 0);

    const pylonBodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x101524,
      metalness: 0.9,
      roughness: 0.25,
      clearcoat: 0.7,
    });
    const pylonEdgeMat = new THREE.LineBasicMaterial({
      color: 0x9db4d0,
      transparent: true,
      opacity: 0.45,
    });
    const pylonSlitMat = new THREE.MeshBasicMaterial({
      color: 0xff4d2e,
      transparent: true,
      opacity: 0.85,
    });
    const pylonCrownMat = new THREE.MeshPhysicalMaterial({
      color: 0xf5f2eb,
      metalness: 0.85,
      roughness: 0.15,
    });

    interface PylonPair {
      left: THREE.Group;
      right: THREE.Group;
      crownL: THREE.Mesh;
      crownR: THREE.Mesh;
      baseX: number;
      baseZ: number;
      idx: number;
    }

    const pylonPairs: PylonPair[] = [];
    const buildPylon = (): { root: THREE.Group; crown: THREE.Mesh } => {
      const root = new THREE.Group();
      const plinth = new THREE.Mesh(plinthGeo, pylonBodyMat);
      plinth.position.y = -2.4;

      const shaft = new THREE.Mesh(shaftGeo, pylonBodyMat);
      shaft.position.y = 0.2;

      const cage = new THREE.LineSegments(shaftEdges, pylonEdgeMat);
      cage.position.y = 0.2;

      const slit = new THREE.Mesh(slitGeo, pylonSlitMat);
      slit.position.y = 0.2;

      const crown = new THREE.Mesh(crownGeo, pylonCrownMat);
      crown.position.y = 3.25;

      root.add(plinth, shaft, cage, slit, crown);
      pylonGroup.add(root);
      return { root, crown };
    };

    for (let i = 0; i < 3; i++) {
      const baseX = 4.9 + i * 1.45;
      const baseZ = -1.6 - i * 3.8;
      const leftBuilt = buildPylon();
      const rightBuilt = buildPylon();
      leftBuilt.root.position.set(-baseX, 0, baseZ);
      rightBuilt.root.position.set(baseX, 0, baseZ);
      pylonPairs.push({
        left: leftBuilt.root,
        right: rightBuilt.root,
        crownL: leftBuilt.crown,
        crownR: rightBuilt.crown,
        baseX,
        baseZ,
        idx: i,
      });
    }

    // -------------------------------------------------------------------------
    // 4. MIRRORED HORIZON EMBER FIELD & CENTRAL LIGHT SEAM (2,400 Particles)
    // -------------------------------------------------------------------------
    const emberPairs = 1200;
    const emberTotal = emberPairs * 2;
    const emberPos = new Float32Array(emberTotal * 3);
    const emberSeed = new Float32Array(emberTotal * 2);

    for (let i = 0; i < emberPairs; i++) {
      const xMag = 0.4 + Math.pow(Math.random(), 0.72) * 10.2;
      const y = (Math.random() - 0.5) * 6.5;
      const z = 2.0 - Math.random() * 17.5;
      const speed = 0.35 + Math.random() * 0.9;
      const phase = Math.random() * Math.PI * 2;

      // Left particle & mirrored Right particle for crisp symmetry
      for (let s = 0; s < 2; s++) {
        const idx = i * 2 + s;
        emberPos[idx * 3 + 0] = s === 0 ? -xMag : xMag;
        emberPos[idx * 3 + 1] = y;
        emberPos[idx * 3 + 2] = z;
        emberSeed[idx * 2 + 0] = speed;
        emberSeed[idx * 2 + 1] = phase;
      }
    }

    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    emberGeo.setAttribute('aSeed', new THREE.BufferAttribute(emberSeed, 2));

    const emberMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: canopyUniforms.uTime,
        uPulse: canopyUniforms.uPulse,
        uPixelRatio: { value: dpr },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec2 aSeed;
        uniform float uTime;
        uniform float uPulse;
        uniform float uPixelRatio;

        varying float vHeat;
        varying float vAlpha;

        void main() {
          vec3 pos = position;
          float speed = aSeed.x;
          float phase = aSeed.y;

          pos.y = mod(pos.y + 3.2 + uTime * speed * 0.45, 6.8) - 3.4;
          pos.x += sign(pos.x) * sin(uTime * 0.9 + phase) * 0.16;

          vHeat = 0.5 + 0.5 * sin(phase + uTime * 1.4);
          vAlpha = smoothstep(-15.5, -3.5, pos.z) * (0.35 + uPulse * 0.55);

          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = (1.6 + vHeat * 2.1) * uPixelRatio * (8.5 / max(-mv.z, 1.0));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vHeat;
        varying float vAlpha;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.06, d);

          vec3 col = mix(vec3(0.62, 0.71, 0.82), vec3(1.0, 0.30, 0.18), smoothstep(0.55, 0.95, vHeat));
          gl_FragColor = vec4(col, core * vAlpha);
        }
      `,
    });

    const emberField = new THREE.Points(emberGeo, emberMat);
    scene.add(emberField);

    // -------------------------------------------------------------------------
    // 5. INTERACTION, CONTEXT SAFETY & RENDER LOOP
    // -------------------------------------------------------------------------
    const ptrTarget = new THREE.Vector2(0.25, 0.5);
    const ptrSmooth = new THREE.Vector2(0.25, 0.5);
    let pulse = 0.25;
    let pulseAge = 0.0;

    const onPointerMove = (e: PointerEvent) => {
      const bounds = container.getBoundingClientRect();
      if (e.clientY > bounds.bottom + 90) return;
      const sx = Math.abs((e.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5) * 2.0;
      const ny = 1.0 - (e.clientY - bounds.top) / Math.max(bounds.height, 1);
      ptrTarget.set(Math.min(1, sx), Math.max(0, Math.min(1, ny)));
    };

    const onPointerDown = (e: PointerEvent) => {
      const bounds = container.getBoundingClientRect();
      if (e.clientY <= bounds.bottom) {
        pulse = 1.0;
        pulseAge = 0.0;
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      const r = container.getBoundingClientRect();
      const w = Math.max(r.width, window.innerWidth);
      const h = Math.max(r.height, window.innerHeight);
      const nextDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(nextDpr);
      emberMat.uniforms.uPixelRatio.value = nextDpr;
      pylonGroup.visible = w >= 640;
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

      ptrSmooth.x = THREE.MathUtils.damp(ptrSmooth.x, ptrTarget.x, 3.6, delta);
      ptrSmooth.y = THREE.MathUtils.damp(ptrSmooth.y, ptrTarget.y, 3.6, delta);
      pulse = THREE.MathUtils.damp(pulse, 0, 0.95, delta);
      pulseAge += delta;

      canopyUniforms.uTime.value = elapsed;
      canopyUniforms.uMouseSym.value.copy(ptrSmooth);
      canopyUniforms.uPulse.value = pulse;
      canopyUniforms.uPulseAge.value = pulseAge;

      coreLight.intensity = 7.5 + Math.sin(elapsed * 1.8) * 1.4 + pulse * 14.0;

      // Symmetrical camera gentle orbital breathing
      camera.position.y = 1.4 + (ptrSmooth.y - 0.5) * 0.72 + Math.sin(elapsed * 0.45) * 0.14;
      camera.position.z = 9.2 - ptrSmooth.x * 0.65;
      camera.lookAt(0, 0.15 + (ptrSmooth.y - 0.5) * 0.18, -6.0);

      // Update all 220 mirrored beveled prism blades
      for (let i = 0; i < totalBlades; i++) {
        const b = bladesMeta[i];
        const wave =
          Math.sin(b.col * 0.52 - elapsed * 1.35 + b.row * 0.4) * 0.28 +
          Math.cos(b.row * 0.65 + elapsed * 0.95) * 0.18;

        const shock =
          Math.exp(-Math.pow(b.distCenter - pulseAge * 9.5, 2) * 0.38) * pulse * 0.85;

        const wingSpread = 1.0 + ptrSmooth.x * 0.08;
        _dummy.position.set(
          b.baseX * wingSpread,
          b.baseY + wave * 0.45 + shock * 0.65,
          b.baseZ
        );

        _dummy.rotation.set(
          wave * 0.65 + (ptrSmooth.y - 0.5) * 0.42 + shock * 0.85,
          b.side * (0.48 + ptrSmooth.x * 0.22 + wave * 0.35),
          b.side * (-0.36 - b.col * 0.045 - shock * 0.4)
        );
        _dummy.scale.setScalar(b.scale * (1.0 + shock * 0.22));
        _dummy.updateMatrix();
        bladeMesh.setMatrixAt(i, _dummy.matrix);

        // Dynamic alabaster flash on shockwave crest
        if (shock > 0.12) {
          const colNorm = b.col / (colsPerSide - 1);
          if (colNorm < 0.45) {
            _color.copy(_colDeep).lerp(_colSteel, colNorm / 0.45);
          } else {
            _color.copy(_colSteel).lerp(_colVermilion, Math.pow((colNorm - 0.45) / 0.55, 1.3));
          }
          _color.lerp(_colAlabaster, Math.min(1, shock * 0.85));
          bladeMesh.setColorAt(i, _color);
        }
      }
      bladeMesh.instanceMatrix.needsUpdate = true;
      if (pulse > 0.02 && bladeMesh.instanceColor) {
        bladeMesh.instanceColor.needsUpdate = true;
      }

      // Update composite architectural pylons
      for (const pair of pylonPairs) {
        const lift = Math.sin(elapsed * 0.85 - pair.idx * 0.8) * 0.24 + pulse * 0.35;
        const spreadX = pair.baseX + ptrSmooth.x * 0.38;
        pair.left.position.set(-spreadX, lift, pair.baseZ);
        pair.right.position.set(spreadX, lift, pair.baseZ);
        pair.crownL.rotation.y = elapsed * 0.9 + pair.idx;
        pair.crownR.rotation.y = -elapsed * 0.9 - pair.idx;
      }
      pylonSlitMat.opacity = 0.65 + Math.sin(elapsed * 1.6) * 0.2 + pulse * 0.35;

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
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      bladeGeo.dispose();
      bladeMat.dispose();
      lowerCanopy.geo.dispose();
      lowerCanopy.mat.dispose();
      upperCanopy.geo.dispose();
      upperCanopy.mat.dispose();
      plinthGeo.dispose();
      shaftGeo.dispose();
      shaftEdges.dispose();
      slitGeo.dispose();
      crownGeo.dispose();
      pylonBodyMat.dispose();
      pylonEdgeMat.dispose();
      pylonSlitMat.dispose();
      pylonCrownMat.dispose();
      emberGeo.dispose();
      emberMat.dispose();
      envTex.dispose();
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
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-b from-transparent to-[#06070B]" />
    </div>
  );
}
