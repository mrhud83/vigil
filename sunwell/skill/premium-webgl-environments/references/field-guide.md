# Building a browser 3D environment at the highest level

A field guide for people and AI agents. State of the art as of December 2026. Self-contained: hand it to any context.

**What this covers:** a walkable, interactive 3D world that opens from a link, runs on laptops and phones, and holds up when the visitor stops and stares at the floor.

**How to read it:** sections 1–3 are decisions. Sections 4–10 are the build. Sections 11–13 are how to ship and how to work. Numbers marked *measured* come from taking apart a shipped, widely praised browser environment; numbers marked *verify* come from current public sources and should be re-checked.

---

## 1. What makes a world believable

In order of visible impact. Spend effort in this order.

1. **Surface truth.** Real photographic or scanned material on every surface, at the right physical scale. Nothing procedural-looking, nothing stretched.
2. **Density at every scale.** From a 20 m silhouette down to 2 mm grit, there is always a smaller thing. The floor is where the eye lives.
3. **Light that was computed, not faked.** Many bounces, soft where it should be, one strong source, deep shade.
4. **Grounding.** Every object darkens the surface under it and collects dirt at its base. Nothing floats.
5. **Specificity.** Named objects with a reason to be there. Damage that is particular, never random. Each corner a small story.
6. **Colour range.** Several materials and at least three distinct hues per room. One grey reads as unfinished.
7. **Atmosphere.** Air you can see the light cut through. Dust. Wetness that mirrors windows.
8. **A camera with a body.** Exposure that adapts, a lens with flaws, a walk with weight.
9. **Response.** Things move, sound, break, get wet and stay changed when touched.
10. **Stability.** No shimmer, no flicker, no popping. Instability destroys realism faster than low detail does.

A good renderer on plain content looks like a tech demo. Plain rendering on rich content still looks good. **Content beats engine.**

## 2. Three ways to represent the world

Choose per part of the scene. The best worlds mix all three.

| Representation | Best for | Limits |
|---|---|---|
| **Meshes with baked light** | Anything the player walks on, touches, or that must be lit consistently. The backbone. | Detail costs triangles and texture memory. |
| **Gaussian splats** (captured from photos or generated) | Vistas beyond reach, skylines, foliage masses, captured real places, hero backdrops. Photoreal for free. | Light is frozen in. Relighting and shadows on splats are partial and engine-dependent. Needs a hidden proxy mesh for collision and for casting shadows. |
| **Instanced procedural detail** | Millions of tiny things: grit, chips, grass, dust, leaves. | Must be generated on the graphics card from a few bytes each, with distance fade. |

Rule: **interactive and near = mesh. Far and unreachable = splat or photo geometry. Tiny and countless = instanced.**

## 3. The stack

Recommended default, with the reason and the fallback.

| Layer | Choice | Why | Notes |
|---|---|---|---|
| Runtime | **three.js with its WebGPU renderer**, automatic WebGL 2 fallback | Largest ecosystem, fully scriptable, node-based shaders compile to both backends | Pin an exact version; the WebGPU layer changes with nearly every release *(verify)*. Old-style custom shader materials do not work in it. |
| Alternative runtime | **PlayCanvas** | Strongest splat support: streaming, relighting, soft shadows, very large splat scenes *(verify)* | Pick it when captured or generated splat worlds are the core of the project. |
| Workshop | **Blender, headless, driven by Python** | Assembly, scatter, physics settling, path-traced light baking and web export in one scriptable tool. Runs without a screen, including in cloud machines | Build the whole world from scripts so it can be regenerated. |
| Asset processing | **glTF Transform** | Mesh compression (Meshopt), texture compression (KTX2), level-of-detail generation, deduplication | One command line per asset class. |
| Physics | **Rapier** (default) or **Jolt** (richer: soft bodies, cloth) | Both compile to WebAssembly, both have character controllers *(verify details)* | Run at a fixed 120 Hz step. |
| Audio | Web Audio with head-related panning and per-room convolution reverb | Built in, cheap, good enough when the impulse responses are good | |

**Browser reach, December 2026** *(verify)*: WebGPU ships in Chrome and Edge on desktop and Android, and in Safari on Mac, iPhone and iPad since version 26. Firefox has it on Windows and Mac; Linux and Android were still behind. Roughly 84 % of page views can use it. Always keep the WebGL 2 path working.

