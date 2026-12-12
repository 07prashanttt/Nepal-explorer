import * as THREE from 'three';
import { CITIES } from './terrain.js';

export class AnimalSystem {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;
    this.animals = [];
    this.spawnFauna();
  }

  createAnimalMesh(species) {
    const group = new THREE.Group();
    const cfg = {
      Cow: { color: 0xf8fafc, w: 0.9, h: 1.0, l: 1.8, scale: 1 },
      Buffalo: { color: 0x1e293b, w: 1.05, h: 1.1, l: 2.0, scale: 1.05 },
      Goat: { color: 0x92400e, w: 0.45, h: 0.65, l: 0.95, scale: 0.85 },
      Dog: { color: 0xd97706, w: 0.4, h: 0.5, l: 0.85, scale: 0.8 },
      Cat: { color: 0x94a3b8, w: 0.28, h: 0.32, l: 0.55, scale: 0.75 },
      Deer: { color: 0xb45309, w: 0.6, h: 1.0, l: 1.4, scale: 0.95 },
      Elephant: { color: 0x475569, w: 1.9, h: 2.5, l: 3.6, scale: 1.25 },
      Monkey: { color: 0x78350f, w: 0.38, h: 0.55, l: 0.5, scale: 0.8 },
      Bird: { color: 0x38bdf8, w: 0.35, h: 0.2, l: 0.4, scale: 1 }
    }[species];

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.w, cfg.h, cfg.l),
      new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.8 })
    );
    body.position.y = species === 'Bird' ? 0 : cfg.h * 0.8;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.w * 0.65, cfg.h * 0.65, cfg.l * 0.38),
      new THREE.MeshStandardMaterial({ color: cfg.color })
    );
    head.position.set(0, body.position.y + cfg.h * 0.3, cfg.l * 0.55);
    group.add(head);

    if (species === 'Elephant') {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.28, 1.7, 6),
        new THREE.MeshStandardMaterial({ color: cfg.color })
      );
      trunk.position.set(0, body.position.y - 0.3, cfg.l * 0.72);
      group.add(trunk);
    }

    group.scale.setScalar(cfg.scale);
    return group;
  }

  spawnFauna() {
    const domestic = ['Cow', 'Buffalo', 'Goat', 'Dog', 'Cat'];
    CITIES.forEach((city, idx) => {
      domestic.forEach((sp, sIdx) => {
        const x = city.x + (sIdx - 2) * 16 + 10;
        const z = city.z + 28 + (idx % 3) * 8;
        const mesh = this.createAnimalMesh(sp);
        mesh.position.set(x, this.terrain.getHeightAt(x, z), z);
        this.scene.add(mesh);
        this.animals.push({
          species: sp,
          mesh,
          baseX: x,
          baseZ: z,
          phase: idx * 3 + sIdx,
          flying: false
        });
      });
    });

    // Chure Forest Wildlife (Elephants, Deer, Monkeys)
    const wild = ['Elephant', 'Deer', 'Monkey', 'Elephant', 'Deer', 'Monkey'];
    wild.forEach((sp, i) => {
      const x = -800 + i * 310;
      const z = -390 - (i % 2) * 55;
      const mesh = this.createAnimalMesh(sp);
      mesh.position.set(x, this.terrain.getHeightAt(x, z), z);
      this.scene.add(mesh);
      this.animals.push({
        species: sp,
        mesh,
        baseX: x,
        baseZ: z,
        phase: i * 1.7,
        flying: false
      });
    });

    // Flocks of Terai Birds
    for (let b = 0; b < 18; b++) {
      const x = -900 + b * 115;
      const z = -120 + (b % 4) * 95;
      const mesh = this.createAnimalMesh('Bird');
      mesh.position.set(x, 14 + (b % 5) * 2, z);
      this.scene.add(mesh);
      this.animals.push({
        species: 'Bird',
        mesh,
        baseX: x,
        baseZ: z,
        phase: b * 0.9,
        flying: true
      });
    }
  }

  update(playerPos, time) {
    for (const a of this.animals) {
      const dist = playerPos.distanceTo(a.mesh.position);
      if (dist > 210) {
        a.mesh.visible = false;
        continue;
      }
      a.mesh.visible = true;

      const t = time * (a.flying ? 1.3 : 0.45) + a.phase;
      const r = a.flying ? 26 : 5.5;
      const nx = a.baseX + Math.cos(t) * r;
      const nz = a.baseZ + Math.sin(t) * r;
      const dx = nx - a.mesh.position.x;
      const dz = nz - a.mesh.position.z;

      if (a.flying) {
        a.mesh.position.set(nx, 15 + Math.sin(time * 3 + a.phase) * 2.2, nz);
      } else {
        a.mesh.position.set(nx, this.terrain.getHeightAt(nx, nz), nz);
      }
      a.mesh.rotation.y = Math.atan2(dx, dz);
    }
  }
}
