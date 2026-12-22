import * as THREE from "three";
import {
  buildFormation,
  placementFor,
  type Formation,
  type Placement,
  type SceneId,
} from "./formations";

/**
 * The fixed WebGL layer behind the whole page.
 *
 * One set of points is morphed between formations as the reader scrolls: any
 * element with a `data-scene="…"` attribute claims the field while it crosses
 * the middle of the viewport. In the hero the cloud doubles as a working
 * figure: the cursor is a query vector and its nearest neighbours light up.
 */

export type Hit = { x: number; y: number; id: number; score: number };
export type Hud = {
  /** false while the hero figure is off screen */
  active: boolean;
  /** query position in CSS px */
  qx: number;
  qy: number;
  /** true when the query is wandering by itself (no mouse, or mouse away from the cloud) */
  auto: boolean;
  hits: Hit[];
};

const K = 6; // neighbours retrieved per query
const MORPH_SECONDS = 2.0;
const STAGGER = 0.6;
const CAMERA_Z = 9;
const BG = 0x080b10;

/**
 * What each step down costs in looks and buys in speed. Level 0 is a good
 * laptop; the stage moves right when it can't hold its frame rate.
 */
const LEVELS = [
  { dpr: 1.75, share: 1, size: 2.0 },
  { dpr: 1.25, share: 0.6, size: 2.3 },
  { dpr: 1, share: 0.35, size: 2.7 },
];
const METER_FRAMES = 45;
const SLOW_MS = 24; // under ~42 fps: step down
const HOPELESS_MS = 45; // under ~22 fps at the lowest level: switch to the picture
const IDLE_AFTER_MS = 5000;

const FLOW = /* glsl */ `
vec3 flow(vec3 q, float t) {
  return vec3(
    sin(q.y * 1.3 + t) + cos(q.z * 1.7 - t * 0.7),
    sin(q.z * 1.1 + t * 0.8) + cos(q.x * 1.5 + t),
    sin(q.x * 1.2 - t) + cos(q.y * 1.6 + t * 0.6));
}`;

const fieldVert = /* glsl */ `
uniform float uTime, uMix, uPx, uSize, uDim, uAmbient, uPulse;
uniform float uAspect, uGlow, uClickT;
uniform vec2 uPointer, uClick; // in clip space, -1…1
uniform float uWave, uWaveK, uWaveSpeed;
uniform vec3 uWaveDir;
attribute vec3 aPosA, aPosB;
attribute vec4 aColA, aColB, aRand;
varying vec4 vCol;
${FLOW}
void main() {
  // every point leaves and arrives on its own schedule
  float e = clamp(uMix * ${(1 + STAGGER).toFixed(2)} - aRand.x * ${STAGGER.toFixed(2)}, 0.0, 1.0);
  e = e * e * (3.0 - 2.0 * e);
  vec3 p = mix(aPosA, aPosB, e);
  vec4 c = mix(aColA, aColB, e);
  // swirl while in transit
  p += flow(p * 0.7 + aRand.yzw * 6.2831, uTime * 0.5) * (0.42 * sin(e * 3.14159265));
  p += vec3(
    sin(uTime * 0.31 + aRand.y * 40.0),
    cos(uTime * 0.27 + aRand.z * 40.0),
    sin(uTime * 0.23 + aRand.w * 40.0)) * (0.014 * uAmbient);
  // shockwave from the centre (fired when the contact form sends)
  float ring = exp(-pow((length(p) - uPulse * 9.0) / 0.7, 2.0)) * step(0.001, uPulse) * (1.0 - uPulse);
  p += normalize(p + 1e-4) * ring * 0.5;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = -mv.z;
  float px = uSize * uPx * (0.55 + aRand.y * aRand.y * 1.5) * (0.7 + 0.5 * c.a) * (9.0 / max(depth, 0.5));
  // the pointer carries a light: points under it swell, brighten and lean away
  vec2 ndc = gl_Position.xy / gl_Position.w;
  vec2 dp = (ndc - uPointer) * vec2(uAspect, 1.0);
  float lit = exp(-dot(dp, dp) / 0.016) * uGlow;
  gl_Position.xy += (normalize(dp + 1e-5) / vec2(uAspect, 1.0)) * lit * 0.016 * gl_Position.w * uAmbient;
  // a click sends a ring of light outward from where it landed
  vec2 dc = (ndc - uClick) * vec2(uAspect, 1.0);
  float ripple = exp(-pow((length(dc) - uClickT * 1.7) / 0.08, 2.0)) * (1.0 - uClickT) * step(0.001, uClickT);
  px *= 1.0 + lit * 0.5 + ripple * 0.7;
  gl_PointSize = max(px, 1.2);
  float fog = (1.0 - smoothstep(10.0, 26.0, depth)) * smoothstep(0.6, 3.0, depth);
  float wave = 1.0 + uWave * pow(0.5 + 0.5 * sin(dot(p, uWaveDir) * uWaveK - uTime * uWaveSpeed + aRand.z * 0.6), 8.0);
  float twinkle = 0.8 + 0.2 * sin(uTime * 1.3 + aRand.w * 50.0);
  // sub-pixel points fade out instead of flickering
  float a = c.a * uDim * fog * wave * twinkle * (1.0 + ring * 2.0) * min(1.0, px / 1.2);
  a *= 1.0 + lit * 1.1 + ripple * 2.6;
  vCol = vec4(mix(c.rgb, vec3(0.86, 0.95, 1.0), min(1.0, lit * 0.3 + ripple * 0.45)), a);
}`;

