import * as THREE from 'three';
import { CITIES } from './terrain.js';

export class VehicleSystem {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;
    this.vehicles = [];
    this.touchControls = { gas: false, brake: false };
    this.spawnVehicles();
  }

  createVehicleMesh(type, color) {
    const group = new THREE.Group();
    const specs = {
      car: { w: 2.0, h: 1.3, l: 4.1, maxSpeed: 28 },
      bike: { w: 0.7, h: 1.1, l: 2.1, maxSpeed: 32 },
      bicycle: { w: 0.55, h: 1.0, l: 1.8, maxSpeed: 14 },
      bus: { w: 2.6, h: 2.8, l: 8.5, maxSpeed: 22 },
      tractor: { w: 2.1, h: 2.1, l: 3.6, maxSpeed: 16 },
      truck: { w: 2.5, h: 2.9, l: 7.4, maxSpeed: 20 }
    }[type];

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(specs.w, specs.h, specs.l),
      new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.3 })
    );
    body.position.y = specs.h / 2 + 0.45;
    body.castShadow = true;
    group.add(body);

    // Cabin / Windshield
    if (type !== 'bike' && type !== 'bicycle') {
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(specs.w * 0.86, specs.h * 0.55, specs.l * 0.48),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 })
      );
      cab.position.set(0, specs.h + 0.55, specs.l * 0.1);
      group.add(cab);
    }

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.35, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827 });

    const wheelOffsets =
      type === 'bike' || type === 'bicycle'
        ? [
            [0, 0.45, specs.l * 0.35],
            [0, 0.45, -specs.l * 0.35]
          ]
        : [
            [-specs.w * 0.5, 0.45, specs.l * 0.32],
            [specs.w * 0.5, 0.45, specs.l * 0.32],
            [-specs.w * 0.5, 0.45, -specs.l * 0.32],
            [specs.w * 0.5, 0.45, -specs.l * 0.32]
          ];

    wheelOffsets.forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      group.add(w);
    });

    return { group, specs };
  }

  spawnVehicles() {
    const presets = [
      { type: 'car', color: 0xef4444, x: 752, z: 212, ai: false },
      { type: 'bike', color: 0x111827, x: 768, z: 215, ai: false },
      { type: 'bicycle', color: 0x22c55e, x: 745, z: 225, ai: false },
      { type: 'tractor', color: 0xdc2626, x: 230, z: 25, ai: false },
      { type: 'bus', color: 0x2563eb, x: 430, z: -45, ai: false },
      { type: 'truck', color: 0xf59e0b, x: -1110, z: 260, ai: false }
    ];

    presets.forEach((p) => {
      const { group, specs } = this.createVehicleMesh(p.type, p.color);
      group.position.set(p.x, this.terrain.getHeightAt(p.x, p.z), p.z);
      this.scene.add(group);
      this.vehicles.push({
        type: p.type,
        mesh: group,
        specs,
        speed: 0,
        heading: Math.PI / 2,
        isAI: p.ai,
        dir: 1
      });
    });

    // Spawn NPC Highway Traffic along Mahendra Highway
    const trafficTypes = ['bus', 'truck', 'car', 'bike'];
    const trafficColors = [0x0284c7, 0xd97706, 0xe11d48, 0x10b981];
    for (let i = 0; i < 14; i++) {
      const tx = -1100 + i * 170;
      const dir = i % 2 === 0 ? 1 : -1;
      const tz = Math.sin(tx * 0.003) * 25 + (dir > 0 ? 3.5 : -3.5);
      const tType = trafficTypes[i % trafficTypes.length];
      const { group, specs } = this.createVehicleMesh(tType, trafficColors[i % trafficColors.length]);
      group.position.set(tx, this.terrain.getHeightAt(tx, tz), tz);
      group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(group);

      this.vehicles.push({
        type: tType,
        mesh: group,
        specs,
        speed: 11,
        heading: dir > 0 ? Math.PI / 2 : -Math.PI / 2,
        isAI: true,
        dir
      });
    }
  }

  findNearestVehicle(pos, maxDist = 5.5) {
    let best = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      const d = pos.distanceTo(v.mesh.position);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  update(dt, player, state) {
    for (const v of this.vehicles) {
      if (player.inVehicle === v) {
        // Player driving logic
        const throttle =
          (player.keys['KeyW'] || this.touchControls.gas ? 1 : 0) -
          (player.keys['KeyS'] || this.touchControls.brake ? 1 : 0);
        const steer =
          (player.keys['KeyA'] ? 1 : 0) -
          (player.keys['KeyD'] ? 1 : 0) -
          player.joyInput.x;

        if (state.fuel > 0 || v.type === 'bicycle') {
          v.speed += throttle * 24 * dt;
          if (Math.abs(throttle) > 0 && v.type !== 'bicycle') {
            state.fuel = Math.max(0, state.fuel - dt * 0.45);
          }
        }
        v.speed *= 0.96;
        v.speed = THREE.MathUtils.clamp(v.speed, -10, v.specs.maxSpeed);

        if (Math.abs(v.speed) > 0.4) {
          v.heading += steer * 2.1 * dt * Math.sign(v.speed);
        }

        v.mesh.position.x = THREE.MathUtils.clamp(
          v.mesh.position.x + Math.sin(v.heading) * v.speed * dt,
          -1240,
          1190
        );
        v.mesh.position.z = THREE.MathUtils.clamp(
          v.mesh.position.z + Math.cos(v.heading) * v.speed * dt,
          -590,
          590
        );
        v.mesh.position.y = this.terrain.getHeightAt(v.mesh.position.x, v.mesh.position.z);
        v.mesh.rotation.y = v.heading;
        player.yaw = v.heading + Math.PI;
      } else if (v.isAI) {
        // NPC Highway Traffic routine
        v.mesh.position.x += v.dir * v.speed * dt;
        if (v.mesh.position.x > 1180) v.mesh.position.x = -1220;
        if (v.mesh.position.x < -1220) v.mesh.position.x = 1180;
        const laneOffset = v.dir > 0 ? 3.5 : -3.5;
        v.mesh.position.z = Math.sin(v.mesh.position.x * 0.003) * 25 + laneOffset;
        v.mesh.position.y = this.terrain.getHeightAt(v.mesh.position.x, v.mesh.position.z);
      }
    }
  }
}
