// ============================================================================
// POKER UI — On-Screen HUD Overlay for 3D Poker Table
// Cards display, action buttons, raise slider, opponent status, and mafia banter
// ============================================================================

import { SUIT_SYMBOLS, SUIT_COLORS, evaluateBestHand } from './PokerHandEval.js';
import { ANIMAL_TROPHIES } from './pokerTablesConfig.js';

export class PokerUI {
  constructor() {
    this.container = document.getElementById('poker-screen');
    this.game = null;
    this.onExitCallback = null;

    // Cache elements
    this.potDisplay = document.getElementById('poker-pot-value');
    this.currentBetDisplay = document.getElementById('poker-current-bet-value');
    this.announcementBar = document.getElementById('poker-announcement');
    this.communityCardsContainer = document.getElementById('poker-community-cards');
    this.playerHandContainer = document.getElementById('poker-player-hand');
    this.playerHandRank = document.getElementById('poker-hand-rank-name');

    // Action buttons & containers
    this.inHandActions = document.getElementById('poker-in-hand-actions');
    this.handOverActions = document.getElementById('poker-hand-over-actions');
    this.foldBtn = document.getElementById('poker-fold-btn');
    this.checkCallBtn = document.getElementById('poker-check-call-btn');
    this.raiseBtn = document.getElementById('poker-raise-btn');
    this.raiseSlider = document.getElementById('poker-raise-slider');
    this.raiseAmountValue = document.getElementById('poker-raise-amount-val');
    this.nextHandBtn = document.getElementById('poker-next-hand-btn');
    this.handOverRebuyBtn = document.getElementById('poker-hand-over-rebuy-btn');
    this.rebuyBtn = document.getElementById('poker-rebuy-btn');
    this.exitBtn = document.getElementById('poker-exit-btn');
    this.getChipsBtn = document.getElementById('poker-get-chips-btn');
    this.onGetChipsCallback = null;

    // Quick raise presets
    this.presetMinBtn = document.getElementById('poker-preset-min');
    this.preset2xBtn = document.getElementById('poker-preset-2x');
    this.presetPotBtn = document.getElementById('poker-preset-pot');
    this.presetAllInBtn = document.getElementById('poker-preset-allin');

    // Opponent player plaques
    this.playerPlaques = [
      document.getElementById('poker-plaque-0'),
      document.getElementById('poker-plaque-1'),
      document.getElementById('poker-plaque-2'),
      document.getElementById('poker-plaque-3')
    ];

    // Speech bubbles for characters
    this.speechBubbles = [
      null, // player
      document.getElementById('poker-speech-1'), // DUDU
      document.getElementById('poker-speech-2'), // ALON
      document.getElementById('poker-speech-3')  // KOBI
    ];

    // Animal Trophy Wager Drawer elements
    this.animalWagerToggleBtn = document.getElementById('poker-animal-wager-toggle');
    this.animalWagerDrawer = document.getElementById('poker-animal-wager-drawer');
    this.animalShelf = document.getElementById('poker-animal-shelf');
    this.animalCountBadge = document.getElementById('poker-animal-count-badge');
    this.committedAnimalsContainer = document.getElementById('poker-committed-animals');

    this.quoteTimeouts = [null, null, null, null];
    this.renderedCommunityCards = ['', '', '', '', ''];
    this.renderedHoleCardsKey = '';
  }

  resetCardsCache() {
    this.renderedCommunityCards = ['', '', '', '', ''];
    this.renderedHoleCardsKey = '';
    if (this.communityCardsContainer) {
      this.communityCardsContainer.innerHTML = '';
      for (let i = 0; i < 5; i++) {
        const emptySlot = document.createElement('div');
        emptySlot.className = 'poker-card card-slot-empty';
        emptySlot.innerHTML = `<span class="slot-number">${i + 1}</span>`;
        this.communityCardsContainer.appendChild(emptySlot);
      }
    }
    if (this.playerHandContainer) {
      this.playerHandContainer.innerHTML = '';
    }
    if (this.playerHandRank) {
      this.playerHandRank.textContent = '';
    }

    // Clear opponent showdown boxes
    for (let idx = 1; idx < this.playerPlaques.length; idx++) {
      const plaque = this.playerPlaques[idx];
      if (!plaque) continue;
      const showdownBox = plaque.querySelector('.plaque-showdown-box');
      if (showdownBox) {
        showdownBox.classList.add('hidden');
        showdownBox.classList.remove('winner');
        const cardsRow = showdownBox.querySelector('.showdown-cards-row');
        if (cardsRow) cardsRow.innerHTML = '';
        const rankEl = showdownBox.querySelector('.showdown-hand-rank');
        if (rankEl) rankEl.textContent = '';
      }
    }
  }

