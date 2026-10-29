# 📱 Mobile View & Responsive Architecture Guide

Comprehensive technical reference for the mobile view system in **Grand Theft Animal**. This document details the responsive orientation engine, 3D camera calibration, modal layout adaptations, touch controls, and event hygiene systems.

---

## 1. Architecture Overview

Grand Theft Animal features a dedicated mobile architecture designed for high-performance touch devices (iOS Safari, Android Chrome, tablets, and Web App / PWA modes).

```
                      ┌────────────────────────────────────────┐
                      │             index.html                 │
                      │  - Viewport-fit=cover, 100% viewport   │
                      │  - Inline detection (:root.is-touch)   │
                      └──────────────────┬─────────────────────┘
                                         │
                   ┌─────────────────────┴─────────────────────┐
                   ▼                                           ▼
      ┌─────────────────────────┐                 ┌─────────────────────────┐
      │    MobileViewport.js    │                 │       mobile.css        │
      │ - Mode state machine    │                 │ - .is-touch root scoping│
      │ - Safe area insets      │                 │ - Portrait layouts      │
      │ - --app-h variable      │                 │ - Landscape layouts     │
      │ - Rotate device prompt  │                 │ - Zero-scroll modals    │
      └────────────┬────────────┘                 └────────────┬────────────┘
                   │                                           │
                   └─────────────────────┬─────────────────────┘
                                         ▼
                   ┌───────────────────────────────────────────┐
                   │               main.js & UI                │
                   │ - SceneManager 3D camera modes            │
                   │ - InputManager swipe gestures             │
                   │ - bindRobustClick (Ghost-click immunity)  │
                   └───────────────────────────────────────────┘
```

### Key Principles
1. **Zero-Harm to Desktop**: All mobile styles and behaviors are strictly scoped under the `.is-touch` root class. Non-touch desktop browsers are completely unaffected.
2. **Dynamic Height Compensation (`--app-h`)**: Mobile browsers (especially iOS Safari and Android Chrome) dynamically shrink and expand viewport height when scrolling or toggling the URL bar. The engine sets a reactive CSS variable `--app-h` bound to `window.innerHeight` to prevent UI jitter.
3. **Safe Area Inset Respect**: Every overlay and panel uses `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`, `env(safe-area-inset-left)`, and `env(safe-area-inset-right)` to avoid notches and home indicator bars.

---

## 2. Mode State Machine (`MobileViewport.js`)

The `MobileViewport` manager orchestrates orientation requirements and viewport adjustments based on the active game state:

```javascript
import { mobileViewport } from './core/MobileViewport.js';

// Setting active game mode
mobileViewport.setMode('lobby');         // Dual orientation (Portrait & Landscape)
mobileViewport.setMode('runner');        // Dual orientation
mobileViewport.setMode('poker-select');  // Dual orientation (Matchmaker table browser)
mobileViewport.setMode('1v1');           // Landscape only (Split-screen requirement)
mobileViewport.setMode('poker');         // Landscape only (3D Poker table requirement)
mobileViewport.setMode('defeat');        // Dual orientation
mobileViewport.setMode('victory');       // Dual orientation
```

### Mode Orientation Rules

| Mode | Allowed Orientations | Forced Landscape Prompt? | Notes |
| :--- | :--- | :--- | :--- |
| **`lobby`** | Portrait & Landscape | ❌ No | Seamless switching; custom camera calibration per orientation. |
| **`runner`** | Portrait & Landscape | ❌ No | Solo runner works dynamically in both orientations. |
| **`poker-select`** | Portrait & Landscape | ❌ No | Matchmaker and table browsing allowed in portrait or landscape. |
| **`1v1`** | **Landscape Only** | ✅ Yes | Split-screen head-to-head requires horizontal screen split. |
| **`poker`** | **Landscape Only** | ✅ Yes | 3D poker table and dealer view requires horizontal aspect ratio. |
| **`defeat`** | Portrait & Landscape | ❌ No | Formatted to match lobby presentation in both orientations. |
| **`victory`** | Portrait & Landscape | ❌ No | Formatted to match lobby presentation in both orientations. |

When a landscape-only mode (`1v1` or `poker`) is entered while the phone is held vertically, a sleek `#rotate-device-prompt` banner displays, requesting the player to turn their device sideways.

---

## 3. Screen Adaptations

### A. Lobby Screen
- **Portrait View (`.is-touch.is-portrait`)**:
  - The menu panel (`.lobby-menu-panel`) docks to the bottom (`bottom: calc(90px + env(safe-area-inset-bottom))`) with max height bounded to 48% viewport height.
  - George's face and upper body remain clearly visible in the top half of the screen.
  - The speech bubble floats at the top with a downward-pointing tail aiming toward George's head.
  - Trophies and wallet dock cleanly underneath the menu panel.
- **Landscape View (`.is-touch.is-landscape`)**:
  - Left panel (`.lobby-menu-panel`) has a compact height (~225px) with dead-space margins eliminated (`0.35rem`).
  - **Zero-Scroll Guarantee**: Both the **Stage Info** (`.character-badge-pill`) and **About Button** (`#lobby-about-btn`) are 100% visible on-screen without requiring any scrolling.
  - The 4 action buttons (`PLAY NOW`, `1v1 DUEL`, `LEVELS`, `TUTORIAL`) retain clean full-width proportions.

### B. Defeat & Victory Screens
- **Portrait View**:
  - Symmetrical to the portrait lobby layout: result card anchored to bottom dock, George visible in the center, and speech bubble floating at top.
