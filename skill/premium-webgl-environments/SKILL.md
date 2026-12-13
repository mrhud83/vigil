---
name: premium-webgl-environments
description: Build walkable, photoreal-leaning 3D environments that run smoothly in a browser — light-mapped global illumination, real-time sun with soft and contact shadows, volumetric light shafts, temporal accumulation, planar reflections, procedural PBR materials, a film-style HDR grade with sun flare, optional HDR-display output and first-person "body-cam" walking, all generated in code with no downloaded assets. Use when asked for a premium-looking WebGL/three.js scene, an explorable interior or ruin, an "Afterlight-style" demo, cinematic real-time lighting, or to match the look of a high-end lighting demo.
---

# Premium WebGL environments

The look comes from **light that was computed offline, surfaces that were weathered in code, and a camera
pipeline that behaves like a real small camera**. Real-time lights and post-processing alone never get
there. Order of importance:

1. Baked multi-bounce indirect light at **texel** resolution (a light-map atlas), plus a probe volume for the air.
2. One strong, low, directional sun with narrow soft shadows and screen-space contact shadows.
3. Deep shade. Expose for the sunlit patches and let the rest fall; cool only the dark end of the tone curve.
4. Fog that the sun visibly cuts through (ray-marched against the shadow map), with almost no ambient veil.
5. Temporal accumulation, so every stochastic effect is stable and nothing flickers.
6. Materials with three scales of variation, gravity-driven grime, wetness; decals that inherit the wall's light.
7. Density and specificity of *things* (see "Content").
8. Reflections on still/wet surfaces (planar), water that answers the walker.
9. A camera carried by a person: stride-locked gait at a fixed timestep, heel strike, breathing, lean.

The reference implementation is the repository this skill ships in (`Hollow Sun`). Read its files before
writing new ones; most of the engine is reusable unchanged.

## Architecture that works

No build step for the page, static files, ES modules, three.js vendored and used only as infrastructure
(`WebGLRenderer`, render targets, `RawShaderMaterial` with GLSL 300 es, math).

```
world/defs.js        shared constants: materials table, sun, sky, layout of the first hall
world/plan.js        the floor plan every zone builds to (wall lines, door openings, who owns which wall)
world/kit.js         geometry Builder: primitives, light-map charts, zones, floors/ramps/height grids, colliders
world/zones/<z>.js   one module per place: `zone = { name, bounds, probe, fog }` + `build(b, lib)`
world/flora.js       plants (ivy, trees, grass, litter)      world/dressing.js   cloth solver, debris, clutter "stories"
world/decalsets/*.js extra decal pages (signs, murals) painted on a 2D canvas, laid out in world/decals.js
tools/bake*.mjs      CPU path tracer (BVH, worker threads)
tools/build.mjs      zones → charts → atlas → bake (texels, then vertices + probes) → one gzipped binary + JSON
src/shaders.js       all GLSL             src/renderer.js   the frame pipeline      src/hdr.js   HDR-display presenter
src/materials.js     procedural PBR texture arrays (GPU-generated at load)
src/atlas.js, src/cutouts.js   canvas-2D decal and leaf atlases
src/player.js        the walker           src/audio.js   synthesized soundscape     src/main.js   boot/UI/loop
```

Contracts first: `defs.js`, `plan.js`, the Builder API and the zone-module shape are what parallel workers
build against. Everything in `world/` must import in both Node (the bake) and the browser.

## The bake (what makes it look expensive)

- **Light maps, not vertex light, for architecture.** Per-vertex irradiance at 0.5 m spacing blurs contact
  shadows and, with any spatial denoise, bleeds light under walls. Give every flat quad its own chart
  (origin, u, v axes in world space, texels per metre — 10 is a good default, 12–16 on hero floors, 5–8 on
  ceilings and exteriors), shelf-pack charts into one atlas with 1-texel gutters, and bake one sample per
  texel. No UV unwrapping is ever needed because the charts are the quads. Keep per-vertex light only for
  small or curved props, foliage and terrain.
- Trace **indirect light only** (sky + sun after at least one bounce); the sun stays real-time. 256 spp per
  texel for release, 40 for previews; 4 bounces. Plain JS on 10 threads does ~10 M rays/s.
