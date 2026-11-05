import './style.css';
import './mobile.css';
import * as THREE from 'three';
import { SceneManager } from './core/SceneManager.js';
import { AudioManager } from './core/AudioManager.js';
import { InputManager } from './core/InputManager.js';
import { Player } from './entities/Player.js';
import { createBossForLevel } from './entities/AnimalBosses.js';
import { ProjectileManager } from './entities/Projectiles.js';
import { TrackManager } from './world/TrackManager.js';
import { LobbyCharacter } from './entities/LobbyCharacter.js';
import { NetaDefeatCharacter } from './entities/NetaDefeatCharacter.js';
import { LobbyWelcomeSign } from './entities/LobbyWelcomeSign.js';
import { UIManager } from './ui/UIManager.js';
import { GAME_STRINGS } from './config/gameStrings.js';
import { getLevelConfig, getHighestUnlockedLevel, unlockLevel, LEVELS_CONFIG } from './config/levelsConfig.js';
import { PokerTable3D } from './poker/PokerTable3D.js';
import { PokerGame } from './poker/PokerGame.js';
import { PokerUI } from './poker/PokerUI.js';
import { BankrollManager } from './poker/BankrollManager.js';
import { PokerMatchmakerUI } from './poker/PokerMatchmakerUI.js';
import { ANIMAL_TROPHIES } from './poker/pokerTablesConfig.js';

// ============================================================================
// DEV TOOLS: Live Sky & Atmosphere Debugger
import { DevSkyPanel } from './ui/DevSkyPanel.js';
import { TutorialModal } from './ui/TutorialModal.js';
import { mobileViewport } from './core/MobileViewport.js';
// ============================================================================

// ============================================================================
// Vercel Web Analytics
import { inject } from '@vercel/analytics';
inject();
// ============================================================================

class Game {
  constructor() {
    mobileViewport.setMode('loading');
    this.canvas = document.getElementById('game-canvas');
    this.ui = new UIManager();
    this.audio = new AudioManager();
    this.tutorialModal = new TutorialModal(this.audio);
    this.sceneManager = new SceneManager(this.canvas);
    this.input = new InputManager();

    // Dev Sky Panel (Active only in local development profile, omitted in production / Vercel)
    this.devSkyPanel = import.meta.env.DEV ? new DevSkyPanel(this.sceneManager) : null;

    this.config = {
      autoEnterLobby: false
    };

    // Level & Progression State
    this.currentLevelId = 1;
    this.unlockedLevel = getHighestUnlockedLevel();

    // 1v1 Duel State
    this.is1v1Mode = false;
    this.player2 = null;
    this.damageStats = { p1: 0, p2: 0 };
    this.duelWinner = null;

    if (typeof window !== 'undefined' && window.location) {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('auto') === 'true' || urlParams.get('autolobby') === 'true') {
        this.config.autoEnterLobby = true;
      }
      if (urlParams.get('mode') === '1v1' || urlParams.get('1v1') === 'true') {
        this.is1v1Mode = true;
      }
      const lvlParam = urlParams.get('level') || urlParams.get('stage');
      if (lvlParam) {
        const parsed = parseInt(lvlParam, 10);
        if (parsed >= 1 && parsed <= 6) {
          this.currentLevelId = parsed;
        }
      }
      if (urlParams.get('unlockall') === 'true' || urlParams.get('all') === 'true') {
        this.unlockedLevel = 6;
      }
      this.testScreen = urlParams.get('screen') || urlParams.get('testscreen');
    }

    this.currentLevelConfig = getLevelConfig(this.currentLevelId);

    // Game State: LOADING -> LOBBY -> PLAYING -> GAMEOVER / VICTORY
    this.state = 'LOADING';
    this.coins = 0;
    this.distance = 0;
    this.baseSpeed = this.currentLevelConfig.baseSpeed || 19;
    this.currentSpeed = this.baseSpeed;
    this.maxSpeed = this.currentLevelConfig.maxSpeed || 32;

    this.clock = new THREE.Clock();
    this.gunBurstActive = false;
    this.slowMoActive = false;
    this.slowMoTimer = 0;
    this.rocketActive = false;
    this.collectedCards = { A: false, K: false, Q: false, J: false };

    // 3D Texas Hold'em Poker Table Mini-Game & Economy
    this.bankrollManager = new BankrollManager();
    this.pokerMatchmakerUI = new PokerMatchmakerUI();
    this.activeTableTier = null;
    this.activeCashBuyIn = 0;
    this.activePledgedAnimals = {};

    this.pokerTable = new PokerTable3D(this.sceneManager.scene, this.sceneManager.camera, this.sceneManager.renderer);
    this.pokerUI = new PokerUI();
    this.pokerGame = new PokerGame(this.pokerTable, this.pokerUI, this.audio, this.bankrollManager);
    this.pokerGame.onRebuy = (amt) => {
      this.activeCashBuyIn = (this.activeCashBuyIn || 0) + amt;
      this.coins = this.bankrollManager.getCash();
    };
    this.pokerUI.bindEvents(
      this.pokerGame,
      () => this.exitPoker(),
      () => this.exitPokerToLevelSelect()
    );

    // Sync starting cash
    this.coins = this.bankrollManager.getCash();

    // Start loading real 3D game assets with progress feedback
    this.loadGameAssets();

    this.setupInputs();
    this.setupUIEvents();

    // Start background loading music in loop (begins at 01:00)
    this.audio.playMusic('loading');

    // Expose game instance for console inspection & level testing
    if (typeof window !== 'undefined') {
      window.game = this;
    }

    // Start loop
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  setupInputs() {
    // Solo controls fallback (when not 1v1)
    this.input.on('left', () => {
      if (this.state === 'PLAYING' && !this.is1v1Mode) this.player.moveLeft();
    });

    this.input.on('right', () => {
      if (this.state === 'PLAYING' && !this.is1v1Mode) this.player.moveRight();
    });

    this.input.on('jump', () => {
      if (this.state === 'PLAYING' && !this.is1v1Mode) {
        const jumped = this.player.jump();
        if (jumped) this.audio.playJump();
      }
    });

    this.input.on('slide', () => {
      if (this.state === 'PLAYING' && !this.is1v1Mode) {
        const slid = this.player.slide();
        if (slid) this.audio.playSlide();
      }
    });

    // Player 1 controls (WASD / Space in 1v1 mode)
    this.input.on('p1_left', () => {
      if (this.state === 'PLAYING' && this.is1v1Mode) this.player.moveLeft();
    });

    this.input.on('p1_right', () => {
      if (this.state === 'PLAYING' && this.is1v1Mode) this.player.moveRight();
    });

    this.input.on('p1_jump', () => {
      if (this.state === 'PLAYING' && this.is1v1Mode) {
        const jumped = this.player.jump();
        if (jumped) this.audio.playJump();
      }
    });

    this.input.on('p1_slide', () => {
      if (this.state === 'PLAYING' && this.is1v1Mode) {
        const slid = this.player.slide();
        if (slid) this.audio.playSlide();
      }
    });

    // Player 2 controls (Arrow keys / Numpad 0 / Enter)
    this.input.on('p2_left', () => {
      if (this.state === 'PLAYING' && this.is1v1Mode && this.player2) {
        this.player2.moveLeft();
      }
    });

    this.input.on('p2_right', () => {
      if (this.state === 'PLAYING' && this.is1v1Mode && this.player2) {
        this.player2.moveRight();
      }
    });

    this.input.on('p2_jump', () => {
      if (this.state === 'PLAYING' && this.is1v1Mode && this.player2) {
        const jumped = this.player2.jump();
        if (jumped) this.audio.playJump();
      }
    });

    this.input.on('p2_slide', () => {
      if (this.state === 'PLAYING' && this.is1v1Mode && this.player2) {
        const slid = this.player2.slide();
        if (slid) this.audio.playSlide();
      }
    });
  }

