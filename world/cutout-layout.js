// world/cutout-layout.js — layout of the alpha-tested "cutout" atlas (vegetation, cloth).
// Pure data, imported by the Node bake AND the browser (src/cutouts.js paints it).
// Conventions for every region (so geometry can attach cards correctly):
//   * "base" regions (leaves, sprigs, sprays, tufts, fronds, stalks, twigs-with-base):
//     the attachment point (petiole / stem / root) sits at the BOTTOM CENTRE of the region,
//     the free end points to the TOP.
//   * "hang" regions (roots, vine*): anchored at the TOP CENTRE, hanging down.
//   * "flat" regions (litter*, deadleaf*, twig*, mosstuft*): no attachment, lie on the ground.
//     deadleaf*: petiole at bottom centre; twig*: horizontal, centred.
// uv = [u0, v0, u1, v1] normalised, v measured from the top of the atlas.

export const CUTOUT_SIZE = 4096;

function pack(size, items, pad = 8) {
  // deterministic skyline packer (bottom-left heuristic): tallest first, then widest, then by name
  items = items.slice().sort((a, b) => b[2] - a[2] || b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const out = {}; let sky = [[0, size, 0]]; // segments [x, w, y]
  for (const [name, w0, h0] of items) {
    const w = w0 + pad, h = h0 + pad; let best = null;
    for (let i = 0; i < sky.length; i++) {
      const x = sky[i][0]; if (x + w > size) break;
      let y = 0, j = i, rem = w;
      while (rem > 0) { y = Math.max(y, sky[j][2]); rem -= sky[j][1]; j++; if (rem > 0 && j >= sky.length) { y = Infinity; break; } }
      if (y + h <= size && (!best || y < best.y || (y === best.y && x < best.x))) best = { x, y };
    }
    if (!best) throw new Error("cutout atlas overflow at " + name);
    // raise skyline under [best.x, best.x + w)
    const nx = best.x, ny = best.y + h, ns = [];
    for (const [sx, sw, sy] of sky) {
      const e = sx + sw;
      if (e <= nx || sx >= nx + w) { ns.push([sx, sw, sy]); continue; }
      if (sx < nx) ns.push([sx, nx - sx, sy]);
      if (e > nx + w) ns.push([nx + w, e - nx - w, sy]);
    }
    ns.push([nx, w, ny]); ns.sort((p, q) => p[0] - q[0]);
    sky = []; for (const sg of ns) { const l = sky[sky.length - 1]; if (l && l[2] === sg[2] && l[0] + l[1] === sg[0]) l[1] += sg[1]; else sky.push(sg); }
    const x = nx + pad / 2, y = best.y + pad / 2;
    out[name] = { x, y, w: w0, h: h0, uv: [x / size, y / size, (x + w0) / size, (y + h0) / size] };
  }
  return out;
}
const many = (p, n, w, h) => Array.from({ length: n }, (_, i) => [p + (i + 1), w, h]);

export const CUTOUT_ITEMS = [
  // ---- legacy names (same meaning as before) --------------------------------------------
  ...many('ivy', 3, 512, 512),          // ivy leaf clusters (creeping / hanging), stems toward bottom
  ...many('foliage', 2, 512, 512),      // dense tree canopy clump, roughly round
  ...many('litter', 2, 512, 512),       // scatter of dead leaves + twigs (flat on the ground)
  ...many('weed', 3, 256, 384),         // tufts, root at bottom centre (1 grass, 2 broadleaf weed, 3 seeding grass)
  ['fern', 384, 384],                   // fern clump seen from the side, root at bottom centre
  ['roots', 256, 768],                  // hanging roots (top anchored)
  ['tatter', 512, 256],                 // frayed cloth edge (top = cloth, bottom = frayed)
  // ---- single leaves (petiole at bottom centre, tip up) ---------------------------------
  ...many('ivyleaf', 8, 256, 320),      // Hedera helix: lobed juvenile + heart-shaped adult, greens, a few yellowing
  ...many('beech', 4, 192, 320),        // ovate, wavy/serrate margin, straight parallel veins
  ...many('oak', 2, 192, 320),          // rounded lobes
  ...many('maple', 2, 288, 288),        // 5-lobed palmate (sycamore)
  ...many('birch', 2, 192, 256),        // small triangular-ovate, doubly serrate
  // ---- sprigs / sprays (stem at bottom centre) ------------------------------------------
  ...many('ivysprig', 6, 384, 640),     // ivy stem segment with 5..8 leaves on petioles
  ...many('ivytip', 2, 256, 512),       // young runner tip: small bronze-green leaves, bare tendril end
  ...many('spraybeech', 4, 512, 640),   // broadleaf twig spray, 9..15 leaves (two green tones)
  ...many('sprayoak', 2, 512, 640),
  ...many('spraybirch', 2, 384, 640),   // fine drooping twig, many small leaves
  ...many('sprayautumn', 2, 512, 640),  // yellowing / ochre spray
  ...many('bare', 3, 512, 512),         // bare twig network (dead trees, winter shrubs)
  // ---- ground cover --------------------------------------------------------------------
  ...many('grass', 4, 384, 512),        // grass tufts, root at bottom centre (green, mixed, dry)
  ...many('blade', 3, 96, 512),         // single long grass blades / sedge leaves (bendable strips)
  ...many('frond', 3, 256, 768),        // single fern frond, rachis base at bottom centre
  ...many('seedhead', 3, 160, 512),     // grass / weed seed stalks
  ...many('weedleaf', 3, 192, 384),     // broad basal weed leaves (dock / plantain) with petiole
  ...many('mosstuft', 2, 384, 192),     // low moss cushions edge-on, base at bottom
  ...many('deadleaf', 10, 192, 256),    // curled dead leaves: brown, ochre, a few half-green (flat)
  ...many('twig', 4, 512, 128),         // dry fallen twigs (flat, horizontal)
  ...many('vine', 3, 192, 1024),        // hanging vine strands with small leaves (top anchored)
];

export const CUTOUT_ATLAS = pack(CUTOUT_SIZE, CUTOUT_ITEMS);
