// ============================================================================
// POKER HAND EVALUATOR — Texas Hold'em
// Complete hand ranking, evaluation, and comparison engine
// ============================================================================

export const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const RANK_VALUES = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7,
  '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
};
export const SUIT_SYMBOLS = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };
export const SUIT_COLORS = { hearts: '#ef4444', diamonds: '#ef4444', clubs: '#18181b', spades: '#18181b' };

export const HAND_RANK = {
  HIGH_CARD: 1,
  ONE_PAIR: 2,
  TWO_PAIR: 3,
  THREE_OF_A_KIND: 4,
  STRAIGHT: 5,
  FLUSH: 6,
  FULL_HOUSE: 7,
  FOUR_OF_A_KIND: 8,
  STRAIGHT_FLUSH: 9,
  ROYAL_FLUSH: 10
};

export const HAND_NAMES = {
  1: 'High Card',
  2: 'One Pair',
  3: 'Two Pair',
  4: 'Three of a Kind',
  5: 'Straight',
  6: 'Flush',
  7: 'Full House',
  8: 'Four of a Kind',
  9: 'Straight Flush',
  10: 'Royal Flush'
};

/**
 * Create a standard 52-card deck.
 */
export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank, value: RANK_VALUES[rank] });
    }
  }
  return deck;
}

/**
 * Fisher-Yates shuffle — returns a new shuffled array.
 */
