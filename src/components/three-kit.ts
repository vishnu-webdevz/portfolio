import type * as T from "three";

/* Shared helpers for the site's small three.js scenes (header, hero blast,
   section stars). Everything uses the same cartoon look: toon shading plus a
   dark "inverted hull" outline, so the 3D pieces match the illustrations. */

export type Three = typeof import("three");

let threePromise: Promise<Three> | null = null;
/** Load three.js once, on demand, and share it between all scenes. */
export function loadThree(): Promise<Three> {
  threePromise ??= import("three");
  return threePromise;
}

export const INK = 0x16120f;

export function makeKit(THREE: Three) {
  const grad = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  grad.minFilter = THREE.NearestFilter;
  grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;

  const outlineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

  const toon = (color: number, emissive = 0x000000) =>
    new THREE.MeshToonMaterial({ color, gradientMap: grad, emissive });

  type V3 = [number, number, number];

  /** Add a mesh (with an outline shell unless `outline` is null). */
  const part = (
    parent: T.Object3D,
    geo: T.BufferGeometry,
    mat: T.Material,
    pos: V3 = [0, 0, 0],
    rot: V3 = [0, 0, 0],
    outline: T.BufferGeometry | number | null = 1.07,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    if (outline) {
      const o = new THREE.Mesh(typeof outline === "number" ? geo : outline, outlineMat);
      if (typeof outline === "number") o.scale.setScalar(outline);
      m.add(o);
    }
    parent.add(m);
    return m;
  };

  /** A rounded limb (capsule) from point a to point b. */
  const limb = (parent: T.Object3D, a: V3, b: V3, r: number, mat: T.Material, outline = 1.12) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const m = part(parent, new THREE.CapsuleGeometry(r, va.distanceTo(vb), 4, 10), mat, [0, 0, 0], [0, 0, 0], outline);
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    return m;
  };

  /** Soft round texture for glows, smoke and sparks. */
  const softDot = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const rg = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    rg.addColorStop(0, "rgba(255,255,255,1)");
    rg.addColorStop(0.45, "rgba(255,255,255,0.55)");
    rg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();

  const glow = (color: number, size: number, opacity = 0.6) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: softDot, color, transparent: true, opacity, depthWrite: false }),
    );
    s.scale.setScalar(size);
    return s;
  };

  /** Four-point sparkle shape, extruded so it has real depth. */
  const sparkleGeo = (r: number, depth: number) => {
    const s = new THREE.Shape();
    const k = r * 0.24;
    s.moveTo(0, r);
    s.lineTo(k, k);
    s.lineTo(r, 0);
    s.lineTo(k, -k);
    s.lineTo(0, -r);
    s.lineTo(-k, -k);
    s.lineTo(-r, 0);
    s.lineTo(-k, k);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: r * 0.06, bevelSegments: 2 });
    g.center();
    return g;
  };

  /** Five-point star (for the shield). */
  const starGeo = (r: number, depth: number) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr;
      if (i) s.lineTo(x, y);
      else s.moveTo(x, y);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.center();
    return g;
  };

  return { toon, part, limb, outlineMat, softDot, glow, sparkleGeo, starGeo };
}

export type Kit = ReturnType<typeof makeKit>;

/** Create a transparent WebGL renderer, or null when WebGL is unavailable. */
export function makeRenderer(THREE: Three, maxDpr = 2) {
  try {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    r.outputColorSpace = THREE.SRGBColorSpace;
    const c = r.domElement;
    c.style.position = "absolute";
    c.style.pointerEvents = "none";
    return r;
  } catch {
    return null;
  }
}

export const isNight = () => document.documentElement.dataset.theme === "midnight";
export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