**Experimental, use with care:**
- **Virtual geometry** (cluster level-of-detail in the style of film-resolution meshes): several open three.js implementations exist. None streams and evicts well yet. Good for a few hero sculptures on WebGPU, not as a foundation.
- **Real-time bounced light**: probe-grid libraries and screen-space methods exist for WebGPU. They are costly (one published test: 29 frames per second with them, 60 without) *(verify)*. Use them for what moves, not for the static world.
- **Neural upscaling**: demonstrated in browsers, not yet fast enough for play.

## 4. Where the assets come from

Use the highest rung that fits. Mixed sources are normal.

1. **Scan libraries.** Megascans became free on Fab in November 2026 and is offered in glTF among other formats *(verify the licence for each asset and for use outside Unreal)*. Poly Haven and ambientCG are CC0: surfaces, models, leaf and foliage atlases, decals, skies.
2. **Captured.** Photogrammetry or splat capture of real places and objects with a phone.
3. **Generated images.** An image model makes what libraries cannot: signs, posters, labels and paperwork in the world's own language and era; themed litter drifts on transparent backgrounds; stain, leak and crack masks; building fronts. Generate each tiling surface together with its normal map and check the seams.
4. **Generated 3D.** Image-to-3D models (TRELLIS.2 is open and self-hostable; Rodin and Meshy are hosted) *(verify)* produce textured props in seconds to minutes. Good for mid-ground and background objects after cleanup in Blender. Not yet good enough untouched for hero objects.
5. **Generated worlds.** World-model services export splats and rough meshes of whole scenes. Useful for vistas and for blockout. Do not build a dependency on a single service.
6. **Procedural, in Blender.** Geometry nodes for anything rule-based: ivy, cables, pipes, brickwork, tiling, rubble.
7. **Written by hand in code.** Last resort for shape, first choice for placement logic.

Keep a manifest of every asset: source, licence, author, link.

## 5. Building the world

Work in this order. Do not skip ahead.

1. **Reference.** Collect 20 or more photographs of the real kind of place. List what is on the floor, on the walls, in the corners.
2. **Art library first.** Before any geometry: 10–15 tiling surfaces with normals, 5 or more litter sheets with transparency, the sign and paper atlases, plant sets, weathering masks, exterior. Budget 60–100 MB for a rich scene.
3. **One room, finished.** Take a single small space to final quality, including phone build and interaction. Only then widen.
4. **Structure in real units.** Metres everywhere. Enclose rooms completely. Thick walls (40 cm or more), never single planes.
5. **Design the light before the dressing.** Decide where each blade of sun lands and put the best detail there.
6. **Dress from a site table** (next section).
7. **Stories.** For each area, 3–5 named vignettes of 10–40 objects that imply who was here.
8. **Outside the windows.** Real geometry with photo fronts at 20–40 m and varied angles, so it shifts as the visitor moves. Never a flat picture.

### The site table

One table drives all floor detail, so every layer lands in the same places.

- Each row: position, size, direction, density, and a kind (fall, window, edge, trash, trail…).
- Type 30–50 rows by hand where the story needs them. Generate the rest by rule: under every window, along every wall foot, around every column, at every threshold. Expect 100–150 sites for a large hall. *(measured)*
- Leave walking lines swept clear.

Each site emits all of these layers:

| Layer | What | Scale *(measured)* |
|---|---|---|
| Stain | Mud or damp image, blended | 1.4–2.4× the site |
| Photo sheets | Grit, sweepings, leaves on transparent backgrounds, laid flat, each a fraction of a millimetre above the last | 600–700 per hall |
| Heaps | Low mounds of dirt as real height | 10–45 cm |
| Solid pieces | Real 3D chips, shards, tiles, bricks, in three size tiers at a ratio of 1 large : 5 medium : 11 small, the small thrown widest | 15–20 thousand |
| Instanced grit | 2 mm to 15 cm fragments drawn by the graphics card, clustered at the sites and along edges, fading with distance | 1–3 million |
| Hero litter | Hand-placed, specific: a newspaper with a curled corner, an ashtray | tens |

Rules that make it hold together:
- **Photo sheets never stand alone.** They are flat. Height always comes from solid pieces on top.
- **Every solid piece over 5 cm gets a soft dark blot under it**, about 1.7× its footprint.
- **Sink pieces slightly into the floor** and darken them toward the base.
- **Piles are stacked, not sprinkled.** Either drop them with physics in Blender and freeze the result, or sort largest first and rest each piece on what is already there.
- Share one tint range across all layers.

