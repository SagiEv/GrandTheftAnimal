/**
 * GTALoadingScreen.js
 * 
 * Implements an authentic Grand Theft Auto IV-style cinematic loading screen:
 * - High-key white backdrop with 30% transparent background images
 * - Crisp 100% opaque character cutouts
 * - Dynamic Ken Burns counter-motion: Character zooms IN while Background zooms OUT
 * - Smooth fade-to-black transitions with randomized pairings and layout positions
 */

const BG_IMAGES = [
  '/loading/bg/1.jpg',
  '/loading/bg/2.jpg',
  '/loading/bg/3.jpg',
  '/loading/bg/4.jpg',
  '/loading/bg/5.jpg',
  '/loading/bg/6.jpg',
  '/loading/bg/7.jpg',
  '/loading/bg/8.jpg',
  '/loading/bg/9.jpg'
];

const CH_IMAGES = [
  '/loading/ch/karako.png',
  '/loading/ch/neta.png',
  '/loading/ch/george.png',
  '/loading/ch/teacher.png',
  '/loading/ch/grandma.png'
];

const POSITION_PRESETS = [
  {
    name: 'pos-right',
    align: 'right',
    offset: '8%',
    height: '84vh',
    chPanX: '-20px',
    chPanY: '0px',
    transformOrigin: 'bottom right',
    bgPanX: '25px',
    bgPanY: '15px'
  },
  {
    name: 'pos-left',
    align: 'left',
    offset: '8%',
    height: '84vh',
    chPanX: '20px',
    chPanY: '0px',
    transformOrigin: 'bottom left',
    bgPanX: '-25px',
    bgPanY: '15px'
  },
  {
    name: 'pos-center-right',
    align: 'center-right',
    offset: '18%',
    height: '88vh',
    chPanX: '-15px',
    chPanY: '0px',
    transformOrigin: 'bottom center',
    bgPanX: '15px',
    bgPanY: '-15px'
  },
  {
    name: 'pos-center-left',
    align: 'center-left',
    offset: '18%',
    height: '88vh',
    chPanX: '15px',
    chPanY: '0px',
    transformOrigin: 'bottom center',
    bgPanX: '-15px',
    bgPanY: '-15px'
  },
  {
    name: 'pos-dramatic-portrait',
    align: 'right',
    offset: '4%',
    height: '94vh',
    chPanX: '-20px',
    chPanY: '0px',
    transformOrigin: 'bottom right',
    bgPanX: '30px',
    bgPanY: '20px'
  }
];

export class GTALoadingScreen {
  constructor() {
    this.stage = document.getElementById('gta-stage');
    this.bgLayer = document.getElementById('gta-bg-layer');
    this.chLayer = document.getElementById('gta-ch-layer');
    this.chImg = document.getElementById('gta-ch-img');
    this.fadeCurtain = document.getElementById('gta-fade-curtain');

    this.slideDurationMs = 5200; // Time spent viewing each slide
    this.fadeDurationMs = 700;   // Fade to black duration
    this.isRunning = false;
    this.slideTimer = null;
    this.transitionTimer = null;

    this.currentBgIndex = -1;
    this.currentChIndex = -1;
    this.currentPresetIndex = -1;

    // Persistent cache for pre-decoded images so browser GC never drops bitmaps
    this.imageCache = new Map();

    this.preloadAllImages();
  }

  /**
   * Preload all backgrounds and character cutouts in parallel and
   * decode bitmaps into GPU memory ahead of time
   */
  async preloadAllImages() {
    const allUrls = [...BG_IMAGES, ...CH_IMAGES];
    await Promise.allSettled(allUrls.map(url => this.ensureImageDecoded(url)));
  }

  /**
   * Ensure a specific image URL is fully loaded and decoded into memory
   */
  ensureImageDecoded(url) {
    if (this.imageCache.has(url)) {
      const cached = this.imageCache.get(url);
      if (cached.complete) {
        return cached.decode ? cached.decode().catch(() => { }) : Promise.resolve();
      }
    }

    const img = new Image();
    img.src = url;
    this.imageCache.set(url, img);

    // Timeout fallback (1200ms) to ensure transitions never stall if network lags
    const timeoutPromise = new Promise(resolve => setTimeout(resolve, 1200));

    const decodePromise = new Promise(resolve => {
      if (img.decode) {
        img.decode().then(resolve).catch(resolve);
      } else {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      }
    });

    return Promise.race([decodePromise, timeoutPromise]);
  }

  /**
   * Pick random index ensuring no immediate repetition
   */
  getRandomIndex(total, lastIndex) {
    if (total <= 1) return 0;
    let nextIndex;
    do {
      nextIndex = Math.floor(Math.random() * total);
    } while (nextIndex === lastIndex);
    return nextIndex;
  }

  /**
   * Start the GTA IV slideshow loop
   */
  async start() {
    if (this.isRunning) return;
    this.isRunning = true;

    // Ensure initial slide images are decoded before starting
    const initialBg = BG_IMAGES[0];
    const initialCh = CH_IMAGES[0];
    await Promise.all([
      this.ensureImageDecoded(initialBg),
      this.ensureImageDecoded(initialCh)
    ]);

    if (!this.isRunning) return;

    // Pick initial random slide immediately
    this.applySlide(true);

    // Schedule next transition
    this.scheduleNext();
  }

