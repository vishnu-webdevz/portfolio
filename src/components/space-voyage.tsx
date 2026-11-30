"use client";

import { useEffect, useRef, type RefObject } from "react";
import type * as T from "three";
import { loadThree, makeKit, makeRenderer, prefersReducedMotion, type Kit, type Three } from "./three-kit";

/* The Journey section as a voyage through space, in 3D (three.js):
   a little rocket — with the developer in the porthole — flies the flight
   path as the visitor scrolls, nose pointing along the route, rolling as it
   goes, with a flickering flame and a trail of sparks. Every job is a stop:
   a planet (the current role is a space station) that glows as the rocket
   arrives.

   One transparent canvas is fixed to the viewport while the section is on
   screen; the Journey component feeds in the rocket's position and heading,
   and the planets sit on the [data-pin] anchors of each milestone. */

export type Voyage = {
  x: number; // rocket position inside the Journey wrapper (px)
  y: number;
  dx: number; // flight direction in screen px (dy > 0 = down)
  dy: number;
  moving: boolean;
  active: number; // index of the stop the rocket has reached
  wide: boolean;
};

type Props = {
  wrap: RefObject<HTMLDivElement | null>;
  voyage: RefObject<Voyage>;
  onReady: () => void;
};

const RIDER = 1.25; // rider size relative to the rocket

const C = {
  white: 0xfdfdfd,
  red: 0xd63a2a,
  gold: 0xf5b800,
  steel: 0x9aa1ab,
  glass: 0x1b2a4a,
  skin: 0xffdcc4,
  ink: 0x16120f,
};

function buildRocket(THREE: Three, k: Kit) {
  const { toon, part } = k;
  const rocket = new THREE.Group(); // nose points +Y; origin at the body centre
  const body = new THREE.Group(); // rolls around its long axis
  rocket.add(body);
  part(body, new THREE.CylinderGeometry(14, 16, 50, 24), toon(C.white), [0, 0, 0]);
  part(body, new THREE.ConeGeometry(14, 28, 24), toon(C.red), [0, 39, 0]);
  part(body, new THREE.CylinderGeometry(16.6, 16.6, 6, 24), toon(C.red), [0, -16, 0], [0, 0, 0], null);
  // fins
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Group();
    fin.rotation.y = (i / 3) * Math.PI * 2;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(14, -14);
    shape.lineTo(14, -26);
    shape.lineTo(0, -16);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: 3, bevelEnabled: false });
    g.translate(0, 0, -1.5);
    part(fin, g, toon(C.red), [14, -4, 0], [0, 0, 0], 1.08);
    body.add(fin);
  }
  // nozzle
  part(body, new THREE.CylinderGeometry(8, 11, 8, 18), toon(C.steel), [0, -29, 0]);
  // porthole with the developer inside (yellow cap + glasses)
  const port = new THREE.Group();
  port.position.set(0, 8, 14.2);
  body.add(port);
  part(port, new THREE.TorusGeometry(9, 2, 10, 28), toon(C.steel), [0, 0, 0], [0, 0, 0], null);
  part(port, new THREE.CircleGeometry(8.2, 28), new THREE.MeshBasicMaterial({ color: C.glass }), [0, 0, -0.6], [0, 0, 0], null);
  const glint = new THREE.Mesh(new THREE.CircleGeometry(2, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
  glint.position.set(-4, 4, 0.6);
  port.add(glint);

  // flame: two cones pointing down, plus a glow
  const flame = new THREE.Group();
  flame.position.y = -33;
  const outer = new THREE.Mesh(new THREE.ConeGeometry(8, 26, 18), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.9 }));
  outer.rotation.x = Math.PI;
  outer.position.y = -13;
  const inner = new THREE.Mesh(new THREE.ConeGeometry(4.5, 16, 14), new THREE.MeshBasicMaterial({ color: 0xfff1a8 }));
  inner.rotation.x = Math.PI;
  inner.position.y = -8;
  const glow = k.glow(0xffb020, 60, 0.6);
  glow.position.y = -14;
  flame.add(glow, outer, inner);
  rocket.add(flame);

  // ---- the developer riding on top (astride, facing the nose = +Y) ----
  // Built on the +X side; flipped with scale.x so he's always on the upper side.
  const rider = new THREE.Group();
  rider.scale.set(RIDER, RIDER, RIDER);
  rocket.add(rider);
  const { limb } = k;
  const jeans = toon(0x25324a);
  const hoodie = toon(C.white);
  const skin = toon(C.skin);
  // legs over both sides: thighs forward, shins hanging down the hull
  for (const z of [-7, 7]) {
    limb(rider, [15, -6, z * 0.6], [14, 5, z * 1.5], 3.6, jeans);
    limb(rider, [14, 5, z * 1.5], [5, 6, z * 2.2], 3.2, jeans);
    part(rider, new THREE.BoxGeometry(4, 7, 4.5), toon(0xf4f1ea), [3, 8.5, z * 2.2]);
  }
  // torso leaning forward, white hoodie
  limb(rider, [16, -6, 0], [31, 2, 0], 6.5, hoodie);
  // arms reaching forward to grip the hull near the nose
  for (const z of [-5, 5]) {
    limb(rider, [29, 1, z], [22, 14, z * 1.4], 2.6, hoodie);
    part(rider, new THREE.SphereGeometry(2.4, 10, 8), skin, [21, 15.5, z * 1.4], [0, 0, 0], null);
  }
  // head with glasses and the yellow cap
  const head = new THREE.Group();
  head.position.set(38, 6, 0);
  rider.add(head);
  part(head, new THREE.SphereGeometry(6.5, 18, 14), skin, [0, 0, 0]);
  const cap = part(head, new THREE.SphereGeometry(7, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(C.gold), [0.8, 0, 0], [0, 0, -Math.PI / 2 + 0.15]);
  cap.scale.set(1, 0.85, 1);
  part(head, new THREE.CylinderGeometry(5.2, 5.2, 0.9, 18, 1, false, -Math.PI / 2, Math.PI), toon(0xe0a500), [2.2, 4.5, 0], [0, 0, -0.35], null); // brim
  for (const z of [-2.6, 2.6]) part(head, new THREE.TorusGeometry(1.9, 0.45, 6, 14), toon(C.ink), [-1.2, 3.2, z + (z > 0 ? 3.3 : -3.3) * 0], [0, Math.PI / 2, 0], null);
  part(head, new THREE.BoxGeometry(1.4, 1.2, 9), toon(C.ink), [-1.2, 3.2, 0], [0, 0, 0], null);
  return { rocket, body, flame, glow, rider };
}

