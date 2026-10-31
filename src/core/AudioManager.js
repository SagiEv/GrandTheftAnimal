// Synthesized Web Audio API Sound Effects & Looped Background Music
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.musicMuted = false;
    this.sfxMuted = false;
    this.coinPitchStep = 0;
    this.lastCoinTime = 0;
    this.lastStartTime = 0;

    // Loaded audio buffers and audio element fallbacks for SFX
    this.buffers = {};
    this.audioElements = {};
    this.soundUrls = {
      start: '/audio/start.ogg',
      lose: '/audio/lose.ogg',
      success: '/audio/success.ogg',
      karako_win: '/audio/karako_win.ogg',
      karako_lose: '/audio/karako_lose.ogg'
    };

    // Background Music Tracks
    this.currentMusicTrack = null;
    this.musicUrls = {
      loading: '/audio/loading_music.ogg',
      menu: '/audio/menu_music.ogg',
      play: '/audio/play_music.ogg'
    };
    this.musicElements = {};
    this.musicVolume = 0.5;

    this.preloadAudio();
    this.initMusicElements();
    this.setupAutoplayUnlock();
  }

  preloadAudio() {
    for (const [key, url] of Object.entries(this.soundUrls)) {
      try {
        const audio = new Audio(url);
        audio.preload = 'auto';
        audio.loop = false;
        audio.load();
        this.audioElements[key] = audio;
      } catch (e) {
        // Browser Audio constructor fallback
      }
    }
  }

  initMusicElements() {
    for (const [key, url] of Object.entries(this.musicUrls)) {
      try {
        const audio = new Audio(url);
        audio.preload = 'auto';
        audio.volume = this.musicVolume;

        if (key === 'loading') {
          // Loading track starts at 01:00 (60s) and loops back to 01:00
          audio.loop = false;
          audio.addEventListener('ended', () => {
            if (this.currentMusicTrack === 'loading' && !this.musicMuted) {
              audio.currentTime = 60.0;
              audio.play().catch(() => {});
            }
          });

          const setOffset = () => {
            try {
              if (audio.currentTime < 60) {
                audio.currentTime = 60.0;
              }
            } catch (e) {}
          };
          audio.addEventListener('loadedmetadata', setOffset, { once: true });
          audio.addEventListener('canplay', setOffset, { once: true });
        } else {
          // Menu and gameplay music loop continuously
          audio.loop = true;
        }

        audio.load();
        this.musicElements[key] = audio;
      } catch (e) {
        console.warn(`Failed to initialize music element for ${key}:`, e);
      }
    }
  }

  setupAutoplayUnlock() {
    const unlock = () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('click', unlock);

      this.init();
      this.unlocked = true;
      if (this.currentMusicTrack && !this.musicMuted) {
        const audio = this.musicElements[this.currentMusicTrack];
        if (audio && audio.paused) {
          if (this.currentMusicTrack === 'loading' && audio.currentTime < 60) {
            audio.currentTime = 60.0;
          }
          audio.volume = this.musicVolume;
          audio.play().catch(() => {});
        }
      }

      if (typeof this.onUnlock === 'function') {
        this.onUnlock();
      }
    };

    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true });
    window.addEventListener('click', unlock, { once: true });
  }

  init() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.initialized) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
      this.initialized = true;

      // Decode audio buffers for instant WebAudio playback
      this.loadBuffers();
    } catch (e) {
      console.warn("AudioContext not supported", e);
    }
  }

  async loadBuffers() {
    for (const [key, url] of Object.entries(this.soundUrls)) {
      try {
        const response = await fetch(url);
        if (!response.ok) continue;
        const arrayBuffer = await response.arrayBuffer();
        if (this.ctx) {
          const decoded = await this.ctx.decodeAudioData(arrayBuffer);
          this.buffers[key] = decoded;
        }
      } catch (err) {
        console.warn(`Could not decode audio buffer for ${key}:`, err);
      }
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // --- Background Music Controls ---

  playMusic(trackKey) {
    if (this.currentMusicTrack === trackKey) {
      const currentAudio = this.musicElements[trackKey];
      if (currentAudio && currentAudio.paused && !this.musicMuted) {
        currentAudio.play().catch(() => {});
      }
      return;
    }

    // Stop previous music track
    if (this.currentMusicTrack && this.musicElements[this.currentMusicTrack]) {
      const prevAudio = this.musicElements[this.currentMusicTrack];
      try {
        prevAudio.pause();
        if (this.currentMusicTrack === 'loading') {
          prevAudio.currentTime = 60.0;
        } else {
          prevAudio.currentTime = 0;
        }
      } catch (e) {}
    }

    this.currentMusicTrack = trackKey;
    const newAudio = this.musicElements[trackKey];
    if (!newAudio) return;

    if (trackKey === 'loading') {
      try {
        if (newAudio.currentTime < 60) {
          newAudio.currentTime = 60.0;
        }
      } catch (e) {}
    }

    if (!this.musicMuted) {
      newAudio.volume = this.musicVolume;
      newAudio.play().catch(() => {
        // Handled by setupAutoplayUnlock
      });
    }
  }

  stopMusic() {
    if (this.currentMusicTrack && this.musicElements[this.currentMusicTrack]) {
      try {
        this.musicElements[this.currentMusicTrack].pause();
      } catch (e) {}
    }
    this.currentMusicTrack = null;
  }

  pauseMusic() {
    if (this.currentMusicTrack && this.musicElements[this.currentMusicTrack]) {
      try {
        this.musicElements[this.currentMusicTrack].pause();
      } catch (e) {}
    }
  }

  resumeMusic() {
    if (this.currentMusicTrack && this.musicElements[this.currentMusicTrack] && !this.musicMuted) {
      try {
        this.musicElements[this.currentMusicTrack].play().catch(() => {});
      } catch (e) {}
    }
  }

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.musicMuted) {
      if (this.currentMusicTrack && this.musicElements[this.currentMusicTrack]) {
        try {
          this.musicElements[this.currentMusicTrack].pause();
        } catch (e) {}
      }
    } else {
      if (this.currentMusicTrack && this.musicElements[this.currentMusicTrack]) {
        const audio = this.musicElements[this.currentMusicTrack];
        try {
          if (this.currentMusicTrack === 'loading' && audio.currentTime < 60) {
            audio.currentTime = 60.0;
          }
          audio.volume = this.musicVolume;
          audio.play().catch(() => {});
        } catch (e) {}
      }
    }
    return !this.musicMuted;
  }

  toggleSFX() {
    this.sfxMuted = !this.sfxMuted;
    if (this.sfxMuted) {
      Object.values(this.audioElements).forEach(audio => {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch (e) {}
      });
    }
    return !this.sfxMuted;
  }

  toggleMute() {
    // Master mute fallback
    const willMute = !this.musicMuted || !this.sfxMuted;
    this.musicMuted = willMute;
    this.sfxMuted = willMute;
    if (willMute) {
      if (this.currentMusicTrack && this.musicElements[this.currentMusicTrack]) {
        try { this.musicElements[this.currentMusicTrack].pause(); } catch (e) {}
      }
    } else {
      if (this.currentMusicTrack && this.musicElements[this.currentMusicTrack]) {
        try { this.musicElements[this.currentMusicTrack].play().catch(() => {}); } catch (e) {}
      }
    }
    return !this.musicMuted;
  }

  // --- Sound Effects (SFX) ---

  // Poker Chip collect: tiered casino audio with ceramic clacks & jackpot bells
  playChip(tierKey = 'white', value = 1) {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();

    const now = this.ctx.currentTime;

    // Helper: ceramic tactile click sound (transient impact)
    const playCeramicClick = (pitch = 1800, duration = 0.035, vol = 0.15) => {
      const clickOsc = this.ctx.createOscillator();
      const clickGain = this.ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(pitch, now);
      clickOsc.frequency.exponentialRampToValueAtTime(300, now + duration);
      clickGain.gain.setValueAtTime(vol, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      clickOsc.connect(clickGain);
      clickGain.connect(this.ctx.destination);
      clickOsc.start(now);
      clickOsc.stop(now + duration);
    };

    if (tierKey === 'black' || value >= 100) {
      // 1. BLACK CHIP ($100) - Triumphant Casino Jackpot Cascade!
      playCeramicClick(2400, 0.05, 0.25);
      const notes = [1046.5, 1318.5, 1567.98, 2093.0]; // C6 - E6 - G6 - C7
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = now + idx * 0.05;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.22, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.35);
      });
    } else if (tierKey === 'green' || value >= 25) {
      // 2. GREEN CHIP ($25) - High Melodic Triad Bell
      playCeramicClick(2200, 0.04, 0.2);
      const notes = [1318.5, 1661.2, 1975.5]; // E6 - G#6 - B6
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = now + idx * 0.04;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.2, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.28);
      });
    } else if (tierKey === 'red' || value >= 5) {
      // 3. RED CHIP ($5) - Dual Harmonic Chime
      playCeramicClick(2000, 0.035, 0.18);
      [1046.5, 1318.5].forEach(freq => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.14);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
      });
    } else {
      // 4. WHITE CHIP ($1) - Crisp ceramic clack + upward pitch combo
      playCeramicClick(1800, 0.03, 0.14);
      if (now - this.lastCoinTime < 0.6) {
        this.coinPitchStep = Math.min(this.coinPitchStep + 1, 8);
      } else {
        this.coinPitchStep = 0;
      }
      this.lastCoinTime = now;

      const baseFreq = 880 * Math.pow(1.06, this.coinPitchStep); // A5 scale up
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.12);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.18);
    }
  }

  // Coin collect: crystal chime with upward pitch combo
  playCoin() {
    this.playChip('white', 1);
  }

  // Jump: wind / whoosh
  playJump() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.22);
  }

  // Slide: brush / whoosh down
  playSlide() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.25);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.28);
  }

  // Gun pickup & shot: punchy sci-fi laser blast
  playShoot() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.16);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Monkey hit impact: punchy thud & squawk
  playMonkeyHit() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();

    const now = this.ctx.currentTime;
    
    // Impact thud
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(220, now);
    osc1.frequency.exponentialRampToValueAtTime(60, now + 0.15);
    gain1.gain.setValueAtTime(0.4, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    osc1.connect(gain1);
    gain1.connect(this.ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.15);

    // High monkey squawk
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(600, now + 0.05);
    osc2.frequency.linearRampToValueAtTime(750, now + 0.12);
    osc2.frequency.exponentialRampToValueAtTime(400, now + 0.22);
    gain2.gain.setValueAtTime(0.2, now + 0.05);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
    osc2.connect(gain2);
    gain2.connect(this.ctx.destination);
    osc2.start(now + 0.05);
    osc2.stop(now + 0.22);
  }

  // Fly powerup start: ascending jet turbine
  playFlyStart() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(1100, now + 0.4);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.5);
  }

  // Rocket RPG launch & detonation
  playRocket() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.35);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  // Thunder Shield activate: shimmering resonant energy
  playShield() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.linearRampToValueAtTime(880, now + 0.15);
    osc.frequency.linearRampToValueAtTime(660, now + 0.3);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  // Chrono Slow-Mo: descending time-warp resonance
  playSlowMo() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.45);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  // Shield obstacle smash: heavy stone impact
  playObstacleSmash() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.2);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  // Single-shot playback of audio files (start.ogg, lose.ogg, success.ogg)
  playOgg(name, volume = 0.85) {
    if (this.sfxMuted) return;
    this.resume();

    // Prefer WebAudio buffer for instantaneous zero-latency playback
    if (this.ctx && this.buffers[name]) {
      try {
        const source = this.ctx.createBufferSource();
        source.buffer = this.buffers[name];
        source.loop = false;

        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);

        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        source.start(0);
        return;
      } catch (e) {
        console.warn(`WebAudio error playing ${name}:`, e);
      }
    }

    // HTML5 Audio instantaneous fallback using preloaded element
    try {
      const audio = this.audioElements[name];
      if (audio) {
        audio.currentTime = 0;
        audio.volume = Math.max(0, Math.min(1, volume));
        audio.play().catch(() => {});
      } else {
        const fallback = new Audio(this.soundUrls[name]);
        fallback.volume = Math.max(0, Math.min(1, volume));
        fallback.play().catch(() => {});
      }
    } catch (e) {
      console.warn(`HTML Audio play error for ${name}:`, e);
    }
  }

  // Play start sound (start.ogg) once immediately
  playStart() {
    const now = Date.now();
    if (this.lastStartTime && now - this.lastStartTime < 350) {
      return;
    }
    this.lastStartTime = now;
    this.playOgg('start', 0.95);
  }

  // Play default lose sound (lose.ogg) once
  playLose() {
    this.playOgg('lose', 0.9);
  }

  // Play default win sound (success.ogg) once
  playWin() {
    this.playOgg('success', 0.9);
  }

  // Play character-specific victory sound (defaults to George / success.ogg)
  playCharacterWin(characterId = 'george') {
    const key = `${characterId}_win`;
    if (this.soundUrls[key]) {
      this.playOgg(key, 0.95);
    } else {
      this.playWin();
    }
  }

  // Play character-specific defeat sound (defaults to George / lose.ogg)
  playCharacterLose(characterId = 'george') {
    const key = `${characterId}_lose`;
    if (this.soundUrls[key]) {
      this.playOgg(key, 0.95);
    } else {
      this.playLose();
    }
  }

  // Crash / Game Over: play lose sound (optionally per character)
  playCrash(characterId = 'george') {
    this.playCharacterLose(characterId);
  }

  // Victory: play win sound (optionally per character)
  playVictory(characterId = 'george') {
    this.playCharacterWin(characterId);
  }

  // Aerial Ring: Futuristic sonic warp whoosh
  playRingPass() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.28);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.32);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  // Sky Bomb: whistle drop + deep explosive boom
  playBombDrop() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;

    // High falling whistle
    const whistle = this.ctx.createOscillator();
    const whistleGain = this.ctx.createGain();
    whistle.type = 'sawtooth';
    whistle.frequency.setValueAtTime(800, now);
    whistle.frequency.exponentialRampToValueAtTime(160, now + 0.25);
    whistleGain.gain.setValueAtTime(0.2, now);
    whistleGain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    whistle.connect(whistleGain);
    whistleGain.connect(this.ctx.destination);
    whistle.start(now);
    whistle.stop(now + 0.25);

    // Heavy detonation thud
    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(160, now + 0.15);
    boom.frequency.exponentialRampToValueAtTime(35, now + 0.6);
    boomGain.gain.setValueAtTime(0.5, now + 0.15);
    boomGain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
    boom.connect(boomGain);
    boomGain.connect(this.ctx.destination);
    boom.start(now + 0.15);
    boom.stop(now + 0.6);
  }

  // Card Glyph Pickup: Magical ascending chime
  playCardCollect(count = 1) {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;

    const baseFreqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    const freq = baseFreqs[Math.min(3, Math.max(0, count - 1))];

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.22);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Royal Flush Combo Fanfare: Triumphant royal brass chords
  playRoyalFlush() {
    if (this.sfxMuted || !this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const startTime = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.28, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.45);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.45);
    });
  }
}
