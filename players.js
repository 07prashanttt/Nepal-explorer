import * as THREE from 'three';

export class PlayerController {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;

    this.mesh = this.createCharacterMesh();
    // Spawn in Biratnagar (Morang District)
    this.mesh.position.set(760, this.terrain.getHeightAt(760, 220), 220);
    this.scene.add(this.mesh);

    this.velocity = new THREE.Vector3();
    this.yaw = Math.PI;
    this.pitch = 0.28;
    this.cameraDistance = 8.5;

    this.isGrounded = true;
    this.isRunning = false;
    this.walkPhase = 0;

    this.keys = {};
    this.joyInput = { x: 0, y: 0 };
    this.inVehicle = null;

    this.bindInputs();
  }

  createCharacterMesh() {
    const group = new THREE.Group();

    // Torso (Nepali Dhaka-inspired crimson & blue jacket)
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.0, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xdc143c, roughness: 0.6 })
    );
    torso.position.y = 1.35;
    torso.castShadow = true;
    group.add(torso);

    // Head + Dhaka Topi
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.48, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xd99b66 })
    );
    head.position.y = 2.15;
    head.castShadow = true;
    group.add(head);

    const topi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.3, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0x991b1b })
    );
    topi.position.y = 2.46;
    group.add(topi);

    // Limbs for walking/running animation
    const limbMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    this.leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.85, 0.28), limbMat);
    this.leftLeg.position.set(-0.2, 0.45, 0);
    this.leftLeg.castShadow = true;
    group.add(this.leftLeg);

    this.rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.85, 0.28), limbMat);
    this.rightLeg.position.set(0.2, 0.45, 0);
    this.rightLeg.castShadow = true;
    group.add(this.rightLeg);

    const armMat = new THREE.MeshStandardMaterial({ color: 0xd99b66 });
    this.leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.8, 0.22), armMat);
    this.leftArm.position.set(-0.52, 1.35, 0);
    group.add(this.leftArm);

    this.rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.8, 0.22), armMat);
    this.rightArm.position.set(0.52, 1.35, 0);
    group.add(this.rightArm);

    return group;
  }

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.isRunning = true;
      if (e.code === 'Space' && this.isGrounded && !this.inVehicle) {
        this.velocity.y = 7.8;
        this.isGrounded = false;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.isRunning = false;
    });

    // Mouse drag camera rotation on desktop
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const canvas = document.getElementById('game-canvas');
    canvas.addEventListener('mousedown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('mouseup', () => (dragging = false));
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      this.yaw -= (e.clientX - lastX) * 0.006;
      this.pitch = Math.max(0.08, Math.min(1.1, this.pitch + (e.clientY - lastY) * 0.005));
      lastX = e.clientX;
      lastY = e.clientY;
    });
  }

  jump() {
    if (this.isGrounded && !this.inVehicle) {
      this.velocity.y = 7.8;
      this.isGrounded = false;
    }
  }

  update(dt, camera, colliders) {
    // Arrow key camera rotation
    if (this.keys['ArrowLeft']) this.yaw += 1.8 * dt;
    if (this.keys['ArrowRight']) this.yaw -= 1.8 * dt;
    if (this.keys['ArrowUp']) this.pitch = Math.max(0.08, this.pitch - 1.2 * dt);
    if (this.keys['ArrowDown']) this.pitch = Math.min(1.1, this.pitch + 1.2 * dt);

    if (this.inVehicle) {
      this.mesh.visible = false;
      this.mesh.position.copy(this.inVehicle.mesh.position);
      this.updateCamera(camera, this.inVehicle.mesh.position, 11.5);
      return;
    }

    this.mesh.visible = true;

    // Combine Keyboard + Virtual Joystick
    let forward = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0) - this.joyInput.y;
    let strafe = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0) + this.joyInput.x;

    const mag = Math.hypot(forward, strafe);
    if (mag > 1) {
      forward /= mag;
      strafe /= mag;
    }

    const speed = this.isRunning ? 13.5 : 7.0;
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);

    const moveX = (-sinY * forward + cosY * strafe) * speed;
    const moveZ = (-cosY * forward - sinY * strafe) * speed;

    const nextX = THREE.MathUtils.clamp(this.mesh.position.x + moveX * dt, -1240, 1190);
    const nextZ = THREE.MathUtils.clamp(this.mesh.position.z + moveZ * dt, -590, 590);

    // Simple AABB building collision check
    let blocked = false;
    for (const box of colliders) {
      if (nextX > box.minX - 0.6 && nextX < box.maxX + 0.6 && nextZ > box.minZ - 0.6 && nextZ < box.maxZ + 0.6) {
        blocked = true;
        break;
      }
    }

    if (!blocked) {
      this.mesh.position.x = nextX;
      this.mesh.position.z = nextZ;
    }

    // Gravity & Ground follow
    const groundY = this.terrain.getHeightAt(this.mesh.position.x, this.mesh.position.z);
    this.velocity.y -= 20 * dt;
    this.mesh.position.y += this.velocity.y * dt;

    if (this.mesh.position.y <= groundY) {
      this.mesh.position.y = groundY;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    // Character Facing & Limb Swing Animation
    if (mag > 0.08) {
      const targetAngle = Math.atan2(moveX, moveZ);
      this.mesh.rotation.y = targetAngle;
      this.walkPhase += dt * (this.isRunning ? 14 : 9);
      const swing = Math.sin(this.walkPhase) * 0.65;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.8;
      this.rightArm.rotation.x = swing * 0.8;
    } else {
      this.leftLeg.rotation.x *= 0.85;
      this.rightLeg.rotation.x *= 0.85;
      this.leftArm.rotation.x *= 0.85;
      this.rightArm.rotation.x *= 0.85;
    }

    this.updateCamera(camera, this.mesh.position, this.cameraDistance);
  }

  updateCamera(camera, targetPos, dist) {
    const camX = targetPos.x + Math.sin(this.yaw) * Math.cos(this.pitch) * dist;
    const camY = targetPos.y + 2.2 + Math.sin(this.pitch) * dist;
    const camZ = targetPos.z + Math.cos(this.yaw) * Math.cos(this.pitch) * dist;

    camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.18);
    camera.lookAt(targetPos.x, targetPos.y + 1.6, targetPos.z);
  }
}
