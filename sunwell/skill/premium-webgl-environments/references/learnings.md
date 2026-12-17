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

## 2026-12-14 (same project, third pass: the owner asked for the rim to match exactly and the space to read bigger and wider)

- **Owner feedback:** "make sure the rim is the exact same" and "the references make the area look bigger, wider". The first two passes had taken the rim's profile from one still and guessed the rest.
- **Read the section of a key feature from every still before modelling it, and write the profile down.** One still looked across at the rim, one looked up from the floor, one was concept art; only together did they give the section: flat slab, low panelled fascia, a smooth cove sweeping up to a sharp rim, a sunlit fascia with long slots, then courses of large blocks stepping back. A random "stepped shaft" was not a match and the owner saw it at once.
- **Scale check from two stills, not one.** Measuring the sunlit pool against the figures in a second still gave an opening of about 76 m, not 52 m, and a hall of 180 m. Wider and lower is what made it read as vast; raising the ceiling would not have.
- **Parametrise every radius from the start.** Widening the hall meant chasing hard-coded numbers through the floor, bays, colliders, cliff, drone limits, mote cut-off and composed views. Derive all of them from the constants table.
- **Smooth cast concrete needs a material with no joint pattern.** The shader's block joints on a cove or slab read as bathroom tile; a second entry in the material table with the same photograph and joints off fixed it. Add new materials at the end of the table so existing indices stay.
- **A higher sun keeps the pool of light concentric with the opening** (72 degrees here); the offset is rim height over tan(elevation), and the landing disc must be wider than opening plus offset.

## 2026-12-14 (same project, fourth pass)

- **Owner feedback:** the rim was still far too slight ("way more massive", "note how the rim slopes downward", "look how tiny the people are"); match the stills' colour tone; less camera bounce when running; use real rock, "I don't want tiling"; touch controls as bare rings (walk ring on the right, two small rings on the left to rise and descend); offer camera lenses.
- **Ask "is there a real scan of this?" before generating terrain.** Poly Haven's Namaqualand cliffs and boulders (CC0 photogrammetry) set at 13-28 times scanned size made a canyon wall that noise never did, and each scan carries its own unique texture, so nothing tiles. The engine's model path (`world/models.js`, `tools/prep-model.mjs`) already supported it. Mirror, rescale and turn each instance so no two read alike.
- **Scan albedo is rarely the tone the scene wants and vertex tint tops out at 2.** Re-tone the albedo map itself (gain to a target linear mean, part-desaturate, tint) and record that in the licence table.
- **Match a grade by measuring, not by eye.** Sample mean RGB of the same regions (pool, lit rim, wall, shaded floor, ceiling) in the still and in the frame. Here it showed the haze was twice too bright, the blacks crushed and over-warm, the highlights too white: the fix was half the haze density, lifted neutral blacks, amber mids and a cream roll-off at the top.
- **Massiveness is section depth.** The rim only read as vast once the slope was 20 m wide and 8 m high and the shaft above it 16 m deep in 5-6 m courses; a 2-3 m parapet reads as a kerb at this scale.
- **Running: steady the head.** Scale stride sway down with speed instead of up, and cap the default body motion at about 0.7.
- **Lenses** as focal lengths (14-135 mm on a 24 mm-high frame, fov = 2 atan(12/f)), look speed scaled by fov, a brief read-out on change.
- **The image helper relied on a macOS tool**; on Linux use ImageMagick `convert` (BMP3 out, JPEG back).

## 2026-12-14 (same project, fifth pass: rim correction, flight)

