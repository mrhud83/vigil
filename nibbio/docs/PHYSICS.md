# Flight physics

Code: `src/flight/`. Checks: `node tools/flight/test.mjs` (all numbers below come from it, on the shared build container). Body axes: x right, y up, z back. SI units.

## What is solved
A rigid frame of 118.6 kg (pilot 66 kg on a sliding cradle), two elastic wings and a movable tail, at 240 steps a second (`tuning.hz`, 120 for phones). Frame times do not change the step; what is drawn is interpolated between steps.

| Part | Equation or method |
|---|---|
| Frame | m a = F + m g, dL/dt = T - w x L, semi-implicit. Mass, centre and inertia recomputed each step from pilot position and wing pose. Quaternion attitude |
| Air on the wing | 9 strips a wing. Each sees translation + rotation + flapping + bending + twisting + wind + induced flow. Lift square to the local wind (that tilt is the induced drag), drag along it |
| Section | attached: Cl = 5.78 (a + camber), camber billows with load. Separated: flat plate, Cn from Hoerner. Blend by a separation variable x with its own lag (Goman-Khrabrov) |
| Unsteady lift | Wagner's function, R. T. Jones' two exponentials (0.165, 0.0455; 0.335, 0.3). Added mass pi/4 rho c^2 per metre. Pitch-rate moment pi/8 rho U c^3 (Theodorsen) |
| Induced flow | lifting line: 18 horseshoe vortices, part of the inner circulation carried over the open middle |
| Ground effect | induced flow times r/(1+r), r = (16 h/b)^2 (McCormick) |
| Air density | standard atmosphere with height |
| Bending, twist | poles as tapered cantilevers from `rig.js`; 3 bending and 2 twist modes a wing, solved implicitly in symmetric and antisymmetric pairs, frame recoil included |
| Tail | low aspect ratio plate (Polhamus: potential + vortex lift) in the wing's delayed downwash; hooped sides as a low fin |
| Beating | cranks drive the hinges through a stiff rope, limited in torque and power. Quick downstroke (39 % of the beat), slower feathered recovery. A wound spring carries the mean lift. Thrust is only what the strips produce |
| Cloth | position-based dynamics (XPBD) with small steps: 24 x 14 nodes a wing, 9 x 16 on the tail, laced to the ribs. Pressure from the strip loads, plus travelling ripples that grow when the load goes slack, in dives and in the stall |
| Wind | `wind.js`: log profile, slope lift from the terrain gradient, sun-fed thermals leaning with the wind, 16-wave divergence-free turbulence, tower wakes. A pure function of place and time |

Dihedral effect, adverse yaw, sideslip, stall and spiral are results, not rules.

