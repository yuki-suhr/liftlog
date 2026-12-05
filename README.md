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

Your data is always saved on your phone. Turn on **Cloud saving** (bottom of the home screen) to also keep it in your own account and use it on any phone. **Save backup** still works too.

## Cloud saving (optional, free)

Uses [Supabase](https://supabase.com). Setup is in `supabase/setup.sql`, and the project URL and publishable key go in `config.js`. Both are safe to be public: row-level security means each person can only read and write their own data. Sign-in is email + password (the first time, you confirm your email with a link). In Supabase, Auth → URL Configuration → Site URL must be `https://yukisuhr-bit.github.io/liftlog/`.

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
| `config.js` | Cloud saving settings (empty = off) |
| `supabase/setup.sql` | One-time cloud database setup |
| `guides.js` | Exercise animations and form tips |
| `manifest.json`, `sw.js`, `icons/` | Let it install on your home screen and open without internet |
