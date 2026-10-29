# 🦁 Grand Theft Animal — Developer & Player Documentation Hub

Welcome to the central documentation hub for **Grand Theft Animal (GTA)**, a high-octane 3D endless runner combining fast-paced lane dodging with cinematic boss chases, GTA-inspired aesthetics, weapon combat, and aerial flight mechanics built in Three.js and Vite.

---

## 📚 Documentation Index

### 1. 🏗️ Architecture & Core Engine
Deep-dive into the Three.js rendering pipeline, component hierarchy, audio system, and performance architecture.
- **[Architecture Guide](architecture.md)** — High-level engine structure, module topology, asset loaders, Web Audio pipeline, and UI layering.
- **[Mobile View & Responsive Architecture](mobile-view.md)** — Comprehensive guide to the responsive mobile engine: portrait/landscape mode rules, 3D camera recalibration, zero-scroll modal layouts, touch swipe engine, and ghost-click elimination.
- **[Game Logic & State Machine](logic.md)** — State transitions (`LOADING` ➔ `LOBBY` ➔ `PLAYING` ➔ `PAUSED` ➔ `GAMEOVER` / `VICTORY`), speed scaling formulas, chunk recycling, and collision matrices.

---

### 2. 🛠️ Developer Extensibility Guides
Step-by-step guides for developers contributing new gameplay content to the repository:
- **[How to Add a New Level](how-to-add-level.md)** — Configure new stages in [`levelsConfig.js`](../src/config/levelsConfig.js), tweak difficulty parameters, and update stage progression.
- **[How to Add a New Animal Boss](how-to-add-animal.md)** — Create stylized 3D procedural bosses in [`AnimalBosses.js`](../src/entities/AnimalBosses.js), define movement and hop patterns, and register them in the boss factory.
- **[How to Add a New Map / Biome](how-to-add-map.md)** — Implement new environment themes in [`TrackManager.js`](../src/world/TrackManager.js) (road paving, curbs, roadside props, light poles) and atmosphere in [`skyPresets.js`](../src/config/skyPresets.js).
- **[How to Add a New Ability / Power-Up](how-to-add-ability.md)** — Build custom pickups in [`Pickups.js`](../src/world/Pickups.js), integrate state & timer logic in [`Player.js`](../src/entities/Player.js) and [`main.js`](../src/main.js), and hook up HUD indicators.
- **[How to Add a New Character](how-to-add-character.md)** — Configure 3D models and animation GLBs in [`charactersConfig.js`](../src/config/charactersConfig.js), calibrate rig scaling & road heights, normalize root hips motion, synchronize physics timescales, and integrate into 1v1 Local Duel mode.

---

### 3. 🎮 Player Handbook
Guides for players and game testers:
- **[Tutorial & Controls](tutorial.md)** — Complete controls manual for Keyboard and Touch devices, menu navigation, audio settings, and gameplay tips.
- **[Game Rules & Mechanics](game-rules.md)** — In-depth breakdown of scoring, obstacle avoidance, boss health & combat blasters, Royal Glyphs deck, and the skyway flight system.
- **[1v1 Split-Screen Duel Mode](1v1-mode.md)** — Complete guide to local 2-player split screen: fatal knockdown blow win rules, 3-heart survival, dual sub-lane positioning, shoulder-bump physics, fair same-lane looting, and dual keyboard controls.
- **[3D Poker Mini-Game & Animal Wagers](poker-minigame.md)** — Complete guide to the underground Texas Hold'em room, animal trophy wagering values (Levels 1–6), table matchmaking tiers, mafia AI opponents, and all-in side pot protections.

---

### 4. 🤖 Antigravity Agent Skills
Autonomous workflow definitions for AI pair-programming agents:
- **[Agent Skills Overview](agent-skills.md)** — Guide on using the workspace skills located in [`.agents/skills/`](../.agents/skills) to automatically generate levels, bosses, maps, and abilities.

---

## 🚀 Quick Start for Contributors

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18+ recommended)
- `npm` or `yarn`

### Running Locally
```bash
# Clone or navigate to the repository
cd GrandTheftAnimal

# Install dependencies
npm install

# Start the Vite local development server
npm run dev
```

Visit `http://localhost:5173` in your browser.

### Key Directory Overview
```
GrandTheftAnimal/
├── .agents/skills/      # Antigravity agent automation skills
├── docs/                # Comprehensive documentation guides (this folder)
├── public/              # Static assets (GLTF models, 3D animations, audio files)
│   ├── animations/      # run.glb, loby.glb, sit_poker.glb, win_poker.glb, lose_poker.glb
│   └── audio/           # Music tracks (.ogg) and audio SFX
├── src/
│   ├── config/          # Level configs, sky presets, charactersConfig, quotes
│   ├── core/            # Three.js SceneManager, InputManager, AudioManager
│   ├── entities/        # Player, AnimalBosses, Projectiles, LobbyCharacter
│   ├── poker/           # PokerTable3D, PokerPlayers3D, PokerGame, PokerAI, BankrollManager
│   ├── ui/              # UIManager, GTALoadingScreen, PokerUI, PokerMatchmakerUI
│   ├── world/           # TrackManager, ObstacleFactory, PickupFactory, Clouds
│   ├── main.js          # Core Game state machine, loop, and collisions
│   └── style.css        # GTA UI theme, HUD layout, glassmorphic styling
└── index.html           # Canvas mounting point & HUD DOM markup
```
