---
title: Game direction, bosses first
projects: [caelum]
status: decided
date: 2026-12-11
summary: The game is mainly a boss rush game with exploration. Going into the fog and clearing monsters is a secondary thing. The user wants to mainly work on boss fights.
about: [main-character, anomalies, nithesa, vertarin, sgardosadir, grappling-gun]
---
## The decision (user, 2026-12-11)
- The game should **mainly focus on bosses**: a **boss rush game with exploration**. "That's what I'm aiming for."
- **Going into the fog and clearing monsters** is a **secondary** thing.
- The user wants to **mainly work on boss fights** now.

See also: "Fog clearing" (now secondary), "Vertarin, the superboss".

## What still needs to be decided
- How many bosses, and who they are (Q-195, Q-196).
- How the combat should feel (Q-197).
- Free order or story order (Q-198).
- Does the betrayal twist move from the fog to the bosses? (Q-199)
- Dying and retrying with no fast travel (Q-200).
- What a boss gives the player (Q-201).
- The grappling gun and current tech in boss fights (Q-202).
- Rematches or a boss rush mode (Q-203).

## Ideas (not decided yet)
Claude's suggestions, based on the canon and on how other boss-focused games work. Nothing here is canon.

### 1. Bosses live at the "eye" of strong fogs
The canon already says: every fog spot has an "eye" (the most concentrated middle), and strong fogs have mutated, overpowered [[anomalies]]. So a big fog could **end with a boss at its eye**.
- Small fogs: a few normal anomalies (the secondary part).
- Big fogs: a short path in, then **a boss arena at the eye**.
- The fog becomes the "door" to a boss, not the main activity.

### 2. Every boss is someone
The anomalies remember who they were. A boss could be a **named Aebartasian** (a guard captain, a priest, a builder, a librarian), with a weapon and moves that come from their old life. The player learns who they were through item text and the arena. This keeps "the player learns they were human only through lore".

### 3. The twist gets stronger with bosses
Today the twist is "clearing the fog helps Sgardosadir". With bosses, it could be: **every big boss was one of the strongest Aebartasians standing between Sgardosadir and the library**. The bosses the player is most proud of were the ones he needed dead most. The Vertarin fight (design note "Vertarin, the superboss") (with the unseen helper) is already a boss version of this twist.

### 4. Kinds of bosses (from things that are already in the lore)
- **Aebartasian bosses** at fog eyes (the main group).
- **Purged people of rebuilt Bebartas** (they hate Sgardosadir too).
- **[[vertarin|Vertarin]]**, the superboss.
- **Human bosses**: a [[thokabane|Thokabane]] officer who thinks Caelum is with [[the-cartel|the cartel]] (an early duel?), or a cartel boss (phase 2).
- **Phase 2 bosses**: something in the sea of goo at [[witch-hut|the witch's hut]].
- **Shades**: [[the-third-shade|the third shade]] or [[sgardosadir|Sgardosadir]] himself as a final boss (open, see Q-105).

### 5. Exploration that points to bosses
In boss-focused open worlds, exploring is good when **the world shows you where the bosses are**: a huge fog you can see from far away, a broken landmark, a sound. The [[grappling-gun|grappling gun]] (no fast travel) makes the walk between bosses part of the fun: climbing, short cuts, hidden ancient tech on the way.

### 6. Boss fight design (general game design)
- **One sword character** → each boss should test one clear skill: dodging, timing, reading a pattern, using the grapple.
- **Clear telegraphs**: the player must see an attack coming. Big bosses = slow and readable; small fast bosses = short, sharp tells.
- **Phases**: the boss changes in the middle (new moves, the arena changes). For anomalies this can be the corruption: phase 2 = more mutated.
- **Arenas**: grapple points, pillars, height. The arena tells the story of who the boss was.
- **The grappling gun in combat**: pull to a boss, pull a boss part off, reach a weak point on a huge boss, escape an attack.
- **Current tech** (Thokabane long-range): a secondary tool, for example to break a shield or hit a flying boss.
- **Short runback**: with no fast travel, dying far from the boss is frustrating. A checkpoint (or respawn spot) close to each arena keeps the fun on the fight, not on the walk.
- **Rewards**: each boss gives one upgrade that changes how you fight (ancient tech, sword magic), so the next boss feels different.
- **Rematches**: a boss rush mode, or a way to fight beaten bosses again, fits a "boss rush game".

### 7. Scope (for a Godot game)
A boss-first game needs **fewer normal enemy types**, but **each boss needs a lot of work** (animation, AI, arena). A first version could have a small set of very polished bosses (for example 6–10), and more in later updates (see the design note "World size and updates").
