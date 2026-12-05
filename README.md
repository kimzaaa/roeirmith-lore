# Roeirmith Lore

The lore for a 3D open-world game set in **Roeirmith**. The game takes place in **Barbetas**.

Claude Code is the lore interviewer. It asks questions and saves the answers in `lore/`. A local website shows the lore as a web of connections, a timeline, a codex and a list of open questions.

## How you'll use it
- **To work on lore:** open a terminal in the folder, run `claude`, and say **"let's continue"** (or type **`/lore`**).
- **Before sleeping:** say **"stop for today"**. It writes the session log and saves everything.
- **To update the online site:** say **"green light"** (or type **`/publish`**).

## Commands

    npm install          # first time only
    npm run dev          # local website: http://localhost:5173/ (updates by itself when lore changes)
    npm run check        # check the lore files for mistakes
    npm run build        # build the static site into dist/
    npm run preview      # look at the built site

Publish (only after the "green light"):

    git push
    gh workflow run deploy.yml --ref main

Pushing to GitHub does **not** change the online site. Only the manual deploy workflow does.

## Folders
- `lore/entities/` — one Markdown file per god, shade, place, event, faction, item, concept or character.
- `lore/questions.md` — the question queue (Next up, Answered, Parked).
- `lore/sessions/` — a short log of each session, and `publishes.md` (every publish).
- `src/` — the website (Vite + TypeScript + Cytoscape.js).
- `tools/` — reads and checks the lore files.
- `CLAUDE.md` — the rules Claude follows in every session.

Live site: https://kimzaaa.github.io/roeirmith-lore/