const fieldFrag = /* glsl */ `
varying vec4 vCol;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.16, 0.5, d);
  gl_FragColor = vec4(vCol.rgb, vCol.a * a * 0.7);
}`;

const anchorVert = /* glsl */ `
uniform float uPx, uShow;
attribute float aHot;
varying float vHot;
varying float vA;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = -mv.z;
  gl_PointSize = uPx * (4.2 + aHot * 9.0) * (9.0 / max(depth, 0.5));
  vHot = aHot;
  vA = uShow * (0.42 + aHot * 0.58) * (1.0 - smoothstep(10.0, 26.0, depth));
}`;

const anchorFrag = /* glsl */ `
varying float vHot;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float disc = 1.0 - smoothstep(0.45, 1.0, d);
  float core = 1.0 - smoothstep(0.22, 0.36, d);
  float ring = smoothstep(0.6, 0.7, d) * (1.0 - smoothstep(0.84, 0.97, d));
  float a = mix(disc, core + ring * 0.9, vHot);
  vec3 col = mix(vec3(0.55, 0.82, 1.0), vec3(0.95, 0.98, 1.0), vHot);
  gl_FragColor = vec4(col, a * vA);
}`;

function additive(
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform>,
) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

// the JS twin of the GLSL `flow`, used when a morph is interrupted half-way
function flowJS(x: number, y: number, z: number, t: number, out: Float32Array) {
  out[0] = Math.sin(y * 1.3 + t) + Math.cos(z * 1.7 - t * 0.7);
  out[1] = Math.sin(z * 1.1 + t * 0.8) + Math.cos(x * 1.5 + t);
  out[2] = Math.sin(x * 1.2 - t) + Math.cos(y * 1.6 + t * 0.6);
}

export class Stage {
  readonly ready: Promise<void>;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  private group = new THREE.Group();

  private n: number;
  private rand: Float32Array;
  private posA: THREE.BufferAttribute;
  private posB: THREE.BufferAttribute;
  private colA: THREE.BufferAttribute;
  private colB: THREE.BufferAttribute;
  private field: THREE.ShaderMaterial;
  private cache = new Map<SceneId, Formation>();

  private anchorLocal: Float32Array;
  private anchorScreen: Float32Array;
  private anchorHot: THREE.BufferAttribute;
  private anchorMat: THREE.ShaderMaterial;
  private lineGeo: THREE.BufferGeometry;
  private linePos: THREE.BufferAttribute;
  private lineCol: THREE.BufferAttribute;
  private slots = Array.from({ length: K }, () => ({ idx: -1, life: 0 }));
  private hotFlag: Uint8Array;

