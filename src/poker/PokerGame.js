// ============================================================================
// POKER GAME — Texas Hold'em State Machine & Round Controller
// Coordinates 3D table, AI decision logic, HUD overlay, and bankroll
// ============================================================================

import {
  createDeck,
  shuffleDeck,
  evaluateBestHand,
  compareHands,
  cardToString
} from './PokerHandEval.js';
import { PokerAI } from './PokerAI.js';
import { ANIMAL_TROPHIES } from './pokerTablesConfig.js';

export const MAFIA_QUOTES = {
  dudu: {
    raise: [
      "You think you can bully me?! Eat this raise!",
      "Put your chips in or get out!",
      "I'm raising! Who wants some?!",
      "Fold and save your tears!"
    ],
    fold: [
      "Garbage cards... you got lucky this time.",
      "Take it, I'll destroy you next hand.",
      "Whatever. Next hand is mine."
    ],
    call: [
      "I see you... let's see what you really got.",
      "Call. Don't disappoint me."
    ],
    win: [
      "Told you! Nobody takes my money!",
      "Amateurs! Go back to kindergarten!",
      "All mine! Keep feeding the champ!"
    ]
  },
  alon: {
    raise: [
      "You are making a very expensive mistake.",
      "I raise. Think carefully.",
      "This hand is already over."
    ],
    fold: [
      "Not worth my time.",
      "Fold. Discipline is everything."
    ],
    call: [
      "I'll see the next card.",
      "Interesting..."
    ],
    win: [
      "Business as usual.",
      "Patience always wins.",
      "Thank you for the contribution."
    ]
  },
  kobi: {
    raise: [
      "HAHAHA all-in baby! Let's go crazy!",
      "Triple raise! Who's coming to the moon with me?!",
      "Bluff or gold?! Come find out!"
    ],
    fold: [
      "These cards stink! In the trash!",
      "Whatever, the game is just getting started!"
    ],
    call: [
      "Blind call! Let's make chaos!",
      "Show me the flop, I feel lucky!"
    ],
    win: [
      "HAHAHA did you see that?! Robbed you blind!",
      "King of the table! Kobi the king!",
      "Was it a bluff? You'll never know!"
    ]
  }
};

export class PokerGame {
  constructor(table3D, ui, soundManager = null, bankrollManager = null) {
    this.table3D = table3D;
    this.ui = ui;
    this.sound = soundManager;
    this.bankrollManager = bankrollManager;

    this.tableConfig = null;
    this.pledgedAnimals = {};
    this.committedAnimalWagers = []; // [{ animalKey, value }] for active hand
    this.smallBlind = 10;
    this.bigBlind = 20;
    this.buyInChips = 500;

    this.dealerIndex = 0;
    this.deck = [];
    this.communityCards = [];
    this.pot = 0;
    this.currentBet = 0;
    this.minRaise = this.bigBlind;

    this.phase = 'IDLE'; // IDLE, DEALING, PREFLOP, FLOP, TURN, RIVER, SHOWDOWN, HAND_OVER
    this.activePlayerIndex = 0;
    this.lastAggressorIndex = -1;
    this.playersActedThisRound = new Set();
    this.isHumanTurn = false;
    this.aiTimeoutId = null;
    this.nextHandTimeoutId = null;

    this.players = [
      {
        id: 0,
        name: 'YOU',
        title: 'Jungle Runner',
        isHuman: true,
        chips: this.buyInChips,
        bet: 0,
        totalContributed: 0,
        hand: [],
        folded: false,
        allIn: false,
        personality: null
      },
      {
        id: 1,
        name: 'DUDU',
        title: 'The Enforcer',
        isHuman: false,
        chips: this.buyInChips,
        bet: 0,
        totalContributed: 0,
        hand: [],
        folded: false,
        allIn: false,
        personality: 'aggressive'
      },
      {
        id: 2,
        name: 'ALON',
        title: 'The Silent Boss',
        isHuman: false,
        chips: this.buyInChips,
        bet: 0,
        totalContributed: 0,
        hand: [],
        folded: false,
        allIn: false,
        personality: 'tight'
      },
      {
        id: 3,
        name: 'KOBI',
        title: 'The Wild Card',
        isHuman: false,
        chips: this.buyInChips,
        bet: 0,
        totalContributed: 0,
        hand: [],
        folded: false,
        allIn: false,
        personality: 'unpredictable'
      }
    ];
  }

  // ── INIT & RESET ──

  initBuyIn(tableConfig = null, playerStartingChips = null, pledgedAnimals = {}) {
    if (tableConfig) {
      this.tableConfig = tableConfig;
      this.smallBlind = tableConfig.smallBlind;
      this.bigBlind = tableConfig.bigBlind;
      this.buyInChips = tableConfig.defaultBuyIn;
    }
    this.pledgedAnimals = { ...pledgedAnimals };

    const startingStack = (playerStartingChips !== null && playerStartingChips > 0)
      ? playerStartingChips
      : this.buyInChips;

    this.players[0].chips = startingStack;
    this.players[1].chips = this.buyInChips;
    this.players[2].chips = this.buyInChips;
    this.players[3].chips = this.buyInChips;

    if (this.ui && this.ui.setupTableTheme) {
      this.ui.setupTableTheme(this.tableConfig, this.pledgedAnimals);
    }
    if (this.table3D && this.table3D.setPledgedAnimals) {
      this.table3D.setPledgedAnimals(this.pledgedAnimals);
    }

    this.update3DChips();
    return startingStack;
  }