function buildStop(THREE: Three, k: Kit, i: number, last: boolean) {
  const { toon, part } = k;
  const g = new THREE.Group();
  const halo = k.glow(0xffd23f, 150, 0);
  g.add(halo);
  const spin = new THREE.Group();
  g.add(spin);
  const R = 28;
  if (last) {
    // space station: hub, ring, spokes and solar panels
    part(spin, new THREE.SphereGeometry(12, 20, 14), toon(0xe9ecf2), [0, 0, 0]);
    part(spin, new THREE.TorusGeometry(30, 4, 10, 40), toon(0xd5dae3), [0, 0, 0], [Math.PI / 2, 0, 0], new THREE.TorusGeometry(30, 5.2, 10, 40));
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2;
      part(spin, new THREE.CylinderGeometry(1.6, 1.6, 30, 6), toon(C.steel), [Math.cos(a) * 15, 0, Math.sin(a) * 15], [0, -a, Math.PI / 2], null);
    }
    for (const x of [-1, 1]) {
      part(spin, new THREE.BoxGeometry(22, 1.5, 12), toon(0x2a4f8f), [x * 48, 0, 0]);
      part(spin, new THREE.CylinderGeometry(1.2, 1.2, 14, 6), toon(C.steel), [x * 36, 0, 0], [0, 0, Math.PI / 2], null);
    }
    part(spin, new THREE.SphereGeometry(3, 10, 8), toon(C.gold, 0xb07800), [0, 13, 0], [0, 0, 0], null);
    spin.rotation.x = 0.45;
    return { g, spin, halo, tilt: true };
  }
  const looks = [
    { color: 0xf0a64a, spots: 0xd98a30 }, // cratered orange
    { color: 0x4f8fd6, spots: 0xffffff }, // blue, with cloud bands
    { color: 0xc4532d, spots: 0x9c3a1d }, // rusty red
    { color: 0xf5c451, spots: 0xd9a12a }, // ringed gold
  ];
  const look = looks[i % looks.length];
  part(spin, new THREE.SphereGeometry(R, 32, 24), toon(look.color), [0, 0, 0], [0, 0, 0], 1.05);
  if (i % 4 === 1) {
    for (const y of [-9, 7]) part(spin, new THREE.TorusGeometry(Math.sqrt(R * R - y * y), 2.2, 6, 40), toon(look.spots), [0, y, 0], [Math.PI / 2, 0, 0], null);
    const moon = new THREE.Group();
    part(moon, new THREE.SphereGeometry(6, 14, 10), toon(0xd9dbe2), [44, 0, 0], [0, 0, 0], 1.1);
    g.add(moon);
    g.userData.moon = moon;
  } else {
    [
      [-12, 10, 6],
      [9, -8, 8],
      [14, 13, 4],
      [-6, -16, 4.5],
    ].forEach(([x, y, r]) => {
      const z = Math.sqrt(Math.max(0, R * R - x * x - y * y)) - r * 0.5;
      part(spin, new THREE.SphereGeometry(r, 12, 8), toon(look.spots), [x, y, z], [0, 0, 0], null);
    });
  }
  if (i % 4 === 3) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(36, 52, 48), new THREE.MeshToonMaterial({ color: 0xe8c27a, side: THREE.DoubleSide }));
    ring.rotation.set(1.25, 0, -0.3);
    g.add(ring);
  }
  return { g, spin, halo, tilt: false };
}

