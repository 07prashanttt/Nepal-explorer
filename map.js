import { DISTRICTS, CITIES } from './terrain.js';

export class MapSystem {
  constructor(onFastTravel) {
    this.onFastTravel = onFastTravel;
    this.miniCanvas = document.getElementById('minimap-canvas');
    this.miniCtx = this.miniCanvas.getContext('2d');

    this.worldCanvas = document.getElementById('worldmap-canvas');
    this.worldCtx = this.worldCanvas.getContext('2d');

    this.populateCityButtons();
    this.bindMapClicks();
  }

  populateCityButtons() {
    const container = document.getElementById('city-quick-list');
    CITIES.forEach((c) => {
      const btn = document.createElement('button');
      btn.className = 'city-chip';
      btn.textContent = `${c.name} (${c.district})`;
      btn.onclick = () => this.onFastTravel(c);
      container.appendChild(btn);
    });
  }

  bindMapClicks() {
    this.worldCanvas.addEventListener('click', (e) => {
      const rect = this.worldCanvas.getBoundingClientRect();
      const scaleX = this.worldCanvas.width / rect.width;
      const scaleY = this.worldCanvas.height / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;

      // Convert map click to world coordinates (world X: -1300..1200, Z: -600..600)
      const wx = ((cx / this.worldCanvas.width) * 2500) - 1300;
      const wz = ((cy / this.worldCanvas.height) * 1200) - 600;

      // Snap to city if clicked near one
      let chosen = { name: 'GPS Waypoint', district: 'Terai', x: Math.round(wx), z: Math.round(wz) };
      for (const c of CITIES) {
        if (Math.hypot(c.x - wx, c.z - wz) < 85) {
          chosen = c;
          break;
        }
      }
      this.onFastTravel(chosen);
    });
  }

  updateMinimap(playerPos, yaw) {
    const ctx = this.miniCtx;
    const w = this.miniCanvas.width;
    const h = this.miniCanvas.height;

    ctx.fillStyle = '#0f291e';
    ctx.fillRect(0, 0, w, h);

    // Draw East-West Highway relative to player
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const roadY = h / 2 + (0 - playerPos.z) * 0.25;
    ctx.moveTo(0, roadY);
    ctx.lineTo(w, roadY);
    ctx.stroke();

    // Draw nearby cities
    CITIES.forEach((c) => {
      const dx = (c.x - playerPos.x) * 0.25 + w / 2;
      const dz = (c.z - playerPos.z) * 0.25 + h / 2;
      if (dx > 0 && dx < w && dz > 0 && dz < h) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(dx, dz, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Player arrow in center
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-yaw);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderWorldMap(playerPos) {
    const ctx = this.worldCtx;
    const W = this.worldCanvas.width;
    const H = this.worldCanvas.height;

    ctx.clearRect(0, 0, W, H);

    // Draw 7 District Bands (Parsa -> Morang from West to East)
    DISTRICTS.forEach((d) => {
      const x1 = ((d.minX + 1300) / 2500) * W;
      const x2 = ((d.maxX + 1300) / 2500) * W;
      ctx.fillStyle = d.color + '44';
      ctx.fillRect(x1, 0, x2 - x1, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.strokeRect(x1, 0, x2 - x1, H);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(d.name.toUpperCase(), x1 + 8, 22);
    });

    // Rivers (Koshi & Bagmati)
    [60, -780].forEach((rx) => {
      const mx = ((rx + 1300) / 2500) * W;
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(mx, 0);
      ctx.lineTo(mx, H);
      ctx.stroke();
    });

    // Mahendra Highway
    const hy = ((0 + 600) / 1200) * H;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(W, hy);
    ctx.stroke();

    // 11 Cities
    CITIES.forEach((c) => {
      const cx = ((c.x + 1300) / 2500) * W;
      const cy = ((c.z + 600) / 1200) * H;

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(c.name, cx + 8, cy + 4);
    });

    // Player marker
    const px = ((playerPos.x + 1300) / 2500) * W;
    const py = ((playerPos.z + 600) / 1200) * H;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
