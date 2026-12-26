// Renderer + a compact HDR post chain (bloom, miniature blur, speed blur, iris wipe).
import * as THREE from 'three';
const V = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const pass = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });
const u = v => ({ value: v });

export class Engine {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
    this.camera = new THREE.PerspectiveCamera(50, 1, .1, 600);
    const q = new URLSearchParams(location.search).get('q');
    this.low = q === 'low' || (navigator.hardwareConcurrency || 8) <= 3;
    this.phone = q !== 'high' && matchMedia('(pointer:coarse)').matches; this.fixed = !!q; this.scale = q === 'low' ? 1 : Math.min(devicePixelRatio || 1, this.phone ? 1.75 : 2);
    this.ema = 16; this.grace = 2;
    const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.main = rt({ depthBuffer: true, samples: this.low ? 2 : 4 });
    this.mips = [0, 1, 2, 3, 4].map(() => rt()); this.soft = [rt(), rt()];
    this.fs = new THREE.Scene(); this.fsCam = new THREE.Camera();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.fs.add(this.quad);
    const tx = { t: u(null), px: u(new THREE.Vector2()) };
    this.mDown = pass(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first;
      void main(){ vec3 c=texture2D(t,vUv).rgb*4.;
        for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1., mod(float(i),2.)<.5?-1.:1.); c+=texture2D(t,vUv+o*px).rgb; }
        c/=8.; if(!(c.r+c.g+c.b<1e4)) c=vec3(0.); c=clamp(c,0.,12.);
        if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=max(l-.95,0.)/max(l,1e-4); }
        gl_FragColor=vec4(c,1.); }`, { ...tx, first: u(0) });
    this.mUp = pass(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
      void main(){ vec3 c=texture2D(t,vUv).rgb*4.;
        c+=2.*(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb);
        c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb;
        gl_FragColor=vec4(c/16.*.85,1.); }`, { t: tx.t, px: tx.px }, { blending: THREE.AdditiveBlending, transparent: true });
    this.fx = { iris: 0, irisAt: new THREE.Vector2(.5, .5), tilt: 1, speed: 0, flash: 0, bloom: 1 };
    this.mOut = pass(`varying vec2 vUv; uniform sampler2D t,b,s; uniform float iris,tilt,speed,flash,bloom,asp,time; uniform vec2 at;
      vec3 neutral(vec3 c){ float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<.76) return c;
        float d=1.-.76; float n=1.-d*d/(p+d-.76); c*=n/p; float g=1.-1./(.15*(p-n)+1.); return mix(c,vec3(n),g); }
      void main(){ vec2 d=vUv-.5; vec3 c;
        if(speed>.01){ c=vec3(0.); for(int i=0;i<7;i++){ float k=1.-speed*.09*float(i)/6.*smoothstep(.12,.7,length(d)); c+=vec3(texture2D(t,.5+d*(k-.004*speed)).r,texture2D(t,.5+d*k).g,texture2D(t,.5+d*(k+.004*speed)).b); } c/=7.; }
        else c=texture2D(t,vUv).rgb;
        if(!(c.r+c.g+c.b<1e5)) c=texture2D(s,vUv).rgb; float f=tilt*(smoothstep(.16,.5,abs(vUv.y-.46)));
        if(f>.01) c=mix(c,texture2D(s,vUv).rgb,f*.85);
        c+=texture2D(b,vUv).rgb*.75*bloom;
        c*=1.-.55*pow(length(d)*1.15,3.);
        c=neutral(c*1.06); float l=dot(c,vec3(.21,.72,.07)); c=max(mix(vec3(l),c,1.12),0.);
        c=mix(c,vec3(1.),flash);
        vec2 q=(vUv-at)*vec2(asp,1.); float e=iris*(asp+.9), w=length(q);
        c=mix(vec3(1.,.72,.2),c,smoothstep(e,e-.004,w)); c=mix(vec3(.035,.05,.13),c,smoothstep(e+.03,e+.026,w));
        c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
        gl_FragColor=vec4(c,1.); }`,
      { t: u(null), b: u(null), s: u(null), iris: u(0), tilt: u(0), speed: u(0), flash: u(0), bloom: u(1), asp: u(1), time: u(0), at: u(this.fx.irisAt) });
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() {
    const w = this.w = innerWidth || 1, h = this.h = innerHeight || 1;
    this.renderer.setPixelRatio(this.scale); this.renderer.setSize(w, h, false);
    let W = Math.max(8, w * this.scale | 0), H = Math.max(8, h * this.scale | 0);
    this.main.setSize(W, H); this.soft[0].setSize(W >> 2, H >> 2); this.soft[1].setSize(W >> 2, H >> 2);
    W >>= 1; H >>= 1; for (const m of this.mips) { m.setSize(Math.max(W, 2), Math.max(H, 2)); W >>= 1; H >>= 1; }
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.portrait = w / h < .8; this.onresize?.();
  }
  blit(mat, src, dst, keep) {
    if (src) { mat.uniforms.t.value = src.texture; mat.uniforms.px?.value.set(1 / src.width, 1 / src.height); }
    this.quad.material = mat; this.renderer.setRenderTarget(dst); this.renderer.autoClear = !keep; this.renderer.render(this.fs, this.fsCam); this.renderer.autoClear = true;
  }
  render(scene, dt) {
    const r = this.renderer, f = this.fx; r.info.reset();
    r.setRenderTarget(this.main); r.render(scene, this.camera);
    this.mDown.uniforms.first.value = 1; this.blit(this.mDown, this.main, this.mips[0]); this.mDown.uniforms.first.value = 0;
    for (let i = 1; i < 5; i++) this.blit(this.mDown, this.mips[i - 1], this.mips[i]);
    for (let i = 4; i > 0; i--) this.blit(this.mUp, this.mips[i], this.mips[i - 1], true);
    if (f.tilt > 0) { this.blit(this.mDown, this.main, this.soft[0]); this.blit(this.mDown, this.soft[0], this.soft[1]); }
    const o = this.mOut.uniforms; o.b.value = this.mips[0].texture; o.s.value = this.soft[1].texture; o.asp.value = this.w / this.h;
    for (const k of ['iris', 'tilt', 'speed', 'flash', 'bloom']) o[k].value = f[k];
    this.blit(this.mOut, this.main, null);
    this.adapt(dt);
  }
  // Slower device: draw fewer pixels instead of dropping frames.
  adapt(dt) {
    if (this.fixed || dt > .25) return;
    if ((this.grace -= dt) > 0) return;
    this.ema += (dt * 1000 - this.ema) * .04;
    if (this.ema > 23 && this.scale > .7) { this.scale = Math.max(.7, this.scale * .82); this.grace = 1.5; this.ema = 16; this.resize(); }
  }
}
