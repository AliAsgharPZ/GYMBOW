# Third-party notices

GYMBOW itself currently declares **no project licence**: there is no
`LICENSE` file and `package.json` has `"private": true` with no
`license` field. Until the owner chooses and adds a licence, the
project's own code and assets are not licensed for reuse. This file
only records third-party material GYMBOW uses and the attribution it
requires; it does not grant any rights in GYMBOW itself.

## Anatomy models (CC BY 4.0 — attribution required)

The anatomy atlas models `anatomy-male.glb` and `anatomy-female.glb`
are **not committed to this repository**. At build time
`scripts/copy-anatomy-assets.mjs` copies them unmodified from the
installed `open-anatomy-3d` npm package
(`node_modules/open-anatomy-3d/models/`) into `public/models/`, so
they ship inside the production bundle / Android app but stay out of
git (about 7.3 MB + 7.8 MB). Anyone redistributing a build that
contains them must keep this credit:

> Anatomy: BodyParts3D © The Database Center for Life Science (CC BY 4.0);
> female organs: Human Reference Atlas 3D Reference Organs, HuBMAP (CC BY 4.0);
> female body: MakeHuman (CC0). Modified by open-anatomy-3d
> (https://github.com/MervinR07/open-anatomy-3d), CC BY 4.0.

Licence: Creative Commons Attribution 4.0 International —
https://creativecommons.org/licenses/by/4.0/

Upstream sources, per `open-anatomy-3d`'s `ATTRIBUTION.md` and
`LICENSE-MODELS.md`:

- **BodyParts3D 4.0** (both models) — © The Database Center for Life
  Science (DBCLS), CC BY 4.0.
  https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/
- **Human Reference Atlas, 3D Reference Organ Set, united female
  v1.10** (female organs) — HuBMAP / Indiana University, CC BY 4.0.
  https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.10/
- **MakeHuman** (female skin surface) — CC0 1.0, no attribution
  required, credited for transparency.
  https://github.com/makehumancommunity/makehuman

GYMBOW makes no changes to these model files; it only copies them
into the bundle. The same credit is shown in the app's Body Studio.

The `open-anatomy-3d` and `open-anatomy-3d-react` **code** is MIT
(© 2026 MervinR07); only the models and structure catalog are
CC BY 4.0.

## Body models in `public/models/` (provenance not yet recorded)

The ten committed body models (`gymbow-{male,female}-{slim,average,
athletic,muscular,large}.glb`, about 3.7–4.4 MB each) were generated
from the parameters in `scripts/body-model-params/` (MakeHuman-style
rig and outfit names such as `male_casualsuit01` /
`female_sportsuit01`). The generation tool, asset sources (base
mesh, outfits, textures) and their licences are **not recorded in
this repository yet**. The owner needs to confirm the source and
licence of these assets before any redistribution; do not assume
they are covered by the anatomy models' CC BY 4.0 terms above.

## Direct dependencies

Versions and licences as resolved in `package-lock.json`:

| Package | Version | Licence |
| --- | --- | --- |
| @capacitor/core | 8.7.2 | MIT |
| @capacitor/android | 8.7.2 | MIT |
| @react-three/drei | 9.122.0 | MIT |
| @react-three/fiber | 8.18.0 | MIT |
| open-anatomy-3d-react | 0.1.1 | MIT |
| open-anatomy-3d | 0.1.0 | MIT (code) AND CC-BY-4.0 (models) |
| lucide-react | 0.468.0 | ISC |
| react | 18.3.1 | MIT |
| react-dom | 18.3.1 | MIT |
| three | 0.181.2 | MIT |
| @capacitor/cli (dev) | 8.7.2 | MIT |
| @types/react (dev) | 18.3.33 | MIT |
| @types/react-dom (dev) | 18.3.7 | MIT |
| @types/three (dev) | 0.181.0 | MIT |
| @vitejs/plugin-react (dev) | 4.7.0 | MIT |
| typescript (dev) | 5.6.3 | Apache-2.0 |
| vite (dev) | 6.4.6 | MIT |

Transitive dependencies in `package-lock.json` (284 packages total)
are permissive: MIT (241), ISC (17), Apache-2.0 (9), BlueOak-1.0.0
(8), BSD-3-Clause (3), Unlicense (2), 0BSD (1), plus
`caniuse-lite` data under CC-BY-4.0 (build-time only) and
`open-anatomy-3d` as above. Each package's own licence text ships
inside `node_modules/<package>/` after `npm install` and must be
kept with any redistribution of bundled code.
