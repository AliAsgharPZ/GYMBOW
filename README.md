# GYMBOW v0.1.0

**Train with intention. Move with precision.**

GYMBOW is a local-first athlete workspace for body exploration, manual movement editing, training, nutrition, recovery and progress tracking.

## Included in v0.1.0

- **Body Studio** — offline, locally bundled male and female 3D body models; five selectable body-build profiles per presentation; orbit, zoom and height scaling; individual skeletal-bone rotation controls; anatomical atlas with selectable structures and system layers.
- **Movement Lab** — manual pose editor with draggable landmarks, joint-angle geometry, named keyframes and JSON export. Camera access, video upload and automatic pose detection are intentionally excluded.
- **Training** — editable workout plans, exercise lists, session timer and completion logging.
- **Nutrition** — portion-scaled calorie and macronutrient diary with editable targets.
- **Recovery** — manual sleep sessions, hydration and recovery checklist.
- **Progress** — body metrics and training summaries.

## Run locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

Android:

```bash
npm run android:sync
npm run android:open
```

## Offline behavior

3D body and anatomy assets are copied into the production bundle at build time and loaded from the app's local `/models` directory. No runtime model CDN is required. User-entered profile, training, nutrition and recovery data are stored locally in the current browser/app installation. First-time dependency installation and building require network access.

## Accuracy and scope

BMI is a screening calculation, not a body-fat estimate. For users under 20, interpretation requires age- and sex-specific growth references; adult BMI categories are not shown for minors. Body-build selection is self-reported and does not infer composition from weight. Movement Lab angles are 2D geometry only. Anatomy visuals are educational, not diagnostic. Food values are estimates and should be checked against package labels or verified data.

Cloud sync, accounts, wearable imports, barcode scanning, validated coaching and inverse-kinematics/collision solving are not included in this release.

## Stack

React 18 · TypeScript · Vite · Three.js · React Three Fiber · Capacitor · local-first browser persistence.

## Licensing and attribution

GYMBOW currently declares no project licence (no `LICENSE` file;
`package.json` is `"private": true`), so its own code and assets are
not licensed for reuse until the owner adds one. Third-party
material and required attribution are recorded in
[NOTICE.md](NOTICE.md). In particular, the anatomy models
(`anatomy-male.glb`, `anatomy-female.glb`) are CC BY 4.0, are not
committed to this repo, and are copied unmodified at build time
from the `open-anatomy-3d` package by
`scripts/copy-anatomy-assets.mjs`; builds that ship them must keep
the credit in NOTICE.md (also shown in Body Studio).
