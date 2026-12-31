# Nibbio: team contract

Original browser flight experience: ride Leonardo da Vinci's ornithopter over Florence (c.1505). FLORENCE FIRST: nothing else is built until
it passes review. Then Rome as it stood about 1513, then Venice as it stood in 1500. GoPro view and chase view. Everything lives in `/home/user/vigil/nibbio/`. No build step for the page.
three.js (vendor/, r188) with WebGLRenderer on WebGL 2. ES modules, plain JS. Must also run on phones.

## Ground rules
- Read `/home/user/vigil/sunwell/skill/premium-webgl-environments/references/learnings.md` and the relevant parts of
  `field-guide.md` beside it BEFORE you start. The owner has rejected: visible tiling, low-poly flat quads, procedural-only
  surfaces, noise-tile grain, fake-looking rock. Photographed CC0 material on every surface.
- The bar: a frame that a stranger takes for a photograph at flying height. Judge your own frames against reference photos.
- Metres. World axes per city: x = east, y = up, z = SOUTH (north is -z). Origin = city origin below, y = 0 at sea level.
- You own only the files listed for your role. Never edit another role's file; if you need a change, say so in your final report.
  Do NOT git commit, push, or touch branches. The orchestrator does that.
- Everything original or CC0/CC-BY/ODbL/public domain, recorded in `docs/SOURCES.md` (append your own section, `## <role>`).
  NEVER use the Sketchfab or TurboSquid models: the owner's renders are visual references only, not geometry or texture sources.
- Python that reads downloads runs with `python3 -I`. Raw downloads go in `/home/user/data/<role>/`, never in the repo.
- Repo budget for the whole project: 250 MB. Prefer KTX2/WebP/AVIF-size textures (WebP is fine) and quantised binary geometry.
- 4 CPU cores are shared by 8 people. Use at most 1 worker process for long jobs, `nice` heavy ones.
- No GPU here: Playwright's Chromium renders with SwiftShader (seconds per frame). Use small frames (960x540), advance several
  steps before capture, read the canvas. Use `tools/shoot.mjs` or your own test page `dev-<role>.html`.
- Shaders must compile on real GPUs too: highp, no undefined smoothstep(edge0>edge1), no implicit int/float mix, <=16 samplers.
- Honest reports: say what you measured, what you saw in frames, what is estimated, what is missing.

## City origins (WGS84)
| id | lat | lon | core area (lon/lat box) | setting |
|---|---|---|---|---|
| florence | 43.7731 | 11.2560 (Duomo) | 11.235-11.275, 43.757-43.785 | c.1505 |
| rome (LATER) | 41.8986 | 12.4769 (Pantheon) | 12.445-12.500, 41.882-41.912 | c.1513 |
| venice (LATER, replaces Capri) | 45.4341 | 12.3388 (San Marco) | 12.315-12.365, 45.425-45.448 | 1500, after Jacopo de' Barbari's aerial view |

Projection: local equirectangular on the WGS84 ellipsoid at the origin (`tools/geo/proj.py`, `src/world/proj.js`, identical maths):
x = (lon-lon0)*cos(lat0)*N, z = -(lat-lat0)*M, with N, M the prime-vertical and meridional radii at lat0, angles in radians.

## Data available
- Overture Maps release 2026-12-16.0 on `s3://overturemaps-us-west-2` (region us-west-2, anonymous, use pyarrow.dataset with a bbox
  filter; it works, ~30 s per query): buildings, building_part, transportation, base (water, land_use, land_cover, infrastructure).
- Copernicus GLO-30 DEM on `https://copernicus-dem-30m.s3.amazonaws.com/`, terrarium tiles on `https://elevation-tiles-prod.s3.amazonaws.com/`,
  Sentinel-2 COGs on `https://sentinel-cogs.s3.us-west-2.amazonaws.com/`.
- `https://gn.mase.gov.it` answers (Italian national geoportal, LiDAR CC BY). `sit.cittametropolitana.na.it` serves an incomplete
  certificate chain. www502.regione.toscana.it and overpass-api.de reset connections. Never disable TLS checks.
- Reference photos: `commons.wikimedia.org` web pages and `upload.wikimedia.org` files work, the API rate-limits. Go slowly
  (1 request per 2 s, User-Agent `FlightSimResearch/1.0`, no personal details). Keep them out of the repo; record any that become textures.
