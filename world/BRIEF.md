# VIGIL — brief for the cathedral builders

You are building one part of **a single abandoned brutalist cathedral**, walkable in the browser, which must be **a masterpiece of mystery and shocking visual realism**. The owner will judge it against a reference demo (an abandoned swimming hall at golden hour, built by another AI) that he finds "far more spectacular" than our previous attempt. His words on what was wrong and what he wants:
- "All the details in the ground, shadows, etc are far superior [in the reference]." "The vegetation is far superior." "The background trees and area look very poor."
- "Narrow our focus on a master brutalist cathedral that is crumbling… with hidden passages underground and the ability to go up high as well and look around, spiral staircases, extreme attention to the realistic texture of the building itself, the decay, the mystery."
- "It should feel utterly mysterious and breathtaking for the visual realism." "Incredible details of statues, as if made by real masters of sculpture, but rupturing, broken, abandoned."
- "Look at the incredible detail" — of a reference close-up: a tiled floor in a blade of sun carrying **hundreds** of individually modelled shards, chips and flakes of every size from 2 mm grit to hand-sized pieces, swept into drifts and piles, with fine dirt fans, a discarded bottle, puddles mirroring a bright window and its glazing bars, and the crisp shadow of leaves lying over all of it.

**What made the reference convincing — match these qualities:**
1. **Ground truth.** The floor is where the eye lives. Every square metre near a walking route needs modelled debris with a believable *distribution*: dense against walls, in corners, under breaches and broken windows, around damaged things; swept clear along desire paths; piles with a size gradient (big pieces on top and at the edge, fines fanning out). Use `lib.dress.scatterDebris`/`rubblePile` at **much** higher counts than you think (thousands of pieces per bay is fine: each is a few triangles), plus your own small generators for what is specific to your place (fallen vault ribs, mosaic tesserae, lead cames and coloured glass from the windows, pigeon-nest sticks, candle stubs, pages, hymn-board tablets with invented glyphs).
2. **Specific, storied objects**, not generic clutter: every bay has a small scene that implies who was here (builders, worshippers, looters, squatters, something that came after). 10–40 objects each.
3. **Light designed first.** Low amber sun in hard blades through openings; deep cool shade elsewhere; bright things seen through dark frames. Decide where each blade lands (floor, a statue's shoulder, a stair) and put your best detail there. Wet floors and standing water where they will mirror a window.
4. **Real sculpture, ruined.** Use the scanned statues (`lib.models`): colossal versions scaled up 3–8× as well as life size; in niches, on plinths, toppled, split, headless, half-buried in rubble, wrapped in roots, hands lying apart from arms. Fracture them and leave the pieces and chips where they fell. Faces may be broken away, veiled with cloth (`dress.clothDrop`) or turned to the wall — it should feel deliberate and unexplained.
5. **Real plants** from the scanned set where they look good, the procedural ones (`lib.flora`) for ivy, roots and trees: growing where light and water are. Leaf shadows across sunlit floors are gold.
6. **Mystery.** An unknown order built this. Their signs are everywhere and consistent (invented glyphs only — see GLYPHS), counting something, pointing somewhere. Arrange things so the visitor keeps asking *why*: all statues face one way; one door bricked from the inside; a room swept perfectly clean; a stair that goes down further than it should; offerings that look recent. Do not explain anything.

**The building.** Monumental mid-century concrete cathedral: board-marked concrete piers and ribs of colossal scale, travertine and black-marble floors and linings, bronze fittings, deep coffered vaults, lattice windows of concrete and coloured glass. Austere, authoritarian, sublime. Abandoned for decades: vault bays fallen, floors heaved by roots, water in the low places, everything of value prised off. STRICT content rules: only invented glyphs and abstract geometry for signs and windows. No real letters, words or numerals; no real religious, political, national, occult or corporate symbols (no crosses, crucifixes, altars with recognisable liturgical objects, swastikas, fasces, eagles, pentagrams, hexagrams, crescents, runes, yin-yang…); nothing copied from the reference demo. It is a "cathedral" by architecture (nave, aisles, crossing, apse, crypt, towers), not by any real faith.

**The plan is `world/plan.js` — read every line; it says exactly which zone builds which wall, floor, pier and opening.** Stay on your side of the split planes. Where your geometry meets another zone's, build to the plane exactly (no gap, no overlap).

## Project and tools
- Project root: the current working directory (`vigil`). **Use `node` only** (no python, no clang, no git). Do not start servers: a static server for this project is the Browser launch configuration `vigil` on **http://localhost:4175** (if a page there does not load, call the Browser tool `preview_start` with name `vigil`).
- Read first: `world/kit.js` (the geometry Builder: all of it, ~270 lines), `world/plan.js` (the shared floor plan), `world/lib.js` (decal helpers + what `lib` holds), `world/defs.js` (materials `MAT`, layout `L`, sun), the header comments and exports of `world/flora.js` (vegetation) and `world/dressing.js` (cloth, debris, clutter), and `world/zones/nave.js` + `world/hall.js` + `world/props.js` as examples of the old style (useful for API usage only: the old temple they build is NOT part of this project), and **`world/models/README.md`** (the scanned-model library: statues, plants, rocks, found objects, and how to place, fracture and scatter them).
- **Files you may edit are listed in your own task. Do not edit anything else** (not kit.js, lib.js, plan.js, defs.js, index.js, decal-index.js, tools/*, src/*). If a shared file needs a change, work around it and say so in your final report.

### A zone module
```js
// world/zones/<name>.js
export const zone = { name: '<name>', bounds: [x0, y0, z0, x1, y1, z1], probe: [x, y, z], fog: 1 };
//   bounds: the interior volume (used for the reflection-probe box, fog and the shadow-map fit). probe: a point in open air near the middle, ~head-to-mid height.
//   fog: dustiness of the air, 1 indoors (default), about 0.3 outdoors.
export function build(b, lib) { /* geometry + walkable floors + places */ }
```
`lib` = `{ GROUP, FLAG, rng, V, MAT, MATS, DECAL, DECALS, L, P, SUN_DIR, decalX, decalZ, decalFloor, decalCard, flora, dress, models }` (`L` is the OLD temple layout: ignore it; `P` is the cathedral plan) (`flora` = world/flora.js, `dress` = world/dressing.js; both may be null only if broken — check and tell me).

### Geometry rules that the lighting depends on (important)
- Lighting is **baked**: a path tracer computes bounced light into a light-map atlas for every flat architectural quad (kit does this automatically for flat quads ≥ 0.3 m; small or curved things are lit per vertex). Direct sun comes from a shadow map at runtime. So:
  - **Enclose rooms completely**: solid walls, floor AND roof. Any gap leaks sun or sky into the bake. Build walls and slabs as closed boxes at least 0.4 m thick (`b.box`), never as single floating planes. Roof slabs need a top face.
  - Openings (doors, windows, roof holes) are how light gets in: place them deliberately. Light travels along about (-0.07, -0.28, +0.96): it comes in through **south-facing** (−z side) openings and roof breaches, heading north, descending at only 16° (a 1 m high opening edge throws its light 3.4 m into the room; a breach 25 m up lights the floor 85 m further north).
  - Don't hide big dark voids behind thin geometry; don't leave coplanar overlapping faces (z-fighting); don't interpenetrate large boxes in visible ways.
  - `b.lm(d)` sets light-map texels per metre (default 10). Use 16–24 where sun patches and contact shadows land on hero floors/walls near the walker, 10 elsewhere at eye level, 4–6 for high vaults, far or exterior faces. `b.flags(FLAG.VLIT)` forces per-vertex light (use for terrain and organic shapes, with `b.tess(maxEdge)` fine enough, e.g. 0.5–1 m).
- Materials: `b.mat(MAT.X)`; `b.tint(r,g,b)` multiplies (≈1 = neutral, range 0..2); `b.uvScale` etc. per kit. Available: CONCRETE_BOARD, CONCRETE_SMOOTH, CONCRETE_ROUGH, CONCRETE_SPALLED, FLOOR_STONE, BASIN_STONE, MARBLE_BLACK, MARBLE_VEINED, TRAVERTINE, TERRAZZO, TILE_GLAZED, TILE_FLOOR, MOSAIC, PLASTER_PEEL, BRICK, BRONZE, RUST_STEEL, IRON_PAINTED, WOOD, FABRIC, PAPER, PLASTIC, RUBBLE, GRAVEL, SOIL, PAVING_EXT, GROUND_EXT, MOSS, BARK, BLACK. Vary materials and tints between elements: no room should be one grey.
- The world shader already adds, on its own: large-scale tonal variation, rain streaks down walls, grime and green damp near the floor, dust on upward faces, wetness and puddles on floors (controlled by the vertex "wet" value if kit exposes it), close-up micro detail. You add the *modelled* detail: chamfers, joints, reveals, ledges, broken edges, exposed rebar, missing tiles, fallen chunks, pipes, brackets, fixings, cables, frames.
- Detail at every scale: silhouette (massing, big openings) → 1 m features (piers, niches, benches, doors, railings) → 10 cm detail (edges, steps, frames, brackets, debris) → decals (signs, stains, cracks, paint).
- Budget per zone after tessellation (the build prints counts; scanned models count): see your task.

### Walkable space
The walker uses what you register on the builder; it is not derived from the meshes:
- `b.floor(x0, z0, x1, z1, y, { surf })` flat patch; `b.ramp(x0, z0, x1, z1, ya, yb, axis, { surf })` sloped patch (stairs = a ramp, or one flat patch per tread ≤ 0.2 m rise). `surf`: 'stone' | 'water' | 'rubble' | 'gravel' | 'soil' | 'metal' (footstep sound).
- **Where there is no floor patch the walker cannot go** — so patches define the rooms. Keep patch edges ~0.05 m inside wall faces (the body radius is handled for you). Adjacent patches must touch or overlap or the walker can't cross. A patch more than 0.42 m above the feet is a ledge; a drop of more than 1.35 m is refused.
- `b.heights({ x0, z0, d, nx, nz, data, surf })` adds a height grid (rubble mounds, terrain) on top of a floor patch. `b.collide(x0, y0, z0, x1, y1, z1)` blocks a box (props, columns, railings); low boxes (≤ 0.42 m) can be stepped onto.
- `b.water(x0, z0, x1, z1, y, { kind: 'pool' | 'sheet' })` only if your task says you own a water body. `b.place(name, x, z, tx, ty, tz, y)` registers a start location (1–3 good ones per zone, named evocatively; `y` = a height just above the floor there if it is an upper level).
- Make it explorable: more than one route, things to walk around, behind and under; nooks worth finding.

### Vegetation and dressing libraries
- `lib.flora`: ivy on walls/columns/cascading through openings, trees, saplings, shrubs, grass, weeds, ferns, hanging roots, leaf litter, moss clumps. Real plants follow light and water: put them at openings, cracks, damp corners, roof breaches — not evenly.
- `lib.dress`: simulated cloth (`clothDrop` over objects, `clothHang` curtains/banners, `bedroll`, `bunting`, `tarpLeanTo`, sacks, pillows, rag piles, rope/cable), `scatterDebris`, `rubblePile` (returns `heightAt` for a walkable height grid), `fallenSlab`, `brokenColumnDrum`, `clutter(b, kind, opts)`, `campsite`, `shrineOfferings`, `workSite`. Read their doc comments for options. Compose small **stories** (a camp, an abandoned repair job, a looted store, an offering place), each with 10–40 objects.
- If a library call throws or looks wrong, work around it locally and tell me exactly what failed.

### Decals (signs, murals, inscriptions, stains)
- Existing page 0 names are in `DECAL_ATLAS` in world/defs.js (friezes, steles, diagrams, glyph1..16, stains, cracks, graffiti…); you can reuse them freely.
- Your own set: `world/decalsets/<set>.js` exports `items = [[name, w, h], ...]` and `paint(g, name, w, h)` (2D canvas context, origin top-left of the region, already clipped; draw on a transparent background). Total area of your set ≤ **5 megapixels**, no single item larger than 2048 px on a side; 1 px ≈ 1–3 mm on the wall. The module must import cleanly in Node (no DOM at module level).
- Place with `lib.decalX / decalZ / decalFloor / decalCard(b, kind, name, …)` (see lib.js). Kinds: `DECAL.PAINT` (rgb × alpha: paint, enamel signs, posters, paper, stains — it multiplies the lit surface, so the wall's light and grain show through: use for anything painted or stuck on), `DECAL.ENGRAVED` (only alpha matters: white = carved depth), `DECAL.BRONZE` (alpha = inlaid metal).
- The script: `import { GLYPHS } from '../../src/atlas.js'` → `GLYPHS.lexicon()` (56 glyphs), `GLYPHS.draw(g, G, x, y, size, strokeWidth, rot)`, `GLYPHS.make(rng)`, `GLYPHS.numeral(g, n, x, y, unit, angle)`, `GLYPHS.RNG(seed)`. Design signs that feel functional and consistent: wayfinding boards, rule tablets, hour/phase calendars, counting tables, door plates, tiled murals, enamel plaques, notices pasted over each other, later hand-painted marks by squatters (invented marks only). Give painted items wear: chips, fading, rust bleeding from fixings, torn paper.

### Build, look, iterate (do this many times — judge by eye)
```
node tools/build.mjs --zones=<your zone names> --quick --threads=4 --out=data/dev-<you>
```
(takes well under a minute; add other zone names to see through into neighbours if they exist yet). Then in the Browser pane: `tabs_create` your own tab, navigate to
`http://localhost:4175/?data=data/dev-<you>&play&q=balanced&tex=512` and wait ~12 s for loading. Useful page API (javascript_tool):
- `__hs.view(x, y, z, tx, ty, tz)` fixed camera at (x,y,z) looking at (tx,ty,tz); wait ~1 s then screenshot. `__hs.goto(i)` jumps to place i. `__hs.free()` returns to the walker.
- `__hs.walk([[x0,z0],[x1,z1],...], y)` test-walks straight legs and reports where it gets stuck — verify every doorway, stair and route.
- `__hs.pipe.opts.ev = 1` brightens the exposure to inspect dark corners (set back to 0). Check `read_console_messages` for errors.
- The pane may be hidden; screenshots still work. Reload the page after each build. Only use your own tab; close it when you finish.
Look critically at each screenshot against the reference qualities above: is it dense, varied, specific, weathered? Where do sun patches fall? Any light leaking under walls or through corners, any floating or intersecting objects, z-fighting, flat empty stretches, repetition? Fix and rebuild. Take views from standing eye height (y ≈ floor + 1.66) since that is how it will be seen, including the views in from each doorway.

### Final report (short)
Files touched; what the place contains (rooms, features, stories); the places you registered; triangle counts; anything you could not get right; any shared-file change you need; any library bug you hit.


### Working alongside others
Other builders are working on the other zones at the same time, each in their own files. Decal page layout is shared: if your decals suddenly show the wrong pictures, someone added items — just rebuild and reload. If a build fails inside a file that is not yours, build with only your own zone in `--zones=`. Never "fix" someone else's file. To see through into finished neighbours, add their names to `--zones=`.

### Extra rules for this project
- **No light leaks**: the owner complained twice about light leaking under walls and through columns. Every enclosing element is a closed solid ≥ 0.4 m thick; piers and walls run *into* floors and ceilings (overlap by 5 cm inside the other solid, never butt edge to edge); nothing lit sits behind a wall. After each build look along every wall base and pier for bright lines or patches that the sun could not reach, at `__hs.pipe.opts.ev = 1`.
- **Statues and plants are scans**: read `world/models/README.md`. Report any model that looks wrong rather than using it.
- **Relief, not flat planes**: no bare plane larger than about 3 × 3 m anywhere near a route. Recesses, ribs, board-mark courses, joints with depth, displaced and cracked slabs (use height grids so the walker feels them), missing panels with the void and the fixings modelled, spalled corners with rebar.
- Walkable routes must be testable: use `__hs.walk` on every stair, doorway and ramp you build and say in your report which routes pass.
- Register 3–5 evocatively named places (`b.place`), each a composed view: stand the visitor where the light is best.
- Take your screenshots at eye height (floor + 1.66 m) along the routes, and also looking straight down at the floor from 1.6 m in three different spots: that view must hold up.
