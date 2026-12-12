import * as THREE from 'three';
import { CITIES } from './terrain.js';

export class BuildingSystem {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;
    this.interactables = []; // Shops, houses, petrol pumps, temples, haat bazaars
    this.colliders = [];
    this.buildWorldStructures();
  }

  addBoxCollider(x, z, w, d) {
    this.colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2
    });
  }

  createBuilding(x, z, storeys, colorHex, label, type) {
    const h = this.terrain.getHeightAt(x, z);
    const width = 7 + (storeys * 1.2);
    const depth = 6.5 + (storeys * 1.1);
    const floorH = 3.2;
    const totalH = storeys * floorH;

    const group = new THREE.Group();
    group.position.set(x, h, z);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(width, totalH, depth),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.75 })
    );
    body.position.y = totalH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Concrete roof parapet
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.4, 0.45, depth + 0.4),
      new THREE.MeshStandardMaterial({ color: 0x475569 })
    );
    roof.position.y = totalH + 0.2;
    group.add(roof);

    // Windows per floor
    const winMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35
    });
    for (let f = 0; f < storeys; f++) {
      for (let wx = -width / 3; wx <= width / 3; wx += width / 3) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.2), winMat);
        win.position.set(wx, f * floorH + 1.7, depth / 2 + 0.05);
        group.add(win);
      }
    }

    // Ground Door
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.2, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x78350f })
    );
    door.position.set(0, 1.1, depth / 2 + 0.06);
    group.add(door);

    this.scene.add(group);
    this.addBoxCollider(x, z, width, depth);

    if (type) {
      this.interactables.push({
        x,
        z: z + depth / 2 + 2.2,
        radius: 4.5,
        type,
        title: label
      });
    }
  }

  createTemple(x, z, name) {
    const h = this.terrain.getHeightAt(x, z);
    const group = new THREE.Group();
    group.position.set(x, h, z);

    // Base plinth
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(10, 1.4, 10),
      new THREE.MeshStandardMaterial({ color: 0xd97706 })
    );
    base.position.y = 0.7;
    group.add(base);

    // Pagoda tiers
    const tierColors = [0xb91c1c, 0xd97706, 0xf59e0b];
    for (let i = 0; i < 3; i++) {
      const size = 7.5 - i * 1.8;
      const tier = new THREE.Mesh(
        new THREE.ConeGeometry(size * 0.75, 2.8, 4),
        new THREE.MeshStandardMaterial({ color: tierColors[i], roughness: 0.5 })
      );
      tier.rotation.y = Math.PI / 4;
      tier.position.y = 2.8 + i * 2.1;
      tier.castShadow = true;
      group.add(tier);
    }

    // Golden Gajur spire
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.4, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 })
    );
    spire.position.y = 8.4;
    group.add(spire);

    this.scene.add(group);
    this.addBoxCollider(x, z, 9, 9);
    this.interactables.push({
      x,
      z: z + 6.5,
      radius: 5,
      type: 'temple',
      title: name
    });
  }

  createPetrolPump(x, z, cityName) {
    const h = this.terrain.getHeightAt(x, z);
    const group = new THREE.Group();
    group.position.set(x, h, z);

    // Canopy
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626 })
    );
    canopy.position.y = 4.6;
    canopy.castShadow = true;
    group.add(canopy);

    // Pillars & Fuel dispensers
    [-4.5, 4.5].forEach((px) => {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 4.6, 8),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc })
      );
      pillar.position.set(px, 2.3, 0);
      group.add(pillar);

      const pump = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 2.0, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x2563eb })
      );
      pump.position.set(px * 0.5, 1.0, 0);
      group.add(pump);
    });

    this.scene.add(group);
    this.interactables.push({
      x,
      z: z + 3,
      radius: 6,
      type: 'petrol',
      title: `${cityName} Nepal Oil Petrol Pump`
    });
  }

  createHaatBazaar(x, z, cityName) {
    const h = this.terrain.getHeightAt(x, z);
    const stallColors = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6];
    for (let i = 0; i < 4; i++) {
      const sx = x + (i - 1.5) * 5.2;
      const stall = new THREE.Group();
      stall.position.set(sx, h, z);

      const table = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 1.0, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x92400e })
      );
      table.position.y = 0.5;
      stall.add(table);

      const tarp = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.2, 2.8),
        new THREE.MeshStandardMaterial({ color: stallColors[i] })
      );
      tarp.position.y = 2.6;
      stall.add(tarp);

      this.scene.add(stall);
    }

    this.interactables.push({
      x,
      z: z + 3.2,
      radius: 6,
      type: 'haat',
      title: `${cityName} Weekly Haat Bazaar`
    });
  }

  buildWorldStructures() {
    const housePalette = [0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xdcfce7, 0xfde68a];

    CITIES.forEach((city, idx) => {
      // 1, 2, and 3-storey houses + shops + restaurants around each city
      this.createBuilding(city.x - 16, city.z - 16, 1, housePalette[0], `${city.name} Kirana & Tea Shop`, 'shop');
      this.createBuilding(city.x + 16, city.z - 16, 2, housePalette[1], `${city.name} Sekuwa & Momo Corner`, 'restaurant');
      this.createBuilding(city.x - 18, city.z + 18, 3, housePalette[2], `${city.name} Family Residence`, 'house');
      this.createBuilding(city.x + 18, city.z + 18, 2, housePalette[3], `${city.name} Janakpur/Terai Secondary School`, 'school');

      // Temple & Petrol Pump & Weekly Haat Bazaar
      this.createTemple(city.x, city.z - 34, `${city.name} Pashupati / Mandir`);
      this.createPetrolPump(city.x + 34, city.z - 6, city.name);
      if (idx % 2 === 0) {
        this.createHaatBazaar(city.x - 36, city.z + 4, city.name);
      }
    });

    // Birgunj Ghantaghar Iconic Clocktower Landmark
    const bg = CITIES.find((c) => c.name === 'Birgunj');
    if (bg) {
      this.createBuilding(bg.x, bg.z, 3, 0xfef08a, 'Birgunj Ghantaghar Clock Tower', 'temple');
    }
  }
}
