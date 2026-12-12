import * as THREE from 'three';

export const DISTRICTS = [
  { name: 'Morang', minX: 400, maxX: 1200, color: '#16a34a' },
  { name: 'Sunsari', minX: 100, maxX: 400, color: '#22c55e' },
  { name: 'Saptari', minX: -250, maxX: 100, color: '#65a30d' },
  { name: 'Siraha', minX: -550, maxX: -250, color: '#84cc16' },
  { name: 'Mahottari', minX: -800, maxX: -550, color: '#eab308' },
  { name: 'Bara', minX: -1020, maxX: -800, color: '#15803d' },
  { name: 'Parsa', minX: -1300, maxX: -1020, color: '#0d9488' }
];

export const CITIES = [
  { name: 'Biratnagar', district: 'Morang', x: 760, z: 240, type: 'Metropolitan Hub', desc: 'Industrial & cultural capital of Koshi Province with bustling bazaars and factories.' },
  { name: 'Itahari', district: 'Sunsari', x: 420, z: -60, type: 'Highway Junction', desc: 'Major East-West Mahendra Highway & Koshi Highway crossroads.' },
  { name: 'Dharan', district: 'Sunsari', x: 450, z: -480, type: 'Foothill Town', desc: 'Scenic Chure foothills gateway known for Bhanu Chowk and lush Sal forests.' },
  { name: 'Inaruwa', district: 'Sunsari', x: 220, z: 40, type: 'District HQ', desc: 'Peaceful Terai agricultural town surrounded by golden paddy fields.' },
  { name: 'Rajbiraj', district: 'Saptari', x: -60, z: 120, type: 'Planned Town', desc: 'Historic planned grid town near the Koshi river basin.' },
  { name: 'Lahan', district: 'Siraha', x: -340, z: -80, type: 'Trade Center', desc: 'Lively highway commercial hub famous for weekly Haat Bazaars.' },
  { name: 'Siraha', district: 'Siraha', x: -460, z: 260, type: 'Border HQ', desc: 'Traditional Madhesh heartland town with temples and ponds.' },
  { name: 'Bardibas', district: 'Mahottari', x: -660, z: -260, type: 'Chure Gateway', desc: 'Junction connecting Terai plains to BP Highway hills.' },
  { name: 'Jaleshwar', district: 'Mahottari', x: -730, z: 320, type: 'Temple Town', desc: 'Home to Jaleshwarnath Mahadev Temple and vibrant local markets.' },
  { name: 'Kalaiya', district: 'Bara', x: -910, z: 160, type: 'Agricultural Hub', desc: 'Fertile plains of Bara near Gadhimai cultural heritage zone.' },
  { name: 'Birgunj', district: 'Parsa', x: -1120, z: 280, type: 'Gateway of Nepal', desc: 'Major trade metropolis & Ghantaghar clocktower landmark.' }
];

export class TerrainSystem {
  constructor(scene) {
    this.scene = scene;
    this.chunkSize = 200;
    this.activeChunks = new Map();
    this.vegetationPool = [];
    this.createSharedMaterials();
    this.createRiversAndHighways();
    this.createInstancedTrees();
  }

