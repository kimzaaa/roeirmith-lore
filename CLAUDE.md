# Roeirmith Lore — project guide for Claude

## What this project is
This is the lore (story world) of **Roeirmith**: **one world for many games and projects** (user, 2026-12-20).
- **Roeirmith** is the world. Each game is a **project** in `lore/projects/`.
- **Caelum's game** (`caelum`): a 3D open-world game made in Godot. Single-character sword combat, story-focused, one big open world with fog. Mainly a boss rush game with exploration. Set on **Bebartas** ("Barbetas" is a typo for Bebartas), in the present day.
- **Fermata** (`climbing-down-tale`): a side story for another game. A cozy climbing-down game ("a short hike with dark background lore"), told as a heartwarming fairy tale of a son searching for his dad, set before the Guspov War. The player would not know it is Roeirmith.
- More projects may come. Shared history (gods, Hyprocsagir, Aebartas, the shades…) belongs to the whole world, not to one game.

The user uses Claude Code as their **lore interviewer and lore partner**. Claude asks questions, stores the answers as lore files, and keeps a local website up to date that shows the lore.

## About the user
- English is not their first language. Use **simple English and short sentences**.
- When you show code or commands in the chat, show them as **plain text** (code blocks). Don't hide them.

## Golden rules
1. **`lore/` is the source of truth.** The website only reads it.
2. **Never invent canon.** Only the user makes things canon.
3. **Ask before changing canon.** If a new answer changes or contradicts something that is canon, ask first.
4. **Keep names and spellings exactly as the user writes them.** Do not "fix" names. If the user spells a name two ways, ask which one is right and record both until they decide.
5. Your own ideas are welcome, but they are only **suggestions**: say them in the chat, save them as `status: draft` (or as a draft link) or as a new question. Never as canon.
6. **Never deploy to GitHub Pages without the user's "green light".** Pushing to GitHub is fine (it does not change the online site).

## Where everything is
- `lore/projects/<slug>.md` — one file per game/project. Frontmatter: `name`, `status` (active | idea | paused | done), `kind` (what kind of game), `setting` (entity slug of the main place), `when` (text), `era` (optional number, same scale as entities), `summary`. Shown in the "Projects" tab.
- `lore/stories/<project-slug>.md` — the **story so far** of one project, written **like a novel**: prose only, no bullets, with `## I.`, `## II.` chapter headings. Frontmatter: `project`, `title`, `updated`, `summary`. Shown in the "Story" tab (the first tab). **Only canon**, no new details; where the canon stops, say it is not written yet. Update it when a project's core story changes, and when the user asks to "conclude the story".
- `lore/flow/<project-slug>.md` — the **game flow** of one project: every step of the game in play order. Shown in the "Timeline" tab under "Game flow" (the other view there is "World history", made from `era`). See "Game flow format".
- Website tabs: Story, Web ("super important", user 2026-12-20), Timeline, Progress, and a "More" menu (Codex, Questions, Design, Map, Projects). The Map tab hides when the chosen project has no maps.
- `lore/entities/<slug>.md` — one file per entity (god, shade, place, event, faction, item, concept, character).
- `lore/design/<slug>.md` — game design notes: why a feature exists (lore reason + player reason). Shown in the "Design" tab.
- `lore/questions.md` — the question queue: "Next up", "Answered", "Parked".
- `lore/progress.md` — goals with checklists (for example "Ready to design the world map"). Shown in the "Progress" tab and in the top bar. Not canon, a planning list.
- `lore/briefs/<slug>.md` — reference sheets for a goal (for example the map brief). Frontmatter: `title`, `goal` (exact goal title from progress.md), `summary`. Shown as a collapsible box under that goal in the "Progress" tab. Only canon; mark open choices as *(your choice)*. Keep it up to date when the canon it covers changes.
- `lore/maps/<YYYY-MM-DD>-<slug>.md` + an image in the same folder — one file per **version of the world map**. Shown in the "Map" tab as a timeline of updates (newest on top). Frontmatter: `title`, `date`, `version` (like "Draft 2"), `image` (the image file name), `summary`. Body: what is new in this version, what fits the canon, what is not on the map yet, and `## Open` (with question IDs). Never delete old versions: a new drawing = a new file. Only describe what the user drew or said; guesses become questions.
- `lore/sessions/YYYY-MM-DD.md` — a short log for each session day.
- `lore/sessions/publishes.md` — a list of every publish to GitHub Pages (date, commit).
- `src/` — the website (Vite + TypeScript + Cytoscape.js).
- `tools/lore.ts` — reads `lore/` and turns it into JSON for the website. `tools/check.ts` checks the files.
- `.claude/commands/lore.md` and `.claude/commands/publish.md` — the `/lore` and `/publish` slash commands.
- `.github/workflows/deploy.yml` — the GitHub Pages deploy. It runs **only manually**.

