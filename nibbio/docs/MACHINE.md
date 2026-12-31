# The flying machine ("Nibbio"): parts and proportions

Built from the owner's pictures as visual references only. All geometry is original (`src/craft/parts.js`), all dimensions live in `src/craft/rig.js`.

## How it was measured
- Seven renders (side, desert, low sun, field with tree, field with grass, hand, front) were solved together as photographs of one mirror-symmetric object: 28 marked points, 7 cameras (`tools/craft/measure_refs.py`).
- Scale: the wooden pilot is taken as a 1.75 m person (chin to crown 0.24 m).
- Mean distance between marked and solved points, in pixels of a 1600 px picture: front 8, field with tree 9, field with grass 10, low sun 11, side 13, desert 29, hand 33. Read the sizes below as good to about 2 cm near the pilot and 5 to 8 cm at the wing tips. The renders do not all show the wings in exactly the same position.
- The mountain render shows the aerial screw, a different machine; it was not used. The barn picture sets structure, wear and colour, not size: its perspective does not match the renders.

## Frame of reference
+x right wing, +y up, -z forward, origin at the design centre of mass. The renders show the wings swung 0.22 rad forward of the cruise position (`sweep = -0.22`).

| Part | Count | Size in the model | Compared with the pilot (1.75 m) | Seen in |
|---|---|---|---|---|
| Span | | 6.67 m at rest | 3.8 | all |
| Length, front block to tail tip | | 2.8 m | 1.6 | side, desert |
| Root poles, crossing side by side over the shoulders | 2 | 80 mm thick, 95 mm apart, cut end 0.62 m past the centre | | hand, tree, barn |
| Leading spar with gull kink | 2 | 76 to 32 mm, rises to x 1.4 m, then falls to a pointed tip | | side, desert, barn |
| Mid spar, under the ribs, free end past the last rib | 2 | 68 to 40 mm | | side, desert, barn |
| Ribs, laced, with bare points behind the hem | 7 and a tip pole per wing | 27 to 15 mm; bare for the last eighth | | desert, side |
| Guide cords from spar peg to rib point, with wooden toggles | 7 per wing | 6.4 mm | | side, hand, grass |
| Great lashing at the wing joint | 1 per wing | x 0.70 to 0.77 m, 5 + 3 turns of 12 mm rope, wedge and pegs | | hand, grass, barn |
| Rust-red collars | 2 per wing, one on each post | 30 mm wide | | barn |
| Red strap battens under the cloth | 3 per wing | 33 mm wide | | barn |
| Posts from pole to hand bar | 2 | 43 mm thick, foot at x 0.245, top at x 0.305 | | all |
| Head hoop | 1 | 0.36 m wide, band 42 mm | head width x 2.1 | hand, low sun, tree |
| Breast board: hewn front block with staples, side rails, planks | 1 | 0.33 m wide, 0.66 m long, 90 mm deep | | hand, low sun, tree |
| Hand bar with winding drums, washers, pegs | 1 | 1.09 m long, 52 mm thick | 0.62 | front, hand |
| Side straps from board to hand bar | 2 | 52 mm band iron | | side, grass |
| Hanging rods with flared rollers | 2 | at x 0.205, down to y -0.415 | | side, front |
| Toothed wheels with pinions | 2 pairs | 150 and 68 mm, 14 and 7 teeth | | barn |
| Tail: twin ridge poles, two lower rails, three bows, arched frame | 1 | 2.12 m long, 0.48 m wide | 1.2 | side, desert |
| Centre stirrup: ridge block and two bent-wood hoops round the poles | 1 | 0.24 m long | | hand, tree |

## Pilot
Turned and carved wood, 17 moving segments with closed hands: egg-shaped head with only a nose ridge and brow, ribcage with a pinned side seam, dark leather waist, leather and iron plates at the joints, harness belts, curved back iron. Arms and legs are solved from the grips and stirrups backwards, so hands and feet stay in place in every position.

## What moves
Wing beat, sweep, bending and twist along nine stations per wing; ribs, stitching and toggles ride on the simulated cloth; cords re-aim and sag when slack; posts slide in their rings; drums, wheels, pinions and rollers turn with the ropes; the pilot shifts weight, pedals, rocks the hand bar and turns his head.

## Added by us (not visible in the pictures, needed for a working machine)
Two driving ropes per side from the root poles to the drums, foot ropes from the rollers to the stirrups, and the turning direction of the wheel train.

## Detail levels
See the table at the end of this file for triangles and texture sizes.
