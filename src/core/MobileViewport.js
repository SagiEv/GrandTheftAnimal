/**
 * MobileViewport.js
 * 
 * Manages mobile viewport metrics, orientation gating, and fixes the iOS Safari
 * blank-space bug during rotation.
 * 
 * Zero impact on desktop: If not a touch device, does not enforce orientation locks
 * or interfere with window metrics.
 */

export class MobileViewport {
  constructor() {
    const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const isMobileUA = /Android|iPhone|iPad|iPod|Mobile|Silk/i.test(navigator.userAgent);
    const isSmall = window.innerWidth <= 1024 || window.innerHeight <= 600;
    const forceTouch = typeof window !== 'undefined' && window.location && new URLSearchParams(window.location.search).get('touch') === 'true';

    this.isTouch = forceTouch || (hasTouch && (isCoarse || isMobileUA || isSmall));
    this.currentMode = 'lobby'; // 'loading', 'lobby', 'solo', '1v1', 'poker'
    this.rotateOverlay = null;
    this.rotateOverlayText = null;
    this.rotateOverlaySub = null;

    this.init();
  }

  init() {
    if (this.isTouch) {
      document.documentElement.classList.add('is-touch');
    }

    this.setupViewportUnits();
    this.setupListeners();
    this.createRotateOverlay();
    this.updateOrientationClasses();
  }

  /**
   * Updates CSS custom properties --app-h and --app-w using visualViewport to fix
   * the iOS Safari 100vh / blank top quarter bug on rotation.
   */
  setupViewportUnits() {
    const update = () => {
      const vv = window.visualViewport;
      const width = vv ? Math.round(vv.width) : window.innerWidth;
      const height = vv ? Math.round(vv.height) : window.innerHeight;

      document.documentElement.style.setProperty('--app-h', `${height}px`);
      document.documentElement.style.setProperty('--app-w', `${width}px`);

      this.updateOrientationClasses();
      this.checkOrientationGate();
    };

    this.updateSizes = update;
    update();
  }

  setupListeners() {
    const onResizeOrRotate = () => {
      // iOS Safari requires window.scrollTo(0, 0) and multi-frame recalibration
      // to dismiss navigation chrome offsets and prevent blank top space
      window.scrollTo(0, 0);
      this.updateSizes();

      requestAnimationFrame(() => {
        window.scrollTo(0, 0);
        this.updateSizes();
      });

      setTimeout(() => {
        window.scrollTo(0, 0);
        this.updateSizes();
        window.dispatchEvent(new Event('resize'));
      }, 60);

      setTimeout(() => {
        this.updateSizes();
        window.dispatchEvent(new Event('resize'));
      }, 200);

      setTimeout(() => {
        this.updateSizes();
        window.dispatchEvent(new Event('resize'));
      }, 400);
    };

    window.addEventListener('resize', onResizeOrRotate, { passive: true });
    window.addEventListener('orientationchange', onResizeOrRotate, { passive: true });

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onResizeOrRotate, { passive: true });
    }
  }

  updateOrientationClasses() {
    const isLandscape = window.innerWidth > window.innerHeight;
    if (isLandscape) {
      document.documentElement.classList.add('is-landscape');
      document.documentElement.classList.remove('is-portrait');
    } else {
      document.documentElement.classList.add('is-portrait');
      document.documentElement.classList.remove('is-landscape');
    }
  }

  /**
   * Creates the visual rotate device prompt overlay for mobile touch users
   */
  createRotateOverlay() {
    if (document.getElementById('mobile-rotate-overlay')) {
      this.rotateOverlay = document.getElementById('mobile-rotate-overlay');
      this.rotateOverlayText = document.getElementById('rotate-prompt-text');
      this.rotateOverlaySub = document.getElementById('rotate-prompt-sub');
      return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'mobile-rotate-overlay';
    overlay.className = 'mobile-rotate-overlay hidden';
    overlay.innerHTML = `
      <div class="rotate-card">
        <div class="rotate-icon-wrap">
          <div class="phone-device-icon"></div>
          <span class="rotate-arrow-badge">🔄</span>
        </div>
        <h2 id="rotate-prompt-text" class="rotate-prompt-title">PLEASE ROTATE YOUR DEVICE</h2>
        <p id="rotate-prompt-sub" class="rotate-prompt-sub">This mode requires horizontal landscape view</p>
      </div>
    `;

    document.body.appendChild(overlay);
    this.rotateOverlay = overlay;
    this.rotateOverlayText = document.getElementById('rotate-prompt-text');
    this.rotateOverlaySub = document.getElementById('rotate-prompt-sub');
  }

  /**
   * Set active mode for orientation gating:
   * - 'loading': portrait only on mobile
   * - '1v1': landscape only
   * - 'poker': landscape only
   * - 'solo': supports portrait & landscape (vertical preferred)
   * - 'lobby': supports portrait & landscape
   */
  setMode(mode) {
    this.currentMode = mode;
    this.checkOrientationGate();

    // On Android devices supporting screen.orientation.lock:
    if (this.isTouch && screen.orientation && typeof screen.orientation.lock === 'function') {
      try {
        if (mode === '1v1' || mode === 'poker') {
          screen.orientation.lock('landscape').catch(() => {});
        } else if (mode === 'loading') {
          screen.orientation.lock('portrait').catch(() => {});
        }
      } catch (e) {
        // Silently ignore if not supported or not in fullscreen
      }
    }
  }

  checkOrientationGate() {
    if (!this.isTouch || !this.rotateOverlay) return;

    const isLandscape = window.innerWidth > window.innerHeight;
    let needsRotate = false;
    let promptTitle = 'PLEASE ROTATE YOUR DEVICE';
    let promptSub = '';

    if (this.currentMode === '1v1') {
      if (!isLandscape) {
        needsRotate = true;
        promptTitle = 'ROTATE TO HORIZONTAL (1v1 DUEL)';
        promptSub = 'Split-screen 1v1 battle requires landscape view for two players!';
      }
    } else if (this.currentMode === 'poker') {
      if (!isLandscape) {
        needsRotate = true;
        promptTitle = 'ROTATE TO HORIZONTAL (POKER)';
        promptSub = 'Texas Hold\'em high-stakes table requires landscape view.';
      }
    } else if (this.currentMode === 'loading') {
      if (isLandscape) {
        needsRotate = true;
        promptTitle = 'ROTATE TO VERTICAL (LOADING)';
        promptSub = 'Please hold your phone upright during cinematic loading.';
      }
    }

    if (needsRotate) {
      if (this.rotateOverlayText) this.rotateOverlayText.textContent = promptTitle;
      if (this.rotateOverlaySub) this.rotateOverlaySub.textContent = promptSub;
      this.rotateOverlay.classList.remove('hidden');
    } else {
      this.rotateOverlay.classList.add('hidden');
    }
  }
}

// Global instance
export const mobileViewport = new MobileViewport();
