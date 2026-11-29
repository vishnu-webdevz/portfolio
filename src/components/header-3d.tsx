"use client";

import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { isNight, loadThree, makeKit, makeRenderer, prefersReducedMotion, type Kit, type Three } from "./three-kit";

/* The header as one small 3D scene (three.js, toon-shaded with outlines):
   the ledge, the developer (waves, blinks, breathes, swings his legs and turns
   his head to follow the cursor), his desk toys, a steaming mug and a plant,
   plus the sky: a sunny day in the light theme (sun, clouds, birds) and a
   starry night in the dark theme (moon, stars, planets, asteroids, comet, UFO).
   Clicking the sun flares it, clicking a star pops it, clicking the UFO sends
   it zipping off; planets grow on hover.

   The flat SVG header stays underneath as the fallback and is hidden once the
   3D scene is on screen (data-scene3d on <header>). */

type Variant = "full" | "compact";

const DESIGN_W = 1440;
const DESIGN_H = 260;
const TILT = 0.16; // the stage leans back so we see the tops of things

// Sky layout in the 1440×260 design space (same as the flat version).
const CLOUDS = [
  { x: 430, y: 70, s: 1 },
  { x: 640, y: 150, s: 0.7 },
  { x: 900, y: 50, s: 0.85 },
  { x: 1120, y: 120, s: 1.1 },
  { x: 1330, y: 60, s: 0.8 },
  { x: 90, y: 160, s: 0.6 },
];
const BIRDS = [
  { x: 552, y: 52 },
  { x: 578, y: 64 },
  { x: 1022, y: 88 },
  { x: 1046, y: 98 },
];
const ASTEROIDS = [
  { x: 360, y: 150, s: 1 },
  { x: 800, y: 120, s: 0.7 },
  { x: 960, y: 170, s: 1.2 },
  { x: 1340, y: 150, s: 0.9 },
  { x: 150, y: 175, s: 0.6 },
];

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}
const STARS = (() => {
  const r = rng(42);
  return Array.from({ length: 70 }, () => ({ x: r() * 1440, y: r() * 200, r: 0.8 + r() * 1.6, d: r() * 4 }));
})();

const C = {
  cream: 0xf4f1ea,
  white: 0xffffff,
  hoodie: 0xfdfdfd,
  shade: 0xe4e6ea,
  skin: 0xffdcc4,
  skinDark: 0xf0bd9c,
  hair: 0x1a1410,
  jeans: 0x25324a,
  gold: 0xf5b800,
  ink: 0x16120f,
  red: 0xb3261e,
  blue: 0x1e4fa3,
};

/* ---------------- builders ---------------- */