  updateRaiseButtonText() {
    if (!this.raiseBtn || !this.raiseSlider) return;
    const sliderVal = parseInt(this.raiseSlider.value, 10);
    const maxVal = parseInt(this.raiseSlider.max, 10);
    const isAllIn = sliderVal >= maxVal;
    this.raiseBtn.textContent = isAllIn ? '🔥 ALL-IN!' : 'RAISE';
  }

  setupTableTheme(tableConfig, pledgedAnimals = {}) {
    const roomTitle = document.getElementById('poker-room-title');
    const roomSub = document.getElementById('poker-room-sub');
    if (tableConfig) {
      if (roomTitle) roomTitle.textContent = tableConfig.name.toUpperCase();
      if (roomSub) roomSub.textContent = `BLINDS: $${tableConfig.smallBlind} / $${tableConfig.bigBlind}`;
    }

    const pledgedContainer = document.getElementById('poker-player-pledged-badges');
    if (pledgedContainer) {
      pledgedContainer.innerHTML = '';
      for (const [key, count] of Object.entries(pledgedAnimals)) {
        if (count > 0) {
          const meta = ANIMAL_TROPHIES[key];
          if (meta) {
            const badge = document.createElement('div');
            badge.className = 'pledged-mini-badge';
            badge.innerHTML = `${meta.icon} x${count} (+$${meta.chipValue * count})`;
            pledgedContainer.appendChild(badge);
          }
        }
      }
    }
  }

