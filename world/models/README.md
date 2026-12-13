# Scanned models — `lib.models`

Photo-scanned sculpture, plants, rocks, wood and found objects (CC0, see `SOURCES.md`), reprocessed for the engine.

* `world/models/<id>.bin` — mesh (VMDL v1: quantised positions / normals / UVs, u16 or u32 indices, triangles grouped by
  material slot). `world/models/index.json` — per id: `kind`, `desc`, `size` [x, y, z] m, `bounds`, `tris`, `verts`,
  `alpha`, `uvRepeat`, `slots` (texture folder, size, mean linear albedo), `front` (`+z`), source / licence / author.
* `tex/models/<asset>/m<k>/` — `d.jpg` albedo (sRGB), `n.jpg` normal (OpenGL, green already flipped for the engine's
  derivative TBN), `arm.jpg` (R AO, G roughness, B metal), `a.png` alpha (plants).
* Frame: metres, +y up, the model stands on y = 0 with its footprint centred on x = z = 0, **front faces +z**.
  With the sun travelling (-0.07, -0.28, +0.96), `yaw: Math.PI` turns a front towards the light.
* Rebuild: `node tools/prep-model.mjs --raw=<models-raw dir> [ids…] [--preview=<dir>]` (table `ASSETS` at the top of
  the script: decimation target, texture size, yaw, height / scale, node split, descriptions). Weld → QEM decimation
  (UV seams and borders preserved) → smooth normals → orientation / real size → textures resized with `sips`.

## Catalogue

Size is x × y (height) × z in metres as shipped (real size unless noted). "Fracture" = how well it breaks with
`models.fracture` (good: closed, solid scan — clean caps; fair: open scan, caps still close the cut but the old holes
stay; poor: thin or porous).

| id | what | size (m) | tris | tex | fracture |
|---|---|---|---|---|---|
| gothic_statue | veiled, crowned robed figure in chains with a book and an anchor-like blade, on a draped base; weathered bronze-green stone | 1.48 × 1.74 × 1.56 | 27.7k | 2048 | fair (open underside; caps fine) |
| greek_slave | Hiram Powers' plaster model of the Greek Slave: life-size standing female nude, chained hands, drapery post, low socle (pointing marks visible) | 0.50 × 1.68 × 0.51 | 40k | 1024 | good — knees, waist, neck, arms |
| marble_bust_01 | anonymous Roman-style marble bust of a young man on a round socle | 0.27 × 0.52 × 0.30 | 17.5k | 1024 | good (closed) |
| lion_head | carved lion head with mane on a square plinth, dark patina | 0.32 × 0.44 × 0.21 | 20k | 512 | good (closed) |
| bull_head | dark bronze bull head, gilded horns, on a plinth | 0.31 × 0.43 × 0.28 | 17.1k | 512 | good |
| horse_head | antique bronze horse head on a plinth | 0.21 × 0.42 × 0.33 | 12.1k | 512 | good |
| horse_statue_01 | rearing horse on a round base — a porcelain figurine scaled to a 2.4 m monument; reads best with `mat: MARBLE_VEINED / TRAVERTINE / CONCRETE_SMOOTH / BRONZE` | 1.18 × 2.40 × 1.78 | 16k | 512 ×2 | good — body, legs; with `rebar` as cast concrete |
| forearm_hand | plaster life cast of a left forearm and hand (study for the Greek Slave), lies along z | 0.08 × 0.10 × 0.32 | 15k | 512 | good |
| WoodenChair_01 | tall carved Victorian-Gothic chair (source size: 2.27 m back) | 0.69 × 2.27 × 0.66 | 6k | 256 | poor (thin) |
| old_bed_frame | iron bed frame, chipped white paint, rust, wire base | 0.91 × 1.19 × 2.00 | 7.7k | 256 | poor |
| wine_barrel_01 | oak barrel, iron hoops | 0.74 × 0.87 × 0.75 | 4k | 256 | fair |
| antique_ceramic_vase_01 | crackle-glazed ceramic vase | 0.26 × 0.44 × 0.26 | 4k | 256 | fair (hollow) |
| metal_jug | chipped enamel jug | 0.20 × 0.29 × 0.20 | 2.5k | 256 | poor |
| lantern_chandelier_01 | brass lantern-chandelier, panes gone; origin at its bottom | 0.58 × 0.88 × 0.57 | 4k | 256 | poor |
| candelabrum | brass three-branch candelabrum with candle stubs | 0.41 × 0.80 × 0.36 | 5k | 256 | poor |
| candleholder_double | brass double candleholder | 0.26 × 0.38 × 0.10 | 5k | 256 ×2 | poor |
| candlestick_brass | brass candlestick, stub | 0.10 × 0.35 × 0.10 | 2.4k | 256 | poor |
| wooden_candlestick | turned wooden candlestick, melted candle | 0.10 × 0.22 × 0.10 | 1.5k | 256 | poor |
| street_rat | rat (small; tail along z) | 0.03 × 0.03 × 0.15 | 2k | 256 | — |
| tree_stump_01 | decayed stump with roots on a leaf-litter base | 1.43 × 0.57 × 1.59 | 6k | 512 | fair |
| dead_tree_trunk | fallen dead log, cracked bark (lies along x) | 3.05 × 0.29 × 0.28 | 6k | 512 | good (cross cuts) |
| root_cluster_01 | big exposed root tangle on a soil mound | 4.12 × 1.51 × 2.68 | 9k | 512 | poor |
| branch_a / _b / _c | dry fallen branches | 1.30 / 1.04 / 0.78 long | 2k each | 256 | — |
| boulder_01 | jagged lichen boulder with rust streaks | 1.27 × 1.00 × 1.82 | 6k | 512 | good |
| rock_moss_a … _f | big mossy rocks | 1.8–2.7 × 1.1–1.8 × 2.0–3.4 | 3k each | 512 | good |
| rock_moss_g … _m | flatter weathered rocks, moss in crevices | 1.2–2.2 × 0.5–1.3 × 1.0–1.6 | 2.5k each | 512 | good |
| fern_02_a … _d | fern clumps (alpha) | 0.55–0.99 wide, 0.21–0.43 high | 0.8–2.4k | 512 | — |
| shrub_04 | four low glossy-leaved branches in a row (alpha) | 0.58 × 0.22 × 0.14 | 8k | 512 | — |
| shrub_sorrel_01 | strip of small wood-sorrel clumps, pink flowers (alpha) | 0.35 × 0.06 × 0.15 | 3.3k | 256 | — |
| weed_02_a … _e | small weed rosettes, reddish stems (alpha) | 0.12–0.22 wide, 4–7 cm high | 1.8–3k | 512 | — |
| nettle_tall_a/b, nettle_med_a/b, nettle_small_a/b | young stinging nettles (alpha) | 2–22 cm high | 1.1–4k | 512 | — |
| dandelion_a … _e | dandelion rosettes, some in flower (alpha) | 0.12–0.22 wide, 5–16 cm high | 2–5k | 512 | — |

