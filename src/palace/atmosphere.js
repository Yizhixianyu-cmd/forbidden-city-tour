import * as THREE from 'three';
import { ATMOSPHERES } from './landmarks.js';

export class PalaceAtmosphere {
  constructor(scene, palace) {
    this.scene = scene;
    this.palace = palace;
    this.currentId = 'snow';
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Procedural atmospheric sky dome with vertical gradient, sun/moon glow, and subtle stars
    const skyGeo = new THREE.SphereGeometry(780, 32, 20);
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(ATMOSPHERES.snow.skyTop) },
      uMidColor: { value: new THREE.Color(ATMOSPHERES.snow.skyMid) },
      uHorizonColor: { value: new THREE.Color(ATMOSPHERES.snow.skyHorizon) },
      uSunDir: { value: new THREE.Vector3(...ATMOSPHERES.snow.sunPos).normalize() },
      uSunColor: { value: new THREE.Color(ATMOSPHERES.snow.sunColor) },
      uSunOpacity: { value: ATMOSPHERES.snow.sunDiscOpacity },
      uStarOpacity: { value: 0 },
      uTime: { value: 0 }
    };

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunOpacity;
        uniform float uStarOpacity;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
          col = mix(col, uTopColor, smoothstep(0.22, 0.88, h));

          // Soft sun / moon halo & glowing disc
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float halo = pow(sunDot, 12.0) * 0.32 * uSunOpacity;
          float disc = smoothstep(0.9965, 0.9992, sunDot) * 0.85 * uSunOpacity;
          col += uSunColor * (halo + disc);

          // Twinkling night sky stars
          if (uStarOpacity > 0.01 && h > 0.08) {
            vec3 cell = floor(dir * 165.0);
            float rnd = hash(cell);
            if (rnd > 0.992) {
              float twinkle = 0.6 + 0.4 * sin(uTime * 2.2 + rnd * 120.0);
              col += vec3(0.85, 0.91, 1.0) * twinkle * uStarOpacity * smoothstep(0.08, 0.35, h);
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(this.skyMesh);

    // 2. Lights
    this.hemiLight = new THREE.HemisphereLight(0xcfe0f5, 0x87786a, 0.92);
    scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight(0xd4dfec, 0.36);
    scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfff6e8, 1.85);
    this.sunLight.position.set(...ATMOSPHERES.snow.sunPos);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 760;
    const d = 240;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    scene.add(this.sunLight);

    // Fog
    this.fog = new THREE.Fog(ATMOSPHERES.snow.fogColor, ATMOSPHERES.snow.fogNear, ATMOSPHERES.snow.fogFar);
    scene.fog = this.fog;

    // 3. GPU atmospheric particle field (snowflakes / dawn mist / golden dust / floating sky lanterns)
    this.particleCount = 1500;
    const pPositions = new Float32Array(this.particleCount * 3);
    this.pSeeds = new Float32Array(this.particleCount);
    for (let i = 0; i < this.particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 260;
      pPositions[i * 3 + 1] = Math.random() * 90 + 1;
      pPositions[i * 3 + 2] = Math.random() * 640 - 390;
      this.pSeeds[i] = Math.random() * Math.PI * 2;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));

    // Soft circular particle sprite texture
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    const sctx = spriteCanvas.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    sg.addColorStop(0, 'rgba(255,255,255,1)');
    sg.addColorStop(0.45, 'rgba(255,255,255,0.75)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);

    const spriteTex = new THREE.CanvasTexture(spriteCanvas);

    this.particleMat = new THREE.PointsMaterial({
      map: spriteTex,
      color: 0xffffff,
      size: 1.35,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.NormalBlending
    });

    this.particles = new THREE.Points(pGeo, this.particleMat);
    scene.add(this.particles);

    this.targetPreset = ATMOSPHERES.snow;
    this.aerialView = false;
    this.applyPreset('snow', true);
  }

  setAerialView(isAerial) {
    this.aerialView = isAerial;
  }

  applyPreset(id, instant = false) {
    const preset = ATMOSPHERES[id];
    if (!preset) return;
    this.currentId = id;
    this.targetPreset = preset;

    // Swap roof & paving snow textures right away when crossing snow threshold
    const useSnowTex = preset.snowMix >= 0.3;
    this.palace.materials.roofMat.map = useSnowTex
      ? this.palace.textures.roofSnow
      : this.palace.textures.roofClean;
    this.palace.materials.roofMat.needsUpdate = true;

    this.palace.materials.pavingMat.map = useSnowTex
      ? this.palace.textures.pavingSnow
      : this.palace.textures.pavingClean;
    this.palace.materials.pavingMat.needsUpdate = true;

    this.palace.materials.snowCapMat.opacity = preset.snowMix > 0.2 ? 0.92 : 0;
    for (const cap of this.palace.snowCaps) {
      cap.visible = preset.snowMix > 0.2;
    }

    // Particle styling per atmosphere
    if (preset.particleType === 'snow') {
      this.particleMat.color.set(0xf5f9ff);
      this.particleMat.size = 1.4;
      this.particleMat.opacity = 0.88;
      this.particleMat.blending = THREE.NormalBlending;
    } else if (preset.particleType === 'lanterns') {
      this.particleMat.color.set(0xffb454);
      this.particleMat.size = 2.1;
      this.particleMat.opacity = 0.82;
      this.particleMat.blending = THREE.AdditiveBlending;
    } else if (preset.particleType === 'dust') {
      this.particleMat.color.set(0xffcf88);
      this.particleMat.size = 0.95;
      this.particleMat.opacity = 0.5;
      this.particleMat.blending = THREE.AdditiveBlending;
    } else {
      this.particleMat.color.set(0xfff1de);
      this.particleMat.size = 1.1;
      this.particleMat.opacity = 0.32;
      this.particleMat.blending = THREE.NormalBlending;
    }

    if (instant) {
      this.lerpToTarget(1);
    }
  }

  lerpToTarget(alpha) {
    const p = this.targetPreset;
    this.skyUniforms.uTopColor.value.lerp(new THREE.Color(p.skyTop), alpha);
    this.skyUniforms.uMidColor.value.lerp(new THREE.Color(p.skyMid), alpha);
    this.skyUniforms.uHorizonColor.value.lerp(new THREE.Color(p.skyHorizon), alpha);
    this.skyUniforms.uSunColor.value.lerp(new THREE.Color(p.sunColor), alpha);
    this.skyUniforms.uSunDir.value.lerp(new THREE.Vector3(...p.sunPos).normalize(), alpha);
    this.skyUniforms.uSunOpacity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uSunOpacity.value,
      p.sunDiscOpacity,
      alpha
    );
    this.skyUniforms.uStarOpacity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uStarOpacity.value,
      p.starOpacity,
      alpha
    );

    this.fog.color.lerp(new THREE.Color(p.fogColor), alpha);
    const targetFogNear = this.aerialView ? Math.max(p.fogNear, 220) : p.fogNear;
    const targetFogFar = this.aerialView ? Math.max(p.fogFar * 1.75, 1020) : p.fogFar;
    this.fog.near = THREE.MathUtils.lerp(this.fog.near, targetFogNear, alpha);
    this.fog.far = THREE.MathUtils.lerp(this.fog.far, targetFogFar, alpha);

    this.sunLight.color.lerp(new THREE.Color(p.sunColor), alpha);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, p.sunIntensity, alpha);
    this.sunLight.position.lerp(new THREE.Vector3(...p.sunPos), alpha);

    this.hemiLight.color.lerp(new THREE.Color(p.hemiSky), alpha);
    this.hemiLight.groundColor.lerp(new THREE.Color(p.hemiGround), alpha);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, p.hemiIntensity, alpha);

    this.ambientLight.color.lerp(new THREE.Color(p.ambientColor), alpha);
    this.ambientLight.intensity = THREE.MathUtils.lerp(
      this.ambientLight.intensity,
      p.ambientIntensity,
      alpha
    );

    // Palace lanterns, imperial plaques & glowing window lattices
    this.palace.materials.latticeMat.emissiveIntensity = THREE.MathUtils.lerp(
      this.palace.materials.latticeMat.emissiveIntensity,
      p.windowGlow,
      alpha
    );
    const targetPlaqueGlow = 0.14 + p.windowGlow * 0.42;
    for (const pm of this.palace.plaqueMaterials) {
      pm.emissiveIntensity = THREE.MathUtils.lerp(pm.emissiveIntensity, targetPlaqueGlow, alpha);
    }
    this.palace.materials.lanternCoreMat.emissiveIntensity = THREE.MathUtils.lerp(
      this.palace.materials.lanternCoreMat.emissiveIntensity,
      0.35 + p.lanternIntensity * 0.72,
      alpha
    );
    for (const light of this.palace.lanternLights) {
      light.intensity = THREE.MathUtils.lerp(light.intensity, p.lanternIntensity * 14, alpha);
    }

    // Water & outer Beijing ground harmonize with season/sky
    const targetWater = new THREE.Color(p.skyTop).lerp(new THREE.Color(0x1f4b5e), 0.55);
    this.palace.materials.waterMat.color.lerp(targetWater, alpha);
    const targetEarth = p.snowMix >= 0.4
      ? new THREE.Color(0xc9d2db)
      : new THREE.Color(p.fogColor).lerp(new THREE.Color(0x4b4642), 0.62);
    this.palace.materials.outerEarthMat.color.lerp(targetEarth, alpha);
  }

  update(dt, elapsed, cameraPos) {
    this.skyUniforms.uTime.value = elapsed;
    this.skyMesh.position.copy(cameraPos);
    this.lerpToTarget(Math.min(1, dt * 2.8));

    // Gentle swaying palace lanterns
    const swayScale = this.reducedMotion ? 0 : 0.055;
    for (const item of this.palace.lanternGroups) {
      item.group.rotation.z = Math.sin(elapsed * 1.45 + item.phase) * swayScale;
    }

    // Animate particles
    const speedScale = this.reducedMotion ? 0.12 : 1;
    const posAttr = this.particles.geometry.attributes.position;
    const arr = posAttr.array;
    const type = this.targetPreset.particleType;

    for (let i = 0; i < this.particleCount; i++) {
      const i3 = i * 3;
      const seed = this.pSeeds[i];
      if (type === 'snow') {
        arr[i3 + 1] -= (5.2 + (seed % 2.4)) * dt * speedScale;
        arr[i3] += Math.sin(elapsed * 0.75 + seed) * 2.1 * dt * speedScale;
        arr[i3 + 2] += Math.cos(elapsed * 0.6 + seed) * 1.4 * dt * speedScale;
        if (arr[i3 + 1] < 0.4) arr[i3 + 1] = 88;
      } else if (type === 'lanterns') {
        // Gentle rising Kongming-style glowing motes in Lantern Night
        arr[i3 + 1] += (1.8 + (seed % 1.4)) * dt * speedScale;
        arr[i3] += Math.sin(elapsed * 0.45 + seed) * 1.2 * dt * speedScale;
        if (arr[i3 + 1] > 92) arr[i3 + 1] = 5;
      } else {
        // Drifting golden dust / morning mist
        arr[i3] += Math.sin(elapsed * 0.35 + seed) * 1.6 * dt * speedScale;
        arr[i3 + 1] += Math.cos(elapsed * 0.5 + seed) * 0.45 * dt * speedScale;
        if (arr[i3 + 1] < 2) arr[i3 + 1] = 45;
        if (arr[i3 + 1] > 70) arr[i3 + 1] = 8;
      }
    }
    posAttr.needsUpdate = true;
  }
}
