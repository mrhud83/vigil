// Reshape the packed exterior once, before all depth, probe and colour passes.
import { H, MAT, SUN_DIR } from '../world/defs.js';
import { noise3 } from '../world/lib.js';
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
  const r = Math.hypot(x,z), h = y-H.Y_TOP;
  // Sample in metres, so fractures stop and change direction on each face.
  // Retain a little of the original eroded relief between the major fractures.
  const bench=noise3(x*.025, h*.014, z*.025);
  const fissure=noise3(x*.068+h*.010, h*.009, z*.061-h*.007);
  const strata=noise3(x*.043, h*.12+bench*.55, z*.033);
  const crest=noise3(x*.008, 4.1, z*.008);
  const relief=(bench-.5)*14 + Math.max(0, .30-Math.abs(fissure-.45))*16
               + (strata-.5)*(1.1+3.2*bench);
  const shape = offset => Math.exp(-Math.pow(offset/26, 4))*(relief-.76*offset);
  const rn=r+shape(r-69-.26*h)+shape(r-173-.35*h);
  return [x*rn/r,H.Y_TOP+h*(1.19+.19*crest),z*rn/r];
}

export function shapeSandstone(geo) {
  const p = geo.attributes.position.array, n = geo.attributes.aNrm.array, mt = geo.attributes.aMT.array;
  const indices = geo.index.array, blocks = fracturedBlocks(), normals = new Map(), joins = new Map();
  for (let i=0; i<p.length/3; i++) {
    const j=i*3, x=p[j], y=p[j+1], z=p[j+2];
    // Windblown sand rises into the rockfall and buries the scanned cut faces.
    const radius = Math.hypot(x,z);
    if (mt[i*4] === MAT.SAND && Math.abs(y-H.Y_TOP)<.02 && radius>59) {
      p[j+1] += Math.min(30,Math.max(0,radius-64)*.12);
      if (radius>310) { p[j] *= 2.9; p[j+2] *= 2.9; }
    }
    if (mt[i*4] !== MAT.ROCK || y < H.Y_TOP-4) continue;
    const id=key(x,y,z), block=blocks.get(id);
    const target=block || cliffPosition(x,y,z);
    // Leave a broad apron of sand between the aperture and the first rockfall.
    // Push the skyline farther out than the talus so the two move at different rates.
    const scale = block ? 2.15 : 4.05;
    p[j] = target[0] * scale;
    p[j+1] = H.Y_TOP + (target[1] - H.Y_TOP) * (block ? 3.1 : 3.15);
    p[j+2] = target[2] * scale;
    if (!block) {
      // Weathering opens vertical joints and leaves irregular buttresses and
      // ledges. The wall tapers into the sand at the ends of its arc.
      const angle = Math.atan2(z,x);
      const origin = Math.atan2(-SUN_DIR[2],-SUN_DIR[0]);
      const arc = Math.abs(Math.atan2(Math.sin(angle-origin),Math.cos(angle-origin)));
      const radial = Math.hypot(target[0],target[2]);
      const toe = Math.max(0, 1-Math.max(0,target[1]-H.Y_TOP)/22);
      const joint = noise3(Math.cos(angle)*7, 5.8, Math.sin(angle)*7);
      const taper = Math.max(0,Math.min(1,(2.88-arc)/.43));
      p[j+1] = H.Y_TOP - 2.5 + (p[j+1]-H.Y_TOP) * taper * (.93+.14*joint);
      const buttress = (joint-.5)*25 - toe*toe*(8+18*joint);
      p[j] += target[0]/radial*buttress;
      p[j+2] += target[2]/radial*buttress;
    }
    if (!block) {
      // The packed vertex colours described creases in the former wall.
      const mineral=noise3(x*.024,y*.055,z*.027);
      mt[i*4+1]=Math.round(120+11*mineral);
      mt[i*4+2]=Math.round(117+10*mineral);
      mt[i*4+3]=Math.round(109+11*mineral);
    }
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
