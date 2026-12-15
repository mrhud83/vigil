// Shared asset loading. Units: metres. Colour textures are sRGB; normal/ARM are linear.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
export const MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints>1 && Math.min(screen.width,screen.height)<900);
export const BASE = new URL('./assets/', document.baseURI).href;
const tl = new THREE.TextureLoader(); const cache = new Map();
export let pending = 0, loaded = 0;
export function tex(file, {srgb=false, repeat=true, aniso=8}={}){
  const key=file+srgb; if(cache.has(key)) return cache.get(key);
  pending++; const t=tl.load(BASE+file, ()=>{loaded++;}, undefined, ()=>{loaded++; console.warn('missing texture',file);});
  t.colorSpace = srgb?THREE.SRGBColorSpace:THREE.NoColorSpace; if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;} t.anisotropy=aniso; cache.set(key,t); return t; }
const dir = () => MOBILE ? 'tex_s/' : 'tex/';
/** Scanned PBR surface by Poly Haven id. scale = metres per texture repeat (applied via texture.repeat on UVs in metres). */
export function surface(id){ return { map:tex(dir()+id+'_d.webp',{srgb:true}), normalMap:tex(dir()+id+'_n.webp'), arm:tex(dir()+id+'_a.webp') }; }
export function pbr(id, opts={}){ const s=surface(id); const m=new THREE.MeshStandardMaterial({map:s.map, normalMap:s.normalMap, aoMap:s.arm, roughnessMap:s.arm, metalnessMap:s.arm, roughness:1, metalness:opts.metal?1:0, ...opts.params});
  if(!opts.metal) m.metalnessMap=null; return m; }
const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); const mcache=new Map();
/** Binary asset carried as a lossless RGB PNG (see tools/pack-png.mjs). Returns an ArrayBuffer. */
export async function binary(file){ const blob=await (await fetch(BASE+file+'.png')).blob(); const bmp=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  const c=document.createElement('canvas'); c.width=bmp.width; c.height=bmp.height; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(bmp,0,0); const px=g.getImageData(0,0,c.width,c.height).data; bmp.close&&bmp.close(); c.width=c.height=1;
  const n=px.length/4, raw=new Uint8Array(n*3); for(let i=0,j=0;i<px.length;i+=4){ raw[j++]=px[i]; raw[j++]=px[i+1]; raw[j++]=px[i+2]; }
  const len=raw[0]|raw[1]<<8|raw[2]<<16|raw[3]<<24; return raw.buffer.slice(4,4+len); }
export function model(name){ if(!mcache.has(name)){ pending++; mcache.set(name, binary('models/'+name+'.glb').then(b=>gl.parseAsync(b, BASE+'models/')).then(g=>{loaded++; return g.scene;})); } return mcache.get(name).then(s=>s.clone(true)); }
