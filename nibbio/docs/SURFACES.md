# Surfaces: how to use them (surface artist)

Draft interface, written first so that others can build against it. Names and layouts here will not change without a note at the end.

```js
import { createCityMaterials } from './materials.js';
const mats = createCityMaterials({ engine, quality, city });   // city: 'florence' | 'rome' | 'venice'
await mats.ready;                       // texture arrays on the GPU
mats.roof        // ShaderMaterial for ordinary roofs (attribute layout A)
mats.wall        // ShaderMaterial for ordinary walls, windows drawn by the shader (layout B)
mats.ground      // terrain, streets, squares, fields (layout C)
mats.get(name)   // every material name in CONTRACT.md "Landmark assets"; needs position, normal, uv in metres, optional color (tint/2, AO)
mats.instanced(name)   // same, for InstancedMesh (shutters, sills, chimneys); instanceColor = tint
mats.update(dt, camera)
```

## A. Ordinary roofs (`mats.roof`)
| attribute | type | meaning |
|---|---|---|
| position, normal | float / snorm | roof plane, outward normal |
| uv | 2 x float | metres: x along the EAVE (horizontal), y UP the slope from the eave line (measured on the slope, not in plan) |
| aRoof | 4 x uint8 (not normalised) | x,y = seed low, high byte (same seed as the walls of that building); z = kind: 0 Tuscan embrici + coppi, 1 Roman coppi, 2 new pantile, 3 lead, 4 plastered vault or flat roof, 5 flat terracotta terrace; w = age 0..255 (0 freshly laid, 255 old and lichened) |
| aEdge | 4 x half or float | metres on the roof plane to: x ridge, y nearest hip on the left, z nearest hip on the right, w nearest gable (rake) edge. 60 when there is none. Linear on a plane, so per-vertex values are exact |
The shader draws ridge and hip cover tiles from `aEdge`; no extra geometry is needed. The underside and the edge board of the eave use `mats.get('wood_dark')`.

## B. Ordinary walls (`mats.wall`)
| attribute | type | meaning |
|---|---|---|
| uv | 2 x float | metres: x from the wall's LEFT end seen from outside, y up from the wall's ground line |
| aWall | 4 x float | wall length, height to the eaves, floors, near-window fade (0: shader draws the windows; 1: instanced windows cover them, shader draws only the hole shadow) |
| aStyle | 4 x uint8 (not normalised) | seed low, seed high, style (row of STYLES in `src/world/materials/facade.js`), palette 0..15 |
Near windows: `import { facadeLayout } from './materials/facade.js'`; it returns every opening (`kind, x, y, w, h, arch, shutter, lit, tone, trim`) from the same
integers the shader uses, so instanced windows land exactly on the painted ones. Party walls and walls against a neighbour: style 0.
Colour of instanced shutters: `mats.shutterTone(city, tone)`.

## C. Ground (`mats.ground`)
Terrain mesh with position + normal. World-space mapping, no uv needed. A class map (`mats.ground.uniforms.uClass`, one byte per texel, nearest, covering
`uClassBox` = minX, minZ, sizeX, sizeZ in metres) selects the surface; the shader blends across texel borders with a noise-broken edge:
0 grass, 1 earth, 2 paving_flag (Florence), 3 sampietrini (Rome), 4 paving_brick, 5 gravel, 6 field ploughed, 7 field green, 8 vineyard, 9 olive ground,
10 sand, 11 limestone, 12 river bank (wet gravel and mud), 13 woodland litter, 14 stubble or dry grass, 15 garden.
Roads as separate ribbons use `mats.get('paving_*')` with uv in metres.
