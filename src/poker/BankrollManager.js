/**
 * BankrollManager.js
 * 
 * Central manager for persistent player finances, combining:
 * 1. Liquid Cash ($) collected from runner chips and stage rewards (1:1 with poker chips).
 * 2. Animal Trophy Collection earned by taking down Level 1-6 bosses.
 * 3. Collateral pledging & session debt settlement for poker games.
 */

import { ANIMAL_TROPHIES, POKER_TABLE_TIERS, getRecommendedTableTier } from './pokerTablesConfig.js';

const STORAGE_KEY_BANKROLL = 'gta_player_bankroll';
const STORAGE_KEY_ANIMALS = 'gta_animal_collection';

export class BankrollManager {
  constructor() {
    this.cash = this.loadCash();
    this.animals = this.loadAnimals();
  }

  // ── CASH MANAGEMENT ──

  loadCash() {
    if (typeof localStorage === 'undefined') return 150;
    try {
      const stored = localStorage.getItem(STORAGE_KEY_BANKROLL);
      if (stored !== null) {
        const val = parseInt(stored, 10);
        return isNaN(val) ? 150 : Math.max(0, val);
      }
    } catch (e) {
      console.warn('BankrollManager: Failed to read cash from localStorage', e);
    }
    // Default starter bankroll for new players
    return 150;
  }

  saveCash() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY_BANKROLL, Math.max(0, Math.floor(this.cash)).toString());
    } catch (e) {
      console.warn('BankrollManager: Failed to save cash', e);
    }
  }

  getCash() {
    return this.cash;
  }

  setCash(amount) {
    this.cash = Math.max(0, Math.floor(amount || 0));
    this.saveCash();
    return this.cash;
  }

  addCash(amount) {
    if (amount <= 0) return this.cash;
    this.cash += Math.floor(amount);
    this.saveCash();
    return this.cash;
  }

  deductCash(amount) {
    const deduct = Math.min(this.cash, Math.floor(amount || 0));
    this.cash = Math.max(0, this.cash - deduct);
    this.saveCash();
    return deduct;
  }

  // ── ANIMAL TROPHY COLLECTION ──

  loadAnimals() {
    const defaultCollection = {
      monkey: 1,
      kangaroos: 1,
      gorilla: 0,
      zebra: 0,
      hyena: 0,
      giraffe: 0
    };

    if (typeof localStorage === 'undefined') return defaultCollection;
    try {
      const stored = localStorage.getItem(STORAGE_KEY_ANIMALS);
      if (stored) {
        const parsed = JSON.parse(stored);
        const combined = { ...defaultCollection, ...parsed };
        const total = Object.values(combined).reduce((s, v) => s + v, 0);
        if (total === 0) {
          combined.monkey = 1;
          combined.kangaroos = 1;
        }
        return combined;
      }
    } catch (e) {
      console.warn('BankrollManager: Failed to read animal collection', e);
    }
    return defaultCollection;
  }

  saveAnimals() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY_ANIMALS, JSON.stringify(this.animals));
    } catch (e) {
      console.warn('BankrollManager: Failed to save animal collection', e);
    }
  }

  getAnimals() {
    return { ...this.animals };
  }

  getAnimalCount(animalKey) {
    return this.animals[animalKey] || 0;
  }

  addAnimal(animalKey, count = 1) {
    if (!this.animals.hasOwnProperty(animalKey)) {
      this.animals[animalKey] = 0;
    }
    this.animals[animalKey] += Math.max(1, count);
    this.saveAnimals();
    return this.animals[animalKey];
  }

  removeAnimal(animalKey, count = 1) {
    if (!this.animals[animalKey]) return 0;
    const toRemove = Math.min(this.animals[animalKey], Math.max(1, count));
    this.animals[animalKey] -= toRemove;
    this.saveAnimals();
    return toRemove;
  }

  getAnimalValue(animalKey) {
    const meta = ANIMAL_TROPHIES[animalKey];
    return meta ? meta.chipValue : 0;
  }

  getTotalAnimalValue() {
    let total = 0;
    for (const [key, count] of Object.entries(this.animals)) {
      total += count * this.getAnimalValue(key);
    }
    return total;
  }

  getTotalNetWorth() {
    return this.cash + this.getTotalAnimalValue();
  }

  getRecommendedTable() {
    return getRecommendedTableTier(this.getTotalNetWorth());
  }

  // ── POKER SESSION SETTLEMENT ──

  /**
   * Settles a poker table cash-out.
   * @param {number} cashBuyIn - Cash spent at buy-in
   * @param {Object} pledgedAnimals - Map of pledged animals { animalKey: count }
   * @param {number} finalChips - Player's ending chip stack on table
   * @returns {Object} Settlement breakdown
   */
  settlePokerSession(cashBuyIn, pledgedAnimals = {}, finalChips = 0) {
    let pledgedValue = 0;
    const pledgedList = [];

    for (const [key, count] of Object.entries(pledgedAnimals)) {
      if (count > 0) {
        const val = this.getAnimalValue(key);
        pledgedValue += count * val;
        for (let i = 0; i < count; i++) {
          pledgedList.push({ key, val, meta: ANIMAL_TROPHIES[key] });
        }
      }
    }

    const totalBuyIn = cashBuyIn + pledgedValue;
    const profit = finalChips - totalBuyIn;
    const lostAnimals = [];
    const returnedAnimals = { ...pledgedAnimals };

    if (profit >= 0) {
      // 🏆 Player broke even or profited!
      // Add cash profit directly to bankroll (cashBuyIn is returned naturally)
      this.addCash(profit);
      return {
        profit,
        cashDelta: profit,
        newCash: this.cash,
        lostAnimals: [],
        returnedAnimals,
        status: profit > 0 ? 'win' : 'even'
      };
    }

    // 💸 Player lost chips!
    const totalLoss = Math.abs(profit);

    // Cash absorbs loss first
    const cashLoss = Math.min(cashBuyIn, totalLoss);
    let remainingLoss = totalLoss - cashLoss;

    // Remaining chips returned to player's liquid cash:
    // Starting cash was already deducted upon entering, so return what survived
    const cashRefund = Math.max(0, cashBuyIn - cashLoss);
    if (cashRefund > 0) {
      this.addCash(cashRefund);
    }

    // If loss exceeds cash buy-in, pledged animal trophies are burned from collection!
    if (remainingLoss > 0 && pledgedList.length > 0) {
      // Sort pledged animals lowest value first to absorb debt incrementally
      pledgedList.sort((a, b) => a.val - b.val);

      for (const item of pledgedList) {
        if (remainingLoss <= 0) break;
        // Burn this animal from collection
        this.removeAnimal(item.key, 1);
        lostAnimals.push(item);
        if (returnedAnimals[item.key] > 0) {
          returnedAnimals[item.key]--;
        }
        remainingLoss -= item.val;
      }
    }

    return {
      profit,
      cashDelta: -cashLoss,
      newCash: this.cash,
      lostAnimals,
      returnedAnimals,
      status: 'loss'
    };
  }
}
