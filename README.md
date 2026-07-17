# 🏋️ The Grinder

**Random generator for brutal strength-endurance workouts** — running + barbell, dumbbells, or bodyweight. Built for runners, Hyrox athletes, and cyclists who want an engine that doesn't quit when the legs are loaded.

- 🎲 **Seven workout formats**, randomized every roll: run+lift rounds, Hyrox simulations, chippers, run pyramids, EMOMs, descending ladders, and "The Sandwich" (tempo run → strength → match your tempo pace on dead legs)
- ⏱️ **45–120 minute sessions** built to a time budget, with warm-up, rest, finisher, and cool-down included
- ✍️ **Log weights round-by-round** as you train, then save the session
- 📈 **Progress charts** per exercise: top-round weight vs round average, per session
- ⭐ **Save favorite workouts** and repeat them as benchmarks
- 💾 **Backup & transfer** — export/import your whole log as JSON between devices
- 📴 **Fully offline** — zero dependencies, no build step, no tracking; data stays in your browser's localStorage

## Use it

**Option A — just open it.** Download or clone the repo and open `index.html` in any browser. Works from `file://`, works in airplane mode.

**Option B — host it on GitHub Pages.** This repo ships with a workflow that syntax-checks the code and deploys to Pages on every push to `main`:

1. Create a new GitHub repository and push this code:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: The Grinder"
   git branch -M main
   git remote add origin https://github.com/<you>/the-grinder.git
   git push -u origin main
   ```
2. In the repo: **Settings → Pages → Source → GitHub Actions**
3. Your app goes live at `https://<you>.github.io/the-grinder/` on the next push

**Option C — local server:**
```bash
npm run serve
```

> [!NOTE]
> Your data lives in the localStorage of whichever browser+URL you use. The `file://` copy and the Pages copy keep separate logs — use the in-app **Backup & transfer** section to move data between them.

## Develop it

No framework, no bundler — `js/` is plain JavaScript loaded via ordered script tags.

```
index.html        app shell, loads scripts in dependency order
css/styles.css    all styling (design tokens in :root)
js/data.js        exercise pools, run distances, workout templates, helpers
js/generator.js   duration-budgeted workout generation + log sheet builder
js/chart.js       dependency-free SVG progress chart
js/app.js         state, localStorage persistence, rendering, actions, backup
CLAUDE.md         project context for Claude Code
```

Verify changes:
```bash
npm run check   # node --check on every JS file (also runs in CI)
```
Then open `index.html` and smoke-test: generate a workout in each modality, log weights, save a session, check the Progress chart, export and re-import a backup.

### With Claude Code

`CLAUDE.md` gives [Claude Code](https://docs.claude.com/en/docs/claude-code/overview) the full architecture, constraints, and conventions, so you can drop into the repo and ask for changes directly:

```bash
cd the-grinder
claude
```

Good first prompts: *"Add a bike/erg modality with its own exercise pool"*, *"Add a difficulty dial that scales reps and run distances"*, *"Add rest-timer buttons next to the rest markers"*.

## Contributing ideas

Add exercises or formats in `js/data.js` — each workout template is a small function returning `{ title, lines, minutes, intent, rounds, exercises }`. See `CLAUDE.md` for the details.

## License

[MIT](LICENSE)
