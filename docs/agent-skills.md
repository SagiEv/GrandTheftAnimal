# 🤖 Antigravity Agent Skills — Grand Theft Animal

This guide describes the **Antigravity Agent Skills** built into this repository under [`.agents/skills/`](../.agents/skills).

---

## 1. What Are Agent Skills?

In the Google DeepMind Antigravity system, **Skills** are specialized workflow runbooks that teach the AI agent how to perform complex multi-step development procedures within a specific codebase.

Each skill contains:
- Strict step-by-step checklists to avoid missing related files.
- Architecture patterns and standardized interfaces to adhere to.
- Error prevention rules (e.g., preserving Level 1 baseline, ensuring 2/3 blocked lanes always have 1 open lane, clamping level bounds in storage).

Skills reside in `.agents/skills/<skill_name>/SKILL.md` with YAML frontmatter:

```yaml
---
name: <skill_name>
description: <concise summary of when to activate this skill>
---
```

---

## 2. Available Workspace Skills

| Skill Directory | Frontmatter Name | Primary Task |
|---|---|---|
| [`.agents/skills/add-level/`](../.agents/skills/add-level/SKILL.md) | `add-level` | Adds a new stage to `levelsConfig.js`, adjusts unlock bounds, UI modal grid, and progression. |
| [`.agents/skills/add-animal/`](../.agents/skills/add-animal/SKILL.md) | `add-animal` | Creates a procedural 3D boss class in `AnimalBosses.js`, wires it to `createBossForLevel`, and tests hitboxes. |
| [`.agents/skills/add-map/`](../.agents/skills/add-map/SKILL.md) | `add-map` | Implements a new environment biome in `TrackManager.js`, `Obstacles.js`, and `skyPresets.js`. |
| [`.agents/skills/add-ability/`](../.agents/skills/add-ability/SKILL.md) | `add-ability` | Builds a new power-up item in `Pickups.js`, handles collisions in `main.js`, and adds HUD indicators. |
| [`.agents/skills/add-character/`](../.agents/skills/add-character/SKILL.md) | `add-character` | Registers a new 3D playable runner, calibrates armature scaling and road heights, normalizes hips motion, synchronizes physics timescales, and integrates into 1v1 duel mode. |

---

## 3. How to Prompt the Agent to Use Skills

When asking the Antigravity agent to make additions to the game, you can simply ask naturally. The agent will automatically detect and load the relevant skill:

### Example Prompts:
- **Adding a Level**:
  > *"Add Level 7 named 'Arctic Glacier' chasing an Ice Bear with tight obstacle spacing and a blizzard sky."*
- **Adding an Animal Boss**:
  > *"Build a new 3D procedural Cheetah boss that has high speed and darting zig-zag maneuvers."*
- **Adding a Biome / Map**:
  > *"Create a new 'volcano' map theme with obsidian flagstones, basalt curbs, and lava rocks on the roadside."*
- **Adding an Ability**:
  > *"Add an EMP powerup that temporarily stuns the boss and clears road obstacles on activation."*
- **Adding a Character**:
  > *"Add a new character named 'Valkyrie' with custom animations for run, jump, slide, crash, and 1v1 duel showcase."*

---

## 4. Skill Execution Standards

When an agent executes any of these skills, it adheres to these invariants:
1. **Never Break Baseline Levels**: Level 1 (Canopy Ruins & Ancient Monkey) is preserved untouched as the baseline standard.
2. **Guaranteed Safe Passages**: When generating obstacles, at least one lane is mathematically guaranteed to be open at any Z distance.
3. **Responsive Lateral Controls**: Time dilation effects (like Slow-Mo) scale world delta time for the track and boss without making the player's lateral lane changes feel sluggish.
4. **VRAM & GC Efficiency**: Re-use pre-allocated geometries in `TrackManager.js` and pool dynamic point lights.
