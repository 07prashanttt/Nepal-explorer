import * as THREE from 'three';

export class CricketSystem {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;

    // Two playable cricket grounds: Biratnagar & Birgunj
    this.grounds = [
      { name: 'Biratnagar Shahid Rangashala Ground', x: 760, z: 145 },
      { name: 'Birgunj Narayani Cricket Ground', x: -1120, z: 190 }
    ];

    this.activeGround = null;
    this.runs = 0;
    this.wickets = 0;
    this.balls = 0;
    this.ballPosZ = -9;
    this.ballSpeed = 0;
    this.ballActive = false;

    this.buildCricketGrounds();
  }

  buildCricketGrounds() {
    this.grounds.forEach((g) => {
      const h = this.terrain.getHeightAt(g.x, g.z);
      const group = new THREE.Group();
      group.position.set(g.x, h + 0.08, g.z);

      // Green outfield oval
      const field = new THREE.Mesh(
        new THREE.CylinderGeometry(32, 32, 0.15, 28),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 })
      );
      group.add(field);

      // Clay pitch strip
      const pitch = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.22, 20),
        new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.9 })
      );
      group.add(pitch);

      // Stumps at both ends
      const stumpMat = new THREE.MeshStandardMaterial({ color: 0xfef08a });
      [-9, 9].forEach((sz) => {
        [-0.25, 0, 0.25].forEach((sx) => {
          const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), stumpMat);
          stump.position.set(sx, 0.5, sz);
          group.add(stump);
        });
      });

      // NPC Fielders & Spectators around boundary
      const fielderMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8 });
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const r = i < 5 ? 18 : 30.5;
        const npc = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.7, 0.5), fielderMat);
        npc.position.set(Math.cos(ang) * r, 0.9, Math.sin(ang) * r);
        group.add(npc);
      }

      // Red leather cricket ball
      if (!this.ballMesh) {
        this.ballMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 10, 10),
          new THREE.MeshStandardMaterial({ color: 0xdc2626 })
        );
        this.scene.add(this.ballMesh);
      }

      this.scene.add(group);
    });
  }

  findNearbyGround(pos) {
    for (const g of this.grounds) {
      if (Math.hypot(pos.x - g.x, pos.z - g.z) < 26) return g;
    }
    return null;
  }

  startMatch(ground) {
    this.activeGround = ground;
    this.bowlDelivery();
  }

  bowlDelivery() {
    if (!this.activeGround) return;
    this.ballPosZ = -9;
    this.ballSpeed = 14 + Math.random() * 6;
    this.ballActive = true;
    document.getElementById('cricket-status').textContent = '⚾ Bowler running in... Tap SWING when ball reaches crease!';
  }

  swingBat(state, updateHUD, playSound) {
    if (!this.activeGround) return;
    if (!this.ballActive) {
      this.bowlDelivery();
      return;
    }

    const timing = Math.abs(this.ballPosZ - 8.2);
    this.balls++;
    this.ballActive = false;

    let msg = '';
    if (timing < 1.1) {
      this.runs += 6;
      state.money += 60;
      msg = '🔥 MASSIVE SIX! (+6 Runs, +NPR 60)';
      playSound('hit');
    } else if (timing < 2.2) {
      this.runs += 4;
      state.money += 40;
      msg = '🏏 CRACKING FOUR! (+4 Runs, +NPR 40)';
      playSound('hit');
    } else if (timing < 3.6) {
      const r = Math.random() > 0.5 ? 2 : 1;
      this.runs += r;
      state.money += r * 10;
      msg = `🏃 Quick ${r} run(s) taken!`;
      playSound('hit');
    } else {
      this.wickets++;
      msg = '❌ BOWLED / CAUGHT! Next batter in.';
    }

    const overs = `${Math.floor(this.balls / 6)}.${this.balls % 6}`;
    document.getElementById('cricket-runs').textContent = `Runs: ${this.runs} / ${this.wickets} (${overs} Ov)`;
    document.getElementById('cricket-status').textContent = msg;
    updateHUD();
  }

  update(dt) {
    if (!this.activeGround || !this.ballActive) return;
    const h = this.terrain.getHeightAt(this.activeGround.x, this.activeGround.z);
    this.ballPosZ += this.ballSpeed * dt;
    const bounceY = Math.abs(Math.sin(this.ballPosZ * 0.55)) * 1.1 + 0.35;
    this.ballMesh.position.set(this.activeGround.x, h + bounceY, this.activeGround.z + this.ballPosZ);

    if (this.ballPosZ > 11.5) {
      this.ballActive = false;
      this.balls++;
      const overs = `${Math.floor(this.balls / 6)}.${this.balls % 6}`;
      document.getElementById('cricket-runs').textContent = `Runs: ${this.runs} / ${this.wickets} (${overs} Ov)`;
      document.getElementById('cricket-status').textContent = 'Dot ball! Tap BOWL for next delivery.';
    }
  }
}
