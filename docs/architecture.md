# 🏗️ Architecture Guide — Grand Theft Animal

This document describes the high-level system architecture, subsystem modularity, rendering pipeline, and asset management in **Grand Theft Animal**.

---

## 1. System Overview & Component Hierarchy

The game follows a modular component-based architecture built on top of [Three.js](https://threejs.org/) for 3D graphics and modern ES Modules bundled with [Vite](https://vitejs.dev/).

```mermaid
graph TD
    Main[Game Controller (main.js)] --> SceneMgr[SceneManager (core/SceneManager.js)]
    Main --> InputMgr[InputManager (core/InputManager.js)]
    Main --> AudioMgr[AudioManager (core/AudioManager.js)]
    Main --> UIMgr[UIManager (ui/UIManager.js)]
    Main --> PlayerEnt[Player Entity (entities/Player.js)]
    Main --> BossEnt[Animal Boss (entities/AnimalBosses.js)]
    Main --> TrackMgr[TrackManager (world/TrackManager.js)]
    Main --> ProjMgr[ProjectileManager (entities/Projectiles.js)]
    Main --> LobbyChar[LobbyCharacter (entities/LobbyCharacter.js)]

    TrackMgr --> ObsFactory[ObstacleFactory (world/Obstacles.js)]
    TrackMgr --> PickFactory[PickupFactory (world/Pickups.js)]
    SceneMgr --> CloudMgr[CloudManager (world/CloudManager.js)]
    UIMgr --> GTALoading[GTALoadingScreen (ui/GTALoadingScreen.js)]
    UIMgr --> DevSky[DevSkyPanel (ui/DevSkyPanel.js)]
```

---

## 2. Core Modules Breakdown

### 2.1 Game Director (`src/main.js`)
The [`Game`](../src/main.js) class in `src/main.js` acts as the central coordinator:
- Maintains game lifecycle state (`LOADING`, `LOBBY`, `PLAYING`, `PAUSED`, `GAMEOVER`, `VICTORY`).
- Manages the primary `requestAnimationFrame` tick loop.
- Calculates delta time with a clamp (`Math.min(delta, 0.1)`) and applies the Chrono Slow-Mo time dilation scalar.
- Handles collision detection between the player, road obstacles, and pickup items.
- Manages weapon discharge callbacks and boss damage resolution.

### 2.2 Scene & Rendering Manager (`src/core/SceneManager.js`)
The [`SceneManager`](../src/core/SceneManager.js) encapsulates the Three.js rendering pipeline:
- **WebGLRenderer Setup**: Anti-aliasing, ACESFilmic tone mapping, sRGB encoding, PCFSoft shadow maps.
- **Camera System**:
  - **Gameplay Follow Mode**: Smooth chase camera trailing the player along `-Z` with lateral damping and pitch down.
  - **Flight Mode**: Elevates camera target and broadens Field of View (FOV) to 66° for aerial perspective.
  - **Lobby Mode**: Turntable pedestal camera with gentle orbital sway focusing on the dais character showcase.
  - **1v1 Split-Screen Duel Mode**: Dual tracking cameras (`camera` for P1, `camera2` for P2) rendered into left and right screen viewports using WebGL scissor testing (`setScissorTest(true)`) with zero rendering target overhead.
  - **Camera Shake**: Trauma-decay shake system triggered on obstacle collisions, hits, and victory strikes.
- **Atmospheric Pipeline**:
  - Linear fog (`THREE.Fog`) matching the sky horizon color.
  - Dynamic hemispheric and directional sun lighting cast with configurable shadow frustums.
  - Preset loader executing presets from [`skyPresets.js`](../src/config/skyPresets.js).

### 2.3 Input Manager (`src/core/InputManager.js`)
The [`InputManager`](../src/core/InputManager.js) provides an input abstraction layer:
- **Keyboard Handling**: Maps `A`/`D`/`Left`/`Right` to lane switching, `W`/`Up`/`Space` to jump, `S`/`Down` to slide in solo mode.
- **1v1 Dual Keybindings**: Automatically splits into distinct controller channels when 1v1 mode is active (`p1_*` on WASD/Space, `p2_*` on Arrow Keys/Numpad 0/Enter).
- **Touch Gestures**: Tracks touch start and end coordinates with elapsed time checking (< 600ms) and swipe threshold (35px) for mobile playability.
- **Event Dispatching**: Decouples hardware events from game actions via an observer callback registry (`on('left', cb)`, etc.).

### 2.4 Audio Subsystem (`src/core/AudioManager.js`)
The [`AudioManager`](../src/core/AudioManager.js) combines two audio systems:
1. **HTML5 Audio Elements**:
   - Used for streamed looped background music:
     - `loading_music.ogg` (loops from 01:00 onwards)
     - `menu_music.ogg`
     - `play_music.ogg`
2. **Web Audio API Procedural Synthesis**:
   - Dynamically synthesizes sound effects (jump woosh, slide scrape, coin chime with pitch ramping, blaster shots, explosions, shield hum, rocket whoosh, slow-mo warp) without external audio file loading latency.
3. **Autoplay Unlock Handling**:
   - Automatically initializes and unlocks the `AudioContext` on the first user interaction (click/touch/keypress).

### 2.5 User Interface Layer (`src/ui/UIManager.js` & `src/style.css`)
- Pure HTML5/CSS overlay positioned on top of the 3D `<canvas>`.
- Fully decoupled from 3D rendering to maintain 60+ FPS without DOM recalculation bottlenecks.
- Manages HUD updates (Boss HP lag bar, coin counters, buff timer fills, stage badge, and Royal Glyphs card slots).
- Modals for Pause Menu, Stage Selection, GTA-style Loading Screen, and Post-Game summaries.

---

## 3. World Generation Architecture (`src/world/TrackManager.js`)

The track system implements an **infinite modular chunk recycling pipeline**:

```mermaid
sequenceDiagram
    participant Player
    participant TrackMgr as TrackManager
    participant ChunkPool as Active Chunks (8)
    participant Scene as Three.js Scene

    Player->>TrackMgr: Player position moves past chunk threshold
    TrackMgr->>ChunkPool: Identify rear chunk behind player (> 50m)
    TrackMgr->>Scene: Remove rear chunk's obstacles & pickups
    TrackMgr->>ChunkPool: Reposition rear chunk to front of track
    TrackMgr->>TrackMgr: Re-populate obstacles & pickups based on levelConfig
    TrackMgr->>Scene: Add newly spawned elements to Scene
```

### Key Technical Details:
- **Chunk Dimensions**: Each chunk is 40 units along the Z axis. Exactly 8 active chunks are kept in memory at any time (covering 320 units ahead).
- **Geometry & Material Sharing**:
  - Road paver boxes, lane dividers, curbs, buttresses, and side ground meshes share pre-allocated geometries to minimize VRAM allocations and GC pauses.
- **Light Pooling**:
  - Street light poles in night mode dynamically borrow from a pool of 6 `THREE.PointLight` instances closest to the player, preventing mobile WebGL shader compile limits while delivering dynamic illumination.
- **Skyway Flight Corridor**:
  - When flight power-up is engaged, elevated aerial rings, sky bombs, and card glyphs are generated at `y = 4.5` to `y = 6.0` above the road.

---

## 4. Entity Architecture (`src/entities/`)

### 4.1 Player (`Player.js`)
- **Visual Representation**: Dual-phase loader. Renders an immediate stylized procedural mesh (explorer fedora + jacket) while asynchronously fetching `run.glb`.
- **Physics**: Lane interpolation (`THREE.MathUtils.lerp`), gravity-based vertical jump physics, and crouching/sliding hitbox reduction (`this.collider`).
- **Hitbox Dynamics**:
  - Standing: Height 1.9, Width 0.7, Depth 0.7
  - Sliding: Height 0.7 (passes safely under high barriers)
  - Flying: Height elevated to +4.5 (flies completely over ground obstacles)

### 4.2 Animal Bosses (`AnimalBosses.js`)
- Fully procedural 3D construction using Three.js primitive geometries (`SphereGeometry`, `CylinderGeometry`, `BoxGeometry`) organized into grouped hierarchies.
- Self-contained animation state machines (running strides, jumping kangaroo hops, neck swaying, hit flash emissive resets, and dramatic defeat tumble sequences).
- Hitbox and damage calculation exposed through standardized `takeDamage(amount)` interface.

### 4.3 Projectiles (`Projectiles.js`)
- Manages active plasma blasters, falling sky bombs, RPG rockets, and celestial strikes.
- Handles linear and parabolic ballistic trajectories toward target boss coordinates.

### 4.4 Poker Table Characters (`src/poker/PokerPlayers3D.js`)
- **Protagonist (`PlayerCharacter`)**:
  - **3D Rigged GLTF Pipeline**: Loads `sit_poker.glb` as base seated character, complemented by `win_poker.glb` and `lose_poker.glb` animation clips resolved via [`charactersConfig.js`](../src/config/charactersConfig.js).
  - **Skeletal Sanitation**: `sanitizeClip()` anchors lateral X/Y root bone drift to keyframe 0, eliminating horizontal sliding on the chair while preserving local vertical breathing motion.
  - **Animation Mixer Transitions**: Seamless crossfading between continuous seated breathing (`LoopRepeat`), victory celebration, and defeat frustration (`LoopOnce`, clamped with auto-crossfade back to sit).
  - **Dual-Phase Rendering**: Displays an immediate procedural placeholder while 16MB GLBs load asynchronously.
  - **Lifecycle & Cleanup**: Frame updates driven by `pokerTable.update(delta)`; explicit mesh/geometry/material deallocation in `dispose()`.
- **Opponent Trio (`DuduCharacter`, `AlonCharacter`, `KobiCharacter`)**:
  - Procedural Three.js characters featuring distinct styling (black muscle shirt, tailored suit, brown leather jacket), gold accessories (chains, pinky rings, watches), and personality-specific animation tells (head tilts, hand tapping, toothpick fidgeting).

---

## 5. Performance & Optimization Architecture

1. **Object Pooling & Recycling**: Active road chunks and point lights are recycled rather than destroyed and reallocated.
2. **Delta Time Clamping**: Delta times are bounded (`max 0.1s`) to protect collision logic from tunneling if the browser tab loses focus.
3. **Texture Generation via Offscreen Canvas**: Light beam volumetric masks, halo sprites, and glow discs are procedurally drawn once to HTML5 canvases and converted into `THREE.CanvasTexture` on boot.
4. **Decoupled DOM Updates**: UI elements are modified using targeted class toggles and cached element references rather than broad `innerHTML` re-renders.