function buildDeveloper(THREE: Three, k: Kit) {
  const { toon, part, limb } = k;
  const root = new THREE.Group(); // origin: seat centre on the ledge top; units = SVG px
  const upper = new THREE.Group(); // breathes
  root.add(upper);

  // legs: thighs forward over the ledge, shins hang and swing from the knee
  const shins: T.Object3D[] = [];
  for (const x of [-17, 17]) {
    limb(root, [x, 6, 6], [x, 4, 50], 13, toon(C.jeans));
    const shin = new THREE.Group();
    shin.position.set(x, 4, 52);
    limb(shin, [0, 0, 0], [0, -74, 4], 11.5, toon(C.jeans));
    part(shin, new THREE.CylinderGeometry(12.5, 12.5, 12, 16), toon(C.gold), [0, -76, 4], [0, 0, 0], 1.1);
    part(shin, new THREE.BoxGeometry(26, 15, 40), toon(C.cream), [0, -90, 12]);
    part(shin, new THREE.BoxGeometry(28, 4, 42), toon(C.ink), [0, -99, 12], [0, 0, 0], null);
    root.add(shin);
    shins.push(shin);
  }

  // torso (hoodie) + hood + drawstrings
  const torso = part(upper, new THREE.CapsuleGeometry(40, 12, 6, 16), toon(C.hoodie), [0, 38, 0]);
  torso.scale.set(1.05, 1, 0.72);
  part(upper, new THREE.TorusGeometry(26, 8, 10, 24), toon(C.shade), [0, 70, -12], [Math.PI / 2, 0, 0]); // hood, behind the neck
  for (const x of [-8, 8]) {
    part(upper, new THREE.CylinderGeometry(1.4, 1.4, 24, 6), toon(C.ink), [x, 66, 26], [0.2, 0, 0], null);
    part(upper, new THREE.SphereGeometry(3, 10, 8), toon(C.gold), [x, 54, 28], [0, 0, 0], 1.2);
  }

  // laptop on the lap (we see the back of the lid)
  part(upper, new THREE.BoxGeometry(94, 6, 58), toon(0x22262d), [0, 6, 34]);
  const lid = part(upper, new THREE.BoxGeometry(90, 58, 4), toon(0x2f343d), [0, 36, 56], [-0.14, 0, 0]);
  const logo = part(lid, new THREE.CylinderGeometry(7, 7, 1.5, 24), toon(C.gold, 0x6a5200), [0, 2, 2.6], [Math.PI / 2, 0, 0], null);
  const logoGlow = k.glow(0xffd23f, 38, 0.35);
  logoGlow.position.set(0, 2, 4);
  lid.add(logoGlow);
  part(lid, k.starGeo(6, 1.2), toon(0xffd23f), [-30, 16, 2.6], [0, 0, 0], null);
  part(lid, new THREE.BoxGeometry(18, 10, 1), toon(C.cream), [28, -16, 2.6], [0, 0, -0.14], null);

  // arms: one rests on the laptop, the other waves
  limb(upper, [36, 64, 0], [48, 32, 20], 9.5, toon(C.hoodie));
  limb(upper, [48, 32, 20], [24, 16, 44], 8.5, toon(C.hoodie));
  limb(upper, [-36, 64, 0], [-66, 82, 8], 9.5, toon(C.hoodie));
  const wave = new THREE.Group();
  wave.position.set(-66, 82, 8);
  limb(wave, [0, 0, 0], [-4, 38, 4], 8, toon(C.skin));
  const hand = part(wave, new THREE.SphereGeometry(11, 16, 12), toon(C.skin), [-5, 50, 5]);
  hand.scale.set(1, 1.05, 0.6);
  [-11, -5.5, 0, 5.5].forEach((x, i) => limb(wave, [x - 4, 56, 5], [x - 4, 68 - (i === 0 || i === 3 ? 3 : 0), 5], 2.7, toon(C.skin), 1.25));
  limb(wave, [4, 46, 5], [13, 52, 5], 2.9, toon(C.skin), 1.25);
  upper.add(wave);

  // head (turns to follow the cursor)
  const head = new THREE.Group();
  head.position.set(0, 90, 0);
  upper.add(head);
  part(head, new THREE.CylinderGeometry(11, 12, 18, 14), toon(C.skinDark), [0, -2, 0], [0, 0, 0], null);
  const skull = part(head, new THREE.SphereGeometry(38, 28, 22), toon(C.skin), [0, 28, 4]);
  skull.scale.set(0.96, 1.06, 0.92);
  for (const x of [-36, 36]) part(head, new THREE.SphereGeometry(8, 12, 10), toon(C.skinDark), [x, 24, 0]);
  // a little hair under the cap (sides and back)
  part(head, new THREE.TorusGeometry(36.5, 5, 8, 32), toon(C.hair), [0, 40, -1], [Math.PI / 2 + 0.12, 0, 0], null);
  for (const x of [-34, 34]) part(head, new THREE.BoxGeometry(5, 14, 8), toon(C.hair), [x, 30, 8], [0, 0, 0], null);
  // yellow baseball cap: crown, forward brim and a top button
  const cap = new THREE.Group();
  cap.position.set(0, 40, 2);
  cap.rotation.x = -0.1;
  head.add(cap);
  const crown = part(cap, new THREE.SphereGeometry(41, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), toon(C.gold));
  crown.scale.set(1, 0.82, 1);
  part(cap, new THREE.CylinderGeometry(41.5, 41.5, 4, 32), toon(0xe0a500), [0, 1, 0], [0, 0, 0], null); // band
  const brim = part(cap, new THREE.CylinderGeometry(30, 30, 3.2, 28, 1, false, -Math.PI / 2, Math.PI), toon(0xe0a500), [0, 0, 26], [0.12, 0, 0]);
  brim.scale.set(1, 1, 1.15);
  part(cap, new THREE.SphereGeometry(4, 10, 8), toon(0xe0a500), [0, 34, 0], [0, 0, 0], 1.15); // button

  // brows
  limb(head, [-22, 42, 32], [-6, 44, 34], 2.2, toon(C.hair), 1.2);
  limb(head, [6, 44, 34], [22, 42, 32], 2.2, toon(C.hair), 1.2);
  // eyes (blink + look at the cursor)
  const eyes = new THREE.Group();
  eyes.position.set(0, 27, 32);
  head.add(eyes);
  const pupils = new THREE.Group();
  for (const x of [-13, 13]) {
    const w = part(eyes, new THREE.SphereGeometry(7, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), [x, 0, 0], [0, 0, 0], null);
    w.scale.set(1, 1.05, 0.5);
    part(pupils, new THREE.SphereGeometry(3.8, 12, 10), new THREE.MeshBasicMaterial({ color: C.hair }), [x, -0.5, 3.2], [0, 0, 0], null);
    part(pupils, new THREE.SphereGeometry(1.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), [x + 1.3, 1, 6.6], [0, 0, 0], null);
  }
  eyes.add(pupils);
  // glasses
  for (const x of [-13, 13]) part(head, new THREE.TorusGeometry(10.5, 1.9, 8, 24), toon(C.hair), [x, 27, 37], [0, 0, 0], null);
  part(head, new THREE.CylinderGeometry(1.4, 1.4, 6, 6), toon(C.hair), [0, 28, 37], [0, 0, Math.PI / 2], null);
  // nose + happy open mouth
  part(head, new THREE.SphereGeometry(4.2, 10, 8), toon(C.skinDark), [0, 18, 38], [0, 0, 0], null);
  part(head, new THREE.CircleGeometry(9, 20, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0x5a2418 }), [0, 9, 36.5], [0.1, 0, 0], null);
  part(head, new THREE.BoxGeometry(14, 2.4, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), [0, 8, 37], [0.1, 0, 0], null);

  // soft shadow on the ledge
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(70, 26, 1);
  shadow.position.set(0, 0.6, 16);
  root.add(shadow);

  return { root, upper, head, eyes, pupils, wave, shins, logo, logoGlow };
}