  bindEvents(pokerGame, onExit, onGetChips = null) {
    this.game = pokerGame;
    this.onExitCallback = onExit;
    this.onGetChipsCallback = onGetChips;

    if (this.foldBtn) {
      this.foldBtn.onclick = () => {
        if (this.game) this.game.onHumanFold();
      };
    }

    if (this.checkCallBtn) {
      this.checkCallBtn.onclick = () => {
        if (this.game) this.game.onHumanCall();
      };
    }

    if (this.raiseBtn) {
      this.raiseBtn.onclick = () => {
        if (!this.game) return;
        const human = this.game.players[0];
        if (human.chips + human.bet <= this.game.currentBet) {
          this.game.onHumanCall();
          return;
        }
        if (this.raiseSlider) {
          const val = parseInt(this.raiseSlider.value, 10);
          this.game.onHumanRaise(val);
        }
      };
    }

    if (this.raiseSlider) {
      this.raiseSlider.oninput = () => {
        if (this.raiseAmountValue) {
          this.raiseAmountValue.textContent = this.raiseSlider.value;
        }
        this.updateRaiseButtonText();
      };
    }

    // Quick raise presets
    if (this.presetMinBtn) {
      this.presetMinBtn.onclick = () => {
        if (!this.game || !this.raiseSlider) return;
        const minVal = parseInt(this.raiseSlider.min, 10);
        this.raiseSlider.value = minVal;
        if (this.raiseAmountValue) this.raiseAmountValue.textContent = minVal;
        this.updateRaiseButtonText();
      };
    }

    if (this.preset2xBtn) {
      this.preset2xBtn.onclick = () => {
        if (!this.game || !this.raiseSlider) return;
        const currentB = Math.max(this.game.bigBlind, this.game.currentBet);
        const val = Math.min(parseInt(this.raiseSlider.max, 10), currentB * 2);
        this.raiseSlider.value = val;
        if (this.raiseAmountValue) this.raiseAmountValue.textContent = val;
        this.updateRaiseButtonText();
      };
    }

    if (this.presetPotBtn) {
      this.presetPotBtn.onclick = () => {
        if (!this.game || !this.raiseSlider) return;
        const val = Math.min(parseInt(this.raiseSlider.max, 10), Math.max(parseInt(this.raiseSlider.min, 10), this.game.pot));
        this.raiseSlider.value = val;
        if (this.raiseAmountValue) this.raiseAmountValue.textContent = val;
        this.updateRaiseButtonText();
      };
    }

    if (this.presetAllInBtn) {
      this.presetAllInBtn.onclick = () => {
        if (!this.game) return;
        const human = this.game.players[0];
        const callAmount = Math.max(0, this.game.currentBet - human.bet);
        if (human.chips <= callAmount) {
          if (this.game.isHumanTurn && !human.folded && !human.allIn) {
            this.game.onHumanCall();
          }
          return;
        }
        if (!this.raiseSlider) return;
        const maxVal = parseInt(this.raiseSlider.max, 10);
        this.raiseSlider.value = maxVal;
        if (this.raiseAmountValue) this.raiseAmountValue.textContent = maxVal;
        this.updateRaiseButtonText();
      };
    }

    if (this.nextHandBtn) {
      this.nextHandBtn.onclick = () => {
        if (this.game) this.game.startNewHand();
      };
    }

    if (this.rebuyBtn) {
      this.rebuyBtn.onclick = () => {
        if (this.game && this.game.handleRebuy) this.game.handleRebuy();
      };
    }

    if (this.handOverRebuyBtn) {
      this.handOverRebuyBtn.onclick = () => {
        if (!this.game) return;
        const bm = this.game.bankrollManager;
        const cash = bm ? bm.getCash() : 0;
        const animalVal = bm && bm.getTotalAnimalValue ? bm.getTotalAnimalValue() : 0;
        if (cash <= 0 && animalVal <= 0) {
          if (this.onExitCallback) this.onExitCallback();
          return;
        }
        if (this.game.handleRebuy) this.game.handleRebuy();
      };
    }

    if (this.exitBtn) {
      this.exitBtn.onclick = () => {
        if (this.onExitCallback) this.onExitCallback();
      };
    }

    if (this.getChipsBtn) {
      this.getChipsBtn.onclick = () => {
        if (this.onGetChipsCallback) this.onGetChipsCallback();
      };
    }

    if (this.animalWagerToggleBtn) {
      this.animalWagerToggleBtn.onclick = () => {
        if (this.animalWagerDrawer) {
          const isHidden = this.animalWagerDrawer.classList.toggle('hidden');
          if (!isHidden) {
            const titleEl = document.getElementById('poker-animal-drawer-title');
            const subEl = document.getElementById('poker-animal-drawer-sub');
            if (titleEl) titleEl.textContent = 'PICK ANIMAL TROPHY TO BET';
            if (subEl) subEl.textContent = 'Adds chip value to bet & throws 3D medallion';
          }
          this.updateAnimalWagerUI();
        }
      };
    }
  }

  openAnimalRebuyDrawer() {
    if (this.animalWagerDrawer) {
      this.animalWagerDrawer.classList.remove('hidden');
    }
    const titleEl = document.getElementById('poker-animal-drawer-title');
    const subEl = document.getElementById('poker-animal-drawer-sub');
    if (titleEl) titleEl.textContent = 'PAWN ANIMAL TROPHY FOR CHIPS';
    if (subEl) subEl.textContent = 'Pawn a trophy to reload your stack and get back in the hand';
    this.updateAnimalWagerUI();
  }

  show() {
    if (this.container) this.container.classList.remove('hidden');
  }

  hide() {
    if (this.container) this.container.classList.add('hidden');
  }

  setAnnouncement(text) {
    if (this.announcementBar) {
      this.announcementBar.textContent = text;
      this.announcementBar.classList.remove('flash');
      void this.announcementBar.offsetWidth;
      this.announcementBar.classList.add('flash');
    }
  }

  showToast(text) {
    this.setAnnouncement(text);
  }

