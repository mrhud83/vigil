# Nibbio: team contract

Original browser flight experience: ride Leonardo da Vinci's ornithopter over Florence (c.1505). FLORENCE FIRST: nothing else is built until
it passes review. Then Rome as it stood about 1513, then Capri. GoPro view and chase view. Everything lives in `/home/user/vigil/nibbio/`. No build step for the page.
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
| capri (LATER) | 40.5507 | 14.2430 (Piazzetta) | whole island 14.19-14.27, 40.53-40.565 | today |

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
Chosen from `navigator.connection`, a timed download and a GPU probe; the visitor can override.
Target on an M1 Max at 2560x1440 high: 60 fps. Draw calls < 600, triangles < 4 M per frame.

## Imports
Pages use an import map: `"three": "./vendor/three.module.js"`, `"three/addons/": "./vendor/addons/"`. More addons may be copied from `/home/user/three-src/jsm`.
Serve with `node tools/serve.mjs <port>` (each role picks its own port: render 8101, machine 8102, flight 8103, geo 8104, surface 8105, florence 8106, rome 8107, capri 8108).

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
