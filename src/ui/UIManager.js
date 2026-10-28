import { getRandomQuote } from '../config/quotes.js';
import { GTALoadingScreen } from './GTALoadingScreen.js';
import { GAME_STRINGS } from '../config/gameStrings.js';
import { LEVELS_CONFIG } from '../config/levelsConfig.js';
import { ANIMAL_TROPHIES } from '../poker/pokerTablesConfig.js';

export class UIManager {
  constructor() {
    // GTA IV Cinematic Loading Screen
    this.gtaLoading = new GTALoadingScreen();
    this.gtaLoading.start();

    // Screens & Overlays
    this.loadingScreen = document.getElementById('loading-screen');
    this.lobbyScreen = document.getElementById('lobby-screen');
    this.levelsModal = document.getElementById('levels-modal');
    this.hud = document.getElementById('hud');
    this.gameOverScreen = document.getElementById('game-over-screen');
    this.victoryScreen = document.getElementById('victory-screen');
    this.pauseModal = document.getElementById('pause-modal');

    // Pause Elements
    this.hudPauseBtn = document.getElementById('hud-pause-btn');
    this.pauseContinueBtn = document.getElementById('pause-continue-btn');
    this.pauseRetryBtn = document.getElementById('pause-retry-btn');
    this.pauseLobbyBtn = document.getElementById('pause-lobby-btn');
    this.pauseCloseBtn = document.getElementById('pause-close-btn');
    this.pauseStageText = document.getElementById('pause-stage-text');
    this.pauseDistanceText = document.getElementById('pause-distance-text');
    this.pauseCoinsText = document.getElementById('pause-coins-text');

    // Loading elements
    this.loadingBar = document.getElementById('loading-bar-fill');
    this.loadingStatus = document.getElementById('loading-status-text');
    this.startBtn = document.getElementById('start-btn');
    this.transitionSpinner = document.getElementById('transition-spinner');
    this.transitionSpinnerText = document.getElementById('transition-spinner-text');

    // Lobby Elements
    this.lobbyPlayBtn = document.getElementById('lobby-play-btn');
    this.lobbyLevelsBtn = document.getElementById('lobby-levels-btn');
    this.lobbyStoreBtn = document.getElementById('lobby-store-btn');
    this.lobbyPokerBtn = document.getElementById('lobby-poker-btn') || this.lobbyStoreBtn;
    this.lobbyTutorialBtn = document.getElementById('lobby-tutorial-btn');
    this.pokerScreen = document.getElementById('poker-screen');
    this.tutorialModal = document.getElementById('tutorial-modal');
    this.closeTutorialBtn = document.getElementById('tutorial-close-btn');
    this.pauseTutorialBtn = document.getElementById('pause-tutorial-btn');
    this.aboutModal = document.getElementById('about-modal');
    this.lobbyAboutBtn = document.getElementById('lobby-about-btn');
    this.closeAboutBtn = document.getElementById('about-close-btn');
    this.lobbyCoinCounter = document.getElementById('lobby-coin-counter');
    this.gameOverCoinCounter = document.getElementById('game-over-coin-counter');
    this.victoryCoinCounter = document.getElementById('victory-coin-counter');
    this.gameOverPokerBtn = document.getElementById('game-over-poker-btn');
    this.victoryPokerBtn = document.getElementById('victory-poker-btn');
    this.lobbyAudioToggleBtn = document.getElementById('lobby-audio-toggle-btn');
    this.closeLevelsBtn = document.getElementById('close-levels-btn');
    this.startLevel1Btn = document.getElementById('start-level-1-btn');
    this.lobbyCharRank = document.querySelector('.lobby-menu-panel .char-rank');
    this.toastTimeout = null;

    // 1v1 Duel Elements
    this.lobby1v1Btn = document.getElementById('lobby-1v1-btn');
    this.duelHudBar = document.getElementById('duel-hud-bar');
    this.splitScreenDivider = document.getElementById('split-screen-divider');
    this.standardStatsBar = document.getElementById('standard-stats-bar');
    this.p1HeartsHud = document.getElementById('p1-hearts-hud');
    this.p2HeartsHud = document.getElementById('p2-hearts-hud');
    this.p1DmgScore = document.getElementById('p1-dmg-score');
    this.p2DmgScore = document.getElementById('p2-dmg-score');
    this.duelResultModal = document.getElementById('duel-result-modal');
    this.duelResultTitle = document.getElementById('duel-result-title');
    this.duelResultReason = document.getElementById('duel-result-reason');
    this.duelStatP1Dmg = document.getElementById('duel-stat-p1-dmg');
    this.duelStatP2Dmg = document.getElementById('duel-stat-p2-dmg');
    this.duelStatP1Status = document.getElementById('duel-stat-p1-status');
    this.duelStatP2Status = document.getElementById('duel-stat-p2-status');
    this.duelRematchBtn = document.getElementById('duel-rematch-btn');
    this.duelLobbyBtn = document.getElementById('duel-lobby-btn');

    // 1v1 Duel Setup Modal Elements
    this.duelSetupModal = document.getElementById('duel-setup-modal');
    this.closeDuelSetupBtn = document.getElementById('close-duel-setup-btn');
    this.duelCancelBtn = document.getElementById('duel-cancel-btn');
    this.duelStartFightBtn = document.getElementById('duel-start-fight-btn');
    this.duelStagesGrid = document.getElementById('duel-stages-grid');
    this.duelSelectedStageTag = document.getElementById('duel-selected-stage-tag');
    this.duelSelectedLevelId = 1;

    // Speech Bubble Elements
    this.lobbySpeechBubble = document.getElementById('lobby-speech-bubble');
    this.lobbySpeechText = document.getElementById('lobby-speech-text');
    this.gameOverSpeechBubble = document.getElementById('game-over-speech-bubble');
    this.gameOverSpeechText = document.getElementById('game-over-speech-text');
    this.victorySpeechBubble = document.getElementById('victory-speech-bubble');
    this.victorySpeechText = document.getElementById('victory-speech-text');

    // Allow clicking on speech bubbles to cycle/randomize a new quote
    if (this.lobbySpeechBubble) {
      this.lobbySpeechBubble.addEventListener('click', () => {
        const nextQuote = getRandomQuote('lobby');
        this.setSpeechBubble(this.lobbySpeechBubble, this.lobbySpeechText, nextQuote);
      });
    }

    if (this.gameOverSpeechBubble) {
      this.gameOverSpeechBubble.addEventListener('click', () => {
        const nextQuote = getRandomQuote('lose');
        this.setSpeechBubble(this.gameOverSpeechBubble, this.gameOverSpeechText, nextQuote);
      });
    }

    if (this.victorySpeechBubble) {
      this.victorySpeechBubble.addEventListener('click', () => {
        const nextQuote = getRandomQuote('win');
        this.setSpeechBubble(this.victorySpeechBubble, this.victorySpeechText, nextQuote);
      });
    }

    // HUD Elements
    this.bossAvatarIcon = document.getElementById('boss-avatar-icon');
    this.bossNameText = document.getElementById('boss-name-text');
    this.bossHpText = document.getElementById('boss-hp-text');
    this.bossHealthFill = document.getElementById('boss-health-fill');
    this.bossHealthLag = document.getElementById('boss-health-lag');
    this.coinCounter = document.getElementById('coin-counter');
    this.scoreCounter = document.getElementById('score-counter');
    this.audioToggleBtn = document.getElementById('audio-toggle-btn');

    // Buffs
    this.flyBuff = document.getElementById('fly-buff');
    this.flyTimerFill = document.getElementById('fly-timer-fill');
    this.gunBuff = document.getElementById('gun-buff');
    this.shieldBuff = document.getElementById('shield-buff');
    this.shieldTimerFill = document.getElementById('shield-timer-fill');
    this.slowmoBuff = document.getElementById('slowmo-buff');
    this.slowmoTimerFill = document.getElementById('slowmo-timer-fill');
    this.rocketBuff = document.getElementById('rocket-buff');
    this.hitBanner = document.getElementById('hit-banner');

    // Royal Glyphs Card Deck (Levels 3+)
    this.cardsHud = document.getElementById('cards-hud');
    this.cardSlots = {
      A: document.getElementById('card-slot-A'),
      K: document.getElementById('card-slot-K'),
      Q: document.getElementById('card-slot-Q'),
      J: document.getElementById('card-slot-J')
    };

    // Result screens elements
    this.gameOverReason = document.getElementById('game-over-reason');
    this.finalDistance = document.getElementById('final-distance');
    this.finalCoins = document.getElementById('final-coins');
    this.finalMonkeyHp = document.getElementById('final-monkey-hp');
    this.retryBtn = document.getElementById('retry-btn');
    this.gameOverLobbyBtn = document.getElementById('game-over-lobby-btn');
    this.gameOverTopCoins = this.gameOverCoinCounter;

    this.victoryTitleText = document.getElementById('victory-title-text');
    this.victoryStatusTag = document.getElementById('victory-status-tag');
    this.victoryDistance = document.getElementById('victory-distance');
    this.victoryCoins = document.getElementById('victory-coins');
    this.playAgainBtn = document.getElementById('play-again-btn');
    this.victoryNextBtn = document.getElementById('victory-next-btn');
    this.victoryLobbyBtn = document.getElementById('victory-lobby-btn');
    this.victoryTopCoins = this.victoryCoinCounter;

    this.hitBannerTimeout = null;

    // Populate all static and template strings from centralized GAME_STRINGS
    this.populateStaticStrings();

    // Reveal loading title with smooth cinematic fade-in once font and text are ready
    this.revealLoadingTitle();
  }

