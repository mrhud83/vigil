# Sources and licences
three.js r188 (MIT), `vendor/`.

## machine
- Geometry of the machine and pilot: original, generated in `src/craft/`. No model from Sketchfab, TurboSquid or any other library was used. The owner's renders in `/home/user/data/refs/machine/` were looked at and measured only.
- Photographs, all CC0 from Poly Haven (polyhaven.com), 4K sets: `rough_wood` (timber, rope yarn), `oak_veneer_01` and `teak_veneer` (pilot), `rust_coarse_01` and `metal_plate_02` (iron, cloth stains), `fabric_leather_02` (leather, cloth grime), `hessian_380` (linen weave).
- They were recoloured to the average colours measured in the owner's pictures and rebuilt into `tex/craft/` by `tools/craft/author_textures.py`. Stains, seams, patches, stitch holes and folds on the three cloth sheets are drawn by that script on the true rib lines.

## flight
- All code in `src/flight/` is original. No data or models were taken from elsewhere. The methods are textbook ones, named in `docs/PHYSICS.md` and written from general knowledge, not checked against the original papers for this project.
- The takes in `data/florence/takes/` were flown by our own autopilot in our own physics. The ground they were flown over is the city terrain in `data/florence/terrain/`.