- **Leak hygiene inside each chart**: no cross-surface denoise at all. A texel whose rays mostly hit back
  faces (it lies under a wall or inside a prop) is marked invalid; valid texels are dilated into invalid ones
  *within the chart*, then a 3×3 edge-aware filter runs among valid texels only, then gutters are filled.
  Build walls as closed boxes ≥ 0.4 m thick so the texels under them are unambiguous.
- Store irradiance as **RGB9E5** (4 bytes, filterable, enough range for deep shade beside bounced sun) and
  the dominant incoming direction as RGBA8. At runtime tilt the irradiance by `dot(N_detail − N_geom, dir)`
  so normal maps still read in shade.
- A coarse probe grid (≈1.2 m) feeds the fog and the water; write a per-cell "dustiness" into its alpha
  (indoors 1, outdoors ~0.3) so one volume pass serves rooms and open air.
- Albedo used by the bake is the material's measured mean colour. Keep it honest (concrete ≈ 0.3) or the
  bounce light goes milky.
- Rooms must be closed (roof included) or sky leaks into the bake. Openings are a design decision.

## The frame

1. Static sun shadow map rendered once (non-square ortho fit to the zones), compare-depth + a smaller raw
   copy for the PCSS blocker search. One specular cube probe per zone, rendered at load, box-projected.
2. Depth + normal prepass with a **sub-pixel jittered projection** (Halton 2,3; 16 phases).
3. Half-res SSAO → multiply only the baked indirect.
4. Planar reflections: the floor level the walker stands on, and the nearest pool.
5. Forward HDR pass (MSAA): light map or vertex light, sun with PCSS × an 8-step **screen-space contact
   shadow** ray towards the sun (grounds pebbles, leaves, legs of furniture), per-zone probe.
6. Half-res ray-marched fog, jittered per frame.
7. Composite: analytic pools (refraction, absorption, Fresnel, wakes) + fog.
8. **Temporal accumulation**: reproject last frame through depth (the world is static, so no motion vectors),
   clamp history to the 3×3 neighbourhood's mean ± 1.35 σ in a tonemapped space, blend ~0.88 (more when the
   camera is still). Every dither pattern takes a per-frame offset so the accumulation averages it. This is
   what removes shimmer on alpha-tested leaves, shadow penumbra noise and fog grain.
9. Bloom with a threshold applied **after exposure** (so shade stays clean); its alpha channel carries plain
   luminance down the chain to two 1×1 meters: exposure (slow) and sun-disc visibility (fast).
10. Final pass, in this order: slight barrel distortion → fringe on R/B towards the corners only → unsharp
    mask (clamped) → bloom modulated by a smear texture → sun flare → exposure → vignette → **cool white
    balance only in the toe** (`toe = 1 − smoothstep(.038, .43, luma)`; balance → (.805, 1.014, 1.27)) →
    film curve `x(2.51x+.03)/(x(2.43x+.59)+.14)` → gamma → faint blue-green shadow tint → grain that fades in
    the highlights → rounded lens housing.

**Sun flare**: project the sun to screen, meter how much of its disc is unoccluded (depth taps around it,
smoothed over ~0.1 s), then add a ten-blade star `pow(|cos(5a + .32)|, 36) / (1 + 380 r²)`, a glow
`.04 / (220 r² + .019)` in warm orange, and two faint ghosts mirrored through the frame centre.

**HDR displays**: a WebGL canvas is SDR. When `matchMedia('(dynamic-range: high)')` matches, lay a WebGPU
canvas over it configured `{ format: 'rgba16float', toneMapping: { mode: 'extended' } }`, copy each finished
frame across with `copyExternalImageToTexture` and multiply by `3.4^(1/2.2)`; in the final pass leave the
film curve's shoulder open (`+ 2.3(1 − exp(−.23·max(0, x − .89)))`) and divide by the same factor so the
8-bit canvas carries the range. Fall back silently if WebGPU or extended tone mapping is missing.

## Numbers that matter

- Sun elevation 20–25°, PCSS softness 0.008–0.010 (tan). Sun irradiance ≈ 10× the sky's.
- Exposure: key ≈ 0.19 against the log-average luminance raised to 0.62 (partial adaptation: dark rooms stay
  dark, bright ones stay bright). Bloom halo ≈ 0.4 of the thresholded chain.
