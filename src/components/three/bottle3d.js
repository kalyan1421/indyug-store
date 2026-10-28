/* INDYUG 3D pack renderer: PET bottles (50 ml – 1 L), the 5 L tub and the 15 L tin, drawn in code.
   Labels are painted on a canvas from the real INDYUG label layout; oil fills with a live pour.
   mountPack(canvas, { slug, size, oils, interactive, onReady }) -> controller
   Ported from the v2 storefront; loaded only on the client, on demand. */
import * as THREE from "three";

const OIL = {
  "groundnut-oil": { liquid: "#dfa92c", name: ["GROUNDNUT", "OIL"] },
  "sesame-oil": { liquid: "#c4862a", name: ["SESAME", "OIL"] },
  "safflower-oil": { liquid: "#efc23f", name: ["SAFFLOWER", "OIL"] },
  "mustard-oil": { liquid: "#a85e1c", name: ["MUSTARD", "OIL"] },
  "coconut-oil": { liquid: "#f1ead2", name: ["COCONUT", "OIL"] },
  "niger-oil": { liquid: "#b8892e", name: ["NIGER SEED", "OIL"] },
  "flaxseed-oil": { liquid: "#d7a43a", name: ["FLAXSEED", "OIL"] },
  "kalonji-oil": { liquid: "#6e4b1e", name: ["KALONJI", "OIL"] },
  "badam-oil": { liquid: "#e6c46a", name: ["BADAM", "OIL"] },
  "castor-oil": { liquid: "#e3cf8c", name: ["CASTOR", "OIL"] },
};
const SIZE_LABEL = { "50ml": "50 ml", "200ml": "200 ml", "500ml": "500 ml", "1l": "1000 ml", "5l": "5 Litres", "15l": "15 Litres" };

// Bottle profiles (radius, y) traced from INDYUG's round PET bottles; 1 L is the reference.
const PROFILES = {
  tall: [[0,-1.7],[0.5,-1.7],[0.565,-1.66],[0.58,-1.52],[0.58,0.32],[0.56,0.52],[0.47,0.78],[0.33,1.02],[0.215,1.2],[0.19,1.3],[0.19,1.58],[0.215,1.6],[0.215,1.66]],
  squat: [[0,-1.0],[0.45,-1.0],[0.5,-0.96],[0.52,-0.84],[0.52,0.2],[0.48,0.38],[0.33,0.56],[0.2,0.66],[0.18,0.74],[0.18,0.9],[0.2,0.92],[0.2,0.98]],
};

// A small photo studio: grey room, two tall strip softboxes (long vertical highlights on PET),
// a warm overhead and a warm back fill that makes the oil glow.
function studioEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(24, 14, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.29, 0.27), side: THREE.BackSide })));
  const panel = (w, h, x, y, z, intensity, col = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, y * 0.4, 0); s.add(m);
  };
  panel(1.6, 10, -5.5, 0.5, 3.5, 7);            // key strip, camera-left
  panel(1.2, 10, 5.8, 0.5, 2.5, 4);             // fill strip, camera-right
  panel(12, 2.5, 0, 6.5, 0, 2.2, 0xfff1d6);     // warm overhead
  panel(5, 5, 0, 0.5, -9, 1.6, 0xffcf7a);       // warm back light through the oil
  const tex = new THREE.PMREMGenerator(renderer).fromScene(s, 0.015).texture;
  return tex;
}