  setLoadingProgress(percent, message, showButton = true) {
    if (this.loadingBar) this.loadingBar.style.width = `${percent}%`;
    if (this.loadingStatus && message) this.loadingStatus.textContent = message;
    if (this.startBtn) {
      if (percent >= 100 && showButton) {
        this.startBtn.classList.add('ready');
      } else {
        this.startBtn.classList.remove('ready');
      }
    }
  }

  showTransitionSpinner(message = 'ENTERING...') {
    if (this.transitionSpinnerText && message) {
      this.transitionSpinnerText.textContent = message;
    }
    if (this.transitionSpinner) {
      this.transitionSpinner.classList.remove('hidden');
    }
  }

  hideTransitionSpinner() {
    if (this.transitionSpinner) {
      this.transitionSpinner.classList.add('hidden');
    }
  }

  setSpeechBubble(containerEl, textEl, quote) {
    if (!containerEl) return;
    if (!quote || typeof quote !== 'string' || quote.trim().length === 0) {
      containerEl.classList.add('hidden');
      if (textEl) textEl.textContent = '';
      return;
    }

    if (textEl) {
      textEl.textContent = `"${quote}"`;
    }
    containerEl.classList.remove('hidden');

    // Replay entrance animation smoothly
    containerEl.style.animation = 'none';
    void containerEl.offsetWidth;
    containerEl.style.animation = '';
  }