- Fog extinction ≈ 0.008/m indoors with ambient in-scatter at ≤ 7 % of the probe radiance: shafts, not veil.
- Walker (120 Hz fixed step): walk 1.5 m/s, run 2.9, crouch 0.8; velocity eases at 10.4/s (13/s stopping);
  look smoothing 65/s; stride length `.48 + .17·speed`; sway `.021 sin(c + .36)`, bounce `−.021 cos(2c − .65)`,
  heel strike `sin(41 t)·exp(−19 t)`; breathing 1.4–2.5 rad/s with exertion; roll `.006·yawRate − .009·strafe`
  clamped ±.028; body radius 0.255 m; eye 1.66 m.
- Water wakes: analytic ring packets (front speed ≈ 0.5 m/s, wavelength growing with age, 7 s life) in a
  uniform array of 24; each footfall and a wading bow wave push one. Scale the reflection/refraction offset
  by the *projected* normal tilt × ~0.5 of the screen — a few percent of the frame, not a few pixels.
- Budget on an M1-class GPU: a few million triangles in zone meshes, 2048×1536 internal with MSAA 4 ≈ 7 ms.

## Surfaces

- Texture arrays (albedo+roughness, normal+height+cavity), one layer per material, generated on the GPU at
  load. Relief should be bold (2–9 cm): aggregate, pits, cracks, chipped edges.
- In the shader: break tiling with a much larger, blurred copy of the same layer; world-space rain streaks
  down walls, splash-back grime and green damp near the floor, dust on up-facing faces; a 4× detail copy of
  the layer's own normal/cavity within ~5 m; wetness and puddles from a noise threshold.
- **Paint, paper, stains and carving are multiplicative decals** (`dst·(src + 1 − a)`): they inherit the
  wall's exact light — light map, sun, contact shadow, flashlight — and its grain. Only metal inlay is shaded
  on its own. Decals lit by their own (coarser) data are a classic source of "light leaking" at wall bases.
- Leaves: alpha-tested cards with "puffy" normals pointing out of their cluster, used as-is on both faces,
  plus a transmission term when the sun is behind the leaf.
- Invent symbols; never reuse real political, religious or occult marks.

## Content (what the eye actually judges)

A good renderer on an empty box still looks like a tech demo. For every room: one identity and material
palette, one memorable object, a designed sun patch, a view through a doorway into another lit space, and
several small *stories* of 10–40 objects each (a camp, an abandoned repair, a looted store). Layer the
history: built grand → disused → squatted → overgrown. Plants follow light and water. Cloth must be
simulated (drape over the things beneath it), never a bent plane.

Describe walkable space explicitly (floor patches, ramps, height grids, colliders) rather than deriving it
from render meshes: "no floor patch = wall" makes multi-level buildings and doorways trivial to get right
and easy to test with a scripted walk.

## Mechanics checklist (match these when asked for "the same mechanics")

Loader with progress → intro bar (title, start-location menu, Explore, key hints) → pointer-lock walking.
WASD, mouse/arrow look, Shift hurry, C crouch, F flashlight, G bounced-light toggle, Esc pause,
Shift+F fullscreen. Settings panel: exposure, lens amount, body movement, quality, save still, sharpness,
flashlight, bounced light, light shafts, reflections, HDR output, sound. Touch: left half moves, right half
looks. Synthesized audio: room tone, drips, wind, surface-aware footsteps.

## Working method

- When matching a reference, **read how it is made before designing**: list the resources it loads (baked
  atlases? probe volumes? how many megabytes?), read its final composite shader, its walker constants and
  its output path. The specific curve, the order of operations and the flare formula matter more than any
  amount of tuning by eye.
- Build the pipeline end to end on one room, confirm it in the browser, and only then fan out content.
  Parallel workers each own whole files (one zone + one decal set), build only their own zone to their own
  output folder (`--zones=… --out=…`), and judge it in their own browser tab. Loading of zone and decal
  modules must tolerate a neighbour's file being mid-edit.
- Verify by looking and by measuring: a fixed debug camera (`__hs.view`), a scripted walk test (`__hs.walk`),
  frame-to-frame difference of 16×16 block means on a still camera (flicker shows up there, grain does not),
  GPU cost by rendering N frames with a 1×1 `readPixels` after each.
- Hidden or background tabs throttle `requestAnimationFrame`: use time-based fades and explicit render calls
  in tests.
- Everything original: no copied geometry, textures, code, names or layout from a reference demo.