  update3DChips() {
    this.players.forEach((p, idx) => {
      this.table3D.updateChipStack(idx, p.chips);
    });
  }

  startNewHand() {
    if (this.aiTimeoutId) clearTimeout(this.aiTimeoutId);
    if (this.nextHandTimeoutId) clearTimeout(this.nextHandTimeoutId);

    // Check if human has chips
    if (this.players[0].chips < this.bigBlind) {
      if (this.players[0].chips <= 0) {
        this.ui.showToast('💸 Out of chips! Rebuy or return to the lobby.');
        this.ui.setAnnouncement('You ran out of chips! Click Leave Table or Rebuy.');
        return;
      }
    }

    // Top up broke AI players so the table stays active
    for (let i = 1; i < this.players.length; i++) {
      if (this.players[i].chips < this.bigBlind) {
        this.players[i].chips = this.buyInChips;
        this.table3D.updateChipStack(i, this.players[i].chips);
      }
    }

    // Reset hand state
    this.deck = shuffleDeck(createDeck());
    this.communityCards = [];
    this.pot = 0;
    this.currentBet = 0;
    this.minRaise = this.bigBlind;
    this.lastAggressorIndex = -1;
    this.playersActedThisRound.clear();
    this.table3D.clearCards();
    const humanChar = this.table3D ? this.table3D.getCharacter(0) : null;
    if (humanChar && humanChar.playSit) {
      humanChar.playSit();
    }
    this.committedAnimalWagers = [];
    if (this.ui && this.ui.resetCardsCache) {
      this.ui.resetCardsCache();
    }
    if (this.ui && this.ui.updateAnimalWagerUI) {
      this.ui.updateAnimalWagerUI();
    }

    this.players.forEach(p => {
      p.hand = [];
      p.bet = 0;
      p.totalContributed = 0;
      p.folded = false;
      p.allIn = false;
      p.showdownEval = null;
      p.showCards = false;
      p.isWinner = false;
    });

    // Rotate dealer
    this.dealerIndex = (this.dealerIndex + 1) % this.players.length;
    this.phase = 'DEALING';

    // Deal 2 hole cards to each player
    for (let c = 0; c < 2; c++) {
      for (let i = 0; i < this.players.length; i++) {
        this.players[i].hand.push(this.deck.pop());
      }
    }

    // Update 3D table cards (player hole cards)
    this.players.forEach((p, idx) => {
      this.table3D.dealPlayerCards(idx, p.hand, false); // face down on table
    });

    // Post blinds
    const sbIndex = (this.dealerIndex + 1) % this.players.length;
    const bbIndex = (this.dealerIndex + 2) % this.players.length;

    this.placeBet(sbIndex, Math.min(this.smallBlind, this.players[sbIndex].chips));
    this.placeBet(bbIndex, Math.min(this.bigBlind, this.players[bbIndex].chips));
    this.currentBet = this.bigBlind;
    this.minRaise = this.bigBlind;

    this.phase = 'PREFLOP';
    this.lastAggressorIndex = bbIndex;

    // Action starts left of big blind (UTG)
    this.activePlayerIndex = (bbIndex + 1) % this.players.length;
    this.playersActedThisRound.clear();

    if (this.sound && this.sound.playCoin) {
      this.sound.playCoin();
    }

    this.table3D.updatePotChips(this.pot);
    this.ui.updatePokerUI(this);
    this.ui.setAnnouncement(`New hand dealt! Dealer: ${this.players[this.dealerIndex].name}`);

    // Begin betting action
    this.promptCurrentPlayer();
  }

  // ── BETTING & CHIPS ──

  placeBet(playerIndex, amount) {
    const p = this.players[playerIndex];
    const actual = Math.min(amount, p.chips);
    p.chips -= actual;
    p.bet += actual;
    p.totalContributed = (p.totalContributed || 0) + actual;
    this.pot += actual;

    if (p.chips === 0) {
      p.allIn = true;
    }

    this.table3D.updateChipStack(playerIndex, p.chips);
    this.table3D.updatePotChips(this.pot);
    return actual;
  }

  getActivePlayers() {
    return this.players.filter(p => !p.folded);
  }

  getPlayersCanAct() {
    return this.players.filter(p => !p.folded && !p.allIn);
  }

  // ── ROUND FLOW & ACTION SEQUENCING ──