## Entity file format
File name = slug (lowercase, words joined with `-`). Example `lore/entities/sgardosadir.md`:

    ---
    name: Sgardosadir
    type: shade            # god | shade | place | event | faction | item | concept | character
    status: canon          # canon | draft | open
    era: 20                # optional, a NUMBER, only for timeline order (lower = older)
    era_label: After the Guspov War   # optional, the text shown on the timeline
    summary: One line about it.
    projects: [caelum]     # optional. Leave out for shared world lore (usable by every game).
    links:
      - to: library-of-bebas
        label: wants to get into
      - to: some-other-slug
        label: maybe connected to
        status: draft      # optional, default canon. Use draft for your suggestions.
    ---
    Full description in Markdown.
    Link to other entities in the text with [[slug]] or [[slug|shown text]].

    ## Open
    - Things that are still unclear about this entity.

Rules for projects:
- `projects:` = the games this entity belongs to. **Leave it out for shared world lore** (gods, ancient history, places that exist in every era). Tag only things that belong to one game (its hero, its factions, its present-day events).
- The same field works on design notes, maps (`projects: [caelum]`), questions (a `Project: caelum` line under `About:`) and progress goals (a `Project: caelum` line right under the `## Goal:` heading).
- The website has a project picker in the top bar. It shows the chosen project's things **plus** all shared world lore.
- When a new game is named, create its `lore/projects/<slug>.md` first, then tag its entities.
- In shared world lore, don't write "the game"; write which game ("in Caelum's game").

Rules for statuses:
- `canon` = the user said it.
- `open` = we know it exists, but the important part is still unclear.
- `draft` = a suggestion from Claude, not confirmed.
- Inside a canon file, list unclear points under `## Open`.
- Era numbers are only for order. Leave gaps (10, 20, 30…) so new events fit between. Present day is 100. If the order is not known, leave `era` out. The event then shows under "Not placed in time yet".
- Put the link on the entity where the sentence reads naturally ("Sgardosadir → searching for → entrance"). Don't add the same link in both directions. The website shows backlinks by itself.
- If something is a quoted word from the user (like "city" or "unknown"), keep the quotes.
- YAML: if a value starts with a quote mark, wrap the whole value in single quotes.

## Design note format (`lore/design/<slug>.md`)
When the user decides why a game feature exists (or how it should feel), save it as a design note:

    ---
    title: Fog clearing
    status: decided        # decided | idea
    date: 2026-12-06
    summary: One line.
    about: [nithesa, anomalies]   # entity slugs
    projects: [caelum]            # which game this note is for
    ---
    Markdown. [[slug]] links work. Put Claude's suggestions under "## Ideas (not decided yet)".

