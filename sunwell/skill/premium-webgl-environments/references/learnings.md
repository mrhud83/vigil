# Learnings log

Newest first. One entry per lesson: date, the rule, the evidence (a frame, a measurement, a user reaction). When a lesson has held across two projects, move it into `field-guide.md` or `SKILL.md` and delete it here.

## 2026-12-14

- **Engine parity is not visual parity.** A scene with a baked-light pipeline in the same class as the reference still looked far weaker because its surfaces were procedural and its floors sparse. Evidence: side-by-side frames; the owner's verdict. Rule: build the art library before geometry.
- **Procedural-only surfaces read as computer graphics.** Flat uniform concrete and plasticky plants were the first things noticed. Rule: photographed or scanned material on every surface; procedural only for placement and weathering masks.
- **Low light-map sample counts show as blocky speckle on piers and floors in shade.** Rule: 500+ samples per texel with denoising, and inspect the darkest room, not the brightest.
- **A room that is nearly black is a defect, not a mood.** Rule: check every place at eye height after exposure settles; the walking line must be readable.
- **Auto exposure needs time before a still means anything.** In headless checks, advance several frames with a large time step before capturing, or the frame is under-exposed and misleading.
- **Headless software rendering works for checks** (seconds per frame) by holding the animation loop and calling the renderer directly, then reading the canvas. Page-level screenshots time out.
- **Blender runs headless from Python in a cloud container** (`pip install bpy`), including Cycles baking and glTF export, on processor only. Verified with a small render; not yet verified at full-scene scale.
- **CC0 scan libraries download cleanly as full material sets** (colour, normal, roughness, opacity) once their hosts are allowed.
- **Owner preferences:** must run in a browser and on phones; realism should feel "mysterious and breathtaking"; start new environments fresh rather than patching old ones; directions should be forward-looking, not history.

## 2026-12-14 (second project: a 120 m desert hangar under a round roof opening, matched to film stills)

- **Scale from a reference still: take one standing figure as 1.75 m and measure everything else in figure-heights.** That gave a 52 m opening, a 17 m ceiling and a 120 m hall, and the first eye-height frame already matched the reference composition. Write the numbers in one table (`defs.js`) so every script reads them. These are estimates, not measurements; say so.
- **A space lit only by one pool of sunlight needs far more bake samples than a windowed room.** At 40 samples per texel the walls were blocky speckle that looked like a bad texture; at 110-160 with the edge-aware smooth they were clean. Diagnose noise before touching materials: speckle that follows light-map texels is the bake, not the photograph.
- **Inside-only rooms built from single quads: check the winding of every face.** All five faces of each side room faced outwards, so the rooms rendered as bright windows onto the sky. A frame showed it at once; the build log did not.
- **Photo sets have their own contrast, and a big quiet space wants less of it.** A per-layer contrast factor applied at load (pull each channel towards the layer mean, 0.3-0.6) kept the stains but stopped the floor reading as mud. Cheaper than hunting for a calmer photograph.
- **Auto exposure by log-average burns out a small bright region in a dark frame.** Adding a peak term to the meter (4th-power mean of the samples, times ~0.1, as a floor on the metered value) kept colour in the sunlit floor while the shade stayed readable.
- **Open-air geometry seen through a roof opening needs its own aerial haze.** The interior haze march stops at the roof; without a distance tint the cliff looked like a saturated cut-out. A simple exponential mix towards sunlit-dust colour above roof level fixed it.
- **Cliffs: large rounded masses plus vertical flutes read as rock; stepped ledges with noise read as ripples from below.** Judge exterior geometry from the floor, where it will be seen, not from a free camera.
- **Masonry joints are cheaper and sharper in the shader than in geometry or texture**: block and ring layouts computed from world position, with a per-block tone and a per-block offset into the photograph (add the offset after taking the UV derivatives, or mip selection breaks at every joint).
- **A long thin tail boom plus blades laid back along it reads as a helicopter.** For an insect-like flyer: short deep tail, faceted wedge cabin, blades fanned a few degrees and feathered so their pale faces show from the side.
- **Dust motes**: 42,000 points wrapped in a 36 m box round the camera, each sampling the sun shadow map in the vertex shader, additive, 1-6 px. Almost free, and it is what makes the light shaft feel like air.
- **Phones**: a 512 px copy of every photo set in `tex/s/` (2 MB against 25 MB) chosen by the quality tier; the world file is shared.
- **Delivery in a cloud session**: a multi-file artifact gives the owner a link that runs at once; query strings do not reach the page there, so defaults must be right without them.
- **Composed views** (number keys, long lens, slow drift, 2.39:1 bars) let a visitor see the reference framings; give them buttons too, since phones have no number keys.

## 2026-12-14 (same project, second pass after the owner's review)

- **Owner feedback on the first pass:** objects looked low-poly and fake, the rock above looked fake and repeating, the floor did not read as sand-swept, the interface was reused from an earlier project. Rule: never ship a new environment in an old project's interface, names or debug hooks; grep for the old names before delivery.
- **Hard-surface objects built from flat quads read as low-poly however many there are.** What fixed the flyer: chamfer every section corner (a narrow facet between the wide ones), give every skin plate its own raised face with a bevel (9 mm proud, 22 mm bevel) so seams shade, turn round parts on a lathe at 18-28 segments, and add the second level of parts (joint discs, rams with bright rods, bellows, clamp rings, hoops at the frames). Remove props that cannot be brought to that level; an empty floor beats a fake crate.
- **Weathered sandstone is folded noise the right way round.** `|2n-1|` gives rounded swellings with sharp creases (rock); `1-|2n-1|` gives sharp ridges with round pits (a cratered moon). Three scales (25 m domes, 8 m lobes flatter than wide, 2.5 m detail), domain-warped, darkened in the creases per vertex, on a 420 x 120 grid. The photograph goes on at true scale with low contrast (0.3); form and baked light carry the look, so nothing repeats.
- **A sand-swept floor is not a tiled floor with sand patches.** The disc became one unjointed sand surface with cloud-scale mottling (two noise scales, one stretched along the wind) and faint ripples near the eye; the stone floor kept only concentric ring joints and a soft-edged sand overlay (smoothstep 0.44-0.86, not a hard threshold) that thickens round the disc.
- **Lens ghosts from the bright opening read as a floating ellipse in the hall.** Removed; keep only the glow and star.
- **Removing a material from the table after a bake shifts every index in the baked file.** Change the table, then bake; never the other way round.