### Objects

- Model the small parts: screws, hinges, cables, labels, brackets. Round parts need only 5–8 sides under 1 cm.
- Round every hard edge by 1–3 mm, in geometry or in the shader. Perfectly sharp edges read as computer graphics.
- Script damage per instance: this one bent, that one missing a part, one fallen with its door two metres away.
- Give each part its own slight tint and texture offset.

### Walls and large surfaces

- No large surface stays uniform. Per structural bay, vary: paint generations with a broken line at about 1.4–1.5 m, rising damp at the foot, drip streaks below every sill and fixing, cracks, patches of exposed substrate.
- Do this in the shader in world metres, or bake it in Blender. Not by stretching one picture.
- Hide repetition by blending three shuffled, mirrored copies of a texture on a triangular grid.
- Tiled surfaces: treat each tile as an individual (own tone, tilt, chips, some missing).

### Plants

- Photographed sprays on modelled stems and branches, not crossed flat cards.
- Each leaf card slightly cupped, darker at the base.
- Grow where light and water are. 6–10 shoots per metre along a sill *(measured)*.
- Leaf shadows across sunlit floors are worth more than the plants themselves.

## 6. Materials

- Full physical set per surface: colour, normal, roughness, and height or cavity.
- Map in real metres. Typical repeat: plaster 3.5–4 m, floor 3 m, concrete 2.5 m, tile 1.8 m, wood 1.5 m. *(measured)*
- Add a second, finer normal layer within a few metres of the camera.
- Raise roughness where normals vary fast, to stop sparkle.
- Wetness: darken colour to about a third, drop roughness to 0.1–0.2, flatten the normal. Place puddles by hand where they will mirror a window.
- Paint, paper and stains multiply the surface beneath them, so they inherit its light.
- Leaves: let light through when the sun is behind them.

## 7. Light

**Bake what is static. Compute what moves.**

Static world, baked in Blender's path tracer:
- 500–1,000 samples per texel with denoising, 4–6 bounces. *(measured reference: 768 and 5)*
- Light-map density 25–35 texels per metre where the visitor walks, 20 on walls, 14 on ceilings. *(measured)*
- Store sky light and bounced light separately, plus direction, so normal maps still read in shade.
- A grid of light probes every 30 cm for small and moving objects, six directions per probe. *(measured)*
- One baked darkening value per vertex for crevices on small props.
- 15–25 baked reflection probes with several blur levels, corrected to each room's box. Live mirror rendering only for standing water and polished floors.

Real-time on top:
- **One sun**, low (15–25° above the horizon), about ten times brighter than the sky. A static shadow map near 8,000 pixels wide (about 7 mm per pixel), with soft edges that widen with distance. Dirty glass tints it.
- **Screen-space contact shadows** to ground pebbles and legs.
- **A second small shadow map** that follows moving objects.
- Moving objects take light from the probe grid and still cast into and receive the sun.
- A flashlight or hand lamp, ideally with one bounce.

Design rules: expose for the sunlit patches and let the rest fall away, but never to pure black where the visitor must walk. Bright things seen through dark frames. Cool only the shadows.

## 8. Air and camera

- **Light shafts**: march rays through the shadow map at half resolution, 25–70 steps, clipped to the room. Very little ambient haze.
- **Dust**: tens of thousands of lit motes. *(measured: about 50,000)*
- **Temporal accumulation**: jitter the view by a sub-pixel each frame and blend with history, clamped to neighbours. This removes shimmer from leaves, shadow edges and fog.
- **Exposure**: adapts over about a second, faster when stopping down than when opening up.
- **Lens**: slight barrel distortion, colour fringing only at the corners, bloom applied after exposure, a sun star, vignette, grain that fades in highlights.
- **Film curve**: `x(2.51x + 0.03) / (x(2.43x + 0.59) + 0.14)`.
- **Body**: walk 1.5 m/s, run 2.7; stride-locked bob with a heel strike; breathing tied to exertion; slight lean into turns; a few milliradians of hand-held drift; light motion blur on quick turns. Simulate at 120 Hz.
- On screens that support high dynamic range, let highlights exceed paper white.

## 9. Interaction

A world feels real when it answers. Design this from the start; it shapes the build.

