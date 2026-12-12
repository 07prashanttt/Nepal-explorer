import { TerrainSystem } from './terrain.js';
import { BuildingSystem } from './buildings.js';
import { NPCSystem } from './npc.js';
import { VehicleSystem } from './vehicles.js';
import { AnimalSystem } from './animals.js';
import { CricketSystem } from './cricket.js';
import { WeatherSystem } from './weather.js';

export class WorldManager {
  constructor(scene) {
    this.scene = scene;
    this.terrain = new TerrainSystem(scene);
    this.buildings = new BuildingSystem(scene, this.terrain);
    this.npcs = new NPCSystem(scene, this.terrain);
    this.vehicles = new VehicleSystem(scene, this.terrain);
    this.animals = new AnimalSystem(scene, this.terrain);
    this.cricket = new CricketSystem(scene, this.terrain);
    this.weather = new WeatherSystem(scene);
  }

  findNearestBuildingInteractable(pos) {
    let best = null;
    let bestD = Infinity;
    for (const item of this.buildings.interactables) {
      const d = Math.hypot(pos.x - item.x, pos.z - item.z);
      if (d < item.radius && d < bestD) {
        bestD = d;
        best = item;
      }
    }
    return best;
  }

  update(dt, elapsed, player, state, viewChunks) {
    this.terrain.updateChunks(player.mesh.position, viewChunks);
    this.weather.update(dt, player.mesh.position, state);
    this.vehicles.update(dt, player, state);
    this.npcs.update(dt, player.mesh.position, elapsed);
    this.animals.update(player.mesh.position, elapsed);
    this.cricket.update(dt);
  }
}
