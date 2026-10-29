/**
 * PokerMatchmakerUI.js
 * 
 * Interactive UI controller for the Poker Table Matchmaker & Buy-In Modal:
 * - Displays live bankroll (cash, animal trophies, total net worth).
 * - Automatic bankroll-based table matching (Rookie, Enforcer, Boss, Titan).
 * - Lock/unlock state based on player affordability.
 * - Dynamic buy-in cash slider.
 * - Animal trophy collateral pledging (+chip value).
 * - Empty bankroll alert popup.
 */

import { ANIMAL_TROPHIES, POKER_TABLE_TIERS, getRecommendedTableTier } from './pokerTablesConfig.js';
import { mobileViewport } from '../core/MobileViewport.js';

export class PokerMatchmakerUI {
  constructor() {
    this.modal = document.getElementById('poker-matchmaker-modal');
    this.emptyModal = document.getElementById('empty-bankroll-modal');
    this.closeBtn = document.getElementById('close-poker-match-btn');

    this.userCashText = document.getElementById('poker-user-cash');
    this.userNetWorthText = document.getElementById('poker-user-networth');
    this.trophyShelf = document.getElementById('poker-trophy-shelf');
    this.tablesGrid = document.getElementById('poker-tables-grid');

    this.cashSlider = document.getElementById('poker-cash-slider');
    this.cashValText = document.getElementById('poker-selected-cash-val');
    this.sliderMinText = document.getElementById('poker-slider-min');
    this.sliderMaxText = document.getElementById('poker-slider-max');

    this.pledgedValText = document.getElementById('poker-pledged-val');
    this.pledgeList = document.getElementById('poker-pledge-list');
    this.totalStartStackText = document.getElementById('poker-total-start-stack');
    this.enterTableBtn = document.getElementById('poker-enter-table-btn');

    this.emptyPlayBtn = document.getElementById('empty-bankroll-play-btn');
    this.emptyCloseBtn = document.getElementById('empty-bankroll-close-btn');

    this.bankrollManager = null;
    this.onEnterTableCallback = null;
    this.onGoRunCallback = null;

    this.selectedTier = POKER_TABLE_TIERS[0];
    this.selectedCash = 100;
    this.pledgedAnimals = {};

    this.initEvents();
  }

  initEvents() {
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }

    if (this.emptyCloseBtn) {
      this.emptyCloseBtn.addEventListener('click', () => this.hideEmptyBankrollAlert());
    }

    if (this.emptyPlayBtn) {
      this.emptyPlayBtn.addEventListener('click', () => {
        this.hideEmptyBankrollAlert();
        if (this.onGoRunCallback) this.onGoRunCallback();
      });
    }

    if (this.cashSlider) {
      this.cashSlider.addEventListener('input', (e) => {
        this.selectedCash = parseInt(e.target.value, 10) || 0;
        if (this.cashValText) this.cashValText.textContent = this.selectedCash;
        this.updateTotals();
      });
    }

    if (this.enterTableBtn) {
      this.enterTableBtn.addEventListener('click', () => {
        if (Date.now() - (this.openedAt || 0) < 250) return;
        if (!this.selectedTier || !this.onEnterTableCallback) return;
        const pledgedCopy = { ...this.pledgedAnimals };
        const cashBuyIn = this.selectedCash;
        this.close(true);
        this.onEnterTableCallback(this.selectedTier, cashBuyIn, pledgedCopy);
      });
    }

