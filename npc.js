import * as THREE from 'three';
import { CITIES } from './terrain.js';

export class NPCSystem {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;
    this.npcs = [];
    this.spawnPopulation();
  }

  createNPCMesh(shirtColor, role) {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.95, 0.38),
      new THREE.MeshStandardMaterial({ color: shirtColor })
    );
    body.position.y = 1.25;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xc68642 })
    );
    head.position.y = 1.98;
    group.add(head);

    const legGeo = new THREE.BoxGeometry(0.22, 0.78, 0.24);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
    const lLeg = new THREE.Mesh(legGeo, legMat);
    lLeg.position.set(-0.17, 0.4, 0);
    const rLeg = new THREE.Mesh(legGeo, legMat);
    rLeg.position.set(0.17, 0.4, 0);
    group.add(lLeg, rLeg);

    return { group, lLeg, rLeg, role };
  }

  spawnPopulation() {
    const roles = [
      {
        role: 'Shopkeeper',
        color: 0xf59e0b,
        routine: 'Tending shop & serving tea',
        lines: [
          'Namaste! Fresh masala chiya and jhol momo are ready.',
          'Business is lively today along the Mahendra Highway!'
        ]
      },
      {
        role: 'Terai Farmer',
        color: 0x16a34a,
        routine: 'Working in rice paddy fields',
        lines: [
          'Monsoon rains blessed our Morang & Sunsari paddy fields this season.',
          'Take care near the Koshi river banks!'
        ]
      },
      {
        role: 'Local Shopper',
        color: 0xec4899,
        routine: 'Shopping at weekly Haat Bazaar',
        lines: [
          'I am picking up fresh vegetables and spices from the Haat Bazaar.',
          'Have you visited Birgunj Ghantaghar or Dharan foothills yet?'
        ]
      },
      {
        role: 'Cricket Youth',
        color: 0x2563eb,
        routine: 'Practicing cricket shots',
        lines: [
          'Hey! Step onto the Cricket Ground pitch and test your batting!',
          'We dream of playing for Nepal national team!'
        ]
      },
      {
        role: 'Village Elder',
        color: 0xf8fafc,
        routine: 'Chatting near temple & chowk',
        lines: [
          'From Morang to Parsa, all seven Terai districts are connected by road.',
          'Visit the temples for blessings on your journey.'
        ]
      }
    ];

    CITIES.forEach((city, cIdx) => {
      roles.forEach((r, rIdx) => {
        const angle = (rIdx / roles.length) * Math.PI * 2;
        const radius = r.role === 'Terai Farmer' ? 48 : 14 + rIdx * 4;
        const x = city.x + Math.cos(angle) * radius;
        const z = city.z + Math.sin(angle) * radius;

        const meshData = this.createNPCMesh(r.color, r.role);
        meshData.group.position.set(x, this.terrain.getHeightAt(x, z), z);
        this.scene.add(meshData.group);

        this.npcs.push({
          ...meshData,
          name: `${city.name} ${r.role}`,
          city: city.name,
          routine: r.routine,
          lines: r.lines,
          homeX: x,
          homeZ: z,
          phase: cIdx + rIdx,
          stationary: r.role === 'Shopkeeper'
        });
      });
    });
  }

  findNearestNPC(pos, maxDist = 4.2) {
    let best = null;
    let bestD = maxDist;
    for (const npc of this.npcs) {
      if (!npc.group.visible) continue;
      const d = pos.distanceTo(npc.group.position);
      if (d < bestD) {
        bestD = d;
        best = npc;
      }
    }
    return best;
  }

  update(dt, playerPos, time) {
    // Distance-based NPC LOD & simulation culling for mobile performance
    for (const npc of this.npcs) {
      const dist = playerPos.distanceTo(npc.group.position);
      if (dist > 190) {
        npc.group.visible = false;
        continue;
      }
      npc.group.visible = true;

      if (!npc.stationary && dist < 130) {
        const t = time * 0.7 + npc.phase;
        const nx = npc.homeX + Math.cos(t) * 6.5;
        const nz = npc.homeZ + Math.sin(t) * 6.5;
        const dx = nx - npc.group.position.x;
        const dz = nz - npc.group.position.z;

        npc.group.position.set(nx, this.terrain.getHeightAt(nx, nz), nz);
        npc.group.rotation.y = Math.atan2(dx, dz);

        const swing = Math.sin(time * 7 + npc.phase) * 0.5;
        npc.lLeg.rotation.x = swing;
        npc.rLeg.rotation.x = -swing;
      }
    }
  }
}