- **Landscape View**:
  - Result card on the left (`left: 16px`, `width: min(44vw, 360px)`).
  - Top-right audio and mute controls (`.result-top-bar`).
  - **Speech Bubble Centering**: `.speech-bubble-container.defeat-bubble` and `.victory-bubble` are positioned at `left: 54% !important; transform: translateX(-50%) !important; top: 12px !important;` directly above George's 3D projection, featuring a centered downward tail pointing straight down to George.

### C. 1v1 Duel Setup Modal (`#duel-setup-modal`)
- **2-Column Responsive Grid**:
  - **Header**: Main title, audio controls, and close button across the top.
  - **Left Column**: Mission objective & rules banner + Player 1 vs Player 2 showcase cards with mobile touch swipe guides.
  - **Right Column**: Stage selector box containing the 6 stage cards grid.
  - **Footer**: `⚔️ START DUEL` and `✕ CANCEL` action buttons pinned across the bottom.
- **Zero-Scroll Guarantee**: Total modal height is compressed from ~650px (vertical stack) down to **~250px**, making the **START DUEL** button instantly visible on any mobile landscape device without scrolling.

### D. 3D Poker Mini-Game & Table Select
- **Poker Matchmaker (`#poker-matchmaker-modal`)**:
  - Responsive 2-column or 1-column adaptive grid that works in both portrait and landscape.
  - Clear bankroll summary, chip wager slider, and table tiers.
- **3D Poker Screen (`#poker-screen`)**:
  - Side-by-side player station (Identity plaque + Hole cards).
  - Compact bet slider and action drawer located at the bottom-right for thumb accessibility.

---

## 4. 3D Camera & Framing Adaptation (`SceneManager.js`)

The camera dynamically recalibrates its position and look target when the mobile orientation changes:

```javascript
// SceneManager.js camera presets
this.lobbyCameraPos = new THREE.Vector3(0.5, 1.45, 3.3);
this.lobbyLookTarget = new THREE.Vector3(-0.15, 1.15, 0);

this.lobbyPortraitCameraPos = new THREE.Vector3(0, 1.45, 3.25);
this.lobbyPortraitLookTarget = new THREE.Vector3(0, 1.25, 0);
```

- **Landscape**: Camera sits at `X=0.5` looking towards `X=-0.15`. This angles George slightly to the right half of the screen, creating clear framing next to the left menu panel.
- **Portrait**: Camera shifts to `X=0` looking at `X=0, Y=1.25`. This centers George horizontally on the screen and raises the focal point so his face is framed above the docked bottom menu card.

---

## 5. Touch Controls & Gesture Engine (`InputManager.js`)

Mobile controls use high-frequency touch listener pipelines:

```
  Swipe Gesture Recognition:
  ┌──────────────────────────────────────────────────────────┐
  │  touchstart (record startX, startY, startTime)           │
  │  touchmove  (preventDefault to stop native page scroll)   │
  │  touchend   (compute deltaX, deltaY):                     │
  │    - |deltaX| > threshold ➔ Move Left / Right             │
  │    - deltaY < -threshold  ➔ Jump                         │
  │    - deltaY > threshold   ➔ Slide / Duck                 │
  └──────────────────────────────────────────────────────────┘
```

### 1v1 Split-Screen Touch Zones
During a local 1v1 Duel on mobile, the single touch screen is partitioned down the center:
- **Left 50% of Viewport**: Touch events map to **Player 1 (George)**.
- **Right 50% of Viewport**: Touch events map to **Player 2 (Karako)**.
- Both players can swipe simultaneously with independent multi-touch tracking (`e.changedTouches`).

---

## 6. Event Hygiene & Ghost-Click Elimination

### The Problem
On mobile browsers, touch taps generate a sequence of events:
`pointerdown` ➔ `pointerup` ➔ `touchend` ➔ `click` (dispatched 50–300ms later at contact coordinates).
If button logic runs prematurely on `pointerup` and opens a modal, the subsequent synthetic `click` bleeds through into whatever new element appears underneath the finger (e.g. accidentally launching Stage 4 when opening the Levels modal).

### The Solution: 3-Layer Defense
1. **Native `click` Standardization in `bindRobustClick`**:
   - Buttons execute logic **only** on `click`.
   - Visual tactile feedback (`.btn-active-press`) is applied on `pointerdown` for instant response.
   - Because `click` is the terminal event in the browser's input pipeline, no lingering synthetic clicks are ever generated.
2. **250ms Modal Opening Cooldown**:
   - Every modal records `openedAt = Date.now()` upon opening.
   - Interactive elements inside modals (level cards, duel stage cards, poker tables) discard clicks if `Date.now() - openedAt < 250ms`.
3. **Transition Cooldown on Return to Lobby**:
   - `enterLobby()` sets `lobbyEnteredAt = Date.now()`.
   - Lobby buttons ignore clicks for 250ms following screen transitions from Defeat, Victory, or Pause menus.

---

## 7. Testing Mobile View Locally

To test mobile view in Chrome or Firefox developer tools:
1. Start the development server: `npm run dev`.
2. Open `http://localhost:5173/?touch=true` in Google Chrome.
3. Press `F12` to open Developer Tools and toggle the **Device Toolbar** (`Ctrl + Shift + M`).
4. Select a mobile device preset (e.g. iPhone 14 Pro, Samsung Galaxy S20).
5. Rotate between **Portrait** and **Landscape** to verify:
   - Lobby framing and George visibility.
   - Zero-scroll menu footer with Stage and About buttons.
   - 1v1 Duel Setup 2-column layout and zero-scroll Start Duel button.
   - Defeat and Victory speech bubble centering above George.
   - Level select opening without auto-starting Stage 4.
