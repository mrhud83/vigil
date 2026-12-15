// Reshape the packed exterior once, before all depth, probe and colour passes.
import { H, MAT, SUN_DIR } from '../world/defs.js';
import { rng } from '../world/kit.js';

const key = (x, y, z) => Math.round(x * 1000) + ',' + Math.round(y * 1000) + ',' + Math.round(z * 1000);

function fracturedBlocks() {
  const stones = new Map(), rand = rng(31), mid = Math.atan2(-SUN_DIR[2], -SUN_DIR[0]);
  // Recover each loose block's original sample directions. Shared boundaries
  // on the embedded cliff have different coordinates and are left intact.
  for (let i = 0; i < 46; i++) {
    const a = mid + (rand() - .5) * 3.6, r = (33.5 + rand() * 7) * H.R_OC / 26;
    const size = (.5 + rand() * rand() * 2.6) * 1.25;
    rand(); // original stone tint
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, jitter = rng(i + 5), cut = rng(209 + i);
    const theta = cut() * 2 * Math.PI, cs = Math.cos(theta), sn = Math.sin(theta);
    const width = .70 + .48 * cut(), thickness = .42 + .47 * cut(), dip = .34 * (cut() - .5);
    const end = .58 + .22 * cut(), top = .46 + .3 * cut();
    for (let j = 0; j <= 8; j++) for (let k = 0; k < 16; k++) {
      const wave = 1 + (jitter() - .5) * .32, old = j === 0 || j === 8 ? 1 : wave;
      const lat = Math.PI * j / 8, lon = Math.PI * k / 8;
      const x = Math.sin(lat) * Math.cos(lon), y = Math.cos(lat), z = Math.sin(lat) * Math.sin(lon);
      const id = key(cx + size*x*old, H.Y_TOP + size*(.18 + .62*y*old), cz + size*.85*z*old);
      // Truncate the parent ellipsoid against three joint planes. Leave a
      // weathered corner and a dipped bed surface on each fractured fragment.
      const radius = (1 + .17*(old-1)) / Math.max(.92, (x+.16*z)/end, (y+dip*x)/top, (-z+.25*x)/.72);
      const u = x*size*radius*1.22, v = z*size*radius*width;
      stones.set(id, [cx + u*cs - v*sn, H.Y_TOP + size*(.10 + y*radius*thickness), cz + u*sn + v*cs]);
    }
  }
  return stones;
}

function cliffPosition(x, y, z) {
  const r = Math.hypot(x,z), a = Math.atan2(z,x), h = y-H.Y_TOP;
  const nearOffset = r - (69 + .26*h), farOffset = r - (173 + .35*h);
  // Joint sets cut across the bedding. Broad, oblique planes meet at narrow
  // gullies while isolated shoulders keep more of the original erosion.
  const fault = Math.abs(Math.sin(7*a + .009*h + .66*Math.sin(3*a)));
  const spur = Math.abs(Math.sin(12*a - .015*h + .8*Math.cos(2*a)));
  const ledge = 1 / (1 + Math.exp(-(h - 23 - 9*Math.sin(3*a)) * .58));
  const relief = 13*fault + 4*spur + 3.4*ledge - 10;
  const shape = offset => Math.exp(-Math.pow(offset/24, 4)) * (relief - .49*offset);
  const rn = r + shape(nearOffset) + shape(farOffset);
  // A continuous height transform keeps the silhouette joined to its back slope.
  const rise = 1.17 + .12*Math.cos(2*a-.5) + .10*Math.sin(5*a+.3);
  return [x*rn/r, H.Y_TOP + h*rise, z*rn/r];
}

export function shapeSandstone(geo) {
  const p = geo.attributes.position.array, n = geo.attributes.aNrm.array, mt = geo.attributes.aMT.array;
  const indices = geo.index.array, blocks = fracturedBlocks(), normals = new Map(), joins = new Map();
  for (let i=0; i<p.length/3; i++) {
    const j=i*3, x=p[j], y=p[j+1], z=p[j+2];
    if (mt[i*4] !== MAT.ROCK || y < H.Y_TOP-4) continue;
    const id=key(x,y,z), block=blocks.get(id);
    const target=block || cliffPosition(x,y,z);
    p.set(target,j);
    if (!normals.has(id)) normals.set(id,[0,0,0]);
    joins.set(i,normals.get(id));
  }
  for (let j=0; j<indices.length; j+=3) {
    const a=indices[j], b=indices[j+1], c=indices[j+2];
    if (!joins.has(a) || !joins.has(b) || !joins.has(c)) continue;
    const i=3*a, k=3*b, l=3*c;
    const ux=p[k]-p[i], uy=p[k+1]-p[i+1], uz=p[k+2]-p[i+2];
    const vx=p[l]-p[i], vy=p[l+1]-p[i+1], vz=p[l+2]-p[i+2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    for (const v of [a,b,c]) {
      const sum=joins.get(v); sum[0]+=nx; sum[1]+=ny; sum[2]+=nz;
    }
  }
  for (const [i,sum] of joins) {
    const length=Math.hypot(...sum);
    if (length < 1e-8) continue;
    const k=4*i;
    // The source includes both winding conventions on smooth-shaded stones.
    const sign = sum[0]*n[k]+sum[1]*n[k+1]+sum[2]*n[k+2] < 0 ? -1 : 1;
    for (let d=0;d<3;d++) n[k+d]=Math.round(sum[d]*sign*127/length);
  }
}
