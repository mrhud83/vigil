# Saltlight

A small boat, a black cat, a drowned sandstone city. Steer; the wind does the rest.

Run: `npm install`, `node tools/bundle.mjs`, `node tools/serve.mjs 4180 .`, open http://localhost:4180/.

Controls: A/D or arrows steer, W scull, S back water, C or 1/2/3 view (on board, astern, astern and above), drag to look, Space lowers/raises the sail, M sound, H hides the markers.

Rebuild everything from scripts: `tools/fetch.mjs` (Poly Haven CC0 sources into `raw/`), `tools/prep-tex.mjs`, `tools/prep-models.mjs`, `tools/build-pieces.mjs` (carved facade kit from `world/bays.js`), `tools/bake-probes.mjs 384` (path-traced light volume). The city plan is `world/layout.js`. Licences: `LICENSES.md`.
