# 📜 Game Rules & Mechanics — Grand Theft Animal

This rulebook provides a comprehensive reference to all gameplay systems, scoring rules, obstacle types, combat weapons, and stage progression mechanics in **Grand Theft Animal**.

---

## 1. Win & Loss Conditions

### 🏆 Victory Condition
- **Requirement**: Reduce the target Animal Boss's health pool to **0 HP**.
- **Rewards**:
  - Immediately unlocks the subsequent stage in the level selector.
  - Awards stage victory bonus coins (50 to 500 coins).
  - Triggers the stage victory sequence and celebration screen.

### 💀 Game Over Condition (Solo Mode)
- **Trigger**: Colliding with any road obstacle while unshielded.
- **Consequences**:
  - The runner stumbles and crashes to the ground.
  - The run halts, displaying meters traveled, coins collected, and remaining boss health.
  - Player can immediately click **TRY AGAIN** or return to the **LOBBY**.

### ⚔️ 1v1 Split-Screen Duel Win & Loss Rules
For complete competitive rules, see the dedicated **[1v1 Split-Screen Duel Mode Guide](./1v1-mode.md)**.
- **Fatal Knockdown Blow**: Whichever player lands the finishing projectile/strike reducing the boss to 0 HP instantly wins the duel match.
- **3-Heart Survival**: Hitting an obstacle causes a stumble and removes 1 Heart ($\approx 3.2\text{m}$ backward setback with recovery invulnerability). Losing all 3 Hearts results in elimination, awarding victory to the surviving rival.
- **Equitable Same-Lane Looting**: When running neck-and-neck on the same lane, combat pickups are awarded with 50/50 equal random distribution. If one runner pulls ahead, the lead runner claims the pickup exclusively.

---

## 2. Progressive Level Guide

The expedition spans six progressive stages of escalating difficulty:

| Level | Stage Title | Target Boss | Base/Max Speed | Boss HP | Map Theme & Atmosphere | Key Unlocks |
|---|---|---|---|---|---|---|
| **1** | Canopy Ruins | 🐒 Ancient Monkey | 19 / 30 m/s | 100 HP | Jungle (Tropical Midday) | Baseline stage |
| **2** | Outback Escarpment | 🦘 Twin Kangaroos (Duo) | 20 / 31 m/s | 160 HP | Jungle (Golden Sunset) | Aerial Rings unlocked |
| **3** | Silverback Gorge | 🦍 Silverback Gorilla | 21 / 32 m/s | 240 HP | Jungle (Misty Dawn) | Royal Glyph Cards (A-K-Q-J) |
| **4** | Savanna Blitz | 🦓 Savanna Zebra | 22 / 33 m/s | 300 HP | Desert (Sun-bleached Midday) | Desert terrain, 65% multi-block |
| **5** | Predator Badlands | 🐺 Shadow Hyena | 23 / 34 m/s | 380 HP | Jungle (Deep Twilight) | 78% multi-block, tight spacing |
| **6** | Titan Steppes | 🦒 Towering Giraffe | 24 / 35 m/s | 480 HP | Desert (Blood Eclipse) | 88% multi-block, climax boss |

---

## 3. Obstacle Encyclopedia & Evasion Rules

All obstacles are dynamically spawned across the 3 running lanes (Left, Center, Right). At least **one safe passage lane is always guaranteed** at any obstacle line.

```mermaid
graph LR
    Hurdle[Low Hurdle / Log] -->|Action| Jump[Jump Over: W / Up]
    Lintel[High Lintel / Arch] -->|Action| Slide[Slide Under: S / Down]
    Totem[Solid Totem / Crate] -->|Action| Dodge[Switch Lane: A / D]
    Any[Any Hazard] -->|Thunder Shield| Smash[Pulverize Safely]
```

### Obstacle Types:
1. **Low Wooden Hurdle / Fallen Log**:
   - *Appearance*: Mossy log or sun-bleached desert drift barrier close to the ground.
   - *How to Clear*: **JUMP** (<kbd>W</kbd>, <kbd>↑</kbd>, or swipe up).