function buildToys(THREE: Three, k: Kit) {
  const { toon, part } = k;
  const g = new THREE.Group();

  // star shield, leaning back a little
  const shield = new THREE.Group();
  shield.position.set(-198, 18, 6);
  shield.rotation.set(-0.12, 0.35, 0);
  [
    [18, 3, C.red],
    [13.5, 3.6, C.cream],
    [9, 4.2, C.red],
    [5.6, 4.8, C.blue],
  ].forEach(([r, h, c], i) =>
    part(shield, new THREE.CylinderGeometry(r, r, h, 28), toon(c), [0, 0, i * 0.5], [Math.PI / 2, 0, 0], i === 0 ? 1.07 : null),
  );
  part(shield, k.starGeo(5, 1.4), toon(C.cream), [0, 0, 3.4], [0, 0, 0], null);
  g.add(shield);

  // red-and-gold armoured figure
  const hero = new THREE.Group();
  hero.position.set(-148, 0, 4);
  hero.rotation.y = -0.32;
  for (const x of [-5.5, 5.5]) {
    part(hero, new THREE.BoxGeometry(7, 14, 7), toon(C.red), [x, 9, 0]);
    part(hero, new THREE.BoxGeometry(9, 4, 9), toon(C.gold), [x, 2, 0]);
    part(hero, new THREE.BoxGeometry(7, 20, 7), toon(C.red), [x * 2.8, 27, 0]);
    part(hero, new THREE.BoxGeometry(7, 6, 7), toon(C.gold), [x * 2.8, 16, 0]);
  }
  part(hero, new THREE.BoxGeometry(24, 26, 14), toon(C.red), [0, 28, 0]);
  part(hero, new THREE.BoxGeometry(14, 7, 2), toon(C.gold), [0, 20, 7.5], [0, 0, 0], null);
  const core = part(hero, new THREE.CylinderGeometry(4, 4, 2, 16), toon(0xc9f5ff, 0x3fb7d6), [0, 31, 7.6], [Math.PI / 2, 0, 0], null);
  const coreGlow = k.glow(0x9be7ff, 22, 0.55);
  coreGlow.position.set(0, 31, 9);
  hero.add(coreGlow);
  part(hero, new THREE.BoxGeometry(23, 25, 18), toon(C.red), [0, 53, 0]);
  part(hero, new THREE.BoxGeometry(16, 15, 2), toon(C.gold), [0, 50, 9.5], [0, 0, 0], null);
  for (const x of [-3.6, 3.6]) part(hero, new THREE.BoxGeometry(5, 2, 1), new THREE.MeshBasicMaterial({ color: 0xe9fbff }), [x, 53, 10.6], [0, 0, 0], null);
  g.add(hero);

  // hammer standing on its head
  const hammer = new THREE.Group();
  hammer.position.set(-110, 0, 6);
  hammer.rotation.y = 0.55;
  part(hammer, new THREE.BoxGeometry(28, 16, 16), toon(0x9aa3ab), [0, 8, 0]);
  part(hammer, new THREE.CylinderGeometry(3, 3, 28, 10), toon(0x6b4a2b), [0, 30, 0]);
  for (const y of [22, 28, 34]) part(hammer, new THREE.CylinderGeometry(3.4, 3.4, 1.2, 10), toon(0x4e3420), [0, y, 0], [0, 0, 0], null);
  g.add(hammer);

  // mug (cream with a yellow band) + steam
  const mug = new THREE.Group();
  mug.position.set(80, 0, 10);
  mug.rotation.y = -0.5;
  part(mug, new THREE.CylinderGeometry(14.5, 14.5, 34, 24), toon(C.cream), [0, 17, 0]);
  part(mug, new THREE.CylinderGeometry(12.6, 12.6, 1, 24), toon(0x4a2c1a), [0, 34.2, 0], [0, 0, 0], null);
  part(mug, new THREE.CylinderGeometry(14.9, 14.9, 7, 24), toon(C.gold), [0, 18, 0], [0, 0, 0], null);
  part(mug, new THREE.TorusGeometry(7, 2.6, 8, 18), toon(C.cream), [16, 18, 0]);
  g.add(mug);

  return { root: g, core, coreGlow, mug };
}

function buildPlant(THREE: Three, k: Kit) {
  const { toon, part } = k;
  const g = new THREE.Group(); // design units: 56 wide, ~80 tall
  part(g, new THREE.CylinderGeometry(18, 13, 30, 20), toon(0xc4532d), [0, 15, 0]);
  part(g, new THREE.CylinderGeometry(20, 20, 6, 20), toon(0xa8441f), [0, 31, 0]);
  part(g, new THREE.CylinderGeometry(17, 17, 1, 20), toon(0x3a2616), [0, 34, 0], [0, 0, 0], null);
  const leaves: T.Object3D[] = [];
  [
    [-0.75, 0x3f6b3a, 0.2],
    [0.0, 0x5c9455, 0],
    [0.7, 0x4e8048, -0.25],
    [-0.25, 0x4e8048, 0.55],
  ].forEach(([rz, c, ry]) => {
    const leaf = new THREE.Group();
    leaf.position.set(0, 33, 0);
    leaf.rotation.set(0, ry, rz);
    const m = part(leaf, new THREE.SphereGeometry(1, 14, 10), toon(c), [0, 22, 0], [0, 0, 0], 1.12);
    m.scale.set(6, 22, 2.4);
    g.add(leaf);
    leaves.push(leaf);
  });
  return { root: g, leaves };
}

