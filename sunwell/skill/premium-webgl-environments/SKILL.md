---
name: premium-webgl-environments
description: Use whenever the user asks to create, build or improve a photoreal, realistic or premium 3D environment, world, scene, level or room that runs in a browser (three.js, WebGL, WebGPU), including browser game environments and explorable interiors, ruins or landscapes. Gives the full method - photographic surfaces, dense detail at every scale, path-traced baked light, real-time sun and atmosphere, physical interaction, sound, and phone support.
---

# Premium browser environments

This skill is a living document. It is meant to get better with every project: read it at the start, and update it at the end (see "Improving this skill").

## What decides the result

Spend effort in this order. A strong renderer on plain content looks like a tech demo; plain rendering on rich content still looks good.

1. Surface truth: photographed or scanned material at real scale on every surface.
2. Density at every scale, from the 20 m silhouette to 2 mm grit. Judge the floor first.
3. Computed light: many bounces, one strong low sun, deep shade.
4. Grounding: every object darkens and dirties what it sits on.
5. Specificity: named objects, particular damage, a story per corner.
6. Colour range, atmosphere, a camera with a body, response to touch, and stability.

## Workflow

1. **Read** `references/learnings.md` (short, newest lessons) and `references/field-guide.md` sections 1-3.
2. **Settle the brief** with the owner: setting, what the visitor does, which objects must respond. Do not start geometry without it.
3. **Re-check the fast-moving facts** in field guide section 14 (browser support, library versions, asset licences). Correct the guide if they changed.
4. **Art library first** (field guide 4-6): tiling surfaces, litter sheets, sign atlases, plants, masks. Keep a licence manifest.
5. **One room to final quality**, on desktop and phone, with interaction and sound, before any second room.
6. **Build from scripts** so the whole world regenerates: structure, then light design, then the site table and its layers, then vignettes (field guide 5).
7. **Bake static light, compute what moves** (field guide 7; `references/engine-reference.md` for a proven bake and frame pipeline).
8. **Look at frames.** After each change, render fixed eye-height views and compare with reference photographs side by side. Never report an improvement that cannot be seen in a frame.
9. **Pass the acceptance checklist** (field guide 13) and the delivery targets (field guide 11) before calling anything done.
10. **Record lessons** (below).

## Hard rules

- Metres everywhere. Enclosed rooms, thick walls.
- No surface over 2 m² stays uniform. No object floats. No edge is perfectly sharp.
- Flat photo sheets never stand alone; height comes from solid pieces on top.
- Keep the WebGL 2 path working even when targeting WebGPU.
- Phones get a separate, smaller data set and are tested on a real device before sign-off.
- Take methods from references, never their assets, code, names or layouts.
- Say what was measured and what was only assumed.

## Reference files

- `references/field-guide.md`: the full method. Representations, stack, asset sources, world building, materials, light, air and camera, interaction, sound, performance, working method, checklist. Read the relevant section before each phase.
- `references/engine-reference.md`: one proven code-only pipeline in detail (path-traced bake, frame order, shader numbers, walking mechanics).
- `references/learnings.md`: dated lessons from real projects, including the owner's preferences.

## Improving this skill

At the end of a session, add what was learned (with evidence) to `references/learnings.md`, fix any guide fact that proved wrong, and give the owner the updated folder as a zip.
