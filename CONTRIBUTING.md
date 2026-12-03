# Contributing to Mama Minds

Developer setup and conventions. For what the app does and how mothers use it, see [README.md](README.md). For how to ship a change, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Stack

Vite + vanilla JS. No framework, no backend, no build-time test runner. `src/main.js` renders the whole app via template-literal HTML strings into `#root` and wires up `window.*` functions for inline `onclick`/`oninput` handlers.

## Setup

```bash
npm install
npm run dev       # local dev server with hot reload
```

## Project layout

- `src/main.js` — app state, rendering, screen logic (the bulk of the app)
- `src/data/questions.js` — EPDS questions and the pure scoring/safety functions (`calculateScore`, `getScoreCategory`, `isQ10Crisis`)
- `src/data/languages.js` — all UI strings, one object per language (12 total — see README)
- `src/data/resources.js` — Resources article content, including the crisis hotline numbers used by the Q10 safety panel
- `src/styles/main.css` — all styling, theme variables, background system
- `public/sw.js` — offline service worker (cache-first; **bump `CACHE_NAME` on every deploy** that touches `index.html`, `main.js`, `main.css`, or any precached asset — see the comment above it)
- `public/manifest.json` — PWA install metadata
- `scripts/check-scoring.mjs` — regression script for the scoring/safety logic (see below)

## State persistence

`state` in `main.js` is the single source of truth. `saveState()` only persists an explicit subset to `localStorage` — not everything on `state`. Some fields are intentionally **in-memory only** (e.g. `resultSaved`, which tracks whether the current assessment's score has already been written to history, so re-viewing or re-navigating to the result screen doesn't duplicate it). If you add a field to `state` that shouldn't survive a reload, don't add it to `saveState()`'s persisted object — leave a comment saying why, the way the existing ones do.

## The EPDS safety logic

Question 10 (self-harm ideation) is handled separately from the total score: any non-"Never" answer forces a "high concern" result and shows the crisis panel, regardless of the overall EPDS total. This logic lives in `isQ10Crisis()` in `src/data/questions.js` specifically so it has one pure, importable place to test from — don't inline it back into `main.js`.

Before changing anything in `questions.js` or the result-screen logic in `main.js`, run:

```bash
npm run check
```

This runs `scripts/check-scoring.mjs`, a plain Node script (no test framework) that checks score boundaries (0, 30, the 8/9 and 12/13 thresholds) and the Q10 safety flag across Never/Hardly ever/Sometimes/Yes-quite-often. It must pass before a change to scoring or safety logic ships. If you change the thresholds or the Q10 logic, update the checks in the same change.

## Adding or changing a translation key

Every string shown to users lives in `src/data/languages.js`, once per language (12 languages, each a top-level object keyed by language code). When adding a new UI string:

1. Add the key to every language block, not just English — a missing key in one language means that language silently renders blank text at that spot.
2. Keep key names in English, descriptive of the UI element, not the sentence.
3. New or changed crisis/safety-related wording needs native-speaker and clinical review before it ships — see "Crisis wording review status" below for which languages are still outstanding.

## Crisis wording review status

The Q10 crisis panel (`crisis_panel_title`, `crisis_panel_message`, `crisis_panel_sadag_desc`, `crisis_panel_emergency_label` in `src/data/languages.js`) was translated using the same process as every other UI string — not independently reviewed by a native speaker or a clinician for this specific, safety-critical wording. That review has not happened yet for any language. TODO, all 12:

- [ ] English (en)
- [ ] isiZulu (zu)
- [ ] isiXhosa (xh)
- [ ] Afrikaans (af)
- [ ] Sesotho (st)
- [ ] Setswana (tn)
- [ ] Sepedi / Northern Sotho (nso)
- [ ] Xitsonga (ts)
- [ ] Tshivenda (ve)
- [ ] siSwati (ss)
- [ ] isiNdebele (nr)
- [ ] Kiswahili (sw)

The three crisis numbers themselves (SADAG 0800 21 22 23, Lifeline South Africa 0861 322 322, Emergency 10177/10111) were carried over from the existing Helplines article in `src/data/resources.js`, not re-verified against a live official source with a URL and date in this pass — see the project owner for when/how they were originally sourced.

## Before shipping any change

- `npm run build` — must succeed with no errors
- `npm run check` — must pass
- If you touched `index.html`, `src/main.js`, `src/styles/main.css`, or any file listed in `public/sw.js`'s `ASSETS` array, bump `CACHE_NAME` in `public/sw.js`
- This project does not use git hooks or CI gating yet — these checks are manual, so run them yourself before asking for a deploy

## What not to touch without checking with the project owner first

- The "I'm still pregnant" onboarding option — a pending product decision
- The GoatCounter analytics snippet — it's a placeholder site code awaiting a real account
- Any PIN / quick-exit feature — not yet decided