  promptCurrentPlayer() {
    const active = this.getActivePlayers();
    if (active.length <= 1) {
      this.awardPotToLastSurvivor();
      return;
    }

    const canAct = this.getPlayersCanAct();
    if (canAct.length === 0 || (canAct.length === 1 && this.isRoundSettled())) {
      // Everyone is all-in or bets settled with only 1 player having chips
      this.advanceToNextPhase();
      return;
    }

    const player = this.players[this.activePlayerIndex];
    if (player.folded || player.allIn) {
      this.advanceTurn();
      return;
    }

    if (player.isHuman) {
      this.isHumanTurn = true;
      this.ui.updatePokerUI(this);
      this.ui.setAnnouncement('Your turn! Choose: Fold, Call, or Raise.');
    } else {
      this.isHumanTurn = false;
      this.ui.updatePokerUI(this);
      this.ui.setAnnouncement(`${player.name} (${player.title}) is thinking...`);

      const thinkMs = PokerAI.getThinkingTime(player.personality);
      this.aiTimeoutId = setTimeout(() => {
        this.executeAITurn(player);
      }, thinkMs);
    }
  }

  executeAITurn(player) {
    const gameState = {
      communityCards: this.communityCards,
      pot: this.pot,
      currentBet: this.currentBet,
      bigBlind: this.bigBlind,
      phase: this.phase
    };

    const decision = PokerAI.decide(player, gameState);
    const callAmount = Math.max(0, this.currentBet - player.bet);

    let banter = null;
    const quotes = MAFIA_QUOTES[player.personality];

    if (decision.action === 'fold') {
      this.playerFold(player.id);
      if (quotes && Math.random() < 0.45) {
        banter = quotes.fold[Math.floor(Math.random() * quotes.fold.length)];
      }
    } else if (decision.action === 'raise') {
      // Sizing is target bet total
      const raiseTo = Math.max(this.currentBet + this.minRaise, decision.amount);
      this.playerRaise(player.id, raiseTo);
      if (quotes && Math.random() < 0.6) {
        banter = quotes.raise[Math.floor(Math.random() * quotes.raise.length)];
      }
    } else if (decision.action === 'call') {
      this.playerCall(player.id);
      if (quotes && Math.random() < 0.35) {
        banter = quotes.call[Math.floor(Math.random() * quotes.call.length)];
      }
    } else {
      // check
      this.playerCheck(player.id);
    }

    if (banter) {
      this.ui.showCharacterQuote(player.id, banter);
    }
  }

  // ── PLAYER ACTION HANDLERS ──

  playerFold(playerIndex) {
    const p = this.players[playerIndex];
    p.folded = true;
    p.showCards = false;
    p.showdownEval = null;
    this.playersActedThisRound.add(playerIndex);

    // Muck/hide folded cards from 3D table felt immediately
    if (this.table3D && this.table3D.foldPlayerCards) {
      this.table3D.foldPlayerCards(playerIndex);
    }

    const char = this.table3D.getCharacter(playerIndex);
    if (char && char.playFold) char.playFold();

    this.ui.setAnnouncement(`${p.name} folds.`);
    this.ui.updatePokerUI(this);

    setTimeout(() => {
      this.advanceTurn();
    }, 400);
  }

  playerCheck(playerIndex) {
    const p = this.players[playerIndex];
    this.playersActedThisRound.add(playerIndex);

    this.ui.setAnnouncement(`${p.name} checks.`);
    this.ui.updatePokerUI(this);

    setTimeout(() => {
      this.advanceTurn();
    }, 350);
  }

  playerCall(playerIndex) {
    const p = this.players[playerIndex];
    const callAmount = Math.max(0, this.currentBet - p.bet);
    const paid = this.placeBet(playerIndex, callAmount);
    this.playersActedThisRound.add(playerIndex);

    if (this.sound && this.sound.playCoin) this.sound.playCoin();

    const isAllIn = p.allIn ? ' [ALL-IN!]' : '';
    this.ui.setAnnouncement(`${p.name} calls $${paid}${isAllIn}.`);
    this.ui.updatePokerUI(this);

    setTimeout(() => {
      this.advanceTurn();
    }, 400);
  }

  playerRaise(playerIndex, targetTotalBet) {
    const p = this.players[playerIndex];
    // If player does not have enough chips to exceed currentBet, this is a call, not a raise
    if (p.chips + p.bet <= this.currentBet) {
      this.playerCall(playerIndex);
      return;
    }

    const previousBet = this.currentBet;
    const additional = Math.max(0, targetTotalBet - p.bet);
    const paid = this.placeBet(playerIndex, additional);

    const raiseIncrement = p.bet - previousBet;
    if (raiseIncrement >= this.minRaise) {
      this.minRaise = raiseIncrement;
    }
    this.currentBet = Math.max(this.currentBet, p.bet);
    this.lastAggressorIndex = playerIndex;

    // A raise resets everyone else's action requirement
    this.playersActedThisRound.clear();
    this.playersActedThisRound.add(playerIndex);

    const char = this.table3D.getCharacter(playerIndex);
    if (char && char.playRaise) char.playRaise();

    if (this.sound && this.sound.playChip) {
      this.sound.playChip('black', paid);
    }

    const isAllIn = p.allIn ? ' [ALL-IN!]' : '';
    this.ui.setAnnouncement(`${p.name} raises to $${this.currentBet}${isAllIn}!`);
    this.ui.updatePokerUI(this);

    setTimeout(() => {
      this.advanceTurn();
    }, 450);
  }