2. **High Stone Lintel / Archway Barrier**:
   - *Appearance*: Elevated ancient stone beam with carved archway underneath.
   - *How to Clear*: **SLIDE** (<kbd>S</kbd>, <kbd>↓</kbd>, or swipe down).
3. **Solid Ancient Roadblock / Totem Column**:
   - *Appearance*: Heavy stone monolithic pillars and barricades blocking the entire lane volume.
   - *How to Clear*: **LANE SWITCH** (<kbd>A</kbd>/<kbd>D</kbd> or swipe sideways). Cannot be jumped or slid under!

---

## 4. Weapons & Combat Systems

Animal bosses possess resilient health bars displayed at the top of the HUD. Projectiles are automatically targeted and fired toward the boss upon picking up combat power-ups.

| Weapon Item | Icon | Damage | Firing Behavior |
|---|---|---|---|
| **Plasma Blaster** | 🔫 | 3 × 15 = **45 DMG** | Fires a rapid 3-shot burst of energetic plasma bolts. |
| **Heavy RPG Rocket** | 🚀 | **45 DMG** | Fires a heavy rocket propelled warhead with smoke trail. |
| **Sky Bomb Air Strike** | 💣 | **35 DMG** | Drops an aerial cluster bomb directly onto the boss from above. |
| **Celestial Royal Strike** | 🃏 | **50 DMG** | Cosmic lightning blast summoned by completing the 4 Royal Cards. |

---

## 5. Power-Ups & Buff Catalog

| Power-Up | Visual Model | Effect | Duration |
|---|---|---|---|
| **Gold Coins** | 🟡 Rotating golden coin | Adds +1 coin. Coins contribute to your final expedition score. | Instant |
| **Flight Wings** | 🪽 Cyan glowing feathered wings | Elevates the runner to $y=4.5\text{m}$, soaring over all road obstacles. Activates coin magnetism and spawns the Skyway Corridor. | 6.0 seconds |
| **Thunder Shield** | 🛡️ Golden energetic bubble | Surrounds the runner in an electric forcefield. Obliterates any collided obstacle without taking damage. | 4.5 seconds |
| **Chrono Slow-Mo** | ⏳ Emerald time crystal | Slows world speed and boss motion by 40% (0.6x), while maintaining crisp player lane maneuverability. | 5.0 seconds |
| **Speed Ring** | ⚡ Glowing aerial golden hoop | Spawns in the Skyway. Flying through grants +5 coins, a speed surge, and extends flight by +1s (capped at 8.5s). | Instant |

---

## 6. The Royal Glyphs Card System (Levels 3–6)

Starting in Level 3, the skies hold ancient Tarzan-style playing card runes:
- **Available Cards**: `A` (Ace), `K` (King), `Q` (Queen), `J` (Jack).
- **Collection**: Appear floating in the elevated Skyway Corridor during flight mode.
- **HUD Indicator**: The card deck in the bottom right corner lights up each card as it is collected.
- **Royal Flush Activation**:
  - Once all 4 cards (`A`, `K`, `Q`, `J`) are assembled:
    - Deals **50 Celestial Damage** directly to the boss!
    - Awards **+100 Bonus Coins** instantly!
    - Triggers heavy camera trauma shake and screen celebration banners!
    - Clears the deck, allowing you to assemble another Royal Flush!

---

## 7. Underground Poker Mini-Game & Animal Wagers

Coins collected during runs and animal trophies earned from boss victories can be gambled at the underground **Texas Hold'em Poker Table** in the Lobby:
- **Trophy Wagering**: Defeated animal bosses (Levels 1–6) can be pledged as chips worth from **$50** (Ancient Monkey) up to **$5,000** (Towering Giraffe).
- **Matchmaker Tiers**: 4 table stakes tiers (Rookie Turf, Enforcer Lounge, Boss Penthouse, Syndicate Titan) automatically matched to player net worth.
- **Side Pot & All-In Protections**: Opponents can only win what they have chips to cover; uncalled bets are instantly refunded to your stack.
- **Complete Rules**: See the dedicated **[3D Poker Mini-Game & Animal Wagers Guide](./poker-minigame.md)**.

