/**
 * pokerTablesConfig.js
 * 
 * Configuration for Bankroll-Based Table Matching and Animal Trophy Wagers.
 * 6 Boss Animal Trophies with escalating chip values corresponding to Levels 1-6.
 * 4 Poker Table Tiers catering to micro, mid, high, and titan bankrolls.
 */

export const ANIMAL_TROPHIES = {
  monkey: {
    level: 1,
    key: 'monkey',
    name: 'Escaping Monkey',
    icon: '🐒',
    chipValue: 50,
    color: '#fbbf24',
    description: 'Stolen from Ramat Gan Safari — Poker Wager Value: $50'
  },
  kangaroos: {
    level: 2,
    key: 'kangaroos',
    name: 'Twin Kangaroos',
    icon: '🦘',
    chipValue: 150,
    color: '#f97316',
    description: 'Snatched pair from Safari paddock — Poker Wager Value: $150'
  },
  gorilla: {
    level: 3,
    key: 'gorilla',
    name: 'Silverback Gorilla',
    icon: '🦍',
    chipValue: 400,
    color: '#94a3b8',
    description: 'Subdued Silverback from Ramat Gan — Poker Wager Value: $400'
  },
  zebra: {
    level: 4,
    key: 'zebra',
    name: 'Savanna Zebra',
    icon: '🦓',
    chipValue: 1000,
    color: '#38bdf8',
    description: 'Savanna runner stolen under Neta\'s nose — Poker Wager Value: $1,000'
  },
  hyena: {
    level: 5,
    key: 'hyena',
    name: 'Shadow Hyena',
    icon: '🐺',
    chipValue: 2500,
    color: '#a855f7',
    description: 'Nocturnal predator stolen from enclosure — Poker Wager Value: $2,500'
  },
  giraffe: {
    level: 6,
    key: 'giraffe',
    name: 'Towering Giraffe',
    icon: '🦒',
    chipValue: 5000,
    color: '#ec4899',
    description: 'Crown jewel of Ramat Gan Safari! Supreme Poker Wager: $5,000'
  }
};

export const POKER_TABLE_TIERS = [
  {
    id: 'rookie',
    name: 'Rookie Turf',
    subtitle: 'Street Back-Alley',
    icon: '🍺',
    smallBlind: 5,
    bigBlind: 10,
    minBuyIn: 50,
    maxBuyIn: 200,
    defaultBuyIn: 100,
    minBankroll: 50,
    maxBankroll: 300,
    themeColor: '#10b981',
    description: 'Low-risk street stakes for newcomers and rebuilding hustlers.'
  },
  {
    id: 'enforcer',
    name: 'Enforcer Lounge',
    subtitle: 'Underground Mafia Club',
    icon: '🍸',
    smallBlind: 25,
    bigBlind: 50,
    minBuyIn: 250,
    maxBuyIn: 1000,
    defaultBuyIn: 500,
    minBankroll: 250,
    maxBankroll: 1500,
    themeColor: '#3b82f6',
    description: 'High-energy underground club where Dudu and his crew test your grit.'
  },
  {
    id: 'boss',
    name: 'Boss Penthouse',
    subtitle: 'High-Roller Suite',
    icon: '🍾',
    smallBlind: 100,
    bigBlind: 200,
    minBuyIn: 1000,
    maxBuyIn: 4000,
    defaultBuyIn: 2000,
    minBankroll: 1000,
    maxBankroll: 6000,
    themeColor: '#fbbf24',
    description: 'Velvet & gold suite where Don Alon plays serious high-stakes poker.'
  },
  {
    id: 'titan',
    name: 'Syndicate Titan',
    subtitle: 'Diamond VIP Room',
    icon: '👑',
    smallBlind: 500,
    bigBlind: 1000,
    minBuyIn: 5000,
    maxBuyIn: 25000,
    defaultBuyIn: 10000,
    minBankroll: 5000,
    maxBankroll: Infinity,
    themeColor: '#f43f5e',
    description: 'Elite VIP salon reserved for legendary boss hunters wagering massive beast fortunes.'
  }
];

/**
 * Automatically determine the recommended table tier based on total bankroll
 */
export function getRecommendedTableTier(netWorth) {
  const worth = Math.max(0, netWorth || 0);
  // Scan backwards from highest tier to lowest
  for (let i = POKER_TABLE_TIERS.length - 1; i >= 0; i--) {
    const tier = POKER_TABLE_TIERS[i];
    if (worth >= tier.minBankroll) {
      return tier;
    }
  }
  return POKER_TABLE_TIERS[0];
}
