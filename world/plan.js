// world/plan.js — the shared plan of the cathedral. Every zone builds to these numbers so walls, floors and openings meet.
// Axes: +x east, +y up, +z north. The building's long axis runs south -> north: great front at the south, apse at the north.
// The sun is low (16 deg) and almost due south: light travels along about (-0.07, -0.28, +0.96). It pours through the great
// south window and runs the whole length of the nave: an opening edge 1 m up throws its light 3.4 m north.
// Four zones, split by PLANES (never build across a plane unless a note here says so):
//   nave    : z < 0,  -0.6 < y < 10.2   (ground level of the nave, aisles, south front, porch and tower bases)
//   heights : z < 0,  y > 10.2          (aisle galleries, clerestory, roof walks, the nave vault, the two front towers above y 10.2)
//   choir   : z > 0,  y > -0.6          (crossing, transepts, choir, ambulatory, apse, lantern tower: all levels)
//   crypt   : y < -0.6                  (everything underground, plus the sunken areaway east of the nave which is open to the sky)
export const P = {
  FLOOR: 0, SPLIT_Y: 10.2, SPLIT_Z: 0, UNDER: -0.6,
  // ---- levels
  GALLERY_Y: 11.0,        // floor of the galleries over the aisles (slab y 10.2..11 built by HEIGHTS)
  ROOFWALK_Y: 21.0,       // open-air walk on the aisle-gallery roofs, outside the clerestory windows (slab 20.2..21, HEIGHTS)
  VAULT_SPRING: 24, VAULT_CROWN: 30,   // nave / choir high vault underside (roof structure above, top about y 32)
  CRYPT_Y: -6.4, CRYPT_CEIL: -1.4,     // crypt floor; highest point of crypt ceilings (crypt builds its ceiling solid up to y = -0.6)
  // ---- nave (z -56..0)
  NAVE: { x0: -8, x1: 8, z0: -56, z1: 0 },                 // clear width between pier faces
  AISLE: { w0: 10, w1: 17 },                               // each aisle is clear from |x| = 10 to 17
  WALL_OUT: 18.5,                                          // outer face of the aisle walls (walls |x| 17..18.5)
  // arcade piers: 2 x 2 m in plan, centred at x = +-9 and each z below; they run from the floor to the vault spring.
  // NAVE builds them for y < 10.2, HEIGHTS continues the same section above (same footprint: x 8..10, z c-1..c+1).
  PIER_Z: [-48, -40, -32, -24, -16, -8],
  // ---- south front: wall z -57.5..-56 across x -18.5..18.5. NAVE builds it below y 10.2 (portal, aisle-end windows, tower doors), HEIGHTS above.
  FRONT: { z0: -57.5, z1: -56 },
  PORTAL: { x0: -3, x1: 3, y1: 9 },                        // the great door, nave <-> porch
  GREAT_WINDOW: { x0: -6.5, x1: 6.5, y0: 11.5, y1: 27.5 }, // HEIGHTS: the shattered sun-lattice window over the portal; the nave's main light
  // ---- porch terrace and towers, south of the front (z -66..-57.5)
  PORCH: { x0: -10.5, x1: 10.5, z0: -66, z1: -57.5 },      // open terrace at y 0 on a high plinth: beyond its parapet there is only the park panorama
  TOWER_W: { x0: -18.5, x1: -10.5, z0: -66, z1: -57.5 }, TOWER_E: { x0: 10.5, x1: 18.5, z0: -66, z1: -57.5 },   // outer faces; walls 1.3 m thick
  TOWER_TOP: 38,
  TOWER_DOOR: { x0: 13.2, x1: 14.8, h: 2.7 },              // mirrored for the west tower (x -14.8..-13.2): through the front wall, aisle <-> tower,
                                                           // at y 0 (NAVE cuts it) and again at y 11 onto the aisle gallery (HEIGHTS cuts it)
  // Each tower holds a spiral stair. The well is the whole tower interior. NAVE builds the flights from y 0 up to a landing at exactly y = 10.2
  // in the tower's north-east quadrant (east tower: x 14.5..17.2, z -61..-58.8; west tower mirrored) and HEIGHTS continues from that landing.
  // ---- crossing, transepts, choir (CHOIR zone, z >= 0)
  CROSSING: { x0: -8, x1: 8, z0: 0, z1: 18 },
  CROSSING_PIERS: [[-9.5, 1.5], [9.5, 1.5], [-9.5, 16.5], [9.5, 16.5]],    // 3 x 3 m, floor to lantern
  // At the plane z = 0 these are open (no wall): the nave at full height (x -8..8, y 0..VAULT), the aisles (|x| 10..17, y 0..9),
  // the aisle galleries (|x| 10..17, y 11..19). CHOIR builds the wall z -0.75..0.75 for |x| > 18.5 (the transept south walls, with the big sunlit windows)
  // and the spandrels over those openings for |x| 10..18.5 above y 9 (to 10.2) and above y 19; HEIGHTS builds nothing at z > -0.75 there.
  TRANSEPT: { x0: 10, x1: 34, z0: 1, z1: 17, wall: 35.5 }, // clear interior of the east arm (west arm mirrored); outer face |x| = 35.5; h about 26
  CHOIR: { x0: -8, x1: 8, z0: 18, z1: 38 }, APSE: { cx: 0, cz: 38, r: 8, ambulatory: 17, wall: 18.5 },   // semicircular end: outer face radius 18.5 -> z up to 56.5
  LANTERN_TOP: 46,
  // ---- openings through the ground floor (the zone above leaves the hole in its floor; CRYPT builds what goes down it and the hole's lining below y -0.6)
  HOLE_NAVE: { x0: -6, x1: 3, z0: -31, z1: -22 },          // the nave floor has fallen in: a rubble slope (built by CRYPT, up to y 0) you can climb both ways
  HOLE_STAIR: { x0: 20, x1: 30, z0: 3.5, z1: 6.5 },        // east transept: a straight stair, y 0 at x = 30 down to CRYPT_Y at x = 20
  HOLE_SECRET: { x0: -1.2, x1: 1.2, z0: 44, z1: 46.4 },    // inside the plinth of the colossus in the apse: a tight stair found only from below, or behind the plinth
  GRATE: { x0: -2, x1: 2, z0: 7, z1: 11 },                 // crossing floor: an iron grating (CHOIR builds it, walkable) over a crypt shaft (CRYPT builds the shaft)
  // ---- crypt extent (clear interior, CRYPT decides the rooms): under the choir and crossing x -17..17, z 0..55, the east transept x 10..34, z 1..17,
  //      and a spine passage under the nave x -2.5..2.5, z -45..0 that passes under HOLE_NAVE. Nothing of the crypt may rise above y = -0.6
  //      except inside the holes above and in the areaway.
  // AREAWAY: a sunken court open to the sky, east of the nave aisle and south of the east transept: x 18.5..35.5, z -9.5..-0.75, floor CRYPT_Y.
  //      CRYPT builds its floor, its retaining walls (east x 35.5..36.5, south z -10.5..-9.5, up to y 1.1 as a parapet) and whatever grows in it.
  //      The aisle wall (NAVE, west side) and the transept south wall (CHOIR, north side) stand above it: NAVE and CHOIR carry their own wall
  //      faces down to y = -0.6 only; CRYPT builds the wall faces of the areaway below y = -0.6 on all four sides, including the crypt's
  //      lunette windows through the north side (under the transept wall) where the low sun comes in.
  AREAWAY: { x0: 18.5, x1: 35.5, z0: -9.5, z1: -0.75 },
  // ---- outside: nobody walks there. A grass apron at y = -1.2 (NAVE: z < 0; CHOIR: z > 0) runs 14 m out from the walls, with real planting
  //      close to the windows; beyond it the photographed park panorama. West of the building mirrors east except there is no areaway.
  APRON_Y: -1.2,
};