  async executeWithFeedback(buttonEl, label, action) {
    if (buttonEl) {
      buttonEl.classList.add('btn-active-press');
      setTimeout(() => buttonEl.classList.remove('btn-active-press'), 180);
    }
    this.ui.showTransitionSpinner(label);
    // Double requestAnimationFrame guarantees browser paints the spinner before heavy synchronous JS runs
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      if (typeof action === 'function') {
        await action();
      }
    } catch (err) {
      console.error("Transition error:", err);
    } finally {
      setTimeout(() => {
        this.ui.hideTransitionSpinner();
      }, 100);
    }
  }

  setupUIEvents() {
    const isLobbyTransitioning = () => {
      return (Date.now() - (this.lobbyEnteredAt || 0)) < 250;
    };

    const bindRobustClick = (el, action, debounceMs = 350) => {
      if (!el) return;
      let lastTrigger = 0;
      const handler = (e) => {
        const now = Date.now();
        if (now - lastTrigger < debounceMs) return;
        lastTrigger = now;
        if (e && e.cancelable) {
          e.preventDefault();
        }
        el.classList.add('btn-active-press');
        setTimeout(() => el.classList.remove('btn-active-press'), 180);
        action(e);
      };

      // Tactile visual feedback on touch/pointer down without firing logic prematurely
      el.addEventListener('pointerdown', () => {
        el.classList.add('btn-active-press');
        setTimeout(() => el.classList.remove('btn-active-press'), 140);
      });

      // Actions execute exclusively on 'click' to guarantee clean completion of gestures and zero ghost-clicks
      el.addEventListener('click', handler);
    };

    const triggerStartGame = (forceMode = null) => {
      this.audio.init();
      this.audio.playStart();
      const startIn1v1 = (forceMode !== null) ? !!forceMode : !!this.is1v1Mode;
      this.startGame(startIn1v1);
    };

    // Start / Enter Lobby Button from Loading Screen - instant smooth transition, no spinner flash
    if (this.ui.startBtn) {
      this.ui.startBtn.addEventListener('pointerdown', () => {
        this.audio.init();
        this.audio.playStart();
      });
      bindRobustClick(this.ui.startBtn, () => {
        this.ui.startBtn.classList.add('launching');
        this.enterLobby();
      }, 400);
    }

    // Lobby Play Button (always starts solo expedition from lobby - instant launch, no spinner)
    if (this.ui.lobbyPlayBtn) {
      this.ui.lobbyPlayBtn.addEventListener('pointerdown', () => {
        this.audio.init();
        this.audio.playStart();
      });
      bindRobustClick(this.ui.lobbyPlayBtn, () => {
        if (isLobbyTransitioning()) return;
        triggerStartGame(false);
      }, 400);
    }

    // Lobby 1v1 Duel Button: opens Duel Setup modal with stage picker and controls
    if (this.ui.lobby1v1Btn) {
      bindRobustClick(this.ui.lobby1v1Btn, () => {
        if (isLobbyTransitioning()) return;
        this.executeWithFeedback(this.ui.lobby1v1Btn, 'OPENING 1v1 DUEL SETUP...', () => {
          this.openDuelSetup();
        });
      }, 350);
    }

    // 1v1 Duel Setup Screen Buttons
    if (this.ui.closeDuelSetupBtn) {
      bindRobustClick(this.ui.closeDuelSetupBtn, () => {
        this.closeDuelSetup();
      });
    }

    if (this.ui.duelCancelBtn) {
      bindRobustClick(this.ui.duelCancelBtn, () => {
        this.closeDuelSetup();
      });
    }

    if (this.ui.duelStartFightBtn) {
      bindRobustClick(this.ui.duelStartFightBtn, () => {
        this.executeWithFeedback(this.ui.duelStartFightBtn, 'ENTERING DUEL ARENA...', () => {
          return this.startDuelFight();
        });
      });
    }

    // 1v1 Result Rematch & Lobby Buttons
    if (this.ui.duelRematchBtn) {
      bindRobustClick(this.ui.duelRematchBtn, () => {
        this.executeWithFeedback(this.ui.duelRematchBtn, 'REMATCH STARTING...', () => {
          this.audio.init();
          this.audio.playStart();
          this.ui.hide1v1Result();
          if (this.lobbyChar) {
            this.lobbyChar.hide();
            this.lobbyChar.setBadgeVisible(false);
          }
          if (this.lobbyChar2) {
            this.lobbyChar2.hide();
            this.lobbyChar2.setBadgeVisible(false);
          }
          this.sceneManager.setDuelSetupMode(false);
          this.startGame(true);
        });
      }, 500);
    }

    if (this.ui.duelLobbyBtn) {
      bindRobustClick(this.ui.duelLobbyBtn, () => {
        this.executeWithFeedback(this.ui.duelLobbyBtn, 'RETURNING TO LOBBY...', () => {
          this.audio.init();
          this.is1v1Mode = false;
          this.ui.hide1v1Result();
          if (this.lobbyChar2) {
            this.lobbyChar2.hide();
            this.lobbyChar2.setBadgeVisible(false);
          }
          if (this.lobbyChar) {
            this.lobbyChar.group.position.set(0, 0, 0);
            if (this.lobbyChar.characterModel) this.lobbyChar.characterModel.rotation.y = 0.15;
            this.lobbyChar.setBadgeVisible(false);
          }
          this.sceneManager.setDuelSetupMode(false);
          this.enterLobby();
        });
      }, 500);
    }

    const handleSelectLevelAndPlay = (selectedId) => {
      this.executeWithFeedback(null, `LAUNCHING STAGE ${selectedId}...`, () => {
        this.audio.init();
        this.audio.playStart();
        this.switchLevel(selectedId);
        this.ui.hideLevelsModal(true);
        this.startGame();
      });
    };

    // Initialize level grid handler immediately
    this.ui.renderLevelsGrid(this.unlockedLevel, this.currentLevelId, handleSelectLevelAndPlay);

    // Lobby Levels Button: shows levels modal with updated unlock state
    const lobbyLevelsBtn = this.ui.lobbyLevelsBtn || document.getElementById('lobby-levels-btn');
    if (lobbyLevelsBtn) {
      bindRobustClick(lobbyLevelsBtn, () => {
        if (isLobbyTransitioning()) return;
        this.audio.init();
        this.audio.playCoin();
        this.ui.renderLevelsGrid(this.unlockedLevel, this.currentLevelId, handleSelectLevelAndPlay);
        this.ui.showLevelsModal();
      });
    }

    // Lobby Tutorial Button: opens 3D interactive training & guide
    if (this.ui.lobbyTutorialBtn) {
      bindRobustClick(this.ui.lobbyTutorialBtn, () => {
        if (isLobbyTransitioning()) return;
        this.audio.init();
        this.audio.playCoin();
        this.tutorialModal.open();
      });
    }

    // Pause Menu Tutorial Button: review controls & powerups mid-expedition
    if (this.ui.pauseTutorialBtn) {
      bindRobustClick(this.ui.pauseTutorialBtn, () => {
        this.audio.init();
        this.audio.playCoin();
        this.ui.hidePauseMenu();
        this.tutorialModal.open(() => {
          if (this.state === 'PAUSED') {
            this.ui.showPauseMenu(this.currentLevelConfig, this.distance, this.coins);
          }
        });
      });
    }

    // Poker Table Buttons (Lobby, Defeat, Victory) — Opens Bankroll Matchmaker or Empty Alert
    const pokerButtons = [
      this.ui.lobbyPokerBtn,
      this.ui.gameOverPokerBtn,
      this.ui.victoryPokerBtn,
      ...document.querySelectorAll('.lobby-poker-btn')
    ].filter(Boolean);

    [...new Set(pokerButtons)].forEach(btn => {
      bindRobustClick(btn, () => {
        if (isLobbyTransitioning()) return;
        this.openPokerMatchmaker();
      });
    });

    // Close Levels Modal Button
    if (this.ui.closeLevelsBtn) {
      bindRobustClick(this.ui.closeLevelsBtn, () => {
        this.ui.hideLevelsModal();
      });
    }

    // Close modal on backdrop click
    if (this.ui.levelsModal) {
      this.ui.levelsModal.addEventListener('click', (e) => {
        if (e.target === this.ui.levelsModal) {
          this.ui.hideLevelsModal();
        }
      });
    }

    // Lobby About Button: opens tribute & credits modal
    const lobbyAboutBtn = this.ui.lobbyAboutBtn || document.getElementById('lobby-about-btn');
    if (lobbyAboutBtn) {
      bindRobustClick(lobbyAboutBtn, () => {
        if (isLobbyTransitioning()) return;
        this.audio.init();
        this.audio.playCoin();
        this.ui.showAboutModal();
      });
    }

    // Close About Modal Button
    const closeAboutBtn = this.ui.closeAboutBtn || document.getElementById('about-close-btn');
    if (closeAboutBtn) {
      bindRobustClick(closeAboutBtn, () => {
        this.ui.hideAboutModal();
      });
    }

    // Close About modal on backdrop click
    if (this.ui.aboutModal) {
      this.ui.aboutModal.addEventListener('click', (e) => {
        if (e.target === this.ui.aboutModal) {
          this.ui.hideAboutModal();
        }
      });
    }

    // Escape key: close modal if in lobby, or toggle pause/resume if in-game, or exit poker
    window.addEventListener('keydown', (e) => {
      // Toggle sound and music mute with 'm' key
      if (e.key === 'm' || e.key === 'M' || e.code === 'KeyM') {
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        if (activeTag === 'input' && document.activeElement.type === 'text') return;
        this.audio.init();
        this.audio.unlocked = true;
        this.ui.dismissAudioHint();
        const active = this.audio.toggleMute();
        this.ui.updateAudioButtons(!this.audio.musicMuted, !this.audio.sfxMuted);
        this.ui.showToast(active ? '🔊 Audio Unmuted' : '🔇 Audio Muted', 1400);
        return;
      }

      if (e.key === 'Escape' || e.code === 'Escape') {
        if (this.state === 'POKER') {
          e.preventDefault();
          this.exitPoker();
          return;
        }

        if (this.state === 'DUEL_SETUP') {
          e.preventDefault();
          this.closeDuelSetup();
          return;
        }

        // If tutorial modal is open, close it
        if (this.tutorialModal && this.tutorialModal.isOpen) {
          e.preventDefault();
          this.tutorialModal.close();
          return;
        }

        // If levels modal is open, close it
        if (this.ui.levelsModal && !this.ui.levelsModal.classList.contains('hidden')) {
          this.ui.hideLevelsModal();
          return;
        }

        // If about modal is open, close it
        if (this.ui.aboutModal && !this.ui.aboutModal.classList.contains('hidden')) {
          this.ui.hideAboutModal();
          return;
        }

        // In-game toggle: Esc to pause, Esc again to resume
        if (this.state === 'PLAYING') {
          e.preventDefault();
          this.pauseGame();
        } else if (this.state === 'PAUSED') {
          e.preventDefault();
          this.resumeGame();
        }
      }
    });

    // In-game HUD Pause Button
    if (this.ui.hudPauseBtn) {
      bindRobustClick(this.ui.hudPauseBtn, () => {
        if (this.state === 'PLAYING') {
          this.pauseGame();
        }
      });
    }

    // Pause Menu Action Buttons
    if (this.ui.pauseContinueBtn) {
      bindRobustClick(this.ui.pauseContinueBtn, () => {
        this.resumeGame();
      });
    }

    if (this.ui.pauseCloseBtn) {
      bindRobustClick(this.ui.pauseCloseBtn, () => {
        this.resumeGame();
      });
    }

    if (this.ui.pauseModal) {
      this.ui.pauseModal.addEventListener('click', (e) => {
        if (e.target === this.ui.pauseModal) {
          this.resumeGame();
        }
      });
    }

    if (this.ui.pauseRetryBtn) {
      this.ui.pauseRetryBtn.addEventListener('pointerdown', () => {
        this.audio.init();
        this.audio.playStart();
      });
      bindRobustClick(this.ui.pauseRetryBtn, () => {
        this.ui.hidePauseMenu();
        triggerStartGame(this.is1v1Mode);
      }, 500);
    }

    if (this.ui.pauseLobbyBtn) {
      bindRobustClick(this.ui.pauseLobbyBtn, () => {
        this.ui.hidePauseMenu();
        this.enterLobby();
      });
    }

    // Return to Lobby from Game Over or Victory
    if (this.ui.gameOverLobbyBtn) {
      bindRobustClick(this.ui.gameOverLobbyBtn, () => {
        this.enterLobby();
      });
    }

    if (this.ui.victoryLobbyBtn) {
      bindRobustClick(this.ui.victoryLobbyBtn, () => {
        this.enterLobby();
      });
    }

    // Retry Button (TRY AGAIN) - preserves 1v1 mode if active
    if (this.ui.retryBtn) {
      this.ui.retryBtn.addEventListener('pointerdown', () => {
        this.audio.init();
        this.audio.playStart();
      });
      bindRobustClick(this.ui.retryBtn, () => triggerStartGame(this.is1v1Mode), 500);
    }

    // Play Again Button (REPLAY) - preserves 1v1 mode if active
    if (this.ui.playAgainBtn) {
      this.ui.playAgainBtn.addEventListener('pointerdown', () => {
        this.audio.init();
        this.audio.playStart();
      });
      bindRobustClick(this.ui.playAgainBtn, () => triggerStartGame(this.is1v1Mode), 500);
    }

    // NEXT STAGE Button (On Victory Screen)
    if (this.ui.victoryNextBtn) {
      this.ui.victoryNextBtn.addEventListener('pointerdown', () => {
        this.audio.init();
        this.audio.playStart();
      });
      bindRobustClick(this.ui.victoryNextBtn, () => {
        const nextLevelId = Math.min(6, this.currentLevelId + 1);
        this.switchLevel(nextLevelId);
        triggerStartGame();
      }, 500);
    }

    // Music & SFX Toggles across all screen buttons
    const handleMusicToggle = (e) => {
      if (e && e.stopPropagation) e.stopPropagation();
      this.audio.init();
      this.audio.unlocked = true;
      this.ui.dismissAudioHint();
      const musicActive = this.audio.toggleMusic();
      this.ui.updateAudioButtons(musicActive, !this.audio.sfxMuted);
    };

    const handleSFXToggle = (e) => {
      if (e && e.stopPropagation) e.stopPropagation();
      this.audio.init();
      this.audio.unlocked = true;
      this.ui.dismissAudioHint();
      const sfxActive = this.audio.toggleSFX();
      this.ui.updateAudioButtons(!this.audio.musicMuted, sfxActive);
    };

    document.querySelectorAll('.music-btn').forEach(btn => {
      bindRobustClick(btn, handleMusicToggle, 250);
    });

    document.querySelectorAll('.sfx-btn').forEach(btn => {
      bindRobustClick(btn, handleSFXToggle, 250);
    });

    this.audio.onUnlock = () => {
      this.ui.dismissAudioHint();
      this.ui.updateAudioButtons(!this.audio.musicMuted, !this.audio.sfxMuted);
    };

    if (this.audio.unlocked) {
      this.ui.dismissAudioHint();
      this.ui.updateAudioButtons(!this.audio.musicMuted, !this.audio.sfxMuted);
    } else {
      this.ui.updateAudioButtons(false, !this.audio.sfxMuted);
    }
  }

  async loadGameAssets() {
    let maxProgress = 0;
    let pendingRaf = null;
    let lastRenderedProgress = -1;
    let lastRenderedMessage = '';

    const steps = GAME_STRINGS.loading?.progressSteps || {};

    const getStatusMessage = (progress) => {
      if (progress >= 100) {
        return this.config.autoEnterLobby
          ? (steps.completeAuto || "Perimeter breached! Infiltrating the safari...")
          : (steps.completeManual || "Safari perimeter breached! Don't let Neta catch you.");
      }
      if (progress >= 90) {
        return steps.phase5 ? steps.phase5(progress) : `Securing perimeter & safari getaway routes (${progress}%)...`;
      }
      if (progress >= 75) {
        return steps.phase4 ? steps.phase4(progress) : `Pre-warming 3D shaders, textures & safari environment (${progress}%)...`;
      }
      if (progress >= 50) {
        return steps.phase3 ? steps.phase3(progress) : `Setting up underground poker tables & rivals (${progress}%)...`;
      }
      if (progress >= 25) {
        return steps.phase2 ? steps.phase2(progress) : `Preparing 3D getaway runner & animal transport (${progress}%)...`;
      }
      return steps.phase1 ? steps.phase1(progress) : `Scouting safari paths & avoiding Neta's patrol (${progress}%)...`;
    };

    const applyProgress = (targetPercent, customMessage = null, showButton = false) => {
      maxProgress = Math.max(maxProgress, Math.min(100, Math.round(targetPercent)));
      const message = customMessage || getStatusMessage(maxProgress);

      if (pendingRaf) cancelAnimationFrame(pendingRaf);
      pendingRaf = requestAnimationFrame(() => {
        if (maxProgress !== lastRenderedProgress || message !== lastRenderedMessage) {
          lastRenderedProgress = maxProgress;
          lastRenderedMessage = message;
          this.ui.setLoadingProgress(maxProgress, message, showButton);
        }
      });
    };

    let p1LobbyProgress = 0;
    let p1PlayerProgress = 0;
    let p2LobbyProgress = 0;
    let p2PlayerProgress = 0;

    const onDownloadProgress = () => {
      // Combined download progress across all 4 entity rigs (0 to 100)
      const combined = (p1LobbyProgress + p1PlayerProgress + p2LobbyProgress + p2PlayerProgress) / 4;
      // Map download phase smoothly between 5% and 75%
      applyProgress(5 + combined * 0.70);
    };

    const onP1LobbyProgress = (xhr) => {
      if (xhr.lengthComputable && xhr.total > 0) {
        p1LobbyProgress = Math.min(100, (xhr.loaded / xhr.total) * 100);
      } else if (xhr.loaded > 0) {
        p1LobbyProgress = Math.min(95, (xhr.loaded / (20 * 1024 * 1024)) * 100);
      }
      onDownloadProgress();
    };

    const onP1PlayerProgress = (xhr) => {
      if (xhr.lengthComputable && xhr.total > 0) {
        p1PlayerProgress = Math.min(100, (xhr.loaded / xhr.total) * 100);
      } else if (xhr.loaded > 0) {
        p1PlayerProgress = Math.min(95, (xhr.loaded / (15 * 1024 * 1024)) * 100);
      }
      onDownloadProgress();
    };

    const onP2LobbyProgress = (xhr) => {
      if (xhr.lengthComputable && xhr.total > 0) {
        p2LobbyProgress = Math.min(100, (xhr.loaded / xhr.total) * 100);
      } else if (xhr.loaded > 0) {
        p2LobbyProgress = Math.min(95, (xhr.loaded / (20 * 1024 * 1024)) * 100);
      }
      onDownloadProgress();
    };

    const onP2PlayerProgress = (xhr) => {
      if (xhr.lengthComputable && xhr.total > 0) {
        p2PlayerProgress = Math.min(100, (xhr.loaded / xhr.total) * 100);
      } else if (xhr.loaded > 0) {
        p2PlayerProgress = Math.min(95, (xhr.loaded / (15 * 1024 * 1024)) * 100);
      }
      onDownloadProgress();
    };

    // Instantiate 3D entities
    this.player = new Player(this.sceneManager.scene, onP1PlayerProgress, { id: 'p1', initialLane: 1, color: 0x38bdf8 });
    this.player.group.visible = false;

    this.player2 = new Player(this.sceneManager.scene, onP2PlayerProgress, { id: 'p2', characterId: 'karako', initialLane: 2, color: 0xf43f5e });
    this.player2.group.visible = false;

    // Create initial boss for level
    this.currentBoss = createBossForLevel(this.currentLevelId, this.sceneManager.scene);
    this.currentBoss.group.visible = false;
    this.monkey = this.currentBoss; // alias for backwards compatibility

    this.projectiles = new ProjectileManager(this.sceneManager.scene);
    this.track = new TrackManager(this.sceneManager.scene);
    this.track.setLevelConfig(this.currentLevelConfig);

    this.lobbyChar = new LobbyCharacter(this.sceneManager.scene, onP1LobbyProgress, {
      badgeTag: '🔵 P1 GEORGE'
    });
    this.lobbyChar2 = new LobbyCharacter(this.sceneManager.scene, onP2LobbyProgress, {
      id: 'p2',
      characterId: 'karako',
      ringColor: 0xf43f5e,
      rimColor: 0xf43f5e,
      lightColor: 0xffe4e6,
      badgeTag: '🔴 P2 KARAKO'
    });
    this.lobbyChar2.group.visible = false;

    // Neta showcase for defeat screen (angry.glb loop on the right lane behind George)
    this.netaDefeatChar = new NetaDefeatCharacter(this.sceneManager.scene);
    this.netaDefeatChar.hide();

    // 3D Safari Welcome Billboard in Main Lobby
    this.lobbyWelcomeSign = new LobbyWelcomeSign(this.sceneManager.scene);
    this.lobbyWelcomeSign.hide();

    // Sync sky preset night mode
    this.sceneManager.onSkyPresetChange = (preset) => {
      if (this.track) {
        this.track.setNightMode(!!preset.isNight);
      }
    };
    if (this.sceneManager.currentSkyPreset) {
      this.track.setNightMode(!!this.sceneManager.currentSkyPreset.isNight);
    }

    const startMsg = steps.start || 'Sneaking into Ramat Gan Safari enclosures...';
    applyProgress(5, startMsg, false);

    try {
      // 1. Primary readiness: wait for P1 runner and P1 lobby showcase so player enters game instantly
      applyProgress(15, null, false);
      await Promise.allSettled([
        this.lobbyChar.ready,
        this.player.ready
      ]);
      applyProgress(40, null, false);

      // 2. Secondary readiness: assemble 1v1 duel arena (Karako) & rivals
      applyProgress(45, null, false);
      const secondaryAssets = [
        this.lobbyChar2?.ready,
        this.player2?.ready
      ].filter(Boolean);
      if (secondaryAssets.length > 0) {
        await Promise.allSettled(secondaryAssets);
      }
      applyProgress(65, null, false);

      // 3. Poker Table & Soundscapes readiness
      applyProgress(70, null, false);
      const tertiaryAssets = [
        this.pokerTable?.ready,
        this.netaDefeatChar?.ready
      ].filter(Boolean);
      if (tertiaryAssets.length > 0) {
        await Promise.allSettled(tertiaryAssets);
      }
      applyProgress(80, null, false);
    } catch (err) {
      console.warn("Asset load warning:", err);
    }

    // 4. GPU & Shader Pre-warming: compile all WebGL materials and textures behind the loading screen
    applyProgress(88, null, false);
    await new Promise(resolve => setTimeout(resolve, 40));

    try {
      this.prewarmAllShaders();
    } catch (err) {
      console.warn("Shader pre-warming notice:", err);
    }

    applyProgress(96, null, false);
    await new Promise(resolve => setTimeout(resolve, 60));

    const completeMsg = this.config.autoEnterLobby 
      ? (steps.completeAuto || 'Perimeter breached! Infiltrating the safari...')
      : (steps.completeManual || "Safari perimeter breached! Don't let Neta catch you.");

    applyProgress(100, completeMsg, !this.config.autoEnterLobby);

    if (this.config.autoEnterLobby) {
      setTimeout(() => {
        this.audio.init();
        this.enterLobby();
      }, 400);
    }
  }

  prewarmAllShaders() {
    if (!this.sceneManager || !this.sceneManager.renderer || !this.sceneManager.scene) return;
    const renderer = this.sceneManager.renderer;
    const scene = this.sceneManager.scene;
    const camera = this.sceneManager.camera;

    // A. Pre-upload all 2D CanvasTextures directly into WebGL VRAM to eliminate mid-frame texture upload stalls:
    if (this.lobbyWelcomeSign?.canvasTexture) {
      try { renderer.initTexture(this.lobbyWelcomeSign.canvasTexture); } catch (e) {}
    }
    if (this.track?.pickupFactory?.chipTextures) {
      for (const t of Object.values(this.track.pickupFactory.chipTextures)) {
        if (t.faceTex) { try { renderer.initTexture(t.faceTex); } catch (e) {} }
        if (t.edgeTex) { try { renderer.initTexture(t.edgeTex); } catch (e) {} }
      }
    }
    if (this.player?.badgeSprite?.material?.map) {
      try { renderer.initTexture(this.player.badgeSprite.material.map); } catch (e) {}
    }
    if (this.player2?.badgeSprite?.material?.map) {
      try { renderer.initTexture(this.player2.badgeSprite.material.map); } catch (e) {}
    }
    if (this.pokerTable?.chipMaterials) {
      for (const mats of Object.values(this.pokerTable.chipMaterials)) {
        if (Array.isArray(mats)) {
          mats.forEach(m => {
            if (m?.map) { try { renderer.initTexture(m.map); } catch (e) {} }
          });
        }
      }
    }
    if (this.pokerTable?.cardBackMaterial?.map) {
      try { renderer.initTexture(this.pokerTable.cardBackMaterial.map); } catch (e) {}
    }

    // B. Build comprehensive off-screen staging meshes for obstacles, pickups, and animal bosses:
    const stagingGroup = new THREE.Group();
    stagingGroup.name = '__prewarm_staging__';
    stagingGroup.position.set(0, 0, 50);
    scene.add(stagingGroup);

    // Staging obstacles (Low, High, Full):
    if (this.track?.obstacleFactory) {
      try {
        const o1 = this.track.obstacleFactory.createLowObstacle(0, 50);
        const o2 = this.track.obstacleFactory.createHighObstacle(0, 50);
        const o3 = this.track.obstacleFactory.createFullObstacle(0, 50);
        [o1, o2, o3].forEach(o => { if (o?.mesh) stagingGroup.add(o.mesh); });
      } catch (e) {}
    }

    // Staging pickups (Chips, Cards, Powerups):
    if (this.track?.pickupFactory) {
      try {
        const c1 = this.track.pickupFactory.createChip(0, 1, 50, 'white');
        const c2 = this.track.pickupFactory.createChip(0, 1, 50, 'black');
        const c3 = this.track.pickupFactory.createCard(0, 1, 50, 'A');
        const c4 = this.track.pickupFactory.createPowerup(0, 1, 50, 'gun');
        const c5 = this.track.pickupFactory.createPowerup(0, 1, 50, 'fly');
        const c6 = this.track.pickupFactory.createPowerup(0, 1, 50, 'shield');
        [c1, c2, c3, c4, c5, c6].forEach(p => { if (p?.mesh) stagingGroup.add(p.mesh); });
      } catch (e) {}
    }

    // Staging all animal bosses (Levels 2 - 6):
    const stagingBosses = [];
    for (let lvl = 2; lvl <= 6; lvl++) {
      try {
        const b = createBossForLevel(lvl, stagingGroup);
        if (b && b.group) {
          b.group.visible = true;
          stagingBosses.push(b);
        }
      } catch (e) {}
    }

    // C. Temporarily activate visibility of all core mode objects behind the opaque loading screen
    if (this.lobbyChar && this.lobbyChar.group) this.lobbyChar.group.visible = true;
    if (this.lobbyChar2 && this.lobbyChar2.group) this.lobbyChar2.group.visible = true;
    if (this.player && this.player.group) this.player.group.visible = true;
    if (this.player2 && this.player2.group) this.player2.group.visible = true;
    if (this.currentBoss && this.currentBoss.group) this.currentBoss.group.visible = true;
    if (this.pokerTable && this.pokerTable.pokerGroup) this.pokerTable.pokerGroup.visible = true;
    if (this.lobbyWelcomeSign && this.lobbyWelcomeSign.group) this.lobbyWelcomeSign.show();

    // D. Pre-compile WebGL shaders for Lobby scene
    this.sceneManager.setLobbyMode(true, true);
    renderer.compile(scene, camera);

    // E. Pre-compile WebGL shaders for Active Runner Expedition
    this.sceneManager.setLobbyMode(false);
    renderer.compile(scene, camera);

    // F. Pre-compile WebGL shaders for 1v1 Split-Screen Camera
    if (this.sceneManager.camera2) {
      renderer.compile(scene, this.sceneManager.camera2);
    }

    // G. Pre-compile WebGL shaders for 1v1 Duel Setup (side-by-side fighters with badges)
    this.sceneManager.setDuelSetupMode(true, true);
    if (this.lobbyChar) {
      this.lobbyChar.setBadgeVisible(true);
      if (this.lobbyChar.characterModel) this.lobbyChar.characterModel.rotation.y = 0.35;
    }
    if (this.lobbyChar2) {
      this.lobbyChar2.setBadgeVisible(true);
      if (this.lobbyChar2.characterModel) this.lobbyChar2.characterModel.rotation.y = -0.35;
    }
    renderer.compile(scene, camera);

    // H. Pre-compile WebGL shaders for 3D Poker Table
    if (this.pokerTable) {
      this.pokerTable.setupPokerCamera();
      renderer.compile(scene, camera);
    }

    // I. Cleanup temporary staging group
    stagingBosses.forEach(b => {
      try {
        if (typeof b.destroy === 'function') b.destroy();
        else if (b.group) stagingGroup.remove(b.group);
      } catch (e) {}
    });
    scene.remove(stagingGroup);

    // J. Prepare 3D Lobby scene so it is immediately visible & pre-rendered behind the loading screen
    this.sceneManager.setDuelSetupMode(false);
    this.sceneManager.setLobbyMode(true, true);

    if (this.lobbyChar) {
      this.lobbyChar.group.position.set(0, 0, 0);
      if (this.lobbyChar.characterModel) this.lobbyChar.characterModel.rotation.y = 0.15;
      this.lobbyChar.setBadgeVisible(false);
      this.lobbyChar.show('lobby');
    }
    if (this.lobbyChar2) {
      this.lobbyChar2.setBadgeVisible(false);
      this.lobbyChar2.group.visible = false;
    }
    if (this.netaDefeatChar) {
      this.netaDefeatChar.hide();
    }
    if (this.player && this.player.group) this.player.group.visible = false;
    if (this.player2 && this.player2.group) this.player2.group.visible = false;
    if (this.currentBoss && this.currentBoss.group) this.currentBoss.group.visible = false;
    if (this.pokerTable && this.pokerTable.pokerGroup) this.pokerTable.pokerGroup.visible = false;
    if (this.lobbyWelcomeSign) {
      this.lobbyWelcomeSign.show();
    }

    // Force an immediate render frame to ensure all lobby character bones, shadows, and billboard textures are committed to WebGL VRAM
    renderer.render(scene, camera);
  }

  switchLevel(levelId) {
    const targetId = parseInt(levelId, 10);
    if (this.currentBoss) {
      if (typeof this.currentBoss.destroy === 'function') {
        this.currentBoss.destroy();
      } else if (this.currentBoss.group && this.sceneManager?.scene) {
        this.sceneManager.scene.remove(this.currentBoss.group);
      }
      this.currentBoss = null;
    }

    this.currentLevelId = targetId;
    this.currentLevelConfig = getLevelConfig(targetId);
    this.collectedCards = { A: false, K: false, Q: false, J: false };
    this.ui.resetCardsHUD(this.currentLevelId);

    // Instantiate new boss for level
    this.currentBoss = createBossForLevel(targetId, this.sceneManager.scene);
    this.currentBoss.group.visible = (this.state === 'PLAYING');
    this.monkey = this.currentBoss;

    // Apply level track configuration & speed
    this.track.setLevelConfig(this.currentLevelConfig);
    this.baseSpeed = this.currentLevelConfig.baseSpeed || 19;
    this.maxSpeed = this.currentLevelConfig.maxSpeed || 32;
    this.currentSpeed = this.baseSpeed;

    // Apply distinctive sky preset
    if (this.currentLevelConfig.skyPreset) {
      this.sceneManager.applySkyPreset(this.currentLevelConfig.skyPreset);
      if (this.track) {
        this.track.setNightMode(!!this.sceneManager.currentSkyPreset?.isNight);
      }
    }

    // Update lobby character rank tag
    if (this.ui.lobbyCharRank) {
      this.ui.lobbyCharRank.textContent = `STAGE ${this.currentLevelConfig.id}: ${this.currentLevelConfig.name}`;
    }

    // Re-render modal grid with selection
    this.ui.renderLevelsGrid(this.unlockedLevel, this.currentLevelId, (selectedId) => {
      this.audio.init();
      this.audio.playStart();
      this.switchLevel(selectedId);
      this.ui.hideLevelsModal(true);
      this.startGame();
    });
  }

  resetAllGameplayAbilities() {
    this.gunBurstActive = false;
    this.slowMoActive = false;
    this.slowMoTimer = 0;
    this.rocketActive = false;
    if (this.player) this.player.resetAbilities();
    if (this.player2) this.player2.resetAbilities();
    if (this.ui) this.ui.resetBuffs();
  }

  enterLobby() {
    this.lobbyEnteredAt = Date.now();
    mobileViewport.setMode('lobby');
    this.state = 'LOBBY';
    this.is1v1Mode = false;
    this.resetAllGameplayAbilities();
    this.damageStats = { p1: 0, p2: 0 };
    this.duelWinner = null;
    this.sceneManager.set1v1Mode(false);
    this.input.set1v1Mode(false);
    if (this.track) this.track.set1v1Mode(false);
    if (this.input) this.input.enabled = true;
    if (this.ui) {
      this.ui.hidePauseMenu();
      this.ui.hide1v1Result();
    }
    this.audio.playMusic('menu');
    this.track.reset();
    if (this.track && this.sceneManager.currentSkyPreset) {
      this.track.setNightMode(!!this.sceneManager.currentSkyPreset.isNight);
    }
    this.sceneManager.cloudManager?.reset?.();
    if (this.sceneManager) {
      this.sceneManager.setDuelSetupMode(false);
      this.sceneManager.setLobbyMode(true, true);
    }
    if (this.lobbyChar) {
      this.lobbyChar.group.position.set(0, 0, 0);
      if (this.lobbyChar.characterModel) this.lobbyChar.characterModel.rotation.y = 0.15;
      this.lobbyChar.setBadgeVisible(false);
      this.lobbyChar.show('lobby');
    }
    if (this.lobbyChar2) {
      this.lobbyChar2.hide();
      this.lobbyChar2.setBadgeVisible(false);
    }
    if (this.netaDefeatChar) {
      this.netaDefeatChar.hide();
    }
    if (this.lobbyWelcomeSign) {
      this.lobbyWelcomeSign.show();
    }
    this.player.group.visible = false;
    if (this.player) this.player.setBadgeVisible(false);
    if (this.player2) {
      this.player2.group.visible = false;
      this.player2.setBadgeVisible(false);
    }
    if (this.currentBoss) this.currentBoss.group.visible = false;

    if (this.testScreen === 'victory') {
      if (this.lobbyWelcomeSign) this.lobbyWelcomeSign.hide();
      this.lobbyChar.show('win');
      this.coins = this.bankrollManager.getCash();
      this.updatePokerBadges();
      this.ui.updateVaultCounters(this.coins, this.bankrollManager.getAnimals());
      this.ui.showVictory(353, 316, this.currentLevelConfig, false, this.coins);
      return;
    }
    if (this.testScreen === 'defeat' || this.testScreen === 'gameover') {
      if (this.lobbyWelcomeSign) this.lobbyWelcomeSign.hide();
      this.lobbyChar.show('defeat');
      if (this.netaDefeatChar) this.netaDefeatChar.show();
      this.coins = this.bankrollManager.getCash();
      this.updatePokerBadges();
      this.ui.updateVaultCounters(this.coins, this.bankrollManager.getAnimals());
      this.ui.showGameOver('Ancient Spiked Totem', 185, 94, 60, this.currentLevelConfig, this.coins);
      return;
    }

    // Sync wallet & animal collection
    this.coins = this.bankrollManager.getCash();
    this.updatePokerBadges();
    this.ui.updateVaultCounters(this.coins, this.bankrollManager.getAnimals());
    this.ui.showLobby(this.coins, this.currentLevelConfig);
  }

  openPokerMatchmaker() {
    mobileViewport.setMode('poker-select');
    this.audio.init();
    const netWorth = this.bankrollManager.getTotalNetWorth();
    if (netWorth <= 0) {
      this.audio.playCrash();
      this.pokerMatchmakerUI.showEmptyBankrollAlert(() => {
        this.startGame();
      });
    } else {
      this.audio.playCoin();
      this.pokerMatchmakerUI.open(
        this.bankrollManager,
        (selectedTier, cashBuyIn, pledgedAnimals) => {
          this.launchPokerWithMatch(selectedTier, cashBuyIn, pledgedAnimals);
        },
        () => {
          this.startGame();
        }
      );
    }
  }

  updatePokerBadges() {
    const netWorth = this.bankrollManager.getTotalNetWorth();
    const cash = this.bankrollManager.getCash();
    const badges = document.querySelectorAll('.poker-badge-tag');
    badges.forEach(badge => {
      if (netWorth <= 0) {
        badge.textContent = 'NO CHIPS';
        badge.style.background = '#ef4444';
        badge.style.color = '#fff';
      } else {
        badge.textContent = `$${cash}`;
        badge.style.background = '#10b981';
        badge.style.color = '#fff';
      }
    });
  }

  launchPokerWithMatch(selectedTier, cashBuyIn, pledgedAnimals) {
    this.activeTableTier = selectedTier;
    this.activeCashBuyIn = cashBuyIn;
    this.activePledgedAnimals = pledgedAnimals;

    // Deduct cash buy-in from persistent bankroll
    this.bankrollManager.deductCash(cashBuyIn);
    this.coins = this.bankrollManager.getCash();

    // Calculate total starting stack (cash + pledged animals)
    let pledgedValue = 0;
    for (const [key, count] of Object.entries(pledgedAnimals)) {
      pledgedValue += count * this.bankrollManager.getAnimalValue(key);
    }
    const totalStartingChips = cashBuyIn + pledgedValue;

    this.executeWithFeedback(null, 'TAKING SEAT AT TABLE...', async () => {
      await this.enterPoker(selectedTier, totalStartingChips, pledgedAnimals);
    });
  }

  async enterPoker(selectedTier = null, totalStartingChips = null, pledgedAnimals = {}) {
    mobileViewport.setMode('poker');
    this.state = 'POKER';
    if (this.input) this.input.enabled = false;
    this.audio.playMusic('loading');
    this.sceneManager.isPoker = true;
    this.sceneManager.isLobby = false;

    // Hide lobby runner & boss
    if (this.lobbyChar) this.lobbyChar.group.visible = false;
    if (this.netaDefeatChar) this.netaDefeatChar.hide();
    if (this.lobbyWelcomeSign) this.lobbyWelcomeSign.hide();
    if (this.player && this.player.group) this.player.group.visible = false;
    if (this.player2 && this.player2.group) this.player2.group.visible = false;
    if (this.currentBoss && this.currentBoss.group) this.currentBoss.group.visible = false;

    // Show 3D poker table & position poker camera
    this.pokerTable.show();
    this.pokerTable.setupPokerCamera();

    // Clear 3D cards and reset 2D cards cache before drawing table
    this.pokerTable.clearCards();
    if (this.pokerUI && this.pokerUI.resetCardsCache) {
      this.pokerUI.resetCardsCache();
    }

    // Await 3D poker table readiness (GLTF models including sit_poker runner)
    if (this.pokerTable?.ready) {
      try {
        await this.pokerTable.ready;
      } catch (err) {
        console.warn('Poker table ready notice:', err);
      }
    }

    // Force an immediate frame render so the 3D room, lighting, and mafia characters are drawn
    if (this.sceneManager?.renderer && this.sceneManager?.scene && this.sceneManager?.camera) {
      try {
        this.sceneManager.renderer.render(this.sceneManager.scene, this.sceneManager.camera);
      } catch (e) {}
    }

    // Show Poker HUD screen with dealer shuffling announcement
    this.ui.showPokerScreen();
    if (this.pokerUI?.setAnnouncement) {
      this.pokerUI.setAnnouncement('DEALER SHUFFLING DECK...');
    }

    // Initialize buy-in and chip stacks
    this.pokerGame.initBuyIn(selectedTier, totalStartingChips, pledgedAnimals);

    // 500ms pacing delay so the 3D room, Israeli mafia opponents, and chips are fully seen before dealing hole cards
    setTimeout(() => {
      if (this.state === 'POKER') {
        this.pokerGame.startNewHand();
      }
    }, 500);
  }

  exitPoker(goToLobby = true) {
    const finalChips = this.pokerGame.cashOut();

    // Settle session with BankrollManager
    const settlement = this.bankrollManager.settlePokerSession(
      this.activeCashBuyIn || 0,
      this.activePledgedAnimals || {},
      finalChips
    );
    this.coins = this.bankrollManager.getCash();

    this.pokerTable.hide();
    this.ui.hidePokerScreen();
    this.sceneManager.isPoker = false;
    if (this.input) this.input.setEnabled(true);

    if (settlement.profit > 0) {
      this.ui.showToast(`💰 Cashed out with +$${settlement.profit} profit!`);
    } else if (settlement.profit < 0) {
      if (settlement.lostAnimals && settlement.lostAnimals.length > 0) {
        const lostNames = settlement.lostAnimals.map(a => `${a.meta.icon} ${a.meta.name}`).join(', ');
        this.ui.showToast(`💸 Lost $${Math.abs(settlement.profit)}! Lost ${lostNames} from collection!`, 3500);
      } else {
        this.ui.showToast(`💸 Lost $${Math.abs(settlement.profit)} chips at the poker table.`);
      }
    } else {
      this.ui.showToast(`⚖️ Broke even. Trophies safe.`);
    }

    this.activeTableTier = null;
    this.activeCashBuyIn = 0;
    this.activePledgedAnimals = {};

    if (goToLobby) {
      this.enterLobby();
    }
  }

  exitPokerToPlay() {
    this.exitPoker(false);
    if (typeof document !== 'undefined' && document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    if (typeof window !== 'undefined' && window.focus) {
      window.focus();
    }
    this.audio.playStart();
    this.startGame();
  }

  exitPokerToLevelSelect() {
    this.exitPoker(true);
    if (typeof document !== 'undefined' && document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    if (typeof window !== 'undefined' && window.focus) {
      window.focus();
    }
    this.ui.renderLevelsGrid(this.unlockedLevel, this.currentLevelId, (selectedId) => {
      this.audio.init();
      this.audio.playStart();
      this.switchLevel(selectedId);
      this.ui.hideLevelsModal(true);
      this.startGame();
    });
    this.ui.showLevelsModal();
    this.ui.showToast('Select an expedition stage to earn chips!', 2500);
  }

  openDuelSetup() {
    mobileViewport.setMode('1v1');
    this.audio.init();
    this.audio.playCoin();
    this.state = 'DUEL_SETUP';
    this.selectedDuelLevelId = this.currentLevelId || 1;

    // Show 3D dual characters with lobby idle animations
    this.sceneManager.setDuelSetupMode(true, true);

    // Position P1 (George) on left, P2 (Karako) on right
    if (this.lobbyChar) {
      this.lobbyChar.group.position.set(-2.85, 0, 0.6);
      if (this.lobbyChar.characterModel) this.lobbyChar.characterModel.rotation.y = 0.35;
      this.lobbyChar.setBadgeVisible(true);
      this.lobbyChar.show('lobby');
    }
    if (this.lobbyChar2) {
      this.lobbyChar2.group.position.set(2.85, 0, 0.6);
      if (this.lobbyChar2.characterModel) this.lobbyChar2.characterModel.rotation.y = -0.35;
      this.lobbyChar2.setBadgeVisible(true);
      this.lobbyChar2.show('lobby');
    }
    if (this.lobbyWelcomeSign) {
      this.lobbyWelcomeSign.hide();
    }
    if (this.netaDefeatChar) {
      this.netaDefeatChar.hide();
    }

    if (this.player) this.player.group.visible = false;
    if (this.player2) this.player2.group.visible = false;

    // Show the 1v1 Duel Setup UI Modal
    this.ui.showDuelSetupModal(this.unlockedLevel, this.selectedDuelLevelId, (selectedLevelId) => {
      this.selectedDuelLevelId = selectedLevelId;
    });
  }

  async startDuelFight() {
    mobileViewport.setMode('1v1');
    this.audio.init();
    this.audio.playStart();
    this.ui.hideDuelSetupModal(true);

    // Ensure player2 (Karako) model and animations are fully loaded before jumping into run
    if (this.player2 && !this.player2.modelLoaded) {
      this.ui.showToast('Summoning Karako to the arena...', 1200);
      try {
        await this.player2.ready;
      } catch (e) {
        console.warn("Player2 ready wait:", e);
      }
    }

    if (this.lobbyChar2) {
      this.lobbyChar2.hide();
      this.lobbyChar2.setBadgeVisible(false);
    }
    if (this.lobbyChar) {
      this.lobbyChar.hide();
      this.lobbyChar.group.position.set(0, 0, 0);
      this.lobbyChar.setBadgeVisible(false);
    }
    this.sceneManager.setDuelSetupMode(false);
    this.switchLevel(this.selectedDuelLevelId);
    this.startGame(true);
  }

  closeDuelSetup() {
    mobileViewport.setMode('lobby');
    this.audio.init();
    this.ui.hideDuelSetupModal();
    if (this.lobbyChar2) {
      this.lobbyChar2.hide();
      this.lobbyChar2.setBadgeVisible(false);
    }
    this.sceneManager.setDuelSetupMode(false);
    if (this.lobbyChar) {
      this.lobbyChar.group.position.set(0, 0, 0);
      if (this.lobbyChar.characterModel) this.lobbyChar.characterModel.rotation.y = 0.15;
      this.lobbyChar.setBadgeVisible(false);
    }
    this.enterLobby();
  }

  startGame(is1v1 = null) {
    if (is1v1 !== null) {
      this.is1v1Mode = !!is1v1;
    }
    mobileViewport.setMode(this.is1v1Mode ? '1v1' : 'solo');
    if (this.clock) {
      this.clock.getDelta(); // flush delta timestamp to prevent time jump on retry
    }
    this.damageStats = { p1: 0, p2: 0 };
    this.duelWinner = null;
    this.input.set1v1Mode(this.is1v1Mode);
    if (this.input) this.input.setEnabled(true);
    if (typeof document !== 'undefined' && document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    if (typeof window !== 'undefined' && window.focus) {
      window.focus();
    }
    this.sceneManager.set1v1Mode(this.is1v1Mode);
    this.track.set1v1Mode(this.is1v1Mode);

    this.audio.playStart();
    this.audio.playMusic('play');
    this.state = 'PLAYING';
    this.sceneManager.setLobbyMode(false);
    this.sceneManager.setDuelSetupMode(false);
    if (this.lobbyChar) {
      this.lobbyChar.hide();
      this.lobbyChar.setBadgeVisible(false);
    }
    if (this.lobbyChar2) {
      this.lobbyChar2.hide();
      this.lobbyChar2.setBadgeVisible(false);
    }
    if (this.netaDefeatChar) {
      this.netaDefeatChar.hide();
    }
    if (this.lobbyWelcomeSign) {
      this.lobbyWelcomeSign.hide();
    }
    this.player.group.visible = true;

    if (this.is1v1Mode && this.player2) {
      this.player2.group.visible = true;
      this.player2.reset(true);
      this.player2.setBadgeVisible(true);
    } else if (this.player2) {
      this.player2.group.visible = false;
      this.player2.setBadgeVisible(false);
    }

    if (!this.currentBoss) {
      this.currentBoss = createBossForLevel(this.currentLevelId, this.sceneManager.scene);
      this.monkey = this.currentBoss;
    }
    this.currentBoss.group.visible = true;

    if (this.currentLevelConfig?.skyPreset) {
      this.sceneManager.applySkyPreset(this.currentLevelConfig.skyPreset);
    }

    this.coins = 0;
    this.distance = 0;
    this.baseSpeed = this.currentLevelConfig.baseSpeed || 19;
    this.currentSpeed = this.baseSpeed;
    this.resetAllGameplayAbilities();
    this.collectedCards = { A: false, K: false, Q: false, J: false };

    this.player.reset(this.is1v1Mode);
    this.player.setBadgeVisible(this.is1v1Mode);
    this.currentBoss.reset();
    this.track.setLevelConfig(this.currentLevelConfig);
    this.track.reset();

    if (this.track && this.sceneManager.currentSkyPreset) {
      this.track.setNightMode(!!this.sceneManager.currentSkyPreset.isNight);
    }
    this.sceneManager.cloudManager?.reset?.();
    this.projectiles.clear();

    if (this.is1v1Mode) {
      this.ui.show1v1HUD(this.currentLevelConfig);
    } else {
      this.ui.showGameHUD(this.currentLevelConfig);
      this.ui.resetCardsHUD(this.currentLevelId);
    }
  }

  pauseGame() {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    if (this.input) this.input.enabled = false;
    this.audio.pauseMusic();
    this.ui.showPauseMenu(this.currentLevelConfig, this.distance, this.coins);
  }

  resumeGame() {
    if (this.state !== 'PAUSED') return;
    this.ui.hidePauseMenu();
    if (this.input) this.input.enabled = true;
    this.clock.getDelta(); // flush delta timestamp to prevent time leap
    this.audio.resumeMusic();
    this.state = 'PLAYING';
  }

  handlePlayerDeath(reason, obstacleType = 'low', obsZ = null) {
    this.state = 'GAMEOVER';
    this.audio.stopMusic();
    this.player.crash(obstacleType, obsZ);
    this.audio.playCrash(this.player?.characterId || 'george');
    this.sceneManager.triggerShake(0.5);

    // Bank any collected chips into persistent bankroll
    const runCoins = this.coins;
    if (runCoins > 0) {
      this.bankrollManager.addCash(runCoins);
    }

    setTimeout(() => {
      this.state = 'LOBBY';
      this.resetAllGameplayAbilities();
      if (this.player) {
        this.player.reset();
        this.player.group.visible = false;
        this.player.setBadgeVisible(false);
      }
      if (this.player2) {
        this.player2.reset();
        this.player2.group.visible = false;
        this.player2.setBadgeVisible(false);
      }
      if (this.currentBoss) this.currentBoss.group.visible = false;
      this.track.reset();
      if (this.track && this.sceneManager.currentSkyPreset) {
        this.track.setNightMode(!!this.sceneManager.currentSkyPreset.isNight);
      }
      this.sceneManager.cloudManager?.reset?.();
      this.sceneManager.setLobbyMode(true, true);
      if (this.lobbyWelcomeSign) this.lobbyWelcomeSign.hide();
      this.lobbyChar.show('defeat');
      if (this.netaDefeatChar) this.netaDefeatChar.show();
      this.audio.playMusic('menu');
      this.coins = this.bankrollManager.getCash();
      this.updatePokerBadges();
      this.ui.updateVaultCounters(this.coins, this.bankrollManager.getAnimals());
      mobileViewport.setMode(this.is1v1Mode ? '1v1' : 'solo');
      this.ui.showGameOver(
        reason,
        this.distance,
        runCoins,
        this.currentBoss ? this.currentBoss.hp : 0,
        this.currentLevelConfig,
        this.coins
      );
    }, 1150);
  }

  handleVictory() {
    if (this.state !== 'PLAYING') return;
    this.state = 'VICTORY';
    this.audio.stopMusic();
    this.audio.playVictory(this.player?.characterId || 'george');
    this.sceneManager.triggerShake(0.4);

    // Stop runner & switch to stop_run animation
    if (this.player) {
      this.player.stopRun();
    }

    // Unlock next stage!
    const nextUnlocked = unlockLevel(this.currentLevelId + 1);
    this.unlockedLevel = nextUnlocked;

    const runCoins = this.coins;

    // Stage victory reward coins
    const bonus = this.currentLevelConfig.rewardCoins || 50;
    this.coins += bonus;

    // Add defeated animal boss trophy to permanent collection!
    const animalKey = this.currentLevelConfig.animalKey;
    if (animalKey) {
      this.bankrollManager.addAnimal(animalKey, 1);
      const meta = ANIMAL_TROPHIES[animalKey];
      const trophyName = meta ? meta.name : animalKey.toUpperCase();
      this.ui.showToast(`🏆 ${trophyName} ADDED TO POKER TROPHIES!`, 3000);
    }

    // Commit entire run earnings (collected chips + victory bonus) to persistent bankroll
    this.bankrollManager.addCash(this.coins);

    const isLastLevel = (this.currentLevelId >= 6);

    setTimeout(() => {
      this.state = 'LOBBY';
      this.resetAllGameplayAbilities();
      if (this.player) {
        this.player.reset();
        this.player.group.visible = false;
        this.player.setBadgeVisible(false);
      }
      if (this.player2) {
        this.player2.reset();
        this.player2.group.visible = false;
        this.player2.setBadgeVisible(false);
      }
      if (this.currentBoss) this.currentBoss.group.visible = false;
      this.track.reset();
      if (this.track && this.sceneManager.currentSkyPreset) {
        this.track.setNightMode(!!this.sceneManager.currentSkyPreset.isNight);
      }
      this.sceneManager.cloudManager?.reset?.();
      this.sceneManager.setLobbyMode(true, true);
      if (this.lobbyWelcomeSign) this.lobbyWelcomeSign.hide();
      this.lobbyChar.show('win');
      if (this.netaDefeatChar) this.netaDefeatChar.hide();
      this.audio.playMusic('menu');
      const vaultCash = this.bankrollManager.getCash();
      this.updatePokerBadges();
      this.ui.updateVaultCounters(vaultCash, this.bankrollManager.getAnimals());
      mobileViewport.setMode(this.is1v1Mode ? '1v1' : 'solo');
      this.ui.showVictory(this.distance, runCoins, this.currentLevelConfig, isLastLevel, vaultCash);
    }, 3200);
  }

  handle1v1DuelOver(winnerId, reason) {
    if (this.state !== 'PLAYING') return;
    this.state = 'GAMEOVER';
    this.duelWinner = winnerId;
    this.resetAllGameplayAbilities();
    this.audio.stopMusic();

    const winnerCharId = (winnerId === 'p2')
      ? (this.player2?.characterId || 'karako')
      : (this.player?.characterId || 'george');

    const p1Died = this.player ? this.player.isDead : false;
    const p2Died = this.player2 ? this.player2.isDead : false;
    const someoneDied = p1Died || p2Died;

    if (winnerId) {
      if (someoneDied) {
        // Give the loser's wipeout defeat voice a moment to register before triumphant celebration
        setTimeout(() => {
          if (this.state === 'GAMEOVER' || this.state === 'DUEL_RESULT') {
            this.audio.playVictory(winnerCharId);
          }
        }, 400);
      } else {
        this.audio.playVictory(winnerCharId);
      }
    } else {
      this.audio.playCrash();
    }
    this.sceneManager.triggerShake(0.6);

    // Stop runners & switch to appropriate animation:
    // Winner stops and celebrates.
    // Loser who is still alive on the lanes (the other player shot the animal) plays lose_1v1!
    if (winnerId === 'p1') {
      if (this.player && !this.player.isDead) this.player.stopRun();
      if (this.player2 && !this.player2.isDead) this.player2.loseDuel();
    } else if (winnerId === 'p2') {
      if (this.player2 && !this.player2.isDead) this.player2.stopRun();
      if (this.player && !this.player.isDead) this.player.loseDuel();
    } else {
      if (this.player && !this.player.isDead) this.player.stopRun();
      if (this.player2 && !this.player2.isDead) this.player2.stopRun();
    }

    // After letting the in-game animation register for a moment, transition to the 3D duel result showcase
    setTimeout(() => {
      this.enterDuelResultShowcase(winnerId, reason, p1Died, p2Died);
    }, 1400);
  }

  enterDuelResultShowcase(winnerId, reason, p1Died, p2Died) {
    this.state = 'DUEL_RESULT';
    this.resetAllGameplayAbilities();

    // Disable split screen mode so unified single-camera showcase is rendered
    this.sceneManager.set1v1Mode(false);

    // Hide active gameplay runners and boss
    if (this.player) {
      this.player.group.visible = false;
      this.player.setBadgeVisible(false);
    }
    if (this.player2) {
      this.player2.group.visible = false;
      this.player2.setBadgeVisible(false);
    }
    if (this.currentBoss) {
      this.currentBoss.group.visible = false;
    }
    if (this.lobbyWelcomeSign) {
      this.lobbyWelcomeSign.hide();
    }

    // Switch scene camera to the shared dual-character showcase
    this.sceneManager.setDuelSetupMode(true, true);
    this.track.reset();
    if (this.sceneManager.cloudManager?.reset) {
      this.sceneManager.cloudManager.reset();
    }

    // Position P1 (George) on left, P2 (Karako) on right with win/lose poses
    if (this.lobbyChar) {
      this.lobbyChar.group.position.set(-2.85, 0, 0.6);
      if (this.lobbyChar.characterModel) this.lobbyChar.characterModel.rotation.y = 0.35;
      this.lobbyChar.setBadgeVisible(true);
      this.lobbyChar.setDuelPose(winnerId === 'p1' ? 'win' : 'lose');
    }
    if (this.lobbyChar2) {
      this.lobbyChar2.group.position.set(2.85, 0, 0.6);
      if (this.lobbyChar2.characterModel) this.lobbyChar2.characterModel.rotation.y = -0.35;
      this.lobbyChar2.setBadgeVisible(true);
      this.lobbyChar2.setDuelPose(winnerId === 'p2' ? 'win' : 'lose');
    }

    this.ui.show1v1Result(
      winnerId,
      reason,
      this.damageStats.p1,
      this.damageStats.p2,
      p1Died,
      p2Died
    );
  }

  applyPickupToPlayer(p, pl) {
    const isP2 = (pl && pl.id === 'p2');
    const pTag = isP2 ? '🔴 P2' : '🔵 P1';
    const pPos = pl.group.position;

    if (p.type === 'coin' || p.type === 'chip') {
      const chipValue = p.value || 1;
      this.coins += chipValue;
      if (this.audio.playChip) {
        this.audio.playChip(p.tierKey || 'white', chipValue);
      } else {
        this.audio.playCoin();
      }
      if (chipValue >= 25) {
        const tierTitle = p.tierKey === 'black' ? '👑 $100 JACKPOT BLACK CHIP!' : '🎰 +$25 VIP GREEN CHIP!';
        this.ui.showToast(tierTitle, 1600);
      }
    } 
    else if (p.type === 'gun') {
      this.audio.playShoot();
      pl.triggerGunShoot();
      if (!isP2) {
        this.gunBurstActive = true;
        setTimeout(() => {
          this.gunBurstActive = false;
        }, 1200);
      }
      this.projectiles.spawnBurst(pPos, this.currentBoss, 3, pl);
      if (this.is1v1Mode) {
        this.ui.showToast(`${pTag} PLASMA BURST FIRED!`, 1200);
      }
    } 
    else if (p.type === 'fly') {
      this.audio.playFlyStart();
      pl.startFlight(6.0);
      this.track.spawnSkywayCorridor(
        pPos.z,
        this.currentLevelId,
        this.currentLevelConfig,
        this.collectedCards
      );
      this.ui.showToast(`${pTag} FLIGHT SKYWAY ENGAGED!`);
    }
    else if (p.type === 'aerial_ring') {
      this.audio.playRingPass();
      pl.extendFlight(1.0, 8.5);
      this.coins += 5;
      this.sceneManager.triggerShake(0.18);
      this.ui.showToast(`${pTag} RING BOOST! +1s`);
    }
    else if (p.type === 'sky_bomb') {
      this.audio.playBombDrop();
      this.projectiles.spawnBombDrop(pPos, this.currentBoss, 35, pl);
      this.ui.showToast(`${pTag} AIR STRIKE FIRED AT TARGET!`);
    }
    else if (p.type === 'card_glyph') {
      if (this.is1v1Mode) {
        this.audio.playRoyalFlush();
        this.sceneManager.triggerShake(0.7);
        this.projectiles.spawnCelestialStrike(this.currentBoss, 50, pl);
        this.ui.showToast(`${pTag} SUMMONED CELESTIAL STRIKE (-50 HP)!`);
      } else {
        const letter = p.letter;
        this.collectedCards[letter] = true;
        const count = Object.values(this.collectedCards).filter(Boolean).length;
        this.audio.playCardCollect(count);
        this.ui.updateCardsHUD(this.collectedCards, this.currentLevelId);
        this.ui.showToast(`🃏 COLLECTED GLYPH [ ${letter} ] (${count}/4)`);

        if (this.collectedCards.A && this.collectedCards.K && this.collectedCards.Q && this.collectedCards.J) {
          this.audio.playRoyalFlush();
          this.coins += 100;
          this.sceneManager.triggerShake(0.7);
          this.projectiles.spawnCelestialStrike(this.currentBoss, 50, pl);
          this.ui.triggerRoyalFlushActivation();
          this.collectedCards = { A: false, K: false, Q: false, J: false };
        }
      }
    }
    else if (p.type === 'shield') {
      this.audio.playShield();
      pl.startShield(4.5);
      this.ui.showToast(`${pTag} THUNDER SHIELD ACTIVATED!`);
    }
    else if (p.type === 'rocket') {
      this.audio.playRocket();
      if (!isP2) {
        this.rocketActive = true;
        setTimeout(() => {
          this.rocketActive = false;
        }, 1500);
      }
      this.projectiles.spawnRocket(pPos, this.currentBoss, 45, pl);
      this.ui.showToast(`${pTag} RPG ROCKET FIRED!`);
    }
    else if (p.type === 'slowmo') {
      this.audio.playSlowMo();
      this.slowMoActive = true;
      this.slowMoTimer = 4.0;
      this.ui.showToast('⏳ TIME WARP ENGAGED!');
    }
  }

  checkCollisions() {
    if (this.state !== 'PLAYING') return;

    const activePlayers = (this.is1v1Mode && this.player2 && !this.player2.isDead)
      ? [this.player, this.player2].sort((a, b) => a.group.position.z - b.group.position.z)
      : [this.player];

    // 1. Obstacle Collisions
    for (let i = 0; i < this.track.obstacles.length; i++) {
      const obs = this.track.obstacles[i];
      let obstacleRemoved = false;

      for (const pl of activePlayers) {
        if (pl.isDead || pl.isFlying) continue;

        const pPos = pl.group.position;
        const dz = Math.abs(obs.mesh.position.z - pPos.z);
        if (dz > 4) continue;

        if (pl.collider.intersectsBox(obs.collider)) {
          if (pl.isShielded) {
            this.audio.playObstacleSmash();
            this.sceneManager.triggerShake(0.35);
            this.sceneManager.scene.remove(obs.mesh);
            this.track.obstacles.splice(i, 1);
            i--;
            obstacleRemoved = true;
            break;
          }

          if (this.is1v1Mode) {
            this.sceneManager.triggerShake(0.35);
            const res = pl.takeDamageOrStumble(obs.type, obs.mesh.position.z);
            const pTag = (pl.id === 'p2') ? 'KARAKO' : 'GEORGE';
            if (res.died) {
              const charId = pl.characterId || ((pl.id === 'p2') ? 'karako' : 'george');
              this.audio.playCharacterLose(charId);
              const winnerId = (pl.id === 'p2') ? 'p1' : 'p2';
              const winnerName = (winnerId === 'p2') ? 'KARAKO' : 'GEORGE';
              this.handle1v1DuelOver(winnerId, `${pTag} WIPED OUT! ${winnerName} WINS!`);
              return;
            } else {
              this.audio.playObstacleSmash();
              this.ui.showToast(`⚠️ ${pTag} HIT OBSTACLE! (${res.remainingHearts}/3 HEARTS)`, 1500);
            }
          } else {
            this.handlePlayerDeath(obs.reason, obs.type, obs.mesh.position.z);
            return;
          }
        }
      }
      if (obstacleRemoved) continue;
    }

    // 2. Aerodynamic Coin Magnet for flying players
    for (const pl of activePlayers) {
      if (!pl.isFlying || pl.isDead) continue;
      const pPos = pl.group.position;
      const playerCheckY = pPos.y + 0.6;
      for (let i = 0; i < this.track.pickups.length; i++) {
        const p = this.track.pickups[i];
        if (p.collected || !p.mesh) continue;
        const dz = p.mesh.position.z - pPos.z;
        if (dz < 1.0 && dz > -10.0 && (p.type === 'coin' || p.type === 'chip')) {
          const dx = Math.abs(p.mesh.position.x - pPos.x);
          const dy = Math.abs(p.mesh.position.y - playerCheckY);
          if (dx < 3.2 && dy < 4.8) {
            p.mesh.position.x = THREE.MathUtils.lerp(p.mesh.position.x, pPos.x, 0.35);
            p.mesh.position.y = THREE.MathUtils.lerp(p.mesh.position.y, playerCheckY, 0.35);
          }
        }
      }
    }

    // 3. Pickup Collisions (Equitable / lead-based exclusive looting)
    for (let i = this.track.pickups.length - 1; i >= 0; i--) {
      const p = this.track.pickups[i];
      if (p.collected || !p.mesh) continue;

      let hitPlayer = null;
      for (const pl of activePlayers) {
        if (pl.isDead) continue;
        const pPos = pl.group.position;
        const dz = Math.abs(p.mesh.position.z - pPos.z);
        if (dz > 3.5) continue;

        const checkY = pl.isFlying ? pPos.y + 0.6 : (pl.isSliding ? pPos.y + 0.4 : pPos.y + 1.0);
        const checkPos = new THREE.Vector3(pPos.x, checkY, pPos.z);
        const dist = p.mesh.position.distanceTo(checkPos);

        if (dist < p.radius) {
          hitPlayer = pl;
          break;
        }
      }

      if (hitPlayer) {
        p.collected = true;
        this.sceneManager.scene.remove(p.mesh);

        let recipient = hitPlayer;

        // In 1v1 mode: if both players are alive and sharing the same lane:
        if (this.is1v1Mode && this.player && this.player2 && !this.player.isDead && !this.player2.isDead) {
          const bothInSameLane = (this.player.currentLane === this.player2.currentLane);
          if (bothInSameLane) {
            const zDiff = Math.abs(this.player.group.position.z - this.player2.group.position.z);
            if (zDiff < 0.85) {
              // Running neck-and-neck at the same pace: equal 50/50 random distribution
              recipient = (Math.random() < 0.5) ? this.player : this.player2;
            } else {
              // Front runner who is clearly ahead gets the pickup
              recipient = (this.player.group.position.z < this.player2.group.position.z) ? this.player : this.player2;
            }
          }
        }

        this.applyPickupToPlayer(p, recipient);
      }
    }
  }

  update(delta) {
    if (this.state === 'PAUSED') return;

    if (this.state === 'POKER') {
      if (this.pokerTable) {
        this.pokerTable.update(delta);
      }
      return;
    }

    if (this.state === 'LOBBY' || this.state === 'LOADING') {
      if (this.lobbyChar) this.lobbyChar.update(delta);
      if (this.lobbyWelcomeSign) this.lobbyWelcomeSign.update(delta);
      if (this.netaDefeatChar && this.netaDefeatChar.visible) this.netaDefeatChar.update(delta);
    } else if (this.state === 'GAMEOVER' || this.state === 'VICTORY') {
      if (this.lobbyChar) this.lobbyChar.update(delta);
      if (this.netaDefeatChar && this.netaDefeatChar.visible) this.netaDefeatChar.update(delta);
    } else if (this.state === 'DUEL_SETUP' || this.state === 'DUEL_RESULT') {
      if (this.lobbyChar) this.lobbyChar.update(delta);
      if (this.lobbyChar2) this.lobbyChar2.update(delta);
    }

    if (this.state === 'PLAYING') {
      // Slow-Mo time dilation calculation
      if (this.slowMoActive) {
        this.slowMoTimer -= delta;
        if (this.slowMoTimer <= 0) {
          this.slowMoActive = false;
        }
      }
      const timeScale = this.slowMoActive ? 0.6 : 1.0;
      const gameDelta = delta * timeScale;

      // Speed progression over distance
      this.currentSpeed = Math.min(this.maxSpeed, this.baseSpeed + (this.distance / 120) * 1.5);
      this.distance += this.currentSpeed * gameDelta;

      // Entities update (player inputs stay snappy, track & boss slow in slow-mo)
      if (this.player) this.player.update(delta, this.currentSpeed * timeScale);
      if (this.is1v1Mode && this.player2) this.player2.update(delta, this.currentSpeed * timeScale);

      // 1v1 Mutual Shoulder-Bump Physics (Smoothly prevents clipping during lane crossover transitions)
      if (this.is1v1Mode && this.player && this.player2 && !this.player.isDead && !this.player2.isDead) {
        const p1Pos = this.player.group.position;
        const p2Pos = this.player2.group.position;
        const dz = Math.abs(p1Pos.z - p2Pos.z);
        const dx = p1Pos.x - p2Pos.x;
        const absDx = Math.abs(dx);
        const minSpacing = 0.78; // Minimum lateral clearance between character centerlines

        if (dz < 1.1 && absDx < minSpacing && Math.abs(p1Pos.y - p2Pos.y) < 1.0) {
          const push = ((minSpacing - absDx) * 0.5) * Math.min(1.0, delta * 14);
          if (dx < 0) {
            p1Pos.x -= push;
            p2Pos.x += push;
          } else {
            p1Pos.x += push;
            p2Pos.x -= push;
          }
        }
      }

      // Boss updates to target lead runner
      let leadPos = this.player.group.position;
      if (this.is1v1Mode && this.player2 && !this.player2.isDead) {
        if (this.player2.group.position.z < this.player.group.position.z) {
          leadPos = this.player2.group.position;
        }
      }
      if (this.currentBoss) this.currentBoss.update(gameDelta, leadPos);

      // Track chunk generation & recycling (tracking both players)
      if (this.track) {
        this.track.update(
          this.player.group.position,
          (this.is1v1Mode && this.player2) ? this.player2.group.position : null
        );
      }

      // Projectiles update & boss hit callback (with shooter attribution)
      if (this.projectiles) {
        this.projectiles.update(delta, (damage, type, shooter) => {
          const remainingHp = this.currentBoss.takeDamage(damage);
          const shooterId = (shooter && shooter.id === 'p2') ? 'p2' : 'p1';

          if (this.is1v1Mode) {
            if (shooterId === 'p2') {
              this.damageStats.p2 += damage;
            } else {
              this.damageStats.p1 += damage;
            }
          }

          if (type === 'celestial') {
            this.audio.playRoyalFlush();
            this.sceneManager.triggerShake(0.7);
          } else if (type === 'bomb') {
            this.audio.playBombDrop();
            this.sceneManager.triggerShake(0.45);
          } else if (type === 'rocket' || type === true) {
            this.audio.playRocket();
            this.sceneManager.triggerShake(0.55);
          } else {
            this.audio.playMonkeyHit();
            this.sceneManager.triggerShake(0.3);
          }
          this.ui.showHitFeedback(damage, type);

          if (remainingHp <= 0) {
            if (this.is1v1Mode) {
              const winnerName = (shooterId === 'p2') ? 'KARAKO' : 'GEORGE';
              this.handle1v1DuelOver(shooterId, `${winnerName} DELIVERED FATAL KNOCKDOWN BLOW!`);
            } else {
              this.handleVictory();
            }
          }
        });
      }

      // Check collisions
      this.checkCollisions();

      // Update HUD
      if (this.is1v1Mode && this.player && this.player2 && this.currentBoss) {
        this.ui.update1v1HUD(
          this.currentBoss.hp,
          this.currentBoss.maxHp,
          this.player.hearts,
          this.player2.hearts,
          this.damageStats.p1,
          this.damageStats.p2,
          this.currentLevelConfig
        );
      } else if (this.player && this.currentBoss) {
        this.ui.updateHUD(
          this.coins,
          this.distance,
          this.currentBoss.hp,
          this.currentBoss.maxHp,
          this.player.flyTimer,
          this.player.flyDuration,
          this.gunBurstActive,
          this.player.shieldTimer,
          this.player.shieldDuration,
          this.slowMoTimer,
          5.0,
          this.rocketActive,
          this.currentLevelConfig
        );
      }
    } 
    else if (this.state === 'GAMEOVER') {
      if (this.player && this.player.group.visible) {
        this.player.update(delta, 0);
      }
      if (this.is1v1Mode && this.player2 && this.player2.group.visible) {
        this.player2.update(delta, 0);
      }
      if (this.currentBoss) this.currentBoss.update(delta, this.player.group.position);
    } 
    else if (this.state === 'VICTORY') {
      this.currentSpeed = Math.max(0, this.currentSpeed - delta * 24);
      if (this.player && this.player.group.visible) {
        this.player.update(delta, this.currentSpeed);
      }
      if (this.is1v1Mode && this.player2 && this.player2.group.visible) {
        this.player2.update(delta, this.currentSpeed);
      }
      if (this.currentBoss) this.currentBoss.update(delta, this.player.group.position);
      if (this.track && this.currentSpeed > 0.1) {
        this.track.update(
          this.player.group.position,
          (this.is1v1Mode && this.player2) ? this.player2.group.position : null
        );
      }
    }

    // Camera follow (supports split screen dual cameras and duel setup)
    if (this.player) {
      const camTargetPos = (this.sceneManager.isLobby || this.sceneManager.isDuelSetup)
        ? (this.lobbyChar ? this.lobbyChar.group.position : new THREE.Vector3(0, 0, 0))
        : this.player.group.position;

      this.sceneManager.updateCamera(
        camTargetPos,
        this.player.isFlying,
        delta,
        (this.is1v1Mode && this.player2) ? this.player2.group.position : null,
        (this.is1v1Mode && this.player2) ? this.player2.isFlying : false
      );
    }
  }

  animate() {
    requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 0.1);
    if (this.state !== 'PAUSED') {
      this.update(delta);
    }
    this.sceneManager.render();
  }
}

// Instantiate game when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  window.game = new Game();
});