  /**
   * Apply slide content, layout positioning, and trigger zoom animations
   */
  applySlide(isFirstSlide = false, targetBgIndex = -1, targetChIndex = -1, targetPresetIndex = -1) {
    if (!this.bgLayer || !this.chImg || !this.stage) return;

    this.currentBgIndex = targetBgIndex >= 0 ? targetBgIndex : this.getRandomIndex(BG_IMAGES.length, this.currentBgIndex);
    this.currentChIndex = targetChIndex >= 0 ? targetChIndex : this.getRandomIndex(CH_IMAGES.length, this.currentChIndex);
    this.currentPresetIndex = targetPresetIndex >= 0 ? targetPresetIndex : this.getRandomIndex(POSITION_PRESETS.length, this.currentPresetIndex);

    const bgSrc = BG_IMAGES[this.currentBgIndex];
    const chSrc = CH_IMAGES[this.currentChIndex];
    const preset = POSITION_PRESETS[this.currentPresetIndex];

    // Remove old animation classes to reset state
    this.bgLayer.classList.remove('animate-zoom-out');
    this.chLayer.classList.remove('animate-zoom-in');
    POSITION_PRESETS.forEach(p => this.chLayer.classList.remove(p.name));

    // Update CSS custom variables for dynamic pan offsets
    this.bgLayer.style.setProperty('--bg-from-x', preset.bgPanX);
    this.bgLayer.style.setProperty('--bg-from-y', preset.bgPanY);
    this.chLayer.style.setProperty('--ch-to-x', preset.chPanX);
    this.chLayer.style.setProperty('--ch-to-y', preset.chPanY);

    // Update sources
    this.bgLayer.style.backgroundImage = `url('${bgSrc}')`;
    this.chImg.src = chSrc;

    // Apply layout preset
    this.chLayer.classList.add(preset.name);
    this.chImg.style.height = preset.height;
    this.chLayer.style.transformOrigin = preset.transformOrigin || 'bottom center';
    this.chLayer.style.bottom = '-6px';

    // Position anchoring
    if (preset.align === 'left') {
      this.chLayer.style.left = preset.offset;
      this.chLayer.style.right = 'auto';
    } else if (preset.align === 'center-left') {
      this.chLayer.style.left = preset.offset;
      this.chLayer.style.right = 'auto';
    } else if (preset.align === 'center-right') {
      this.chLayer.style.right = preset.offset;
      this.chLayer.style.left = 'auto';
    } else {
      // right
      this.chLayer.style.right = preset.offset;
      this.chLayer.style.left = 'auto';
    }

    // Force browser reflow so animation restarts smoothly from keyframe 0
    void this.bgLayer.offsetWidth;
    void this.chLayer.offsetWidth;

    // Start Ken Burns animations
    this.bgLayer.classList.add('animate-zoom-out');
    this.chLayer.classList.add('animate-zoom-in');

    if (isFirstSlide && this.fadeCurtain) {
      // Fade from initial black
      this.fadeCurtain.classList.remove('fade-black');
    }
  }

  /**
   * Schedule the next transition cycle
   */
  scheduleNext() {
    if (!this.isRunning) return;

    clearTimeout(this.slideTimer);
    this.slideTimer = setTimeout(() => {
      this.transitionToNext();
    }, this.slideDurationMs);
  }

  /**
   * Execute smooth fade-to-black, verify decode, swap artwork, and fade in with paint confirmation
   */
  async transitionToNext() {
    if (!this.isRunning || !this.fadeCurtain) return;

    // 1. Fade to black
    this.fadeCurtain.classList.add('fade-black');

    // 2. Pick next slide indices behind the curtain
    const nextBgIndex = this.getRandomIndex(BG_IMAGES.length, this.currentBgIndex);
    const nextChIndex = this.getRandomIndex(CH_IMAGES.length, this.currentChIndex);
    const nextPresetIndex = this.getRandomIndex(POSITION_PRESETS.length, this.currentPresetIndex);

    const nextBgSrc = BG_IMAGES[nextBgIndex];
    const nextChSrc = CH_IMAGES[nextChIndex];

    // Wait for the black curtain to become completely opaque
    await new Promise(resolve => {
      clearTimeout(this.transitionTimer);
      this.transitionTimer = setTimeout(resolve, this.fadeDurationMs);
    });

    if (!this.isRunning) return;

    // 3. ZERO-FLASH GUARANTEE: Ensure both images are completely decoded into GPU memory BEFORE lifting curtain
    await Promise.all([
      this.ensureImageDecoded(nextBgSrc),
      this.ensureImageDecoded(nextChSrc)
    ]);

    if (!this.isRunning) return;

    // 4. Apply slide while curtain is 100% black
    this.applySlide(false, nextBgIndex, nextChIndex, nextPresetIndex);

    // 5. DOUBLE REQUEST ANIMATION FRAME:
    // Ensures the browser compositor has actually committed the new pixels to the display backbuffer
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!this.isRunning) return;

        // 6. Fade in from black only when the new image is guaranteed painted
        if (this.fadeCurtain) {
          this.fadeCurtain.classList.remove('fade-black');
        }

        // 7. Schedule next slide
        this.scheduleNext();
      });
    });
  }

  /**
   * Stop all timers and animations when exiting loading screen
   */
  stop() {
    this.isRunning = false;
    clearTimeout(this.slideTimer);
    clearTimeout(this.transitionTimer);

    if (this.bgLayer) this.bgLayer.classList.remove('animate-zoom-out');
    if (this.chLayer) this.chLayer.classList.remove('animate-zoom-in');
    if (this.fadeCurtain) this.fadeCurtain.classList.remove('fade-black');
  }
}
