import * as THREE from 'three';

export class WeatherSystem {
  constructor(scene) {
    this.scene = scene;
    this.weatherStates = ['Clear', 'Monsoon Rain', 'Terai Mist / Fog'];
    this.weatherIndex = 0;

    // Directional Sun / Moon Light
    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    this.sunLight.position.set(80, 140, 60);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const d = 110;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x365314, 0.75);
    this.scene.add(this.hemiLight);

    this.scene.fog = new THREE.FogExp2(0x93c5fd, 0.0022);
    this.createRainParticles();
  }

  createRainParticles() {
    const count = 1400;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 40;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.28,
      transparent: true,
      opacity: 0.75
    });
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  cycleWeather(state) {
    this.weatherIndex = (this.weatherIndex + 1) % this.weatherStates.length;
    state.weather = this.weatherStates[this.weatherIndex];
    // Also advance clock slightly on sky button press for easy testing
    state.timeOfDay = (state.timeOfDay + 4) % 24;
  }

  update(dt, playerPos, state) {
    // Dynamic day/night progression (1 game hour = 30 real seconds)
    state.timeOfDay = (state.timeOfDay + dt * (1 / 30)) % 24;
    const hour = state.timeOfDay;
    const isNight = hour < 5.5 || hour > 18.8;
    const isSunset = (hour >= 17 && hour <= 18.8) || (hour >= 5.5 && hour <= 7);

    // Sun angle
    const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
    this.sunLight.position.set(
      playerPos.x + Math.cos(sunAngle) * 110,
      Math.max(15, Math.sin(sunAngle) * 130),
      playerPos.z + 50
    );
    this.sunLight.target.position.copy(playerPos);
    this.sunLight.target.updateMatrixWorld();

    // Sky & Fog colors
    const skyColor = new THREE.Color();
    if (state.weather === 'Monsoon Rain') {
      skyColor.setHex(isNight ? 0x0b1324 : 0x475569);
      this.scene.fog.density = 0.0065;
      this.sunLight.intensity = isNight ? 0.3 : 0.7;
      this.rainPoints.visible = true;
    } else if (state.weather === 'Terai Mist / Fog') {
      skyColor.setHex(isNight ? 0x111827 : 0xcbd5e1);
      this.scene.fog.density = 0.0095;
      this.sunLight.intensity = isNight ? 0.35 : 0.85;
      this.rainPoints.visible = false;
    } else {
      if (isNight) skyColor.setHex(0x091124);
      else if (isSunset) skyColor.setHex(0xf97316);
      else skyColor.setHex(0x38bdf8);

      this.scene.fog.density = 0.0022;
      this.sunLight.intensity = isNight ? 0.35 : 1.55;
      this.rainPoints.visible = false;
    }

    this.scene.background = skyColor;
    this.scene.fog.color.copy(skyColor);

    // Animate falling rain around player
    if (this.rainPoints.visible) {
      this.rainPoints.position.set(playerPos.x, 0, playerPos.z);
      const pos = this.rainPoints.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - 34 * dt;
        if (y < 0) y = 40;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  }
}
