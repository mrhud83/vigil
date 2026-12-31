// Facade layout shared by three readers: this function (instanced near windows, colliders), and `facadeGLSL` (the wall shader at
// mid and far distance). Same integers in, same windows out. Metres. u runs along the wall from its LEFT end seen from outside,
// v runs up from the wall's own ground line.
//
// wall = { L: length, H: height from ground line to eaves, floors: 1..15, seed: 0..65535 integer, style: row of STYLES }

// name, bay pitch, window w, h, ground-floor share, top-floor share, sill above floor, trim width, blank chance, shutter chance, round head, ground kind
// ground kind: 0 windows and one door, 1 shop arches, 2 small high openings only
export const STYLES = [
  { id: 'blank',        pitch: 0,   w: 0,    h: 0,    ground: 1,    top: 1,    sill: 0,    trim: 0,    blank: 1,    shut: 0,    arch: 0, gkind: 0 },
  { id: 'house_fi',     pitch: 3.1, w: 0.95, h: 1.65, ground: 1.2,  top: 0.82, sill: 0.95, trim: 0.13, blank: 0.14, shut: 0.75, arch: 0, gkind: 1 },
  { id: 'palazzo_fi',   pitch: 4.2, w: 1.35, h: 2.35, ground: 1.4,  top: 0.8,  sill: 1.0,  trim: 0.42, blank: 0.02, shut: 0.35, arch: 1, gkind: 2 },
  { id: 'house_rome',   pitch: 3.0, w: 1.05, h: 1.9,  ground: 1.25, top: 0.85, sill: 0.9,  trim: 0.17, blank: 0.08, shut: 0.92, arch: 0, gkind: 1 },
  { id: 'palazzo_rome', pitch: 3.9, w: 1.35, h: 2.45, ground: 1.35, top: 0.72, sill: 1.0,  trim: 0.3,  blank: 0.02, shut: 0.45, arch: 0, gkind: 2 },
  { id: 'house_venice',  pitch: 3.6, w: 0.95, h: 1.5,  ground: 1.1,  top: 0.95, sill: 0.9,  trim: 0.0,  blank: 0.22, shut: 0.85, arch: 0, gkind: 0 },
  { id: 'rural',        pitch: 4.0, w: 0.85, h: 1.15, ground: 1.1,  top: 0.85, sill: 1.0,  trim: 0.1,  blank: 0.3,  shut: 0.8,  arch: 0, gkind: 0 },
  { id: 'church',       pitch: 6.5, w: 1.2,  h: 3.2,  ground: 1.6,  top: 0.7,  sill: 2.6,  trim: 0.2,  blank: 0.15, shut: 0.0,  arch: 1, gkind: 2 },
];
export const STYLE_ID = Object.fromEntries(STYLES.map((s, i) => [s.id, i]));

// 32-bit integer hash, same in GLSL (uint maths)
export function hash3(a, b, c) {
  let h = (Math.imul(a, 0x9E3779B1) ^ Math.imul(b + 0x7F4A7C15, 0x85EBCA6B) ^ Math.imul(c + 0x165667B1, 0xC2B2AE35)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297A2D39) >>> 0; return (h ^ (h >>> 15)) >>> 0;
}
export const h01 = (h, byte) => ((h >>> (byte * 8)) & 255) / 255;

export function bayCount(L, style) { const s = STYLES[style]; return s.pitch > 0 && L >= s.w + 1.1 ? Math.max(1, Math.floor((L - 0.6) / s.pitch + 0.5)) : 0; }
export function defaultFloors(H, style) { const s = STYLES[style]; return Math.max(1, Math.min(15, Math.round(H / (style === 2 || style === 4 ? 4.6 : 3.35)))); }

// floor f of F: [bottom, height]
export function floorSpan(H, F, f, style) {
  const s = STYLES[style]; if (F <= 1) return [0, H];
  const unit = H / (s.ground + s.top + (F - 2));
  if (f === 0) return [0, s.ground * unit];
  if (f === F - 1) return [H - s.top * unit, s.top * unit];
  return [(s.ground + f - 1) * unit, unit];
}

// one opening, or null. kind: 'window' | 'door' | 'shop' | 'vent'. shutter: 0 none, 1 open flat on the wall, 2 half open, 3 closed.
export function opening(wall, bay, floor) {
  const { L, H, floors: F, seed, style } = wall, s = STYLES[style], n = bayCount(L, style); if (!n || bay < 0 || bay >= n) return null;
  const h = hash3(seed, bay, floor), p = L / n, [fy, fh] = floorSpan(H, F, floor, style), cx = (bay + 0.5) * p;
  if (floor === 0 && F > 1) {
    const door = hash3(seed, 911, 7) % n;
    if (bay === door) return { kind: 'door', x: cx, y: 0, w: Math.min(s.arch ? 1.9 : 1.25, p - 0.7), h: Math.min(fh - 0.45, s.arch ? 3.3 : 2.45), arch: s.arch, shutter: 0, lit: 0, tone: h01(h, 2) };
    if (s.gkind === 1 && h01(h, 0) < 0.55) return { kind: 'shop', x: cx, y: 0, w: Math.min(2.1, p - 0.7), h: Math.min(fh - 0.4, 2.75), arch: h01(h, 1) < 0.5 ? 1 : 0, shutter: 0, lit: h01(h, 3), tone: h01(h, 2) };
    if (s.gkind === 2) return { kind: 'vent', x: cx, y: Math.max(1.6, fh - 1.75), w: Math.min(1.0, s.w), h: 0.95, arch: 0, shutter: 0, lit: h01(h, 3), tone: h01(h, 2) };
  }
  if (h01(h, 0) < s.blank) return null;
  let wh = s.h, y = fy + s.sill; if (floor === F - 1 && F > 2) wh *= 0.72;
  const room = fh - s.sill - 0.4; if (room < wh) { const cut = wh - room; y -= Math.min(cut * 0.5, s.sill * 0.4); wh = Math.min(wh, fy + fh - 0.35 - y); }
  if (wh < 0.45) return null;
  const r = h01(h, 1), shutter = r > s.shut ? 0 : r < s.shut * 0.55 ? 1 : r < s.shut * 0.7 ? 2 : 3;
  return { kind: 'window', x: cx, y, w: Math.min(s.w, p - 0.5), h: wh, arch: s.arch, shutter, lit: h01(h, 3), tone: h01(h, 2) };
}
export function facadeLayout(wall) {
  const out = [], n = bayCount(wall.L, wall.style);
  for (let f = 0; f < wall.floors; f++) for (let b = 0; b < n; b++) { const o = opening(wall, b, f); if (o) out.push({ ...o, bay: b, floor: f, trim: STYLES[wall.style].trim }); }
  return out;
}