  showLobby(coins = 0, currentLevelConfig = null) {
    this.hideTransitionSpinner();
    if (this.gtaLoading) this.gtaLoading.stop();
    if (this.loadingScreen && !this.loadingScreen.classList.contains('hidden')) {
      this.loadingScreen.classList.add('fade-out');
      setTimeout(() => {
        if (this.loadingScreen) {
          this.loadingScreen.classList.remove('fade-out');
          this.loadingScreen.classList.add('hidden');
        }
      }, 350);
    } else if (this.loadingScreen) {
      this.loadingScreen.classList.add('hidden');
    }
    this.hud.classList.add('hidden');
    this.gameOverScreen.classList.add('hidden');
    this.victoryScreen.classList.add('hidden');
    this.levelsModal.classList.add('hidden');
    if (this.pokerScreen) this.pokerScreen.classList.add('hidden');
    if (this.pauseModal) this.pauseModal.classList.add('hidden');
    if (this.duelHudBar) this.duelHudBar.classList.add('hidden');
    if (this.splitScreenDivider) this.splitScreenDivider.classList.add('hidden');
    if (this.duelResultModal) this.duelResultModal.classList.add('hidden');

    this.updateVaultCounters(coins);
    this.resetBuffs();
    if (this.lobbyScreen) this.lobbyScreen.classList.remove('hidden');

    if (currentLevelConfig && this.lobbyCharRank) {
      this.lobbyCharRank.textContent = `STAGE ${currentLevelConfig.id}: ${currentLevelConfig.name}`;
    }

    // Show randomized speech bubble for lobby character
    const quote = getRandomQuote('lobby');
    this.setSpeechBubble(this.lobbySpeechBubble, this.lobbySpeechText, quote);
  }

  resetBuffs() {
    if (this.flyBuff) this.flyBuff.classList.add('hidden');
    if (this.shieldBuff) this.shieldBuff.classList.add('hidden');
    if (this.slowmoBuff) this.slowmoBuff.classList.add('hidden');
    if (this.gunBuff) this.gunBuff.classList.add('hidden');
    if (this.rocketBuff) this.rocketBuff.classList.add('hidden');
    if (this.flyTimerFill) this.flyTimerFill.style.width = '0%';
    if (this.shieldTimerFill) this.shieldTimerFill.style.width = '0%';
    if (this.slowmoTimerFill) this.slowmoTimerFill.style.width = '0%';
  }

  showPokerScreen() {
    this.hideTransitionSpinner();
    if (this.gtaLoading) this.gtaLoading.stop();
    this.loadingScreen.classList.add('hidden');
    this.lobbyScreen.classList.add('hidden');
    this.hud.classList.add('hidden');
    this.gameOverScreen.classList.add('hidden');
    this.victoryScreen.classList.add('hidden');
    this.levelsModal.classList.add('hidden');
    if (this.aboutModal) this.aboutModal.classList.add('hidden');
    if (this.pauseModal) this.pauseModal.classList.add('hidden');
    if (this.lobbySpeechBubble) this.lobbySpeechBubble.classList.add('hidden');
    if (this.duelResultModal) this.duelResultModal.classList.add('hidden');

    if (this.pokerScreen) this.pokerScreen.classList.remove('hidden');
  }

  hidePokerScreen() {
    if (this.pokerScreen) this.pokerScreen.classList.add('hidden');
  }

  showGameHUD(bossConfig = null) {
    this.hideTransitionSpinner();
    if (this.gtaLoading) this.gtaLoading.stop();
    this.loadingScreen.classList.add('hidden');
    this.lobbyScreen.classList.add('hidden');
    this.levelsModal.classList.add('hidden');
    if (this.aboutModal) this.aboutModal.classList.add('hidden');
    this.gameOverScreen.classList.add('hidden');
    this.victoryScreen.classList.add('hidden');
    if (this.pokerScreen) this.pokerScreen.classList.add('hidden');
    if (this.pauseModal) this.pauseModal.classList.add('hidden');
    if (this.duelHudBar) this.duelHudBar.classList.add('hidden');
    if (this.splitScreenDivider) this.splitScreenDivider.classList.add('hidden');
    if (this.duelResultModal) this.duelResultModal.classList.add('hidden');
    if (this.standardStatsBar) this.standardStatsBar.classList.remove('hidden');

    // Hide speech bubbles during gameplay
    if (this.lobbySpeechBubble) this.lobbySpeechBubble.classList.add('hidden');
    if (this.gameOverSpeechBubble) this.gameOverSpeechBubble.classList.add('hidden');
    if (this.victorySpeechBubble) this.victorySpeechBubble.classList.add('hidden');

    if (bossConfig) {
      if (this.bossAvatarIcon) this.bossAvatarIcon.textContent = bossConfig.animalIcon || '🎯';
      if (this.bossNameText) this.bossNameText.textContent = bossConfig.animalName || 'TARGET';
    }

    this.resetBuffs();
    this.hud.classList.remove('hidden');
  }