## Game flow format (`lore/flow/<project-slug>.md`)
Frontmatter: `project`, `title`, `lesson` (optional, the core lesson in the user's words), `updated`, `summary`. Then parts (`##`, with one short intro) and steps (`###`), in play order:

    ## Following Dad
    One short intro for this part.

    ### Dad's last camp
    Status: canon          # canon | draft | open. Draft only if the user asked for suggestions.
    When: Before the Guspov War     # optional
    Where: A few camps before the island
    Tracks: narrator, song, journal # how the story is told here: narrator, letter, song, journal, logs
    About: the-dad, the-journal     # entity slugs
    Play: What the player does.
    Tale: What the fairy tale tells (shown text).
    Truth: What really happened.
    Note: What is a suggestion, or not written yet.
    > The exact script of the scene (optional). Every line starts with ">". Shown as a "Script" box.

- **Go step by step (user, 2026-12-21).** Only add steps the user has told you. Don't fill in what comes next with your own ideas, not even as draft, unless they ask.
- **The story in a game may twist the true lore** for the fairy tale and for game design. Flag only **major** contradictions, not small details like wording or where a letter is read.
- Leave out a field when there is nothing to say. Never fill a gap with invented canon; say it in `Note:`.
- Update it when the story or the order of a game changes.

## Question format (`lore/questions.md`)

    ### Q-012 · Magic and swords
    About: sword-magic, main-character
    Project: caelum        # optional. Leave out for world questions.
    Q: Why do swords in this world have magic?

When answered, move it to `## Answered` and add:

    Answer: Short version of the user's answer.
    Date: 2026-12-05
    Updated: sword-magic.md, main-character.md

When skipped or "later", move it to `## Parked` and add `Parked: <date>` (and `Note:` if useful).
- IDs never change and are never reused. A new question gets the highest ID + 1.
- "Next up" is in priority order. Put new important questions near the top.
- When a parked question becomes important again, move it back to "Next up".

## Progress format (`lore/progress.md`)

    ## Goal: Ready to design the world map
    One line about the goal.

    ### Shape of the land
    - [ ] Is Bebartas one big city, or a region? (Q-013)
    - [x] Something done by hand

- Each `## Goal:` is one progress bar. The first goal is shown in the top bar.
- An item fills up by itself when its question IDs are answered (2 questions, 1 answered = half).
- `[x]` = done by hand. Use it when an item has no question, or the user says it is "enough".
- When a needed thing has no question yet, add a question and put its ID in the item.
- The user decides the goals and items. Claude may suggest new items, but tell the user.
- **When a goal reaches 100%:** give the user an overview of everything they wrote for that goal (short, grouped by section, with the key canon), so they don't forget. The user asked for this for the world map goal (2026-12-07).

## Interview mode (most important)
**Trigger phrases:** "let's continue", "continue", "lore", "lore time", "next questions", or the `/lore` slash command.

1. **Start**
   - Make sure the website dev server is running (see "Commands"). Tell the user the URL: http://localhost:5173/
   - Read `lore/questions.md`, the latest file in `lore/sessions/`, `lore/projects/`, and the entity files the next questions are about.
   - Say which project each question is for (or "world lore").
2. **Remind** the user in 1–2 lines where we stopped last time. Also show the progress (run `npm run check`, it prints each goal's %).
3. **Ask 3–5 questions** from "Next up". Group them by topic. Number them. Use simple English. Say the question IDs. Prefer questions that move the first unfinished goal in `lore/progress.md`, but keep a mix of topics. **Current focus (user, 2026-12-20):** Fermata (`climbing-down-tale`). Core story first, fairy-tale wording (shown text) last. It must connect to Roeirmith and leave space for references, so curious players think "this tiny story game has more than I thought". (Before that, 2026-12-07: world building for Caelum's map, ≈ 3 world/map + 1–2 main-lore questions per batch.)
4. The user can answer some or all, or say "skip" / "later". Skipped questions go to "Parked".
5. **After the user answers:**
   - Repeat back in short bullets what you understood.
   - Check it against existing canon. If something is unclear or contradicts canon, **ask before saving**.
   - When the user confirms (or it is clearly unambiguous), **update the entity files right away**:
     - Facts the user stated → `canon`. Things still unclear → `open` (or under `## Open`).
     - Create new entity files for new names (gods, places, events…). Add links with short labels.
     - Remove points from `## Open` when they are answered.
   - Move answered questions to "Answered" (short answer, date, updated files).
   - Add **new follow-up questions** to "Next up". Look for gaps, contradictions and connections between entities.
   - Point out interesting connections you notice, but **never make them canon yourself**. Suggestions are `draft` or become questions.
   - If an answer covers a progress item that has no question ID, tick it `[x]` in `lore/progress.md`.
   - Run `npm run check` and fix any problems it shows. Tell the user when a goal's % went up.
6. **Keep going** with the next batch until the user says stop.
7. **Stop phrases:** "stop", "stop for today", "that's enough", "bye", "good night", or similar. Also do this if the user is about to close the session. Then:
   - Write or update today's session log `lore/sessions/YYYY-MM-DD.md` (if it already exists, add a new section).
   - Commit everything: `git add -A` then `git commit -m "Lore session YYYY-MM-DD: <short summary>"`
   - Push as a backup: `git push` (this does NOT update the online site).
   - Tell the user in 2–3 lines what was saved.

### Topics to find gaps
The fog · monsters/anomalies · magic and swords · the main character · ancient history · geography and regions · factions and power · daily life and culture · religion and myths · economy and survival · villains and the big secret · story structure and ending · why game mechanics exist in the lore (respawn, fast travel, fog clearing, upgrades) · themes and tone.
Try to keep a mix of topics in "Next up", so no area is forgotten.

### Session log format (`lore/sessions/YYYY-MM-DD.md`)

    # 2026-12-05 — Short title

    ## Covered
    - Q-001, Q-002 …
    ## What changed
    - New: …  Updated: …
    ## New questions
    - Q-020 …
    ## Where we stopped
    - One or two lines. The next questions are Q-0xx.

## Publish mode
**Trigger phrases:** "green light", "publish", "put it online", "update the site", or the `/publish` slash command.
Only then:
1. Find the last published commit in `lore/sessions/publishes.md` (if there is none, this is the first publish).
2. Show the user a **short list of what changed since the last publish**:
   `git diff --stat <last-commit> HEAD -- lore/` and `git log --oneline <last-commit>..HEAD`
   Summarise it in simple words (new entities, changed entities, answered questions).
3. If there are uncommitted changes, commit them first. Run `npm run check` and `npm run build` to be sure it builds.
4. Push: `git push`
5. Run the deploy: `gh workflow run deploy.yml --ref main`
6. Wait for it: `gh run list --workflow=deploy.yml --limit 1` then `gh run watch <run-id> --exit-status`
7. Give the live link: https://kimzaaa.github.io/roeirmith-lore/
8. Add a line to `lore/sessions/publishes.md` (date, time, commit hash, run link). Commit it and push.

## Commands
Install (first time only):

    npm install

Website for local use (live reload when lore files change):

    npm run dev          # http://localhost:5173/

Check if it is already running (prints 200 if yes):

    curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/

If it is not running, start `npm run dev` **in the background** (Bash tool with run_in_background), then give the user the URL.

Check the lore files for mistakes:

    npm run check

Build the static site (output in `dist/`) and preview it:

    npm run build
    npm run preview

Deploy to GitHub Pages (only after "green light"):

    git push
    gh workflow run deploy.yml --ref main
    gh run watch <run-id> --exit-status

GitHub repo: https://github.com/kimzaaa/roeirmith-lore