**Classes of thing.** Sort every object into one:

| Class | Behaviour | Cost |
|---|---|---|
| Fixed | Baked, never moves | Free |
| Nudgeable | Sleeps as scenery until touched, then becomes a physics body | Cheap; allow hundreds |
| Operable | Doors, drawers, valves, switches, ladders | Hand-authored |
| Carryable | Can be picked up, inspected, placed | Needs probe lighting |
| Breakable | Pre-fractured in Blender; swaps to pieces on impact | Keep to tens |
| Surface | Water, dust, mud, glass that records contact | Shader state |

**The response triad.** Every interaction produces, within a tenth of a second: something seen (motion, particles, a mark), something heard (surface-specific), and something that persists (the object stays where it fell; the footprint stays).

**What to build:**
- A capsule character controller with step-up, slopes, crouch and ladders.
- A use action aimed at the centre of view, with a subtle highlight, no floating text.
- Footsteps that depend on the surface, leave prints in dust and wakes in water.
- Water that ripples from every footfall and dropped object.
- Doors with weight and creak. Switches that change the light (bake two light states and blend).
- An inspect mode: hold an object, turn it, read it.
- Debris underfoot that scatters and crunches.
- Saved state: what the visitor moved stays moved on return.

**Keep it affordable.** Fewer than about 100 awake bodies. Simple collision shapes, never render meshes. Everything sleeps until disturbed. Moving objects carry their own contact blot.

**Game layer.** Triggers, objectives and narrative sit on four hooks: enter a volume, use an object, carry an object to a place, change a state. Tell the story through the environment before using any text.

## 10. Sound

Half of presence is audio.

- A room tone per space, cross-faded at thresholds.
- Convolution reverb per room; generate the impulse response from the room's size and materials.
- Positioned sources with head-related panning: drips, wind through a breach, a loose sheet tapping.
- Muffle sources behind walls (a ray test against collision, then a low-pass filter).
- Footsteps by surface, at stride rhythm, with variation.
- A sound for every interaction.
- Start audio only after the first click; browsers require it.

## 11. Performance and delivery

**Targets:**
- 60 frames per second on a mid-range laptop, 30 or better on a recent phone.
- Under 20 MB before the visitor can move. Stream the rest.
- Under 150 MB total on desktop. A separate phone set under 60 MB.
- Phones: stay below 600 MB of page memory. iPhone tabs are killed without warning somewhere between 1.5 and 2 GB, and graphics memory counts toward it. *(verify)*

**Methods:**
- Compress geometry with Meshopt. Compress textures to KTX2: the higher-quality mode for normal maps and hero surfaces, the smaller mode for the rest. Test on real iPhones; some have crashed on these files. *(verify)*
- Two or three levels of detail for everything over a few thousand triangles.
- Split the world into zones. Load by proximity, evict what is far, and show a pre-rendered view through doorways to zones not yet loaded.
- Merge static meshes by material into spatial cells of about 5 m and cull by room.
- Free the page's copy of geometry and textures once they are on the graphics card.
- Upload textures within a per-frame time budget so loading never stalls.
- Scale resolution to hold frame rate; never drop frames.
- A crash guard: count failed loads in session storage and fall back to a recovery quality level.
- Save the visitor's position and restore it if the graphics context is lost.
- Quality tiers that change resolution, shadow size, shaft steps and reflection size. Not content.

**Phone controls:** a floating stick on the left half, drag-to-look on the right, one use button.

## 12. How to work

For an AI agent or a team. This matters as much as the techniques.

1. **Study before building.** If there is a reference, read how it is made: what files it loads, how big, what its final shader does.
2. **Decide the game first.** Setting, what the visitor does, what the interactions are. It determines which objects must move.
3. **Vertical slice.** One room at final quality on desktop and phone, with interaction and sound, before any second room.
4. **Everything is regenerated from scripts.** No hand edits that a rebuild would lose.
5. **Look, do not assume.** After each change, render a frame from eye height and compare it side by side with the reference. Judge the floor first.
6. **Automate the looking.** A fixed set of camera positions rendered every build. A scripted walk along every route that reports where the walker sticks. Headless browsers can render WebGL on a processor alone at a few seconds per frame; that is enough for checks.
7. **Measure.** Frame time, download size, memory, time to first movement. On a real phone.
8. **Never report an improvement that cannot be seen in a frame.**
9. **Parallel work only after the slice is proven**, and each worker owns whole files.
10. **Original work only.** Take methods from references, never their assets, code, names or layouts. Record every asset's licence.