- **A material rule keyed on "layer" silently applies to scanned models.** Scans drew with `layer = 0`, so the wall's masonry-joint shader cut brick-sized facets into the cliffs and darkened them. It looked like a normal-map or light-map fault and was neither. Any per-material shader feature must be switched off explicitly for model vertices.
- **Read a section from the still course by course before modelling it**, and write the reading down: here, flat ceiling, low panelled band, smooth 20 m slope with two faint step rings, one plain sunlit band, two set-back courses with long raised bars, cliff close behind. Two earlier rims were built from an impression and both were wrong.
- **A big smooth surface needs a jointless material.** A masonry-joint shader on a cove or ceiling reads as bathroom tile at distance.
- **A second experience is cheapest as a second module with its own renderer and canvas** over the first, loaded on demand, sharing the builder and the scans. The baked hall cannot stretch to a 20 km desert; a small analytic stand-in of the hall is enough for the take-off.
- **Endless terrain: one noise texture sampled identically on GPU and CPU** (same bilinear fetch in both), so collision, dust and scattered rock sit exactly on the drawn ground. Nested grid rings should overlap by two cells with a tiny per-level depth bias rather than rely on skirts.
- **GLSL `smoothstep` with edge0 > edge1 is undefined**; write `1.0 - smoothstep(lo, hi, x)`.
- **Owner feedback (twice): the canyon "does not look like natural canyon rocks".** Boulder scans enlarged 13-28 times read as a pile of giant pebbles; a sea-cliff scan stepped in benches read as a mountain, not a wall. What matched the still was the cliff strip drawn out about three times more in height than in length and kept shallow: its bedding becomes the vertical flutes and stains of a sheer sandstone face. Describe the reference rock's form in words first (sheer or stepped, rounded or broken, streak direction) and pick or deform the scan to that form.
- **A mirrored instance (negative scale) flips `gl_FrontFacing`.** Flipping the normal on back faces then turns every mirrored rock black. Do not flip normals by facing on meshes that may be mirrored.

## 2026-12-16 (same project: versions, floor, scale, rotor dust)

- **Reproduce a phone screenshot at phone quality.** Ruled lines across the sunlit floor were blamed on sand ripples and joints for three rounds; they were sun-shadow acne that only appears with the phone's smaller shadow map. Render the headless check with the mobile tier before touching content.
- **Scale shadow bias by the shadow texel size**, plus a slope term for wide filter taps. A bias tuned on a 4096 map stripes on a 2048 one.
- **Commit before restoring anything.** "Go back to how it was" was misread once and overwrote uncommitted work, which then had to be replayed from the session log.
- **When the owner says "the original", show a numbered sheet of earlier frames** and let them point. Words for versions are ambiguous; they then chose parts of two versions.
- **Owner preference: the first, simpler build (tiled soffit, warm light, plain ground) beat several later "more accurate" rebuilds.** Keep each liked version on its own branch and link, and change one thing at a time from there.
- **Make a structure "more massive" by scaling the build transform, not by re-authoring.** One factor applied in the builder (floors, colliders, places and camera shots scaled with it; the vehicle left at true size) and haze density divided by the same factor kept the look and made the flyer smaller in frame.
- **Dust plumes: opaque puffs, not additive sparkle.** Tens of thousands of small additive points read as speckle; a wide even spread of big puffs read as plain haze. What worked: about ten thousand large soft points in five tight columns, premultiplied alpha (so they hide the wall behind), sun-shadow lit, shaded by which side of the column faces the sun, a lumpy sprite edge, and the haze density raised while the rotors run so the light shaft thickens.
- **Dust: thin, soft-edged, and clear of the subject.** Owner feedback on the first plumes: "too thick", a hard cut where a cloud left the sun, and the vehicle turned white. Fixes that showed in frames: a third of the opacity; sunlight for each puff averaged over nine shadow taps spread across the puff and its neighbours; half opacity in shade; no dust within a few metres of the subject.
- **A moving part cannot live in the baked world.** To animate the flyer's wings the blades were left out of the bake, built in the page from the same builder script, tagged per vertex with a wing number, rotated about their hinge in the vertex shader, dropped from the static shadow map and given an analytic shadow averaged over the shutter time. Dust then starts under each blade rather than round the hull.
- **For a film of the scene, record on the owner's machine, not in the cloud container.** With no graphics card a 1440p frame took about 11 s, so 20 s of film was nearly two hours; the owner preferred a Record button. A film mode in the page (camera moves as splines, `canvas.captureStream` + `MediaRecorder`, MP4 where supported) took minutes to add and records in real time. Show preview stills of each planned shot before rendering anything long: one shot (through the piers) was rejected on sight.