  show1v1HUD(bossConfig = null) {
    this.showGameHUD(bossConfig);
    if (this.duelHudBar) this.duelHudBar.classList.remove('hidden');
    if (this.splitScreenDivider) this.splitScreenDivider.classList.remove('hidden');
    if (this.standardStatsBar) this.standardStatsBar.classList.add('hidden');
    if (this.cardsHud) this.cardsHud.classList.add('hidden');
    if (this.duelResultModal) this.duelResultModal.classList.add('hidden');
    this.renderHearts(this.p1HeartsHud, 3);
    this.renderHearts(this.p2HeartsHud, 3);
    if (this.p1DmgScore) this.p1DmgScore.textContent = '0 HP';
    if (this.p2DmgScore) this.p2DmgScore.textContent = '0 HP';
  }

  renderHearts(container, count) {
    if (!container) return;
    const hearts = container.querySelectorAll('.heart');
    hearts.forEach((h, idx) => {
      if (idx < count) {
        h.classList.remove('lost');
      } else {
        h.classList.add('lost');
      }
    });
  }

  update1v1HUD(bossHp, maxBossHp, p1Hearts, p2Hearts, p1Dmg = 0, p2Dmg = 0, bossConfig = null) {
    // Boss Name / Icon update
    if (bossConfig) {
      if (this.bossAvatarIcon && this.bossAvatarIcon.textContent !== bossConfig.animalIcon) {
        this.bossAvatarIcon.textContent = bossConfig.animalIcon;
      }
      if (this.bossNameText && this.bossNameText.textContent !== bossConfig.animalName) {
        this.bossNameText.textContent = bossConfig.animalName;
      }
    }

    // Boss Health Bar
    const hpPercent = Math.max(0, Math.min(100, (bossHp / maxBossHp) * 100));
    if (this.bossHpText) this.bossHpText.textContent = `${Math.ceil(bossHp)} / ${maxBossHp}`;
    if (this.bossHealthFill) this.bossHealthFill.style.width = `${hpPercent}%`;
    if (this.bossHealthLag) this.bossHealthLag.style.width = `${hpPercent}%`;

    // Hearts
    this.renderHearts(this.p1HeartsHud, p1Hearts);
    this.renderHearts(this.p2HeartsHud, p2Hearts);

    // Damage scores
    if (this.p1DmgScore) this.p1DmgScore.textContent = `${p1Dmg} HP`;
    if (this.p2DmgScore) this.p2DmgScore.textContent = `${p2Dmg} HP`;
  }

  show1v1Result(winnerId, winReason, p1Dmg, p2Dmg, p1Died, p2Died) {
    this.resetBuffs();
    if (this.hud) this.hud.classList.add('hidden');
    if (this.duelHudBar) this.duelHudBar.classList.add('hidden');
    if (this.splitScreenDivider) this.splitScreenDivider.classList.add('hidden');

    if (this.duelResultModal) {
      if (this.duelResultTitle) {
        this.duelResultTitle.textContent = (winnerId === 'p2') ? 'KARAKO WINS!' : 'GEORGE WINS!';
        this.duelResultTitle.style.color = (winnerId === 'p2') ? '#f43f5e' : '#38bdf8';
      }
      if (this.duelResultReason) {
        this.duelResultReason.textContent = winReason;
      }
      if (this.duelStatP1Dmg) this.duelStatP1Dmg.textContent = `${p1Dmg} HP`;
      if (this.duelStatP2Dmg) this.duelStatP2Dmg.textContent = `${p2Dmg} HP`;
      if (this.duelStatP1Status) {
        this.duelStatP1Status.textContent = p1Died ? 'WIPED OUT' : 'SURVIVED';
        this.duelStatP1Status.className = `stat-sub ${p1Died ? 'wiped-out' : ''}`;
      }
      if (this.duelStatP2Status) {
        this.duelStatP2Status.textContent = p2Died ? 'WIPED OUT' : 'SURVIVED';
        this.duelStatP2Status.className = `stat-sub ${p2Died ? 'wiped-out' : ''}`;
      }
      this.duelResultModal.classList.remove('hidden');
    }
  }

  hide1v1Result() {
    if (this.duelResultModal) this.duelResultModal.classList.add('hidden');
  }

  showDuelSetupModal(unlockedLevel = 1, selectedLevelId = 1, onSelectLevel = null) {
    this.duelSetupOpenedAt = Date.now();
    if (this.lobbyScreen) this.lobbyScreen.classList.add('hidden');
    if (this.lobbySpeechBubble) this.lobbySpeechBubble.classList.add('hidden');
    if (this.duelSetupModal) {
      this.renderDuelStages(unlockedLevel, selectedLevelId, onSelectLevel);
      this.duelSetupModal.classList.remove('hidden');
    }
  }

  hideDuelSetupModal(force = false) {
    if (!force && (Date.now() - (this.duelSetupOpenedAt || 0) < 250)) return;
    if (this.duelSetupModal) {
      this.duelSetupModal.classList.add('hidden');
    }
  }