- CC0 scans: `api.polyhaven.com`, `dl.polyhaven.org`, `ambientcg.com`.
- Machine references: `/home/user/data/refs/machine/` (barn-machine.png, flying-machine-barn.jpg, renders from the owner's portfolio).

## Modules and interfaces (all exports named)
```
src/render/engine.js   createEngine({canvas, quality}) -> { renderer, scene, camera, setQuality(q), setLens(mode), render(dt), resize(),
                         addShadowCaster..., uniforms }            // owns frame graph: CSM sun shadows, HDR, aerial haze, clouds, TAA/SMAA, bloom, exposure, grade
src/render/sky.js      createSky({lat, lon}) -> { setTime(id|hours), sunDir, sunColor, skySH, moon..., uniforms }   // ids: dawn morning midday golden dusk night
src/render/common.glsl.js   shared chunks: `litSurface(...)`: every opaque material calls it for sun+shadow+sky+bounce+haze, so all roles match
src/world/world.js     createWorld({engine, sky, city, quality, onProgress}) -> { ready, group, update(camera, dt), heightAt(x,z), surfaceAt(x,z), hit(p,r), spawn, windField(x,y,z,t) }
src/world/<city>/index.js   landmarks: build(ctx) -> { group, replaces:[overture ids or polygons to drop], colliders, update?(dt) }
src/world/materials.js createCityMaterials({engine, quality}) -> { roof, wall, stone, ground, water, foliage, rock ... }
src/craft/machine.js   createMachine({engine, quality}) -> { group, setPose(craftState), update(dt), sockets:{gopro, chase} }
src/craft/rig.js       geometry stations shared by craft and flight: spar stations, rib lines, cloth grids, hinge axes, masses (JSON-like constants)
src/flight/flight.js   createFlight({rig, heightAt, windField, hit}) -> { state, step(dt, input), reset(spawn) }
src/flight/cloth.js    createCloth({rig}) -> { positions, normals, step(dt, load) }
src/flight/cameras.js  createCameras({engine, machine, flight}) -> { setView('gopro'|'chase'), update(dt, look) }
src/ui/*, src/audio/*, src/main.js, index.html: orchestrator
```
### craftState (flight -> machine, per frame)
```
pos Vector3, quat Quaternion (body: +x right wing, +y up, -z forward), vel, omega, airspeed, alpha, beta, throttle/flap 0..1,
strokePhase, wing:{L,R}: { flapAngle, sweep, stations[N=9]: {bend (m, vertical deflection), twist (rad), load (N/m)} },
cloth:{L,R,tail}: Float32Array positions in body space + normals, tail:{pitch,yaw}, pilot:{lateral -1..1, fore -1..1, legPhase, headYaw, headPitch}, ropes tension 0..1, stall 0..1, dust/gust values
```
`src/craft/rig.js` is written FIRST by the machine builder (within the first minutes) and is the single source for dimensions.

## Quality levels
| id | target | texture size | city data | effects |
|---|---|---|---|---|
| low | phones, slow connections, <=15 MB first load | 512 | near LOD 250 m | 1 shadow cascade, no volumetric clouds |
| medium | <=40 MB | 1K | | 2 cascades |
| high | <=110 MB | 2K | | 3 cascades, clouds, TAA |
| ultra | <=200 MB | 2-4K | | 4 cascades, all |
| cine | recording only, not offered to visitors | up to 8K | full near model | see Cinema mode |
Chosen from `navigator.connection`, a timed download and a GPU probe; the visitor can override.
Target on an M1 Max at 2560x1440 high: 60 fps. Draw calls < 600, triangles < 4 M per frame.

## Imports
Pages use an import map: `"three": "./vendor/three.module.js"`, `"three/addons/": "./vendor/addons/"`. More addons may be copied from `/home/user/three-src/jsm`.
Serve with `node tools/serve.mjs <port>` (each role picks its own port: render 8101, machine 8102, flight 8103, geo 8104, surface 8105, florence 8106, rome 8107, venice 8108).

## Landmark assets
Landmarks are generated by scripts (Python with bpy/numpy, or Node) in `tools/<city>/`, written as GLB to `data/<city>/landmarks/<name>.glb`
in city metres around a local origin, with `extras: {origin:[x,y,z], replaces:[overture ids], lod:n}`. At least 2 LODs (near, far under 15 % of near).
UV0 is in METRES (real scale) so tiling photos stay true to size; vertex colour RGB = tint around 1 (stored /2), A = baked ambient occlusion.
Material names must come from this list (surface artist supplies them; add new ones only by asking in your report):
`roof_coppo, roof_embrice, roof_lead, roof_pantile_new, wall_plaster_ochre, wall_plaster_cream, wall_plaster_rose, wall_plaster_white, wall_plaster_grey,
stone_pietraforte, stone_serena, stone_travertine, stone_travertine_ruin, stone_tufa, stone_rubble, brick_roman, brick_medieval, marble_white, marble_green,
marble_pink, marble_aged, concrete_roman, wood_dark, wood_shutter_green, wood_shutter_brown, iron, bronze_verdigris, gold, glass_window, glass_dark,
paving_flag, paving_sampietrini, paving_brick, gravel, earth, grass, limestone_cliff, limestone_wet, sand, water, majolica, rope, cloth_awning, foliage_*`
Windows, doors, cornices, arches, columns, statues on skylines: real recessed geometry on landmarks, never a flat painted card.

## Ordinary buildings
Generated by the geo role from footprints: `data/<city>/tiles/*.bin`, streamed, with real roof shapes (hips, gables, lean-tos, altane), eaves
overhang, chimneys, recessed windows with shutters as instanced parts near and a matching baked look far away.

## Owner's priorities (31 Dec 2026)
1. Cinematic realism of the buildings and of the place as a whole is the main goal. Estimated building heights are fine.
2. The terrain must be accurate: hills, river course and banks, checked against known spot heights, with modern cuts and terraces taken out.
3. The same world must also serve recorded film shots for the owner's portfolio, not only live flight.

## Cinema mode (offline recording, not live)
Quality id `cine`: no frame-rate target. Rendered frame by frame in GPU Chrome on an M1 Max. Masters 3840x2024 (wide) and 1440x3072 (phone, held upright), 24 fps.
Budget guide: up to 2 s per output sub-frame, 30 M triangles, 3000 draw calls, about 12 GB of GPU memory. Extra files go in `cine/` subfolders, are loaded only for `cine`, and never count in the visitor's download.
- **Exact clock.** Nothing reads `performance.now()`, `Date.now()` or `Math.random()` for anything visible. All motion comes from the `dt`/`t` passed in; random numbers come from a seeded generator. Same shot, same frames, every time.
- **Sub-frames.** Motion blur is made by averaging 8 to 32 sub-frames over a 180 degree shutter. Every module must take steps as small as 1/768 s and stay stable. Temporal effects (TAA, exposure, cloud history) must accept `engine.resetHistory()` and `engine.jitter = false | [x, y]`.
- **Engine additions** (rendering lead): `engine.setSize(w, h, 1)` independent of the window; `engine.setFilm({ focalMm, sensorMm: 36, fstop, focusM, exposureEV, lens: 'spherical'|'anamorphic'|'gopro', grain: 0, flat: bool })`; real depth of field from f-stop and focus distance with clean edges around ropes and cloth; `flat: true` turns off bloom, vignette, grain and grade and writes a log-like image, so the grade can be done afterwards; `engine.readFrame()` returns 16-bit data for a PNG. Shadow maps, cloud steps and view distance go to their highest.
- **Level of detail** (city, surfaces, landmarks): `world.setCine({ hero: [[x, z, r]...] })` forces the full near model inside those circles at any distance, stops all pop-in and fading, and waits: `await world.settled()` resolves when everything in view is loaded.
- **Close range** (city, surfaces, landmarks, machine): hero zones must hold up with the camera 3 m from a wall or a roof on a 24 mm lens: real relief at eaves, tiles, shutters, door frames, quoins, iron rings and paving, no flat photo sheets edge-on. Hero zones for Florence: Piazza del Duomo, Piazza della Signoria, Ponte Vecchio with both banks, Santa Croce, the rooftops between them, and the south hill at San Miniato with the view over the city.
- **Flight playback** (flight): `flight.record()` and `flight.play(take, t)`: a flown path can be saved as JSON and replayed exactly, with cloth and bending recomputed or stored, at any time step, so one take can be filmed from many cameras.
- **Life** (all): smoke, birds, water, cloth, trees and washing move from the same clock and can be started from any `t`.
- Orchestrator owns `cine.html`, `src/cine/*`, `tools/cine/*`: shot list, camera splines with handheld weight, the recorder and the grade.

## History and light (binding)
`docs/HISTORY.md` fixes the moment (14 April 1505 Julian = 24 April in today's calendar), what stood, what must not appear, everyday detail, and the eight points on Tuscan light. Reviewer 1 scores against it.
`createSky` default date for Florence: { y: 1505, m: 4, d: 24 } in today's calendar, local solar time (no summer time). `world.spawn` for Florence: gliding off Monte Ceceri toward the dome.
Shared close-range geometry comes from the surface artist only: `src/world/materials/rooftiles.js` buildRoofTiles() and `kit.js` buildFacade(); the city engineer supplies roof planes and wall rows and does not model tiles or shutters.
`common.glsl.js` Surface gets `float sunVis` (default 1.0), multiplied into direct sun only.
Wikimedia is rate limiting our shared address: one request at a time, at least 5 s apart, wait 10 minutes after a 429, and keep every downloaded reference in /home/user/data/refs/ for the others.

## Size of the project folder
Raised to 400 MB in total because of the film-only files; everything outside `cine/` stays within 250 MB. The orchestrator commits large binaries only when they are final, since every version stays in git history.

## Reference photographs
The orchestrator runs one slow download into `/home/user/data/refs/florence/` with `index.json` (page and date of each). Nobody else requests Wikimedia while it runs. References are for looking and comparing only and are never shipped.
