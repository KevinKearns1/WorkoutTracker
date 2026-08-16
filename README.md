# Ironlog

A workout tracker that installs on your iPhone home screen. Log sets, beat your
old numbers, watch the lines go up. Everything is stored on the phone — no
account, no server, nothing uploaded.

Plain HTML, CSS, and JavaScript. No build step, no dependencies, no Node.

---

## Run it

```bash
python tools/serve.py
```

That prints two addresses:

- `http://localhost:8000` — this computer, for poking at it
- `http://192.168.x.x:8000` — open this one on your iPhone

Both devices need to be on the same Wi-Fi.

## Put it on your phone

1. Open the LAN address in **Safari** (not Chrome — only Safari can install to
   the home screen on iOS).
2. Tap the **Share** button, then **Add to Home Screen**.
3. Launch it from the icon. No Safari chrome, own app switcher card, full screen.

The catch: your PC has to be running `serve.py` for the app to load. To make it
permanent, deploy it — see below.

## Make it permanent (2 minutes, free)

The whole app is static files, so any static host works. Two easy options:

**Netlify Drop** — go to [app.netlify.com/drop](https://app.netlify.com/drop) and
drag this folder onto the page. You get an HTTPS URL immediately.

**GitHub Pages** — push this folder to a repo, then Settings → Pages → deploy
from your default branch.

Either way you get HTTPS, which is what unlocks the offline service worker.
Install from that URL instead and the app works with no computer running and no
internet connection.

> On plain `http://` over your LAN, iOS refuses to register a service worker, so
> the app loads and saves data but won't work offline. That's an iOS rule, not a
> bug here.

---

## Using it

**Log a single exercise** — Today → Start Workout → *Just one exercise* → search
the library → pick it → fill in weight and reps.

**Log a saved routine** — Today → Start Workout → tap one of your workouts.
Every exercise is queued with empty sets ready to fill.

**Build a routine** — Workouts tab → New. Name it ("Push Day", "Workout 1"), add
exercises, set how many sets each. Or just train, then hit *Save this as a
template* on the finish screen — the workout you just did becomes the routine.

While logging, last session's numbers show above each exercise with a **Copy**
button, so a repeat workout is a few taps. Checking off a set starts the rest
timer automatically.

### What counts as a record

A set is flagged **PR** when it beats your best for that exercise — heaviest
weight, or best estimated 1RM (Epley: `weight × (1 + reps/30)`, which lets a
205×6 be compared against a 225×3). The first session of any new exercise sets
the baseline and never flags records, otherwise everything would be a PR forever.

### Progress tab

Weekly volume bars, estimated-1RM trend per lift, which muscles you actually hit
over the last 30 days, a 16-week training calendar, and lifetime totals.

---

## Your data

Stored in `localStorage` on the device. Nothing leaves the phone.

That also means **clearing Safari website data deletes your history.** Settings →
Back up / restore gives you the whole thing as text you can copy into a note or
email to yourself, and paste back to restore.

Switching between lb and kg converts everything you've already logged.

---

## Layout

```
index.html               app shell, iOS meta tags, tab bar
manifest.webmanifest     home-screen install metadata
sw.js                    offline cache (network first, cache as fallback)
css/style.css            the whole theme
js/store.js              state + localStorage + backup/restore
js/exercises.js          ~160 built-in exercises
js/stats.js              1RM estimates, PR detection, volume, streaks
js/charts.js             inline SVG line/bar/heatmap, hand-rolled
js/ui.js                 DOM builder, bottom sheets, toasts
js/timer.js              rest timer
js/main.js               hash router
js/views/                one file per screen
tools/make_icons.py      regenerates the PNG icons (stdlib only)
tools/serve.py           the dev server
```

Regenerate icons after changing the artwork:

```bash
python tools/make_icons.py
```

### If you change the code and the phone doesn't update

The service worker is network-first, so a reload picks up changes whenever the
phone can reach the server. If it's ever stuck on an old version, delete the
home-screen icon and re-add it.

---

## Later, if you want it in the App Store

This is a real web app, so it can be wrapped in a native shell with
[Capacitor](https://capacitorjs.com) without rewriting any of it. That needs a
Mac with Xcode and an Apple Developer account ($99/yr). Nothing here has to
change to make that possible — it's the same files inside a native container.