export function shuffleDeck(deck) {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Get card display string, e.g. "A♠"
 */
export function cardToString(card) {
  return `${card.rank}${SUIT_SYMBOLS[card.suit]}`;
}

// ── Internal: generate all C(n,k) combinations ──

function combinations(arr, k) {
  const result = [];
  function recurse(start, combo) {
    if (combo.length === k) {
      result.push([...combo]);
      return;
    }
    for (let i = start; i <= arr.length - (k - combo.length); i++) {
      combo.push(arr[i]);
      recurse(i + 1, combo);
      combo.pop();
    }
  }
  recurse(0, []);
  return result;
}

// ── Internal: evaluate exactly 5 cards ──

function evaluate5(cards) {
  const values = cards.map(c => c.value).sort((a, b) => b - a);
  const suits = cards.map(c => c.suit);

  const isFlush = suits.every(s => s === suits[0]);

  // Straight detection
  let isStraight = false;
  let straightHigh = values[0];

  const unique = [...new Set(values)];
  if (unique.length === 5) {
    if (values[0] - values[4] === 4) {
      isStraight = true;
      straightHigh = values[0];
    }
    // Ace-low straight (A-2-3-4-5)
    else if (values[0] === 14 && values[1] === 5 && values[2] === 4 && values[3] === 3 && values[4] === 2) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  // Count rank groups
  const counts = {};
  for (const v of values) counts[v] = (counts[v] || 0) + 1;
  const groups = Object.entries(counts)
    .map(([v, c]) => ({ value: parseInt(v), count: c }))
    .sort((a, b) => b.count - a.count || b.value - a.value);

  let rank, rankValues;

  if (isFlush && isStraight) {
    rank = straightHigh === 14 ? HAND_RANK.ROYAL_FLUSH : HAND_RANK.STRAIGHT_FLUSH;
    rankValues = [straightHigh];
  } else if (groups[0].count === 4) {
    rank = HAND_RANK.FOUR_OF_A_KIND;
    rankValues = [groups[0].value, groups[1].value];
  } else if (groups[0].count === 3 && groups[1].count === 2) {
    rank = HAND_RANK.FULL_HOUSE;
    rankValues = [groups[0].value, groups[1].value];
  } else if (isFlush) {
    rank = HAND_RANK.FLUSH;
    rankValues = values;
  } else if (isStraight) {
    rank = HAND_RANK.STRAIGHT;
    rankValues = [straightHigh];
  } else if (groups[0].count === 3) {
    rank = HAND_RANK.THREE_OF_A_KIND;
    rankValues = [groups[0].value, ...groups.slice(1).map(g => g.value).sort((a, b) => b - a)];
  } else if (groups[0].count === 2 && groups[1] && groups[1].count === 2) {
    rank = HAND_RANK.TWO_PAIR;
    const pairs = groups.filter(g => g.count === 2).map(g => g.value).sort((a, b) => b - a);
    const kicker = groups.find(g => g.count === 1);
    rankValues = [...pairs, kicker ? kicker.value : 0];
  } else if (groups[0].count === 2) {
    rank = HAND_RANK.ONE_PAIR;
    rankValues = [groups[0].value, ...groups.slice(1).map(g => g.value).sort((a, b) => b - a)];
  } else {
    rank = HAND_RANK.HIGH_CARD;
    rankValues = values;
  }

  return { rank, rankValues, handName: HAND_NAMES[rank] };
}

/**
 * Compare two evaluated hands.
 * Returns > 0 if a wins, < 0 if b wins, 0 if tie.
 */
export function compareHands(evalA, evalB) {
  if (evalA.rank !== evalB.rank) return evalA.rank - evalB.rank;
  for (let i = 0; i < Math.min(evalA.rankValues.length, evalB.rankValues.length); i++) {
    if (evalA.rankValues[i] !== evalB.rankValues[i]) {
      return evalA.rankValues[i] - evalB.rankValues[i];
    }
  }
  return 0;
}

/**
 * Find the best 5-card hand from 5–7 cards.
 */
export function evaluateBestHand(cards) {
  if (!cards || cards.length < 5) return null;
  if (cards.length === 5) return evaluate5(cards);

  const combos = combinations(cards, 5);
  let best = null;
  for (const combo of combos) {
    const result = evaluate5(combo);
    if (!best || compareHands(result, best) > 0) {
      best = result;
    }
  }
  return best;
}

/**
 * Get normalized hand strength (0.0–1.0) given hole cards + community cards.
 */
export function getHandStrength(holeCards, communityCards = []) {
  if (!holeCards || holeCards.length < 2) return 0;
  if (communityCards.length === 0) return getPreflopStrength(holeCards);

  const allCards = [...holeCards, ...communityCards];
  const result = evaluateBestHand(allCards);
  if (!result) return 0;

  const rankStrengths = {
    1: 0.10, 2: 0.30, 3: 0.48, 4: 0.58, 5: 0.68,
    6: 0.76, 7: 0.84, 8: 0.92, 9: 0.97, 10: 1.0
  };

  let strength = rankStrengths[result.rank] || 0;
  // Bonus for high kickers within the rank
  if (result.rankValues.length > 0) {
    strength += (result.rankValues[0] / 14) * 0.05;
  }
  return Math.min(1, strength);
}

/**
 * Pre-flop starting hand strength estimation (0.0–1.0).
 */
export function getPreflopStrength(holeCards) {
  if (!holeCards || holeCards.length !== 2) return 0;

  const [a, b] = holeCards;
  const high = Math.max(a.value, b.value);
  const low = Math.min(a.value, b.value);
  const suited = a.suit === b.suit;
  const paired = a.value === b.value;

  let strength = 0;

  if (paired) {
    // Pocket pairs: AA ≈ 0.95, 22 ≈ 0.50
    strength = 0.45 + (high / 14) * 0.50;
  } else {
    strength = (high / 14) * 0.35 + (low / 14) * 0.15;
    if (suited) strength += 0.06;

    // Connectivity bonus
    const gap = high - low;
    if (gap === 1) strength += 0.05;
    else if (gap === 2) strength += 0.03;
    else if (gap === 3) strength += 0.01;

    // Premium hands bonus
    if (high === 14 && low >= 11) strength += 0.10;
    if (high === 13 && low >= 11) strength += 0.06;
  }

  return Math.min(1, Math.max(0, strength));
}
