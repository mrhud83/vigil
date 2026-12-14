# Sunwell

A hangar cut into desert rock, 120 m across, under a 52 m opening to the sky. A flyer with eight blade wings stands in
the pool of sunlight. Walk it in a browser.

## Run

    node tools/serve.mjs 8080        # then open http://localhost:8080

Any static file server works; there is no build step for the page. Needs WebGL 2.

Controls: WASD walk, mouse look, Shift sprint, C crouch, 1-4 composed views (2.39:1), 0 back to walking, V drone
(Space up, Q down), F flashlight, Esc pause. On a phone: left thumb moves, right thumb looks.

## Scale (metres)

People are 1.70-1.84 m. Opening 52 m across; hall 120 m across; ceiling 17 m at the lip rising to 20.4 m; rim of the
opening 6.8 m deep; landing disc 58 m across, raised three 0.15 m steps; flyer about 13.5 m long with 12 m blades;
cliff 75 m high beyond the rim. These were estimated from the reference stills by taking a standing figure as 1.75 m.

## How it is made

- `world/` - scripts that generate everything: `zones/hall.js` (structure), `exterior.js` (ground above, cliff),
  `thopter.js` (the flyer), `figures.js`, `dressing.js` (sand, stones, cargo, lamps), `defs.js` (materials, sun, sizes).
- `tools/build.mjs` - builds the mesh and path-traces the static light (sun + sky, 4 bounces) into a light-map atlas,
  per-vertex light and a probe volume. `node tools/build.mjs` writes `data/`; `--quick --out=data/dev` is a preview.
- `src/` - the frame: baked light + real-time sun with soft shadows, contact shadows, ambient occlusion, dust haze
  marched through the shadow map, drifting motes, temporal anti-aliasing, bloom, auto exposure, film curve and grade.
- `tex/` - photographed surfaces (Poly Haven, CC0), see `tex/SOURCES.md`.
- `vendor/` - three.js r170 (MIT), used for the WebGL plumbing.