const img = src => new Promise(res => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

export async function mountPack(canvas, opts = {}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = Math.min(innerWidth, innerHeight) < 700;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = studioEnv(renderer); pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  camera.position.set(0, 0.35, 10.5);
  camera.lookAt(0, 0, 0);

  const key = new THREE.DirectionalLight(0xfff4e0, 1.6); key.position.set(4, 6, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe2a8, 2.4); rim.position.set(-5, 3, -4); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  // Contact shadow: a soft radial blob on the "table"
  const sc = document.createElement("canvas"); sc.width = sc.height = 256;
  { const g = sc.getContext("2d"), gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
    gr.addColorStop(0, "rgba(38,27,19,.55)"); gr.addColorStop(.5, "rgba(38,27,19,.18)"); gr.addColorStop(1, "rgba(38,27,19,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

  // Caustic: light through the oil throws a warm pool on the table behind the bottle
  const gc = document.createElement("canvas"); gc.width = gc.height = 128;
  const paintGlow = col => { const g = gc.getContext("2d"), c = new THREE.Color(col), rgb = `${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0}`;
    g.clearRect(0, 0, 128, 128); const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, `rgba(${rgb},.55)`); gr.addColorStop(.6, `rgba(${rgb},.12)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); };
  const glowTex = new THREE.CanvasTexture(gc);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; scene.add(glow);

  const stage = new THREE.Group(); scene.add(stage);   // rotates
  let pack = null;                                      // current pack group
  const state = { slug: opts.slug || "groundnut-oil", size: opts.size || "1l", level: 0, target: 0.86, tilt: 0, tiltV: 0, pour: 0 };

  // Shared assets
  const logo = await img("/brand/indyug-logo.png");
  const seeds = {};
  const catalog = opts.oils || []; // [{ slug, colour, te, key }]
  const meta = slug => catalog.find(o => o.slug === slug) || { colour: "#6f8a3a", te: "", key: slug.replace("-oil", "") };

  /* ---------- label painter (follows the printed INDYUG label) ---------- */
  function whiteLogo(w, h) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    if (!logo) return c;
    const g = c.getContext("2d");
    // crop the wordmark + leaves (top 66% of the source), tint white
    g.drawImage(logo, 0, 0, logo.width, logo.height * 0.66, 0, 0, w, h);
    g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    return c;
  }
  async function paintLabel(canvas2d, slug, size, w, h, vertical) {
    const m = meta(slug), o = OIL[slug] || OIL["groundnut-oil"];
    const g = canvas2d.getContext("2d"); g.clearRect(0, 0, canvas2d.width, canvas2d.height);
    const x0 = (canvas2d.width - w) / 2, y0 = canvas2d.height - h;
    const r = w / 2;
    // arch body
    g.fillStyle = m.colour; g.beginPath(); g.moveTo(x0, y0 + h); g.lineTo(x0, y0 + r); g.arc(x0 + r, y0 + r, r, Math.PI, 0); g.lineTo(x0 + w, y0 + h); g.closePath(); g.fill();
    // subtle paper grain
    g.globalAlpha = .06; for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? "#fff" : "#000"; g.fillRect(x0 + Math.random() * w, y0 + Math.random() * h, 2, 2); } g.globalAlpha = 1;
    // inner gold line
    g.strokeStyle = "rgba(248,235,200,.75)"; g.lineWidth = w * 0.008; const ins = w * 0.045;
    g.beginPath(); g.moveTo(x0 + ins, y0 + h * 0.83); g.lineTo(x0 + ins, y0 + r); g.arc(x0 + r, y0 + r, r - ins, Math.PI, 0); g.lineTo(x0 + w - ins, y0 + h * 0.83); g.stroke();
    g.textAlign = "center"; g.fillStyle = "#fff";
    const cx = x0 + w / 2;
    let logoBottom = y0 + h * 0.5;
    if (vertical) {
      // vertical wordmark like the 1 L label
      const lw = h * 0.3, lh = lw * 0.42; const L = whiteLogo(Math.round(lw), Math.round(lh));
      g.save(); g.translate(cx - w * 0.04, y0 + h * 0.05 + lw / 2 + r * 0.22); g.rotate(-Math.PI / 2); g.drawImage(L, -lw / 2, -lh / 2, lw, lh); g.restore();
      g.save(); g.translate(cx + w * 0.2, y0 + h * 0.05 + lw / 2 + r * 0.22); g.rotate(-Math.PI / 2);
      g.font = `500 ${w * 0.05}px "DM Mono", monospace`; g.fillStyle = "rgba(255,255,255,.85)"; g.fillText("100% DESI 100% PURE", 0, 0); g.restore();
    } else {
      const lw = Math.min(w * 0.6, (h * 0.26) / 0.42), lh = lw * 0.42; const L = whiteLogo(Math.round(lw), Math.round(lh));
      const ly = y0 + Math.min(r * 0.45, h * 0.12);
      g.drawImage(L, cx - lw / 2, ly, lw, lh);
      g.font = `500 ${w * 0.04}px "DM Mono", monospace`; g.fillStyle = "rgba(255,255,255,.85)"; g.fillText("100% DESI 100% PURE", cx, ly + lh + w * 0.06);
      logoBottom = ly + lh + w * 0.08;
    }
    // body copy, laid out top-down and scaled to fit between the wordmark and the strip
    const key = m.key || slug.replace("-oil", "");
    seeds[key] ??= await img("/seeds/" + key + ".jpg");
    const pressed = opts.pressedOn?.(slug);
    const nameSize = o.name[0].length > 9 ? 0.085 : 0.105;
    const items = [
      ["text", "✦ PREMIUM ✦", 0.055, "700", "Figtree", "#f8ebc8"],
      ["text", "COLD", 0.105, "800", "Figtree", "#f8ebc8"],
      ["text", "PRESSED", 0.105, "800", "Figtree", "#f8ebc8"],
      ["seed", null, 0.24],
      ["text", o.name[0], nameSize, "800", "Figtree", "#fff"],
      ["text", o.name[1], nameSize, "800", "Figtree", "#fff"],
      ...(m.te ? [["text", "( " + m.te + " )", 0.058, "600", "Anek Telugu", "#fff"]] : []),
      ["text", SIZE_LABEL[size] || "", 0.065, "700", "Figtree", "#fff"],
      ...(pressed ? [["text", "PRESSED ON " + pressed, 0.042, "500", "DM Mono", "#f8ebc8"]] : []),
    ];
    const top = vertical ? y0 + h * 0.5 : logoBottom, bottom = y0 + h * 0.835;
    const need = items.reduce((s, it) => s + it[2] * 1.22, 0) * w;
    const k = Math.min(1, (bottom - top) / need);
    let y = top;
    for (const [kind, txt, size_, wt, fam, col] of items) {
      const sz = size_ * w * k;
      if (kind === "seed") {
        if (seeds[key]) { g.save(); g.beginPath(); g.arc(cx, y + sz * 0.6, sz / 2, 0, Math.PI * 2); g.clip(); g.drawImage(seeds[key], cx - sz / 2, y + sz * 0.1, sz, sz); g.restore(); }
        y += sz * 1.22; continue;
      }
      y += sz; g.fillStyle = col; g.font = `${wt} ${sz}px "${fam}", sans-serif`; g.fillText(txt, cx, y); y += sz * 0.22;
    }
    // incubation strip
    const sy = y0 + h * 0.85; g.fillStyle = "#e9f0d4"; g.fillRect(x0, sy, w, h * 0.15);
    g.fillStyle = "#2b2626"; g.font = `600 ${w * 0.036}px "Figtree", sans-serif`;
    ["Incubated, guided and supported by:", "ABI UNIT, ICAR - INDIAN INSTITUTE", "OF OILSEEDS RESEARCH, HYDERABAD"].forEach((t, i) => g.fillText(t, cx, sy + h * 0.15 * 0.3 + i * w * 0.048));
  }

  /* ---------- pack builders ---------- */
  const lathe = pts => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 128);
  const pet = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.03, transmission: 1, thickness: 0.08, ior: 1.57,
    clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1, envMapIntensity: 1.2, transparent: true, side: THREE.DoubleSide });
  const oilMat = col => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(col).multiplyScalar(1.05), roughness: 0.08, metalness: 0, transmission: 0.35, thickness: 1.4, ior: 1.47,
    attenuationColor: new THREE.Color(col).multiplyScalar(0.6), attenuationDistance: 0.6, clearcoat: 0.6, side: THREE.DoubleSide });

  function radiusAt(pts, y) { for (let i = 1; i < pts.length; i++) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; if (y >= y0 && y <= y1 && y1 !== y0) return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 0; }

  async function buildBottle(slug, size) {
    const grp = new THREE.Group();
    const squat = size === "50ml" || size === "200ml";
    const prof = squat ? PROFILES.squat : PROFILES.tall;
    const body = new THREE.Mesh(lathe(prof), pet()); body.renderOrder = 2; grp.add(body);
    // oil = inset profile, clipped by a plane that we move to fill / tilt
    const inner = prof.filter(([, y]) => y < prof[prof.length - 4][1]).map(([r, y]) => [Math.max(0, r - 0.025), y + 0.02]);
    inner.push([0, inner[inner.length - 1][1]]);
    const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const om = oilMat(OIL[slug]?.liquid || "#dfa92c"); om.clippingPlanes = [clip];
    const oil = new THREE.Mesh(lathe(inner), om); oil.renderOrder = 1; grp.add(oil);
    const surf = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshPhysicalMaterial({ color: OIL[slug]?.liquid, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.92 }));
    surf.rotation.x = -Math.PI / 2; surf.scale.setScalar(0.001); surf.visible = false; grp.add(surf);
    // cap with knurling
    const top = prof[prof.length - 1][1], neckR = prof[prof.length - 1][0];
    const capCol = squat ? 0x1d4d2a : 0xf3c300;
    const capMat = new THREE.MeshPhysicalMaterial({ color: capCol, roughness: 0.35, clearcoat: 0.4 });
    const capH = squat ? 0.26 : 0.3;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(neckR + 0.04, neckR + 0.045, capH, 64), capMat); cap.position.y = top + capH / 2 - 0.02; grp.add(cap);
    const knurl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, capH * 0.86, 0.02), capMat, 48);
    const d = new THREE.Object3D();
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; d.position.set(Math.cos(a) * (neckR + 0.048), cap.position.y, Math.sin(a) * (neckR + 0.048)); d.rotation.set(0, -a, 0); d.updateMatrix(); knurl.setMatrixAt(i, d.matrix); }
    grp.add(knurl);
    // label on a partial cylinder that hugs the body
    const bodyR = prof[4][0] + 0.004, bodyBottom = prof[2][1] + 0.04, bodyTop = prof[4][1] - 0.01;
    const lh = bodyTop - bodyBottom, arc = Math.PI * (squat ? 0.8 : 0.62);
    const lc = document.createElement("canvas"); lc.width = 1024; lc.height = Math.round(1024 * lh / (bodyR * arc));
    await paintLabel(lc, slug, size, 1024, lc.height, !squat);
    const tex = new THREE.CanvasTexture(lc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const label = new THREE.Mesh(new THREE.CylinderGeometry(bodyR, bodyR, lh, 128, 1, true, -arc / 2, arc),
      new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.2, side: THREE.FrontSide }));
    label.position.y = bodyBottom + lh / 2; label.rotation.y = Math.PI / 2 - Math.PI / 2; grp.add(label);
    const height = top + capH - prof[0][1];
    // bubbles that rise while the oil is poured
    const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transmission: 0.6, transparent: true, opacity: 0.7 }), 36);
    const seedsB = Array.from({ length: 36 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random() * 0.35, y: Math.random(), v: 0.25 + Math.random() * 0.5, s: 0.5 + Math.random() }));
    bub.visible = false; grp.add(bub);
    grp.userData = { kind: "bottle", oil, clip, surf, prof: inner, bottom: inner[0][1], top: inner[inner.length - 2][1], height, base: prof[0][1],
      bub, seedsB, label: { canvas: lc, tex, vertical: !squat }, width: prof[4][0] * 2.2 };
    return grp;
  }

  async function buildTub(slug, size) {
    // 5 L square tub with coloured lid and a full front label; 15 L is a tall printed tin
    const tin = size === "15l";
    const grp = new THREE.Group(); const m = meta(slug);
    const W = tin ? 1.9 : 2.0, H = tin ? 3.0 : 2.1, D = tin ? 1.9 : 2.0;
    const bodyMat = tin ? new THREE.MeshPhysicalMaterial({ color: 0xd9dcdc, metalness: 0.95, roughness: 0.28, clearcoat: 0.3 })
                        : new THREE.MeshPhysicalMaterial({ color: 0xf7f6f2, roughness: 0.55, clearcoat: 0.2, sheen: 0.2 });
    const body = new THREE.Mesh(roundedBox(W, H, D, 0.16), bodyMat); body.position.y = -1.5 + H / 2; grp.add(body);
    const lidCol = { "groundnut-oil": 0x7cbf3a, "coconut-oil": 0x7cbf3a, "mustard-oil": 0xf07d1a, "sesame-oil": 0xf07d1a, "safflower-oil": 0xf07d1a }[slug] ?? 0x7cbf3a;
    const lid = new THREE.Mesh(roundedBox(W + 0.08, 0.28, D + 0.08, 0.1), new THREE.MeshPhysicalMaterial({ color: tin ? 0xc9cccc : lidCol, metalness: tin ? 0.9 : 0, roughness: tin ? 0.3 : 0.45, clearcoat: 0.3 }));
    lid.position.y = -1.5 + H + 0.12; grp.add(lid);
    if (tin) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 32), new THREE.MeshPhysicalMaterial({ color: 0xf3c300, roughness: 0.4 })); sp.position.set(0.45, lid.position.y + 0.2, 0.45); grp.add(sp); }
    // handle
    const handle = new THREE.Mesh(new THREE.TorusGeometry(W * 0.42, 0.035, 12, 48, Math.PI), new THREE.MeshStandardMaterial({ color: 0x2b2626, roughness: 0.5 }));
    handle.position.y = lid.position.y + 0.12; grp.add(handle);
    // front label
    const lc = document.createElement("canvas"); lc.width = 1024; lc.height = Math.round(1024 * (H * 0.86) / (W * 0.86));
    await paintLabel(lc, slug, size, 1024, lc.height, false);
    const tex = new THREE.CanvasTexture(lc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const label = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.86, H * 0.86), new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.45, clearcoat: 0.3 }));
    label.position.set(0, body.position.y, D / 2 + 0.05); grp.add(label);
    grp.userData = { kind: "tub", height: H + 0.4, base: -1.5, label: { canvas: lc, tex, vertical: false }, lid, width: W * 1.35 };
    return grp;
  }

  function roundedBox(w, h, d, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 10 });
    g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0); return g;
  }

  // pour stream for the fill animation
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 1, 16, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xe0a92a, roughness: 0.05, transmission: 0.3, clearcoat: 1 }));
  stream.visible = false; scene.add(stream);

  async function setPack(slug, size, { fill = false } = {}) {
    state.slug = slug; state.size = size;
    const next = (size === "5l" || size === "15l") ? await buildTub(slug, size) : await buildBottle(slug, size);
    if (state.slug !== slug || state.size !== size) return; // superseded
    if (pack) { stage.remove(pack); pack.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }
    pack = next; stage.add(pack);
    // fit: scale every pack to a comparable on-screen height, keeping real-size cues small
    const want = { "50ml": 2.2, "200ml": 2.7, "500ml": 3.2, "1l": 3.5, "5l": 3.3, "15l": 3.6 }[size] || 3.5;
    const s = want / pack.userData.height; pack.scale.setScalar(s);
    pack.position.y = -1.75 - pack.userData.base * s;
    shadow.position.y = -1.76; shadow.scale.setScalar(size === "5l" || size === "15l" ? 1.25 : 0.85);
    glow.visible = pack.userData.kind === "bottle"; glow.position.set(-0.45, -1.755, -0.55); paintGlow(OIL[slug]?.liquid || "#dfa92c"); glowTex.needsUpdate = true;
    packH = want; packW = pack.userData.width * s; fit();
    if (pack.userData.kind === "bottle") {
      stream.material.color.set(OIL[slug]?.liquid || "#dfa92c");
      state.level = fill && !reduce ? 0 : state.target; if (fill && !reduce) { state.pour = 1; state.pourStart = performance.now(); } else state.pour = 0;
    }
  }

  function updateOil(dt, t) {
    if (!pack || pack.userData.kind !== "bottle") { stream.visible = false; return; }
    const u = pack.userData;
    if (state.pour > 0) {
      const k = Math.min(1, (performance.now() - state.pourStart) / 1600);
      state.level = state.target * (1 - Math.pow(1 - k, 3));
      if (k >= 1) state.pour = Math.max(0, 1 - (performance.now() - state.pourStart - 1600) / 350);
    }
    if (!reduce) { state.tiltV += -state.tilt * 0.08; state.tiltV *= 0.9; state.tilt += state.tiltV; }
    const yLocal = u.bottom + (u.top - u.bottom) * state.level;
    const wob = reduce ? 0 : Math.sin(t * 3.1) * 0.006 * (state.pour > 0 ? 4 : 1);
    const nLocal = new THREE.Vector3(Math.sin(state.tilt) * 0.5 + wob, -1, wob).normalize();
    pack.updateMatrixWorld(true);
    const pLocal = new THREE.Plane().setFromNormalAndCoplanarPoint(nLocal, new THREE.Vector3(0, yLocal, 0));
    u.clip.copy(pLocal).applyMatrix4(pack.matrixWorld);
    const r = Math.max(0.01, radiusAt(u.prof, yLocal) - 0.004);
    u.surf.scale.set(r, r, 1); u.surf.position.y = yLocal; u.surf.rotation.set(-Math.PI / 2 + nLocal.z, 0, -nLocal.x);
    u.surf.visible = state.level > 0.02;
    // bubbles rise during and just after the pour
    const bubOn = !reduce && (state.pour > 0 || performance.now() - (state.pourStart || 0) < 2600) && state.level > 0.08;
    u.bub.visible = bubOn;
    if (bubOn) {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
      u.seedsB.forEach((b, i) => {
        b.y += b.v * dt; if (b.y > 1) { b.y = 0; b.a = Math.random() * Math.PI * 2; }
        const yy = u.bottom + 0.05 + (yLocal - u.bottom - 0.08) * b.y, rr = Math.min(b.r, radiusAt(u.prof, yy) - 0.06);
        sc.setScalar(b.s * (0.6 + b.y)); m.compose(new THREE.Vector3(Math.cos(b.a) * rr, yy, Math.sin(b.a) * rr), q, sc); u.bub.setMatrixAt(i, m);
      });
      u.bub.instanceMatrix.needsUpdate = true;
    }
    glow.material.opacity = 0.55 + 0.45 * state.level;
    // stream from above into the neck
    const on = state.pour > 0 && state.level < state.target;
    stream.visible = on || state.pour > 0.05;
    if (stream.visible) {
      const topW = new THREE.Vector3(0, u.top + 0.6, 0).applyMatrix4(pack.matrixWorld);
      const surfW = new THREE.Vector3(0, yLocal, 0).applyMatrix4(pack.matrixWorld);
      const len = 5.5 - surfW.y; stream.scale.set(1, Math.max(0.01, len) * Math.min(1, state.pour * 2), 1);
      stream.position.set(topW.x, surfW.y + len * Math.min(1, state.pour * 2) / 2, topW.z);
    }
  }

  /* ---------- interaction ---------- */
  let rot = opts.autoRotate === false ? 0 : -0.35, vel = 0, dragging = false, lastX = 0, spin = 0, idle = 0, turn = 0, turnTarget = 0;
  if (opts.interactive !== false) {
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; idle = 0; });
    addEventListener("pointermove", e => { if (!dragging) return; vel = (e.clientX - lastX) * 0.008; lastX = e.clientX; });
    addEventListener("pointerup", () => { dragging = false; });
  }
  let lastScroll = scrollY;
  addEventListener("scroll", () => { state.tiltV += (scrollY - lastScroll) * 0.0007; lastScroll = scrollY; }, { passive: true });

  // Frame the pack: fit its height (plus room for overlays) and width into the canvas at any aspect ratio
  let packH = 3.5, packW = 1.3;
  function fit() {
    const pt = opts.padTop ?? 0.08, pb = (typeof opts.padBottom === "function" ? opts.padBottom() : opts.padBottom) ?? 0.1;
    const vH = (packH + 0.25) * (1 + pt + pb), vW = packW * 1.5;
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(vH / 2 / tanV, vW / 2 / (tanV * camera.aspect));
    const mid = -1.75 + packH / 2 + 0.1;
    const cy = mid - (packH + 0.25) * (pb - pt) / 2;
    const ox = (typeof opts.offsetX === "function" ? opts.offsetX() : opts.offsetX) || 0;
    const shift = ox * 2 * d * tanV * camera.aspect;
    camera.position.set(shift, cy + d * 0.04, d); camera.lookAt(shift, cy, 0); camera.updateProjectionMatrix();
  }
  function resize() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; fit();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  // Render only while visible
  let visible = true, checkN = 0;
  const onScreen = () => { const r = canvas.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };
  const clock = new THREE.Clock();
  let frameSkip = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if ((checkN++ % 20) === 0) visible = onScreen();
    if (!visible || document.hidden) return;
    if (small && (frameSkip++ & 1)) return; // ~30 fps on phones
    if (!reduce) {
      if (!dragging) { vel *= 0.93; idle += dt; }
      const sp = spin * 0.07; spin -= sp;
      rot += vel + sp + (dragging || idle < 2 || opts.autoRotate === false ? 0 : 0.0022);
      if (opts.autoRotate === false && !dragging) rot += (0 - rot) * 0.02 * Math.min(1, idle);   // drift back to front after a drag
      stage.position.y = Math.sin(t * 1.2) * 0.035;
    }
    turn += (turnTarget - turn) * (reduce ? 1 : 0.14);
    stage.rotation.y = rot + turn;
    updateOil(dt, t);
    renderer.render(scene, camera);
  });

  await setPack(state.slug, state.size, { fill: !!opts.fillOnStart });
  opts.onReady?.();

  // Recolour the current pack in place: repaint the label, change the oil. No rebuild, no refill.
  async function swapOil(slug) {
    if (!pack) return;
    state.slug = slug;
    const u = pack.userData, col = OIL[slug]?.liquid || "#dfa92c";
    await paintLabel(u.label.canvas, slug, state.size, 1024, u.label.canvas.height, u.label.vertical); u.label.tex.needsUpdate = true;
    if (u.kind === "bottle") {
      u.oil.material.color.set(col).multiplyScalar(1.05); u.oil.material.attenuationColor.set(col).multiplyScalar(0.6);
      u.surf.material.color.set(col); stream.material.color.set(col);
    } else if (u.lid && state.size === "5l") {
      u.lid.material.color.set({ "groundnut-oil": 0x7cbf3a, "coconut-oil": 0x7cbf3a }[slug] ?? 0xf07d1a);
    }
    paintGlow(col); glowTex.needsUpdate = true;
  }

  return {
    swapOil,
    setTurn(rad) { turnTarget = rad; },
    refit: fit,
    async setOil(slug) { spin += Math.PI * 2 - ((rot % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - 0.35; await setPack(slug, state.size, { fill: true }); },
    async setSize(size) { await setPack(state.slug, size, { fill: size !== "5l" && size !== "15l" }); },
    slosh(amount = 0.25) { state.tiltV += amount; },
    get state() { return { ...state }; },
    _debug: { scene, camera, renderer, stage, get pack() { return pack; },
      snap() { turn = turnTarget; stage.rotation.y = rot + turn; updateOil(0.016, clock.elapsedTime); renderer.render(scene, camera); return renderer.domElement.toDataURL(); } },
    dispose() { renderer.setAnimationLoop(null); renderer.dispose(); },
  };
}

/* Decide whether this device should get 3D at all */
export function canRun3D() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const c = navigator.connection;
  if (c && (c.saveData || /2g|3g/.test(c.effectiveType || ""))) return false;
  if (navigator.deviceMemory && navigator.deviceMemory < 3) return false;
  try { const t = document.createElement("canvas"); return !!t.getContext("webgl2"); } catch { return false; }
}
