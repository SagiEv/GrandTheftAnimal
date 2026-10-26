# ♠️ 3D Texas Hold'em Poker Mini-Game & Animal Wager Economy

Welcome to the comprehensive guide for the **3D Texas Hold'em Poker Mini-Game** in **Grand Theft Animal**. This document details the underground high-stakes poker room, the unified runner economy, animal trophy wagering, table matchmaking tiers, AI mafia opponents, and official all-in side pot rules.

---

## 1. System Architecture & Gameplay Loop

The poker mini-game is seamlessly interconnected with the main 3D endless runner. Coins collected during runs and rare animal trophies earned by defeating stage bosses can be brought directly to the poker table as currency and high-denomination casino chips.

```mermaid
graph TD
    A[Main Runner Gameplay] -->|Collect 3D Chips $1-$100| B[Run Wallet]
    A -->|Defeat Level Boss 1-6| C[Boss Animal Defeated]
    C -->|Stage Victory Reward| B
    C -->|Add Animal Trophy to Collection| D[Animal Trophy Vault]
    B -->|Persist to LocalStorage| E[(Unified Bankroll Manager)]
    D -->|Persist to LocalStorage| E
    
    E --> F{Lobby: Click POKER TABLE}
    F -->|Net Worth == 0| G[🚫 Zero-Bankroll Lock: Empty Pockets Alert]
    F -->|Net Worth > 0| H[Bankroll-Based Table Matching Modal]
    
    H -->|Select Table Tier & Pledge Animals| I[3D Texas Hold'em Room]
    I -->|Play Poker with Real Stakes| J[Showdown / Session End]
    J -->|Settlement: Profit or Loss| E
    J -->|If Lost Bet Exceeds Cash| K[Burn Lost Animal Trophies from Collection]
```

### Key Modules:
- **[`BankrollManager`](../src/poker/BankrollManager.js)**: Centralized singleton managing persistent cash (`gta_player_bankroll`), trophy inventory (`gta_animal_collection`), buy-in pledges, and cash-out debt settlements.
- **[`pokerTablesConfig`](../src/poker/pokerTablesConfig.js)**: Configuration for the 4 table tiers, animal trophy valuations, and automatic bankroll matching algorithm.
- **[`PokerGame`](../src/poker/PokerGame.js)**: Texas Hold'em state machine controlling betting rounds, chip pots, side pot partitioning, and showdowns.
- **[`PokerTable3D`](../src/poker/PokerTable3D.js)**: Three.js 3D poker table featuring green felt, animated card deals, realistic stacked casino chips ($1, $5, $25, $100), 3D animal trophy tokens, and overhead back-room pendant lighting.
- **[`PokerPlayers3D`](../src/poker/PokerPlayers3D.js)**: 3D character manager rendering the 3 Israeli mafia opponents (Dudu, Alon, Kobi) plus the user's 3D protagonist (George) animated with specialized seated, celebration, and defeat animations.
- **[`PokerUI`](../src/poker/PokerUI.js)**: Responsive HUD overlay displaying player cards, community board, action controls, bet slider, chip plaques, and animated speech bubbles.
- **[`PokerAI`](../src/poker/PokerAI.js)**: Autonomous decision engine driving 3 distinct mafia personalities with hand evaluation, pot odds calculation, and dynamic bluffing.

---

## 2. Animal Trophies & Scaling Wager Values (Levels 1–6)

Defeating any of the 6 animal bosses in the runner grants a permanent trophy to the player's collection. In addition to stage victory cash bonuses, trophies can be pledged at the poker table as premium high-value casino chips:

| Level | Animal Key | Animal Name | Icon | Level Victory Cash | Poker Chip Wager Value | Boss Origin & Biome |
|:---:|:---:|:---|:---:|:---:|:---:|:---|
| **1** | `monkey` | Ancient Monkey | 🐒 | $50 | **$50** | Canopy Ruins (Tropical Jungle) |
| **2** | `kangaroos` | Twin Kangaroos | 🦘 | $100 | **$150** | Outback Escarpment (Golden Sunset) |
| **3** | `gorilla` | Silverback Gorilla | 🦍 | $150 | **$400** | Silverback Gorge (Misty Dawn) |
| **4** | `zebra` | Savanna Zebra | 🦓 | $200 | **$1,000** | Savanna Blitz (Desert Midday) |
| **5** | `hyena` | Shadow Hyena | 🐺 | $300 | **$2,500** | Predator Badlands (Twilight Jungle) |
| **6** | `giraffe` | Towering Giraffe | 🦒 | $500 | **$5,000** | Titan Steppes (Blood Eclipse Desert) |

### ⚖️ Trophy Pledging & Debt Settlement Rules
1. **Pledging**: Before entering a table, players choose how much cash to buy in with and how many animal trophies to pledge to bolster their starting chip stack.
2. **Visual Felt Display**: Pledged animals render as 3D golden trophy tokens on the felt next to the player's chip stacks.
3. **Winning / Breaking Even**: If the player leaves the table with chips equal to or exceeding their starting stack, all pledged animals are returned safely to their collection, along with their cash profit.
4. **Loss Absorption Hierarchy**:
   - Losses are absorbed by cash first.
   - If the player's total losses exceed their cash buy-in, the debt consumes pledged animal trophies from lowest to highest value until covered.
   - Consumed trophies are permanently removed from the collection and must be re-earned by defeating the boss in the runner again.

