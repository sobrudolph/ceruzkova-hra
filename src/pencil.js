// Ceruzkovy vzhlad: srafovanie na povrchoch + ceruzkove obrysy cez celu obrazovku.
import * as THREE from 'three';
export const uni = { uHatch: { value: null }, uTime: { value: 0 } };
function strokes(size, n, a, len, wid, seed) { // opakovatelna textura tahov ceruzky
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = R() * size, y = R() * size, l = len * (0.5 + R()), t = a + (R() - 0.5) * 0.22, b = (R() - 0.5) * 14, w = wid * (0.5 + R()), al = 0.25 + R() * 0.5;
    g.strokeStyle = `rgba(0,0,0,${al})`; g.lineWidth = w;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { const X = x + ox, Y = y + oy, ex = X + Math.cos(t) * l, ey = Y + Math.sin(t) * l; if (Math.max(X, ex) < -20 || Math.min(X, ex) > size + 20 || Math.max(Y, ey) < -20 || Math.min(Y, ey) > size + 20) continue; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo((X + ex) / 2 + b, (Y + ey) / 2 - b, ex, ey); g.stroke(); }
  }
  return g.getImageData(0, 0, size, size).data;
}
export function initPencil(renderer) {
  const N = 512, a = strokes(N, 900, 0.95, 90, 2.2, 11), b = strokes(N, 1100, -0.7, 80, 2.2, 77), c = strokes(N, 1700, 1.15, 70, 1.6, 501), d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = a[i * 4]; d[i * 4 + 1] = b[i * 4]; d[i * 4 + 2] = c[i * 4]; d[i * 4 + 3] = Math.random() * 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; uni.uHatch.value = t;
}
const cache = {};
// tone 1 = biely papier, 0 = plna tuha. local = srafy drzia na objekte. tint = farebna pastelka
export function pencil(tone = 0.8, o = {}) {
  const key = JSON.stringify([tone, o.local, o.scale, o.tint, !!o.map, o.side]); if (!o.map && cache[key]) return cache[key];
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, map: o.map || null, side: o.side ?? THREE.FrontSide });
  const tint = new THREE.Color(o.tint || '#3b3a3d');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni, { uTone: { value: tone }, uScale: { value: o.scale || 0.28 }, uTint: { value: tint }, uFill: { value: o.tint ? 0.75 : 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHP; varying vec3 vHN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 hp = vec4(transformed, 1.); vec3 hn = objectNormal;
        #ifdef USE_INSTANCING
          hp = instanceMatrix * hp; hn = mat3(instanceMatrix) * hn;
        #endif
        ${o.local ? '' : 'hp = modelMatrix * hp; hn = mat3(modelMatrix) * hn;'}
        vHP = hp.xyz; vHN = hn; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vHP; varying vec3 vHN; uniform sampler2D uHatch; uniform float uTone, uScale, uFill; uniform vec3 uTint;
      vec4 hatchTex(){ vec3 n = pow(abs(normalize(vHN)), vec3(6.)); n /= n.x+n.y+n.z; return texture2D(uHatch, vHP.zy*uScale)*n.x + texture2D(uHatch, vHP.xz*uScale)*n.y + texture2D(uHatch, vHP.xy*uScale)*n.z; }`)
      .replace('#include <opaque_fragment>', `
        float alb = dot(diffuseColor.rgb, vec3(.333)), alg = pow(max(alb, 0.), .4545); float lum = dot(outgoingLight, vec3(.333)) / max(alb, .02);
        float lit = smoothstep(.25, 1., lum); vec4 h = hatchTex();
        float dark = 1. - (${o.map ? 'smoothstep(.12,.82,alg)' : 'uTone'}) * mix(${o.map ? '.72' : '.5'}, 1., lit);
        float ink = (1.-h.r) * smoothstep(.02, .45, dark) + (1.-h.g) * smoothstep(.36, .72, dark) + (1.-h.b) * smoothstep(.62, .95, dark);
        ink = clamp(ink * ${o.map ? '.55' : '.95'} + dark * ${o.map ? '.6' : '.3'}, 0., 1.);
        vec3 paper = vec3(.93, .915, .885);
        vec3 col = mix(paper, uTint, uFill * (.55 + .45 * (1.-h.b)));
        outgoingLight = mix(col, uFill > 0. ? uTint * .35 : uTint, ink * (uFill > 0. ? .6 : .9));
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'p' + (o.local ? 1 : 0) + (o.map ? 1 : 0);
  if (!o.map) cache[key] = m; return m;
}
export class Post { // obrysy z hlbky, papier, roztrasene ciary
  constructor(r) {
    this.r = r; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType);
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: this.rt.texture }, tD: { value: this.rt.depthTexture }, uHatch: uni.uHatch, res: { value: new THREE.Vector2() }, px: { value: 1 }, t: { value: 0 }, nf: { value: new THREE.Vector2() }, dir: { value: new THREE.Matrix4() } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D tC, tD, uHatch; uniform vec2 res, nf; uniform float px, t; uniform mat4 dir;
      float iz(vec2 u){ float d = texture2D(tD, u).r; return (1. - d * (nf.y - nf.x) / nf.y) / nf.x; } // 1/z: na rovine je linearne
      float edge(vec2 u, float w){ vec2 e = w * px / res; float c = iz(u), k = 0.;
        k = max(k, abs(iz(u+vec2(e.x,0.)) + iz(u-vec2(e.x,0.)) - 2.*c)); k = max(k, abs(iz(u+vec2(0.,e.y)) + iz(u-vec2(0.,e.y)) - 2.*c));
        k = max(k, abs(iz(u+e*.7) + iz(u-e*.7) - 2.*c)); k = max(k, abs(iz(u+e*vec2(.7,-.7)) + iz(u-e*vec2(.7,-.7)) - 2.*c));
        return k / max(c, .012); }
      void main(){
        float f = floor(t * 5.); vec2 q = v * res / px;
        vec2 n1 = texture2D(uHatch, q / 900. + f * vec2(.37,.61)).rg - .5, n2 = texture2D(uHatch, q / 700. + f * vec2(.17,.41) + .5).gb - .5;
        vec2 u = v + n1 * 2.2 * px / res; float d = texture2D(tD, v).r;
        vec3 paper = vec3(.93,.915,.885); vec3 c = texture2D(tC, v).rgb;
        vec4 far = dir * vec4(v * 2. - 1., 1., 1.); vec3 w = normalize(far.xyz / far.w);
        if (d >= .99999) { vec2 s = vec2(atan(w.x, w.z) * 1.6, w.y * 1.8); vec4 h = texture2D(uHatch, s * .9); c = paper - (1.-h.b) * .3 * smoothstep(.12, .75, w.y); }
        float z = 1. / max(iz(v), .004), fade = smoothstep(120., 45., z);
        float e = smoothstep(.007, .03, edge(u, 1.3)) , e2 = smoothstep(.02, .09, edge(v + n2 * 4.5 * px / res, 1.));
        float grain = texture2D(uHatch, q / 512.).a;
        c = mix(c, paper, (1. - fade) * step(d, .99999) * .75);
        c = mix(c, vec3(.05,.05,.06), max(e * .88, e2 * .45) * (.72 + .28 * grain) * (.25 + .75 * fade));
        c *= .955 + .06 * grain;
        vec2 b = min(v, 1. - v) * res / px; float fr = min(b.x, b.y) + n1.x * 26.; c = mix(vec3(.95,.94,.92), c, smoothstep(3., 13., fr));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.cam = new THREE.Camera();
  }
  size(w, h, pr) { this.rt.setSize(w * pr, h * pr); this.m.uniforms.res.value.set(w * pr, h * pr); this.m.uniforms.px.value = pr * Math.max(0.8, Math.min(1.5, h / 800)); }
  render(scene, cam, t) { const u = this.m.uniforms; u.t.value = t; u.nf.value.set(cam.near, cam.far); const v = cam.matrixWorld.clone().setPosition(0, 0, 0); u.dir.value.copy(v).multiply(cam.projectionMatrixInverse); this.r.setRenderTarget(this.rt); this.r.render(scene, cam); this.r.setRenderTarget(null); this.r.render(this.s, this.cam); }
}
