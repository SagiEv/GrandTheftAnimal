/**
 * ============================================================================
 * DEV TOOL: Interactive Sky & Atmosphere Debugger
 * ============================================================================
 * This panel provides live real-time controls for the Three.js Procedural Sky,
 * dual-layer cloud system, lighting, sun angles, exposure, and fog density.
 *
 * TO DISABLE FOR PRODUCTION:
 * Simply comment out its instantiation in `src/main.js`.
 * ============================================================================
 */

import { SKY_PRESETS, SKY_PRESET_KEYS } from '../config/skyPresets.js';

export class DevSkyPanel {
  constructor(sceneManager) {
    this.sceneManager = sceneManager;
    this.isOpen = false;

    this.createDOM();
    this.bindEvents();
    this.syncFromCurrentPreset();
  }

  createDOM() {
    // 1. Floating Toggle Button
    this.toggleBtn = document.createElement('button');
    this.toggleBtn.id = 'dev-sky-toggle-btn';
    this.toggleBtn.innerHTML = '🛠️ SKY & CLOUDS DEV';
    this.toggleBtn.setAttribute('title', 'Toggle Sky & Clouds Dev Controls');
    this.toggleBtn.style.cssText = `
      position: fixed;
      top: 14px;
      right: 120px;
      z-index: 99999;
      background: rgba(15, 23, 42, 0.88);
      backdrop-filter: blur(8px);
      color: #38bdf8;
      border: 1px solid rgba(56, 189, 248, 0.4);
      padding: 6px 14px;
      border-radius: 9999px;
      font-family: 'Outfit', sans-serif;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.05em;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0,0,0,0.45);
      transition: all 0.2s ease;
      display: flex;
      align-items: center;
      gap: 6px;
    `;

    // 2. Flyout Glassmorphism Panel
    this.panel = document.createElement('div');
    this.panel.id = 'dev-sky-panel';
    this.panel.style.cssText = `
      position: fixed;
      top: 52px;
      right: 14px;
      width: 320px;
      max-height: 85vh;
      overflow-y: auto;
      z-index: 99999;
      background: rgba(10, 18, 28, 0.95);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(56, 189, 248, 0.35);
      border-radius: 14px;
      padding: 16px;
      box-shadow: 0 12px 36px rgba(0,0,0,0.7);
      font-family: 'Outfit', -apple-system, sans-serif;
      color: #e2e8f0;
      display: none;
      flex-direction: column;
      gap: 12px;
      user-select: none;
    `;

    this.panel.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
        <div>
          <div style="font-size: 13px; font-weight: 900; color: #38bdf8; letter-spacing: 0.05em;">SKY & CLOUD DEV PANEL</div>
          <div style="font-size: 10px; color: #94a3b8;">Temporary development tool</div>
        </div>
        <button id="dev-sky-close-btn" style="background:none; border:none; color:#94a3b8; font-size:16px; cursor:pointer; padding:2px 6px;">✕</button>
      </div>

      <!-- Quick Preset Selection -->
      <div>
        <div style="font-size: 11px; font-weight: 700; color: #cbd5e1; margin-bottom: 6px;">ATMOSPHERIC PRESETS</div>
        <div id="dev-sky-preset-pills" style="display: flex; flex-wrap: wrap; gap: 6px;">
          ${Object.entries(SKY_PRESETS).map(([key, p]) => `
            <button class="dev-preset-btn" data-preset="${key}" style="
              background: rgba(30, 41, 59, 0.85);
              border: 1px solid rgba(255,255,255,0.12);
              color: #f1f5f9;
              padding: 4px 8px;
              border-radius: 6px;
              font-size: 10px;
              font-weight: 600;
              cursor: pointer;
              transition: all 0.15s ease;
            ">${p.isNight ? '🌙 ' : ''}${p.title.split(' ')[0]}</button>
          `).join('')}
          <button id="dev-sky-night-btn" style="
            background: linear-gradient(135deg, #1e1b4b, #312e81);
            border: 1px solid rgba(129, 140, 248, 0.5);
            color: #c7d2fe;
            padding: 4px 8px;
            border-radius: 6px;
            font-size: 10px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.15s ease;
          ">🌙 Night Mode</button>
          <button id="dev-sky-random-btn" style="
            background: linear-gradient(135deg, #0284c7, #0369a1);
            border: 1px solid rgba(56, 189, 248, 0.4);
            color: #ffffff;
            padding: 4px 8px;
            border-radius: 6px;
            font-size: 10px;
            font-weight: 700;
            cursor: pointer;
          ">🎲 Random</button>
        </div>
      </div>

      <!-- Live Sky Sliders -->
      <div style="display: flex; flex-direction: column; gap: 9px; font-size: 11px;">
        <div style="font-size: 11px; font-weight: 700; color: #38bdf8; border-bottom: 1px solid rgba(56, 189, 248, 0.2); padding-bottom: 3px;">☀️ SKY & SUN DYNAMICS</div>
        
        <!-- Exposure -->
        <div>
          <div style="display: flex; justify-content: space-between; color: #cbd5e1;">
            <span>Exposure (Brightness)</span>
            <span id="dev-val-exposure" style="color: #38bdf8; font-weight: 700;">0.62</span>
          </div>
          <input type="range" id="dev-slider-exposure" min="0.1" max="1.5" step="0.05" value="0.62" style="width: 100%; accent-color: #38bdf8;" />
        </div>

        <!-- Sun Elevation -->
        <div>
          <div style="display: flex; justify-content: space-between; color: #cbd5e1;">
            <span>Sun Elevation (Height)</span>
            <span id="dev-val-elevation" style="color: #f59e0b; font-weight: 700;">42°</span>
          </div>
          <input type="range" id="dev-slider-elevation" min="0" max="90" step="1" value="42" style="width: 100%; accent-color: #f59e0b;" />
        </div>

        <!-- Sun Azimuth -->
        <div>
          <div style="display: flex; justify-content: space-between; color: #cbd5e1;">
            <span>Sun Azimuth (Direction)</span>
            <span id="dev-val-azimuth" style="color: #f59e0b; font-weight: 700;">65°</span>
          </div>
          <input type="range" id="dev-slider-azimuth" min="0" max="360" step="5" value="65" style="width: 100%; accent-color: #f59e0b;" />
        </div>

        <!-- Fog Density -->
        <div>
          <div style="display: flex; justify-content: space-between; color: #cbd5e1;">
            <span>Fog Density</span>
            <span id="dev-val-fog" style="color: #10b981; font-weight: 700;">0.0085</span>
          </div>
          <input type="range" id="dev-slider-fog" min="0.001" max="0.025" step="0.001" value="0.0085" style="width: 100%; accent-color: #10b981;" />
        </div>

        <!-- CLOUDS SECTION -->
        <div style="font-size: 11px; font-weight: 700; color: #a78bfa; border-bottom: 1px solid rgba(167, 139, 250, 0.2); padding-bottom: 3px; margin-top: 4px; display: flex; justify-content: space-between; align-items: center;">
          <span>☁️ DUAL-LAYER CLOUD SYSTEM</span>
          <label style="font-size: 10px; color: #e2e8f0; display: flex; align-items: center; gap: 4px; cursor: pointer;">
            <input type="checkbox" id="dev-check-clouds" checked style="accent-color: #a78bfa;" />
            <span>Enable</span>
          </label>
        </div>

        <!-- Wind Speed -->
        <div>
          <div style="display: flex; justify-content: space-between; color: #cbd5e1;">
            <span>Wind Speed (Drift)</span>
            <span id="dev-val-wind" style="color: #a78bfa; font-weight: 700;">1.0x</span>
          </div>
          <input type="range" id="dev-slider-wind" min="0" max="3.5" step="0.1" value="1.0" style="width: 100%; accent-color: #a78bfa;" />
        </div>

        <!-- Wispy Cloud Opacity -->
        <div>
          <div style="display: flex; justify-content: space-between; color: #cbd5e1;">
            <span>Wispy Ceiling Opacity</span>
            <span id="dev-val-wispy" style="color: #a78bfa; font-weight: 700;">0.45</span>
          </div>
          <input type="range" id="dev-slider-wispy" min="0" max="1.0" step="0.05" value="0.45" style="width: 100%; accent-color: #a78bfa;" />
        </div>

        <!-- 3D Puffs Height -->
        <div>
          <div style="display: flex; justify-content: space-between; color: #cbd5e1;">
            <span>3D Fluffy Clouds Height</span>
            <span id="dev-val-height" style="color: #a78bfa; font-weight: 700;">55m</span>
          </div>
          <input type="range" id="dev-slider-height" min="30" max="85" step="2" value="55" style="width: 100%; accent-color: #a78bfa;" />
        </div>

        <!-- Cloud Whiteness / Emissive Brightness -->
        <div>
          <div style="display: flex; justify-content: space-between; color: #cbd5e1;">
            <span>Cloud Whiteness (Daylight Glow)</span>
            <span id="dev-val-cloudbright" style="color: #a78bfa; font-weight: 700;">0.45</span>
          </div>
          <input type="range" id="dev-slider-cloudbright" min="0" max="1.2" step="0.05" value="0.45" style="width: 100%; accent-color: #a78bfa;" />
        </div>
      </div>

      <!-- Copy Current Config to Console -->
      <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 4px;">
        <button id="dev-sky-copy-btn" style="
          width: 100%;
          background: rgba(16, 185, 129, 0.25);
          border: 1px solid rgba(16, 185, 129, 0.5);
          color: #34d399;
          padding: 8px 10px;
          border-radius: 8px;
          font-family: inherit;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          letter-spacing: 0.03em;
          transition: all 0.2s ease;
        ">📋 Print Values to Console</button>
        <div id="dev-console-preview" style="
          display: none;
          background: rgba(0, 0, 0, 0.65);
          border: 1px solid rgba(52, 211, 153, 0.4);
          border-radius: 6px;
          padding: 8px;
          font-family: monospace;
          font-size: 10px;
          color: #6ee7b7;
          max-height: 120px;
          overflow-y: auto;
          white-space: pre;
          line-height: 1.4;
        "></div>
      </div>
    `;

    document.body.appendChild(this.toggleBtn);
    document.body.appendChild(this.panel);
  }

  bindEvents() {
    this.toggleBtn.addEventListener('click', () => {
      this.isOpen = !this.isOpen;
      this.panel.style.display = this.isOpen ? 'flex' : 'none';
      if (this.isOpen) this.syncFromCurrentPreset();
    });

    this.panel.querySelector('#dev-sky-close-btn').addEventListener('click', () => {
      this.isOpen = false;
      this.panel.style.display = 'none';
    });

    // Preset pills
    this.panel.querySelectorAll('.dev-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preset;
        this.sceneManager.applySkyPreset(key);
        this.syncFromCurrentPreset();
      });
    });

    // Night toggle button
    const nightBtn = this.panel.querySelector('#dev-sky-night-btn');
    if (nightBtn) {
      nightBtn.addEventListener('click', () => {
        const current = this.sceneManager.getCurrentSkyPreset();
        if (current?.isNight) {
          this.sceneManager.applySkyPreset('TROPICAL_MIDDAY');
        } else {
          this.sceneManager.applySkyPreset('NIGHT_MODE');
        }
        this.syncFromCurrentPreset();
      });
    }

    // Random button
    this.panel.querySelector('#dev-sky-random-btn').addEventListener('click', () => {
      this.sceneManager.setRandomSky();
      this.syncFromCurrentPreset();
    });

    // Sliders helper
    const bindSlider = (id, valId, unit, onChange) => {
      const slider = this.panel.querySelector(id);
      const valDisplay = this.panel.querySelector(valId);
      slider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        valDisplay.textContent = `${val}${unit}`;
        onChange(val);
      });
    };

    bindSlider('#dev-slider-exposure', '#dev-val-exposure', '', (val) => {
      this.sceneManager.renderer.toneMappingExposure = val;
    });

    bindSlider('#dev-slider-elevation', '#dev-val-elevation', '°', (val) => {
      this.sceneManager.setSkyParam('elevation', val);
    });

    bindSlider('#dev-slider-azimuth', '#dev-val-azimuth', '°', (val) => {
      this.sceneManager.setSkyParam('azimuth', val);
    });

    bindSlider('#dev-slider-fog', '#dev-val-fog', '', (val) => {
      if (this.sceneManager.scene.fog) {
        this.sceneManager.scene.fog.density = val;
      }
    });

    // Cloud controls
    const cloudCheck = this.panel.querySelector('#dev-check-clouds');
    cloudCheck.addEventListener('change', (e) => {
      if (this.sceneManager.cloudManager) {
        this.sceneManager.cloudManager.setEnabled(e.target.checked);
      }
    });

    bindSlider('#dev-slider-wind', '#dev-val-wind', 'x', (val) => {
      if (this.sceneManager.cloudManager) {
        this.sceneManager.cloudManager.setWindSpeed(val);
      }
    });

    bindSlider('#dev-slider-wispy', '#dev-val-wispy', '', (val) => {
      if (this.sceneManager.cloudManager) {
        this.sceneManager.cloudManager.setWispyOpacity(val);
      }
    });

    bindSlider('#dev-slider-height', '#dev-val-height', 'm', (val) => {
      if (this.sceneManager.cloudManager) {
        this.sceneManager.cloudManager.setHeight(val);
      }
    });

    bindSlider('#dev-slider-cloudbright', '#dev-val-cloudbright', '', (val) => {
      if (this.sceneManager.cloudManager) {
        this.sceneManager.cloudManager.setCloudBrightness(val);
      }
    });

    // Robust Print to Console & Copy with in-panel visual preview
    let isTriggering = false;
    const logAction = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (isTriggering) return;
      isTriggering = true;
      setTimeout(() => { isTriggering = false; }, 300);

      const current = {
        preset: this.sceneManager.currentSkyPreset?.id || 'CUSTOM',
        exposure: Number((this.sceneManager.renderer.toneMappingExposure || 0.62).toFixed(2)),
        elevation: parseFloat(this.panel.querySelector('#dev-slider-elevation').value),
        azimuth: parseFloat(this.panel.querySelector('#dev-slider-azimuth').value),
        fogDensity: Number((this.sceneManager.scene.fog ? this.sceneManager.scene.fog.density : 0.0085).toFixed(4)),
        cloudsEnabled: this.panel.querySelector('#dev-check-clouds').checked,
        windSpeed: parseFloat(this.panel.querySelector('#dev-slider-wind').value),
        wispyOpacity: parseFloat(this.panel.querySelector('#dev-slider-wispy').value),
        cloudHeight: parseFloat(this.panel.querySelector('#dev-slider-height').value),
        cloudBrightness: parseFloat(this.panel.querySelector('#dev-slider-cloudbright').value)
      };

      // 1. Prominent styled console logging & table
      console.group('%c🌟 [DEV SKY & CLOUDS] Live Parameters', 'background: #0284c7; color: white; padding: 4px 10px; border-radius: 4px; font-weight: bold; font-size: 13px;');
      console.log('%cPreset: %c' + current.preset, 'color: #38bdf8; font-weight: bold;', 'color: #f1f5f9; font-weight: bold;');
      console.table(current);
      console.log('%cJSON Object:%c\n' + JSON.stringify(current, null, 2), 'color: #34d399; font-weight: bold;', 'color: #cbd5e1;');
      console.groupEnd();

      // 2. Clipboard copy
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(JSON.stringify(current, null, 2)).catch(() => {});
      }

      // 3. In-panel visual preview box
      const preview = this.panel.querySelector('#dev-console-preview');
      if (preview) {
        preview.style.display = 'block';
        preview.textContent = JSON.stringify(current, null, 2);
      }

      // 4. Button feedback
      const btn = this.panel.querySelector('#dev-sky-copy-btn');
      btn.style.background = 'rgba(16, 185, 129, 0.5)';
      btn.textContent = '✅ LOGGED TO CONSOLE & COPIED!';
      setTimeout(() => {
        btn.style.background = 'rgba(16, 185, 129, 0.25)';
        btn.textContent = '📋 Print Values to Console';
      }, 2200);
    };

    const copyBtn = this.panel.querySelector('#dev-sky-copy-btn');
    copyBtn.addEventListener('click', logAction);

    // Global window shortcuts for console inspection
    if (typeof window !== 'undefined') {
      window.printSkyParams = logAction;
      window.getSkyParams = () => {
        logAction();
        return this.sceneManager.currentSkyPreset;
      };
    }
  }

  syncFromCurrentPreset() {
    const preset = this.sceneManager.getCurrentSkyPreset();
    if (!preset) return;

    const setSlider = (id, valId, val, unit = '') => {
      const slider = this.panel.querySelector(id);
      const valDisplay = this.panel.querySelector(valId);
      if (slider && valDisplay) {
        slider.value = val;
        valDisplay.textContent = `${val}${unit}`;
      }
    };

    setSlider('#dev-slider-exposure', '#dev-val-exposure', this.sceneManager.renderer.toneMappingExposure || 0.62);
    setSlider('#dev-slider-elevation', '#dev-val-elevation', preset.sky.elevation, '°');
    setSlider('#dev-slider-azimuth', '#dev-val-azimuth', preset.sky.azimuth, '°');
    setSlider('#dev-slider-fog', '#dev-val-fog', (this.sceneManager.scene.fog ? this.sceneManager.scene.fog.density : 0.0085));

    if (preset.clouds) {
      setSlider('#dev-slider-wispy', '#dev-val-wispy', preset.clouds.wispyOpacity ?? 0.55);
      setSlider('#dev-slider-cloudbright', '#dev-val-cloudbright', preset.clouds.puffEmissiveIntensity ?? 0.45);
    }

    // Night Mode button sync
    const nightBtn = this.panel.querySelector('#dev-sky-night-btn');
    if (nightBtn) {
      if (preset.isNight) {
        nightBtn.innerHTML = '☀️ Day Mode';
        nightBtn.style.background = 'linear-gradient(135deg, #0284c7, #0369a1)';
        nightBtn.style.borderColor = 'rgba(56, 189, 248, 0.6)';
        nightBtn.style.color = '#ffffff';
      } else {
        nightBtn.innerHTML = '🌙 Night Mode';
        nightBtn.style.background = 'linear-gradient(135deg, #1e1b4b, #312e81)';
        nightBtn.style.borderColor = 'rgba(129, 140, 248, 0.5)';
        nightBtn.style.color = '#c7d2fe';
      }
    }

    // Highlight active preset button
    this.panel.querySelectorAll('.dev-preset-btn').forEach((btn) => {
      if (btn.dataset.preset === preset.id) {
        btn.style.borderColor = '#38bdf8';
        btn.style.color = '#38bdf8';
        btn.style.background = 'rgba(56, 189, 248, 0.15)';
      } else {
        btn.style.borderColor = 'rgba(255,255,255,0.12)';
        btn.style.color = '#f1f5f9';
        btn.style.background = 'rgba(30, 41, 59, 0.85)';
      }
    });
  }
}