---

## 3. Bankroll-Based Table Matching Tiers

The matchmaking modal dynamically inspects the player's total net worth (`Cash + Total Animal Trophy Value`) and matches them to an appropriate table stakes tier:

| Table Tier | Stakes (SB / BB) | Min Buy-In | Max Buy-In | Default Buy-In | Recommended Bankroll | Theme & Atmosphere |
|:---|:---:|:---:|:---:|:---:|:---:|:---|
| **1. Rookie Turf** | $5 / $10 | $50 | $200 | $100 | $50 – $300 | Street back-alley low-stakes den |
| **2. Enforcer Lounge** | $25 / $50 | $250 | $1,000 | $500 | $250 – $1,500 | Dimly lit mafia underground lounge |
| **3. Boss Penthouse** | $100 / $200 | $1,000 | $4,000 | $2,000 | $1,000 – $6,000 | Velvet & gold luxury suite |
| **4. Syndicate Titan** | $500 / $1,000 | $5,000 | $25,000 | $10,000 | $5,000+ | High-roller VIP penthouse for animal bosses |

### Dynamic Matchmaker Logic:
- **Recommended Badge**: The highest tier the player can comfortably afford is highlighted with a gold pulsing `★ RECOMMENDED TABLE` badge.
- **Affordability Lock**: Tables exceeding the player's net worth are locked with a lock icon and hint: *"Requires $X Net Worth — Collect chips & animals in the runner"*.
- **Zero-Bankroll Guard**: If a player has $0 cash and 0 animal trophies, clicking `POKER TABLE` triggers the `EMPTY POCKETS` modal, directing them to play stages and collect chips.

---

## 4. Solid Poker Rules & All-In Side Pot Protections

The poker engine strictly implements official Texas Hold'em rules (WSOP / TDA standards) with mathematical guarantees:

```mermaid
graph TD
    A[Player Bets / Shoves] --> B{Does bet exceed max opponent stack?}
    B -->|Yes| C[Uncalled Bet Identified]
    B -->|No| D[All Bets Matched]
    
    C -->|resolveUncalledBets| E[Instant Refund to Bettor Stack]
    E --> F[Table Pot Adjusted to Contestable Amount]
    D --> F
    
    F --> G[Deal Community Cards: Flop / Turn / River]
    G --> H[Showdown: Multi-Tier Layer Engine]
    
    H --> I[Tier 1: Main Pot <= Short Stack]
    H --> J[Tier 2: Side Pot <= Medium Stack]
    H --> K[Tier 3: Uncontested Over-Bets]
    
    I -->|Best Hand of All Contenders| L[Award Main Pot]
    J -->|Best Hand of Side Contenders| M[Award Side Pot]
    K -->|Refund 100%| N[Return to Lone Contender]
```

### 🛡️ The All-In Protection Guarantee
> **"In poker, your opponent can only win the amount they have chips to cover. They cannot take all your money if they have less than you."**