  // ── ADVANCING TURNS & PHASES ──

  isRoundSettled() {
    const active = this.getActivePlayers();
    if (active.length <= 1) return true;

    // All active, non-all-in players must have acted AND their bets must equal currentBet
    for (const p of active) {
      if (!p.allIn) {
        if (!this.playersActedThisRound.has(p.id)) return false;
        if (p.bet < this.currentBet) return false;
      }
    }
    return true;
  }

  advanceTurn() {
    const active = this.getActivePlayers();
    if (active.length <= 1) {
      this.awardPotToLastSurvivor();
      return;
    }

    if (this.isRoundSettled()) {
      this.advanceToNextPhase();
      return;
    }

    // Find next player who can act
    let nextIdx = (this.activePlayerIndex + 1) % this.players.length;
    let attempts = 0;
    while ((this.players[nextIdx].folded || this.players[nextIdx].allIn) && attempts < this.players.length) {
      nextIdx = (nextIdx + 1) % this.players.length;
      attempts++;
    }

    if (attempts >= this.players.length) {
      // No one else can act
      this.advanceToNextPhase();
      return;
    }

    this.activePlayerIndex = nextIdx;
    this.promptCurrentPlayer();
  }

  resolveUncalledBets() {
    const active = this.getActivePlayers();
    if (active.length <= 1) return; // Sole survivor handled by awardPotToLastSurvivor

    // Find the highest and second-highest bets currently on the table among active players
    const sortedActive = active.slice().sort((a, b) => b.bet - a.bet);
    const highest = sortedActive[0];
    const secondHighest = sortedActive[1];

    if (highest && secondHighest && highest.bet > secondHighest.bet) {
      const uncalledAmount = highest.bet - secondHighest.bet;

      // Refund uncalled excess immediately to the highest bettor
      highest.chips += uncalledAmount;
      highest.bet -= uncalledAmount;
      highest.totalContributed = Math.max(0, (highest.totalContributed || 0) - uncalledAmount);
      this.pot = Math.max(0, this.pot - uncalledAmount);

      // If the player had been marked all-in solely from this over-bet, restore active status
      if (highest.chips > 0) {
        highest.allIn = false;
      }

      this.currentBet = secondHighest.bet;
      this.table3D.updateChipStack(highest.id, highest.chips);
      this.table3D.updatePotChips(this.pot);
      this.ui.updatePokerUI(this);

      if (highest.isHuman) {
        this.ui.setAnnouncement(`Opponent all-in! Uncalled $${uncalledAmount} returned to your stack.`);
      } else {
        this.ui.setAnnouncement(`Uncalled $${uncalledAmount} bet returned to ${highest.name}.`);
      }
    }
  }

  gatherBetsIntoPot() {
    this.players.forEach(p => {
      p.bet = 0;
    });
    this.currentBet = 0;
    this.minRaise = this.bigBlind;
    this.playersActedThisRound.clear();
  }

  advanceToNextPhase() {
    this.resolveUncalledBets();
    this.gatherBetsIntoPot();

    const active = this.getActivePlayers();
    if (active.length <= 1) {
      this.awardPotToLastSurvivor();
      return;
    }

    if (this.phase === 'PREFLOP') {
      this.phase = 'FLOP';
      // Burn 1 card
      this.deck.pop();
      // Deal 3 flop cards
      for (let i = 0; i < 3; i++) {
        const card = this.deck.pop();
        this.communityCards.push(card);
        this.table3D.setCommunityCard(i, card);
      }
      this.startBettingRound();
    } else if (this.phase === 'FLOP') {
      this.phase = 'TURN';
      // Burn 1
      this.deck.pop();
      // Deal 1 turn card
      const card = this.deck.pop();
      this.communityCards.push(card);
      this.table3D.setCommunityCard(3, card);
      this.startBettingRound();
    } else if (this.phase === 'TURN') {
      this.phase = 'RIVER';
      // Burn 1
      this.deck.pop();
      // Deal 1 river card
      const card = this.deck.pop();
      this.communityCards.push(card);
      this.table3D.setCommunityCard(4, card);
      this.startBettingRound();
    } else if (this.phase === 'RIVER') {
      this.showdown();
    }
  }

  startBettingRound() {
    const canAct = this.getPlayersCanAct();
    if (canAct.length <= 1) {
      // Remaining players all-in, fast-forward to showdown after visual delay
      this.ui.updatePokerUI(this);
      setTimeout(() => {
        this.advanceToNextPhase();
      }, 1000);
      return;
    }

    // Action starts at first active player left of dealer
    let startIdx = (this.dealerIndex + 1) % this.players.length;
    while (this.players[startIdx].folded || this.players[startIdx].allIn) {
      startIdx = (startIdx + 1) % this.players.length;
    }

    this.activePlayerIndex = startIdx;
    this.lastAggressorIndex = -1;
    this.playersActedThisRound.clear();

    this.ui.updatePokerUI(this);
    this.promptCurrentPlayer();
  }