## Measured
| | |
|---|---|
| Trimmed glide, still air | 12.0 m/s, sink 1.39 m/s, ratio 8.6 (target 11-14, 1.2-1.8, 7-9) |
| Other speeds, L/D | 10.5: 6.4, 13: 8.7, 15: 8.1, 18: 6.9 |
| 45 degree turn | 46.0 deg, 14.2 m/s, 1.42 g, slip 2.9 deg, radius 20.5 m; V^2/(g tan bank) gives 20.0 m |
| Stall, assist off | slows to 7.0 m/s, 15 % separated, recovers by itself in 26 m |
| Stick held back, assist on | never below 9.8 m/s |
| Dive | 24.5 m/s after 6 s, pull-up 2.2 g, cloth load up to 549 N per metre of span |
| Tips | droop 5.0 cm at rest, 15.8 cm up at 1 g, 28.8 cm at 2 g, about 0.9 m while beating. First bending 3.0 Hz, twist 8.4 Hz |
| Beating, normal | 0.67 m/s climb, 1.00 beat/s, 5.5 kW mean and 15 kW peak at the hinges |
| Beating, hard | 1.45 m/s climb, 1.08 beats/s, 7.4 kW mean, 19 kW peak |
| Ground effect at 1.2 m | ratio 8.56 to 8.91, lift +3.1 % |
| Energy | glide closes to 0.0 %, turning dive 2.9 %, beating 7.4 % of the energy passed through. The gap is loss in the implicit drive; it halves when the step halves (11.0, 5.5, 2.6 kJ in 20 s at 240, 480, 960 Hz) |
| Monte Ceceri to the dome | midday. Straight glide: arrives in 8.1 min, only 18 m above the ground (below the roofs of a real street). Circling in lift: 11.6 min, 158 m up. Beating when low: 8.1 min, 78 s of work. Low sun: the circling pilot needs 13 to 16 min |
| Avoidance, hands off | 8 runs at Monte Ceceri: no contact, lowest 3.9 m. 9 runs at an 80 m wall: closest 8.6 m |
| Soak | 10 min of random stick at 30, 60 and 144 fps: no blow-ups, no rescues, fastest 33 m/s. Ground bumps peak at 13 to 16 g |
| Cost at 60 fps | whole step 1.05 ms a frame, cloth 0.73 ms (best of 8 batches). A busy moment on the shared container gave cloth 1.51 ms |
| Replay | two replays identical to the bit, forwards, backwards and at 1/768 s; replay against the live flight within 0.01 mm |

## Tuned, not physical
1. **`gain` 2.6.** Cloth surfaces work as if the air were 2.6 times denser. With real air this weight and wing area must fly at about 18 m/s and sinks about 2.7 m/s at a ratio of 6.7. This is the one large liberty; everything else then follows from equations.
2. **Balance.** The machine as drawn is tail heavy. The model moves the balance point 0.20 m forward.
3. **Tail.** Lift slope x 5.5 and fin area x 2.6. The drawn tail is too small to steady the machine.
4. **Legs.** A fit adult gives about 0.3 kW for minutes and 1 kW for seconds. Here it is 5.5 to 7.4 kW.
5. **Wood.** Bending 2.4 times softer than solid poles (lashed joints, and so the bow can be seen), twist 1.1 times.
6. **Section.** 20 % of the camber moment kept; ropes that hold the hem up when the cloth luffs (`luff`) end a dive. 70 % of the inner circulation carried over the open middle.
7. **Kind air.** Thermals are stronger than April usually gives, the sink around them is halved, and lift does not die at sunset. Places of the thermals are plausible, not recorded.
8. **Helping hand.** Near ground and walls an extra updraft of up to 3.2 m/s and a lean away (`flight.assist.avoid`). After 3.5 s on the ground, tangled or upside down, `state.fade` rises and the machine is back in the air. The takes were flown without any of this.
9. **Assist** (`flight.setAssist`). Holds attitude and limits bank to 48 degrees and slow flight, using only cradle, ropes and tail. Off = stick straight to the cradle. Without it a full dive can tuck the machine onto its back, as with early hang gliders.

## Found by the tests
Without the pitch-rate moment the wings fluttered and the machine broke away in 19 of 24 gusty dives above 25 m/s. With it: none.

## Takes
`node tools/flight/takes.mjs` flies and saves `data/florence/takes/{duomo,arno,dive,climb}.json` (24-28 s, about 0.6 MB each) with the same stick inputs a visitor has. Loads and wing shape are stored at 60 and 30 Hz; cloth is recomputed on its own 240 Hz clock, so any moment can be asked for in any order. Clearance was checked against the landmark boxes only (nearest: 20 m, Ponte Vecchio), not against ordinary houses and towers.

## Using it
`createFlight({ rig, heightAt, windField, hit, sunDir })`, `step(dt, input)`, `reset(spawn)`, `setAssist(bool)`, `record()`, `stop()`, `play(take, t)`. Leave `windField` out and one is made from `heightAt`. `windField.core(windField.thermals[i], y)` gives the middle of a thermal, a good place for circling birds.