  renderDuelStages(unlockedLevel = 1, selectedLevelId = 1, onSelectLevel = null) {
    if (!this.duelStagesGrid) return;
    this.duelSelectedLevelId = selectedLevelId;

    const selectedStage = LEVELS_CONFIG[selectedLevelId] || LEVELS_CONFIG[1];
    if (this.duelSelectedStageTag && selectedStage) {
      this.duelSelectedStageTag.textContent = `STAGE ${selectedStage.id}: ${selectedStage.name} (${selectedStage.animalIcon} ${selectedStage.animalName})`;
    }

    this.duelStagesGrid.innerHTML = Object.values(LEVELS_CONFIG).map(stage => {
      const isLocked = stage.id > unlockedLevel;
      const isSelected = stage.id === this.duelSelectedLevelId;

      if (isLocked) {
        return `
          <div class="duel-stage-card locked" data-level="${stage.id}" title="Stage ${stage.id} (Locked - Pass Stage ${stage.id - 1} First)">
            <span class="duel-stage-icon">🔒</span>
            <span class="duel-stage-lvl">STG ${stage.id}</span>
            <span class="duel-stage-name">${stage.name}</span>
            <span class="duel-stage-hp">HP: ${stage.maxHp}</span>
          </div>
        `;
      } else {
        return `
          <div class="duel-stage-card unlocked ${isSelected ? 'selected' : ''}" data-level="${stage.id}" role="button" tabindex="0" title="Select Stage ${stage.id}: ${stage.name}">
            <span class="duel-stage-icon">${stage.animalIcon}</span>
            <span class="duel-stage-lvl">STG ${stage.id}</span>
            <span class="duel-stage-name">${stage.name}</span>
            <span class="duel-stage-hp">HP: ${stage.maxHp}</span>
          </div>
        `;
      }
    }).join('');

    this.duelStagesGrid.querySelectorAll('.duel-stage-card.unlocked').forEach(card => {
      const stageId = parseInt(card.dataset.level, 10);
      card.addEventListener('click', (e) => {
        if (Date.now() - (this.duelSetupOpenedAt || 0) < 250) return;
        if (e && e.stopPropagation) e.stopPropagation();
        this.duelSelectedLevelId = stageId;
        const curStage = LEVELS_CONFIG[stageId] || LEVELS_CONFIG[1];
        if (this.duelSelectedStageTag && curStage) {
          this.duelSelectedStageTag.textContent = `STAGE ${curStage.id}: ${curStage.name} (${curStage.animalIcon} ${curStage.animalName})`;
        }
        this.duelStagesGrid.querySelectorAll('.duel-stage-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        if (onSelectLevel) onSelectLevel(stageId);
      });
    });
  }

  showLevelsModal() {
    this.levelsModalOpenedAt = Date.now();
    if (this.levelsModal) this.levelsModal.classList.remove('hidden');
  }

  hideLevelsModal(force = false) {
    if (!force && (Date.now() - (this.levelsModalOpenedAt || 0) < 250)) return;
    if (this.levelsModal) this.levelsModal.classList.add('hidden');
  }

  showTutorialModal() {
    if (this.tutorialModal) this.tutorialModal.classList.remove('hidden');
  }

  hideTutorialModal() {
    if (this.tutorialModal) this.tutorialModal.classList.add('hidden');
  }

  showAboutModal() {
    this.aboutModalOpenedAt = Date.now();
    if (this.levelsModal) this.levelsModal.classList.add('hidden');
    if (this.tutorialModal) this.tutorialModal.classList.add('hidden');
    if (this.aboutModal) this.aboutModal.classList.remove('hidden');
  }

  hideAboutModal() {
    if (Date.now() - (this.aboutModalOpenedAt || 0) < 250) return;
    if (this.aboutModal) this.aboutModal.classList.add('hidden');
  }

  showPauseMenu(currentLevelConfig = null, distance = 0, coins = 0) {
    if (this.pauseStageText && currentLevelConfig) {
      this.pauseStageText.textContent = `STAGE ${currentLevelConfig.id}: ${currentLevelConfig.name}`;
    }
    if (this.pauseDistanceText) {
      this.pauseDistanceText.textContent = `${Math.floor(distance)}m`;
    }
    if (this.pauseCoinsText) {
      this.pauseCoinsText.textContent = `🎰 $${coins}`;
    }
    if (this.pauseModal) {
      this.pauseModal.classList.remove('hidden');
    }
  }

  hidePauseMenu() {
    if (this.pauseModal) {
      this.pauseModal.classList.add('hidden');
    }
  }

  updateHUD(coins, distance, bossHp, maxBossHp, flyRemaining, flyDuration, gunActive, shieldRemaining = 0, shieldDuration = 4.5, slowmoRemaining = 0, slowmoDuration = 5.0, rocketActive = false, bossConfig = null) {
    // Coins & Score
    if (this.coinCounter) this.coinCounter.textContent = coins;
    if (this.scoreCounter) this.scoreCounter.textContent = `${Math.floor(distance)}m`;

    // Boss Name / Icon update
    if (bossConfig) {
      if (this.bossAvatarIcon && this.bossAvatarIcon.textContent !== bossConfig.animalIcon) {
        this.bossAvatarIcon.textContent = bossConfig.animalIcon;
      }
      if (this.bossNameText && this.bossNameText.textContent !== bossConfig.animalName) {
        this.bossNameText.textContent = bossConfig.animalName;
      }
    }

    // Boss Health Bar
    const hpPercent = Math.max(0, Math.min(100, (bossHp / maxBossHp) * 100));
    if (this.bossHpText) this.bossHpText.textContent = `${Math.ceil(bossHp)} / ${maxBossHp}`;
    if (this.bossHealthFill) this.bossHealthFill.style.width = `${hpPercent}%`;
    if (this.bossHealthLag) this.bossHealthLag.style.width = `${hpPercent}%`;

    // Fly Timer
    if (flyRemaining > 0 && flyDuration > 0) {
      this.flyBuff.classList.remove('hidden');
      const flyPercent = Math.max(0, Math.min(100, (flyRemaining / flyDuration) * 100));
      this.flyTimerFill.style.width = `${flyPercent}%`;
    } else {
      this.flyBuff.classList.add('hidden');
      if (this.flyTimerFill) this.flyTimerFill.style.width = '0%';
    }

    // Shield Timer
    if (shieldRemaining > 0 && shieldDuration > 0 && this.shieldBuff) {
      this.shieldBuff.classList.remove('hidden');
      const shieldPercent = Math.max(0, Math.min(100, (shieldRemaining / shieldDuration) * 100));
      if (this.shieldTimerFill) this.shieldTimerFill.style.width = `${shieldPercent}%`;
    } else if (this.shieldBuff) {
      this.shieldBuff.classList.add('hidden');
      if (this.shieldTimerFill) this.shieldTimerFill.style.width = '0%';
    }

    // Slow-Mo Timer
    if (slowmoRemaining > 0 && slowmoDuration > 0 && this.slowmoBuff) {
      this.slowmoBuff.classList.remove('hidden');
      const slowmoPercent = Math.max(0, Math.min(100, (slowmoRemaining / slowmoDuration) * 100));
      if (this.slowmoTimerFill) this.slowmoTimerFill.style.width = `${slowmoPercent}%`;
    } else if (this.slowmoBuff) {
      this.slowmoBuff.classList.add('hidden');
      if (this.slowmoTimerFill) this.slowmoTimerFill.style.width = '0%';
    }

    // Gun Ammo / Active
    if (gunActive && this.gunBuff) {
      this.gunBuff.classList.remove('hidden');
    } else if (this.gunBuff) {
      this.gunBuff.classList.add('hidden');
    }

    // Rocket Buff Feedback
    if (rocketActive && this.rocketBuff) {
      this.rocketBuff.classList.remove('hidden');
    } else if (this.rocketBuff) {
      this.rocketBuff.classList.add('hidden');
    }
  }

  showHitFeedback(damage = 20, type = 'bolt') {
    if (!this.hitBanner) return;
    let label;
    if (type === 'celestial') {
      label = `👑 ROYAL FLUSH STRIKE! -${damage} HP`;
    } else if (type === 'bomb') {
      label = `💣 AIR STRIKE DIRECT HIT! -${damage} HP`;
    } else if (type === 'rocket' || type === true) {
      label = `🚀 RPG ROCKET DIRECT HIT! -${damage} HP`;
    } else {
      label = `⚡ BLASTER HIT! -${damage} HP`;
    }
    this.hitBanner.querySelector('.hit-text').textContent = label;
    this.hitBanner.classList.remove('hidden');

    if (this.hitBannerTimeout) clearTimeout(this.hitBannerTimeout);
    this.hitBannerTimeout = setTimeout(() => {
      this.hitBanner.classList.add('hidden');
    }, 750);
  }

  updateCardsHUD(collectedCards, levelId = 1) {
    if (!this.cardsHud) return;
    if (levelId < 3) {
      this.cardsHud.classList.add('hidden');
      return;
    }
    this.cardsHud.classList.remove('hidden');

    ['A', 'K', 'Q', 'J'].forEach(letter => {
      const slot = this.cardSlots[letter];
      if (slot) {
        if (collectedCards && collectedCards[letter]) {
          slot.classList.add('collected');
        } else {
          slot.classList.remove('collected');
        }
      }
    });
  }

  triggerRoyalFlushActivation() {
    if (!this.cardsHud) return;
    this.cardsHud.classList.add('combo-complete');
    this.showToast('👑 ROYAL FLUSH! BOSS STRUCK FOR 50 DMG! +100 CHIPS!', 2500);

    setTimeout(() => {
      if (this.cardsHud) {
        this.cardsHud.classList.remove('combo-complete');
        ['A', 'K', 'Q', 'J'].forEach(letter => {
          this.cardSlots[letter]?.classList.remove('collected');
        });
      }
    }, 1800);
  }

  resetCardsHUD(levelId = 1) {
    if (this.cardsHud) {
      this.cardsHud.classList.remove('combo-complete');
      if (levelId < 3) {
        this.cardsHud.classList.add('hidden');
      } else {
        this.cardsHud.classList.remove('hidden');
      }
      ['A', 'K', 'Q', 'J'].forEach(letter => {
        this.cardSlots[letter]?.classList.remove('collected');
      });
    }
  }

  showToast(message, duration = 1800) {
    let toast = document.getElementById('game-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'game-toast';
      toast.className = 'game-toast hidden';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.remove('hidden');
    toast.classList.remove('toast-fade-out');
    toast.classList.add('toast-fade-in');

    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      toast.classList.remove('toast-fade-in');
      toast.classList.add('toast-fade-out');
      setTimeout(() => toast.classList.add('hidden'), 300);
    }, duration);
  }