  // ── SHOWDOWN & WINNERS (SIDE POTS & UNCALLED BET PROTECTION) ──

  showdown() {
    this.phase = 'SHOWDOWN';

    // Reveal AI cards in 3D (strictly non-folded players only)
    for (let i = 1; i < this.players.length; i++) {
      if (!this.players[i].folded) {
        this.table3D.revealPlayerCards(i);
      } else {
        if (this.table3D && this.table3D.foldPlayerCards) {
          this.table3D.foldPlayerCards(i);
        }
      }
    }

    // 1. Evaluate hand for every contender that did not fold
    const contenders = this.players
      .filter(p => !p.folded)
      .map(p => {
        const all7 = [...p.hand, ...this.communityCards];
        return {
          player: p,
          evaluation: evaluateBestHand(all7),
          totalContributed: p.totalContributed || 0
        };
      });

    // 2. Extract and sort all distinct positive contribution thresholds in ascending order
    const distinctTiers = Array.from(
      new Set(this.players.map(p => p.totalContributed || 0).filter(c => c > 0))
    ).sort((a, b) => a - b);

    // Track payouts awarded per player ID
    const payouts = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const potLayers = [];
    let prevTier = 0;

    for (const tier of distinctTiers) {
      const tierDiff = tier - prevTier;
      if (tierDiff <= 0) continue;

      // Calculate chips in this pot layer from all players (both folded and active)
      let layerPot = 0;
      this.players.forEach(p => {
        const c = p.totalContributed || 0;
        if (c >= tier) {
          layerPot += tierDiff;
        } else if (c > prevTier) {
          layerPot += (c - prevTier);
        }
      });

      if (layerPot <= 0) continue;

      // Eligible contenders for this pot layer: active contenders who contributed >= tier
      const eligible = contenders.filter(c => c.totalContributed >= tier);

      if (eligible.length === 0) {
        // Fallback: award to highest-ranking remaining contender
        const bestRemaining = contenders.slice().sort((a, b) => compareHands(b.evaluation, a.evaluation));
        if (bestRemaining.length > 0) {
          payouts[bestRemaining[0].player.id] += layerPot;
        }
      } else if (eligible.length === 1) {
        // UNCONTESTED BET / UNCALLED OVER-BET!
        // Immediately refund this uncalled layer to the player who made it!
        payouts[eligible[0].player.id] += layerPot;
        potLayers.push({
          type: 'uncalled',
          player: eligible[0].player,
          amount: layerPot
        });
      } else {
        // CONTESTED POT (Main pot or side pot)
        // Find best hand among eligible contenders
        let bestEval = eligible[0].evaluation;
        for (let i = 1; i < eligible.length; i++) {
          if (compareHands(eligible[i].evaluation, bestEval) > 0) {
            bestEval = eligible[i].evaluation;
          }
        }

        const winnersAtTier = eligible.filter(c => compareHands(c.evaluation, bestEval) === 0);
        const splitAmount = Math.floor(layerPot / winnersAtTier.length);
        const remainder = layerPot % winnersAtTier.length;

        winnersAtTier.forEach((w, idx) => {
          payouts[w.player.id] += splitAmount + (idx === 0 ? remainder : 0);
        });

        potLayers.push({
          type: 'contested',
          winners: winnersAtTier.map(w => w.player),
          handDesc: bestEval.handName,
          amount: layerPot
        });
      }

      prevTier = tier;
    }

    // Award all payouts to player chips
    this.players.forEach(p => {
      p.chips += (payouts[p.id] || 0);
      p.showdownEval = null;
      p.showCards = false;
      p.isWinner = false;
    });

    this.update3DChips();

    // Announcements & Reactions
    const human = this.players[0];
    const humanPayout = payouts[0] || 0;
    const humanEval = contenders.find(c => c.player.id === 0);
    const humanHandDesc = humanEval ? humanEval.evaluation.handName : 'Folded';

    const contestedLayers = potLayers.filter(l => l.type === 'contested');
    const mainLayer = contestedLayers[0] || potLayers[0];
    const mainWinners = mainLayer && mainLayer.winners ? mainLayer.winners : [];
    const mainWinnerNames = mainWinners.map(w => w.name).join(' & ');
    const mainHandDesc = mainLayer ? mainLayer.handDesc : '';

    // Explicitly guarantee folded players never show cards or rank
    this.players.forEach(p => {
      if (p.folded) {
        p.showCards = false;
        p.showdownEval = null;
        p.isWinner = false;
      }
    });

    // Flag contenders for screen UI reveal
    contenders.forEach(c => {
      c.player.showdownEval = c.evaluation;
      c.player.showCards = true;
      const wonContested = potLayers.some(l => l.type === 'contested' && l.winners && l.winners.some(w => w.id === c.player.id));
      const wonMain = mainWinners.some(w => w.id === c.player.id);
      c.player.isWinner = wonContested || wonMain;
    });

    const humanWonContested = potLayers.some(layer =>
      layer.type === 'contested' && layer.winners.some(w => w.id === 0)
    );
    const humanWonMain = mainWinners.some(w => w.id === 0);

    const humanRefund = potLayers
      .filter(l => l.type === 'uncalled' && l.player.id === 0)
      .reduce((sum, l) => sum + l.amount, 0);

    const mainWinnerTotal = mainWinners.length > 0 ? (payouts[mainWinners[0].id] || (mainLayer ? mainLayer.amount : 0)) : 0;

    const humanChar = this.table3D ? this.table3D.getCharacter(0) : null;
    if (humanWonMain) {
      if (humanChar && humanChar.playWin) humanChar.playWin();
      if (this.sound && this.sound.playRoyalFlush) {
        this.sound.playRoyalFlush();
      }
      this.ui.setAnnouncement(`🏆 YOU WON! Scooped $${humanPayout} with ${humanHandDesc}!`);
    } else if (humanWonContested) {
      if (humanChar && humanChar.playWin) humanChar.playWin();
      if (this.sound && this.sound.playRoyalFlush) {
        this.sound.playRoyalFlush();
      }
      const refundNote = humanRefund > 0 ? ` (+ $${humanRefund} uncalled returned)` : '';
      this.ui.setAnnouncement(`🏆 ${mainWinnerNames} won main pot ($${mainWinnerTotal}). YOU won side pot ($${humanPayout}) with ${humanHandDesc}${refundNote}!`);
    } else if (humanRefund > 0 && !human.folded) {
      if (humanChar && humanChar.playLose) humanChar.playLose();
      this.ui.setAnnouncement(`${mainWinnerNames} won main pot ($${mainWinnerTotal}) with ${mainHandDesc}. Uncalled $${humanRefund} chips returned to you!`);
    } else {
      if (!human.folded && humanChar && humanChar.playLose) humanChar.playLose();
      if (mainWinners.length > 0) {
        const topWinner = mainWinners[0];
        const quotes = MAFIA_QUOTES[topWinner.personality];
        if (quotes && quotes.win) {
          const quote = quotes.win[Math.floor(Math.random() * quotes.win.length)];
          this.ui.showCharacterQuote(topWinner.id, quote);
        }
      }
      this.ui.setAnnouncement(`${mainWinnerNames} won with ${mainHandDesc}! ($${mainWinnerTotal} chips)`);
    }

    // Animal Wagers resolution
    if (this.committedAnimalWagers && this.committedAnimalWagers.length > 0) {
      if (humanWonMain || humanWonContested) {
        const names = this.committedAnimalWagers.map(w => {
          const m = ANIMAL_TROPHIES[w.animalKey];
          return m ? `${m.icon} ${m.name}` : w.animalKey;
        }).join(', ');
        this.ui.showToast(`🏆 Trophies secured! Retained ${names}!`, 3500);
      } else {
        if (this.bankrollManager) {
          this.committedAnimalWagers.forEach(w => {
            this.bankrollManager.removeAnimal(w.animalKey, 1);
          });
        }
        const names = this.committedAnimalWagers.map(w => {
          const m = ANIMAL_TROPHIES[w.animalKey];
          return m ? `${m.icon} ${m.name}` : w.animalKey;
        }).join(', ');
        this.ui.showToast(`💸 Lost animal trophy wager: ${names}!`, 4000);
      }
      this.committedAnimalWagers = [];
    }

    this.pot = 0;
    this.phase = 'HAND_OVER';
    this.table3D.updatePotChips(0);
    this.ui.updatePokerUI(this);

    // Auto-advance to next hand after 4.5 seconds if player doesn't click "Next Hand"
    this.nextHandTimeoutId = setTimeout(() => {
      this.startNewHand();
    }, 4500);
  }