  showCharacterQuote(playerIndex, quote) {
    const bubble = this.speechBubbles[playerIndex];
    if (!bubble) return;

    const textEl = bubble.querySelector('.poker-speech-text');
    if (textEl) textEl.textContent = `"${quote}"`;

    bubble.classList.remove('hidden');
    bubble.classList.remove('pop');
    void bubble.offsetWidth;
    bubble.classList.add('pop');

    if (this.quoteTimeouts[playerIndex]) {
      clearTimeout(this.quoteTimeouts[playerIndex]);
    }

    this.quoteTimeouts[playerIndex] = setTimeout(() => {
      bubble.classList.add('hidden');
    }, 4200);
  }

  renderCardElement(card, faceDown = false) {
    const div = document.createElement('div');
    div.className = `poker-card ${faceDown ? 'card-back' : 'card-front'}`;

    if (faceDown) {
      div.innerHTML = `<div class="card-back-pattern">♠</div>`;
      return div;
    }

    const suitColor = SUIT_COLORS[card.suit] || '#ef4444';
    const suitSymbol = SUIT_SYMBOLS[card.suit] || '♥';

    div.innerHTML = `
      <div class="card-corner top-left" style="color: ${suitColor}">
        <span class="card-rank">${card.rank}</span>
        <span class="card-suit">${suitSymbol}</span>
      </div>
      <div class="card-center" style="color: ${suitColor}">
        <span class="card-big-suit">${suitSymbol}</span>
      </div>
      <div class="card-corner bottom-right" style="color: ${suitColor}">
        <span class="card-rank">${card.rank}</span>
        <span class="card-suit">${suitSymbol}</span>
      </div>
    `;

    return div;
  }

