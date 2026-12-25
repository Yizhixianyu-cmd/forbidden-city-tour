import * as THREE from 'three';
import { createPalaceTextures, createPlaqueTexture } from './textures.js';

/**
 * Builds a realistic curved Chinese imperial roof BufferGeometry with concave swoop (举折)
 * and upturned corner eaves (飞檐翘角).
 */
function buildCurvedRoofGeometry({
  width,
  depth,
  height,
  ridgeRatio = 0.56,
  curveDepth = 0.24,
  cornerLift = 0.55,
  cornerFlare = 0.35,
  pyramidal = false
}) {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const ridgeHalf = pyramidal ? 0 : Math.max(0, (width - depth * (1 - ridgeRatio * 0.35)) * 0.5);

  const positions = [];
  const uvs = [];
  const indices = [];

  const segU = 14;
  const segV = 8;

  // Helper to evaluate a slope quad mapped from ridge line [A -> B] to eave edge [C -> D]
  function addSlope(topA, topB, botC, botD, uScale) {
    const baseIndex = positions.length / 3;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 at ridge, 1 at eave
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;

        const tx = THREE.MathUtils.lerp(topA[0], topB[0], u);
        const tz = THREE.MathUtils.lerp(topA[2], topB[2], u);
        const bx = THREE.MathUtils.lerp(botC[0], botD[0], u);
        const bz = THREE.MathUtils.lerp(botC[2], botD[2], u);

        let x = THREE.MathUtils.lerp(tx, bx, v);
        let z = THREE.MathUtils.lerp(tz, bz, v);

        // Concave imperial roof profile (举折曲线)
        let y = THREE.MathUtils.lerp(height, 0, v) - Math.sin(v * Math.PI) * (height * curveDepth);

        // Corner upturn (飞檐翘角) near u=0 or u=1 and v->1
        const edgeDist = Math.abs(u - 0.5) * 2; // 0 at center, 1 at corner
        const cornerFactor = Math.pow(edgeDist, 2.5) * Math.pow(v, 2.1);
        y += cornerFactor * cornerLift;

        // Slight horizontal flare at corner tips
        const radialLen = Math.hypot(x, z) || 1;
        x += (x / radialLen) * cornerFactor * cornerFlare;
        z += (z / radialLen) * cornerFactor * cornerFlare;

        positions.push(x, y, z);
        uvs.push(u * uScale, v * Math.max(1, height * 0.32));
      }
    }

    const rowStride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = baseIndex + iv * rowStride + iu;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        // Outward CCW winding
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }
  }

  // Front (+Z), Back (-Z), Right (+X), Left (-X)
  addSlope([-ridgeHalf, height, 0], [ridgeHalf, height, 0], [-hw, 0, hd], [hw, 0, hd], width / 6);
  addSlope([ridgeHalf, height, 0], [-ridgeHalf, height, 0], [hw, 0, -hd], [-hw, 0, -hd], width / 6);
  addSlope([ridgeHalf, height, 0], [ridgeHalf, height, 0], [hw, 0, hd], [hw, 0, -hd], depth / 6);
  addSlope([-ridgeHalf, height, 0], [-ridgeHalf, height, 0], [-hw, 0, -hd], [-hw, 0, hd], depth / 6);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { geo, ridgeHalf };
}