  awardPotToLastSurvivor() {
    const survivor = this.getActivePlayers()[0];
    if (!survivor) return;

    // Ensure all folded players have cards mucked on 3D table
    this.players.forEach((p, idx) => {
      if (p.folded && this.table3D && this.table3D.foldPlayerCards) {
        this.table3D.foldPlayerCards(idx);
      }
    });

    survivor.chips += this.pot;
    this.update3DChips();

    // Animal Wagers resolution on folds
    if (this.committedAnimalWagers && this.committedAnimalWagers.length > 0) {
      if (survivor.isHuman) {
        const names = this.committedAnimalWagers.map(w => {
          const m = ANIMAL_TROPHIES[w.animalKey];
          return m ? `${m.icon} ${m.name}` : w.animalKey;
        }).join(', ');
        this.ui.showToast(`🏆 Trophies secured! Retained ${names}!`, 3500);
      } else {
        if (this.bankrollManager) {
          this.committedAnimalWagers.forEach(w => {
            this.bankrollManager.removeAnimal(w.animalKey, 1);
          });
        }
        const names = this.committedAnimalWagers.map(w => {
          const m = ANIMAL_TROPHIES[w.animalKey];
          return m ? `${m.icon} ${m.name}` : w.animalKey;
        }).join(', ');
        this.ui.showToast(`💸 Lost animal trophy wager: ${names}!`, 4000);
      }
      this.committedAnimalWagers = [];
    }

    if (survivor.isHuman) {
      if (this.sound && this.sound.playCoin) this.sound.playCoin();
      const humanChar = this.table3D ? this.table3D.getCharacter(0) : null;
      if (humanChar && humanChar.playWin) humanChar.playWin();
      this.ui.setAnnouncement(`Everyone folded! You win the pot ($${this.pot} chips)!`);
    } else {
      const quotes = MAFIA_QUOTES[survivor.personality];
      if (quotes && quotes.win) {
        const quote = quotes.win[Math.floor(Math.random() * quotes.win.length)];
        this.ui.showCharacterQuote(survivor.id, quote);
      }
      this.ui.setAnnouncement(`Everyone folded! ${survivor.name} wins the pot ($${this.pot} chips).`);
    }

    this.pot = 0;
    this.phase = 'HAND_OVER';
    this.table3D.updatePotChips(0);
    this.ui.updatePokerUI(this);

    this.nextHandTimeoutId = setTimeout(() => {
      this.startNewHand();
    }, 3500);
  }

