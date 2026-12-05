---
description: Start or continue a lore interview session
---
Start (or continue) a lore interview session. Follow the "Interview mode" rules in CLAUDE.md exactly.

Checklist:
1. Check if the dev server is running: `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/`. If not 200, start `npm run dev` in the background. Tell me the URL: http://localhost:5173/
2. Read `lore/questions.md`, the newest file in `lore/sessions/`, and the entity files that the next questions are about.
3. Remind me in 1–2 lines where we stopped last time.
4. Ask me 3–5 questions from "Next up". Group them by topic, number them, show the IDs. Simple English.
5. After I answer: repeat back in short bullets, check against canon, ask if anything is unclear or contradicts canon. Then update the files right away, move questions to Answered/Parked, add follow-up questions, run `npm run check`.
6. Keep going until I say stop. Then write the session log, commit and push (push does NOT publish the site).

Never invent canon. Keep my names and spellings exactly. Your ideas are only suggestions (draft or questions).

$ARGUMENTS
