// Stand-in materials for dev-florence.html until (or without) src/world/materials.js. Photographs from tex/city at their real width in metres.
import * as THREE from 'three';
const M = { // name: [photo, width m, tint, roughness, normal strength]
  roof_coppo: ['tile', 1.5, [1, 1, 1], .9, 0], roof_embrice: ['tile', 1.5, [1.05, .95, .88], .9, 0], roof_lead: ['metal', 1, [1, 1, 1], .5, .5], roof_pantile_new: ['tile', 1.5, [1.1, 1, .9], .9, 0],
  wall_plaster_ochre: ['plaster_b', 2.2, [1.05, 1, .92], .95, .6], wall_plaster_cream: ['plaster_a', 4, [1, 1, 1], .95, .6], wall_plaster_rose: ['plaster_a', 4, [1, .8, .7], .95, .6], wall_plaster_white: ['plaster_a', 4, [1.15, 1.17, 1.2], .95, .6], wall_plaster_grey: ['plaster_a', 4, [.8, .82, .85], .95, .6],
  stone_pietraforte: ['filaretto', 2.3, [1, 1, 1], .92, 1], stone_serena: ['stone_fine', 2, [.82, .9, 1], .85, .5], stone_rubble: ['rubble', 2.6, [1, 1, 1], .95, 1], stone_tufa: ['stone_fine', 2, [.8, .75, .65], .95, 1], stone_travertine: ['stone_fine', 2, [1.4, 1.4, 1.35], .8, .4],
  brick_medieval: ['brick', 2.2, [1, 1, 1], .95, 1], brick_roman: ['brick', 2.2, [1.1, 1, .9], .95, 1],
  marble_white: ['marble_white', 1.6, [1, 1, 1], .55, .25], marble_aged: ['marble_cream', 1.6, [.9, .9, .9], .6, .3], marble_green: ['marble_green', 1.2, [1, 1, 1], .5, .2], marble_pink: ['marble_pink', 1.6, [1, 1, 1], .5, .2],
  wood_dark: ['wood_brown', 1, [.7, .7, .7], .8, 1], wood_shutter_brown: ['wood_brown', 1, [1, 1, 1], .8, 1], iron: ['metal', 1, [.3, .3, .3], .6, .5], bronze_verdigris: ['metal', 1, [.5, .7, .55], .5, .5], gold: [null, 1, [.95, .62, .2], .28, 0],
  glass_window: [null, 1, [.05, .06, .07], .2, 0], glass_dark: [null, 1, [.018, .018, .02], .25, 0], paving_flag: ['paving_flag', 3, [1, 1, 1], .9, 1], paving_brick: ['paving_brick', 1.8, [1, 1, 1], .9, 1], earth: ['road', 3, [1, 1, 1], 1, 1], sand: ['road', 3, [1.2, 1.2, 1.1], 1, 1],
  water: [null, 1, [.06, .09, .075], .08, 0], majolica: [null, 1, [.08, .2, .5], .2, 0], rope: ['cloth', 1, [.5, .42, .3], .95, 0], cloth_awning: ['plaster_a', 1, [1.5, 1.55, 1.6], 1, .3], grass: ['grass_near', 2, [1, 1, 1], 1, 1],
};
const LINEAR = { filaretto: [.30, .235, .155], tile: [.27, .15, .095], brick: [.27, .15, .095], rubble: [.285, .235, .17], plaster_a: [.50, .455, .385], plaster_b: [.40, .335, .25], stone_fine: [.30, .27, .225], marble_white: [.55, .53, .48], marble_cream: [.5, .465, .39], marble_green: [.06, .078, .064], marble_pink: [.33, .19, .15], wood_brown: [.13, .078, .045], metal: [.2, .2, .2], paving_flag: [.235, .205, .165], paving_brick: [.22, .135, .09], road: [.29, .235, .165], grass_near: [.085, .115, .038], cloth: [.4, .36, .3] };
export function fallbackMaterials(base, quality) {
  const size = quality === 'cine' ? 'cine' : quality === 'low' ? 't512' : 't1024', cache = {}, tl = new THREE.TextureLoader(), photos = {};
  const photo = (n) => photos[n] ??= [['', true], ['_d', false]].map(([s, srgb]) => { const t = tl.load(`${base}tex/city/${size}/${n}${s}.webp`, () => { t.userData.ok = true; }, undefined, () => { t.userData.fail = true; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
  const api = {
    photos, get(name) {
      if (cache[name]) return cache[name];
      const d = M[name] ?? ['plaster_a', 3, [1, 0, 1], .9, 0]; if (!M[name]) console.warn('no fallback material', name);
      const m = new THREE.MeshStandardMaterial({ roughness: d[3], metalness: name === 'gold' ? 1 : 0, vertexColors: true, envMapIntensity: 1 }); m.name = name; m.color.setRGB(...d[2]);
      const lin = d[0] ? LINEAR[d[0]] ?? [.4, .36, .3] : [1, 1, 1], [a, b] = d[0] && d[0] !== 'tile' ? photo(d[0]) : [null, null], u = { uA: { value: a }, uD: { value: b }, uHave: { value: 0 }, uW: { value: d[1] }, uMean: { value: new THREE.Color(...lin) }, uN: { value: d[4] } };
      m.userData.u = u; m.userData.tex = a;
      m.customProgramCacheKey = () => 'flo' + (d[0] === 'tile' ? 2 : d[0] ? 1 : 0);
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM; varying vec4 vC;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vM=uv; vC=vec4(color.rgb*2.0,color.a);')
          .replace('#include <color_vertex>', 'vColor=vec4(1.0);\n#ifdef USE_INSTANCING_COLOR\n vC.rgb*=instanceColor.rgb;\n#endif');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vM; varying vec4 vC; uniform sampler2D uA,uD; uniform float uHave,uW,uN; uniform vec3 uMean;\nvec4 dq(vec2 u,vec2 q){vec2 f=fract(u)*0.496+0.002; vec2 dx=dFdx(u)*.5,dy=dFdy(u)*.5; return textureGrad(uD,f+q*.5,dx,dy);}')
          .replace('#include <map_fragment>', (d[0] ? 'vec3 ph=uHave>.5?texture2D(uA,vM/uW).rgb:uMean; vec3 p2=uHave>.5?texture2D(uA,mat2(.8,.6,-.6,.8)*vM/uW*.31).rgb/max(uMean,vec3(.02)):vec3(1.0); diffuseColor.rgb*=ph*mix(vec3(1.0),p2,.45);' : '') + (d[0] === 'tile' ? 'vec2 tq=vec2(vM.x/.42,vM.y/.38); vec2 ti=floor(tq); float th=fract(sin(dot(ti,vec2(12.98,78.23)))*43758.5), cx=abs(fract(tq.x)-.5)*2.0, fw=clamp(1.0-fwidth(tq.x)*1.6,0.0,1.0); diffuseColor.rgb*=mix(vec3(1.0),mix(vec3(.72,.66,.62),vec3(1.25,1.18,1.08),th)*mix(.42,1.12,smoothstep(1.0,.55,cx))*mix(.7,1.0,smoothstep(.0,.18,fract(tq.y))),fw);' : '') + 'diffuseColor.rgb*=vC.rgb;')
          .replace('#include <color_fragment>', '')
          .replace('#include <normal_fragment_maps>', d[0] ? 'if(uHave>.5){ vec2 U=vM/uW; vec2 nn=vec2(dq(U,vec2(0.,1.)).r,dq(U,vec2(1.,1.)).r)*2.0-1.0; vec3 p0=dFdx(-vViewPosition),p1=dFdy(-vViewPosition); vec2 a0=dFdx(vM),a1=dFdy(vM); float dt=a0.x*a1.y-a0.y*a1.x; if(abs(dt)>1e-12){ vec3 T=normalize((p0*a1.y-p1*a0.y)/dt),B=normalize((p1*a0.x-p0*a1.x)/dt); normal=normalize(normal+uN*(T*nn.x+B*nn.y)); } }' : '')
          .replace('#include <aomap_fragment>', 'float ao=vC.a; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; reflectedLight.directDiffuse*=mix(.75,1.0,smoothstep(.1,.5,ao));');
      };
      return cache[name] = m;
    },
    tick() { for (const k in cache) { const m = cache[k], t = m.userData.tex; if (t?.userData.ok) m.userData.u.uHave.value = 1; } }, instanced(n) { return api.get(n); },
  };
  return api;
}
