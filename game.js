/* 데스크 레이서 — Three.js 레이싱 엔진 (트랙 생성, 소품, 차량 물리, 카메라, 랩 타이밍) */
import * as THREE from "three";

export const DESK = { hx: 12.6, hz: 7.6 };
const TRACK_W = 1.8, N = 640, LAPS = 3, STEP = 1 / 120;
const MAX_ON = 8, MAX_OFF = 3.4, KMH = 24;

/* ---------- 절차적 텍스처 ---------- */
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
const woodTex = () => canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = "#a8703f"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * h, a = Math.random() * 0.18;
    g.strokeStyle = Math.random() < 0.5 ? `rgba(70,38,15,${a})` : `rgba(230,180,120,${a * 0.7})`;
    g.lineWidth = 0.6 + Math.random() * 2.4; g.beginPath();
    for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / (60 + i % 40) + i) * 4);
    g.stroke();
  }
  // 나뭇결 옹이
  for (let k = 0; k < 3; k++) { const x = Math.random() * w, y = Math.random() * h; for (let r = 4; r < 40; r += 4) { g.strokeStyle = `rgba(80,40,15,${0.25 - r / 200})`; g.beginPath(); g.ellipse(x, y, r * 2.2, r * 0.7, 0, 0, 7); g.stroke(); } }
}, true);
const roadTex = () => canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = "#3b3b42"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  g.fillStyle = "#f5f5f4"; g.fillRect(4, 0, 4, h); g.fillRect(w - 8, 0, 4, h);
  g.fillStyle = "#fbbf24"; g.fillRect(w / 2 - 2, 0, 4, h * 0.5);
}, true);
const curbTex = () => canvasTex(16, 64, (g, w, h) => { g.fillStyle = "#e11d48"; g.fillRect(0, 0, w, h); g.fillStyle = "#fafafa"; g.fillRect(0, 0, w, h / 2); }, true);
const checkerTex = () => canvasTex(128, 32, (g, w, h) => { const s = 16; for (let y = 0; y < h / s; y++) for (let x = 0; x < w / s; x++) { g.fillStyle = (x + y) % 2 ? "#111" : "#fff"; g.fillRect(x * s, y * s, s, s); } });
const bannerTex = (text) => canvasTex(512, 96, (g, w, h) => { g.fillStyle = "#c2410c"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "900 54px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 3); });

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
function mesh(geo, m, x = 0, y = 0, z = 0, cast = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; }

/* ---------- 책상 소품 ---------- */
const PROP = {
  mug() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(1.0, 0.9, 1.9, 40, 1, true), mat("#f4efe6", { side: THREE.DoubleSide }), 0, 0.95, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 40), mat("#f4efe6"), 0, 0.04, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.05, 40), mat("#3b2416", { roughness: 0.2 }), 0, 1.55, 0, false));
    g.add(mesh(new THREE.CylinderGeometry(1.01, 0.97, 0.5, 40, 1, true), mat("#0f766e"), 0, 1.0, 0, false));
    const h = mesh(new THREE.TorusGeometry(0.5, 0.12, 12, 24, Math.PI), mat("#f4efe6"), 1.0, 0.95, 0); h.rotation.z = -Math.PI / 2; g.add(h);
    return { g, col: { r: 1.05 } };
  },
  books() {
    const g = new THREE.Group(); const cs = ["#1e3a8a", "#b91c1c", "#15803d"];
    cs.forEach((c, i) => {
      const b = mesh(new THREE.BoxGeometry(2.6, 0.42, 1.8), mat(c), 0, 0.21 + i * 0.42, 0); b.rotation.y = (i - 1) * 0.08; g.add(b);
      const p = mesh(new THREE.BoxGeometry(2.5, 0.36, 1.72), mat("#f5f0e1"), 0.06, 0.21 + i * 0.42, 0, false); p.rotation.y = b.rotation.y; g.add(p);
    });
    return { g, col: { hw: 1.4, hd: 1.0 } };
  },
  pencil() {
    const g = new THREE.Group();
    const body = mesh(new THREE.CylinderGeometry(0.17, 0.17, 4.6, 6), mat("#facc15"), 0, 0.17, 0); body.rotation.z = Math.PI / 2; g.add(body);
    const tip = mesh(new THREE.ConeGeometry(0.17, 0.6, 6), mat("#f1d7a8"), 2.6, 0.17, 0); tip.rotation.z = -Math.PI / 2; g.add(tip);
    const lead = mesh(new THREE.ConeGeometry(0.06, 0.2, 6), mat("#222"), 2.82, 0.17, 0); lead.rotation.z = -Math.PI / 2; g.add(lead);
    const band = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.25, 12), mat("#a1a1aa", { metalness: 0.7, roughness: 0.3 }), -2.42, 0.17, 0); band.rotation.z = Math.PI / 2; g.add(band);
    const er = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.35, 12), mat("#f472b6"), -2.7, 0.17, 0); er.rotation.z = Math.PI / 2; g.add(er);
    return { g, col: { hw: 2.9, hd: 0.2 } };
  },
  eraser() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.3, 0.5, 0.65), mat("#f9a8d4"), -0.1, 0.25, 0));
    g.add(mesh(new THREE.BoxGeometry(0.75, 0.52, 0.67), mat("#2563eb"), 0.3, 0.25, 0));
    return { g, col: { hw: 0.7, hd: 0.36 } };
  },
  sticky() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.7, 0.06, 1.7), mat("#fde047"), 0, 0.03, 0, false));
    return { g, col: null };
  },
  notebook() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(6.2, 0.24, 4.2), mat("#f5f0e1"), 0, 0.12, 0));
    g.add(mesh(new THREE.BoxGeometry(6.3, 0.05, 4.3), mat("#334155"), 0, 0.265, 0));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.3, 4.3), mat("#94a3b8", { metalness: 0.6 }), -3.05, 0.15, 0));
    g.add(mesh(new THREE.BoxGeometry(2.4, 0.02, 0.8), mat("#f8fafc"), 0.8, 0.3, -1.2, false));
    return { g, col: { hw: 3.15, hd: 2.15 } };
  },
};