    // Quick return to lobby on 'Escape' key
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.modal && !this.modal.classList.contains('hidden')) {
          this.close();
        }
        if (this.emptyModal && !this.emptyModal.classList.contains('hidden')) {
          this.hideEmptyBankrollAlert();
        }
      }
    });
  }

  open(bankrollManager, onEnterTable, onGoRun) {
    this.bankrollManager = bankrollManager;
    this.onEnterTableCallback = onEnterTable;
    this.onGoRunCallback = onGoRun;

    const netWorth = bankrollManager.getTotalNetWorth();
    if (netWorth <= 0) {
      this.showEmptyBankrollAlert(onGoRun);
      return;
    }

    // Determine recommended table
    const recTier = getRecommendedTableTier(netWorth);
    this.selectedTier = recTier;

    // Reset pledged animals
    this.pledgedAnimals = {};

    this.renderBankroll();
    this.renderTables();
    this.setupWagerDrawer();

    if (this.modal) {
      this.openedAt = Date.now();
      this.modal.classList.remove('hidden');
      mobileViewport.setMode('poker-select');
    }
  }

  close(toTable = false) {
    if (Date.now() - (this.openedAt || 0) < 250) return;
    if (this.modal) {
      this.modal.classList.add('hidden');
    }
    if (!toTable) {
      mobileViewport.setMode('lobby');
    }
  }

  showEmptyBankrollAlert(onGoRun) {
    this.onGoRunCallback = onGoRun;
    if (this.emptyModal) {
      this.emptyModal.classList.remove('hidden');
    }
  }

  hideEmptyBankrollAlert() {
    if (this.emptyModal) {
      this.emptyModal.classList.add('hidden');
    }
  }

  renderBankroll() {
    if (!this.bankrollManager) return;
    const cash = this.bankrollManager.getCash();
    const netWorth = this.bankrollManager.getTotalNetWorth();
    const animals = this.bankrollManager.getAnimals();

    if (this.userCashText) this.userCashText.textContent = cash.toLocaleString();
    if (this.userNetWorthText) this.userNetWorthText.textContent = netWorth.toLocaleString();

    if (this.trophyShelf) {
      this.trophyShelf.innerHTML = '';
      for (const [key, meta] of Object.entries(ANIMAL_TROPHIES)) {
        const count = animals[key] || 0;
        const badge = document.createElement('div');
        badge.className = `trophy-badge ${count > 0 ? 'unlocked' : 'empty'}`;
        badge.title = `${meta.name} (Lvl ${meta.level}) — Chip Value: $${meta.chipValue}`;
        badge.innerHTML = `
          <span>${meta.icon}</span>
          <span class="trophy-count-tag">x${count}</span>
          <span class="trophy-val-tag">+$${meta.chipValue}</span>
        `;
        this.trophyShelf.appendChild(badge);
      }
    }
  }

  renderTables() {
    if (!this.tablesGrid || !this.bankrollManager) return;
    const netWorth = this.bankrollManager.getTotalNetWorth();
    const recTier = getRecommendedTableTier(netWorth);

    this.tablesGrid.innerHTML = '';

    POKER_TABLE_TIERS.forEach(tier => {
      const isAffordable = netWorth >= tier.minBankroll;
      const isRecommended = tier.id === recTier.id;
      const isSelected = tier.id === this.selectedTier.id;

      const card = document.createElement('div');
      card.className = `poker-table-card ${isSelected ? 'selected' : ''} ${!isAffordable ? 'locked' : ''}`;
      
      let recBadgeHtml = isRecommended ? `<span class="table-rec-badge">RECOMMENDED</span>` : '';
      let lockedHtml = !isAffordable ? `<div class="table-locked-msg">🔒 Requires $${tier.minBankroll.toLocaleString()} Net Worth</div>` : '';

      card.innerHTML = `
        <div class="table-card-top">
          <span class="table-icon">${tier.icon}</span>
          ${recBadgeHtml}
        </div>
        <div>
          <div class="table-name" style="color: ${tier.themeColor}">${tier.name}</div>
          <div class="table-sub">${tier.subtitle}</div>
        </div>
        <div class="table-stakes-info">
          <div class="stake-line">
            <span class="stake-label">Blinds:</span>
            <span class="stake-val">$${tier.smallBlind} / $${tier.bigBlind}</span>
          </div>
          <div class="stake-line">
            <span class="stake-label">Buy-in:</span>
            <span class="stake-val">$${tier.minBuyIn.toLocaleString()} - $${tier.maxBuyIn.toLocaleString()}</span>
          </div>
        </div>
        ${lockedHtml}
      `;

      if (isAffordable) {
        card.addEventListener('click', () => {
          if (Date.now() - (this.openedAt || 0) < 250) return;
          this.selectedTier = tier;
          this.renderTables();
          this.setupWagerDrawer();
        });
      }

      this.tablesGrid.appendChild(card);
    });
  }

  setupWagerDrawer() {
    if (!this.bankrollManager || !this.selectedTier) return;
    const playerCash = this.bankrollManager.getCash();
    const tier = this.selectedTier;

    // Constrain cash buy-in range
    const minVal = Math.min(playerCash, tier.minBuyIn);
    const maxVal = Math.min(playerCash, tier.maxBuyIn);
    const defaultVal = Math.min(playerCash, Math.max(minVal, tier.defaultBuyIn));

    this.selectedCash = defaultVal;

    if (this.cashSlider) {
      this.cashSlider.min = minVal;
      this.cashSlider.max = Math.max(minVal, maxVal);
      this.cashSlider.step = Math.max(5, Math.floor(tier.smallBlind));
      this.cashSlider.value = defaultVal;
      this.cashSlider.disabled = minVal >= maxVal;
    }

    if (this.sliderMinText) this.sliderMinText.textContent = `$${minVal}`;
    if (this.sliderMaxText) this.sliderMaxText.textContent = `$${maxVal}`;
    if (this.cashValText) this.cashValText.textContent = defaultVal;

    // Render pledge animals list
    this.renderPledgeList();
    this.updateTotals();
  }

  renderPledgeList() {
    if (!this.pledgeList || !this.bankrollManager) return;
    const animals = this.bankrollManager.getAnimals();
    this.pledgeList.innerHTML = '';

    let anyAnimalsAvailable = false;

    for (const [key, meta] of Object.entries(ANIMAL_TROPHIES)) {
      const owned = animals[key] || 0;
      if (owned > 0) {
        anyAnimalsAvailable = true;
        const pledged = this.pledgedAnimals[key] || 0;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pledge-chip-btn ${pledged > 0 ? 'pledged' : ''}`;
        btn.title = `Pledge ${meta.name} as a +$${meta.chipValue} poker chip`;
        btn.innerHTML = `
          <span>${meta.icon}</span>
          <span>${pledged}/${owned}</span>
          <span class="pledge-val">+$${meta.chipValue}</span>
        `;

        btn.addEventListener('click', () => {
          // Toggle or cycle pledge: 0 -> 1 -> ... -> owned -> 0
          if ((this.pledgedAnimals[key] || 0) < owned) {
            this.pledgedAnimals[key] = (this.pledgedAnimals[key] || 0) + 1;
          } else {
            this.pledgedAnimals[key] = 0;
          }
          this.renderPledgeList();
          this.updateTotals();
        });

        this.pledgeList.appendChild(btn);
      }
    }

    if (!anyAnimalsAvailable) {
      this.pledgeList.innerHTML = `<span style="font-size:0.72rem; color:#64748b; font-weight:700;">No boss animal trophies yet. Defeat level bosses to earn them!</span>`;
    }
  }

  updateTotals() {
    let pledgedTotal = 0;
    if (this.bankrollManager) {
      for (const [key, count] of Object.entries(this.pledgedAnimals)) {
        if (count > 0) {
          pledgedTotal += count * this.bankrollManager.getAnimalValue(key);
        }
      }
    }

    if (this.pledgedValText) this.pledgedValText.textContent = pledgedTotal.toLocaleString();

    const totalStack = this.selectedCash + pledgedTotal;
    if (this.totalStartStackText) this.totalStartStackText.textContent = totalStack.toLocaleString();

    if (this.enterTableBtn) {
      this.enterTableBtn.disabled = totalStack <= 0;
      this.enterTableBtn.innerHTML = `<span>ENTER TABLE ($${totalStack.toLocaleString()})</span><span class="btn-arrow">▶</span>`;
    }
  }
}