  // ── ANIMAL TROPHY WAGERING ──

  commitAnimalToWager(animalKey) {
    if (!this.bankrollManager) return false;

    // Emergency Trophy Rebuy: When short-stacked or busted and unable to cover big blind
    const isEmergencyRebuy = (this.players[0].chips < this.bigBlind);

    if (isEmergencyRebuy) {
      const owned = this.bankrollManager.getAnimalCount(animalKey);
      const buyInPledged = (this.pledgedAnimals && this.pledgedAnimals[animalKey]) || 0;
      const alreadyCommitted = this.committedAnimalWagers.filter(w => w.animalKey === animalKey).length;
      if (alreadyCommitted + buyInPledged >= owned) {
        this.ui.showToast(`You have no ${animalKey} trophies left to pawn!`);
        return false;
      }

      const val = this.bankrollManager.getAnimalValue(animalKey);
      this.bankrollManager.removeAnimal(animalKey, 1);

      this.players[0].chips += val;
      this.table3D.updateChipStack(0, this.players[0].chips);

      if (this.sound && this.sound.playCoin) {
        this.sound.playCoin();
      }

      const meta = ANIMAL_TROPHIES[animalKey];
      const animalName = meta ? `${meta.icon} ${meta.name}` : animalKey;
      this.ui.showToast(`🐾 Pawned ${animalName} for $${val} chips! Stack: $${this.players[0].chips}`);
      this.ui.setAnnouncement(`Pawned ${animalName} for $${val} chips! Back in action!`);

      // Mafia banter
      const opponents = [this.players[1], this.players[2], this.players[3]];
      const opp = opponents[Math.floor(Math.random() * opponents.length)];
      const quotes = [
        `Pawning a ${meta ? meta.name : 'trophy'} to stay alive? Bold move!`,
        `Trophies make fine collateral here. Deal the cards!`,
        `The boss accepts your trophy. Let's see if your luck turns!`
      ];
      this.ui.showCharacterQuote(opp.id, quotes[Math.floor(Math.random() * quotes.length)]);

      this.ui.updatePokerUI(this);
      if (this.ui.updateAnimalWagerUI) this.ui.updateAnimalWagerUI();

      // If hand was over and now we have enough chips, auto-start new hand
      if (this.phase === 'HAND_OVER' && this.players[0].chips >= this.bigBlind) {
        this.startNewHand();
      }
      return true;
    }

    if (!this.isHumanTurn || this.phase === 'HAND_OVER') {
      this.ui.showToast('Wait for your turn to bet an animal trophy!');
      return false;
    }
    const owned = this.bankrollManager.getAnimalCount(animalKey);
    const buyInPledged = (this.pledgedAnimals && this.pledgedAnimals[animalKey]) || 0;
    const alreadyCommitted = this.committedAnimalWagers.filter(w => w.animalKey === animalKey).length;
    if (alreadyCommitted + buyInPledged >= owned) {
      this.ui.showToast(`You have already pledged all your ${animalKey} trophies!`);
      return false;
    }

    const val = this.bankrollManager.getAnimalValue(animalKey);
    this.committedAnimalWagers.push({ animalKey, value: val });

    // Augment human bet / chip stack
    this.players[0].chips += val;
    this.table3D.updateChipStack(0, this.players[0].chips);

    // Physically throw 3D animal medallion into the pot
    if (this.table3D && this.table3D.throwAnimalMedallionToPot) {
      this.table3D.throwAnimalMedallionToPot(animalKey, 0);
    }
    if (this.sound && this.sound.playCoin) {
      this.sound.playCoin();
    }

    const meta = ANIMAL_TROPHIES[animalKey];
    const animalName = meta ? `${meta.icon} ${meta.name}` : animalKey;
    this.ui.showToast(`🐾 Pledged ${animalName} (+$${val} chips)!`);

    // Mafia opponent reaction banter to the physical animal bet
    const opponents = [this.players[1], this.players[2], this.players[3]].filter(p => !p.folded);
    if (opponents.length > 0 && Math.random() < 0.6) {
      const opp = opponents[Math.floor(Math.random() * opponents.length)];
      const quotes = [
        `Throwing in an animal trophy?! Now we are talking real business!`,
        `A ${meta ? meta.name : 'trophy'}?! That animal is coming home with me!`,
        `Big boss move! Let's see if your cards back it up!`
      ];
      const q = quotes[Math.floor(Math.random() * quotes.length)];
      this.ui.showCharacterQuote(opp.id, q);
    }

    this.ui.updatePokerUI(this);
    if (this.ui.updateAnimalWagerUI) this.ui.updateAnimalWagerUI();
    return true;
  }

