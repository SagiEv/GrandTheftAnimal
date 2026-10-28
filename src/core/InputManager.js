// Input manager supporting Keyboard (WASD/Arrows/Space) and Multi-touch gestures (Split-screen Swipes)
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

    this.activeTouches = new Map();
    this.swipeThreshold = 30; // pixels
    this.enabled = true;
    this.is1v1Mode = false;

    this.setupKeyboard();
    this.setupTouch();
  }

  set1v1Mode(enabled) {
    this.is1v1Mode = !!enabled;
    this.activeTouches.clear();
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
        if (this.is1v1Mode) {
          this.trigger('p1_left');
        } else {
          this.trigger('left');
        }
      } else if (e.code === 'KeyD') {
        e.preventDefault();
        if (this.is1v1Mode) {
          this.trigger('p1_right');
        } else {
          this.trigger('right');
        }
      } else if (e.code === 'KeyW' || e.code === 'Space') {
        e.preventDefault();
        if (this.is1v1Mode) {
          this.trigger('p1_jump');
        } else {
          this.trigger('jump');
        }
      } else if (e.code === 'KeyS') {
        e.preventDefault();
        if (this.is1v1Mode) {
          this.trigger('p1_slide');
        } else {
          this.trigger('slide');
        }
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
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];

        // If touching an interactive UI element, do not treat as swipe gesture
        if (touch.target && touch.target.closest && touch.target.closest('button, .icon-btn, input, .audio-btn, .close-modal-btn')) {
          continue;
        }

        const startX = touch.clientX;
        const startY = touch.clientY;
        const startTime = Date.now();

        let player = 'solo';
        if (this.is1v1Mode) {
          // Left half -> Player 1 (George), Right half -> Player 2 (Karako)
          player = startX < (window.innerWidth / 2) ? 'p1' : 'p2';
        }

        this.activeTouches.set(touch.identifier, {
          startX,
          startY,
          startTime,
          player
        });
      }
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
      if (!this.enabled) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          this.activeTouches.delete(e.changedTouches[i].identifier);
        }
        return;
      }

      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        const record = this.activeTouches.get(touch.identifier);
        if (!record) continue;

        const deltaX = touch.clientX - record.startX;
        const deltaY = touch.clientY - record.startY;
        const elapsed = Date.now() - record.startTime;

        this.activeTouches.delete(touch.identifier);

        // Discard slow drags (over 700ms)
        if (elapsed > 700) continue;

        const absX = Math.abs(deltaX);
        const absY = Math.abs(deltaY);

        if (Math.max(absX, absY) >= this.swipeThreshold) {
          const isHorizontal = absX > absY;
          const isLeft = deltaX < 0;
          const isUp = deltaY < 0;

          if (record.player === 'p1') {
            if (isHorizontal) {
              this.trigger(isLeft ? 'p1_left' : 'p1_right');
            } else {
              this.trigger(isUp ? 'p1_jump' : 'p1_slide');
            }
          } else if (record.player === 'p2') {
            if (isHorizontal) {
              this.trigger(isLeft ? 'p2_left' : 'p2_right');
            } else {
              this.trigger(isUp ? 'p2_jump' : 'p2_slide');
            }
          } else {
            // Solo mode
            if (isHorizontal) {
              this.trigger(isLeft ? 'left' : 'right');
            } else {
              this.trigger(isUp ? 'jump' : 'slide');
            }
          }
        }
      }
    }, { passive: true });

    window.addEventListener('touchcancel', (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        this.activeTouches.delete(e.changedTouches[i].identifier);
      }
    }, { passive: true });
  }

  setEnabled(val) {
    this.enabled = val;
    if (!val) {
      this.activeTouches.clear();
    }
  }
}