  updatePokerUI(game) {
    if (!game) return;

    // ── Pot & Bets ──
    if (this.potDisplay) this.potDisplay.textContent = `$${game.pot}`;
    if (this.currentBetDisplay) this.currentBetDisplay.textContent = `$${game.currentBet}`;

    // ── Community Cards (Differential Update: Never Re-render Revealed Cards) ──
    if (this.communityCardsContainer) {
      for (let i = 0; i < 5; i++) {
        if (i < game.communityCards.length) {
          const card = game.communityCards[i];
          const cardKey = `${card.rank}_${card.suit}`;
          if (this.renderedCommunityCards[i] !== cardKey) {
            this.renderedCommunityCards[i] = cardKey;
            const cardEl = this.renderCardElement(card, false);
            cardEl.classList.add('deal-anim');
            const existingChild = this.communityCardsContainer.children[i];
            if (existingChild) {
              this.communityCardsContainer.replaceChild(cardEl, existingChild);
            } else {
              this.communityCardsContainer.appendChild(cardEl);
            }
          }
        } else {
          if (this.renderedCommunityCards[i] !== 'empty') {
            this.renderedCommunityCards[i] = 'empty';
            const emptySlot = document.createElement('div');
            emptySlot.className = 'poker-card card-slot-empty';
            emptySlot.innerHTML = `<span class="slot-number">${i + 1}</span>`;
            const existingChild = this.communityCardsContainer.children[i];
            if (existingChild) {
              this.communityCardsContainer.replaceChild(emptySlot, existingChild);
            } else {
              this.communityCardsContainer.appendChild(emptySlot);
            }
          }
        }
      }
    }

    // ── Player Hole Cards (Cached, No Re-rendering on Bets) ──
    const human = game.players[0];
    const holeCardsKey = human.hand.map(c => `${c.rank}_${c.suit}`).join('|');
    if (this.renderedHoleCardsKey !== holeCardsKey && this.playerHandContainer) {
      this.renderedHoleCardsKey = holeCardsKey;
      this.playerHandContainer.innerHTML = '';
      human.hand.forEach(card => {
        const cardEl = this.renderCardElement(card, false);
        this.playerHandContainer.appendChild(cardEl);
      });
    }

    if (this.playerHandContainer) {
      this.playerHandContainer.classList.toggle('folded-hand', !!human.folded);
    }

    if (this.playerHandRank) {
      if (human.folded) {
        this.playerHandRank.textContent = 'FOLDED';
      } else if (human.hand.length === 2) {
        const allCards = [...human.hand, ...game.communityCards];
        if (allCards.length >= 5) {
          const evaluation = evaluateBestHand(allCards);
          this.playerHandRank.textContent = evaluation ? `Hand: ${evaluation.handName}` : '';
        } else {
          this.playerHandRank.textContent = `Cards: ${human.hand.map(c => c.rank + SUIT_SYMBOLS[c.suit]).join(' ')}`;
        }
      } else {
        this.playerHandRank.textContent = '';
      }
    }

    // ── Player Plaques (Status, Chips, Bets) ──
    game.players.forEach((p, idx) => {
      const plaque = this.playerPlaques[idx];
      if (!plaque) return;

      const chipsEl = plaque.querySelector('.plaque-chips');
      const betEl = plaque.querySelector('.plaque-bet');
      const statusEl = plaque.querySelector('.plaque-status');
      const dealerBadge = plaque.querySelector('.plaque-dealer-badge');

      if (chipsEl) chipsEl.textContent = `$${p.chips}`;
      if (betEl) {
        betEl.textContent = p.bet > 0 ? `Bet: $${p.bet}` : '';
        betEl.style.display = p.bet > 0 ? 'inline-block' : 'none';
      }

      // Dealer badge
      if (dealerBadge) {
        dealerBadge.style.display = (idx === game.dealerIndex) ? 'inline-block' : 'none';
      }

      // Active / turn highlight
      plaque.classList.toggle('active-turn', idx === game.activePlayerIndex && game.phase !== 'HAND_OVER');
      plaque.classList.toggle('folded-plaque', p.folded);

      // Status text
      if (statusEl) {
        if (p.folded) {
          statusEl.textContent = 'FOLDED';
          statusEl.className = 'plaque-status status-folded';
        } else if (p.allIn) {
          statusEl.textContent = 'ALL-IN';
          statusEl.className = 'plaque-status status-allin';
        } else if (idx === game.activePlayerIndex && game.phase !== 'HAND_OVER') {
          statusEl.textContent = 'THINKING...';
          statusEl.className = 'plaque-status status-thinking';
        } else {
          statusEl.textContent = '';
          statusEl.className = 'plaque-status';
        }
      }
    });

    // ── Opponents Showdown Display (Cards & Hand Ranking on Screen) ──
    for (let idx = 1; idx < game.players.length; idx++) {
      const p = game.players[idx];
      const plaque = this.playerPlaques[idx];
      if (!plaque) continue;

      const showdownBox = plaque.querySelector('.plaque-showdown-box');
      if (!showdownBox) continue;

      // CRITICAL: A folded player MUST NEVER show cards under any circumstances!
      if (!p.folded && p.showCards && p.hand && p.hand.length === 2 && p.showdownEval) {
        showdownBox.classList.remove('hidden');
        showdownBox.classList.toggle('winner', !!p.isWinner);

        const cardsRow = showdownBox.querySelector('.showdown-cards-row');
        const rankEl = showdownBox.querySelector('.showdown-hand-rank');

        if (cardsRow) {
          cardsRow.innerHTML = '';
          p.hand.forEach(card => {
            const cardEl = this.renderCardElement(card, false);
            cardEl.classList.add('card-mini');
            cardsRow.appendChild(cardEl);
          });
        }

        if (rankEl) {
          const winTag = p.isWinner ? '🏆 ' : '';
          rankEl.textContent = `${winTag}${p.showdownEval.handName}`;
        }
      } else {
        showdownBox.classList.add('hidden');
        showdownBox.classList.remove('winner');
        const cardsRow = showdownBox.querySelector('.showdown-cards-row');
        if (cardsRow) cardsRow.innerHTML = '';
        const rankEl = showdownBox.querySelector('.showdown-hand-rank');
        if (rankEl) rankEl.textContent = '';
      }
    }

    // ── Human Action Controls ──
    const isHumanTurn = game.isHumanTurn && game.phase !== 'HAND_OVER' && !human.folded && !human.allIn;
    const callAmount = Math.max(0, game.currentBet - human.bet);
    const canCheck = callAmount === 0;

    if (this.foldBtn) {
      this.foldBtn.disabled = !isHumanTurn;
      this.foldBtn.textContent = 'FOLD';
    }

    if (this.checkCallBtn) {
      this.checkCallBtn.disabled = !isHumanTurn;
      if (canCheck) {
        this.checkCallBtn.textContent = 'CHECK';
        this.checkCallBtn.className = 'poker-btn btn-call btn-check';
      } else if (human.chips <= callAmount) {
        this.checkCallBtn.textContent = `🔥 ALL-IN ($${human.chips})`;
        this.checkCallBtn.className = 'poker-btn btn-call btn-allin';
      } else {
        this.checkCallBtn.textContent = `CALL $${callAmount}`;
        this.checkCallBtn.className = 'poker-btn btn-call';
      }
    }

    // Raise slider bounds
    const minRaiseTotal = Math.max(game.bigBlind * 2, game.currentBet + game.minRaise);
    const minSlider = Math.min(human.chips + human.bet, minRaiseTotal);
    const maxSlider = human.chips + human.bet;

    if (this.raiseSlider) {
      this.raiseSlider.min = minSlider;
      this.raiseSlider.max = maxSlider;
      this.raiseSlider.disabled = !isHumanTurn || maxSlider <= game.currentBet;

      if (!isHumanTurn || parseInt(this.raiseSlider.value, 10) < minSlider) {
        this.raiseSlider.value = minSlider;
      }
      if (this.raiseAmountValue) {
        this.raiseAmountValue.textContent = this.raiseSlider.value;
      }
    }

    if (this.raiseBtn) {
      if (maxSlider <= game.currentBet) {
        this.raiseBtn.disabled = !isHumanTurn || human.chips <= 0;
        this.raiseBtn.textContent = '🔥 ALL-IN!';
      } else {
        this.raiseBtn.disabled = !isHumanTurn;
        const sliderVal = this.raiseSlider ? parseInt(this.raiseSlider.value, 10) : minSlider;
        const isAllInRaise = sliderVal >= maxSlider;
        this.raiseBtn.textContent = isAllInRaise ? '🔥 ALL-IN!' : 'RAISE';
      }
    }

    // Action buttons mode switching (In-hand betting vs Hand-over resolution)
    const isHandOver = game.phase === 'HAND_OVER';
    const isHumanBroke = human.chips < game.bigBlind;
    const bm = game.bankrollManager;
    const cash = bm ? bm.getCash() : 0;
    const animalVal = bm && bm.getTotalAnimalValue ? bm.getTotalAnimalValue() : 0;

    if (this.inHandActions && this.handOverActions) {
      if (isHandOver) {
        this.inHandActions.style.display = 'none';
        this.handOverActions.classList.remove('hidden');
        this.handOverActions.style.display = 'flex';

        if (this.nextHandBtn) {
          if (isHumanBroke) {
            this.nextHandBtn.disabled = true;
            this.nextHandBtn.textContent = 'REBUY TO PLAY';
          } else {
            this.nextHandBtn.disabled = false;
            this.nextHandBtn.textContent = 'NEXT HAND ▶';
          }
        }

        if (this.handOverRebuyBtn) {
          if (cash > 0) {
            this.handOverRebuyBtn.textContent = '💰 REBUY';
            this.handOverRebuyBtn.classList.remove('btn-rebuy-animal');
            this.handOverRebuyBtn.style.display = 'inline-block';
          } else if (animalVal > 0) {
            this.handOverRebuyBtn.textContent = '🐾 REBUY W/ TROPHY';
            this.handOverRebuyBtn.classList.add('btn-rebuy-animal');
            this.handOverRebuyBtn.style.display = 'inline-block';
          } else {
            this.handOverRebuyBtn.textContent = '🏃 LOBBY';
            this.handOverRebuyBtn.classList.remove('btn-rebuy-animal');
            this.handOverRebuyBtn.style.display = 'inline-block';
          }
        }
      } else {
        this.inHandActions.style.display = 'flex';
        this.handOverActions.classList.add('hidden');
        this.handOverActions.style.display = 'none';
      }
    }

    // Bottom-right Rebuy Button state
    if (this.rebuyBtn) {
      const label = this.rebuyBtn.querySelector('.rebuy-label');
      const icon = this.rebuyBtn.querySelector('.rebuy-icon');
      if (cash <= 0 && animalVal > 0) {
        this.rebuyBtn.classList.add('btn-rebuy-animal');
        this.rebuyBtn.title = 'Pawn Animal Trophy for Chips';
        if (label) label.textContent = 'PAWN TROPHY';
        if (icon) icon.textContent = '🐾';
      } else {
        this.rebuyBtn.classList.remove('btn-rebuy-animal');
        this.rebuyBtn.title = 'Rebuy Chips from Bankroll';
        if (label) label.textContent = 'REBUY';
        if (icon) icon.textContent = '💰';
      }
    }

    // Update animal wager display
    this.updateAnimalWagerUI();
  }

