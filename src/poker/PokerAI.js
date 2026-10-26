// ============================================================================
// POKER AI — Decision Engine with Israeli Mafia Personalities
// Each opponent has distinct play style, bluffing patterns, and tells
// ============================================================================

import { getHandStrength, getPreflopStrength } from './PokerHandEval.js';

const PERSONALITIES = {
  // 😤 DUDU — Hot-headed ערס. Bets big, raises often, semi-bluffs frequently.
  aggressive: {
    name: 'aggressive',
    displayName: 'DUDU',
    bluffFrequency: 0.25,
    raiseFrequency: 0.50,
    foldThreshold: 0.15,
    raiseSizing: [0.6, 1.4],
    callThreshold: 0.22,
    allInThreshold: 0.82,
    tiltFactor: 0.12,
    minThinkMs: 600,
    maxThinkMs: 1400,
  },

  // 🕶️ ALON — Silent boss. Plays premium hands only, folds everything else.
  tight: {
    name: 'tight',
    displayName: 'ALON',
    bluffFrequency: 0.07,
    raiseFrequency: 0.30,
    foldThreshold: 0.38,
    raiseSizing: [0.5, 0.85],
    callThreshold: 0.40,
    allInThreshold: 0.90,
    tiltFactor: 0.02,
    minThinkMs: 1400,
    maxThinkMs: 3000,
  },

  // 😈 KOBI — Unhinged wild card. Erratic, big bluffs, unpredictable.
  unpredictable: {
    name: 'unpredictable',
    displayName: 'KOBI',
    bluffFrequency: 0.35,
    raiseFrequency: 0.40,
    foldThreshold: 0.10,
    raiseSizing: [0.3, 2.5],
    callThreshold: 0.14,
    allInThreshold: 0.60,
    tiltFactor: 0.18,
    minThinkMs: 300,
    maxThinkMs: 1800,
  }
};

export class PokerAI {

  /**
   * Make a decision for an AI player.
   * @param {Object} player - { hand, chips, bet, personality, ... }
   * @param {Object} gameState - { communityCards, pot, currentBet, bigBlind, phase }
   * @returns {{ action: string, amount: number }}
   */
  static decide(player, gameState) {
    const p = PERSONALITIES[player.personality] || PERSONALITIES.aggressive;
    const { communityCards, pot, currentBet, bigBlind } = gameState;

    const callAmount = Math.max(0, currentBet - player.bet);
    const canCheck = callAmount === 0;

    // Evaluate hand strength
    let strength;
    if (!communityCards || communityCards.length === 0) {
      strength = getPreflopStrength(player.hand);
    } else {
      strength = getHandStrength(player.hand, communityCards);
    }

    // Add personality noise
    const noise = (Math.random() - 0.5) * 0.15;
    const effective = Math.min(1, Math.max(0, strength + noise));

    // Pot odds: what fraction of new pot is the call
    const potOdds = (pot + callAmount) > 0 ? callAmount / (pot + callAmount) : 0;

    // ── Bluff Check ──
    const shouldBluff =
      effective < 0.35 &&
      Math.random() < p.bluffFrequency &&
      pot > bigBlind;

    if (shouldBluff) {
      const sizing = p.raiseSizing[0] + Math.random() * (p.raiseSizing[1] - p.raiseSizing[0]);
      let raiseAmt = Math.max(bigBlind * 2, Math.floor(pot * sizing));
      raiseAmt = Math.min(raiseAmt, player.chips);
      if (raiseAmt <= callAmount) {
        // Can't raise enough, just call or fold
        if (canCheck) return { action: 'check', amount: 0 };
        return callAmount <= player.chips * 0.15
          ? { action: 'call', amount: Math.min(callAmount, player.chips) }
          : { action: 'fold', amount: 0 };
      }
      return { action: 'raise', amount: raiseAmt };
    }

    // ── Monster Hand — All-in or big raise ──
    if (effective >= p.allInThreshold) {
      if (player.chips <= callAmount) {
        return { action: 'call', amount: player.chips };
      }
      if (Math.random() < 0.35) {
        return { action: 'raise', amount: player.chips };
      }
      const bigRaise = Math.floor(pot * 1.5 + bigBlind * 3);
      return { action: 'raise', amount: Math.min(bigRaise, player.chips) };
    }

    // ── Strong Hand — Raise for value ──
    if (effective >= p.callThreshold + 0.15 && Math.random() < p.raiseFrequency) {
      const sizing = p.raiseSizing[0] + Math.random() * (p.raiseSizing[1] - p.raiseSizing[0]);
      let raiseAmt = Math.max(bigBlind * 2, Math.floor(pot * sizing));
      raiseAmt = Math.min(raiseAmt, player.chips);
      if (raiseAmt > callAmount) {
        return { action: 'raise', amount: raiseAmt };
      }
    }

    // ── Playable Hand — Call ──
    if (effective >= p.callThreshold || effective > potOdds * 1.2) {
      if (canCheck) return { action: 'check', amount: 0 };
      if (callAmount <= player.chips) {
        return { action: 'call', amount: callAmount };
      }
      // All-in call if short-stacked
      return { action: 'call', amount: player.chips };
    }

    // ── Weak Hand ──
    if (canCheck) return { action: 'check', amount: 0 };

    // Might call a small bet anyway
    if (callAmount <= bigBlind * 2 && Math.random() < 0.25) {
      return { action: 'call', amount: Math.min(callAmount, player.chips) };
    }

    return { action: 'fold', amount: 0 };
  }

  /**
   * Simulated thinking time in milliseconds.
   */
  static getThinkingTime(personality) {
    const p = PERSONALITIES[personality] || PERSONALITIES.aggressive;
    return p.minThinkMs + Math.random() * (p.maxThinkMs - p.minThinkMs);
  }

  /**
   * Get personality config by name.
   */
  static getPersonality(name) {
    return PERSONALITIES[name] || PERSONALITIES.aggressive;
  }
}
