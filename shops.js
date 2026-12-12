export class ShopSystem {
  constructor() {
    this.inventory = {
      'Masala Chiya': 1,
      'Jhol Momo': 0,
      'Thakali Khana': 0,
      'Chatpate & Panipuri': 0,
      'Jerry Swari': 0
    };

    this.catalogs = {
      shop: [
        { name: 'Masala Chiya', price: 30, energy: '+15 Stamina', desc: 'Hot spiced Terai milk tea.' },
        { name: 'Chatpate & Panipuri', price: 60, energy: '+25 Stamina', desc: 'Tangy puffed rice street snack.' },
        { name: 'Jerry Swari', price: 80, energy: '+30 Stamina', desc: 'Crispy sweet morning delicacy.' }
      ],
      restaurant: [
        { name: 'Jhol Momo', price: 150, energy: '+50 Stamina', desc: 'Steamed dumplings in sesame-tomato broth.' },
        { name: 'Thakali Khana', price: 320, energy: '+100 Full Energy', desc: 'Dal, bhat, tarkari, gundruk & ghee.' }
      ],
      haat: [
        { name: 'Fresh Terai Mango / Litchi', price: 90, energy: '+35 Stamina', desc: 'Farm-fresh seasonal fruit from Haat Bazaar.' },
        { name: 'Bamboo Handicraft', price: 250, energy: 'Souvenir', desc: 'Woven Mithila / Tharu basket.' }
      ]
    };
  }

  openInteraction(target, state, uiCallbacks) {
    const { type, title } = target;

    if (type === 'shop' || type === 'restaurant' || type === 'haat') {
      const items = this.catalogs[type] || this.catalogs.shop;
      let html = `<p style="margin-bottom:10px;">Welcome to <strong>${title}</strong>! Your Balance: <strong>NPR ${state.money}</strong></p>`;
      items.forEach((item, idx) => {
        html += `
          <div class="shop-item">
            <div>
              <strong>${item.name}</strong> <span style="color:#4ade80;">(${item.energy})</span><br/>
              <small style="color:#94a3b8;">${item.desc}</small>
            </div>
            <button class="action-btn primary" data-buy="${idx}">Buy NPR ${item.price}</button>
          </div>
        `;
      });

      uiCallbacks.showModal(title, html, [
        { label: 'Close', className: 'action-btn', onClick: () => uiCallbacks.closeModal() }
      ]);

      setTimeout(() => {
        document.querySelectorAll('[data-buy]').forEach((btn) => {
          btn.onclick = () => {
            const item = items[Number(btn.getAttribute('data-buy'))];
            if (state.money >= item.price) {
              state.money -= item.price;
              this.inventory[item.name] = (this.inventory[item.name] || 0) + 1;
              uiCallbacks.updateHUD();
              uiCallbacks.playSound('coin');
              this.openInteraction(target, state, uiCallbacks);
            } else {
              alert('Not enough NPR! Win runs in Cricket or explore cities to earn.');
            }
          };
        });
      }, 20);
    } else if (type === 'petrol') {
      uiCallbacks.showModal(
        title,
        `<p>Refuel your vehicle tank to 100% for <strong>NPR 200</strong>?</p>`,
        [
          {
            label: '⛽ Refuel (NPR 200)',
            className: 'action-btn primary',
            onClick: () => {
              if (state.money >= 200) {
                state.money -= 200;
                state.fuel = 100;
                uiCallbacks.updateHUD();
                uiCallbacks.playSound('coin');
                uiCallbacks.closeModal();
              }
            }
          },
          { label: 'Cancel', className: 'action-btn', onClick: () => uiCallbacks.closeModal() }
        ]
      );
    } else if (type === 'house') {
      uiCallbacks.showModal(
        title,
        `<p>Rest inside this Terai home to advance time by 6 hours and restore full stamina.</p>`,
        [
          {
            label: '🛏️ Rest (+6 Hours)',
            className: 'action-btn primary',
            onClick: () => {
              state.timeOfDay = (state.timeOfDay + 6) % 24;
              uiCallbacks.closeModal();
            }
          },
          { label: 'Leave', className: 'action-btn', onClick: () => uiCallbacks.closeModal() }
        ]
      );
    } else if (type === 'temple') {
      uiCallbacks.showModal(
        title,
        `<p>🔔 You ring the temple bell. Peace spreads across the Terai plains (+NPR 100 blessing bonus).</p>`,
        [
          {
            label: '🙏 Receive Blessing',
            className: 'action-btn primary',
            onClick: () => {
              state.money += 100;
              uiCallbacks.updateHUD();
              uiCallbacks.playSound('bell');
              uiCallbacks.closeModal();
            }
          }
        ]
      );
    } else if (type === 'school') {
      uiCallbacks.showModal(
        title,
        `<p>📚 Students are learning about Nepal's 7 Terai districts from Morang to Parsa and the Koshi & Bagmati river basins.</p>`,
        [{ label: 'Close', className: 'action-btn', onClick: () => uiCallbacks.closeModal() }]
      );
    }
  }
}