  updateRaiseButtonText() {
    if (!this.raiseBtn || !this.raiseSlider) return;
    const val = parseInt(this.raiseSlider.value, 10);
    const maxVal = parseInt(this.raiseSlider.max, 10);
    this.raiseBtn.textContent = val >= maxVal ? '🔥 ALL-IN!' : 'RAISE';
  }

  updateAnimalWagerUI() {
    if (!this.game) return;
    const bm = this.game.bankrollManager;
    const ownedMap = bm ? bm.getAnimals() : {};
    const committedList = this.game.committedAnimalWagers || [];

    // Calculate available count (owned - (buyInPledged + inHandCommitted))
    const availableCounts = { ...ownedMap };
    const buyInPledged = this.game.pledgedAnimals || {};
    for (const [key, count] of Object.entries(buyInPledged)) {
      if (availableCounts[key] > 0) {
        availableCounts[key] = Math.max(0, availableCounts[key] - count);
      }
    }
    committedList.forEach(w => {
      if (availableCounts[w.animalKey] > 0) {
        availableCounts[w.animalKey]--;
      }
    });

    let totalAvailable = 0;
    for (const count of Object.values(availableCounts)) {
      totalAvailable += Math.max(0, count);
    }

    if (this.animalCountBadge) {
      this.animalCountBadge.textContent = totalAvailable;
    }

    // Render active committed animals
    if (this.committedAnimalsContainer) {
      this.committedAnimalsContainer.innerHTML = '';
      committedList.forEach((w, idx) => {
        const meta = ANIMAL_TROPHIES[w.animalKey];
        if (!meta) return;
        const chip = document.createElement('div');
        chip.className = 'committed-animal-chip';
        chip.innerHTML = `
          <span>${meta.icon} +$${w.value}</span>
          <button class="btn-remove-animal" title="Remove animal wager" data-idx="${idx}">✕</button>
        `;
        const removeBtn = chip.querySelector('.btn-remove-animal');
        if (removeBtn) {
          removeBtn.onclick = (e) => {
            e.stopPropagation();
            this.game.uncommitAnimalFromWager(w.animalKey);
          };
        }
        this.committedAnimalsContainer.appendChild(chip);
      });
    }

    // Render animal shelf inside drawer
    if (this.animalShelf) {
      this.animalShelf.innerHTML = '';
      const isHumanBroke = this.game.players[0] && (this.game.players[0].chips < this.game.bigBlind);
      for (const [key, meta] of Object.entries(ANIMAL_TROPHIES)) {
        const count = availableCounts[key] || 0;
        const card = document.createElement('div');
        card.className = `animal-wager-card ${count <= 0 ? 'no-trophy' : ''}`;
        card.innerHTML = `
          <span class="animal-icon">${meta.icon}</span>
          <span class="animal-name">${meta.name.split(' ')[1] || meta.name}</span>
          <span class="animal-val">+$${meta.chipValue}</span>
          <span class="animal-count">x${count}</span>
          ${count > 0 ? `<button class="animal-bet-action">${isHumanBroke ? 'PAWN CHIPS' : '+ BET'}</button>` : `<span class="animal-count">LOCKED</span>`}
        `;

        if (count > 0) {
          const betBtn = card.querySelector('.animal-bet-action');
          if (betBtn) {
            betBtn.onclick = (e) => {
              e.stopPropagation();
              this.game.commitAnimalToWager(key);
            };
          }
        }
        this.animalShelf.appendChild(card);
      }
    }
  }
}