  private sceneId: SceneId = "dust";
  private candidate: SceneId = "dust";
  private candidateSince = 0;
  private mix = 1;
  private time = 0;
  private last = 0;
  private raf = 0;
  private started = false;
  private disposed = false;
  private reduced: boolean;
  private wide = true;
  private fit = 1;
  private width = 1;
  private height = 1;
  private halfW = 1;
  private halfH = 1;
  private cur: Placement;
  private spinPhase = 0;
  private show = 0; // hero figure visibility
  private pulseT = 0;
  private glow = 0; // how lit the pointer's light is
  private clickT = 0;

  private pointer = { x: 0, y: 0, cx: -1, cy: -1, mouse: false, at: -1e9 };
  private par = { x: 0, y: 0 };
  private q = { x: 0, y: 0, init: false };
  private hud: Hud = { active: false, qx: 0, qy: 0, auto: true, hits: [] };
  private hudListener: ((h: Hud) => void) | null = null;
  private hudWasActive = false;
  private els: HTMLElement[] = [];
  private frame = 0;
  private level = 0;
  private order: Uint32Array | null = null;
  private points!: THREE.Points;
  private meter = { last: 0, sum: 0, count: 0, from: 0 };
  private lastDraw = 0;
  private lastInput = 0;

  private tmpV = new THREE.Vector3();
  private tmpM = new THREE.Matrix4();
  private tmpF = new Float32Array(3);

