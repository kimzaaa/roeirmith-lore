---
description: Publish the lore site to GitHub Pages (the "green light")
---
I am giving you the green light to publish. Follow the "Publish mode" steps in CLAUDE.md exactly:

1. Find the last published commit in `lore/sessions/publishes.md`.
2. Show me a short list of what changed since then (new entities, changed entities, answered questions). Simple English.
3. Commit any uncommitted changes. Run `npm run check` and `npm run build`. Stop and tell me if something fails.
4. `git push`
5. `gh workflow run deploy.yml --ref main`, then find the run and `gh run watch <run-id> --exit-status`.
6. Give me the live link: https://kimzaaa.github.io/roeirmith-lore/
7. Add the publish (date, time, commit, run link) to `lore/sessions/publishes.md`, commit and push.

If the deploy fails, show me the error from `gh run view <run-id> --log-failed` and explain it simply.