const F1 = x => { const t = String(+x); return /[.e]/.test(t) ? t : t + '.0'; };
export const facadeGLSL = /* glsl */`
uint fHash(uint a, uint b, uint c){ uint h=(a*0x9E3779B1u)^((b+0x7F4A7C15u)*0x85EBCA6Bu)^((c+0x165667B1u)*0xC2B2AE35u);
  h=(h^(h>>15))*0x2C1B3C6Du; h=(h^(h>>12))*0x297A2D39u; return h^(h>>15); }
float fByte(uint h,int b){ return float((h>>uint(b*8))&255u)/255.0; }
const vec4 FS_A[${STYLES.length}]=vec4[](${STYLES.map(s => `vec4(${[s.pitch, s.w, s.h, s.sill].map(F1)})`).join(',')});
const vec4 FS_B[${STYLES.length}]=vec4[](${STYLES.map(s => `vec4(${[s.ground, s.top, s.trim, s.blank].map(F1)})`).join(',')});
const vec3 FS_C[${STYLES.length}]=vec3[](${STYLES.map(s => `vec3(${[s.shut, s.arch, s.gkind].map(F1)})`).join(',')});
struct Opening { float kind; vec4 rect; float arch; float shutter; float lit; float tone; float trim; uint h; };   // rect: centre x, bottom y, w, h. kind 0 none 1 window 2 door 3 shop 4 vent
Opening facadeAt(vec2 uv, float L, float H, int F, uint seed, int style){
  Opening o; o.kind=0.0; o.rect=vec4(0.0); o.arch=0.0; o.shutter=0.0; o.lit=0.0; o.tone=0.0; o.trim=0.0; o.h=0u;
  vec4 A=FS_A[style], B=FS_B[style]; vec3 C=FS_C[style]; if(A.x<=0.0||L<A.y+1.1||uv.y<0.0||uv.y>H) return o;
  int n=max(1,int(floor((L-0.6)/A.x+0.5))); float p=L/float(n); int bay=clamp(int(floor(uv.x/p)),0,n-1);
  float unit=H/(B.x+B.y+float(max(F-2,0))); int fl=0; float fy=0.0, fh=H;
  if(F>1){ if(uv.y<B.x*unit){ fh=B.x*unit; } else if(uv.y>=H-B.y*unit){ fl=F-1; fh=B.y*unit; fy=H-fh; } else { fl=clamp(1+int(floor((uv.y-B.x*unit)/unit)),1,F-2); fy=(B.x+float(fl-1))*unit; fh=unit; } }
  uint h=fHash(seed,uint(bay),uint(fl)); float cx=(float(bay)+0.5)*p; o.h=h; o.tone=fByte(h,2); o.lit=fByte(h,3); o.trim=B.z;
  if(fl==0&&F>1){ int door=int(fHash(seed,911u,7u)%uint(n));
    if(bay==door){ o.kind=2.0; o.lit=0.0; o.arch=C.y; o.rect=vec4(cx,0.0,min(C.y>0.5?1.9:1.25,p-0.7),min(fh-0.45,C.y>0.5?3.3:2.45)); return o; }
    if(C.z>0.5&&C.z<1.5&&fByte(h,0)<0.55){ o.kind=3.0; o.arch=fByte(h,1)<0.5?1.0:0.0; o.rect=vec4(cx,0.0,min(2.1,p-0.7),min(fh-0.4,2.75)); return o; }
    if(C.z>1.5){ o.kind=4.0; o.rect=vec4(cx,max(1.6,fh-1.75),min(1.0,A.y),0.95); return o; } }
  if(fByte(h,0)<B.w) return o;
  float wh=A.z, y=fy+A.w; if(fl==F-1&&F>2) wh*=0.72; float room=fh-A.w-0.4;
  if(room<wh){ y-=min((wh-room)*0.5,A.w*0.4); wh=min(wh,fy+fh-0.35-y); }
  if(wh<0.45) return o;
  float r=fByte(h,1); o.shutter=r>C.x?0.0:(r<C.x*0.55?1.0:(r<C.x*0.7?2.0:3.0)); o.kind=1.0; o.arch=C.y; o.rect=vec4(cx,y,min(A.y,p-0.5),wh); return o; }
`;