  updateVaultCounters(amount, animals = null) {
    if (this.lobbyCoinCounter) this.lobbyCoinCounter.textContent = amount;
    if (this.gameOverCoinCounter) this.gameOverCoinCounter.textContent = amount;
    if (this.victoryCoinCounter) this.victoryCoinCounter.textContent = amount;
    if (this.gameOverTopCoins) this.gameOverTopCoins.textContent = amount;
    if (this.victoryTopCoins) this.victoryTopCoins.textContent = amount;

    if (animals) {
      this.updateAnimalCollection(animals);
    }
  }

  updateAnimalCollection(animals = {}) {
    const containerIds = ['lobby-animal-badges', 'game-over-animal-badges', 'victory-animal-badges'];
    containerIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = Object.entries(ANIMAL_TROPHIES).map(([key, meta]) => {
        const count = animals[key] || 0;
        const hasTrophy = count > 0;
        return `
          <div class="animal-trophy-pill ${hasTrophy ? 'has-trophy' : 'empty'}" 
               title="${meta.name} (Stage ${meta.level}) — Count: ${count} | Collateral Value: ${meta.chipValue * Math.max(1, count)}">
            <span class="pill-icon">${meta.icon}</span>
            <span class="pill-count">x${count}</span>
          </div>
        `;
      }).join('');
    });
  }

  showGameOver(reason, distance, coins, bossHp, bossConfig = null, vaultCoins = null) {
    this.loadingScreen.classList.add('hidden');
    this.hud.classList.add('hidden');
    this.lobbyScreen.classList.add('hidden');
    this.victoryScreen.classList.add('hidden');
    this.levelsModal.classList.add('hidden');
    if (this.pauseModal) this.pauseModal.classList.add('hidden');

    if (this.gameOverReason) {
      const defaultReason = GAME_STRINGS.gameOver?.defaultReason || '⚠️ You were lost in the jungle!';
      const prefix = GAME_STRINGS.gameOver?.obstacleReasonPrefix || '⚠️ ';
      this.gameOverReason.textContent = reason ? `${prefix}${reason}` : defaultReason;
    }
    if (this.finalDistance) this.finalDistance.textContent = `${Math.floor(distance)}m`;
    if (this.finalCoins) this.finalCoins.textContent = coins;
    const finalVault = vaultCoins !== null ? vaultCoins : coins;
    if (this.gameOverCoinCounter) this.gameOverCoinCounter.textContent = finalVault;
    if (this.gameOverTopCoins) this.gameOverTopCoins.textContent = finalVault;
    if (this.finalMonkeyHp) {
      this.finalMonkeyHp.textContent = `${Math.ceil(bossHp)} HP`;
    }

    // Show randomized defeat speech bubble
    const quote = getRandomQuote('lose');
    this.setSpeechBubble(this.gameOverSpeechBubble, this.gameOverSpeechText, quote);

    this.gameOverScreen.classList.remove('hidden');
  }

  showVictory(distance, coins, levelConfig = null, isLastLevel = false, vaultCoins = null) {
    this.loadingScreen.classList.add('hidden');
    this.hud.classList.add('hidden');
    this.lobbyScreen.classList.add('hidden');
    this.gameOverScreen.classList.add('hidden');
    this.levelsModal.classList.add('hidden');
    if (this.pauseModal) this.pauseModal.classList.add('hidden');

    if (this.victoryDistance) this.victoryDistance.textContent = `${Math.floor(distance)}m`;
    if (this.victoryCoins) this.victoryCoins.textContent = coins;
    const finalVault = vaultCoins !== null ? vaultCoins : coins;
    if (this.victoryCoinCounter) this.victoryCoinCounter.textContent = finalVault;
    if (this.victoryTopCoins) this.victoryTopCoins.textContent = finalVault;

    if (levelConfig) {
      if (this.victoryTitleText) {
        this.victoryTitleText.innerHTML = `${levelConfig.animalName}<br>DEFEATED!`;
      }
      if (this.victoryStatusTag) {
        this.victoryStatusTag.textContent = levelConfig.speechQuoteWin || `Stage ${levelConfig.id} Victory!`;
      }
    }

    if (this.victoryNextBtn) {
      if (isLastLevel) {
        this.victoryNextBtn.style.display = 'none';
      } else {
        this.victoryNextBtn.style.display = 'inline-flex';
        this.victoryNextBtn.textContent = `NEXT: STAGE ${(levelConfig ? levelConfig.id + 1 : 2)} ▶`;
      }
    }

    // Show randomized victory speech bubble
    const quote = getRandomQuote('win');
    this.setSpeechBubble(this.victorySpeechBubble, this.victorySpeechText, quote);

    this.victoryScreen.classList.remove('hidden');
  }

  updateAudioButtons(musicActive, sfxActive) {
    const musicBtns = document.querySelectorAll('.music-btn');
    musicBtns.forEach(btn => {
      if (musicActive) {
        btn.classList.remove('muted');
        btn.title = 'Mute Music';
        btn.setAttribute('aria-label', 'Mute Music');
      } else {
        btn.classList.add('muted');
        btn.title = 'Unmute Music';
        btn.setAttribute('aria-label', 'Unmute Music');
      }
    });

    const sfxBtns = document.querySelectorAll('.sfx-btn');
    sfxBtns.forEach(btn => {
      if (sfxActive) {
        btn.classList.remove('muted');
        btn.textContent = '🔊';
        btn.title = 'Mute Sound Effects';
        btn.setAttribute('aria-label', 'Mute Sound Effects');
      } else {
        btn.classList.add('muted');
        btn.textContent = '🔇';
        btn.title = 'Unmute Sound Effects';
        btn.setAttribute('aria-label', 'Unmute Sound Effects');
      }
    });
  }

  dismissAudioHint() {
    const hints = document.querySelectorAll('.audio-hint-pill');
    hints.forEach(hint => {
      hint.classList.add('dismissed');
      setTimeout(() => {
        hint.style.display = 'none';
      }, 450);
    });
  }

  // --- Centralized Game String Injection Engine ---

  resolveString(path) {
    if (!path) return null;
    const parts = path.split('.');
    let current = GAME_STRINGS;
    for (const part of parts) {
      if (current && current[part] !== undefined) {
        current = current[part];
      } else {
        return null;
      }
    }
    return current;
  }

  populateStaticStrings() {
    // 1. Plain text bindings (renders HTML if string contains <br>)
    document.querySelectorAll('[data-text]').forEach(el => {
      const val = this.resolveString(el.dataset.text);
      if (val !== null && typeof val === 'string') {
        if (val.includes('<br>') || val.includes('<br/>') || val.includes('<br />')) {
          el.innerHTML = val;
        } else {
          el.textContent = val;
        }
      }
    });

    // 2. HTML text bindings
    document.querySelectorAll('[data-html]').forEach(el => {
      const val = this.resolveString(el.dataset.html);
      if (val !== null && typeof val === 'string') {
        el.innerHTML = val;
      }
    });

    // 3. Browser Tab Title
    if (GAME_STRINGS.branding?.browserTitle) {
      document.title = GAME_STRINGS.branding.browserTitle;
    }

    // 4. Dynamically populate levels grid
    this.renderLevelsGrid(1, 1);
  }

  async revealLoadingTitle() {
    const badge = document.querySelector('.gta-title-badge');
    if (!badge) return;

    if (document.fonts && document.fonts.load) {
      try {
        await Promise.race([
          Promise.all([
            document.fonts.load('1em Pricedown'),
            document.fonts.ready
          ]),
          new Promise(r => setTimeout(r, 200))
        ]);
      } catch (e) {}
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        badge.classList.add('visible');
      });
    });
  }

  renderLevelsGrid(unlockedLevel = 1, currentLevelId = 1, onSelectLevel = null) {
    if (onSelectLevel) {
      this.onSelectLevelHandler = onSelectLevel;
    }
    const handler = onSelectLevel || this.onSelectLevelHandler;

    const grid = document.querySelector('.levels-grid');
    if (!grid) return;

    grid.innerHTML = Object.values(LEVELS_CONFIG).map(stage => {
      const isLocked = stage.id > unlockedLevel;
      const isCurrent = stage.id === currentLevelId;

      if (isLocked) {
        return `
          <div class="level-card level-locked" data-level="${stage.id}">
            <div class="level-badge locked-badge">🔒 ${stage.badge}</div>
            <div class="level-avatar-badge">${stage.animalIcon}</div>
            <h3 class="level-name">${stage.name}</h3>
            <div class="level-stars locked-stars">${stage.stars}</div>
            <div class="level-hp">HP: ${stage.maxHp}</div>
            <p class="level-desc">${stage.description}</p>
            <span class="locked-text">🔒 LOCKED</span>
          </div>
        `;
      } else {
        return `
          <div class="level-card level-active ${isCurrent ? 'current-active' : ''}" data-level="${stage.id}" role="button" tabindex="0" title="${isCurrent ? 'Play Stage ' + stage.id : 'Select & Play Stage ' + stage.id}">
            <div class="level-badge ${isCurrent ? 'current-badge' : ''}">${stage.badge}</div>
            <div class="level-avatar-badge">${stage.animalIcon}</div>
            <h3 class="level-name">${stage.name}</h3>
            <div class="level-stars">${stage.stars}</div>
            <div class="level-hp">HP: ${stage.maxHp}</div>
            <p class="level-desc">${stage.description}</p>
            <button class="btn btn-primary level-start-btn" id="start-level-${stage.id}-btn" data-level="${stage.id}">
              ${isCurrent ? '▶ PLAY STAGE' : '▶ SELECT & PLAY'}
            </button>
          </div>
        `;
      }
    }).join('');

    // Re-bind stage 1 start button reference
    this.startLevel1Btn = document.getElementById('start-level-1-btn');

    // Bind selection handlers for all unlocked stages (card-wide + button click)
    if (handler) {
      grid.querySelectorAll('.level-card.level-active').forEach(card => {
        const stageId = parseInt(card.dataset.level, 10);
        let lastTrigger = 0;
        const triggerSelect = (e) => {
          const now = Date.now();
          if (now - (this.levelsModalOpenedAt || 0) < 250) return;
          if (now - lastTrigger < 300) return;
          lastTrigger = now;
          if (e && e.stopPropagation) e.stopPropagation();
          handler(stageId);
        };
        card.addEventListener('click', triggerSelect);
      });
    }
  }
}