function lamp() {
  const g = new THREE.Group(), m = mat("#1f2937", { metalness: 0.5, roughness: 0.35 });
  g.add(mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.25, 32), m, 0, 0.12, 0));
  const a1 = mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 12), m, 0.9, 2.5, 0); a1.rotation.z = -0.35; g.add(a1);
  const a2 = mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 12), m, 3.2, 5.3, 0); a2.rotation.z = 1.1; g.add(a2);
  const hd = mesh(new THREE.ConeGeometry(0.9, 1.3, 32, 1, true), mat("#c2410c", { side: THREE.DoubleSide }), 5.0, 4.6, 0); hd.rotation.z = 0.6; g.add(hd);
  const bulb = mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff4d6" }), 4.85, 4.35, 0, false); g.add(bulb);
  return g;
}

function buildCar(color = "#ea580c") {
  const g = new THREE.Group(), body = mat(color, { roughness: 0.35, metalness: 0.2 });
  g.add(mesh(new THREE.BoxGeometry(0.52, 0.16, 1.0), body, 0, 0.19, 0));
  g.add(mesh(new THREE.BoxGeometry(0.42, 0.16, 0.46), mat("#111827", { roughness: 0.1, metalness: 0.4 }), 0, 0.34, -0.08));
  g.add(mesh(new THREE.BoxGeometry(0.56, 0.04, 0.16), body, 0, 0.38, -0.46));
  g.add(mesh(new THREE.BoxGeometry(0.04, 0.12, 0.08), mat("#111"), -0.2, 0.3, -0.46));
  g.add(mesh(new THREE.BoxGeometry(0.04, 0.12, 0.08), mat("#111"), 0.2, 0.3, -0.46));
  g.add(mesh(new THREE.BoxGeometry(0.12, 0.17, 1.01), mat("#fafafa"), 0, 0.195, 0, false));
  const hl = new THREE.MeshBasicMaterial({ color: "#fff7cc" });
  g.add(mesh(new THREE.BoxGeometry(0.1, 0.05, 0.02), hl, -0.17, 0.2, 0.51, false), mesh(new THREE.BoxGeometry(0.1, 0.05, 0.02), hl, 0.17, 0.2, 0.51, false));
  const wg = new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16), wm = mat("#18181b", { roughness: 0.9 });
  const wheels = [];
  for (const [x, z] of [[-0.29, 0.32], [0.29, 0.32], [-0.29, -0.32], [0.29, -0.32]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.13, z);
    const w = mesh(wg, wm); w.rotation.z = Math.PI / 2; piv.add(w); g.add(piv); wheels.push(piv);
  }
  g.userData.wheels = wheels;
  return g;
}

