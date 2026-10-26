// Input manager supporting Keyboard (WASD/Arrows/Space) and Touch gestures (Swipes)
export class InputManager {
  constructor() {
    this.callbacks = {
      left: [],
      right: [],
      jump: [],
      slide: [],
      p1_left: [],
      p1_right: [],
      p1_jump: [],
      p1_slide: [],
      p2_left: [],
      p2_right: [],
      p2_jump: [],
      p2_slide: []
    };

    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchStartTime = 0;
    this.swipeThreshold = 35; // pixels
    this.enabled = true;
    this.is1v1Mode = false;

    this.setupKeyboard();
    this.setupTouch();
  }

  set1v1Mode(enabled) {
    this.is1v1Mode = !!enabled;
  }

  on(action, callback) {
    if (this.callbacks[action]) {
      this.callbacks[action].push(callback);
    }
  }

  trigger(action) {
    if (!this.enabled) return;
    if (this.callbacks[action]) {
      this.callbacks[action].forEach(cb => cb());
    }
  }

  setupKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return;

      // Handle Player 1 controls (WASD / Space)
      if (e.code === 'KeyA') {
        e.preventDefault();
        this.trigger('p1_left');
        if (!this.is1v1Mode) this.trigger('left');
      } else if (e.code === 'KeyD') {
        e.preventDefault();
        this.trigger('p1_right');
        if (!this.is1v1Mode) this.trigger('right');
      } else if (e.code === 'KeyW' || e.code === 'Space') {
        e.preventDefault();
        this.trigger('p1_jump');
        if (!this.is1v1Mode) this.trigger('jump');
      } else if (e.code === 'KeyS') {
        e.preventDefault();
        this.trigger('p1_slide');
        if (!this.is1v1Mode) this.trigger('slide');
      }

      // Handle Player 2 controls (Arrow keys / Numpad 0 / Enter)
      else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        if (this.is1v1Mode) {
          this.trigger('p2_left');
        } else {
          this.trigger('left');
        }
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        if (this.is1v1Mode) {
          this.trigger('p2_right');
        } else {
          this.trigger('right');
        }
      } else if (e.code === 'ArrowUp' || e.code === 'Numpad0' || e.code === 'Enter') {
        e.preventDefault();
        if (this.is1v1Mode) {
          this.trigger('p2_jump');
        } else {
          this.trigger('jump');
        }
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        if (this.is1v1Mode) {
          this.trigger('p2_slide');
        } else {
          this.trigger('slide');
        }
      }
    });
  }

  setupTouch() {
    window.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        this.touchStartX = e.touches[0].clientX;
        this.touchStartY = e.touches[0].clientY;
        this.touchStartTime = Date.now();
      }
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
      if (!this.enabled) return;
      if (e.changedTouches.length === 0) return;

      const deltaX = e.changedTouches[0].clientX - this.touchStartX;
      const deltaY = e.changedTouches[0].clientY - this.touchStartY;
      const elapsed = Date.now() - this.touchStartTime;

      // Ensure it's a quick gesture (under 600ms)
      if (elapsed > 600) return;

      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      if (Math.max(absX, absY) > this.swipeThreshold) {
        if (absX > absY) {
          // Horizontal swipe
          if (deltaX < 0) {
            this.trigger('left');
          } else {
            this.trigger('right');
          }
        } else {
          // Vertical swipe
          if (deltaY < 0) {
            this.trigger('jump');
          } else {
            this.trigger('slide');
          }
        }
      }
    }, { passive: true });
  }

  setEnabled(val) {
    this.enabled = val;
  }
}