export function SpaceVoyage({ wrap, voyage, onReady }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const wrapEl = wrap.current;
    if (!host || !wrapEl) return;
    let disposed = false;
    let cleanup = () => {};

    const start = async () => {
      const THREE = await loadThree();
      if (disposed) return;
      const renderer = makeRenderer(THREE, 1.5);
      if (!renderer) return;
      const canvas = renderer.domElement;
      canvas.style.position = "fixed";
      canvas.style.left = "0";
      canvas.style.top = "0";
      canvas.style.zIndex = "20";
      canvas.style.visibility = "hidden";
      host.appendChild(canvas);
      const k = makeKit(THREE);

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4a6a, 1.7));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(-3, 4, 6);
      scene.add(key);
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
      camera.position.z = 500;

      const ship = buildRocket(THREE, k);
      scene.add(ship.rocket);

      const pins = Array.from(wrapEl.querySelectorAll<HTMLElement>("[data-pin]"));
      const stops = pins.map((_, i) => {
        const s = buildStop(THREE, k, i, i === pins.length - 1);
        scene.add(s.g);
        return s;
      });

      const sparks = Array.from({ length: 60 }, (_, i) => {
        const s = k.glow(i % 3 === 0 ? 0xfff1c2 : i % 3 === 1 ? 0xffb020 : 0xff7a1a, 10, 0);
        s.visible = false;
        scene.add(s);
        return { s, x: 0, y: 0, vx: 0, vy: 0, life: 0 };
      });
      let sparkCursor = 0;

      let vw = 0;
      let vh = 0;
      const size = () => {
        vw = window.innerWidth;
        vh = window.innerHeight;
        renderer.setSize(vw, vh, false);
        canvas.style.width = `${vw}px`;
        canvas.style.height = `${vh}px`;
        camera.left = -vw / 2;
        camera.right = vw / 2;
        camera.top = vh / 2;
        camera.bottom = -vh / 2;
        camera.updateProjectionMatrix();
      };
      size();
      const toWorld = (sx: number, sy: number, out: T.Vector3) => out.set(sx - vw / 2, vh / 2 - sy, 0);

      const reduce = prefersReducedMotion();
      let frame = 0;
      let running = false;
      let visible = false;
      let last = performance.now();
      let angle = 0;
      let side = 1;
      let emit = 0;
      let readySent = false;
      const tmp = new THREE.Vector3();
      const nozzle = new THREE.Vector3();

      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const t = now / 1000;
        const v = voyage.current;
        const wr = wrapEl.getBoundingClientRect();
        const scale = v.wide ? 0.95 : 0.62;

        // rocket: position, nose along the route, roll while flying
        toWorld(wr.left + v.x, wr.top + v.y, tmp);
        ship.rocket.position.copy(tmp);
        ship.rocket.scale.setScalar(scale);
        const target = Math.atan2(-v.dy, v.dx) - Math.PI / 2;
        let diff = target - angle;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        angle += diff * Math.min(1, dt * 8);
        ship.rocket.rotation.set(0.12, 0, angle);
        // local +X points up on screen when sin(angle) > 0
        const up = Math.sin(angle);
        if (Math.abs(up) > 0.3) side = up > 0 ? 1 : -1;
        ship.rider.scale.x += (side * RIDER - ship.rider.scale.x) * Math.min(1, dt * 8);
        if (!reduce) ship.rider.position.x = v.moving ? Math.sin(t * 18) * 0.4 : 0;
        if (!reduce) ship.body.rotation.y += dt * (v.moving ? 2.6 : 0.5);
        const thrust = v.moving ? 1 : 0.45;
        const flick = reduce ? 1 : 0.85 + Math.sin(t * 40) * 0.1 + Math.sin(t * 23) * 0.06;
        ship.flame.scale.set(0.8 + thrust * 0.3, (0.55 + thrust * 0.75) * flick, 0.8 + thrust * 0.3);
        (ship.glow.material as T.SpriteMaterial).opacity = 0.35 + thrust * 0.4;

        // spark trail (kept in page space so it stays where it was left)
        emit -= dt;
        if (!reduce && v.moving && emit <= 0) {
          emit = 0.03;
          ship.rocket.updateMatrixWorld();
          nozzle.set(0, -44, 0);
          ship.rocket.localToWorld(nozzle);
          const sp = sparks[sparkCursor++ % sparks.length];
          sp.x = nozzle.x + vw / 2 - wr.left + (Math.random() - 0.5) * 6;
          sp.y = vh / 2 - nozzle.y - wr.top + (Math.random() - 0.5) * 6;
          const back = new THREE.Vector2(-v.dx, -v.dy).normalize();
          sp.vx = back.x * 40 + (Math.random() - 0.5) * 30;
          sp.vy = back.y * 40 + (Math.random() - 0.5) * 30;
          sp.life = 1;
          sp.s.visible = true;
        }
        for (const sp of sparks) {
          if (sp.life <= 0) continue;
          sp.life -= dt / 0.9;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          toWorld(wr.left + sp.x, wr.top + sp.y, sp.s.position);
          sp.s.scale.setScalar((4 + (1 - sp.life) * 10) * scale);
          (sp.s.material as T.SpriteMaterial).opacity = Math.max(0, sp.life) * 0.9;
          if (sp.life <= 0) sp.s.visible = false;
        }

        // stops: planets / station on their pins; glow when the rocket arrives
        stops.forEach((s, i) => {
          const pr = pins[i].getBoundingClientRect();
          s.g.visible = pins[i].offsetParent !== null; // pins are hidden on mobile
          if (!s.g.visible) return;
          toWorld(pr.left + pr.width / 2, pr.top + pr.height / 2, s.g.position);
          const reached = i <= v.active;
          const isNow = i === v.active;
          const grow = isNow ? 1.12 : 1;
          const cur = (s.g.userData.grow as number) ?? 1;
          s.g.userData.grow = cur + (grow - cur) * Math.min(1, dt * 6);
          s.g.scale.setScalar((v.wide ? 1 : 0.7) * s.g.userData.grow);
          (s.halo.material as T.SpriteMaterial).opacity = isNow ? 0.55 + Math.sin(t * 3) * 0.1 : reached ? 0.18 : 0;
          if (!reduce) {
            s.spin.rotation.y += dt * (s.tilt ? 0.6 : 0.35);
            const moon = s.g.userData.moon as T.Object3D | undefined;
            if (moon) moon.rotation.y += dt * 0.9;
          }
        });

        renderer.render(scene, camera);
        if (!readySent) {
          readySent = true;
          onReady();
        }
        if (visible && !document.hidden && (!reduce || v.moving)) frame = requestAnimationFrame(tick);
        else running = false;
      };
      const wake = () => {
        if (running || disposed || !visible) return;
        running = true;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      };

      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        canvas.style.visibility = visible ? "visible" : "hidden";
        if (visible) wake();
      });
      io.observe(wrapEl);
      const onResize = () => {
        size();
        wake();
      };
      window.addEventListener("resize", onResize);
      window.addEventListener("scroll", wake, { passive: true });
      document.addEventListener("visibilitychange", wake);

      cleanup = () => {
        cancelAnimationFrame(frame);
        io.disconnect();
        window.removeEventListener("resize", onResize);
        window.removeEventListener("scroll", wake);
        document.removeEventListener("visibilitychange", wake);
        renderer.dispose();
        canvas.remove();
      };
    };

    // load three.js only when the section gets close
    const near = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          near.disconnect();
          void start();
        }
      },
      { rootMargin: "600px 0px" },
    );
    near.observe(wrapEl);

    return () => {
      disposed = true;
      near.disconnect();
      cleanup();
    };
  }, [wrap, voyage, onReady]);

  return <div ref={hostRef} aria-hidden="true" />;
}