/* ---------- 경주 클래스 ---------- */
export class Race {
  constructor(el, hooks) {
    this.el = el; this.hooks = hooks;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.renderer.domElement.className = "gl";
    el.prepend(this.renderer.domElement);
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color("#2a1d14"); s.fog = new THREE.Fog("#2a1d14", 30, 60);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
    s.add(new THREE.HemisphereLight("#fff1e0", "#4a3020", 1.1));
    const sun = new THREE.DirectionalLight("#ffe7c2", 2.3); sun.position.set(-8, 18, -6); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 10, bottom: -10, near: 1, far: 50 });
    sun.shadow.bias = -0.0005; s.add(sun);
    const warm = new THREE.PointLight("#ffb366", 30, 30, 1.6); warm.position.set(-7.5, 4.6, -8.4); s.add(warm);
    // 책상
    const wt = woodTex(); wt.repeat.set(2, 2);
    const desk = mesh(new THREE.BoxGeometry(DESK.hx * 2 + 1, 0.8, DESK.hz * 2 + 1), mat("#a8703f", { map: wt, roughness: 0.55 }), 0, -0.4, 0, false); s.add(desk);
    const legM = mat("#5b3a20");
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.add(mesh(new THREE.BoxGeometry(0.8, 14, 0.8), legM, x * (DESK.hx - 0.2), -7.8, z * (DESK.hz - 0.2), false));
    const L = lamp(); L.position.set(-12.4, 0, -8.4); L.rotation.y = 0.4; s.add(L);
    this.car = buildCar(); s.add(this.car);
    this.trackGroup = new THREE.Group(); s.add(this.trackGroup);
    this.keys = {}; this.auto = false; this.state = "idle"; this.t0 = performance.now();
    this.resize(); addEventListener("resize", () => this.resize());
    new ResizeObserver(() => this.resize()).observe(el);
    this.last = performance.now(); this.acc = 0;
    this.renderer.setAnimationLoop(() => this.frame());
  }
  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 72 : 55; this.camera.updateProjectionMatrix();
  }

  /* 코스 로드: 컨트롤 포인트 → CatmullRom 스플라인 → 리본 메시 */
  load(course) {
    this.course = course;
    this.trackGroup.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { if (m) { m.map?.dispose(); m.dispose(); } }); });
    this.trackGroup.clear();
    const curve = new THREE.CatmullRomCurve3(course.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, "centripetal");
    const P = curve.getSpacedPoints(N); P.pop();
    const S = this.S = P.map((p, i) => {
      const a = P[(i - 1 + N) % N], b = P[(i + 1) % N];
      let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      return { x: p.x, z: p.z, tx, tz, nx: -tz, nz: tx };
    });
    this.length = curve.getLength();
    const ribbon = (inner, outer, y, m, vScale) => {
      const pos = [], uv = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const s = S[i % N], v = (i / N) * this.length / vScale;
        pos.push(s.x + s.nx * inner, y, s.z + s.nz * inner, s.x + s.nx * outer, y, s.z + s.nz * outer);
        uv.push(0, v, 1, v);
        if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      const o = new THREE.Mesh(geo, m); o.receiveShadow = true; this.trackGroup.add(o); return o;
    };
    const W2 = TRACK_W / 2;
    ribbon(W2, -W2, 0.02, new THREE.MeshStandardMaterial({ map: roadTex(), roughness: 0.85, side: THREE.DoubleSide }), 2.2);
    const cm = new THREE.MeshStandardMaterial({ map: curbTex(), roughness: 0.7, side: THREE.DoubleSide });
    ribbon(W2 + 0.28, W2, 0.025, cm, 1.2); ribbon(-W2, -W2 - 0.28, 0.025, cm.clone(), 1.2);
    // 출발선 + 게이트
    const s0 = S[0], ang = Math.atan2(s0.tx, s0.tz);
    const line = mesh(new THREE.PlaneGeometry(TRACK_W, 0.45), new THREE.MeshStandardMaterial({ map: checkerTex() }), s0.x, 0.03, s0.z, false);
    line.rotation.set(-Math.PI / 2, 0, ang); this.trackGroup.add(line);
    const gate = new THREE.Group(), pm = mat("#e5e7eb", { metalness: 0.4 });
    gate.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 10), pm, W2 + 0.45, 1.05, 0), mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 10), pm, -W2 - 0.45, 1.05, 0));
    const bn = mesh(new THREE.BoxGeometry(TRACK_W + 1.1, 0.42, 0.06), [pm, pm, pm, pm, new THREE.MeshBasicMaterial({ map: bannerTex("DESK RACER") }), new THREE.MeshBasicMaterial({ map: bannerTex("DESK RACER") })], 0, 2.0, 0);
    gate.add(bn); gate.position.set(s0.x, 0, s0.z); gate.rotation.y = ang; this.trackGroup.add(gate);
    // 소품 (트랙과 겹치면 바깥으로 밀어냄)
    this.colliders = [];
    for (const p of course.props || []) {
      const make = PROP[p.type]; if (!make) continue;
      const { g, col } = make(); let x = p.x, z = p.z; const rot = p.rot || 0;
      if (col) {
        const rad = col.r ?? Math.min(col.hw, col.hd) + 0.1;
        for (let it = 0; it < 6; it++) {
          const n = this.nearest(x, z, -1); const need = W2 + 0.45 + rad;
          if (n.d >= need) break;
          const sx = S[n.i], side = Math.sign((x - sx.x) * sx.nx + (z - sx.z) * sx.nz) || 1;
          x = sx.x + sx.nx * need * side * 1.02; z = sx.z + sx.nz * need * side * 1.02;
        }
        if (col.hw && this.nearest(x, z, -1).d < W2 + 0.4) continue; // 긴 소품이 트랙을 가로지르면 생략
        this.colliders.push({ x, z, rot, ...col });
      }
      g.position.set(x, 0, z); g.rotation.y = -rot; this.trackGroup.add(g);
    }
    this.reset(); this.state = "idle"; this.drawMini();
  }

  nearest(x, z, hint) {
    const S = this.S; let best = 1e9, bi = 0;
    const scan = (i) => { const s = S[(i + N) % N], d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < best) { best = d; bi = (i + N) % N; } };
    if (hint < 0) for (let i = 0; i < N; i++) scan(i); else for (let i = hint - 50; i <= hint + 50; i++) scan(i);
    return { i: bi, d: Math.sqrt(best) };
  }

  reset() {
    const s = this.S[N - 10];
    this.c = { x: s.x, z: s.z, h: Math.atan2(s.tx, s.tz), v: 0, steer: 0, idx: N - 10, on: true };
    Object.assign(this, { lap: 1, raceT: 0, lapT: 0, laps: [], cp: 0, off: 0, hits: 0, top: 0, hitCd: 0 });
    this.best = this.hooks.getBest?.() ?? null;
    this.syncCar(); this.hud();
  }
  start() { this.reset(); this.state = "count"; this.countT = 3; this.hooks.banner?.("3", "", 900); }
  setAuto(on) { this.auto = on; if (on && (this.state === "idle" || this.state === "done")) this.start(); }

  input() {
    if (this.auto) return this.autopilot();
    const k = this.keys;
    return { thr: k.ArrowUp || k.KeyW || k.up ? 1 : 0, brk: k.ArrowDown || k.KeyS || k.down ? 1 : 0, st: (k.ArrowLeft || k.KeyA || k.left ? 1 : 0) - (k.ArrowRight || k.KeyD || k.right ? 1 : 0) };
  }
  autopilot() {
    const c = this.c, S = this.S, look = Math.floor(10 + c.v * 3.2);
    const tg = S[(c.idx + look) % N], want = Math.atan2(tg.x - c.x, tg.z - c.z);
    let d = want - c.h; d = Math.atan2(Math.sin(d), Math.cos(d));
    const a = S[c.idx], b = S[(c.idx + 70) % N], turn = Math.abs(Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz));
    const vmax = MAX_ON * (1 - Math.min(1, turn / 1.6) * 0.55);
    return { thr: c.v < vmax ? 1 : 0, brk: c.v > vmax + 0.8 ? 1 : 0, st: Math.max(-1, Math.min(1, d * 3)) };
  }

  step(dt) {
    const c = this.c;
    if (this.state === "count") { this.countT -= dt; const n = Math.ceil(this.countT); if (n !== this._cn) { this._cn = n; if (n > 0) this.hooks.banner?.(String(n), "", 900); } if (this.countT <= 0) { this.state = "race"; this._cn = null; this.hooks.banner?.(this.hooks.t("go"), "", 800); } }
    const racing = this.state === "race";
    const inp = racing ? this.input() : { thr: 0, brk: 0, st: 0 };
    if (!racing) c.v *= Math.max(0, 1 - dt * 3);
    const max = c.on ? MAX_ON : MAX_OFF;
    if (inp.thr) c.v += (c.v < max ? 7 : 0) * dt;
    if (inp.brk) c.v -= (c.v > 0 ? 16 : 4) * dt;
    c.v -= c.v * (c.on ? 0.32 : 2.4) * dt;
    if (c.v > max && !c.on) c.v -= 10 * dt;
    c.v = Math.max(-2.5, Math.min(MAX_ON, c.v));
    if (!inp.thr && !inp.brk && Math.abs(c.v) < 0.05) c.v = 0;
    const maxSt = 0.55 - 0.3 * Math.min(1, Math.abs(c.v) / MAX_ON);
    c.steer += (inp.st * maxSt - c.steer) * Math.min(1, dt * 10);
    c.h += (c.v / 0.9) * Math.tan(c.steer) * dt;
    c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt;
    // 충돌: 책상 가장자리, 소품
    this.hitCd -= dt;
    const bump = () => { c.v *= 0.45; if (this.hitCd <= 0 && racing) { this.hits++; this.hitCd = 0.6; } };
    if (Math.abs(c.x) > DESK.hx - 0.4) { c.x = Math.sign(c.x) * (DESK.hx - 0.4); bump(); }
    if (Math.abs(c.z) > DESK.hz - 0.4) { c.z = Math.sign(c.z) * (DESK.hz - 0.4); bump(); }
    for (const o of this.colliders) {
      if (o.r) { const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), m = o.r + 0.35; if (d < m) { c.x = o.x + dx / d * m; c.z = o.z + dz / d * m; bump(); } }
      else {
        const cs = Math.cos(o.rot), sn = Math.sin(o.rot), dx = c.x - o.x, dz = c.z - o.z;
        const lx = dx * cs + dz * sn, lz = -dx * sn + dz * cs;
        const qx = Math.max(-o.hw, Math.min(o.hw, lx)), qz = Math.max(-o.hd, Math.min(o.hd, lz));
        let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
        if (d < 0.35) {
          if (d < 1e-4) { // 박스 내부: 가장 가까운 면 밖으로
            if (o.hw - Math.abs(lx) < o.hd - Math.abs(lz)) { ex = (Math.sign(lx) || 1) * (o.hw + 0.36); ez = lz; } else { ex = lx; ez = (Math.sign(lz) || 1) * (o.hd + 0.36); }
          } else { ex = qx + ex / d * 0.36; ez = qz + ez / d * 0.36; }
          c.x = o.x + ex * cs - ez * sn; c.z = o.z + ex * sn + ez * cs; bump();
        }
      }
    }
    // 트랙 위치 & 랩
    const prev = c.idx, n = this.nearest(c.x, c.z, c.idx); c.idx = n.i;
    const on = n.d <= TRACK_W / 2 + 0.2;
    if (racing && c.on && !on) { this.off++; this.hooks.banner?.(this.hooks.t("offtrack"), "", 700); }
    c.on = on;
    if (racing) {
      this.raceT += dt; this.lapT += dt; this.top = Math.max(this.top, c.v);
      const f = c.idx / N;
      if (this.cp < 3 && f > (this.cp + 1) * 0.25 && f < (this.cp + 1) * 0.25 + 0.15) this.cp++;
      if (prev > N * 0.85 && c.idx < N * 0.15 && this.cp >= 3) this.lapDone();
    }
  }
  lapDone() {
    const lt = this.lapT; this.laps.push(lt); this.lapT = 0; this.cp = 0;
    const isBest = this.best == null || lt < this.best;
    if (isBest) { this.best = lt; this.hooks.setBest?.(lt); }
    if (this.lap >= LAPS) {
      this.state = "done";
      this.hooks.banner?.(this.hooks.t("finish"), fmt(this.raceT), 2600);
      this.hooks.finish?.({ laps: this.laps.slice(), total: this.raceT, off: this.off, hits: this.hits, top: Math.round(this.top * KMH), auto: this.auto });
      if (this.auto) setTimeout(() => { if (this.auto && this.state === "done") this.start(); }, 4500);
    } else { this.lap++; this.hooks.banner?.(isBest && this.laps.length > 1 ? this.hooks.t("newBest") : `${this.hooks.t("lap")} ${this.lap}/${LAPS}`, fmt(lt), 1400); }
  }

  syncCar() {
    const c = this.c; this.car.position.set(c.x, 0, c.z); this.car.rotation.y = c.h;
    const w = this.car.userData.wheels; w[0].rotation.y = w[1].rotation.y = c.steer;
    this.spin = (this.spin || 0) + c.v * 0.12; w.forEach((p) => (p.children[0].rotation.x = this.spin));
  }
  camUpdate(dt) {
    const c = this.c, cam = this.camera;
    if (this.state === "idle" || this.state === "done") {
      const t = (performance.now() - this.t0) / 1000 * 0.12;
      const target = new THREE.Vector3(Math.sin(t) * 15, 13, Math.cos(t) * 13);
      cam.position.lerp(target, 1 - Math.exp(-dt * 2)); cam.lookAt(0, 0, 0); return;
    }
    const fx = Math.sin(c.h), fz = Math.cos(c.h);
    const port = cam.aspect < 1, back = port ? 4.2 : 3.4;
    const want = new THREE.Vector3(c.x - fx * back, port ? 2.9 : 1.75, c.z - fz * back);
    cam.position.lerp(want, 1 - Math.exp(-dt * 6));
    cam.lookAt(c.x + fx * 1.6, 0.35, c.z + fz * 1.6);
  }
  /* 시뮬레이션을 앞으로 감기(스크린샷·테스트용) */
  advance(sec) { for (let i = 0; i < sec / STEP; i++) this.step(STEP); this.syncCar(); for (let k = 0; k < 30; k++) this.camUpdate(0.05); }
  frame() {
    const now = performance.now(); let dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    if (this.S) { this.acc += dt; while (this.acc >= STEP) { this.step(STEP); this.acc -= STEP; } this.syncCar(); this.camUpdate(dt); this.hud(); this.drawMini(); }
    this.renderer.render(this.scene, this.camera);
  }
  hud() { this.hooks.hud?.({ lap: Math.min(this.lap, LAPS), laps: LAPS, time: this.raceT, last: this.laps.at(-1), best: this.best, speed: Math.round(Math.abs(this.c.v) * KMH) }); }

  drawMini() {
    const cv = this.hooks.mini; if (!cv || !this.S) return;
    const g = cv.getContext("2d"), W = cv.width, H = cv.height, sx = W / (DESK.hx * 2), sz = H / (DESK.hz * 2);
    const X = (x) => (x + DESK.hx) * sx, Z = (z) => (z + DESK.hz) * sz;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 5; g.lineJoin = "round"; g.beginPath();
    this.S.forEach((s, i) => (i ? g.lineTo(X(s.x), Z(s.z)) : g.moveTo(X(s.x), Z(s.z)))); g.closePath(); g.stroke();
    g.fillStyle = "rgba(251,191,36,.7)";
    for (const o of this.colliders) { if (o.r) { g.beginPath(); g.arc(X(o.x), Z(o.z), o.r * sx, 0, 7); g.fill(); } else { g.save(); g.translate(X(o.x), Z(o.z)); g.rotate(o.rot); g.fillRect(-o.hw * sx, -o.hd * sz, o.hw * 2 * sx, o.hd * 2 * sz); g.restore(); } }
    const s0 = this.S[0]; g.fillStyle = "#fff"; g.fillRect(X(s0.x) - 3, Z(s0.z) - 3, 6, 6);
    g.fillStyle = "#f97316"; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(X(this.c.x), Z(this.c.z), 5, 0, 7); g.fill(); g.stroke();
  }
}

export const fmt = (t) => t == null ? "—" : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}`;
