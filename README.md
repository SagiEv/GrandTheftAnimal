<div align="center">

<!-- ======================================================= -->
<!-- 🦁 GAME LOGO / BANNER PLACEHOLDER                       -->
<!-- Replace 'docs/assets/logo.png' with your game logo path -->
<!-- ======================================================= -->
<a href="#-grand-theft-animal">
  <img src="docs/assets/logo.png" alt="Grand Theft Animal Logo" width="260" onerror="this.src='https://placehold.co/800x260/1a1a24/f59e0b?text=%F0%9F%A6%81+GRAND+THEFT+ANIMAL&font=Montserrat';" />
</a>

# 🦁 Grand Theft Animal

**A high-octane 3D WebGL endless runner combining GTA-inspired swagger, cinematic animal boss battles, aerial skyway dogfights, local 1v1 split-screen duels, and an underground Texas Hold'em poker economy.**

---

<!-- ======================================================= -->
<!-- 🏷️ TECH STACK SHIELDS & BADGES                          -->
<!-- ======================================================= -->
[![Three.js](https://img.shields.io/badge/Three.js-r170-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![WebGL 2.0](https://img.shields.io/badge/WebGL-2.0-990000?style=for-the-badge&logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![Web Audio API](https://img.shields.io/badge/Web_Audio-Synthesizer_%26_SFX-005571?style=for-the-badge)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
[![CSS3](https://img.shields.io/badge/CSS3-Glassmorphism-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![Status](https://img.shields.io/badge/Status-Playable_Arcade-brightgreen?style=for-the-badge)](https://github.com/)

<p align="center">
  <a href="#-game-overview">Overview</a> •
  <a href="#-gameplay-previews">Previews</a> •
  <a href="#-key-features">Features</a> •
  <a href="#-game-rules--mechanics">Game Rules</a> •
  <a href="#-controls-guide">Controls</a> •
  <a href="#-tech-stack-deep-dive">Tech Stack</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-project-structure">Structure</a> •
  <a href="#-documentation-hub">Docs</a>
</p>

</div>

---

<!-- ======================================================= -->
<!-- 🎬 GAMEPLAY PREVIEWS (GIF PLACEHOLDERS)                 -->
<!-- Place your .gif files in docs/assets/ as noted below    -->
<!-- ======================================================= -->
## 🎬 Gameplay Previews

<div align="center">

| 🏃 Solo Runner & Boss Combat | ⚔️ 1v1 Split-Screen Duel |
| :---: | :---: |
| <a href="docs/assets/gameplay-preview.gif"><img src="docs/assets/gameplay-preview.gif" alt="Solo Runner & Boss Combat Gameplay GIF" width="360" onerror="this.src='https://placehold.co/600x340/121826/38bdf8?text=%F0%9F%8F%83+Drop+gameplay-preview.gif+Here&font=Montserrat';" /></a><br><sub><em>Fast-paced 3-lane obstacle dodging, rocket blasters & boss takedowns</em></sub> | <a href="docs/assets/1v1-duel-preview.gif"><img src="docs/assets/1v1-duel-preview.gif" alt="1v1 Split-Screen Duel Gameplay GIF" width="360" onerror="this.src='https://placehold.co/600x340/121826/f43f5e?text=%E2%9A%94%EF%B8%8F+Drop+1v1-duel-preview.gif+Here&font=Montserrat';" /></a><br><sub><em>Zero-latency WebGL split-screen arcade battle with shared boss target</em></sub> |

| ♠️ 3D Poker Room & Animal Wagers | 🪽 Skyway Flight & Royal Flush |
| :---: | :---: |
| <a href="docs/assets/poker-room-preview.gif"><img src="docs/assets/poker-room-preview.gif" alt="3D Poker Room Gameplay GIF" width="360" onerror="this.src='https://placehold.co/600x340/121826/eab308?text=%E2%99%A0%EF%B8%8F+Drop+poker-room-preview.gif+Here&font=Montserrat';" /></a><br><sub><em>Underground Texas Hold'em against mafia bots with 3D chip stacks</em></sub> | <a href="docs/assets/skyway-preview.gif"><img src="docs/assets/skyway-preview.gif" alt="Skyway Flight & Royal Cards GIF" width="360" onerror="this.src='https://placehold.co/600x340/121826/a855f7?text=%F0%9F%AA%BD+Drop+skyway-preview.gif+Here&font=Montserrat';" /></a><br><sub><em>Ascend above hazards, collect Speed Rings and unleash Celestial Strikes</em></sub> |

</div>

---

## 📖 Game Overview

In **Grand Theft Animal (GTA)**, sacred golden relics and ancient tribal treasures have been plundered by ferocious animal syndicate bosses across the untamed wilderness. 

Stepping into the shoes of the fearless adventurer, players embark on an adrenaline-fueled expedition across jungle ruins, sun-bleached desert canyons, and blood-red twilight badlands. Sprint down high-speed 3-lane highways, vault over obstacles, slide beneath ancient archways, and unleash heavy arsenal to neutralize each runaway animal boss.

The adventure doesn't end on the tarmac: take your spoils to the **Underground Texas Hold'em Poker Table**, where you can wager your hard-earned coins and rare defeated animal trophies in high-stakes matches against sharp-tongued mafia card sharks.

---

## ⚡ Key Features

- **🏃 High-Performance 3D Runner Engine**: Smooth 60 FPS Three.js rendering pipeline featuring dynamic track chunk recycling, responsive lane interpolation, velocity scaling, and zero-allocation collision checks.
- **🐒 6 Progressive Stages & Procedural Bosses**: Battle distinct 3D animal bosses with unique hop mechanics, health pools, and visual styles:
  1. *Ancient Monkey* (Canopy Ruins — Jungle Midday)
  2. *Twin Kangaroos Duo* (Outback Escarpment — Golden Sunset)
  3. *Silverback Gorilla* (Silverback Gorge — Misty Dawn)
  4. *Savanna Zebra* (Savanna Blitz — Desert Midday)
  5. *Shadow Hyena* (Predator Badlands — Deep Twilight)
  6. *Towering Giraffe* (Titan Steppes — Blood Eclipse Desert)
- **🔫 Heavy Arsenal & Combat Power-Ups**: 
  - **Plasma Blaster** (3-shot rapid burst, 45 DMG)
  - **Heavy RPG Rocket** (high-explosive warhead with smoke trails, 45 DMG)
  - **Sky Bomb Air Strike** (aerial cluster bombardment, 35 DMG)
  - **Thunder Shield** (invulnerability forcefield that pulverizes collided obstacles)
  - **Chrono Slow-Mo** (slows track velocity by 40% while preserving crisp lane agility)
- **🪽 Aerial Skyway & Royal Glyphs Deck**: Equip Flight Wings to launch into the skyway corridor ($y=4.5\text{m}$), dodging ground hazards while magnetically hoovering coins. Fly through glowing **Speed Rings** to extend flight time, and assemble the ancient **Royal Glyphs** (`A`, `K`, `Q`, `J`) to summon a 50 DMG **Celestial Strike** and +100 bonus coins.
- **⚔️ 1v1 Local Split-Screen Duel Mode**: Two players compete simultaneously on the same highway using a shared keyboard. Built with WebGL scissor testing for instant dual-camera rendering, dual sub-lane collision clearance ($0.96\text{m}$ shoulder spacing), 3-Heart survival attrition, and fatal knockdown blow victory rules.
- **♠️ Underground 3D Texas Hold'em Mini-Game**: Realistic 3D poker lounge featuring green felt, 3D stacked chips ($1, $5, $25, $100), animated dealing, and full Texas Hold'em mechanics. Face off against 3 mafia AI bots (*Dudu, Alon, Kobi*) featuring custom bluffing formulas, hand evaluations, and authentic banter.
- **💎 Animal Trophy Wager Economy**: Defeated bosses are permanently archived in your trophy collection and can be pledged at the poker table as chips worth from **$50** up to **$5,000**.
---

## 📜 Game Rules & Mechanics

### 1. Solo Runner Victory & Defeat Conditions
- **🏆 Victory Condition**: Reduce the target Animal Boss's health bar to **0 HP** using weapon pickups and Celestial Strikes before crashing. Unlocks the next stage and awards stage victory cash.
- **💀 Game Over Condition**: Colliding with any road obstacle while unshielded results in an immediate stumble and crash.

### 2. Obstacles & Evasion Matrix
Obstacles spawn dynamically across the 3 running lanes (Left at $-2.6\text{m}$, Center at $0.0\text{m}$, Right at $+2.6\text{m}$). **At least one safe lane is always guaranteed.**

| Obstacle Type | Visual Form | Required Evasion Action | Controls |
|---|---|---|---|
| **Low Wooden Hurdle** | Mossy log / fallen beam | **JUMP OVER** | <kbd>W</kbd> / <kbd>↑</kbd> / Swipe Up |
| **High Stone Lintel** | Elevated archway / lintel beam | **SLIDE UNDER** | <kbd>S</kbd> / <kbd>↓</kbd> / Swipe Down |
| **Solid Ancient Totem** | Monolithic pillar / stone barricade | **LANE SWITCH** | <kbd>A</kbd> / <kbd>D</kbd> / Swipe Left-Right |
| **Any Road Obstacle** | Any hazard | **THUNDER SHIELD SMASH** | Walk through while Shield buff is active |

### 3. 1v1 Local Split-Screen Duel Rules
- **Fatal Knockdown Blow**: The runner who lands the final projectile or strike reducing the boss to 0 HP instantly claims match victory.
- **3-Heart Survival**: Hitting an obstacle stumbles the runner and deducts 1 Heart (inflicting a $\approx 3.2\text{m}$ setback with brief recovery invincibility). Depleting all 3 Hearts eliminates the runner, granting immediate victory to the survivor.
- **Sub-Lane Clearance**: Player 1 is positioned on the left sub-track ($-0.48\text{m}$), while Player 2 is positioned on the right sub-track ($+0.48\text{m}$). Runners maintain $0.96\text{m}$ separation and never clip into each other.
- **Equitable Looting**: Running neck-and-neck on the same lane splits pickups with 50/50 fair distribution; pulling ahead awards pickups exclusively to the leader.

### 4. Animal Trophy Valuation & Poker Economy
Defeated bosses from the runner can be brought to the high-stakes poker tables as collateral chips:

| Level | Animal Boss | Biome Theme | Stage Victory Bonus | Poker Chip Wager Value |
|:---:|:---|:---|:---:|:---:|
| **1** | 🐒 Ancient Monkey | Canopy Ruins (Jungle Midday) | $50 | **$50** |
| **2** | 🦘 Twin Kangaroos | Outback Escarpment (Golden Sunset) | $100 | **$150** |
| **3** | 🦍 Silverback Gorilla | Silverback Gorge (Misty Dawn) | $150 | **$400** |
| **4** | 🦓 Savanna Zebra | Savanna Blitz (Desert Midday) | $200 | **$1,000** |
| **5** | 🐺 Shadow Hyena | Predator Badlands (Twilight Jungle) | $300 | **$2,500** |
| **6** | 🦒 Towering Giraffe | Titan Steppes (Blood Eclipse) | $500 | **$5,000** |

> [!NOTE]
> **Debt Settlement**: Losses at the poker table consume cash balance first. If losses exceed cash, pledged animal trophies are forfeited starting from lowest value to highest value. Winning restores all pledged animals to your vault!

---

## 🎮 Controls Guide

### ⌨️ Solo Desktop Mode
| Action | Primary Key | Secondary / Alternative |
|---|---|---|
| **Move Left** | <kbd>A</kbd> | <kbd>←</kbd> (Left Arrow) |
| **Move Right** | <kbd>D</kbd> | <kbd>→</kbd> (Right Arrow) |
| **Jump** | <kbd>W</kbd> | <kbd>↑</kbd> (Up Arrow) / <kbd>Space</kbd> |
| **Slide / Crouch** | <kbd>S</kbd> | <kbd>↓</kbd> (Down Arrow) |
| **Pause / Resume** | <kbd>Esc</kbd> | Click In-Game ⏸ Icon |

### ⚔️ 1v1 Split-Screen Duel (Shared Keyboard)
| Action | Player 1 (Left Screen) | Player 2 (Right Screen) |
|---|---|---|
| **Steer Left / Right** | <kbd>A</kbd> / <kbd>D</kbd> | <kbd>←</kbd> / <kbd>→</kbd> |
| **Jump** | <kbd>W</kbd> or <kbd>Space</kbd> | <kbd>↑</kbd> or <kbd>Numpad 0</kbd> |
| **Slide / Crouch** | <kbd>S</kbd> | <kbd>↓</kbd> or <kbd>Enter</kbd> |

### 📱 Mobile Touch Gestures
- **Swipe Left / Right**: Instant lane switch
- **Swipe Up**: High jump over logs and hurdles
- **Swipe Down**: Slide beneath high archways
- **Tap Top-Right ⏸**: Toggle pause menu

---

## 🛠️ Tech Stack Deep Dive

```
                               ┌─────────────────────────────┐
                               │  Vite 5.4 Build & HMR Core  │
                               └──────────────┬──────────────┘
                                              │
                     ┌────────────────────────┴────────────────────────┐
                     │                                                 │
          ┌──────────▼──────────┐                           ┌──────────▼──────────┐
          │  Three.js WebGL 3D  │                           │    Web Audio API    │
          │  Rendering Pipeline │                           │  Sound & Synthesizer│
          └──────────┬──────────┘                           └─────────────────────┘
                     │
     ┌───────────────┼───────────────┬─────────────────┐
     │               │               │                 │
┌────▼────┐    ┌─────▼─────┐   ┌─────▼─────┐     ┌─────▼─────┐
│ Track & │    │  Entity   │   │  3D Poker │     │ Glassmorp.│
│ Recycled│    │  Physics  │   │ Table &   │     │ Modern UI │
│ Chunks  │    │ & Boss AI │   │ Mafia AI  │     │ & HUD DOM │
└─────────┘    └───────────┘   └───────────┘     └───────────┘
```

| Technology | Role & Architecture Details |
|---|---|
| **[Three.js](https://threejs.org/) (r170)** | 3D scene management, procedural geometries, PBR & mesh standard materials, ambient and directional shadow casting, `GLTFLoader` with skeletal `AnimationMixer`, particle point systems, and WebGL scissor testing for split-screen rendering. |
| **[Vite](https://vitejs.dev/) (5.4)** | Next-generation frontend tooling providing lightning-fast Hot Module Replacement (HMR), tree-shaking, and optimized production bundling. |
| **[WebGL 2.0](https://www.khronos.org/webgl/)** | Hardware-accelerated GPU graphics directly in the browser with 60 FPS performance without requiring any plugins or installations. |
| **[Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)** | Custom procedural sound synthesizer generating real-time jump swooshes, coin chimes, blaster firing bolts, explosions, and seamless background music playback. |
| **[Vanilla ES6+ JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript)** | Clean, modular object-oriented architecture without heavy framework overhead. Single-responsibility services, state machines, and decoupled physics loops. |
| **[CSS3 Glassmorphism](https://developer.mozilla.org/en-US/docs/Web/CSS)** | Modern frosted-glass design system with backdrop blur filters, glowing gradients, responsive flexbox/grid containers, and GTA-styled typography. |

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (Version **18.0** or higher recommended)
- `npm` (bundled with Node) or `yarn` / `pnpm`

### Installation & Local Run
```bash
# 1. Clone the repository
git clone https://github.com/SagiEv/GrandTheftAnimal.git

# 2. Enter the project directory
cd GrandTheftAnimal

# 3. Install dependencies
npm install

# 4. Start local development server
npm run dev
```

Open your browser and navigate to the printed local URL (typically **`http://localhost:5173`**).

### Build for Production
```bash
# Compile and optimize production assets to dist/
npm run build

# Preview production build locally
npm run preview
```

---

## 📂 Project Structure

```
GrandTheftAnimal/
├── .agents/skills/            # Antigravity autonomous agent skills
│   ├── add-ability/           # Workflow for adding power-ups & pickups
│   ├── add-animal/            # Workflow for procedural 3D animal bosses
│   ├── add-level/             # Workflow for stages & progression curves
│   └── add-map/               # Workflow for road styles, biomes & skies
├── docs/                      # Comprehensive developer & player guides
│   ├── assets/                # GIF previews and game logo assets
│   ├── architecture.md        # Engine architecture & module topology
│   ├── game-rules.md          # Complete game rulebook & mechanics
│   ├── 1v1-mode.md            # Local split-screen duel technical guide
│   ├── poker-minigame.md      # 3D Texas Hold'em room & economy guide
│   └── tutorial.md            # Player handbook & controls manual
├── public/                    # Static runtime assets
│   ├── animations/            # Rigged GLTF animations (run, lobby, sit, win, lose)
│   ├── audio/                 # Background music tracks (.ogg) & SFX
│   └── fonts/                 # Custom web typography assets
├── src/
│   ├── config/                # Level data, sky presets, characters, quotes
│   ├── core/                  # SceneManager, InputManager, AudioManager
│   ├── entities/              # Player, AnimalBosses, Projectiles, LobbyHero
│   ├── poker/                 # PokerTable3D, PokerPlayers3D, PokerGame, PokerAI
│   ├── ui/                    # UIManager, GTALoadingScreen, PokerUI, Modals
│   ├── world/                 # TrackManager, ObstacleFactory, PickupFactory
│   ├── main.js                # Master Game loop, state machine & collision matrix
│   └── style.css              # GTA aesthetic styling & responsive HUD layers
├── index.html                 # Entry point & HUD DOM template
├── package.json               # Dependencies and build scripts
└── vite.config.js             # Vite development server configuration
```

---

## 📚 Documentation Hub

For deep dives into specific subsystems, explore the documentation in [`docs/`](docs/):

- 🏗️ **[Engine Architecture & Pipeline](docs/architecture.md)** — Rendering topology, audio synthesis, and component lifecycle.
- ⚙️ **[Game State & Logic Machine](docs/logic.md)** — State transitions, speed curves, chunk generation, and collision detection.
- 📜 **[Official Game Rules](docs/game-rules.md)** — In-depth breakdown of scoring, boss health pools, and item catalogs.
- ⚔️ **[1v1 Split-Screen Duel Mode](docs/1v1-mode.md)** — Scissor testing, sub-lane offset math, and competitive mechanics.
- ♠️ **[3D Poker Mini-Game & Economy](docs/poker-minigame.md)** — Texas Hold'em rules, mafia AI personalities, and trophy collateral.
- 🎮 **[Player Handbook & Tutorial](docs/tutorial.md)** — Complete controls manual and navigation guide.
- 🛠️ **Developer Extensibility Guides**:
  - [How to Add a Level](docs/how-to-add-level.md)
  - [How to Add an Animal Boss](docs/how-to-add-animal.md)
  - [How to Add a Map / Biome](docs/how-to-add-map.md)
  - [How to Add an Ability / Pickup](docs/how-to-add-ability.md)

---

## 📄 License & Legal Disclaimer

Developed with ❤️ using **Three.js** and **Vite**.

Distributed under the **MIT License** with an extended Non-Commercial Fan Tribute & Limitation of Liability Addendum. See the full [LICENSE](LICENSE) file for complete details.

### ⚖️ Fan Tribute & Intellectual Property Notice (הבהרה משפטית וזכויות יוצרים)
> [!IMPORTANT]
> **Non-Commercial Fan Project (פרויקט מעריצים ללא מטרת רווח)**:
> This game is a 100% free, non-profit artistic fan tribute created purely for educational, parody, and entertainment purposes under Fair Use principles (including Section 19 of the Israeli Copyright Act 5768-2007). 
> 
> - **Zero Monetization**: There are no ads, microtransactions, purchases, or donations.
> - **Rights Attribution**: All character names, concepts, dialogues, and references inspired by the Israeli television comedy series *"The Parliament"* (*הפרלמנט*), including the character of George the Veterinarian (*ג'ורג' הווטרינר*) and Safari Ramat Gan sketches, remain the exclusive intellectual property of **Keshet Broadcasting Ltd. (שידורי קשת בע"מ)**, **Mako**, and creators **Assi Cohen** and **Maor Cohen**.
> - **No Official Affiliation**: This project is completely unofficial and is not endorsed by, sponsored by, or affiliated with Keshet, Mako, or the Safari Ramat Gan.
> - **Limitation of Liability**: The software is provided "AS IS" with zero warranty or liability of any kind.
> - **Takedown Policy**: If you are a rights holder and wish for any content to be modified or removed, please open an issue or reach out and it will be taken down immediately upon notice.

