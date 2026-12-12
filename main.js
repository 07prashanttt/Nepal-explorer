import * as THREE from 'three';
import { WorldManager } from './world.js';
import { PlayerController } from './player.js';
import { ShopSystem } from './shops.js';
import { AudioSystem } from './audio.js';
import { MapSystem } from './map.js';

class NepalExplorerGame {
  constructor() {
    this.state = {
      money: 2500,
      fuel: 100,
      timeOfDay: 8.5,
      weather: 'Clear',
      graphics: 'Medium',
      viewChunks: 3
    };

    this.initRenderer();
    this.audio = new AudioSystem();
    this.shops = new ShopSystem();

    this.world = new WorldManager(this.scene);
    this.player = new PlayerController(this.scene, this.world.terrain);
    this.world.terrain.updateChunks(this.player.mesh.position, this.state.viewChunks);

    this.mapSystem = new MapSystem((destination) => this.fastTravelTo(destination));

    this.clock = new THREE.Clock();
    this.fpsFrames = 0;
    this.fpsLast = performance.now();

    this.bindUI();
    this.bindMobileControls();
    this.finishLoading();
    this.animate();
  }

  initRenderer() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 420);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  finishLoading() {
    const fill = document.getElementById('loading-fill');
    const status = document.getElementById('loading-status');
    fill.style.width = '100%';
    status.textContent = 'Ready! Welcome to Biratnagar, Morang 🇳🇵';
    setTimeout(() => {
      document.getElementById('loading-screen').classList.add('hidden');
    }, 550);
  }

  fastTravelTo(dest) {
    if (this.player.inVehicle) this.exitVehicle();
    const y = this.world.terrain.getHeightAt(dest.x, dest.z + 10);
    this.player.mesh.position.set(dest.x, y, dest.z + 10);
    this.world.terrain.updateChunks(this.player.mesh.position, this.state.viewChunks);
    document.getElementById('worldmap-overlay').classList.add('hidden');
    this.audio.playEffect('horn');
  }

  showModal(title, bodyHtml, actions = []) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    const actBox = document.getElementById('modal-actions');
    actBox.innerHTML = '';
    actions.forEach((a) => {
      const btn = document.createElement('button');
      btn.className = a.className || 'action-btn';
      btn.textContent = a.label;
      btn.onclick = a.onClick;
      actBox.appendChild(btn);
    });
    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
  }

  handleInteract() {
    this.audio.init();
    if (this.player.inVehicle) {
      this.exitVehicle();
      return;
    }

    const pos = this.player.mesh.position;

    // 1. Check Cricket Ground
    const ground = this.world.cricket.findNearbyGround(pos);
    if (ground) {
      document.getElementById('cricket-hud').classList.remove('hidden');
      this.world.cricket.startMatch(ground);
      return;
    }

    // 2. Check Vehicle Entry
    const vehicle = this.world.vehicles.findNearestVehicle(pos);
    if (vehicle) {
      this.player.inVehicle = vehicle;
      document.getElementById('foot-buttons').classList.add('hidden');
      document.getElementById('vehicle-buttons').classList.remove('hidden');
      this.audio.playEffect('horn');
      return;
    }

    // 3. Check NPC Conversation
    const npc = this.world.npcs.findNearestNPC(pos);
    if (npc) {
      const line = npc.lines[Math.floor(Math.random() * npc.lines.length)];
      this.showModal(
        npc.name,
        `<p><strong>Daily Routine:</strong> ${npc.routine}</p><p style="margin-top:8px;">"${line}"</p>`,
        [{ label: 'Namaste 🙏', className: 'action-btn primary', onClick: () => this.closeModal() }]
      );
      return;
    }

    // 4. Check Shop / House / Temple / Petrol Pump / Haat Bazaar
    const building = this.world.findNearestBuildingInteractable(pos);
    if (building) {
      this.shops.openInteraction(building, this.state, {
        showModal: (t, b, a) => this.showModal(t, b, a),
        closeModal: () => this.closeModal(),
        updateHUD: () => this.updateHUD(),
        playSound: (s) => this.audio.playEffect(s)
      });
    }
  }

  exitVehicle() {
    if (!this.player.inVehicle) return;
    const v = this.player.inVehicle;
    this.player.inVehicle = null;
    this.player.mesh.position.set(v.mesh.position.x + 2.6, v.mesh.position.y, v.mesh.position.z);
    document.getElementById('vehicle-buttons').classList.add('hidden');
    document.getElementById('foot-buttons').classList.remove('hidden');
  }

  cycleGraphics() {
    const modes = ['Low', 'Medium', 'High'];
    const next = modes[(modes.indexOf(this.state.graphics) + 1) % modes.length];
    this.state.graphics = next;

    if (next === 'Low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.state.viewChunks = 2;
    } else if (next === 'Medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.state.viewChunks = 3;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.state.viewChunks = 4;
    }
    document.getElementById('btn-graphics').textContent = `⚙️ ${next}`;
  }

  bindUI() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyE') this.handleInteract();
      if (e.code === 'KeyM') this.toggleWorldMap();
    });

    document.getElementById('modal-close').onclick = () => this.closeModal();
    document.getElementById('btn-map').onclick = () => this.toggleWorldMap();
    document.getElementById('worldmap-close').onclick = () =>
      document.getElementById('worldmap-overlay').classList.add('hidden');

    document.getElementById('btn-weather').onclick = () => {
      this.world.weather.cycleWeather(this.state);
      this.updateHUD();
    };

    document.getElementById('btn-audio').onclick = (e) => {
      const on = this.audio.toggle();
      e.target.textContent = on ? '🔊 Sound' : '🔇 Muted';
    };

    document.getElementById('btn-graphics').onclick = () => this.cycleGraphics();

    document.getElementById('btn-fullscreen').onclick = () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    };

    // Cricket Controls
    document.getElementById('btn-cricket-swing').onclick = () =>
      this.world.cricket.swingBat(this.state, () => this.updateHUD(), (s) => this.audio.playEffect(s));
    document.getElementById('btn-cricket-bowl').onclick = () => this.world.cricket.bowlDelivery();
    document.getElementById('btn-cricket-exit').onclick = () => {
      this.world.cricket.activeGround = null;
      document.getElementById('cricket-hud').classList.add('hidden');
    };
  }

  toggleWorldMap() {
    const overlay = document.getElementById('worldmap-overlay');
    overlay.classList.toggle('hidden');
    if (!overlay.classList.contains('hidden')) {
      this.mapSystem.renderWorldMap(this.player.mesh.position);
    }
  }

  bindMobileControls() {
    // Virtual Joystick
    const zone = document.getElementById('joystick-zone');
    const stick = document.getElementById('joystick-stick');
    let activeTouchId = null;

    zone.addEventListener('touchstart', (e) => {
      this.audio.init();
      const t = e.changedTouches[0];
      activeTouchId = t.identifier;
    });

    zone.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== activeTouchId) continue;
        const rect = zone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = 42;
        let dx = t.clientX - cx;
        let dy = t.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        stick.style.transform = `translate(${dx}px, ${dy}px)`;
        this.player.joyInput.x = dx / maxR;
        this.player.joyInput.y = dy / maxR;
      }
    });

    const resetJoy = () => {
      activeTouchId = null;
      stick.style.transform = 'translate(0px, 0px)';
      this.player.joyInput.x = 0;
      this.player.joyInput.y = 0;
    };
    zone.addEventListener('touchend', resetJoy);
    zone.addEventListener('touchcancel', resetJoy);

    // Right Touch Camera Rotation
    const camZone = document.getElementById('camera-touch-zone');
    let camTouchId = null;
    let lastCX = 0;
    let lastCY = 0;
    camZone.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      camTouchId = t.identifier;
      lastCX = t.clientX;
      lastCY = t.clientY;
    });
    camZone.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== camTouchId) continue;
        this.player.yaw -= (t.clientX - lastCX) * 0.008;
        this.player.pitch = Math.max(0.08, Math.min(1.1, this.player.pitch + (t.clientY - lastCY) * 0.006));
        lastCX = t.clientX;
        lastCY = t.clientY;
      }
    });
    camZone.addEventListener('touchend', () => (camTouchId = null));

    // Touch Action Buttons
    document.getElementById('btn-interact').onclick = () => this.handleInteract();
    document.getElementById('btn-jump').onclick = () => this.player.jump();
    const runBtn = document.getElementById('btn-run');
    runBtn.addEventListener('touchstart', () => (this.player.isRunning = true));
    runBtn.addEventListener('touchend', () => (this.player.isRunning = false));
    runBtn.onclick = () => (this.player.isRunning = !this.player.isRunning);

    // Vehicle Touch Buttons
    document.getElementById('btn-exit-vehicle').onclick = () => this.exitVehicle();
    document.getElementById('btn-horn').onclick = () => this.audio.playEffect('horn');
    const gasBtn = document.getElementById('btn-gas');
    const brakeBtn = document.getElementById('btn-brake');
    gasBtn.addEventListener('touchstart', () => (this.world.vehicles.touchControls.gas = true));
    gasBtn.addEventListener('touchend', () => (this.world.vehicles.touchControls.gas = false));
    brakeBtn.addEventListener('touchstart', () => (this.world.vehicles.touchControls.brake = true));
    brakeBtn.addEventListener('touchend', () => (this.world.vehicles.touchControls.brake = false));
  }

  updateContextPrompts() {
    const banner = document.getElementById('prompt-banner');
    const text = document.getElementById('prompt-text');
    const pos = this.player.mesh.position;

    if (this.player.inVehicle) {
      banner.classList.remove('hidden');
      text.textContent = `Driving ${this.player.inVehicle.type.toUpperCase()} • Fuel: ${Math.round(this.state.fuel)}% • [E] / EXIT`;
      return;
    }

    const ground = this.world.cricket.findNearbyGround(pos);
    if (ground) {
      banner.classList.remove('hidden');
      text.textContent = `🏏 [E] or USE to Play Cricket at ${ground.name}`;
      return;
    }

    const veh = this.world.vehicles.findNearestVehicle(pos);
    if (veh) {
      banner.classList.remove('hidden');
      text.textContent = `🚗 [E] or USE to Drive ${veh.type.toUpperCase()}`;
      return;
    }

    const npc = this.world.npcs.findNearestNPC(pos);
    if (npc) {
      banner.classList.remove('hidden');
      text.textContent = `💬 [E] or USE to Talk to ${npc.name}`;
      return;
    }

    const bld = this.world.findNearestBuildingInteractable(pos);
    if (bld) {
      banner.classList.remove('hidden');
      text.textContent = `🏠 [E] or USE to Enter ${bld.title}`;
      return;
    }

    banner.classList.add('hidden');
  }

  updateHUD() {
    const pos = this.player.mesh.position;
    const loc = this.world.terrain.getLocationInfo(pos.x, pos.z);
    document.getElementById('district-name').textContent = `${loc.district} District`;
    document.getElementById('city-name').textContent = loc.city;
    document.getElementById('coords-display').textContent = `X: ${Math.round(pos.x)}m | Z: ${Math.round(pos.z)}m`;

    const hrs = Math.floor(this.state.timeOfDay).toString().padStart(2, '0');
    const mins = Math.floor((this.state.timeOfDay % 1) * 60)
      .toString()
      .padStart(2, '0');
    const icon = this.state.timeOfDay >= 6 && this.state.timeOfDay <= 18 ? '☀️' : '🌙';
    document.getElementById('time-display').textContent = `${icon} ${hrs}:${mins}`;
    document.getElementById('weather-display').textContent = this.state.weather;
    document.getElementById('money-display').textContent = `NPR ${this.state.money}`;
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.player.update(dt, this.camera, this.world.buildings.colliders);
    this.world.update(dt, elapsed, this.player, this.state, this.state.viewChunks);
    this.audio.updateAmbient(dt, this.state.weather);

    this.updateContextPrompts();
    this.updateHUD();
    this.mapSystem.updateMinimap(this.player.mesh.position, this.player.yaw);

    // FPS Counter
    this.fpsFrames++;
    const now = performance.now();
    if (now - this.fpsLast >= 1000) {
      document.getElementById('fps-display').textContent = `${this.fpsFrames} FPS`;
      this.fpsFrames = 0;
      this.fpsLast = now;
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new NepalExplorerGame();
});
