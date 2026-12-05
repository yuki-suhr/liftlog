# LiftLog

A very simple gym tracker for your phone.

| What you log | Where |
|---|---|
| Upper body, lower body or core day | Big buttons on the home screen |
| Date | Top of each workout (today by default) |
| Cardio warm-up (e.g. Stairmaster, minutes) | "+ Add cardio warm-up" |
| Exercise | "Add exercise" box (starts with 3 sets) |
| Reps and weight for each set (lb or kg) | Rows under each exercise |

**Same routine each time:** a new upper or leg day starts with the exercises from your last one, in the same order, with last time's numbers filled in. Delete (×), move (↑ ↓) or add exercises any time.

**How to do each exercise:** in **Goals**, every suggested exercise has a small animation. Tap **More info** for setup, foot position, what you should feel, tips and common mistakes.

**Helps avoid injury:** each exercise shows what you lifted last time, and warns you if you jump more than 10% heavier.

Your data is saved on your phone only. Use **Save backup** now and then.

## Open it on your phone

1. On GitHub, open this repo → **Settings** → **Pages**.
2. Under **Branch**, pick `main` and `/ (root)`, then **Save**.
3. Wait 1–2 minutes. Your link is `https://yukisuhr-bit.github.io/liftlog/`.
4. Open that link on your phone.
5. Add it to your home screen:
   - **iPhone (Safari):** Share button → **Add to Home Screen**.
   - **Android (Chrome):** ⋮ menu → **Add to Home screen** (or **Install app**).

## Files

| File | What it does |
|---|---|
| `index.html` | The page |
| `style.css` | How it looks |
| `app.js` | How it works |
| `guides.js` | Exercise animations and form tips |
| `manifest.json`, `sw.js`, `icons/` | Let it install on your home screen and open without internet |
