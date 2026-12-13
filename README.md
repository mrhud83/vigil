# Vigil — Cathedral of the Unspoken Hour

A first-person walk through one abandoned brutalist cathedral in low evening sun. Runs in the browser (WebGL 2), no build step.

One building, explored in depth rather than breadth: the nave with its fallen vault and flooded floor, the crossing under the lantern,
a veiled colossus who faces away from everyone who enters, galleries and roof walks, two towers, and a crypt reached by a rubble fall,
a transept stair and a hidden spiral under the apse. Nothing is explained.

## Places

Porch and portal · nave, the fall and the flood · west-aisle cells · restorers' bay · east tower stair · galleries of the watchers ·
clerestory breach and roof walk · plank bridge over the fallen bay · the silent disc · tower top · lantern crossing · hall of the fallen
congregation · the dismantled instrument · choir pool and ambulatory · crypt spine and cells · black water · reserve of sheeted statues ·
sunken garden · the round chamber and its sphere.

## Controls

WASD run · Shift sprint · Alt walk · mouse or arrows look · C crouch · F flashlight · G toggle bounced light · Esc camera & light panel.
On touch screens a dial walks and a drag looks.

## Run and build

`node tools/serve.mjs` then open http://localhost:4175/ .
Rebuild the world (geometry + path-traced light): `node --max-old-space-size=28000 tools/build.mjs --zones=nave,heights,choir,crypt`
(add `--quick` for a preview bake).

## Credits

Original design, code, glyphs and layout. Photographed material layers, scanned sculpture, plants, rocks, objects and the park
panorama outside the windows are CC0 / public-domain assets from Poly Haven and Smithsonian Open Access; the full list with
authors and links is in [world/models/SOURCES.md](world/models/SOURCES.md). Panorama: "Sunny Vondelpark", Poly Haven (CC0).
The engine began in the companion project Hollow Sun.

## How the picture is made

| Technique | Implementation |
|---|---|
| Multi-bounce diffuse GI | Pre-baked by a path tracer (`tools/bake.mjs`, JS + worker threads) |
| Indirect surface lighting | Irradiance light-map atlas (RGB9E5) + dominant direction, one chart per wall/floor quad; per-vertex light for small props and plants |
| Volumetric light probes | Pre-baked 3D grid, sampled by the fog and the water |
| Direct sunlight | Real-time, GGX specular + Lambert |
| Soft shadows | One cached shadow map (up to 8192), PCSS filtering, plus screen-space contact shadows |
| Ambient occlusion | Screen-space, half resolution |
| Light shafts | Ray-marched through the shadow map at half resolution |
| Reflections | Planar (the floor you stand on and the nearest pool) + one box-projected cube probe per room |
| Water | Analytic pools and flooded floors: refraction, absorption, Fresnel, caustics, ring wakes from every footstep |
| Stability | Temporal accumulation with depth reprojection and neighbourhood clamping |
| Camera | Auto exposure, bloom, ten-blade sun flare with ghosts, film curve with a cool toe, lens distortion, fringe, grain |
| HDR displays | WebGPU overlay canvas in extended-range mode when the screen supports it (`?hdr=1` to force) |
| Materials | 30 procedural PBR layers rendered into texture arrays at load (`src/materials.js`) |
| Symbols, stains, foliage | Canvas-2D atlases painted at load (`src/atlas.js`, `src/cutouts.js`, `world/decalsets/`) |
| Cloth | Position-based solver run at build time (`world/dressing.js`) |
| Walking | 120 Hz fixed-step walker with stride-locked gait (`src/player.js`) |
| Sound | Synthesized with Web Audio (`src/audio.js`) |

three.js is used only as infrastructure (buffers, render targets, matrices).

## Rebuild the world

```bash
npm install
node tools/build.mjs
node tools/serve.mjs
```

Each place is a module in `world/zones/`. `node tools/build.mjs --zones=garden --quick --out=data/dev` builds one place with a fast preview bake; open it with `?data=data/dev`.

## The technique as a reusable skill

`skill/premium-webgl-environments/SKILL.md` writes down the recipe, the numbers that mattered and the working method, in the format Claude Code loads as a skill. To install it for your own sessions, copy that folder into `~/.claude/skills/`.

Inspired by Thomas Ricouard's "Afterlight" demo; this is an original scene and codebase.

## Surface scans

Fifteen hero surfaces (board-formed and chipped concrete, stone tiles, rubble, rust, planks, grass, bark, peeling paint, brick, gravel, mud, painted iron) use photo-scanned texture sets from [Poly Haven](https://polyhaven.com), released under CC0. They live in `tex/` at 1K and are colour-matched at load to each layer's baked albedo, so the art direction and the baked light stay as authored. The remaining layers are generated in the browser. Add `?photo=0` to compare with the fully procedural surfaces.

## Phones and Safari

Touch devices get a lighter tier automatically (`?mobile` forces it): half-size sign pages, 512 px surfaces, no HDR overlay, a walking dial in the lower left and drag-to-look everywhere else. The world data is streamed in parts straight into one buffer, and the sign pages are uploaded one at a time, which keeps peak memory several hundred megabytes lower than before. `?dbg` on localhost reports loading progress and errors to `tools/logserve.mjs`.
