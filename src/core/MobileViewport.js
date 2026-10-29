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
    const forceTouch = typeof window !== 'undefined' && window.location && new URLSearchParams(window.location.search).get('touch') === 'true';
    const isMobileUA = /Android|iPhone|iPad|iPod|Mobile|Silk|Windows Phone|BlackBerry/i.test(navigator.userAgent) ||
                       (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && !window.MSStream);

    this.isTouch = forceTouch || isMobileUA;
    this.currentMode = 'lobby'; // 'loading', 'lobby', 'solo', '1v1', 'poker'
    this.rotateOverlay = null;
    this.rotateOverlayText = null;
    this.rotateOverlaySub = null;
    this.recalibrateTimer = null;
    this.rafId = null;
    this.lastCssW = null;
    this.lastCssH = null;

    this.init();
  }

  init() {
    if (this.isTouch) {
      document.documentElement.classList.add('is-touch');
      document.documentElement.classList.remove('is-desktop');
    } else {
      document.documentElement.classList.remove('is-touch');
      document.documentElement.classList.add('is-desktop');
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

      if (width !== this.lastCssW || height !== this.lastCssH) {
        this.lastCssW = width;
        this.lastCssH = height;
        document.documentElement.style.setProperty('--app-h', `${height}px`);
        document.documentElement.style.setProperty('--app-w', `${width}px`);
      }

      this.updateOrientationClasses();
      this.checkOrientationGate();
    };

    this.updateSizes = update;
    update();
  }

  setupListeners() {
    const handleViewportChange = (e) => {
      // Discard synthetic / untrusted events to prevent recursion
      if (e && e.isTrusted === false) return;

      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
      }
      this.rafId = requestAnimationFrame(() => {
        this.rafId = null;
        this.updateSizes();
      });
    };

    // On mobile orientation change, Safari/Android address bars settle asynchronously
    const handleOrientationChange = (e) => {
      if (e && e.isTrusted === false) return;

      window.scrollTo(0, 0);
      this.updateSizes();

      if (this.recalibrateTimer) {
        clearTimeout(this.recalibrateTimer);
      }
      this.recalibrateTimer = setTimeout(() => {
        this.recalibrateTimer = null;
        window.scrollTo(0, 0);
        this.updateSizes();
      }, 250);
    };

    window.addEventListener('resize', handleViewportChange, { passive: true });
    window.addEventListener('orientationchange', handleOrientationChange, { passive: true });

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleViewportChange, { passive: true });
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
   * - 'loading': supports portrait & landscape
   * - '1v1': landscape only
   * - 'poker': landscape only (3D poker game table)
   * - 'poker-select': supports portrait & landscape (table selection modal)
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