export function buildForbiddenCity(scene) {
  const textures = createPalaceTextures();

  // Shared materials (tracked for dynamic season/night updates)
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofSnow,
    bumpMap: textures.roofBump,
    bumpScale: 0.12,
    roughness: 0.42,
    metalness: 0.16,
    side: THREE.DoubleSide
  });

  const ridgeGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe2ad38,
    roughness: 0.32,
    metalness: 0.42
  });

  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.wall,
    roughness: 0.84,
    metalness: 0.02
  });

  const fortressMat = new THREE.MeshStandardMaterial({
    map: textures.fortress,
    roughness: 0.88,
    metalness: 0.03
  });

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x8e1e17,
    roughness: 0.46,
    metalness: 0.08
  });

  const marbleMat = new THREE.MeshStandardMaterial({
    map: textures.marble,
    color: 0xf4eee4,
    roughness: 0.62,
    metalness: 0.04
  });

  const dragonRampMat = new THREE.MeshStandardMaterial({
    map: textures.dragonRamp,
    color: 0xf0e9dc,
    roughness: 0.56,
    metalness: 0.05
  });

  const pavingMat = new THREE.MeshStandardMaterial({
    map: textures.pavingSnow,
    roughness: 0.88,
    metalness: 0.04
  });

  const hexiMat = new THREE.MeshStandardMaterial({
    map: textures.hexi,
    roughness: 0.56,
    metalness: 0.14
  });

  const timberDarkMat = new THREE.MeshStandardMaterial({
    color: 0x351a12,
    roughness: 0.78,
    metalness: 0.05
  });

  const gateDoorMat = new THREE.MeshStandardMaterial({
    map: textures.gateDoor,
    roughness: 0.52,
    metalness: 0.18
  });

  const latticeMat = new THREE.MeshStandardMaterial({
    map: textures.latticeFacade,
    emissiveMap: textures.latticeGlow,
    emissive: new THREE.Color(0xffb452),
    emissiveIntensity: 0.12,
    roughness: 0.55,
    metalness: 0.08
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x564631,
    roughness: 0.36,
    metalness: 0.76
  });

  const gildedBronzeMat = new THREE.MeshStandardMaterial({
    color: 0xc99636,
    roughness: 0.28,
    metalness: 0.82
  });

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2f5a6e,
    roughness: 0.12,
    metalness: 0.55,
    transparent: true,
    opacity: 0.88
  });

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x254330,
    roughness: 0.86,
    metalness: 0.02
  });

  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xedf3f9,
    roughness: 0.78,
    metalness: 0.02,
    transparent: true,
    opacity: 0.9
  });

  const scholarRockMat = new THREE.MeshStandardMaterial({
    color: 0x7b7d7c,
    roughness: 0.86,
    metalness: 0.05
  });

  const lanternCoreMat = new THREE.MeshStandardMaterial({
    color: 0xb8241b,
    emissive: new THREE.Color(0xff6a24),
    emissiveIntensity: 0.35,
    roughness: 0.42
  });

  const root = new THREE.Group();
  scene.add(root);

  const lanternLights = [];
  const lanternGroups = [];
  const interactiveGroups = [];
  const snowCaps = [];
  const plaqueMaterials = [];

  // Shared reusable geometries for instancing & details
  const postBoxGeo = new THREE.BoxGeometry(0.28, 1.05, 0.28);
  const postCapGeo = new THREE.SphereGeometry(0.18, 6, 5);
  const railBarGeo = new THREE.BoxGeometry(1, 0.58, 0.14);
  const beastGeo = new THREE.ConeGeometry(0.16, 0.42, 4);
  const pillarGeo = new THREE.CylinderGeometry(0.32, 0.36, 1, 10);
  const plinthGeo = new THREE.CylinderGeometry(0.46, 0.52, 0.28, 10);

  // Collectors for instanced marble balustrade posts across the entire Forbidden City
  const postMatrices = [];
  const capMatrices = [];
  const tmpObj = new THREE.Object3D();

  function queueBalustradeLine(x1, z1, x2, z2, yBase, parentGroup) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    if (dist < 1.2) return;
    const steps = Math.max(1, Math.round(dist / 2.2));
    const angle = Math.atan2(x2 - x1, z2 - z1);

    // Continuous carved marble panel rail
    const rail = new THREE.Mesh(railBarGeo, marbleMat);
    rail.scale.set(dist, 1, 1);
    rail.position.set((x1 + x2) * 0.5, yBase + 0.42, (z1 + z2) * 0.5);
    rail.rotation.y = Math.atan2(-(z2 - z1), x2 - x1);
    rail.castShadow = true;
    rail.receiveShadow = true;
    parentGroup.add(rail);

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = THREE.MathUtils.lerp(x1, x2, t);
      const pz = THREE.MathUtils.lerp(z1, z2, t);
      tmpObj.position.set(px, yBase + 0.52, pz);
      tmpObj.rotation.set(0, angle, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      postMatrices.push(tmpObj.matrix.clone());

      tmpObj.position.set(px, yBase + 1.12, pz);
      tmpObj.updateMatrix();
      capMatrices.push(tmpObj.matrix.clone());
    }
  }

  function addLantern(x, y, z, parent, withLight = false) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 5), ridgeGoldMat);
    cord.position.y = -0.35;
    g.add(cord);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), lanternCoreMat);
    body.scale.set(1, 1.18, 1);
    body.position.y = -0.95;
    g.add(body);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.14, 8), ridgeGoldMat);
    topCap.position.y = -0.48;
    g.add(topCap);

    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.14, 8), ridgeGoldMat);
    botCap.position.y = -1.42;
    g.add(botCap);

    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 6), ridgeGoldMat);
    tassel.position.y = -1.72;
    tassel.rotation.x = Math.PI;
    g.add(tassel);

    if (withLight) {
      const light = new THREE.PointLight(0xff8e3c, 0.25, 24, 1.5);
      light.position.set(0, -1.0, 0);
      g.add(light);
      lanternLights.push(light);
    }

    parent.add(g);
    lanternGroups.push({ group: g, phase: Math.random() * Math.PI * 2 });
  }

  function addPlaque(text, x, y, z, width, height, parent, rotY = 0, vertical = false) {
    const tex = createPlaqueTexture(text, vertical);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffe09c),
      emissiveIntensity: 0.16,
      roughness: 0.36,
      metalness: 0.24
    });
    plaqueMaterials.push(mat);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.18), mat);
    plaque.position.set(x, y, z);
    plaque.rotation.y = rotY;
    parent.add(plaque);
  }

  function addRoofAssembly({
    width,
    depth,
    height,
    yBase,
    pyramidal = false,
    hipAndGable = false,
    beastsCount = 7,
    parent
  }) {
    const group = new THREE.Group();
    group.position.y = yBase;

    const { geo, ridgeHalf } = buildCurvedRoofGeometry({
      width,
      depth,
      height,
      pyramidal,
      curveDepth: pyramidal ? 0.28 : 0.23,
      cornerLift: Math.min(1.1, Math.max(0.4, width * 0.025)),
      cornerFlare: Math.min(0.65, Math.max(0.25, width * 0.015))
    });

    const roofMesh = new THREE.Mesh(geo, roofMat);
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    group.add(roofMesh);

    // Timber soffit plate underneath overhang
    const soffit = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.5, 0.22, depth - 0.5),
      timberDarkMat
    );
    soffit.position.y = 0.08;
    group.add(soffit);

    if (pyramidal) {
      // Gilded spire finial (鎏金宝顶)
      const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 0.7, 12), ridgeGoldMat);
      spireBase.position.y = height + 0.2;
      group.add(spireBase);
      const spireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), ridgeGoldMat);
      spireOrb.position.y = height + 0.85;
      group.add(spireOrb);
      const spireTip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 10), ridgeGoldMat);
      spireTip.position.y = height + 1.65;
      group.add(spireTip);
    } else {
      // Main golden ridge (正脊)
      const ridgeLen = Math.max(1.2, ridgeHalf * 2 + 0.6);
      const mainRidge = new THREE.Mesh(
        new THREE.BoxGeometry(ridgeLen, 0.65, 0.48),
        ridgeGoldMat
      );
      mainRidge.position.y = height + 0.2;
      mainRidge.castShadow = true;
      group.add(mainRidge);

      // Dragon-fish Chiwen finials (鸱吻) at both ridge ends
      for (const side of [-1, 1]) {
        const chiwen = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.25, 0.55), ridgeGoldMat);
        chiwen.position.set(side * (ridgeLen * 0.5 - 0.1), height + 0.75, 0);
        chiwen.rotation.z = side * -0.18;
        group.add(chiwen);
      }

      // Optional gable triangular faceboards (歇山顶山花)
      if (hipAndGable && ridgeHalf > 1) {
        const gableW = depth * 0.42;
        const gableH = height * 0.46;
        for (const side of [-1, 1]) {
          const gable = new THREE.Mesh(
            new THREE.ConeGeometry(gableW * 0.6, gableH, 3),
            wallMat
          );
          gable.scale.set(0.22, 1, 1);
          gable.position.set(side * (ridgeHalf + 0.4), height - gableH * 0.48, 0);
          gable.rotation.y = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
          group.add(gable);
        }
      }
    }

    // Corner ridge beasts (垂脊脊兽) perched near upturned eaves
    const hw = width * 0.5;
    const hd = depth * 0.5;
    const corners = [
      [hw, hd],
      [-hw, hd],
      [hw, -hd],
      [-hw, -hd]
    ];
    for (const [cx, cz] of corners) {
      const rx = pyramidal ? 0 : Math.sign(cx) * ridgeHalf;
      const steps = Math.min(beastsCount, 6);
      for (let b = 0; b < steps; b++) {
        const t = 0.72 + (b / Math.max(1, steps)) * 0.25;
        const bx = THREE.MathUtils.lerp(rx, cx, t);
        const bz = THREE.MathUtils.lerp(0, cz, t);
        const by =
          THREE.MathUtils.lerp(height, 0, t) -
          Math.sin(t * Math.PI) * (height * (pyramidal ? 0.28 : 0.23)) +
          Math.pow(t, 2.1) * Math.min(1.1, Math.max(0.4, width * 0.025)) +
          0.26;
        const beast = new THREE.Mesh(beastGeo, ridgeGoldMat);
        beast.position.set(bx, by, bz);
        group.add(beast);
      }
    }

    parent.add(group);
    return group;
  }

  function addStaircase(x, z, width, depth, yBottom, yTop, dirZ, hasDragonRamp, parent) {
    const g = new THREE.Group();
    const height = yTop - yBottom;
    const steps = Math.max(5, Math.round(height * 2.2));
    const stepH = height / steps;
    const stepD = depth / steps;

    for (let i = 0; i < steps; i++) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, stepH * (i + 1), stepD + 0.05),
        marbleMat
      );
      const sz = z + dirZ * (depth - stepD * (i + 0.5));
      mesh.position.set(x, yBottom + stepH * (i + 1) * 0.5, sz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
    }

    // Side sloping marble balustrades
    const slopeLen = Math.hypot(depth, height);
    const slopeAngle = Math.atan2(height, depth);
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.78, slopeLen),
        marbleMat
      );
      cheek.position.set(
        x + side * (width * 0.5 + 0.15),
        (yBottom + yTop) * 0.5 + 0.28,
        z + dirZ * depth * 0.5
      );
      cheek.rotation.x = dirZ * slopeAngle;
      cheek.castShadow = true;
      g.add(cheek);
    }

    // Central carved Nine-Dragon marble ramp (丹陛御路)
    if (hasDragonRamp) {
      const rampW = Math.min(width * 0.36, 4.4);
      const ramp = new THREE.Mesh(
        new THREE.BoxGeometry(rampW, 0.42, slopeLen + 0.1),
        dragonRampMat
      );
      ramp.position.set(x, (yBottom + yTop) * 0.5 + 0.15, z + dirZ * depth * 0.5);
      ramp.rotation.x = dirZ * slopeAngle;
      ramp.castShadow = true;
      ramp.receiveShadow = true;
      g.add(ramp);
    }

    parent.add(g);
  }

  function createPalaceHall({
    id,
    name,
    x = 0,
    z = 0,
    baseY = 0,
    width = 30,
    depth = 16,
    wallHeight = 7.5,
    doubleEave = true,
    pyramidal = false,
    hipAndGable = false,
    plaqueText = '',
    plaqueSide = 1, // +1 south face, -1 north face
    beastsCount = 9,
    lanternLightsEnabled = false,
    isGate = false
  }) {
    const group = new THREE.Group();
    group.position.set(x, baseY, z);
    group.userData = { landmarkId: id, name };

    // 1. Core palace body (recessed slightly inside colonnade)
    const coreW = width - 2.4;
    const coreD = depth - 2.4;
    const coreH = wallHeight;

    const sideWallMat = wallMat;
    const frontMat = isGate ? gateDoorMat : latticeMat;
    const coreMaterials = [
      sideWallMat,
      sideWallMat,
      timberDarkMat,
      timberDarkMat,
      frontMat,
      frontMat
    ];

    const core = new THREE.Mesh(new THREE.BoxGeometry(coreW, coreH, coreD), coreMaterials);
    core.position.y = coreH * 0.5;
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    // 2. Crimson outer colonnade (檐柱) resting on carved marble plinths
    const colsX = Math.max(3, Math.round(width / 4.2));
    const colsZ = Math.max(2, Math.round(depth / 4.2));

    function addCol(px, pz) {
      const col = new THREE.Mesh(pillarGeo, pillarMat);
      col.scale.set(1, coreH, 1);
      col.position.set(px, coreH * 0.5, pz);
      col.castShadow = true;
      group.add(col);

      const pl = new THREE.Mesh(plinthGeo, marbleMat);
      pl.position.set(px, 0.14, pz);
      group.add(pl);
    }

    for (let i = 0; i <= colsX; i++) {
      const px = THREE.MathUtils.lerp(-width * 0.5 + 0.5, width * 0.5 - 0.5, i / colsX);
      addCol(px, depth * 0.5 - 0.5);
      addCol(px, -depth * 0.5 + 0.5);
    }
    for (let j = 1; j < colsZ; j++) {
      const pz = THREE.MathUtils.lerp(-depth * 0.5 + 0.5, depth * 0.5 - 0.5, j / colsZ);
      addCol(-width * 0.5 + 0.5, pz);
      addCol(width * 0.5 - 0.5, pz);
    }

    // 3. Lower painted Hexi beam & dougong frieze (和玺彩画斗拱)
    const friezeH = 1.45;
    const lowerFrieze = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.3, friezeH, depth + 0.3),
      hexiMat
    );
    lowerFrieze.position.y = coreH + friezeH * 0.35;
    lowerFrieze.castShadow = true;
    group.add(lowerFrieze);

    if (doubleEave) {
      // Lower skirt eave (下檐)
      addRoofAssembly({
        width: width + 4.4,
        depth: depth + 4.4,
        height: 2.35,
        yBase: coreH + friezeH * 0.55,
        pyramidal,
        hipAndGable: false,
        beastsCount: Math.max(5, beastsCount - 2),
        parent: group
      });

      // Upper clerestory story (重檐上层)
      const upperW = width * 0.78;
      const upperD = depth * 0.72;
      const upperH = Math.max(2.6, wallHeight * 0.36);

      const upperBody = new THREE.Mesh(
        new THREE.BoxGeometry(upperW, upperH, upperD),
        hexiMat
      );
      upperBody.position.y = coreH + friezeH * 0.55 + 1.85 + upperH * 0.5;
      upperBody.castShadow = true;
      group.add(upperBody);

      // Upper sweeping imperial roof (上檐主顶)
      const upperRoofY = coreH + friezeH * 0.55 + 1.7 + upperH;
      addRoofAssembly({
        width: upperW + 5.2,
        depth: upperD + 5.2,
        height: pyramidal ? upperW * 0.38 : Math.min(7.4, depth * 0.36 + 1.4),
        yBase: upperRoofY,
        pyramidal,
        hipAndGable,
        beastsCount,
        parent: group
      });

      if (plaqueText) {
        addPlaque(
          plaqueText,
          0,
          upperRoofY - 0.75,
          plaqueSide * (upperD * 0.5 + 0.25),
          Math.min(4.2, width * 0.16),
          1.75,
          group,
          plaqueSide < 0 ? Math.PI : 0
        );
      }
    } else {
      const roofY = coreH + friezeH * 0.72;
      addRoofAssembly({
        width: width + 4.2,
        depth: depth + 4.2,
        height: pyramidal ? width * 0.44 : Math.min(6.2, depth * 0.36 + 1.2),
        yBase: roofY,
        pyramidal,
        hipAndGable,
        beastsCount,
        parent: group
      });

      if (plaqueText) {
        addPlaque(
          plaqueText,
          0,
          coreH + 0.15,
          plaqueSide * (depth * 0.5 + 0.2),
          Math.min(3.6, width * 0.18),
          1.45,
          group,
          plaqueSide < 0 ? Math.PI : 0
        );
      }
    }

    // Suspended red silk palace lanterns along south eave
    const lanternY = coreH + 0.3;
    const lanternZ = depth * 0.5 + 0.9;
    const lanternSpan = Math.max(4, width * 0.32);
    addLantern(-lanternSpan, lanternY, lanternZ, group, lanternLightsEnabled);
    addLantern(lanternSpan, lanternY, lanternZ, group, lanternLightsEnabled);
    if (width >= 28) {
      addLantern(-lanternSpan * 0.4, lanternY, lanternZ, group, false);
      addLantern(lanternSpan * 0.4, lanternY, lanternZ, group, false);
    }

    root.add(group);
    if (id) interactiveGroups.push(group);
    return group;
  }

  // Sculpted bronze lion on carved marble pedestal
  function addBronzeLion(x, y, z, mat, facingZ = 1, parent = root) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = facingZ < 0 ? Math.PI : 0;

    const ped = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.8, 2.6), marbleMat);
    ped.position.y = 0.9;
    ped.castShadow = true;
    ped.receiveShadow = true;
    g.add(ped);

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.25, 1.65), mat);
    body.position.set(0, 2.45, -0.1);
    body.rotation.x = -0.18;
    body.castShadow = true;
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), mat);
    head.position.set(0, 3.35, 0.55);
    head.castShadow = true;
    g.add(head);

    const pawL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.1, 8), mat);
    pawL.position.set(-0.38, 2.35, 0.62);
    g.add(pawL);

    const pawR = pawL.clone();
    pawR.position.x = 0.38;
    g.add(pawR);

    parent.add(g);
  }

  // Gilded bronze fire-water vat (鎏金铜缸)
  function addBronzeVat(x, y, z, gilded = true, parent = root) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const mat = gilded ? gildedBronzeMat : bronzeMat;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.35, 12), marbleMat);
    base.position.y = 0.17;
    g.add(base);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 10), mat);
    belly.scale.set(1, 0.72, 1);
    belly.position.y = 1.02;
    belly.castShadow = true;
    g.add(belly);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.11, 8, 16), mat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 1.56;
    g.add(rim);

    parent.add(g);
  }

  // Bronze crane / sundial / incense tripod on Taihedian terrace
  function addSundialOrMeasure(x, y, z, isSundial, parent = root) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.05, 1.5, 10), marbleMat);
    ped.position.y = 0.75;
    ped.castShadow = true;
    g.add(ped);

    if (isSundial) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.18, 18), marbleMat);
      disc.position.y = 1.95;
      disc.rotation.x = 0.75;
      g.add(disc);
      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), gildedBronzeMat);
      needle.position.y = 1.95;
      needle.rotation.x = -0.82;
      g.add(needle);
    } else {
      // Imperial grain measure (嘉量) inside mini marble shrine
      const shrine = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), marbleMat);
      shrine.position.y = 2.15;
      g.add(shrine);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.85, 4), ridgeGoldMat);
      cap.position.y = 3.15;
      cap.rotation.y = Math.PI * 0.25;
      g.add(cap);
    }
    parent.add(g);
  }

  function addBronzeCrane(x, y, z, parent = root) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 1.15, 10), marbleMat);
    ped.position.y = 0.58;
    g.add(ped);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.2, 6), bronzeMat);
    leg.position.y = 1.65;
    g.add(leg);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), bronzeMat);
    body.scale.set(0.8, 0.7, 1.35);
    body.position.y = 2.35;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.15, 6), bronzeMat);
    neck.position.set(0, 3.0, 0.45);
    neck.rotation.x = 0.25;
    g.add(neck);
    parent.add(g);
  }

  function addHuabiao(x, y, z, parent = root) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 1.2, 8), marbleMat);
    base.position.y = 0.6;
    g.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 8.2, 12), marbleMat);
    shaft.position.y = 5.3;
    shaft.castShadow = true;
    g.add(shaft);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.22), marbleMat);
    wing.position.y = 8.4;
    g.add(wing);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.42, 12), marbleMat);
    cap.position.y = 9.5;
    g.add(cap);
    const beast = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), marbleMat);
    beast.position.y = 10.0;
    g.add(beast);
    parent.add(g);
  }

  // Ancient sculpted Chinese Cypress tree (御花园古柏)
  function addAncientCypress(x, y, z, scale = 1, parent = root) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3b30, roughness: 0.92 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 5.2, 8), trunkMat);
    trunk.position.y = 2.6;
    trunk.rotation.z = (Math.sin(x * 1.7 + z) * 0.08);
    trunk.castShadow = true;
    g.add(trunk);

    const clusters = [
      [0, 5.6, 0, 2.3, 1.3],
      [-1.4, 4.9, 0.8, 1.6, 1.0],
      [1.3, 5.1, -0.7, 1.7, 1.1],
      [0.3, 6.8, 0.2, 1.5, 1.0],
      [-0.8, 6.2, -0.9, 1.3, 0.9]
    ];
    for (const [cx, cy, cz, rx, ry] of clusters) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), foliageMat);
      leaf.scale.set(rx, ry, rx * 0.92);
      leaf.position.set(cx, cy, cz);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      g.add(leaf);

      // Winter snow dusting crown on cypress boughs
      const cap = new THREE.Mesh(new THREE.SphereGeometry(rx * 0.78, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), snowCapMat);
      cap.scale.set(1, ry * 0.55 / (rx * 0.78), 0.92);
      cap.position.set(cx, cy + ry * 0.42, cz);
      g.add(cap);
      snowCaps.push(cap);
    }

    parent.add(g);
  }

  function addScholarRock(x, y, z, scale = 1, parent = root) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * scale, 1.25 * scale, 0.75, 8), marbleMat);
    ped.position.y = 0.37;
    g.add(ped);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25 * scale, 1), scholarRockMat);
    rock.scale.set(0.85, 1.65, 0.75);
    rock.position.y = 2.0 * scale;
    rock.rotation.set(0.2, x * 0.3, -0.15);
    rock.castShadow = true;
    g.add(rock);
    parent.add(g);
  }

  // =========================================================================
  // 0. GROUND, CENTRAL IMPERIAL ROAD, MOAT & CITY WALLS + 4 CORNER TOWERS
  // =========================================================================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(216, 624), pavingMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.set(0, 0, -58);
  ground.receiveShadow = true;
  root.add(ground);

  // Paved Meridian Gate South Forecourt (午门外广场) extending smoothly toward viewer
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(108, 0.4, 92), pavingMat);
  forecourt.position.set(0, -0.18, 286);
  forecourt.receiveShadow = true;
  root.add(forecourt);

  // Outer landscape earth beyond moat (wide horizon plane matching season)
  const outerEarthMat = new THREE.MeshStandardMaterial({ color: 0x7a8086, roughness: 0.96 });
  const outerEarth = new THREE.Mesh(new THREE.PlaneGeometry(2800, 2800), outerEarthMat);
  outerEarth.rotation.x = -Math.PI * 0.5;
  outerEarth.position.set(0, -1.35, -68);
  outerEarth.receiveShadow = true;
  root.add(outerEarth);

  // Outer Moat (护城河) shimmering around all 4 sides of the Forbidden City
  const moatWaterGeo = new THREE.PlaneGeometry(312, 728);
  const moatWater = new THREE.Mesh(moatWaterGeo, waterMat);
  moatWater.rotation.x = -Math.PI * 0.5;
  moatWater.position.set(0, -0.62, -62);
  moatWater.receiveShadow = true;
  root.add(moatWater);

  // Distant Jingshan Hill & Wanchun Pavilion silhouette north of Shenwumen (景山远景)
  const jingshanGroup = new THREE.Group();
  jingshanGroup.position.set(0, -1.2, -505);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b4e43, roughness: 0.94 });
  const mainHill = new THREE.Mesh(new THREE.ConeGeometry(92, 42, 18), hillMat);
  mainHill.scale.set(1.8, 1, 0.95);
  mainHill.position.y = 18;
  jingshanGroup.add(mainHill);
  for (const [hx, hr, hh] of [[-95, 62, 26], [95, 62, 26]]) {
    const subHill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 14), hillMat);
    subHill.scale.set(1.4, 1, 0.9);
    subHill.position.set(hx, hh * 0.44, 12);
    jingshanGroup.add(subHill);
  }
  // Tiny Wanchun Pavilion crown atop Jingshan peak
  const jsPav = new THREE.Mesh(new THREE.BoxGeometry(10, 5.5, 10), wallMat);
  jsPav.position.y = 40;
  jingshanGroup.add(jsPav);
  addRoofAssembly({ width: 13.5, depth: 13.5, height: 5.5, yBase: 42.5, pyramidal: true, beastsCount: 0, parent: jingshanGroup });
  root.add(jingshanGroup);

  // Central white marble Imperial Spine Walkway (御道)
  const spineMat = marbleMat;
  const spineSegments = [
    [186, 34, 5.2], // Wumen -> Golden Water Bridge
    [134, 24, 5.2], // Bridge -> Taihemen
    [76, 52, 6.2],  // Taihemen -> Taihedian plaza
    [-125, 22, 4.8], // Baohedian -> Qianqingmen
    [-212, 108, 4.6], // Inner Court raised walkway
    [-332, 34, 4.2]  // Garden -> Shenwumen
  ];
  for (const [cz, len, w] of spineSegments) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, len), spineMat);
    slab.position.set(0, 0.08, cz);
    slab.receiveShadow = true;
    root.add(slab);
  }

  // Perimeter Imperial City Walls (高大红墙城台)
  const wallH = 9.4;
  const wallThick = 7.5;
  // East & West city walls
  for (const sx of [-104, 104]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, 586), fortressMat);
    sideWall.position.set(sx, wallH * 0.5, -68);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    root.add(sideWall);
  }
  // South & North flanking walls connecting into Wumen & Shenwumen
  for (const [sz, gapHalf] of [
    [222, 38],
    [-358, 28]
  ]) {
    const segLen = 104 - gapHalf;
    for (const dir of [-1, 1]) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(segLen, wallH, wallThick), fortressMat);
      seg.position.set(dir * (gapHalf + segLen * 0.5), wallH * 0.5, sz);
      seg.castShadow = true;
      seg.receiveShadow = true;
      root.add(seg);
    }
  }

  // Four Iconic Corner Towers (紫禁城四角楼 · 九梁十八柱七十二条脊)
  function createCornerTower(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, wallH, cz);
    g.userData = { landmarkId: 'shenwumen', name: '故宫角楼' };

    // Stone bastion platform
    const bastion = new THREE.Mesh(new THREE.BoxGeometry(15.5, wallH + 0.8, 15.5), fortressMat);
    bastion.position.y = -(wallH * 0.5) + 0.4;
    bastion.castShadow = true;
    g.add(bastion);

    // Lower cross-shaped red pavilion base
    const bodyA = new THREE.Mesh(new THREE.BoxGeometry(10.8, 4.4, 6.2), latticeMat);
    bodyA.position.y = 2.6;
    g.add(bodyA);
    const bodyB = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.4, 10.8), latticeMat);
    bodyB.position.y = 2.6;
    g.add(bodyB);

    // Cross-ridged double hip-and-gable roofs (十字歇山顶)
    addRoofAssembly({ width: 13.4, depth: 8.6, height: 2.3, yBase: 4.7, hipAndGable: true, beastsCount: 5, parent: g });
    const crossLower = addRoofAssembly({ width: 13.4, depth: 8.6, height: 2.3, yBase: 4.7, hipAndGable: true, beastsCount: 5, parent: g });
    crossLower.rotation.y = Math.PI * 0.5;

    // Upper tower story
    const upper = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.0, 6.4), hexiMat);
    upper.position.y = 7.4;
    g.add(upper);

    // Upper cross-gable roofs + central gilded spire!
    addRoofAssembly({ width: 9.8, depth: 6.2, height: 2.8, yBase: 8.8, hipAndGable: true, beastsCount: 5, parent: g });
    const crossUpper = addRoofAssembly({ width: 9.8, depth: 6.2, height: 2.8, yBase: 8.8, hipAndGable: true, beastsCount: 5, parent: g });
    crossUpper.rotation.y = Math.PI * 0.5;

    addRoofAssembly({ width: 5.6, depth: 5.6, height: 3.1, yBase: 10.2, pyramidal: true, beastsCount: 4, parent: g });

    // Glowing lanterns on corner tower
    addLantern(0, 4.5, 4.6, g, cz < 0);
    addLantern(0, 4.5, -4.6, g, false);

    root.add(g);
    interactiveGroups.push(g);
  }
  createCornerTower(-104, 222);
  createCornerTower(104, 222);
  createCornerTower(-104, -358);
  createCornerTower(104, -358);

  // =========================================================================
  // 1. 午门 (MERIDIAN GATE, z = 215) - Iconic U-shaped Five-Phoenix Towers
  // =========================================================================
  const wumenGroup = new THREE.Group();
  wumenGroup.userData = { landmarkId: 'wumen', name: '午门' };

  const wmH = 10.6;
  // Main fortress deck with 3 arched portals cut through (4 massive piers + upper lintel deck)
  const pierWidths = [22, 7.5, 7.5, 22];
  const pierXs = [-29, -8.5, 8.5, 29];
  for (let i = 0; i < 4; i++) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(pierWidths[i], wmH, 16), fortressMat);
    pier.position.set(pierXs[i], wmH * 0.5, 215);
    pier.castShadow = true;
    pier.receiveShadow = true;
    wumenGroup.add(pier);
  }
  const wmLintel = new THREE.Mesh(new THREE.BoxGeometry(36, 4.6, 16), fortressMat);
  wmLintel.position.set(0, wmH - 2.3, 215);
  wmLintel.castShadow = true;
  wumenGroup.add(wmLintel);

  // Dark portal arch recesses
  for (const px of [-14.2, 0, 14.2]) {
    const archTrim = new THREE.Mesh(new THREE.BoxGeometry(px === 0 ? 5.6 : 4.2, 0.55, 16.3), marbleMat);
    archTrim.position.set(px, 6.0, 215);
    wumenGroup.add(archTrim);
  }

  // Southward-projecting twin fortress wings (雁翅城台) forming the iconic 凹 shape
  for (const sx of [-35.5, 35.5]) {
    const wingBase = new THREE.Mesh(new THREE.BoxGeometry(10.5, wmH, 34), fortressMat);
    wingBase.position.set(sx, wmH * 0.5, 236);
    wingBase.castShadow = true;
    wingBase.receiveShadow = true;
    wumenGroup.add(wingBase);
  }

  // Main 9-bay double-eave Meridian Gate Hall perched atop platform
  createPalaceHall({
    id: 'wumen',
    name: '午门正楼',
    x: 0,
    z: 215,
    baseY: wmH,
    width: 44,
    depth: 13.5,
    wallHeight: 6.8,
    doubleEave: true,
    plaqueText: '午 门',
    beastsCount: 9,
    lanternLightsEnabled: true
  });

  // Four square double-eave corner pavilions (五凤楼四方亭) + connecting wing galleries (雁翅楼)
  for (const sx of [-35.5, 35.5]) {
    // Wing gallery hall
    const gallery = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.8, 22), wallMat);
    gallery.position.set(sx, wmH + 2.4, 236);
    gallery.castShadow = true;
    wumenGroup.add(gallery);
    const galRoof = addRoofAssembly({
      width: 24,
      depth: 9.2,
      height: 2.8,
      yBase: wmH + 4.8,
      hipAndGable: false,
      beastsCount: 5,
      parent: wumenGroup
    });
    galRoof.position.set(sx, wmH + 4.8, 236);
    galRoof.rotation.y = Math.PI * 0.5;

    // North & South corner square pavilions on each wing
    for (const sz of [215, 250]) {
      createPalaceHall({
        id: 'wumen',
        name: '午门方亭',
        x: sx,
        z: sz,
        baseY: wmH,
        width: 9.5,
        depth: 9.5,
        wallHeight: 5.2,
        doubleEave: true,
        pyramidal: true,
        beastsCount: 7
      });
    }
  }

  // Marble parapet along Wumen upper terrace edge
  queueBalustradeLine(-30, 222.5, 30, 222.5, wmH, wumenGroup);
  root.add(wumenGroup);
  interactiveGroups.push(wumenGroup);

  // =========================================================================
  // 2. 内金水河与五座汉白玉金水桥 (INNER GOLDEN WATER RIVER & 5 BRIDGES, z=158)
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  bridgeGroup.userData = { landmarkId: 'jinshuiqiao', name: '内金水桥' };

  // Graceful bow-shaped river bed & reflective water curve (玉带弯弓)
  const riverSegs = 28;
  const riverSpan = 160;
  for (let i = 0; i < riverSegs; i++) {
    const t0 = i / riverSegs;
    const t1 = (i + 1) / riverSegs;
    const x0 = THREE.MathUtils.lerp(-riverSpan * 0.5, riverSpan * 0.5, t0);
    const x1 = THREE.MathUtils.lerp(-riverSpan * 0.5, riverSpan * 0.5, t1);
    const xm = (x0 + x1) * 0.5;
    const z0 = 153 + Math.cos((x0 / 85) * Math.PI * 0.5) * 11;
    const z1 = 153 + Math.cos((x1 / 85) * Math.PI * 0.5) * 11;
    const zm = (z0 + z1) * 0.5;
    const segLen = Math.hypot(x1 - x0, z1 - z0) + 0.5;
    const ang = Math.atan2(-(z1 - z0), x1 - x0);

    // Water strip
    const waterStrip = new THREE.Mesh(new THREE.PlaneGeometry(segLen, 11.5), waterMat);
    waterStrip.rotation.x = -Math.PI * 0.5;
    waterStrip.rotation.z = ang;
    waterStrip.position.set(xm, 0.06, zm);
    bridgeGroup.add(waterStrip);

    // Carved marble riverbanks (North & South edges)
    for (const side of [-1, 1]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.72, 0.75), marbleMat);
      bank.position.set(xm, 0.36, zm + side * 6.0);
      bank.rotation.y = ang;
      bank.receiveShadow = true;
      bridgeGroup.add(bank);
    }
  }

  // Five arched Hanbaiyu white marble bridges (五座汉白玉拱桥)
  const bridgeSpecs = [
    { x: 0, w: 6.2, archH: 2.0 },
    { x: -14.5, w: 4.4, archH: 1.75 },
    { x: 14.5, w: 4.4, archH: 1.75 },
    { x: -28.5, w: 3.8, archH: 1.6 },
    { x: 28.5, w: 3.8, archH: 1.6 }
  ];

  for (const b of bridgeSpecs) {
    const centerZ = 153 + Math.cos((b.x / 85) * Math.PI * 0.5) * 11;
    const bridgeLen = 17.5;
    const steps = 12;
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const localZ = (t - 0.5) * bridgeLen;
      const archY = Math.sin(t * Math.PI) * b.archH;
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, 0.55, bridgeLen / steps + 0.12),
        marbleMat
      );
      deck.position.set(b.x, archY + 0.25, centerZ + localZ);
      deck.rotation.x = -Math.cos(t * Math.PI) * (b.archH / (bridgeLen * 0.42));
      deck.castShadow = true;
      deck.receiveShadow = true;
      bridgeGroup.add(deck);

      // Arched balustrade posts along both bridge sides
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.85, bridgeLen / steps + 0.08),
          marbleMat
        );
        rail.position.set(b.x + side * (b.w * 0.5 - 0.14), archY + 0.88, centerZ + localZ);
        rail.castShadow = true;
        bridgeGroup.add(rail);
      }
    }
  }

  // Ceremonial Huabiao columns near the bridges
  addHuabiao(-22, 0, 134, bridgeGroup);
  addHuabiao(22, 0, 134, bridgeGroup);

  root.add(bridgeGroup);
  interactiveGroups.push(bridgeGroup);

  // =========================================================================
  // 3. 太和门 (GATE OF SUPREME HARMONY, z = 112) + BRONZE LIONS
  // =========================================================================
  const thmTerraceH = 3.2;
  const thmGroup = new THREE.Group();
  thmGroup.userData = { landmarkId: 'taihemen', name: '太和门' };

  const thmBase = new THREE.Mesh(new THREE.BoxGeometry(46, thmTerraceH, 20), marbleMat);
  thmBase.position.set(0, thmTerraceH * 0.5, 112);
  thmBase.castShadow = true;
  thmBase.receiveShadow = true;
  thmGroup.add(thmBase);

  addStaircase(0, 122, 9.2, 6.2, 0, thmTerraceH, 1, true, thmGroup);
  addStaircase(-13, 122, 4.2, 6.2, 0, thmTerraceH, 1, false, thmGroup);
  addStaircase(13, 122, 4.2, 6.2, 0, thmTerraceH, 1, false, thmGroup);
  addStaircase(0, 102, 8.8, 6.2, 0, thmTerraceH, -1, false, thmGroup);

  queueBalustradeLine(-22.5, 121.6, -15.5, 121.6, thmTerraceH, thmGroup);
  queueBalustradeLine(15.5, 121.6, 22.5, 121.6, thmTerraceH, thmGroup);
  queueBalustradeLine(-22.5, 102.4, -22.5, 121.6, thmTerraceH, thmGroup);
  queueBalustradeLine(22.5, 102.4, 22.5, 121.6, thmTerraceH, thmGroup);

  // Guarding pair of monumental bronze lions in front of Taihemen
  addBronzeLion(-13.5, 0, 132, bronzeMat, 1, thmGroup);
  addBronzeLion(13.5, 0, 132, bronzeMat, 1, thmGroup);

  // Connecting red walls & flanking galleries (昭德门 / 贞度门)
  for (const dir of [-1, 1]) {
    const linkWall = new THREE.Mesh(new THREE.BoxGeometry(46, 5.2, 2.2), wallMat);
    linkWall.position.set(dir * 45, 2.6, 112);
    linkWall.castShadow = true;
    thmGroup.add(linkWall);

    const wallRoof = addRoofAssembly({
      width: 47,
      depth: 3.4,
      height: 1.4,
      yBase: 5.2,
      beastsCount: 0,
      parent: thmGroup
    });
    wallRoof.position.set(dir * 45, 5.2, 112);
  }

  root.add(thmGroup);
  interactiveGroups.push(thmGroup);

  createPalaceHall({
    id: 'taihemen',
    name: '太和门',
    x: 0,
    z: 112,
    baseY: thmTerraceH,
    width: 34,
    depth: 14,
    wallHeight: 6.4,
    doubleEave: true,
    hipAndGable: true,
    plaqueText: '太和门',
    beastsCount: 9,
    isGate: true,
    lanternLightsEnabled: true
  });

  // =========================================================================
  // 4. OUTER COURT SIDE GALLERIES (体仁阁东 · 弘义阁西)
  // =========================================================================
  for (const side of [-1, 1]) {
    const gx = side * 66;
    const galBody = new THREE.Mesh(new THREE.BoxGeometry(9.5, 5.4, 200), wallMat);
    galBody.position.set(gx, 2.7, 10);
    galBody.castShadow = true;
    galBody.receiveShadow = true;
    root.add(galBody);

    const galRoof = addRoofAssembly({
      width: 204,
      depth: 12.2,
      height: 2.8,
      yBase: 5.4,
      beastsCount: 0,
      parent: root
    });
    galRoof.position.set(gx, 5.4, 10);
    galRoof.rotation.y = Math.PI * 0.5;

    // Prominent side pavilion (体仁阁 / 弘义阁) facing the courtyard
    const pav = createPalaceHall({
      id: 'taihedian',
      name: side > 0 ? '体仁阁' : '弘义阁',
      x: gx,
      z: 36,
      baseY: 1.6,
      width: 24,
      depth: 11,
      wallHeight: 6.0,
      doubleEave: true,
      hipAndGable: true,
      beastsCount: 7
    });
    pav.rotation.y = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
  }

  // =========================================================================
  // 5. OUTER COURT THREE GREAT HALLS ON SHARED 3-TIER MARBLE TERRACE
  //    太和殿 (z=15) · 中和殿 (z=-48) · 保和殿 (z=-95)
  // =========================================================================
  const greatTerraceGroup = new THREE.Group();
  greatTerraceGroup.userData = { landmarkId: 'taihedian', name: '三大殿三层汉白玉台基' };

  const tierH = 2.6;
  const totalTerraceH = tierH * 3; // 7.8m monumental elevation!

  // Three nested white marble tiers for Taihedian (front massive terrace)
  const frontTiers = [
    { w: 72, d: 52, z: 22 },
    { w: 66, d: 46, z: 22 },
    { w: 60, d: 40, z: 22 }
  ];
  frontTiers.forEach((t, idx) => {
    const yBottom = idx * tierH;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(t.w, tierH, t.d), marbleMat);
    slab.position.set(0, yBottom + tierH * 0.5, t.z);
    slab.castShadow = true;
    slab.receiveShadow = true;
    greatTerraceGroup.add(slab);

    const yTop = (idx + 1) * tierH;
    const zFront = t.z + t.d * 0.5 - 0.35;
    const xEdge = t.w * 0.5 - 0.35;
    queueBalustradeLine(-xEdge, zFront, -15, zFront, yTop, greatTerraceGroup);
    queueBalustradeLine(15, zFront, xEdge, zFront, yTop, greatTerraceGroup);
    queueBalustradeLine(-xEdge, t.z - t.d * 0.5 + 0.35, -xEdge, zFront, yTop, greatTerraceGroup);
    queueBalustradeLine(xEdge, t.z - t.d * 0.5 + 0.35, xEdge, zFront, yTop, greatTerraceGroup);
  });

  // Central spine connecting terrace (Zhonghedian waist of the "土/工" shape)
  const midTiers = [
    { w: 42, d: 54, z: -42 },
    { w: 37, d: 54, z: -42 },
    { w: 32, d: 54, z: -42 }
  ];
  midTiers.forEach((t, idx) => {
    const yBottom = idx * tierH;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(t.w, tierH, t.d), marbleMat);
    slab.position.set(0, yBottom + tierH * 0.5, t.z);
    slab.castShadow = true;
    slab.receiveShadow = true;
    greatTerraceGroup.add(slab);

    const yTop = (idx + 1) * tierH;
    const xEdge = t.w * 0.5 - 0.35;
    queueBalustradeLine(-xEdge, -66, -xEdge, -12, yTop, greatTerraceGroup);
    queueBalustradeLine(xEdge, -66, xEdge, -12, yTop, greatTerraceGroup);
  });

  // Rear wide terrace for Baohedian
  const rearTiers = [
    { w: 62, d: 42, z: -92 },
    { w: 56, d: 37, z: -92 },
    { w: 50, d: 32, z: -92 }
  ];
  rearTiers.forEach((t, idx) => {
    const yBottom = idx * tierH;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(t.w, tierH, t.d), marbleMat);
    slab.position.set(0, yBottom + tierH * 0.5, t.z);
    slab.castShadow = true;
    slab.receiveShadow = true;
    greatTerraceGroup.add(slab);

    const yTop = (idx + 1) * tierH;
    const zBack = t.z - t.d * 0.5 + 0.35;
    const xEdge = t.w * 0.5 - 0.35;
    queueBalustradeLine(-xEdge, zBack, -10, zBack, yTop, greatTerraceGroup);
    queueBalustradeLine(10, zBack, xEdge, zBack, yTop, greatTerraceGroup);
    queueBalustradeLine(-xEdge, zBack, -xEdge, t.z + t.d * 0.5 - 0.35, yTop, greatTerraceGroup);
    queueBalustradeLine(xEdge, zBack, xEdge, t.z + t.d * 0.5 - 0.35, yTop, greatTerraceGroup);
  });

  // Grand Triple Front Staircases + Iconic Dragon Ramp ascending Taihedian
  addStaircase(0, 42, 13.5, 16, 0, totalTerraceH, 1, true, greatTerraceGroup);
  addStaircase(-13, 45, 4.4, 13, 0, totalTerraceH, 1, false, greatTerraceGroup);
  addStaircase(13, 45, 4.4, 13, 0, totalTerraceH, 1, false, greatTerraceGroup);

  // Rear staircase descending Baohedian (with famous 200-ton Dragon Slab 丹陛石)
  addStaircase(0, -108, 11.5, 14, 0, totalTerraceH, -1, true, greatTerraceGroup);

  // Ceremonial treasures on Taihedian marble terrace
  addSundialOrMeasure(20, totalTerraceH, 36, true, greatTerraceGroup);   // 日晷 (East)
  addSundialOrMeasure(-20, totalTerraceH, 36, false, greatTerraceGroup); // 嘉量 (West)
  addBronzeCrane(12.5, totalTerraceH, 34, greatTerraceGroup);
  addBronzeCrane(-12.5, totalTerraceH, 34, greatTerraceGroup);

  // Gilded bronze fire-water vats flanking the plaza edge
  for (const vx of [-28, -22, 22, 28]) {
    addBronzeVat(vx, 0, 52, true, greatTerraceGroup);
  }
  addBronzeVat(-25, totalTerraceH, 36, true, greatTerraceGroup);
  addBronzeVat(25, totalTerraceH, 36, true, greatTerraceGroup);

  root.add(greatTerraceGroup);
  interactiveGroups.push(greatTerraceGroup);

  // 5A. 太和殿 (HALL OF SUPREME HARMONY - Highest imperial rank: 11-bay Double-Eave Hip Roof!)
  createPalaceHall({
    id: 'taihedian',
    name: '太和殿',
    x: 0,
    z: 15,
    baseY: totalTerraceH,
    width: 48,
    depth: 22,
    wallHeight: 8.8,
    doubleEave: true,
    hipAndGable: false,
    plaqueText: '太和殿',
    beastsCount: 10,
    lanternLightsEnabled: true
  });

  // 5B. 中和殿 (HALL OF CENTRAL HARMONY - Square Pyramidal Gilded Spire Roof!)
  createPalaceHall({
    id: 'zhonghe-baohe',
    name: '中和殿',
    x: 0,
    z: -48,
    baseY: totalTerraceH,
    width: 19,
    depth: 19,
    wallHeight: 6.4,
    doubleEave: false,
    pyramidal: true,
    plaqueText: '中和殿',
    beastsCount: 7,
    lanternLightsEnabled: false
  });

  // 5C. 保和殿 (HALL OF PRESERVING HARMONY - 9-bay Double-Eave Hip-and-Gable Roof!)
  createPalaceHall({
    id: 'zhonghe-baohe',
    name: '保和殿',
    x: 0,
    z: -95,
    baseY: totalTerraceH,
    width: 39,
    depth: 18,
    wallHeight: 7.4,
    doubleEave: true,
    hipAndGable: true,
    plaqueText: '保和殿',
    beastsCount: 9,
    lanternLightsEnabled: true
  });

  // =========================================================================
  // 6. 乾清门 (GATE OF HEAVENLY PURITY, z = -148) - Boundary to Inner Court
  // =========================================================================
  const qqmGroup = new THREE.Group();
  qqmGroup.userData = { landmarkId: 'qianqingmen', name: '乾清门' };

  const qqmH = 2.4;
  const qqmTerrace = new THREE.Mesh(new THREE.BoxGeometry(28, qqmH, 14), marbleMat);
  qqmTerrace.position.set(0, qqmH * 0.5, -148);
  qqmTerrace.castShadow = true;
  qqmTerrace.receiveShadow = true;
  qqmGroup.add(qqmTerrace);

  addStaircase(0, -141, 7.6, 5.2, 0, qqmH, 1, true, qqmGroup);
  addStaircase(0, -155, 7.2, 5.2, 0, qqmH, -1, false, qqmGroup);

  // Pair of refined gilded bronze lions in front of Qianqingmen
  addBronzeLion(-9.5, 0, -135, gildedBronzeMat, 1, qqmGroup);
  addBronzeLion(9.5, 0, -135, gildedBronzeMat, 1, qqmGroup);

  // Dividing inner-court red wall & glazed golden screen walls (琉璃影壁)
  for (const dir of [-1, 1]) {
    const divWall = new THREE.Mesh(new THREE.BoxGeometry(72, 5.4, 2.0), wallMat);
    divWall.position.set(dir * 50, 2.7, -148);
    divWall.castShadow = true;
    qqmGroup.add(divWall);

    const coping = new THREE.Mesh(new THREE.BoxGeometry(72.5, 0.7, 2.6), ridgeGoldMat);
    coping.position.set(dir * 50, 5.6, -148);
    qqmGroup.add(coping);

    // Ornate octagonal glazed screen wall framing Qianqingmen plaza
    const screen = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.4, 0.9), hexiMat);
    screen.position.set(dir * 18.5, 2.2, -141.5);
    screen.rotation.y = dir * -0.55;
    screen.castShadow = true;
    qqmGroup.add(screen);
  }

  root.add(qqmGroup);
  interactiveGroups.push(qqmGroup);

  createPalaceHall({
    id: 'qianqingmen',
    name: '乾清门',
    x: 0,
    z: -148,
    baseY: qqmH,
    width: 22,
    depth: 10.5,
    wallHeight: 5.5,
    doubleEave: false,
    hipAndGable: true,
    plaqueText: '乾清门',
    beastsCount: 7,
    isGate: true,
    lanternLightsEnabled: true
  });

  // =========================================================================
  // 7. INNER COURT THREE PALACES: 乾清宫 (-195) · 交泰殿 (-228) · 坤宁宫 (-258)
  // =========================================================================
  const innerTerraceH = 3.2;
  const innerGroup = new THREE.Group();
  innerGroup.userData = { landmarkId: 'qianqinggong', name: '后三宫' };

  // Continuous raised marble walkway (甬道) connecting Qianqingmen -> Qianqinggong -> Jiaotaidian -> Kunninggong
  const yongdao = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.4, 114), marbleMat);
  yongdao.position.set(0, 0.7, -210);
  yongdao.receiveShadow = true;
  innerGroup.add(yongdao);

  // Elevated terrace under Qianqinggong
  const qqgBase = new THREE.Mesh(new THREE.BoxGeometry(44, innerTerraceH, 28), marbleMat);
  qqgBase.position.set(0, innerTerraceH * 0.5, -193);
  qqgBase.castShadow = true;
  qqgBase.receiveShadow = true;
  innerGroup.add(qqgBase);
  addStaircase(0, -179, 8.6, 5.8, 0, innerTerraceH, 1, true, innerGroup);
  queueBalustradeLine(-21.5, -179.4, -5.5, -179.4, innerTerraceH, innerGroup);
  queueBalustradeLine(5.5, -179.4, 21.5, -179.4, innerTerraceH, innerGroup);

  // Connecting terrace under Jiaotaidian & Kunninggong
  const rearInnerBase = new THREE.Mesh(new THREE.BoxGeometry(36, innerTerraceH, 54), marbleMat);
  rearInnerBase.position.set(0, innerTerraceH * 0.5, -242);
  rearInnerBase.castShadow = true;
  rearInnerBase.receiveShadow = true;
  innerGroup.add(rearInnerBase);
  addStaircase(0, -269, 7.6, 5.4, 0, innerTerraceH, -1, false, innerGroup);

  // Courtyard bronze ornaments & red enclosing walls of Inner Court
  addBronzeCrane(-11, innerTerraceH, -182, innerGroup);
  addBronzeCrane(11, innerTerraceH, -182, innerGroup);
  addBronzeVat(-17, 0, -173, true, innerGroup);
  addBronzeVat(17, 0, -173, true, innerGroup);

  // Serene side halls & inner walls framing the courtyard
  for (const side of [-1, 1]) {
    const innerWall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 5.0, 126), wallMat);
    innerWall.position.set(side * 44, 2.5, -211);
    innerWall.castShadow = true;
    innerGroup.add(innerWall);

    const sideHall = createPalaceHall({
      id: 'qianqinggong',
      name: side > 0 ? '东暖阁配殿' : '西暖阁配殿',
      x: side * 37,
      z: -195,
      baseY: 1.0,
      width: 22,
      depth: 8.5,
      wallHeight: 4.8,
      doubleEave: false,
      hipAndGable: true,
      beastsCount: 5
    });
    sideHall.rotation.y = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
  }

  root.add(innerGroup);
  interactiveGroups.push(innerGroup);

  createPalaceHall({
    id: 'qianqinggong',
    name: '乾清宫',
    x: 0,
    z: -195,
    baseY: innerTerraceH,
    width: 36,
    depth: 17,
    wallHeight: 7.2,
    doubleEave: true,
    plaqueText: '乾清宫',
    beastsCount: 9,
    lanternLightsEnabled: true
  });

  createPalaceHall({
    id: 'qianqinggong',
    name: '交泰殿',
    x: 0,
    z: -228,
    baseY: innerTerraceH,
    width: 15.5,
    depth: 15.5,
    wallHeight: 5.8,
    doubleEave: false,
    pyramidal: true,
    plaqueText: '交泰殿',
    beastsCount: 7
  });

  createPalaceHall({
    id: 'qianqinggong',
    name: '坤宁宫',
    x: 0,
    z: -258,
    baseY: innerTerraceH,
    width: 34,
    depth: 15.5,
    wallHeight: 6.8,
    doubleEave: true,
    plaqueText: '坤宁宫',
    beastsCount: 9,
    lanternLightsEnabled: true
  });

  // =========================================================================
  // 8. 御花园 (IMPERIAL GARDEN, z = -282 to -338)
  // =========================================================================
  const gardenGroup = new THREE.Group();
  gardenGroup.userData = { landmarkId: 'yuhuayuan', name: '御花园' };

  // Garden red enclosure walls with central northern & southern openings
  for (const gz of [-278, -338]) {
    for (const dir of [-1, 1]) {
      const gw = new THREE.Mesh(new THREE.BoxGeometry(40, 4.4, 1.5), wallMat);
      gw.position.set(dir * 27, 2.2, gz);
      gardenGroup.add(gw);
    }
  }

  // Central Qin'an Hall (钦安殿)
  createPalaceHall({
    id: 'yuhuayuan',
    name: '钦安殿',
    x: 0,
    z: -310,
    baseY: 1.5,
    width: 17,
    depth: 12,
    wallHeight: 5.4,
    doubleEave: false,
    hipAndGable: true,
    plaqueText: '钦安殿',
    beastsCount: 5,
    lanternLightsEnabled: true
  });

  // Twin poetic pavilions: 万春亭 (East) & 千秋亭 (West) - Square base, circular upper dome!
  for (const [px, pavName] of [
    [22, '万春亭'],
    [-22, '千秋亭']
  ]) {
    const pg = new THREE.Group();
    pg.position.set(px, 0, -302);
    pg.userData = { landmarkId: 'yuhuayuan', name: pavName };

    const plat = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.2, 10.5), marbleMat);
    plat.position.y = 0.6;
    plat.receiveShadow = true;
    pg.add(plat);

    // 4 corner crimson columns + painted pavilion open core
    for (const cx of [-3.6, 3.6]) {
      for (const cz of [-3.6, 3.6]) {
        const col = new THREE.Mesh(pillarGeo, pillarMat);
        col.scale.set(0.9, 4.8, 0.9);
        col.position.set(cx, 3.6, cz);
        col.castShadow = true;
        pg.add(col);
      }
    }

    const pFrieze = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.0, 8.2), hexiMat);
    pFrieze.position.y = 6.0;
    pg.add(pFrieze);

    // Lower square upturned eave
    addRoofAssembly({ width: 11.4, depth: 11.4, height: 1.8, yBase: 6.4, pyramidal: true, beastsCount: 5, parent: pg });

    // Circular upper lantern drum + round conical gilded roof ("上圆下方")
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 2.0, 18), latticeMat);
    drum.position.y = 8.4;
    pg.add(drum);

    const upperCone = new THREE.Mesh(new THREE.ConeGeometry(4.9, 3.2, 20), roofMat);
    upperCone.position.y = 10.9;
    upperCone.castShadow = true;
    pg.add(upperCone);

    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), ridgeGoldMat);
    fin.position.y = 12.65;
    pg.add(fin);

    addLantern(0, 5.9, 0, pg, true);
    gardenGroup.add(pg);
    interactiveGroups.push(pg);
  }

  // Ancient cypress groves & Taihu scholar rocks throughout Imperial Garden
  const treeCoords = [
    [-12, -288, 1.1],
    [12, -288, 1.05],
    [-31, -292, 1.25],
    [31, -292, 1.2],
    [-14, -322, 1.15],
    [14, -322, 1.1],
    [-32, -320, 1.3],
    [32, -320, 1.22],
    [-25, -330, 0.95],
    [25, -330, 1.0],
    [-38, -305, 1.18],
    [38, -305, 1.12]
  ];
  for (const [tx, tz, sc] of treeCoords) {
    addAncientCypress(tx, 0, tz, sc, gardenGroup);
  }

  const rockCoords = [
    [-10, -297, 0.9],
    [10, -297, 0.95],
    [-26, -312, 1.1],
    [26, -312, 1.05]
  ];
  for (const [rx, rz, sc] of rockCoords) {
    addScholarRock(rx, 0, rz, sc, gardenGroup);
  }

  root.add(gardenGroup);
  interactiveGroups.push(gardenGroup);

  // =========================================================================
  // 9. 神武门 (GATE OF DIVINE PROWESS, z = -355) - Northern Exit Fortress
  // =========================================================================
  const swmGroup = new THREE.Group();
  swmGroup.userData = { landmarkId: 'shenwumen', name: '神武门' };
  const swmH = 9.8;

  // 3 arched portal fortress piers
  const swPiers = [
    [-20, 16],
    [-6.5, 5.5],
    [6.5, 5.5],
    [20, 16]
  ];
  for (const [px, pw] of swPiers) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(pw, swmH, 15), fortressMat);
    pier.position.set(px, swmH * 0.5, -355);
    pier.castShadow = true;
    pier.receiveShadow = true;
    swmGroup.add(pier);
  }
  const swLintel = new THREE.Mesh(new THREE.BoxGeometry(30, 4.2, 15), fortressMat);
  swLintel.position.set(0, swmH - 2.1, -355);
  swmGroup.add(swLintel);

  // Northern bridge crossing the outer moat outside Shenwumen
  const northBridge = new THREE.Mesh(new THREE.BoxGeometry(11, 0.9, 44), marbleMat);
  northBridge.position.set(0, 0.15, -390);
  northBridge.receiveShadow = true;
  swmGroup.add(northBridge);
  queueBalustradeLine(-5.2, -412, -5.2, -368, 0.6, swmGroup);
  queueBalustradeLine(5.2, -412, 5.2, -368, 0.6, swmGroup);

  root.add(swmGroup);
  interactiveGroups.push(swmGroup);

  createPalaceHall({
    id: 'shenwumen',
    name: '神武门',
    x: 0,
    z: -355,
    baseY: swmH,
    width: 30,
    depth: 12.5,
    wallHeight: 6.2,
    doubleEave: true,
    plaqueText: '神武门',
    plaqueSide: -1,
    beastsCount: 9,
    lanternLightsEnabled: true
  });

  // =========================================================================
  // BUILD INSTANCED MARBLE BALUSTRADE POSTS (High visual richness, 2 draw calls!)
  // =========================================================================
  if (postMatrices.length > 0) {
    const postsInst = new THREE.InstancedMesh(postBoxGeo, marbleMat, postMatrices.length);
    const capsInst = new THREE.InstancedMesh(postCapGeo, marbleMat, capMatrices.length);
    postsInst.castShadow = true;
    postsInst.receiveShadow = true;
    for (let i = 0; i < postMatrices.length; i++) {
      postsInst.setMatrixAt(i, postMatrices[i]);
      capsInst.setMatrixAt(i, capMatrices[i]);
    }
    postsInst.instanceMatrix.needsUpdate = true;
    capsInst.instanceMatrix.needsUpdate = true;
    root.add(postsInst);
    root.add(capsInst);
  }

  /**
   * Computes smooth walkable elevation along the Central Axis for Free Stroll mode,
   * so visitors walk smoothly over the arched Golden Water Bridges and climb marble stairs!
   */
  function getWalkHeightAt(x, z) {
    // 1. Arched Golden Water Bridges
    for (const b of bridgeSpecs) {
      const centerZ = 153 + Math.cos((b.x / 85) * Math.PI * 0.5) * 11;
      if (Math.abs(x - b.x) < b.w * 0.55 && Math.abs(z - centerZ) < 9.2) {
        const t = THREE.MathUtils.clamp((z - (centerZ - 9.2)) / 18.4, 0, 1);
        return Math.sin(t * Math.PI) * b.archH + 0.55;
      }
    }

    // 2. Taihemen terrace & front/back stairs
    if (Math.abs(x) < 22 && z <= 128 && z >= 96) {
      if (z > 122) return THREE.MathUtils.lerp(thmTerraceH, 0, (z - 122) / 6.2);
      if (z < 102) return THREE.MathUtils.lerp(thmTerraceH, 0, (102 - z) / 6.2);
      return thmTerraceH;
    }

    // 3. Taihedian 3-tier monumental stairs & terrace
    if (Math.abs(x) < 30 && z <= 58 && z >= -122) {
      if (z > 42) return THREE.MathUtils.lerp(totalTerraceH, 0, (z - 42) / 16);
      if (z < -108) return THREE.MathUtils.lerp(totalTerraceH, 0, (-108 - z) / 14);
      if (Math.abs(x) < 25 || (z > -2 && z <= 42) || (z < -72 && z >= -108)) {
        return totalTerraceH;
      }
    }

    // 4. Qianqingmen terrace
    if (Math.abs(x) < 13 && z <= -136 && z >= -160) {
      if (z > -141) return THREE.MathUtils.lerp(qqmH, 0, (z - -141) / 5.2);
      if (z < -155) return THREE.MathUtils.lerp(qqmH, 0, (-155 - z) / 5.2);
      return qqmH;
    }

    // 5. Inner Court terrace & Yongdao walkway
    if (Math.abs(x) < 20 && z <= -173 && z >= -274) {
      if (z > -179) return THREE.MathUtils.lerp(innerTerraceH, 0, (z - -179) / 5.8);
      if (z < -269) return THREE.MathUtils.lerp(innerTerraceH, 0, (-269 - z) / 5.4);
      return innerTerraceH;
    }

    if (Math.abs(x) < 3.6 && z <= -155 && z >= -270) {
      return 1.4;
    }

    return 0.16;
  }

  return {
    root,
    textures,
    materials: {
      roofMat,
      pavingMat,
      latticeMat,
      lanternCoreMat,
      waterMat,
      snowCapMat,
      outerEarthMat
    },
    plaqueMaterials,
    lanternLights,
    lanternGroups,
    snowCaps,
    interactiveGroups,
    getWalkHeightAt
  };
}