function buildCloud(THREE: Three, k: Kit) {
  const g = new THREE.Group();
  const mat = k.toon(0xffffff);
  [
    [0, 0, 18, 2.6, 0.85],
    [-20, 9, 17, 1, 1],
    [8, 16, 22, 1, 1],
    [31, 6, 14, 1, 1],
  ].forEach(([x, y, r, sx, sy]) => {
    const m = k.part(g, new THREE.SphereGeometry(r, 18, 12), mat, [x, y, 0], [0, 0, 0], 1.05);
    m.scale.set(sx, sy, 0.7);
  });
  return g;
}

function buildBird(THREE: Three, k: Kit) {
  const g = new THREE.Group();
  const mat = k.toon(0x2c4458);
  const wings: T.Object3D[] = [];
  for (const side of [-1, 1]) {
    const w = new THREE.Group();
    k.part(w, new THREE.BoxGeometry(13, 2.2, 3), mat, [side * 6.5, 0, 0], [0, 0, 0], null);
    g.add(w);
    wings.push(w);
  }
  return { g, wings };
}

function buildSun(THREE: Three, k: Kit) {
  const g = new THREE.Group();
  g.add(k.glow(0xffd96b, 200, 0.55));
  const rays = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = k.part(rays, new THREE.ConeGeometry(5.5, 15, 8), k.toon(0xffc20e, 0x7a5200), [Math.cos(a) * 46, Math.sin(a) * 46, 0], [0, 0, a - Math.PI / 2], null);
    r.rotation.z = a - Math.PI / 2;
  }
  g.add(rays);
  const body = k.part(g, new THREE.SphereGeometry(32, 28, 20), k.toon(0xffc20e, 0xb07800), [0, 0, 0], [0, 0, 0], null);
  return { g, rays, body };
}

function buildMoon(THREE: Three, k: Kit) {
  const g = new THREE.Group();
  g.add(k.glow(0xcfe0ff, 110, 0.25));
  k.part(g, new THREE.SphereGeometry(24, 24, 18), k.toon(0xd9dbe2), [0, 0, 0], [0, 0, 0], 1.05);
  [
    [-9, 8, 5],
    [9, -6, 7],
    [-4, -12, 3],
    [11, 11, 2.5],
  ].forEach(([x, y, r]) => {
    const z = Math.sqrt(Math.max(0, 24 * 24 - x * x - y * y)) - r * 0.45;
    k.part(g, new THREE.SphereGeometry(r, 12, 8), k.toon(0xb9bcc7), [x, y, z], [0, 0, 0], null);
  });
  return g;
}

function buildRinged(THREE: Three, k: Kit) {
  const g = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.rotation.set(1.2, 0, -0.25);
  g.add(tilt);
  const planet = k.part(g, new THREE.SphereGeometry(30, 28, 20), k.toon(0xf0a64a), [0, 0, 0], [0, 0, 0], 1.04);
  for (const y of [-8, 6]) k.part(planet, new THREE.TorusGeometry(Math.sqrt(30 * 30 - y * y), 1.6, 6, 40), k.toon(0xd98a30), [0, y, 0], [Math.PI / 2, 0, 0], null);
  const ring = new THREE.Mesh(new THREE.RingGeometry(40, 62, 48), new THREE.MeshToonMaterial({ color: 0xe8c27a, side: THREE.DoubleSide }));
  tilt.add(ring);
  return g;
}

function buildUfo(THREE: Three, k: Kit) {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(30, 48, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }),
  );
  beam.position.y = -24;
  g.add(beam);
  const saucer = k.part(g, new THREE.SphereGeometry(26, 28, 16), k.toon(0xb8c0cc), [0, 0, 0]);
  saucer.scale.set(1, 0.3, 1);
  const dome = k.part(
    g,
    new THREE.SphereGeometry(11, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshToonMaterial({ color: 0x9be7ff, transparent: true, opacity: 0.85 }),
    [0, 4, 0],
  );
  dome.scale.y = 1.1;
  [-15, 0, 15].forEach((x) => k.part(g, new THREE.SphereGeometry(2.4, 8, 6), k.toon(C.gold, 0xb07800), [x, -3, 15 - Math.abs(x) * 0.4], [0, 0, 0], null));
  return { g, beam };
}

/* ---------------- component ---------------- */