  constructor(
    private canvas: HTMLCanvasElement,
    private opts: {
      reduced: boolean;
      /** start one step down */
      lite: boolean;
      /** called once when even the lowest level is too slow, or the graphics card is lost */
      onGiveUp: () => void;
    },
  ) {
    this.reduced = opts.reduced;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      // a slow background isn't worth waking a laptop's second graphics card for
      powerPreference: "default",
    });
    this.renderer.setClearColor(BG, 1);
    // reading shader logs is synchronous and slow; only worth it while developing
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;

    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    this.n = small ? 10000 : 28000;
    const n = this.n;

    this.rand = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) this.rand[i] = Math.random();

    const start = this.formation("dust");
    this.posA = new THREE.BufferAttribute(new Float32Array(start.pos), 3);
    this.posB = new THREE.BufferAttribute(new Float32Array(start.pos), 3);
    this.colA = new THREE.BufferAttribute(new Float32Array(start.col), 4);
    this.colB = new THREE.BufferAttribute(new Float32Array(start.col), 4);
    for (const a of [this.posA, this.posB, this.colA, this.colB])
      a.setUsage(THREE.DynamicDrawUsage);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", this.posB); // three wants one; the shader ignores it
    geo.setAttribute("aPosA", this.posA);
    geo.setAttribute("aPosB", this.posB);
    geo.setAttribute("aColA", this.colA);
    geo.setAttribute("aColB", this.colB);
    geo.setAttribute("aRand", new THREE.BufferAttribute(this.rand, 4));

    this.cur = { ...placementFor("dust", true) };
    this.field = additive(fieldVert, fieldFrag, {
      uTime: { value: 0 },
      uMix: { value: 1 },
      uPx: { value: 1 },
      uSize: { value: 2.0 },
      uDim: { value: 0 },
      uAmbient: { value: this.reduced ? 0 : 1 },
      uPulse: { value: 0 },
      uAspect: { value: 1 },
      uGlow: { value: 0 },
      uClickT: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uClick: { value: new THREE.Vector2(0, 0) },
      uWave: { value: 0 },
      uWaveK: { value: 1 },
      uWaveSpeed: { value: 1 },
      uWaveDir: { value: new THREE.Vector3(1, 0, 0) },
    });
    const points = (this.points = new THREE.Points(geo, this.field));
    points.frustumCulled = false;
    this.group.add(points);

    // hero figure: the retrievable chunks and the lines from query to neighbours
    const hero = this.formation("clusters");
    const idx = hero.anchors ?? new Uint32Array(0);
    const m = idx.length;
    this.anchorLocal = new Float32Array(m * 3);
    for (let i = 0; i < m; i++) {
      this.anchorLocal[i * 3] = hero.pos[idx[i] * 3];
      this.anchorLocal[i * 3 + 1] = hero.pos[idx[i] * 3 + 1];
      this.anchorLocal[i * 3 + 2] = hero.pos[idx[i] * 3 + 2];
    }
    this.anchorScreen = new Float32Array(m * 3);
    this.hotFlag = new Uint8Array(m);
    this.anchorHot = new THREE.BufferAttribute(new Float32Array(m), 1);
    this.anchorHot.setUsage(THREE.DynamicDrawUsage);
    const aGeo = new THREE.BufferGeometry();
    aGeo.setAttribute("position", new THREE.BufferAttribute(this.anchorLocal, 3));
    aGeo.setAttribute("aHot", this.anchorHot);
    this.anchorMat = additive(anchorVert, anchorFrag, {
      uPx: { value: 1 },
      uShow: { value: 0 },
    });
    const anchors = new THREE.Points(aGeo, this.anchorMat);
    anchors.frustumCulled = false;
    this.group.add(anchors);

    this.linePos = new THREE.BufferAttribute(new Float32Array(K * 6), 3);
    this.lineCol = new THREE.BufferAttribute(new Float32Array(K * 6), 3);
    this.linePos.setUsage(THREE.DynamicDrawUsage);
    this.lineCol.setUsage(THREE.DynamicDrawUsage);
    this.lineGeo = new THREE.BufferGeometry();
    this.lineGeo.setAttribute("position", this.linePos);
    this.lineGeo.setAttribute("color", this.lineCol);
    const lines = new THREE.LineSegments(
      this.lineGeo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    lines.frustumCulled = false;
    this.group.add(lines);

    this.scene.add(this.group);
    this.camera.position.set(0, 0, CAMERA_Z);
    this.setLevel(opts.lite ? 1 : 0);
    this.resize();

    window.addEventListener("resize", this.resize);
    window.addEventListener("pointermove", this.onPointer, { passive: true });
    window.addEventListener("pointerdown", this.onPress, { passive: true });
    window.addEventListener("scroll", this.onScroll, { passive: true });
    canvas.addEventListener("webglcontextlost", this.onLost);
    document.addEventListener("visibilitychange", this.onVisibility);

    this.ready = this.renderer
      .compileAsync(this.scene, this.camera)
      .catch(() => undefined)
      .then(() => {
        if (this.disposed) return;
        this.renderer.render(this.scene, this.camera);
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.tick);
      });
  }

  /** Called once the preloader lifts: the field starts following the page. */
  start() {
    this.started = true;
  }

  /** A shockwave through the field. */
  pulse() {
    if (!this.reduced) this.pulseT = 0.0001;
  }

  onHud(listener: ((h: Hud) => void) | null) {
    this.hudListener = listener;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("pointermove", this.onPointer);
    window.removeEventListener("pointerdown", this.onPress);
    window.removeEventListener("scroll", this.onScroll);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.scene.traverse((o) => {
      const mesh = o as THREE.Points;
      mesh.geometry?.dispose();
      (mesh.material as THREE.Material | undefined)?.dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  /** Draw fewer points at a lower resolution. A shuffled order keeps every shape whole. */
  private setLevel(level: number) {
    this.level = level;
    const { share, size } = LEVELS[level];
    this.field.uniforms.uSize.value = size;
    if (share < 1) {
      if (!this.order) {
        const o = (this.order = Uint32Array.from({ length: this.n }, (_, i) => i));
        for (let i = this.n - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [o[i], o[j]] = [o[j], o[i]];
        }
      }
      const keep = this.order.slice(0, Math.floor(this.n * share));
      this.points.geometry.setIndex(new THREE.BufferAttribute(keep, 1));
    }
  }

  /** Averages the real time between frames and steps down when it stays too long. */
  private measure(now: number) {
    const m = this.meter;
    const gap = now - m.last;
    m.last = now;
    if (!this.started || gap > 1000) return; // hidden tab, or a one-off stall
    // give the reveal (or the last step down) a moment to settle
    if (!m.from) m.from = now + 700;
    if (now < m.from) return;
    m.sum += gap;
    if (++m.count < METER_FRAMES && m.sum < 1200) return;
    const avg = m.sum / m.count;
    m.sum = m.count = 0;
    if (avg < SLOW_MS) return;
    if (this.level < LEVELS.length - 1) {
      // far off the mark: go straight to the bottom
      this.setLevel(avg > HOPELESS_MS * 2 ? LEVELS.length - 1 : this.level + 1);
      this.resize(true);
      m.from = now + 400;
    } else if (avg > HOPELESS_MS) {
      this.opts.onGiveUp();
    }
  }

  private formation(id: SceneId) {
    let f = this.cache.get(id);
    if (!f) {
      f = buildFormation(id, this.n);
      this.cache.set(id, f);
    }
    return f;
  }

  private setScene(id: SceneId) {
    if (id === this.sceneId) return;
    this.bake();
    const f = this.formation(id);
    (this.posB.array as Float32Array).set(f.pos);
    (this.colB.array as Float32Array).set(f.col);
    this.posB.needsUpdate = true;
    this.colB.needsUpdate = true;
    this.sceneId = id;
    this.mix = this.reduced ? 1 : 0;
  }

  /** Freeze what is on screen right now into the "from" buffers, so a new morph can start from it. */
  private bake() {
    const a = this.posA.array as Float32Array;
    const b = this.posB.array as Float32Array;
    const ca = this.colA.array as Float32Array;
    const cb = this.colB.array as Float32Array;
    if (this.mix >= 1) {
      a.set(b);
      ca.set(cb);
    } else {
      const r = this.rand;
      const f = this.tmpF;
      const t = this.time * 0.5;
      for (let i = 0; i < this.n; i++) {
        let e = Math.min(1, Math.max(0, this.mix * (1 + STAGGER) - r[i * 4] * STAGGER));
        e = e * e * (3 - 2 * e);
        const i3 = i * 3;
        const x = a[i3] + (b[i3] - a[i3]) * e;
        const y = a[i3 + 1] + (b[i3 + 1] - a[i3 + 1]) * e;
        const z = a[i3 + 2] + (b[i3 + 2] - a[i3 + 2]) * e;
        flowJS(
          x * 0.7 + r[i * 4 + 1] * 6.2831,
          y * 0.7 + r[i * 4 + 2] * 6.2831,
          z * 0.7 + r[i * 4 + 3] * 6.2831,
          t,
          f,
        );
        const amp = 0.42 * Math.sin(e * Math.PI);
        a[i3] = x + f[0] * amp;
        a[i3 + 1] = y + f[1] * amp;
        a[i3 + 2] = z + f[2] * amp;
        const i4 = i * 4;
        for (let c = 0; c < 4; c++) ca[i4 + c] += (cb[i4 + c] - ca[i4 + c]) * e;
      }
    }
    this.posA.needsUpdate = true;
    this.colA.needsUpdate = true;
  }

  private onLost = () => this.opts.onGiveUp();

  private onScroll = () => {
    this.lastInput = performance.now();
  };

  private resize = (force: unknown = false) => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    // phones resize the viewport as the address bar hides; ignore those small changes
    if (force !== true && w === this.width && Math.abs(h - this.height) < 140) return;
    this.width = w;
    this.height = h;
    const dpr = Math.min(window.devicePixelRatio || 1, LEVELS[this.level].dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * CAMERA_Z;
    this.halfW = this.halfH * this.camera.aspect;
    this.wide = w >= 1024 && w / h > 1.15;
    this.fit = Math.min(1.08, Math.max(0.76, w / 1440));
    this.field.uniforms.uPx.value = dpr;
    this.field.uniforms.uAspect.value = w / h;
    this.anchorMat.uniforms.uPx.value = dpr;
  };

  private onPointer = (e: PointerEvent) => {
    this.pointer.cx = e.clientX;
    this.pointer.cy = e.clientY;
    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    this.pointer.mouse = e.pointerType === "mouse" || e.pointerType === "pen";
    this.pointer.at = this.lastInput = performance.now();
  };

  private onPress = (e: PointerEvent) => {
    this.lastInput = performance.now();
    if (this.reduced) return;
    (this.field.uniforms.uClick.value as THREE.Vector2).set(
      (e.clientX / window.innerWidth) * 2 - 1,
      1 - (e.clientY / window.innerHeight) * 2,
    );
    this.clickT = 0.0001;
  };

  private onVisibility = () => {
    if (!document.hidden) this.last = performance.now();
  };

  /** Which `data-scene` element is crossing the middle of the viewport? */
  private track(now: number) {
    if (this.frame % 90 === 0 || this.els.length === 0) {
      this.els = Array.from(document.querySelectorAll<HTMLElement>("[data-scene]"));
    }
    const focus = window.innerHeight * 0.5;
    let best: string | undefined;
    let bestDist = Infinity;
    for (const el of this.els) {
      const r = el.getBoundingClientRect();
      const dist =
        r.top <= focus && r.bottom >= focus
          ? 0
          : Math.min(Math.abs(r.top - focus), Math.abs(r.bottom - focus));
      if (dist < bestDist) {
        bestDist = dist;
        best = el.dataset.scene;
      }
    }
    if (!best) return;
    const id = best as SceneId;
    if (id !== this.candidate) {
      this.candidate = id;
      this.candidateSince = now;
    }
    // a short settle time stops a fast scroll from firing every scene on the way past
    if (id !== this.sceneId && now - this.candidateSince > 140) this.setScene(id);
  }

  private tick = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    this.measure(now);
    // the background drifts slowly, so 60 frames a second is plenty on a 120 Hz screen,
    // and half of that will do while nobody is touching the page
    const idle =
      now - this.lastInput > IDLE_AFTER_MS && this.mix >= 1 && !this.pulseT && !this.clickT;
    if (now - this.lastDraw < (idle ? 30 : 10)) return;
    this.lastDraw = now;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    this.frame++;

    if (this.started) this.track(now);
    if (this.mix < 1) this.mix = Math.min(1, this.mix + dt / MORPH_SECONDS);

    const target = placementFor(this.sceneId, this.wide, this.fit);
    const k = this.reduced ? 1 : 1 - Math.exp(-dt * 2.4);
    const c = this.cur;
    c.x += (target.x - c.x) * k;
    c.y += (target.y - c.y) * k;
    c.scale += (target.scale - c.scale) * k;
    c.rx += (target.rx - c.rx) * k;
    c.ry += (target.ry - c.ry) * k;
    c.dim += ((this.started ? target.dim : 0) - c.dim) * k;
    c.wave += ((this.reduced ? 0 : target.wave) - c.wave) * k;
    c.waveK += (target.waveK - c.waveK) * k;
    c.waveSpeed += (target.waveSpeed - c.waveSpeed) * k;
    const dir = this.field.uniforms.uWaveDir.value as THREE.Vector3;
    dir.x += (target.waveDir[0] - dir.x) * k;
    dir.y += (target.waveDir[1] - dir.y) * k;
    dir.z += (target.waveDir[2] - dir.z) * k;

    if (!this.reduced) {
      if (target.spin > 0) this.spinPhase += target.spin * dt;
      else {
        // come to rest facing the reader
        const rest = Math.round(this.spinPhase / (Math.PI * 2)) * Math.PI * 2;
        this.spinPhase += (rest - this.spinPhase) * k;
      }
      const pk = 1 - Math.exp(-dt * 3);
      this.par.x += (this.pointer.x - this.par.x) * pk;
      this.par.y += (this.pointer.y - this.par.y) * pk;
    }

    this.group.position.set(c.x * this.halfW, c.y * this.halfH, 0);
    this.group.scale.setScalar(c.scale);
    this.group.rotation.set(c.rx + this.par.y * 0.07, c.ry + this.spinPhase + this.par.x * 0.12, 0);

    if (this.pulseT > 0) {
      this.pulseT += dt / 1.8;
      if (this.pulseT >= 1) this.pulseT = 0;
    }

    const u = this.field.uniforms;
    u.uTime.value = this.time;
    u.uMix.value = this.mix;
    u.uDim.value = c.dim;
    u.uWave.value = c.wave;
    u.uWaveK.value = c.waveK;
    u.uWaveSpeed.value = c.waveSpeed;
    u.uPulse.value = this.pulseT;
    // the pointer's light: on while a mouse is moving about, fading out when it rests or leaves
    const p = this.pointer;
    const lit = p.mouse && now - p.at < 9000 ? 1 : 0;
    this.glow += (lit - this.glow) * (1 - Math.exp(-dt * 3));
    u.uGlow.value = this.glow;
    (u.uPointer.value as THREE.Vector2).set(p.x, -p.y);
    if (this.clickT > 0) {
      this.clickT += dt / 1.1;
      if (this.clickT >= 1) this.clickT = 0;
    }
    u.uClickT.value = this.clickT;

    const showTarget = this.started && this.sceneId === "clusters" && this.mix > 0.72 ? 1 : 0;
    this.show += (showTarget - this.show) * (1 - Math.exp(-dt * 3));
    this.anchorMat.uniforms.uShow.value = this.show * c.dim;
    this.retrieve(dt, now);

    this.renderer.render(this.scene, this.camera);
  };

  /** The hero figure: find the K chunks nearest the query and draw lines to them. */
  private retrieve(dt: number, now: number) {
    const m = this.hotFlag.length;
    const active = this.show > 0.02 && m > 0;
    const hot = this.anchorHot.array as Float32Array;
    const lp = this.linePos.array as Float32Array;
    const lc = this.lineCol.array as Float32Array;

    if (!active) {
      if (this.hudWasActive) {
        this.hudWasActive = false;
        lc.fill(0);
        hot.fill(0);
        this.lineCol.needsUpdate = true;
        this.anchorHot.needsUpdate = true;
        this.hud.active = false;
        this.hud.hits = [];
        this.hudListener?.(this.hud);
      }
      return;
    }
    this.hudWasActive = true;

    const W = this.width;
    const H = this.height;
    this.group.updateMatrixWorld();
    this.camera.updateMatrixWorld();
    const e = this.tmpM
      .multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)
      .multiply(this.group.matrixWorld).elements;

    const L = this.anchorLocal;
    const S = this.anchorScreen;
    for (let i = 0; i < m; i++) {
      const x = L[i * 3];
      const y = L[i * 3 + 1];
      const z = L[i * 3 + 2];
      const w = e[3] * x + e[7] * y + e[11] * z + e[15];
      S[i * 3] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w) * 0.5 * W + 0.5 * W;
      S[i * 3 + 1] = 0.5 * H - ((e[1] * x + e[5] * y + e[9] * z + e[13]) / w) * 0.5 * H;
      S[i * 3 + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) / w;
    }

    // where the query wants to be: under the mouse if it is near the cloud, else wandering
    const cw = e[15];
    const cx = (e[12] / cw) * 0.5 * W + 0.5 * W;
    const cy = 0.5 * H - (e[13] / cw) * 0.5 * H;
    const span = Math.min(W, H) * (this.wide ? 0.2 : 0.17);
    const t = this.reduced ? 2 : this.time;
    let tx = cx + Math.sin(t * 0.43) * span * 1.15 + Math.sin(t * 0.17 + 2) * span * 0.4;
    let ty = cy + Math.sin(t * 0.36 + 1.3) * span * 0.75;
    let auto = true;
    const p = this.pointer;
    if (p.mouse && now - p.at < 6000 && p.cy < H) {
      let near = Infinity;
      for (let i = 0; i < m; i++) {
        const dx = S[i * 3] - p.cx;
        const dy = S[i * 3 + 1] - p.cy;
        const d = dx * dx + dy * dy;
        if (d < near) near = d;
      }
      if (near < (Math.min(W, H) * 0.16) ** 2) {
        tx = p.cx;
        ty = p.cy;
        auto = false;
      }
    }
    const q = this.q;
    if (!q.init) {
      q.x = tx;
      q.y = ty;
      q.init = true;
    }
    const qk = 1 - Math.exp(-dt * (auto ? 2.5 : 16));
    q.x += (tx - q.x) * qk;
    q.y += (ty - q.y) * qk;

    // K nearest in screen space (small insertion list)
    const bestI = new Int32Array(K).fill(-1);
    const bestD = new Float32Array(K).fill(Infinity);
    for (let i = 0; i < m; i++) {
      const dx = S[i * 3] - q.x;
      const dy = S[i * 3 + 1] - q.y;
      const d = dx * dx + dy * dy;
      if (d >= bestD[K - 1]) continue;
      let j = K - 1;
      while (j > 0 && bestD[j - 1] > d) {
        bestD[j] = bestD[j - 1];
        bestI[j] = bestI[j - 1];
        j--;
      }
      bestD[j] = d;
      bestI[j] = i;
    }

    // keep a neighbour in its slot while it stays in the set, so lines don't flicker
    const slots = this.slots;
    for (const s of slots) {
      if (s.idx >= 0 && !bestI.includes(s.idx)) s.idx = -1;
    }
    for (let j = 0; j < K; j++) {
      const i = bestI[j];
      if (i < 0 || slots.some((s) => s.idx === i)) continue;
      const free = slots.find((s) => s.idx < 0);
      if (free) {
        free.idx = i;
        free.life = 0;
      }
    }

    // the query's depth is the mean depth of what it found
    let zAvg = 0;
    let found = 0;
    for (const s of slots)
      if (s.idx >= 0) {
        zAvg += S[s.idx * 3 + 2];
        found++;
      }
    zAvg = found ? zAvg / found : 0.9;
    const Q = this.tmpV.set((q.x / W) * 2 - 1, 1 - (q.y / H) * 2, zAvg).unproject(this.camera);
    this.group.worldToLocal(Q);

    this.hotFlag.fill(0);
    const vis = this.show;
    slots.forEach((s, j) => {
      const o = j * 6;
      if (s.idx < 0) {
        lc.fill(0, o, o + 6);
        return;
      }
      this.hotFlag[s.idx] = 1;
      s.life = Math.min(1, s.life + dt * 5);
      const g = 1 - (1 - s.life) ** 3;
      const px = L[s.idx * 3];
      const py = L[s.idx * 3 + 1];
      const pz = L[s.idx * 3 + 2];
      lp[o] = Q.x;
      lp[o + 1] = Q.y;
      lp[o + 2] = Q.z;
      lp[o + 3] = Q.x + (px - Q.x) * g;
      lp[o + 4] = Q.y + (py - Q.y) * g;
      lp[o + 5] = Q.z + (pz - Q.z) * g;
      const a = vis * (0.5 + 0.5 * s.life);
      lc[o] = 0.85 * a;
      lc[o + 1] = 0.95 * a;
      lc[o + 2] = 1.0 * a;
      lc[o + 3] = 0.3 * a;
      lc[o + 4] = 0.72 * a;
      lc[o + 5] = 0.95 * a;
    });
    for (let i = 0; i < m; i++) hot[i] += (this.hotFlag[i] - hot[i]) * 0.22;
    this.linePos.needsUpdate = true;
    this.lineCol.needsUpdate = true;
    this.anchorHot.needsUpdate = true;

    if (this.hudListener) {
      const h = this.hud;
      h.active = this.show > 0.5;
      h.qx = q.x;
      h.qy = q.y;
      h.auto = auto;
      const far = Math.sqrt(bestD[K - 1]) || 1;
      h.hits.length = 0;
      for (let j = 0; j < 3; j++) {
        const i = bestI[j];
        if (i < 0) continue;
        h.hits.push({
          x: S[i * 3],
          y: S[i * 3 + 1],
          id: i,
          score: 0.98 - 0.2 * (Math.sqrt(bestD[j]) / far),
        });
      }
      this.hudListener(h);
    }
  }
}
