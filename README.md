# LiftLog

[![Tests](https://github.com/yuki-suhr/liftlog/actions/workflows/tests.yml/badge.svg)](https://github.com/yuki-suhr/liftlog/actions/workflows/tests.yml)

**A free, offline-first gym tracker for your phone, built from scratch in plain HTML, CSS and JavaScript.**

**Live app:** https://yuki-suhr.github.io/liftlog/ (open it on your phone and tap *Add to Home Screen*)

<p align="center">
  <img src="docs/demo.gif" width="300" alt="Demo: logging sets with check marks, importing workouts pasted from Notes, and the period cycle page">
</p>

<p>
  <img src="docs/screenshots/home.jpg" width="200" alt="Home screen with workout types and calendar">
  <img src="docs/screenshots/import.jpg" width="200" alt="Workouts pasted from iPhone Notes, ready to import">
  <img src="docs/screenshots/progress.jpg" width="200" alt="Progress graphs for each exercise">
  <img src="docs/screenshots/coach.jpg" width="200" alt="Coach questions on the Goals screen">
</p>

## Why I built it

I used to log every lift in my iPhone Notes app. Every workout meant scrolling to the bottom of a long note and typing out each exercise, set, rep and weight by hand. It was slow, and I could never see whether I was actually getting stronger. The tracking apps I found wanted a subscription, and I didn't want to pay for something this simple.

So I built my own. And because months of my history already lived in Notes, I made it so you can **copy everything from Notes and paste it in**. LiftLog reads the messy text, turns it into real workouts, and asks you about anything it isn't sure of before saving.

## Features

| Area | What it does |
|---|---|
| **Logging** | Upper, Lower, Core and Cardio days. Sets, reps and weight (lb or kg), with a cardio warm-up. A new workout copies your last one of that type, so your routine is already filled in. |
| **Injury check** | Shows what you lifted last time and warns if you jump more than 10% heavier. |
| **Import from Notes** | Paste free-form workout notes. The parser handles many date and set formats (`10x70`, `3x10 @ 70`, `8 (60), 10 (75)`), works out the year from the note's order, and flags anything doubtful for review. Optional **on-device AI** rewrites the lines it still can't read. |
| **Progress** | A line graph per exercise, best lift over time, plus cardio minutes. Rename or merge exercises everywhere. |
| **Calendar** | Month and year views with colored workout days, monthly/yearly totals and a weekly streak. |
| **Goals + Coach** | Describe what you want in plain words ("rounder glutes", "lean arms") and get a plan. A free Coach answers common questions (sets and reps, rest, progress). |
| **Cycle & training** (optional) | Turn on in *About me*. Log period days and daily check-ins (energy, cramps, flow), see red drops on the calendar, learn your own patterns, and get plain-language phase info with research sources. An **Easy day** button lowers weight and drops a set, and easy days don't set the bar for next time. Off by default. |
| **Exercise guides** | Code-drawn animations of each move, viewable from the front, side and back, with form tips. |
| **Themes** | 4 looks (Classic, Coquette, Galaxy, Fairy), with canvas-drawn effects. |
| **Languages** | English, Korean and Spanish. |
| **Works offline** | Installs to the home screen as a PWA and works with no signal at the gym. |
| **Cloud sync** | Optional sign-in to sync between devices. |

<p>
  <img src="docs/screenshots/workout.jpg" width="200" alt="Logging sets in a workout">
  <img src="docs/screenshots/calendar.jpg" width="200" alt="Year calendar view">
  <img src="docs/screenshots/theme-coquette.jpg" width="200" alt="Coquette theme">
  <img src="docs/screenshots/theme-fairy.jpg" width="200" alt="Fairy theme">
</p>

### Cycle & training

Most lifting apps ignore how a menstrual cycle can change energy and recovery. LiftLog has an optional, opt-in section for it, built to stay private.

<p>
  <img src="docs/screenshots/about-me.jpg" width="200" alt="About me screen with opt-in period tracking">
  <img src="docs/screenshots/cycle.jpg" width="200" alt="Cycle day, how you may feel, and daily check-in">
  <img src="docs/screenshots/period-calendar.jpg" width="200" alt="Calendar with red drops on period days">
  <img src="docs/screenshots/easy-day.jpg" width="200" alt="Easy day banner in a workout">
</p>

## Tech stack

| Part | Tool |
|---|---|
| App | Vanilla JavaScript, HTML, CSS (no framework, no build step) |
| Offline + install | Service worker, Web App Manifest (PWA) |
| Storage | `localStorage` on the phone, JSON backup file |
| Cloud | [Supabase](https://supabase.com) (Postgres + Auth) with row-level security |
| Graphics | SVG and Canvas 2D (graphs, animations, theme effects) |
| Hosting | GitHub Pages |
| On-device AI (optional) | Chrome's built-in [Prompt API](https://developer.chrome.com/docs/ai/prompt-api) (Gemini Nano), or [Transformers.js](https://huggingface.co/docs/transformers.js) + WebGPU running [Qwen2.5-0.5B-Instruct](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct) in the browser |
| Tests | [Vitest](https://vitest.dev) unit tests, run by GitHub Actions on every push |

## How it works

- **No build step.** The files in this repo are exactly what the browser runs, so a push to `main` is a deploy.
- **Offline-first.** `sw.js` uses a network-first strategy: it fetches the newest copy when online and falls back to the cached copy at the gym. Bumping `VERSION` clears old caches.
- **Sync without losing data.** Every workout has an id and a last-edited time. Deletes are kept as timestamped "tombstones". `merge()` in `sync-merge.js` combines the phone and cloud copies, keeps the newest version of each workout, and only drops a workout if it was deleted after its last edit. So two devices can edit offline and still sync cleanly.
- **Notes parser.** `notes-import.js` is a forgiving text parser: regexes for dates (including Korean and Spanish), several set formats, cardio lines and exercise-name aliases. It guesses the day type from exercise names and infers missing years from the order of entries. Anything uncertain is shown as a question in an editable preview instead of being saved silently.
- **AI fallback (free, private, opt-in).** `ai-import.js` handles the lines the parser skips, like *"the most recent one is i did 8 reps of 65"*. A small language model **running on the device** (no server, no API key, no cost) rewrites each line into the parser's own format (`12.2 Glute bridge 8 (65)`), then the whole note is parsed again. The model never writes workouts directly, so the regular parser stays the single source of truth. Every number in the answer must appear in the original line, or the answer is thrown away (no made-up weights). Sets that came from the AI are flagged ⚠ in the preview until you confirm them. It uses Chrome's built-in Gemini Nano when available, otherwise downloads Qwen2.5-0.5B once (~480 MB, WebGPU: Safari on iOS 26+, Chrome, Edge). Unsupported browsers just see a message; the normal import never depends on it.
- **Private by design.** Each user's data is one row in Postgres. Row-level security means a user can only read and write their own row, so the public key in `config.js` is safe to ship.
- **Sensitive data stays on the phone.** Cycle and *About me* data use their own storage key. They are never sent to cloud sync and never written into backup files, and turning the feature off erases them.
- **Drawn in code.** Exercise animations in `guides.js` are stick figures posed with simple inverse kinematics and projected into 3D for front, side and back views. No image files.

## Decisions and tradeoffs

| Decision | Why | Tradeoff |
|---|---|---|
| **Plain JavaScript, no framework or build step** | The app is small, and I wanted to understand every line. A push to `main` is a deploy, with nothing to compile. | `app.js` is one large file. A framework would give components and state handling for free. |
| **Offline-first PWA** | Gyms often have bad signal. The service worker caches the app, so it opens and saves with no connection. | Updates need care: I bump a cache `VERSION`, and the worker fetches network-first so phones don't get stuck on old code. |
| **`localStorage` first, Supabase optional** | Works with no account. Cloud sync is only for people who want it on two devices. | `localStorage` has a size limit (about 5 MB) and can be cleared by the browser, so there's also a JSON backup file. |
| **Per-workout timestamps** | Each workout records when it was last edited, and sync keeps the newest copy of each one. Simple to reason about and to test. | Last edit wins per workout. If the same workout is edited on two phones while offline, the older edit is replaced, not combined set by set. |
| **Tombstones for deletes** | A delete is saved as "workout id + time deleted". Without it, the other device would sync the workout back. A workout edited *after* the delete wins, so nothing is lost by accident. | Tombstones are kept forever. They are tiny, but the list only grows. |
| **Cycle data stays on the phone** | Period and health data is sensitive. It's never sent to the cloud or written into backups, and turning the feature off erases it. | It doesn't follow you to a new phone. |
| **Free in-browser OCR, not a paid AI** | Reading a screenshot of period dates uses Tesseract.js on the phone. It's free and the picture is never uploaded. | It only reads clear, printed lists. An AI model would cope with messier images but costs money per use and sends data to a server. |
| **Rule-based Notes parser** | Regexes for my real note formats are free, instant, and work offline. Anything unsure becomes a question on the review screen. | New writing styles need new rules. |
| **Tests on the riskiest code** | The Notes parser and the sync merge are where bugs would lose data. They're pure functions in their own files, so Vitest can test them in Node, and GitHub Actions runs them on every push. | The screens themselves have no automated tests yet; I check them by hand. |

## Project files

| File | What it does |
|---|---|
| `index.html`, `style.css` | Page and styles (themes use CSS variables) |
| `app.js` | Screens, logging, progress, calendar, sync |
| `notes-import.js` | Notes text parser |
| `ai-import.js` | Optional on-device AI for lines the parser can't read |
| `sync-merge.js` | Merges phone and cloud data |
| `tests/`, `package.json` | Unit tests (not loaded by the app) |
| `guides.js`, `looks.js`, `coach.js` | Exercise animations, goal plans, Coach answers |
| `cycle.js` | Cycle phase info, tips and research sources |
| `fx.js` | Canvas effects for themes |
| `i18n.js`, `guides-i18n.js` | Korean and Spanish text |
| `sw.js`, `manifest.json`, `icons/` | Offline support and home-screen install |
| `config.js`, `supabase/setup.sql` | Optional cloud sync settings and database setup |

## Run it yourself

1. Fork this repo, then go to **Settings → Pages**, pick `main` and `/ (root)`, and save.
2. Open `https://<your-username>.github.io/liftlog/` on your phone.
3. Add it to your home screen: **iPhone (Safari):** Share → *Add to Home Screen*. **Android (Chrome):** ⋮ → *Install app*.

Cloud sync is optional. To turn it on, create a free Supabase project, run `supabase/setup.sql`, put the project URL and publishable key in `config.js`, and set Supabase's Site URL to your Pages link. Leave `config.js` empty to keep everything on the phone only.

## Tests

The riskiest parts have unit tests: the Notes parser (real note formats, messy text), the AI fallback's glue (with a fake model: rewrite, re-parse, made-up number guard, failures) and the sync merge (no duplicates, no lost sets, deletes). The app itself still has no build step; Node is only needed to run the tests.

```sh
npm install
npm test
```

## License

[MIT](LICENSE)