61 ids, 345k triangles in all; meshes 5.4 MB + textures 12 MB on disk.

## API (`lib.models`, Node / build time; angles in radians like `kit.js`)

```js
const M = lib.models;
M.info('greek_slave')            // index.json entry: size, bounds, tris, slots …
M.ids('plant')                   // ids of a kind: statue | plant | wood | rock | prop
```

### `place(b, src, o)` → `{ bounds, top, scale }`
`src` is an id or a piece returned by `fracture` / `erode`. Emits per-vertex-lit smooth geometry (no light-map chart, no
tessellation) that casts and receives sun shadows and is path traced by the bake. Textured models sample their own photo
texture (albedo / normal / roughness / AO / metal) with their own UVs; the shader leaves out the tiling-material tricks
(parallax, tile breakup, strong tone noise, puddles, detail normal) but keeps world weathering (dust on top faces, splash
grime and green damp low down, soft leaks). Alpha slots (plants) go to the cutout group automatically: two-sided,
alpha-tested, wind (weight grows with height), translucency.

| option | |
|---|---|
| `at: [x, y, z]` | position of the footprint centre (in the builder's current local space) |
| `yaw`, `pitch`, `roll` | radians (yaw about +y; `Math.PI` = front to -z) |
| `scale` / `height` | number or [sx, sy, sz] / uniform scale to this height (m) |
| `rest` | `'up'` (default, as modelled; a fracture piece stays exactly where it was in the model), `'cap'` (its break face down), `'side'`, `'left'`, `'front'` (face down), `'back'` (on its back), `'top'`, or a direction vector: that local direction is turned to point down, then the piece is re-centred and set on y = 0 |
| `sink` | push it into the ground (m) |
| `mat`, `tint` | `mat: MAT.X` replaces the photo texture with an engine tiling material, box-projected in the model's own frame (scales with it); `tint` multiplies either |
| `capMat`, `capTint` | material of fracture / erosion faces (default `CONCRETE_ROUGH`, tinted to the model's mean colour, a bit lighter) |
| `collide` | `true`: one collider per 0.6 m height band (so an outstretched arm does not block like a crate); `'box'`: one box |
| `wind` | 0..2 wind weight for plants (default 1) |
| `cast: false` | no sun shadow |

```js
M.place(b, 'gothic_statue', { at: [4, 0, -2], yaw: Math.PI, collide: true });
M.place(b, 'horse_statue_01', { at: [0, 0, 6], height: 3.2, mat: MAT.TRAVERTINE, tint: [0.9, 0.88, 0.85] });
```

### `fracture(src, o)` → pieces
Cuts along noisy surfaces (fBm relief, `jag` metres), splits crossing triangles exactly, and closes every cut with a
**rough faceted cap** (Delaunay-triangulated cross-section + Steiner points displaced by the same relief, fresh-break
material, flat normals) — pieces are closed solids, never open shells (an already-open scan keeps its original holes).
Parts that interlock (figure on a separate base, chain through a hand) stay together; tiny loose bits are dropped.

| option | |
|---|---|
| `planes: [{ p, n, jag, freq }]` | cutting surfaces in the model frame (m): point, normal, relief amplitude (default 4 % of size), waves per metre |
| `seed`, `pieces` | instead of planes: random cuts (tilted across tall things) until there are that many pieces |
| `rebar: n` | rusted rebar stubs out of both faces of each break (n from the larger part, n/2 from the smaller): cast concrete |
| `capMat`, `capTint`, `mat` | cap material / tint; `mat` = the material the model will be placed with (for the cap tint) |
| `minPiece` | drop fragments under this fraction of the triangles (0.004) |

Each piece: `{ id, src, piece: true, mesh, bounds, size, centre, capDir, tris }`. Place a piece with the same `at` / `yaw`
as the intact model and `rest: 'up'` and it sits exactly where it broke from.

```js
const parts = M.fracture('greek_slave', { planes: [{ p: [0, 0.48, 0], n: [0.1, 1, -0.3], jag: 0.02 }] })
  .sort((a, c) => a.centre[1] - c.centre[1]);
M.place(b, parts[0], { at: [x, 0.5, z], yaw: Math.PI });                  // legs stay on the plinth
M.place(b, parts[1], { at: [x + 0.3, 0, z - 1.2], rest: 'front', yaw: 1.4 });   // torso fallen on its face
const concrete = M.fracture('horse_statue_01', { planes: [{ p: [0, 1.15, 0], n: [0.3, 1, -0.2], jag: 0.07 }], rebar: 5, mat: MAT.CONCRETE_SMOOTH });
```

### `erode(src, o)` → piece
Knocks chunks off without opening the mesh: surface inside noisy spheres is pushed onto the sphere; bitten faces take the
fracture material. `spots: [{ at: [x,y,z], r }]` (model frame), `{ front: 0.66, r }` = the front-most point at 66 % of the
height near the middle (nose of a bust; `dx` shifts sideways), `{ top: true, r }` = the highest point; and/or `count: n`
picks the most protruding points (fingers, noses, corners, crown spikes; `front` (0.6) weights the +z side), `size` radius.
Combine freely: `M.fracture(M.erode('marble_bust_01', { spots: [{ front: 0.66, r: 0.022 }], count: 3 }), { planes: … })`.

### `scatterChips(b, src, o)`
Angular chips of the fracture material on the ground: `at`, `radius` (1), `count` (24), `size` (0.06 largest), `seed`,
`mat` / `tint`.

### `scatter(b, ids, o)` → placements
`ids`: id, array, or `[[id, weight], …]`. `region: [x0, z0, x1, z1]` with `count`, or `points: [[x, z], …]`; `y` number or
`(x, z) => y`; `scale: [min, max]` (0.8–1.25); `spacing`; `avoid` (rects or `(x, z) => bool`); `tilt` (0.12 rad); `seed`;
plus `sink`, `collide`, `mat`, `tint`, `wind` passed to `place`.

```js
M.scatter(b, [['fern_02_b', 3], ['fern_02_c', 3], ['nettle_tall_a', 2], 'dandelion_a'],
  { region: [x0, z0, x1, z1], count: 40, y: 0.02, scale: [0.8, 1.5], spacing: 0.2, seed: 3 });
```

## Placement advice

* Statues read best with the low sun raking across them: face them so the light arrives 30–70° off their front.
  Put small heads and busts on plinths at 1.0–1.2 m so they are judged at eye height (1.66 m).
* Break statues along natural weak lines — ankles / knees, waist, neck, wrists, a raised arm — with a slight tilt
  (`n` 10–30° off vertical) and modest `jag` (1–2 % of the size for marble, 4–6 % for concrete). Lay the fallen part
  `rest: 'front' | 'back' | 'side'`, a rolled head `rest: 'cap'` or `'left'`, then `scatterChips` around the break.
* `horse_statue_01` is a figurine scan: give it an engine material and a monument height.
* The plants are true size and small (nettles and weeds 5–20 cm): use them in clumps around rubble, wall feet and cracks;
  ferns cover ground. `fern_02_*` scale 0.8–1.6 well; small weeds tolerate up to ~2×.
* Rocks and roots are big (2–4 m): sink them 5–15 cm (`sink`) so they sit in the ground.
* Every distinct texture costs atlas space only if a zone uses it: zones load just the slots they place.

## Texture memory (runtime)

All model textures in a build go into two RGBA8 array textures of square pages (`src/renderer.js _modelTextures`),
page side = 2 × the material texture size (2048 px at the default 1024 quality, 1024 px with `q=mobile` / 512), slots
packed as power-of-two squares (`world/models.js packSlots`, built into `world.json` `meta.models`). With every model in
use (the `modeltest` zone): 3 pages → **128 MB** at default quality, **32 MB** on phones, mipmaps included. A zone that uses
the gothic figure, two heads, a few rocks and plants needs one or two pages (43–85 MB / 11–21 MB). `?mtex=1024` forces
small pages on any quality (halves the resolution of hero textures).