  uncommitAnimalFromWager(animalKey) {
    const idx = this.committedAnimalWagers.findIndex(w => w.animalKey === animalKey);
    if (idx === -1) return false;
    const [removed] = this.committedAnimalWagers.splice(idx, 1);
    this.players[0].chips = Math.max(0, this.players[0].chips - removed.value);
    this.table3D.updateChipStack(0, this.players[0].chips);
    this.ui.updatePokerUI(this);
    if (this.ui.updateAnimalWagerUI) this.ui.updateAnimalWagerUI();
    return true;
  }

  // ── PUBLIC ACTIONS CALLED BY UI ──

  onHumanFold() {
    if (!this.isHumanTurn || this.phase === 'HAND_OVER') return;
    this.isHumanTurn = false;
    this.playerFold(0);
  }

  onHumanCheck() {
    if (!this.isHumanTurn || this.phase === 'HAND_OVER') return;
    const callAmt = Math.max(0, this.currentBet - this.players[0].bet);
    if (callAmt > 0) return; // Can't check if there's a bet to call
    this.isHumanTurn = false;
    this.playerCheck(0);
  }

  onHumanCall() {
    if (!this.isHumanTurn || this.phase === 'HAND_OVER') return;
    const callAmt = Math.max(0, this.currentBet - this.players[0].bet);
    if (callAmt === 0) {
      this.onHumanCheck();
      return;
    }
    this.isHumanTurn = false;
    this.playerCall(0);
  }

  onHumanRaise(amount) {
    if (!this.isHumanTurn || this.phase === 'HAND_OVER') return;
    this.isHumanTurn = false;
    this.playerRaise(0, amount);
  }

  // ── REBUY SYSTEM ──

  handleRebuy() {
    if (!this.bankrollManager) {
      if (this.ui) this.ui.showToast('⚠️ Bankroll manager unavailable');
      return false;
    }

    const availableCash = this.bankrollManager.getCash();
    if (availableCash <= 0) {
      const totalAnimalVal = this.bankrollManager.getTotalAnimalValue ? this.bankrollManager.getTotalAnimalValue() : 0;
      if (totalAnimalVal > 0) {
        if (this.ui) {
          this.ui.showToast('🐾 No liquid cash! Select an animal trophy below to pawn for chips!');
          this.ui.setAnnouncement('Pawn an animal trophy to reload your stack and continue playing!');
          if (this.ui.openAnimalRebuyDrawer) {
            this.ui.openAnimalRebuyDrawer();
          }
        }
        return false;
      }

      if (this.ui) {
        this.ui.showToast('💸 Out of bankroll cash and trophies! Return to lobby.');
        this.ui.setAnnouncement('No cash or trophies left! Return to lobby to earn coins.');
      }
      return false;
    }

    // Default rebuy amount: table buy-in stack or remaining cash
    const targetRebuy = this.buyInChips || 500;
    const rebuyAmount = Math.min(availableCash, targetRebuy);

    this.bankrollManager.deductCash(rebuyAmount);
    this.players[0].chips += rebuyAmount;

    if (this.onRebuy) {
      this.onRebuy(rebuyAmount);
    }

    if (this.sound && this.sound.playCoin) {
      this.sound.playCoin();
    }

    if (this.table3D) {
      this.table3D.updateChipStack(0, this.players[0].chips);
    }

    if (this.ui) {
      this.ui.showToast(`💰 Rebuy successful! +$${rebuyAmount} chips added!`);
      this.ui.setAnnouncement(`Rebought $${rebuyAmount} chips. Stack: $${this.players[0].chips}`);
      this.ui.updatePokerUI(this);
    }

    return true;
  }

  // ── CASH OUT ON EXIT ──

  cashOut() {
    if (this.aiTimeoutId) clearTimeout(this.aiTimeoutId);
    if (this.nextHandTimeoutId) clearTimeout(this.nextHandTimeoutId);

    // Direct 1:1 chips settlement
    return this.players[0].chips;
  }
}