  createSharedMaterials() {
    this.groundMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.05
    });

    this.roadMat = new THREE.MeshStandardMaterial({
      color: 0x2b303a,
      roughness: 0.85
    });

    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.2,
      metalness: 0.4,
      transparent: true,
      opacity: 0.85
    });
  }

  // Deterministic Terai height function (flat fertile plains, riverbeds, northern Chure hills)
  getHeightAt(x, z) {
    // Northern Chure foothills rise for z < -350
    let hill = 0;
    if (z < -320) {
      const dist = (-320 - z) / 280;
      hill = Math.pow(dist, 1.55) * 34 + Math.sin(x * 0.02) * 3.5;
    }

    // Gentle agricultural undulations
    const wave = Math.sin(x * 0.008) * Math.cos(z * 0.008) * 0.7;

    // Koshi & Bagmati river channels carve shallow beds
    const koshiX = 60 + Math.sin(z * 0.006) * 45;
    const bagmatiX = -780 + Math.cos(z * 0.005) * 40;
    const dKoshi = Math.abs(x - koshiX);
    const dBagmati = Math.abs(x - bagmatiX);

    let riverCut = 0;
    if (dKoshi < 34) riverCut = -2.4 * (1 - dKoshi / 34);
    if (dBagmati < 28) riverCut = Math.min(riverCut, -2.2 * (1 - dBagmati / 28));

    // Flatten near city centers & highway
    let cityBlend = 1;
    for (const c of CITIES) {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < 95) {
        cityBlend = Math.min(cityBlend, Math.max(0, (d - 45) / 50));
      }
    }

    return (hill + wave) * cityBlend + riverCut;
  }

  isRoad(x, z) {
    // East-West Mahendra Highway along z ≈ 0
    if (Math.abs(z - Math.sin(x * 0.003) * 25) < 8) return true;
    // Koshi Highway (Biratnagar -> Itahari -> Dharan)
    if (x > 410 && x < 460 && z < 240 && z > -480) return true;
    // Birgunj - Kalaiya - Pathlaiya link
    if (x > -1135 && x < -1105 && z > -20 && z < 300) return true;
    return false;
  }

  isRiceField(x, z) {
    const h = this.getHeightAt(x, z);
    if (h < -0.4 || h > 2.2 || this.isRoad(x, z)) return false;
    const cell = Math.sin(Math.floor(x / 36) * 12.9898 + Math.floor(z / 36) * 78.233);
    return cell > 0.25;
  }

  createRiversAndHighways() {
    // Koshi River & Bagmati River ribbons + Bridges at Mahendra Highway
    const riverSpecs = [
      { name: 'Koshi River', baseX: 60, width: 46, amp: 45, freq: 0.006 },
      { name: 'Bagmati River', baseX: -780, width: 38, amp: 40, freq: 0.005 }
    ];

    riverSpecs.forEach((r) => {
      const geo = new THREE.PlaneGeometry(r.width, 1600, 12, 80);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i);
        const offsetX = r.baseX + Math.sin(z * r.freq) * r.amp;
        pos.setX(i, pos.getX(i) + offsetX);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, this.waterMat);
      mesh.position.y = -0.85;
      this.scene.add(mesh);

      // Concrete Highway Bridge over river at z ≈ 0
      const bridgeGroup = new THREE.Group();
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(r.width + 26, 1.2, 16),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })
      );
      deck.position.set(r.baseX, 0.7, 0);
      deck.castShadow = true;
      deck.receiveShadow = true;
      bridgeGroup.add(deck);

      // Bridge railings
      [-7.2, 7.2].forEach((rz) => {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(r.width + 26, 1.3, 0.6),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b })
        );
        rail.position.set(r.baseX, 1.8, rz);
        bridgeGroup.add(rail);
      });
      this.scene.add(bridgeGroup);
    });

    // East-West Mahendra Highway strip (2.4 KM playable span)
    const hwGeo = new THREE.PlaneGeometry(2500, 14, 160, 1);
    hwGeo.rotateX(-Math.PI / 2);
    const hwPos = hwGeo.attributes.position;
    for (let i = 0; i < hwPos.count; i++) {
      const x = hwPos.getX(i);
      const roadZ = Math.sin(x * 0.003) * 25;
      const z = hwPos.getZ(i) + roadZ;
      hwPos.setZ(i, z);
      hwPos.setY(i, Math.max(0.12, this.getHeightAt(x, z) + 0.14));
    }
    hwGeo.computeVertexNormals();
    const highway = new THREE.Mesh(hwGeo, this.roadMat);
    highway.receiveShadow = true;
    this.scene.add(highway);
  }

  createInstancedTrees() {
    // High-performance instanced Sal & Banyan trees across forests and roadsides
    const count = 900;
    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 4.5, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
    const crownGeo = new THREE.DodecahedronGeometry(2.8, 1);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x1e6b2b, roughness: 0.8 });

    this.trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    this.crownInst = new THREE.InstancedMesh(crownGeo, crownMat, count);
    this.trunkInst.castShadow = true;
    this.crownInst.castShadow = true;

    const dummy = new THREE.Object3D();
    let placed = 0;
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    while (placed < count) {
      const x = (rand() - 0.5) * 2350;
      const z = (rand() - 0.5) * 1150;
      const h = this.getHeightAt(x, z);
      if (h < 0.0 || this.isRoad(x, z)) continue;

      // Denser in northern Chure forest (z < -220)
      if (z > -220 && rand() > 0.32) continue;

      const scale = 0.85 + rand() * 0.85;
      dummy.position.set(x, h + 2.1 * scale, z);
      dummy.scale.set(scale, scale, scale);
      dummy.rotation.y = rand() * Math.PI * 2;
      dummy.updateMatrix();
      this.trunkInst.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(x, h + 5.2 * scale, z);
      dummy.updateMatrix();
      this.crownInst.setMatrixAt(placed, dummy.matrix);
      placed++;
    }

    this.scene.add(this.trunkInst);
    this.scene.add(this.crownInst);
  }

  buildChunk(cx, cz) {
    const key = `${cx},${cz}`;
    if (this.activeChunks.has(key)) return;

    const segs = 24;
    const geo = new THREE.PlaneGeometry(this.chunkSize, this.chunkSize, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];
    const worldX0 = cx * this.chunkSize;
    const worldZ0 = cz * this.chunkSize;

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + worldX0;
      const wz = pos.getZ(i) + worldZ0;
      const wy = this.getHeightAt(wx, wz);
      pos.setY(i, wy);

      // Biome vertex coloring: river sand, emerald paddy fields, Terai grassland, Chure forest
      const c = new THREE.Color();
      if (wy < -0.3) {
        c.setHex(0xc2b280); // Sandy river bank
      } else if (this.isRiceField(wx, wz)) {
        c.setHex(0x65a30d); // Lush green/gold rice paddy
      } else if (wy > 5) {
        c.setHex(0x166534); // Chure hill forest
      } else {
        c.setHex(0x2e7d32); // Terai plains grass
      }
      colors.push(c.r, c.g, c.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, this.groundMat);
    mesh.position.set(worldX0, 0, worldZ0);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.activeChunks.set(key, mesh);
  }

  updateChunks(playerPos, viewRadiusChunks = 3) {
    const pcx = Math.round(playerPos.x / this.chunkSize);
    const pcz = Math.round(playerPos.z / this.chunkSize);

    const needed = new Set();
    for (let dx = -viewRadiusChunks; dx <= viewRadiusChunks; dx++) {
      for (let dz = -viewRadiusChunks; dz <= viewRadiusChunks; dz++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = `${cx},${cz}`;
        needed.add(key);
        this.buildChunk(cx, cz);
      }
    }

    // Unload distant chunks for mobile memory optimization
    for (const [key, mesh] of this.activeChunks.entries()) {
      if (!needed.has(key)) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        this.activeChunks.delete(key);
      }
    }
  }

  getLocationInfo(x, z) {
    let district = 'Morang';
    for (const d of DISTRICTS) {
      if (x >= d.minX && x <= d.maxX) {
        district = d.name;
        break;
      }
    }

    let nearestCity = CITIES[0];
    let minD = Infinity;
    for (const c of CITIES) {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < minD) {
        minD = d;
        nearestCity = c;
      }
    }

    const areaLabel = minD < 150 ? nearestCity.name : `Near ${nearestCity.name} (${Math.round(minD)}m)`;
    return { district, city: areaLabel, nearestCity };
  }
}