## 13. Acceptance checklist

Stand anywhere, look down, then look up.

- [ ] Within 3 m there are things at four scales: centimetres, decimetres, metres, and the room.
- [ ] No surface larger than 2 m² is uniform.
- [ ] Every object has a dark contact and dirt at its base.
- [ ] At least three hues and four materials in view.
- [ ] A sun patch with a designed subject in it.
- [ ] A view through a dark frame into a brighter space.
- [ ] Something outside the window that moves correctly as you step sideways.
- [ ] No hard edge is perfectly sharp.
- [ ] Nothing shimmers when you stand still; nothing pops when you move.
- [ ] Every step sounds like the surface it lands on.
- [ ] At least five things in the room respond to you, and stay changed.
- [ ] You can name what happened here.
- [ ] It loads and holds frame rate on a phone.

## 14. What to re-check before relying on it

These facts move quickly.

- WebGPU coverage, especially Firefox on Linux and Android.
- The three.js version and its WebGPU post-processing names.
- Megascans licence terms on Fab for use outside Unreal.
- Which image-to-3D model is best this month, and each one's licence.
- Splat relighting and shadow support in the chosen engine.
- iPhone memory ceilings on the current system version.
- Whether any generated-world service you depend on is still operating.

## Sources

Measured values: direct inspection of a shipped browser environment's code and baked data, December 2026.

Current-state claims:
- [WebGPU browser support, November 2026](https://threejsresources.com/webgpu/browser-support)
- [WebGPU adoption research 2026](https://enterno.io/en/s/research-webgpu-adoption-browsers-2026)
- [three.js WebGPURenderer manual](https://threejs.org/manual/pages/webgpurenderer.html)
- [State of three.js 2026](https://threejsresources.com/state-of-threejs)
- [three.js WebGPU post-processing](https://threejsresources.com/webgpu/post-processing)
- [ThreeRT benchmark notes](https://github.com/meshy-dev/ThreeRT)
- [Gaussian splatting platforms 2026](https://ar-go.co/blog/gaussian-splatting-platforms/)
- [Spark splat renderer](https://radiancefields.com/platforms/spark)
- [PlayCanvas and splatting](https://radiancefields.com/platforms/playcanvas)
- [Splat formats: PLY, SPZ, SOG](https://www.dymensium.com/en/gaussian-splatting-formats)
- [Godot splat plugin (relighting limits)](https://github.com/ReconWorldLab/godot-gaussian-splatting)
- [Can you relight Gaussian splats?](https://www.xgrids.com/intl/blogs/tech-insights/relight-gaussian-splats-vfx)
- [Probe-based GI for the web](https://github.com/pmndrs/gi)
- [WebGPU lightmap baker](https://github.com/mode777/wgpu-baking)
- [Virtual geometry for three.js: webnite](https://github.com/davidlandreman/webnite), [threejs-nanites](https://github.com/VictorZakharov/threejs-nanites), [three-nanite](https://github.com/apekshik/three-nanite)
- [AI 3D model generators compared, 2026](https://agentpedia.codes/blog/best-ai-3d-model-generators-meshy-tripo-hunyuan3d-2026)
- [AI texture generators 2026](https://www.3daistudio.com/blog/best-ai-texture-and-pbr-generators-2026)
- [Marble world model](https://worldlabs.ai/blog/marble-world-model)
- [Megascans free again](https://cgchannel.com/2026/11/epic-has-made-megascans-free-again-for-good-this-time)
- [glTF Transform](https://gltf-transform.dev/)
- [Choosing web texture formats](https://www.donmccurdy.com/2024/02/11/web-texture-formats/)
- [KTX artist guide](https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md)
- [Game physics libraries 2026](https://app.cinevva.com/tutorials/2026-01-18-game-physics-libraries)
- [Web engines compared, 2026](https://app.cinevva.com/blog/2026-06-09-web-game-engines-2026-comparison)
- [iOS Safari memory limits (issue thread)](https://github.com/microsoft/onnxruntime/issues/33793)
- [Blender scripting and agents, 2026](https://voyager.so/resources/apps/blender)
- [Web Audio spatialization basics](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Web_audio_spatialization_basics)