1. **Instant Uncalled Bet Refunds ([`resolveUncalledBets`](../src/poker/PokerGame.js#L525))**:
   - When a player shoves $1,000 and the opponent only has $200 and calls all-in, the $800 uncalled portion is **immediately refunded** back to the player's chip stack at the end of that betting round.
   - The pot is displayed as $400 ($200 + $200), and the player's stack shows $800.
2. **Multi-Tier Side Pot Partitioning ([`showdown`](../src/poker/PokerGame.js#L630))**:
   - Positive contributions across all players (including folded players' dead bets) are sorted into distinct contribution thresholds.
   - Each tier is awarded independently:
     - **Main Pot**: Contested by all active contenders up to the smallest stack.
     - **Side Pots**: Contested only by players who contributed to that layer. Short-stack players can never win chips from higher tiers.
     - **Uncontested Layers**: 100% refunded to the single contributor.
3. **Underweight All-In Call Protection**:
   - If an opponent goes all-in for an amount less than `currentBet`, it is treated as an **All-In Call**, preventing `currentBet` from dropping or breaking minimum raise increments.
4. **Chip Conservation**:
   - Every single chip is tracked; exactly 0 chips are created or destroyed during split pots or multi-tier showdowns.

---

## 5. Opponent AI & Israeli Mafia Personalities

The table seats 3 distinctive opponents with custom 3D human models, unique play styles, bluffing frequencies, and contextual banter:

```mermaid
classDiagram
    class PokerAI {
        +decide(player, gameState)
        +getThinkingTime(personality)
    }
    class DUDU {
        +Style: Aggressive / Hot-headed
        +Bluff: 25%
        +Raise: 50%
        +Tells: Heavy betting, instant calls
    }
    class ALON {
        +Style: Tight / Disciplined
        +Bluff: 7%
        +Raise: 30%
        +Tells: Slow deliberate folds, premium hands only
    }
    class KOBI {
        +Style: Unpredictable / Wild Card
        +Bluff: 35%
        +Raise: 40%
        +Tells: Erratic all-ins, sudden check-raises
    }
    PokerAI --> DUDU
    PokerAI --> ALON
    PokerAI --> KOBI
```

### Character Profiles:
1. **😤 DUDU — "The Enforcer" (`aggressive`)**:
   - Israeli hot-headed ערס personality.
   - Raises frequently, attacks small bets, and semi-bluffs draws.
   - Sizing: 0.6x to 1.4x pot. Fast thinking time (600ms – 1400ms).
2. **🕶️ ALON — "The Silent Boss" (`tight`)**:
   - Cold, calculated mafia boss.
   - Only plays high-equity starting hands (pairs, high suited connectors).
   - Rare bluffs (7%). Disciplined folds when beat. Deliberate thinking time (1400ms – 3000ms).
3. **😈 KOBI — "The Wild Card" (`unpredictable`)**:
   - Erratic and chaotic gambler.
   - High bluff rate (35%), unpredictable sizing (0.3x to 2.5x pot), occasional wild all-ins.
   - Fast or erratic action delays (300ms – 1800ms).

### 5.4 🤠 George (Player Character) & 3D Poker Animations

Seated across the table at Seat 0 (North position), the player's protagonist **George** is rendered as a fully rigged 3D GLTF model rather than a static placeholder. Using Three.js `AnimationMixer` and sanitized animation clips, George dynamically reacts to table events:

| Animation Asset | Web Path | Animation Key | Trigger Event | Behavior & Loop Mode |
|---|---|:---:|---|---|
| **`sit_poker.glb`** | `/animations/george/sit_poker.glb` | `poker_sit` | Hand start, default idle, and fold | Continuous looping seated breathing idle (`LoopRepeat`). Anchored upright at table. |
| **`win_poker.glb`** | `/animations/george/win_poker.glb` | `poker_win` | Showdown victory or everyone folded | High-energy victory celebration action (`LoopOnce`, clamped). Smoothly crossfades back into `sit_poker` upon completion. |
| **`lose_poker.glb`** | `/animations/george/lose_poker.glb` | `poker_lose` | Showdown loss (unfolded defeat) | Dramatic defeat/frustration action (`LoopOnce`, clamped). Smoothly crossfades back into `sit_poker` upon completion. |

#### Contextual Action Handling:
- **Raise / Bet (`playRaise`)**: Leans slightly forward toward the table felt (`rotation.x = 0.12`) without interrupting the active skeletal clip, returning to base rotation after 900ms.
- **Fold (`playFold`)**: Cleanly maintains upright seated posture in `sit_poker` (`playSit()`) with no backward tilt and no defeat animation trigger, ensuring the player looks composed.
- **Round Reset (`startNewHand`)**: Automatically calls `playSit()`, smoothly crossfading any ongoing celebration or reaction back to the calm breathing idle before the next deal.
- **Placeholder Fallback**: A lightweight stylized explorer placeholder renders immediately upon scene creation until the 16MB GLTF assets finish loading asynchronously.

---

## 6. Table HUD & Controls Reference

| Control | Shortcut / Function | Description |
|---|:---:|---|
| **FOLD** | Red button | Surrenders current hand and forfeits contributed bets. |
| **CHECK / CALL** | Gold dynamic button | Checks if bet is $0, or calls exact active bet amount up to current stack. |
| **RAISE** | Emerald button | Raises bet to the value selected on the raise slider. |
| **MIN** | Preset button | Sets raise slider to minimum legal raise (`currentBet + minRaise`). |
| **2X** | Preset button | Sets raise slider to double the current bet. |
| **POT** | Preset button | Sets raise slider to match current total pot size. |
| **ALL-IN** | Red preset button | Sets raise slider to 100% of player stack; button transforms to `🔥 ALL-IN!`. |
| **NEXT HAND ▶** | Post-hand button | Immediately deals next hand (auto-advances after 4.5s). |
| **LEAVE TABLE** | Top-left button | Cashes out remaining chips 1:1 into main bankroll and returns to lobby. |

---

## 7. Automated Testing & Verification

The poker rules and edge-case side pot calculations are verified via autonomous tests in [`scratch/test_poker_rules.js`](../scratch/test_poker_rules.js):
- **Test 1**: Human ($1,000) shoves against AI ($200) all-in. AI wins showdown; AI receives $400 ($200 + $200), Human retains uncalled $800.
- **Test 2**: Multi-way pot (Human $1,000, AI1 $300, AI2 $100). AI2 wins main pot ($300). Human wins side pot ($400) + retains uncalled $700 = $1,100 total. Short-stack cannot take side pot.
- **Test 3**: Symmetric protection: AI ($1,000) shoves against Human ($200) all-in. Human wins showdown; Human doubles to $400, AI retains uncalled $800.