export function Header3D({ variant = "full" }: { variant?: Variant }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const bubblePos = useRef({ left: 0, top: 0, size: 16 });
  const [showBubble, setShowBubble] = useState(false);

  // Place the "Hi!" bubble once it mounts (and whenever layout changes).
  const applyBubble = () => {
    const b = bubbleRef.current;
    if (!b) return;
    b.style.left = `${bubblePos.current.left}px`;
    b.style.top = `${bubblePos.current.top}px`;
    b.style.fontSize = `${bubblePos.current.size}px`;
  };
  useEffect(applyBubble, [showBubble]);

  useEffect(() => {
    const host = hostRef.current;
    const header = host?.closest("header");
    const band = header?.querySelector<HTMLElement>("[data-sky-band]");
    if (!host || !header || !band) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await loadThree();
      if (disposed) return;
      const renderer = makeRenderer(THREE, 1.75);
      if (!renderer) return;
      const canvas = renderer.domElement;
      host.appendChild(canvas);
      const k = makeKit(THREE);
      const full = variant === "full";

      const scene = new THREE.Scene();
      const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.6);
      const sunLight = new THREE.DirectionalLight(0xffffff, 2.1);
      sunLight.position.set(-2, 5, 6);
      scene.add(hemi, sunLight);
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
      camera.position.set(0, 0, 1000);

      /* ----- build ----- */
      const stage = new THREE.Group(); // ledge + everything on it, origin at the ledge top
      stage.rotation.x = TILT;
      scene.add(stage);
      const ledgeMat = k.toon(0x1a1a1d);
      const ledge = k.part(stage, new THREE.BoxGeometry(1, 1, 70), ledgeMat, [0, 0, 0], [0, 0, 0], null);
      const ledgeTopMat = k.toon(C.gold);
      const ledgeTop = k.part(stage, new THREE.BoxGeometry(1, 3, 4), ledgeTopMat, [0, 0, 0], [0, 0, 0], null);

      const dev = full ? buildDeveloper(THREE, k) : null;
      const toys = full ? buildToys(THREE, k) : null;
      if (dev) stage.add(dev.root);
      if (toys) stage.add(toys.root);
      const plant = buildPlant(THREE, k);
      stage.add(plant.root);

      const sky = new THREE.Group();
      sky.position.z = -600;
      scene.add(sky);
      const day = new THREE.Group();
      const night = new THREE.Group();
      sky.add(day, night);

      const sun = buildSun(THREE, k);
      day.add(sun.g);
      const clouds = CLOUDS.map((c) => {
        const g = buildCloud(THREE, k);
        day.add(g);
        return { g, c };
      });
      const birds = BIRDS.map((b, i) => {
        const bird = buildBird(THREE, k);
        day.add(bird.g);
        return { ...bird, b, i };
      });

      const stars = STARS.map((s) => {
        const m = new THREE.Mesh(k.sparkleGeo(s.r * 2.6, 0.8), new THREE.MeshBasicMaterial({ color: 0xfff8e1 }));
        night.add(m);
        return { m, s, popped: 0 };
      });
      const moon = buildMoon(THREE, k);
      const blue = new THREE.Group();
      k.part(blue, new THREE.SphereGeometry(11, 20, 14), k.toon(0x4f8fd6), [0, 0, 0], [0, 0, 0], 1.08);
      k.part(blue, new THREE.TorusGeometry(10.2, 1.2, 6, 30), k.toon(0x7fb3ea), [0, 2, 0], [Math.PI / 2, 0, 0], null);
      const red = new THREE.Group();
      k.part(red, new THREE.SphereGeometry(8, 18, 12), k.toon(0xd0613c), [0, 0, 0], [0, 0, 0], 1.1);
      k.part(red, new THREE.SphereGeometry(2, 8, 6), k.toon(0xa8482a), [-2.5, 2.5, 7], [0, 0, 0], null);
      const ringed = buildRinged(THREE, k);
      const ufo = buildUfo(THREE, k);
      const asteroids = ASTEROIDS.map((a) => {
        const m = k.part(night, new THREE.DodecahedronGeometry(12, 0), k.toon(0x6b7287));
        return { m, a };
      });
      night.add(moon, blue, red, ringed, ufo.g);
      const comet = new THREE.Group();
      const cometTail = k.glow(0xfff6d8, 1, 0.8);
      cometTail.scale.set(110, 6, 1);
      cometTail.position.x = -50;
      comet.add(cometTail, k.glow(0xffffff, 14, 1));
      night.add(comet);

      // pop / flare particles
      const sparks = Array.from({ length: 30 }, () => {
        const s = k.glow(0xffe27a, 8, 0);
        s.visible = false;
        night.add(s);
        return { s, v: new THREE.Vector2(), life: 0 };
      });
      const steam = Array.from({ length: 8 }, () => {
        const s = k.glow(0xffffff, 8, 0);
        s.visible = false;
        stage.add(s);
        return { s, life: 0, x: 0 };
      });

      /* ----- layout ----- */
      const L = { w: 0, h: 0, band: 0, ledgeH: 0, scale: 1, offX: 0, offY: 0, cx: 0, cs: 1, plantX: 0, plantS: 1, seatY: 0 };
      const skyPos = (x: number, y: number) => new THREE.Vector3(L.offX + x * L.scale - L.w / 2, L.h / 2 - (L.offY + y * L.scale), 0);
      const placeSky = () => {
        sun.g.position.copy(skyPos(230, 78));
        sun.g.scale.setScalar(L.scale);
        clouds.forEach(({ g, c }) => {
          g.position.copy(skyPos(c.x, c.y));
          g.userData.base = c.s * L.scale;
        });
        birds.forEach(({ g, b }) => {
          g.position.copy(skyPos(b.x, b.y));
          g.userData.x0 = g.position.x;
          g.scale.setScalar(L.scale);
        });
        stars.forEach(({ m, s }) => m.position.copy(skyPos(s.x, s.y)));
        moon.position.copy(skyPos(470, 60));
        blue.position.copy(skyPos(575, 34));
        red.position.copy(skyPos(905, 40));
        ringed.position.copy(skyPos(1080, 92));
        ufo.g.position.copy(skyPos(1270, 50));
        ufo.g.userData.home = ufo.g.position.clone();
        asteroids.forEach(({ m, a }) => {
          m.position.copy(skyPos(a.x, a.y));
          m.scale.setScalar(a.s * L.scale);
        });
        for (const o of [moon, blue, red, ringed, ufo.g]) o.userData.base = L.scale;
        sun.g.userData.base = L.scale;
      };
      const layout = () => {
        const hr = header.getBoundingClientRect();
        const br = band.getBoundingClientRect();
        const ledgeEl = band.querySelector<HTMLElement>("[data-ledge]");
        L.w = hr.width;
        L.band = br.height;
        L.ledgeH = ledgeEl ? ledgeEl.getBoundingClientRect().height : 30;
        L.h = L.band + (full ? (L.w >= 640 ? 170 : 120) : 0);
        L.scale = Math.max(L.w / DESIGN_W, L.band / DESIGN_H);
        L.offX = (L.w - DESIGN_W * L.scale) / 2;
        L.offY = L.band - DESIGN_H * L.scale;
        L.seatY = L.band - L.ledgeH;
        const sm = L.w >= 640;
        L.cs = sm ? 0.9 : 0.55;
        L.cx = sm ? L.w / 2 : L.w - 143;
        const cw = Math.min(L.w, 1152);
        const plantW = sm ? 56 : 40;
        L.plantX = (L.w - cw) / 2 + cw - (sm ? 0.12 : 0.06) * cw - plantW / 2;
        L.plantS = plantW / 56;

        renderer.setSize(L.w, L.h, false);
        canvas.style.width = `${L.w}px`;
        canvas.style.height = `${L.h}px`;
        camera.left = -L.w / 2;
        camera.right = L.w / 2;
        camera.top = L.h / 2;
        camera.bottom = -L.h / 2;
        camera.updateProjectionMatrix();

        stage.position.set(0, L.h / 2 - L.seatY, 0);
        ledge.scale.set(L.w + 400, L.ledgeH, 1);
        ledge.position.set(0, -L.ledgeH / 2, 0);
        ledgeTop.scale.set(L.w + 400, 1, 1);
        ledgeTop.position.set(0, -1.5, 35);
        if (dev && toys) {
          dev.root.position.set(L.cx - L.w / 2, 0, 0);
          dev.root.scale.setScalar(L.cs);
          toys.root.position.set(L.cx - L.w / 2, 0, 0);
          toys.root.scale.setScalar(L.cs);
        }
        plant.root.position.set(L.plantX - L.w / 2, 0, 4);
        plant.root.scale.setScalar(L.plantS);
        placeSky();
        // speech bubble beside the head
        if (dev) {
          bubblePos.current = { left: L.cx + 100 * L.cs, top: L.seatY - 168 * L.cs, size: Math.max(14, 30 * L.cs) };
          applyBubble();
        }
      };
      const readColors = () => {
        const cs = getComputedStyle(document.documentElement);
        ledgeMat.color.set(cs.getPropertyValue("--ledge").trim() || "#1a1a1d");
        ledgeTopMat.color.set(cs.getPropertyValue("--ledge-top").trim() || "#f5b800");
      };
      layout();
      readColors();

      /* ----- interaction (hit-testing in screen space) ----- */
      const toScreen = (o: T.Object3D) => {
        const v = new THREE.Vector3();
        o.getWorldPosition(v);
        v.project(camera);
        return { x: ((v.x + 1) / 2) * L.w, y: ((1 - v.y) / 2) * L.h };
      };
      const pointer = { x: -1, y: -1, inBand: false };
      let hovered: T.Object3D | null = null;
      let flare = 0;
      let ufoZip = 0;
      let popped = 0;
      const hit = (x: number, y: number) => {
        const near = (o: T.Object3D, r: number) => {
          const p = toScreen(o);
          return Math.hypot(p.x - x, p.y - y) <= r * L.scale;
        };
        if (dayness > 0.5) return near(sun.g, 46) ? { kind: "sun" as const } : null;
        if (near(ufo.g, 30)) return { kind: "ufo" as const };
        for (const [o, r] of [[moon, 26], [blue, 18], [red, 16], [ringed, 40]] as const) if (near(o, r)) return { kind: "planet" as const, o };
        for (const st of stars) if (!st.popped && near(st.m, 9 / L.scale)) return { kind: "star" as const, st };
        return null;
      };
      const local = (e: PointerEvent) => {
        const r = header.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      const onMove = (e: PointerEvent) => {
        const p = local(e);
        pointer.x = p.x;
        pointer.y = p.y;
        const h = hit(p.x, p.y);
        hovered = h && h.kind === "planet" ? h.o : null;
        band.style.cursor = h ? "pointer" : "";
        wake();
      };
      const onWindowMove = (e: PointerEvent) => {
        const p = local(e);
        pointer.x = p.x;
        pointer.y = p.y;
        wake();
      };
      const onClick = (e: PointerEvent) => {
        const p = local(e);
        const h = hit(p.x, p.y);
        if (!h) return;
        if (h.kind === "sun") flare = 1;
        if (h.kind === "ufo" && ufoZip <= 0) ufoZip = 1;
        if (h.kind === "star") {
          h.st.popped = 2.6;
          popped++;
          window.dispatchEvent(new CustomEvent("sky:star-popped", { detail: popped }));
          let n = 0;
          for (const sp of sparks) {
            if (sp.life > 0) continue;
            const a = (n / 10) * Math.PI * 2;
            sp.s.position.copy(h.st.m.position);
            sp.v.set(Math.cos(a), Math.sin(a)).multiplyScalar(60 * L.scale);
            sp.life = 1;
            sp.s.visible = true;
            if (++n >= 10) break;
          }
        }
        wake();
      };
      band.addEventListener("pointermove", onMove);
      band.addEventListener("pointerleave", () => {
        hovered = null;
        band.style.cursor = "";
      });
      band.addEventListener("click", onClick as EventListener);
      window.addEventListener("pointermove", onWindowMove, { passive: true });

      /* ----- animation ----- */
      const reduce = prefersReducedMotion();
      let dayness = isNight() ? 0 : 1;
      const t0 = performance.now();
      let last = t0;
      let frame = 0;
      let running = false;
      let visible = true;
      let readySent = false;
      let steamTimer = 0;
      let cometT = 2;
      const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const t = (now - t0) / 1000;
        const anim = !reduce;

        // day / night crossfade
        const target = isNight() ? 0 : 1;
        dayness += Math.sign(target - dayness) * Math.min(Math.abs(target - dayness), dt / 0.6);
        const dS = ease(dayness);
        const nS = ease(1 - dayness);
        day.visible = dayness > 0.001;
        night.visible = dayness < 0.999;
        hemi.intensity = 1.55 + 0.15 * dayness;
        hemi.color.setHex(dayness > 0.5 ? 0xffffff : 0xeef1ff);
        sunLight.intensity = 1.9 + 0.2 * dayness;

        // ---- day sky
        flare = Math.max(0, flare - dt * 1.6);
        sun.g.scale.setScalar((sun.g.userData.base ?? 1) * dS * (1 + Math.sin(flare * Math.PI) * 0.35));
        if (anim) sun.rays.rotation.z -= dt * 0.15;
        clouds.forEach(({ g, c }, i) => {
          g.scale.setScalar((g.userData.base ?? 1) * dS);
          if (anim) g.position.x = skyPos(c.x, c.y).x + Math.sin(t / 7 + i) * 20 * L.scale;
        });
        birds.forEach(({ g, wings, i }) => {
          g.scale.setScalar(L.scale * dS);
          if (!anim) return;
          const flap = Math.sin(t * 9 + i * 0.7) * 0.55;
          wings[0].rotation.z = -flap - 0.25;
          wings[1].rotation.z = flap + 0.25;
          const span = L.w + 200;
          g.position.x = (((g.userData.x0 + L.w / 2 + t * 14 * L.scale) % span) + span) % span - L.w / 2 - 100;
          g.position.y += Math.sin(t * 2 + i) * 0.05;
        });

        // ---- night sky
        stars.forEach((st, i) => {
          st.popped = Math.max(0, st.popped - dt);
          const tw = anim ? 0.75 + Math.sin(t * 1.9 + st.s.d * 2) * 0.25 : 1;
          st.m.scale.setScalar(st.popped > 0 ? 0 : L.scale * nS * tw);
          if (anim) st.m.rotation.z = Math.sin(t * 0.5 + i) * 0.4;
        });
        for (const [o, spin] of [[moon, 0.05], [blue, 0.4], [red, 0.3], [ringed, 0.12]] as const) {
          const grow = o === hovered ? 1.25 : 1;
          const cur = o.userData.grow ?? 1;
          o.userData.grow = cur + (grow - cur) * Math.min(1, dt * 10);
          o.scale.setScalar((o.userData.base ?? 1) * nS * o.userData.grow);
          if (anim) o.rotation.y += dt * spin * (o === hovered ? 4 : 1);
        }
        if (anim) {
          moon.position.y = skyPos(470, 60).y + Math.sin(t / 3) * 3 * L.scale;
          ringed.position.y = skyPos(1080, 92).y + Math.sin(t / 2.5) * 4 * L.scale;
        }
        asteroids.forEach(({ m, a }, i) => {
          m.scale.setScalar(a.s * L.scale * nS);
          if (anim) {
            m.rotation.x += dt * (0.3 + i * 0.1);
            m.rotation.y += dt * 0.4;
          }
        });
        // UFO: bob, or zip away and come back after a click
        const home = ufo.g.userData.home as T.Vector3 | undefined;
        if (home) {
          ufoZip = Math.max(0, ufoZip - dt / 2.2);
          const z = 1 - ufoZip;
          let dx = 0;
          let dy = anim ? Math.sin(t * 1.6) * 4 * L.scale : 0;
          let sc = 1;
          if (ufoZip > 0) {
            if (z < 0.45) {
              dx = (z / 0.45) * 420 * L.scale;
              dy += (z / 0.45) * 150 * L.scale;
              sc = 1 - (z / 0.45) * 0.7;
            } else if (z < 0.7) {
              sc = 0;
            } else {
              const b = (z - 0.7) / 0.3;
              dx = (1 - b) * -220 * L.scale;
              dy += (1 - b) * 120 * L.scale;
              sc = b;
            }
          }
          ufo.g.position.set(home.x + dx, home.y + dy, 0);
          ufo.g.scale.setScalar(L.scale * nS * sc * (hit(pointer.x, pointer.y)?.kind === "ufo" ? 1.12 : 1));
          (ufo.beam.material as T.MeshBasicMaterial).opacity = hit(pointer.x, pointer.y)?.kind === "ufo" ? 0.45 : 0.18;
          if (anim) ufo.g.rotation.y += dt * 0.8;
        }
        // comet every ~11s
        if (anim) {
          cometT += dt;
          const ct = (cometT % 11) / 1.6;
          comet.visible = ct < 1 && !!night.visible;
          if (comet.visible) {
            comet.position.set(-L.w / 2 - 80 + ct * (L.w + 260), L.h / 2 - 10 - ct * 120 * L.scale, 0);
            comet.rotation.z = -0.2;
          }
        } else comet.visible = false;
        // star-pop sparks
        for (const sp of sparks) {
          if (sp.life <= 0) continue;
          sp.life -= dt / 0.8;
          sp.s.position.x += sp.v.x * dt;
          sp.s.position.y += sp.v.y * dt;
          (sp.s.material as T.SpriteMaterial).opacity = Math.max(0, sp.life);
          sp.s.scale.setScalar(8 * L.scale * (0.4 + sp.life));
          if (sp.life <= 0) sp.s.visible = false;
        }

        // ---- the developer
        if (dev) {
          const tw = t - 0.6;
          if (anim && tw > 0 && tw < 3) dev.wave.rotation.z = Math.sin(tw * Math.PI * 2.2) * 0.35 * Math.min(1, (3 - tw) * 2);
          else dev.wave.rotation.z = 0;
          if (anim) {
            dev.upper.scale.y = 1 + Math.sin(t * 1.65) * 0.012;
            dev.shins.forEach((s, i) => {
              s.rotation.x = Math.sin(t * 2.4 + i * 0.9) * 0.28;
              s.rotation.z = Math.sin(t * 2.4 + i * 0.9) * 0.04;
            });
            const blink = (t % 4.5) > 4.35 ? 0.12 : 1;
            dev.eyes.scale.y = blink;
          }
          // look at the cursor: turn the head and move the pupils
          const hp = { x: L.cx, y: L.seatY - 118 * L.cs };
          const nx = pointer.x < 0 ? 0 : Math.max(-1, Math.min(1, (pointer.x - hp.x) / 400));
          const ny = pointer.y < 0 ? 0 : Math.max(-1, Math.min(1, (pointer.y - hp.y) / 300));
          dev.head.rotation.y += (nx * 0.45 - dev.head.rotation.y) * Math.min(1, dt * 6);
          dev.head.rotation.x += (ny * 0.25 - dev.head.rotation.x) * Math.min(1, dt * 6);
          dev.head.rotation.z = anim ? Math.sin(t / 2.7) * 0.04 : 0;
          dev.pupils.position.set(nx * 2.4, -ny * 2.2, 0);
          (dev.logo.material as T.MeshToonMaterial).emissive.setHex(dayness < 0.5 ? 0xc89a00 : 0x6a5200);
          (dev.logoGlow.material as T.SpriteMaterial).opacity = 0.2 + 0.4 * (1 - dayness);
        }
        if (toys) {
          (toys.coreGlow.material as T.SpriteMaterial).opacity = 0.35 + 0.3 * (1 - dayness) + (anim ? Math.sin(t * 3) * 0.1 : 0);
          // steam from the mug
          steamTimer -= dt;
          if (anim && steamTimer <= 0) {
            steamTimer = 0.45;
            const p = steam.find((s) => s.life <= 0);
            if (p) {
              p.life = 1;
              p.x = (Math.random() - 0.5) * 8;
              p.s.visible = true;
            }
          }
          const mugPos = new THREE.Vector3(L.cx - L.w / 2 + 80 * L.cs, 38 * L.cs, 10 * L.cs);
          for (const p of steam) {
            if (p.life <= 0) continue;
            p.life -= dt / 2;
            const k2 = 1 - p.life;
            p.s.position.set(mugPos.x + (p.x + Math.sin(k2 * 6) * 4) * L.cs, mugPos.y + k2 * 40 * L.cs, mugPos.z);
            p.s.scale.setScalar((6 + k2 * 14) * L.cs);
            (p.s.material as T.SpriteMaterial).opacity = Math.max(0, Math.sin(Math.PI * k2)) * 0.6;
            if (p.life <= 0) p.s.visible = false;
          }
        }
        if (anim) plant.leaves.forEach((l, i) => (l.rotation.x = Math.sin(t * 1.2 + i) * 0.05));

        renderer.render(scene, camera);
        if (!readySent) {
          readySent = true;
          header.dataset.scene3d = "1";
          if (full) setShowBubble(true);
        }
        if ((anim || Math.abs(target - dayness) > 0.001 || flare > 0 || ufoZip > 0) && visible && !document.hidden) {
          frame = requestAnimationFrame(tick);
        } else running = false;
      };
      const wake = () => {
        if (running || disposed || !visible) return;
        running = true;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      };

      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) wake();
      });
      io.observe(host);
      const ro = new ResizeObserver(() => {
        layout();
        wake();
      });
      ro.observe(header);
      const themeObs = new MutationObserver(() => {
        readColors();
        wake();
      });
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      document.addEventListener("visibilitychange", wake);
      wake();

      cleanup = () => {
        cancelAnimationFrame(frame);
        io.disconnect();
        ro.disconnect();
        themeObs.disconnect();
        document.removeEventListener("visibilitychange", wake);
        band.removeEventListener("pointermove", onMove);
        band.removeEventListener("click", onClick as EventListener);
        window.removeEventListener("pointermove", onWindowMove);
        renderer.dispose();
        canvas.remove();
        delete header.dataset.scene3d;
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [variant]);

  return (
    <div ref={hostRef} className="pointer-events-none absolute inset-x-0 top-0" aria-hidden="true">
      {showBubble && (
        <div
          ref={bubbleRef}
          className="hi-bubble absolute -translate-x-1/2 -translate-y-full rounded-[1em] border-2 border-[#16120f] bg-[#f4f1ea] px-[0.6em] py-[0.15em] font-semibold leading-tight text-[#16120f] shadow-[2px_3px_0_#16120f]"
        >
          Hi!
        </div>
      )}
    </div>
  );
}
