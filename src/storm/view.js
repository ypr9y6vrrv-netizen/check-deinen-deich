// Sichtbarer Sturm: Trichterwolke, Staub- und Trümmerwolke, fliegende Teile, Wallcloud mit Mesozyklone, Niederschlagsvorhang, Hagel.
import * as THREE from 'three';

const BASE = 850;   // Wolkenuntergrenze (m)
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.7;a*=.5;}return s;}`;

function shader(o) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o, uniforms: { uT: { value: 0 }, uLight: { value: new THREE.Color(0.35, 0.37, 0.4) }, uOp: { value: 1 }, ...(o.uniforms || {}) } });
}
// Trichter: Rohr entlang einer gebogenen Achse; Radius unten uR, oben breit; Rauschen dreht sich mit
function funnelMat(spin, grow, seed) {
  return shader({
    uniforms: { uR: { value: 60 }, uTop: { value: 260 }, uReach: { value: 1 }, uLean: { value: new THREE.Vector2() }, uRope: { value: 0 }, uSpin: { value: spin }, uGrow: { value: grow }, uSeed: { value: seed }, uBase: { value: BASE } },
    vertexShader: `uniform float uT,uR,uTop,uReach,uRope,uGrow,uSeed,uBase;uniform vec2 uLean;varying vec2 vUv;varying vec3 vN,vV;${NOISE}
    void main(){vUv=uv;float h=uv.y;float a=uv.x*6.28318;
      float r=mix(uR,uTop,pow(h,2.4))*uGrow*(1.+.22*(fbm(vec2(uv.x*9.+uSeed-uT*1.1,h*14.-uT*.7))-.5));
      r*=smoothstep(0.,.05,h)*.35+.65;
      vec2 c=uLean*h*h+vec2(sin(h*7.+uT*.6),cos(h*5.3+uT*.47))*(18.+uRope*220.)*sin(h*3.14159);
      float y=mix(uBase*(1.-uReach),uBase,h);
      vec3 p=vec3(c.x+cos(a)*r,y,c.y+sin(a)*r);
      vec4 w=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*vec3(cos(a),0.,sin(a)));vV=-w.xyz;gl_Position=projectionMatrix*w;}`,
    fragmentShader: `uniform float uT,uSpin,uSeed,uOp;uniform vec3 uLight;varying vec2 vUv;varying vec3 vN,vV;${NOISE}
    void main(){float u=fract(vUv.x+vUv.y*.6-uT*uSpin);
      float n=fbm(vec2(u*14.+uSeed,vUv.y*22.-uT*1.3));float n2=fbm(vec2(fract(vUv.x-uT*uSpin*1.7)*30.,vUv.y*50.));
      float edge=abs(dot(normalize(vN),normalize(vV)));
      float al=smoothstep(0.,.55,edge)*smoothstep(.18,.62,n+n2*.25)*uOp;al*=1.-smoothstep(.9,1.,vUv.y);
      vec3 col=uLight*(.55+.7*n+.25*n2)*mix(vec3(.82,.72,.6),vec3(1.),smoothstep(0.,.35,vUv.y));
      gl_FragColor=vec4(col,al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}
// Wolkenteller (Wallcloud, Mesozyklone): flache Scheibe mit drehendem Rauschen, nach unten ausgefranst
function deckMat(spin, density, dark) {
  return shader({ uniforms: { uSpin: { value: spin }, uDen: { value: density }, uDark: { value: dark } },
    vertexShader: `varying vec2 vP;uniform float uT;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uT,uSpin,uDen,uDark,uOp;uniform vec3 uLight;varying vec2 vP;${NOISE}
    void main(){float r=length(vP);float a=atan(vP.y,vP.x)+uT*uSpin+r*1.8;vec2 q=vec2(cos(a),sin(a))*r;
      float n=fbm(q*5.)+.5*fbm(q*13.+uT*.05);
      float al=smoothstep(1.,.45,r+(n-.75)*.5)*smoothstep(.2,.7,n*uDen)*uOp;
      gl_FragColor=vec4(uLight*uDark*(.5+.7*n),al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
function curtainMat() {
  return shader({ vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uT,uOp;uniform vec3 uLight;varying vec2 vUv;${NOISE}
    void main(){float n=fbm(vec2(vUv.x*60.+vUv.y*6.,vUv.y*2.+uT*.35));float m=fbm(vec2(vUv.x*11.,vUv.y*3.-uT*.02));
      float al=smoothstep(.25,.75,m)*(.45+.55*n)*smoothstep(1.,.75,vUv.y)*.75*uOp;
      gl_FragColor=vec4(uLight*(.8+.35*n),al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
function puff() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), g = q.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.55, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export class StormView {
  constructor(scene, lite = false) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.t = 0; this.mats = [];
    const add = (mesh, order) => { mesh.frustumCulled = false; mesh.renderOrder = order; this.group.add(mesh); if (mesh.material.uniforms) this.mats.push(mesh.material); return mesh; };
    const tube = new THREE.CylinderGeometry(1, 1, 1, lite ? 36 : 72, lite ? 28 : 56, true);
    this.inner = add(new THREE.Mesh(tube, funnelMat(0.16, 1, 3)), 11);
    this.outer = add(new THREE.Mesh(tube, funnelMat(0.11, 1.5, 19)), 12);
    const disc = (r, y, mat, order) => { const g = new THREE.CircleGeometry(1, 64); g.rotateX(Math.PI / 2); const m = add(new THREE.Mesh(g, mat), order); m.scale.set(r, 1, r); m.position.y = y; return m; };
    this.wall = [disc(520, BASE - 90, deckMat(0.05, 1.5, 0.55), 10), disc(700, BASE - 25, deckMat(0.035, 1.5, 0.65), 9)];
    this.meso = [disc(3200, BASE + 60, deckMat(0.012, 1.35, 0.6), 8), disc(7000, BASE + 320, deckMat(0.004, 1.3, 0.8), 7)];
    const cur = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true);
    this.rain = [[2200, 2100, 2600], [900, 1900, 2500], [1600, 4300, 2200]].map(([r, f, l]) => { const m = add(new THREE.Mesh(cur, curtainMat()), 6); m.scale.set(r, BASE, r); m.userData = { f, l }; return m; });
    // Staubwolke und Trümmer
    const tex = puff(), pts = (n, size, color, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = add(new THREE.Points(g, new THREE.PointsMaterial({ size, map: tex, color, transparent: true, depthWrite: false, opacity: op, sizeAttenuation: true })), 13); m.userData.p = Array.from({ length: n }, () => ({ a: Math.random() * 6.28, r: Math.random(), y: Math.random(), k: 0.6 + Math.random() * 0.8 })); return m; };
    this.dust = pts(lite ? 900 : 3500, 15, 0x6e5b46, 0.45); this.spray = pts(lite ? 250 : 900, 6, 0x5e4e3c, 0.7);
    this.hail = pts(lite ? 200 : 600, 0.14, 0xf2f6fa, 0.95);
    const n = lite ? 80 : 260; this.chunks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x6f5c49, roughness: 0.9 }), n); add(this.chunks, 0);
    this.cp = Array.from({ length: n }, () => ({ a: Math.random() * 6.28, r: 0.4 + Math.random() * 1.3, y: Math.random(), s: [0.2 + Math.random() * 3.2, 0.06 + Math.random() * 0.3, 0.2 + Math.random() * 0.7], w: Math.random() * 6 - 3 }));
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3();
  }
  // S: Storm; origin: Ursprung der Welt; ground: Bodenhöhe am Tornado; light: Umgebungsfarbe; cam: Kameraposition (Szene)
  update(dt, S, origin, ground, light, cam, hail = 0) {
    this.t += dt; const x = S.x - origin.x, z = S.z - origin.z; this.group.position.set(0, 0, 0);
    const lum = Math.max(0.05, Math.min(0.55, (light.r + light.g + light.b) / 3 * 0.75));
    for (const m of this.mats) { m.uniforms.uT.value = this.t; m.uniforms.uLight.value.setRGB(lum * 0.93, lum * 0.97, lum * 1.05); }
    const reach = Math.min(1, S.age / S.tForm), thin = 1 - S.rope * 0.82;
    for (const [m, k] of [[this.inner, 0.7], [this.outer, 0.7]]) {
      const u = m.material.uniforms; m.position.set(x, ground, z); u.uR.value = Math.max(4, S.core * k * thin); u.uTop.value = 120 + S.core * 1.1; u.uReach.value = reach * reach * (1 - Math.max(0, S.rope - 0.85) * 6);
      u.uLean.value.set(-(S.vx || 0) * 18 * (1 + S.rope * 3), -(S.vz || 0) * 18 * (1 + S.rope * 3)); u.uRope.value = S.rope; u.uOp.value = m === this.outer ? 0.6 : 0.97; u.uSpin.value = (m === this.outer ? 0.1 : 0.15) * (0.5 + S.ef * 0.2);
    }
    const lean = this.inner.material.uniforms.uLean.value;
    for (const m of this.wall) { m.position.x = x + lean.x; m.position.z = z + lean.y; m.material.uniforms.uOp.value = Math.min(1, S.age / 40) * (1 - S.rope * 0.6); }
    for (const m of this.meso) { m.position.x = x + lean.x; m.position.z = z + lean.y; }
    const c = Math.cos(S.heading), s = Math.sin(S.heading);
    for (const m of this.rain) { const { f, l } = m.userData; m.position.set(x + c * f - s * l, ground + BASE / 2, z - (s * f + c * l)); const d = Math.hypot(cam.x - m.position.x, cam.z - m.position.z); m.material.uniforms.uOp.value = Math.min(1, Math.max(0, (d - m.scale.x * 0.8) / (m.scale.x * 0.5))); }   // im Vorhang selbst regnet es um einen
    const on = S.touch * S.strength, orbit = (P, fill) => { const a = P.geometry.attributes.position.array; P.userData.p.forEach((p, i) => fill(p, a, i * 3)); P.geometry.attributes.position.needsUpdate = true; };
    const rc = Math.max(12, S.core * thin), om = Math.min(2.6, Math.max(0.25, S.vt / rc));
    for (const [P, R, H, n] of [[this.dust, 1.4, 130, 1], [this.spray, 1.4, 260, 1.6]]) {
      P.visible = on > 0.05; P.material.opacity = (P === this.dust ? 0.42 : 0.65) * Math.min(1, on * 1.6);
      orbit(P, (p, a, j) => { p.a += om * p.k * n * dt; p.y = (p.y + dt * 0.06 * p.k * n) % 1; const r = rc * (0.55 + p.r * R * (0.5 + p.y)); a[j] = x + Math.cos(p.a) * r; a[j + 1] = ground + 1 + p.y * p.y * H * (1.15 - p.r); a[j + 2] = z - Math.sin(p.a) * r; if (Math.hypot(a[j] - cam.x, a[j + 1] - cam.y, a[j + 2] - cam.z) < (P === this.dust ? 90 : 20)) a[j + 1] = -1e4; });
    }
    this.hail.visible = hail > 0.02; if (this.hail.visible) { this.hail.material.opacity = Math.min(1, hail * 1.4); orbit(this.hail, (p, a, j) => { p.y -= dt * (1.6 + p.k); if (p.y < 0) { p.y += 1; p.a = Math.random() * 6.28; p.r = Math.random(); } const r = Math.sqrt(p.r) * 35; a[j] = cam.x + Math.cos(p.a) * r; a[j + 1] = cam.y - 6 + p.y * 18; a[j + 2] = cam.z + Math.sin(p.a) * r; }); }
    this.chunks.visible = on > 0.15;
    if (this.chunks.visible) {
      this.cp.forEach((p, i) => { p.a += om * dt / (0.6 + p.r); p.y = (p.y + dt * 0.05) % 1; const r = rc * p.r * (0.7 + p.y), k = i < this.cp.length * on ? 1 : 0; this._e.set(this.t * p.w, this.t * p.w * 0.7, p.a); this._q.setFromEuler(this._e); this._p.set(x + Math.cos(p.a) * r, ground + 0.5 + p.y * p.y * 190, z - Math.sin(p.a) * r); this._s.set(p.s[0] * k, p.s[1] * k, p.s[2] * k); this.chunks.setMatrixAt(i, this._m.compose(this._p, this._q, this._s)); });
      this.chunks.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() { this.scene.remove(this.group); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
}
