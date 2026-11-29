"use client";

import { useEffect, useRef } from "react";
import type * as T from "three";
import { isNight, loadThree, makeKit, makeRenderer, prefersReducedMotion } from "./three-kit";

/* The hero "planet blast" in 3D: a cratered planet spins in its window; a
   meteoroid with a fiery trail streaks in from deep space and hits it (flash,
   shockwave ring, flying rock); the planet cracks into two hemispheres with
   molten insides that tumble apart, revealing a glowing core.
   Driven by the same phases as the 2D version (idle → incoming → impact → open). */

export type BlastPhase = "idle" | "incoming" | "impact" | "open";

const WINDOW = 380; // the space window, in CSS px (the parent scales it down on small screens)
const SIZE = 620; // the canvas is larger than the window so flying pieces never get clipped
const FOV = (2 * Math.atan((Math.tan((35 * Math.PI) / 360) * SIZE) / WINDOW) * 180) / Math.PI; // same scale as a 35° view of the window

export function PlanetBlast3D({ phase, onReady }: { phase: BlastPhase; onReady: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef({ phase, since: 0 });
  const phaseWake = useRef<() => void>(() => {});

  useEffect(() => {
    phaseRef.current = { phase, since: performance.now() };
  }, [phase]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await loadThree();
      if (disposed) return;
      const renderer = makeRenderer(THREE);
      if (!renderer) return;
      const canvas = renderer.domElement;
      renderer.setSize(SIZE, SIZE, false);
      canvas.style.width = `${SIZE}px`;
      canvas.style.height = `${SIZE}px`;
      canvas.style.left = `${(WINDOW - SIZE) / 2}px`;
      canvas.style.top = `${(WINDOW - SIZE) / 2}px`;
      host.appendChild(canvas);
      const k = makeKit(THREE);

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x334466, 1.5));
      const key = new THREE.DirectionalLight(0xffffff, 2.4);
      key.position.set(-3, 4, 6);
      scene.add(key);
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
      camera.position.set(0, 0, 9);

      /* ----- planet: two hemispheres sharing a jagged seam ----- */
      const R = 1.5;
      const planet = new THREE.Group();
      scene.add(planet);
      const skin = k.toon(0xf5b800);
      const crater = k.toon(0xd99200);
      const molten = new THREE.MeshBasicMaterial({ color: 0xff8a1a });
      const halves: T.Group[] = [];
      for (const side of [-1, 1]) {
        const half = new THREE.Group();
        // half shell: phiStart picks the left or right half
        k.part(half, new THREE.SphereGeometry(R, 36, 26, side < 0 ? Math.PI : 0, Math.PI), skin, [0, 0, 0], [0, 0, 0], 1.035);
        // molten inside face along the seam
        const cap = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 40), molten);
        cap.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        half.add(cap);
        const glowIn = k.glow(0xffb020, R * 2.2, 0.0);
        glowIn.position.x = side * 0.02;
        half.add(glowIn);
        half.userData.glow = glowIn;
        // craters + a band on the outside
        const spots: [number, number, number][] =
          side < 0
            ? [[-0.7, -0.4, 0.28], [-0.4, 0.75, 0.2], [-1.1, 0.3, 0.14]]
            : [[0.6, 0.6, 0.24], [0.9, -0.55, 0.18], [0.35, -0.1, 0.12]];
        for (const [x, y, r] of spots) {
          const z = Math.sqrt(Math.max(0, R * R - x * x - y * y));
          k.part(half, new THREE.SphereGeometry(r, 14, 10), crater, [x, y, z - r * 0.55], [0, 0, 0], null);
        }
        const band = new THREE.Mesh(new THREE.TorusGeometry(R * 0.995, 0.05, 6, 48, Math.PI), k.toon(0xf0a400));
        band.rotation.set(Math.PI / 2 - 0.25, 0, side < 0 ? Math.PI : 0);
        half.add(band);
        planet.add(half);
        halves.push(half);
      }
      planet.rotation.set(0.25, -0.4, 0.12);

      /* ----- the glowing core revealed inside ----- */
      const core = new THREE.Group();
      core.add(k.glow(0xffd23f, 3.4, 0.7));
      k.part(core, new THREE.SphereGeometry(0.6, 32, 24), k.toon(0xffe27a, 0xd89a00), [0, 0, 0], [0, 0, 0], 1.06);
      core.scale.setScalar(0.001);
      scene.add(core);
      const orbiters = Array.from({ length: 6 }, (_, i) => {
        const s = new THREE.Mesh(k.sparkleGeo(0.09, 0.03), new THREE.MeshBasicMaterial({ color: 0xfff1c2 }));
        s.userData.a = (i / 6) * Math.PI * 2;
        core.add(s);
        return s;
      });

      /* ----- meteoroid + fiery trail ----- */
      const meteor = new THREE.Group();
      k.part(meteor, new THREE.DodecahedronGeometry(0.28, 0), k.toon(0x3b3530));
      scene.add(meteor);
      const trail = Array.from({ length: 14 }, (_, i) => {
        const s = k.glow(i < 4 ? 0xfff1c2 : 0xff7a1a, 0.5, 0);
        scene.add(s);
        return s;
      });
      const hitDir = new THREE.Vector3(-0.62, 0.62, 0.48).normalize();
      const hitPoint = hitDir.clone().multiplyScalar(R);
      const startPoint = new THREE.Vector3(-6.5, 5.5, -6);

      /* ----- impact: flash, shockwave, rock chunks ----- */
      const flash = k.glow(0xfff6c8, 0.1, 0);
      flash.position.copy(hitPoint);
      scene.add(flash);
      const shock = new THREE.Mesh(
        new THREE.TorusGeometry(R, 0.04, 8, 64),
        new THREE.MeshBasicMaterial({ color: 0xf5b800, transparent: true, opacity: 0 }),
      );
      scene.add(shock);
      const chunks = Array.from({ length: 16 }, (_, i) => {
        const m = k.part(scene, new THREE.DodecahedronGeometry(0.06 + (i % 3) * 0.03, 0), k.toon(i % 3 ? 0xf5b800 : 0x3b3530), [0, 0, 0], [0, 0, 0], null);
        m.visible = false;
        const v = hitDir
          .clone()
          .multiplyScalar(2.2)
          .add(new THREE.Vector3(Math.cos(i * 2.4) * 2, Math.sin(i * 1.7) * 2, Math.cos(i * 0.9) * 1.2));
        m.userData.v = v;
        return m;
      });

      /* ----- animation ----- */
      const reduce = prefersReducedMotion();
      let frame = 0;
      let running = false;
      let visible = true;
      let last = performance.now();
      let readySent = false;
      const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const { phase: ph, since } = phaseRef.current;
        const el = (now - since) / 1000;
        const night = isNight();

        // planet spins until it splits
        if (!reduce && ph !== "open") planet.rotation.y += dt * 0.35;

        // meteoroid
        const flying = ph === "incoming";
        meteor.visible = flying;
        const m = Math.min(1, el / 1.0);
        if (flying) {
          const p = m * m; // accelerates in
          meteor.position.lerpVectors(startPoint, hitPoint, p);
          meteor.rotation.x += dt * 9;
          meteor.rotation.y += dt * 7;
        }
        trail.forEach((s, i) => {
          const mat = s.material as T.SpriteMaterial;
          if (!flying) {
            mat.opacity = 0;
            return;
          }
          const back = Math.max(0, m * m - i * 0.018);
          s.position.lerpVectors(startPoint, hitPoint, back);
          s.scale.setScalar(0.55 - i * 0.03);
          mat.opacity = Math.max(0, 0.9 - i * 0.06) * Math.min(1, el * 4);
        });

        // impact effects (impact + the start of open)
        const sinceImpact = ph === "impact" ? el : ph === "open" ? el + 0.35 : -1;
        const fm = flash.material as T.SpriteMaterial;
        const sm = shock.material as T.MeshBasicMaterial;
        if (sinceImpact >= 0) {
          const f = Math.min(1, sinceImpact / 0.6);
          fm.opacity = 1 - f;
          flash.scale.setScalar(0.4 + f * 4.5);
          sm.opacity = Math.max(0, 0.9 - sinceImpact / 0.9);
          shock.scale.setScalar(1 + sinceImpact * 1.1);
          shock.lookAt(camera.position);
          chunks.forEach((c) => {
            const life = sinceImpact / 1.1;
            c.visible = life < 1;
            c.position.copy(hitPoint).addScaledVector(c.userData.v as T.Vector3, sinceImpact);
            c.position.y -= sinceImpact * sinceImpact * 1.2;
            c.rotation.x += dt * 6;
            c.rotation.z += dt * 4;
          });
          if (ph === "impact") {
            planet.position.set(Math.sin(now / 18) * 0.05, Math.cos(now / 22) * 0.04, 0);
          }
        } else {
          fm.opacity = 0;
          sm.opacity = 0;
          chunks.forEach((c) => (c.visible = false));
        }

        // split open
        const open = ph === "open" ? easeOut(el / 1.2) : 0;
        planet.position.set(ph === "impact" ? planet.position.x : 0, ph === "impact" ? planet.position.y : 0, 0);
        halves.forEach((h, i) => {
          const side = i === 0 ? -1 : 1;
          // drift apart and shrink away to nothing (so they never leave the frame)
          h.position.set(side * open * 2.2, (side < 0 ? -0.5 : 0.45) * open, -open * 0.8);
          h.rotation.set(open * 0.6 * side, open * 1.1 * side, open * 0.5 * side);
          h.scale.setScalar(Math.max(0.001, 1 - open));
          h.visible = open < 0.995;
          ((h.userData.glow as T.Sprite).material as T.SpriteMaterial).opacity = ph === "open" ? Math.max(0, 0.8 - open) : 0;
        });

        // core grows in and pulses; sparkles orbit it
        const coreIn = ph === "open" ? easeOut((el - 0.15) / 0.7) : 0;
        const pulse = reduce ? 1 : 1 + Math.sin(now / 320) * 0.04;
        core.scale.setScalar(Math.max(0.001, coreIn * pulse));
        if (!reduce) core.rotation.y += dt * 0.6;
        orbiters.forEach((s, i) => {
          const a = (s.userData.a as number) + (reduce ? 0 : now / 1400);
          s.position.set(Math.cos(a) * 1.05, Math.sin(a * 1.3 + i) * 0.25, Math.sin(a) * 1.05);
          s.rotation.z = a * 2;
        });
        ((core.children[0] as T.Sprite).material as T.SpriteMaterial).opacity = night ? 0.85 : 0.65;

        renderer.render(scene, camera);
        if (!readySent) {
          readySent = true;
          onReady();
        }
        const busy = ph !== "open" || el < 2.5;
        if (visible && !document.hidden && (!reduce || busy)) frame = requestAnimationFrame(tick);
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
        if (visible) wake();
      });
      io.observe(host);
      document.addEventListener("visibilitychange", wake);
      const themeObs = new MutationObserver(wake);
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      phaseWake.current = wake;
      wake();

      cleanup = () => {
        cancelAnimationFrame(frame);
        io.disconnect();
        themeObs.disconnect();
        document.removeEventListener("visibilitychange", wake);
        renderer.dispose();
        canvas.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [onReady]);

  // restart the render loop when the phase changes (e.g. after a still frame)
  useEffect(() => {
    phaseWake.current();
  }, [phase]);

  return <div ref={hostRef} className="pointer-events-none absolute inset-0" aria-hidden="true" />;
}
