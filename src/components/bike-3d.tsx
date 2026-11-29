"use client";

import { useEffect, useRef, type RefObject } from "react";
import type * as T from "three";

/* A real 3D motorbike + rider, built from simple shapes with three.js and
   cartoon (toon) shading with dark outlines so it matches the illustrations.

   The camera looks down at the road at an angle, so "down the screen" is
   "towards the viewer": when the road heads down, the bike genuinely turns
   to face you instead of flipping like a flat card. Journey feeds in the
   road's heading and how far the visitor has scrolled; the wheels spin with
   that distance and the exhaust puffs smoke while moving.

   three.js is loaded only when the Journey section comes near the viewport. */

export type BikeMotion = {
  /** Road direction at the bike, in screen pixels (dy > 0 = down). */
  dx: number;
  dy: number;
  /** Scrolled distance along the road, in pixels (grows while riding). */
  dist: number;
  moving: boolean;
  wide: boolean;
};

type Props = {
  motion: RefObject<BikeMotion>;
  /** Called once the 3D bike is on screen (so the flat fallback can hide). */
  onReady: () => void;
};

export function Bike3D({ motion, onReady }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    const start = async () => {
      const THREE = await import("three");
      if (disposed) return;

      // ---------- renderer ----------
      let renderer: T.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      } catch {
        return; // no WebGL: keep the flat fallback
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const canvas = renderer.domElement;
      canvas.style.position = "absolute";
      canvas.style.pointerEvents = "none";
      host.appendChild(canvas);

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
      const sun = new THREE.DirectionalLight(0xffffff, 2.2);
      sun.position.set(3, 6, 5);
      scene.add(sun);

      // ---------- toon materials + inverted-hull outlines ----------
      const grad = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
      grad.minFilter = THREE.NearestFilter;
      grad.magFilter = THREE.NearestFilter;
      grad.needsUpdate = true;
      const toon = (color: number, emissive = 0x000000) =>
        new THREE.MeshToonMaterial({ color, gradientMap: grad, emissive });
      const outlineMat = new THREE.MeshBasicMaterial({ color: 0x16120f, side: THREE.BackSide });

      type Geo = T.BufferGeometry;
      type Obj = T.Object3D;
      const part = (
        parent: Obj,
        geo: Geo,
        mat: T.Material,
        pos: [number, number, number],
        rot: [number, number, number] = [0, 0, 0],
        outline: Geo | number | null = 1.07,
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
      const capsuleBetween = (
        parent: Obj,
        a: [number, number, number],
        b: [number, number, number],
        r: number,
        mat: T.Material,
      ) => {
        const va = new THREE.Vector3(...a);
        const vb = new THREE.Vector3(...b);
        const len = va.distanceTo(vb);
        const m = part(parent, new THREE.CapsuleGeometry(r, len, 4, 10), mat, [0, 0, 0], [0, 0, 0], 1.12);
        m.position.copy(va).add(vb).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
        return m;
      };

      const C = {
        red: 0xd63a2a,
        darkRed: 0xa8281c,
        ink: 0x16120f,
        tyre: 0x1e1e22,
        rim: 0xc9cdd4,
        steel: 0x9aa1ab,
        engine: 0x3a3f4a,
        gold: 0xf5b800,
        cream: 0xf4f1ea,
        sleeve: 0xeeeeee,
        jeans: 0x25324a,
        skin: 0xffdcc4,
        pack: 0xc4532d,
      };

      // ---------- the bike (forward = +X, ground contact at y = 0) ----------
      const bike = new THREE.Group();
      scene.add(bike);
      const wheels: Obj[] = [];
      for (const x of [-0.8, 0.8]) {
        const w = new THREE.Group();
        w.position.set(x, 0.36, 0);
        part(w, new THREE.TorusGeometry(0.27, 0.09, 10, 28), toon(C.tyre), [0, 0, 0], [0, 0, 0], new THREE.TorusGeometry(0.27, 0.115, 10, 28));
        part(w, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), toon(C.rim), [0, 0, 0], [Math.PI / 2, 0, 0], null);
        for (let i = 0; i < 4; i++) {
          part(w, new THREE.BoxGeometry(0.38, 0.025, 0.06), toon(0x6b717c), [0, 0, 0], [0, 0, (i * Math.PI) / 4], null);
        }
        part(w, new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12), toon(C.gold), [0, 0, 0], [Math.PI / 2, 0, 0], null);
        bike.add(w);
        wheels.push(w);
      }
      // frame, engine, tank, seat, mudguard
      part(bike, new THREE.BoxGeometry(0.62, 0.3, 0.34), toon(C.engine), [-0.02, 0.44, 0]);
      part(bike, new THREE.CapsuleGeometry(0.17, 0.42, 4, 12), toon(C.red), [0.22, 0.82, 0], [0, 0, Math.PI / 2 + 0.12]);
      part(bike, new THREE.BoxGeometry(0.16, 0.06, 0.3), toon(C.gold), [0.3, 0.97, 0], [0, 0, 0.1], null);
      part(bike, new THREE.BoxGeometry(0.6, 0.1, 0.3), toon(C.ink), [-0.36, 0.8, 0], [0, 0, -0.05]);
      part(bike, new THREE.BoxGeometry(0.62, 0.12, 0.3), toon(C.darkRed), [-0.78, 0.7, 0], [0, 0, -0.32]);
      part(bike, new THREE.BoxGeometry(0.9, 0.08, 0.16), toon(C.red), [-0.2, 0.62, 0], [0, 0, 0.05], null);
      // front forks + handlebar + headlight
      for (const z of [-0.13, 0.13]) capsuleBetween(bike, [0.56, 1.08, z], [0.8, 0.38, z], 0.04, toon(C.steel));
      part(bike, new THREE.CylinderGeometry(0.035, 0.035, 0.72, 10), toon(C.ink), [0.52, 1.12, 0], [Math.PI / 2, 0, 0]);
      const lamp = part(bike, new THREE.SphereGeometry(0.12, 16, 12), toon(0xffe27a, 0x8a6a00), [0.7, 0.95, 0]);
      // exhaust pipe on the right side
      part(bike, new THREE.CylinderGeometry(0.06, 0.07, 0.95, 12), toon(C.steel), [-0.5, 0.34, 0.24], [0, 0, Math.PI / 2 + 0.06]);
      const exhaust = new THREE.Object3D();
      exhaust.position.set(-1.0, 0.33, 0.24);
      bike.add(exhaust);

      // ---------- the rider ----------
      const rider = new THREE.Group();
      bike.add(rider);
      capsuleBetween(rider, [-0.32, 0.92, 0], [-0.02, 1.48, 0], 0.2, toon(0xfdfdfd)); // white hoodie, leaning forward
      part(rider, new THREE.BoxGeometry(0.22, 0.4, 0.34), toon(C.pack), [-0.46, 1.25, 0], [0, 0, 0.35]); // backpack
      part(rider, new THREE.SphereGeometry(0.19, 18, 14), toon(C.skin), [0.08, 1.78, 0]); // head
      part(
        rider,
        new THREE.SphereGeometry(0.22, 18, 12, 0, Math.PI * 2, 0, Math.PI / 1.9),
        toon(C.gold),
        [0.06, 1.81, 0],
        [0, 0, 0.25],
      ); // helmet
      part(rider, new THREE.BoxGeometry(0.05, 0.07, 0.3), toon(C.ink), [0.26, 1.78, 0], [0, 0, 0], null); // glasses
      for (const z of [-0.2, 0.2]) {
        capsuleBetween(rider, [-0.02, 1.42, z * 0.9], [0.5, 1.12, z * 1.6], 0.07, toon(C.sleeve)); // arms to the bars
        part(rider, new THREE.SphereGeometry(0.07, 10, 8), toon(C.skin), [0.52, 1.12, z * 1.65], [0, 0, 0], null);
        capsuleBetween(rider, [-0.28, 0.95, z * 0.9], [0.18, 0.86, z * 1.1], 0.1, toon(C.jeans)); // thighs
        capsuleBetween(rider, [0.18, 0.86, z * 1.1], [0.06, 0.45, z * 1.2], 0.085, toon(C.jeans)); // shins
        part(rider, new THREE.BoxGeometry(0.24, 0.1, 0.12), toon(C.cream), [0.12, 0.38, z * 1.2]); // shoes
      }

      // soft ground shadow
      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(1, 32),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }),
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.scale.set(1.25, 0.42, 1);
      shadow.position.y = 0.005;
      scene.add(shadow);

      // ---------- smoke ----------
      const puffTex = (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 64;
        const g = c.getContext("2d")!;
        const rg = g.createRadialGradient(32, 32, 4, 32, 32, 30);
        rg.addColorStop(0, "rgba(255,255,255,1)");
        rg.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = rg;
        g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
      })();
      type Puff = { s: T.Sprite; v: T.Vector3; life: number };
      const puffs: Puff[] = [];
      for (let i = 0; i < 20; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 }));
        s.visible = false;
        scene.add(s);
        puffs.push({ s, v: new THREE.Vector3(), life: 0 });
      }
      let puffCursor = 0;
      const emit = () => {
        const p = puffs[puffCursor++ % puffs.length];
        exhaust.getWorldPosition(p.s.position);
        const back = new THREE.Vector3(-1, 0, 0).applyQuaternion(bike.quaternion);
        p.v.copy(back).multiplyScalar(0.9).add(new THREE.Vector3(0, 0.55, 0));
        p.life = 1;
        p.s.visible = true;
      };

      // ---------- camera: looking down at the road at an angle ----------
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
      camera.position.set(0, 3.2, 6);
      camera.lookAt(0, 0.7, 0);

      // Size the canvas and offset it so the bike's ground point sits on the
      // walker's anchor (the road point).
      const size = () => {
        const wide = motion.current?.wide ?? window.innerWidth >= 768;
        const w = wide ? 230 : 150;
        const h = wide ? 210 : 140;
        const pxPerUnit = wide ? 52 : 33;
        const halfW = w / pxPerUnit / 2;
        const halfH = h / pxPerUnit / 2;
        camera.left = -halfW;
        camera.right = halfW;
        camera.top = halfH;
        camera.bottom = -halfH;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld(); // needed before project() below
        renderer.setSize(w, h, false);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        const o = new THREE.Vector3(0, 0, 0).project(camera);
        canvas.style.left = `${-((o.x + 1) / 2) * w}px`;
        canvas.style.top = `${-((1 - o.y) / 2) * h}px`;
      };
      size();

      // ---------- animation ----------
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let yaw = 0;
      let lastDist = motion.current?.dist ?? 0;
      let emitTimer = 0;
      let last = performance.now();
      let frame = 0;
      let running = false;
      let readySent = false;

      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const m = motion.current;
        if (m) {
          // steer smoothly towards the road's heading (screen down = towards camera)
          const target = -Math.atan2(m.dy, m.dx);
          let diff = target - yaw;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          yaw += diff * Math.min(1, dt * 10);
          bike.rotation.y = yaw;
          shadow.rotation.z = yaw;

          const moved = m.dist - lastDist;
          lastDist = m.dist;
          if (!reduce) {
            for (const w of wheels) w.rotation.z -= (moved / 52) / 0.36;
            emitTimer -= dt;
            if (m.moving && emitTimer <= 0) {
              emit();
              emitTimer = 0.07;
            }
            bike.position.y = m.moving ? Math.sin(now / 35) * 0.012 : 0;
          }
        }
        const night = document.documentElement.dataset.theme === "midnight";
        (lamp.material as T.MeshToonMaterial).emissive.setHex(night ? 0xc89a00 : 0x6a5200);
        let alive = false;
        for (const p of puffs) {
          if (p.life <= 0) continue;
          alive = true;
          p.life -= dt / 0.75;
          p.s.position.addScaledVector(p.v, dt);
          const k = 1 - Math.max(0, p.life);
          p.s.scale.setScalar(0.22 + k * 0.6);
          const mat = p.s.material as T.SpriteMaterial;
          mat.color.setHex(night ? 0xdfe2e8 : 0x9a9ea8);
          mat.opacity = Math.max(0, p.life) * 0.85;
          if (p.life <= 0) p.s.visible = false;
        }
        renderer.render(scene, camera);
        if (!readySent) {
          readySent = true;
          onReady();
        }
        frame = requestAnimationFrame(tick);
        // keep animating only while something moves
        if (!m?.moving && !alive && Math.abs(diff_(m, yaw)) < 0.002) {
          cancelAnimationFrame(frame);
          running = false;
        }
      };
      const diff_ = (m: BikeMotion | null, y: number) =>
        m ? Math.atan2(Math.sin(-Math.atan2(m.dy, m.dx) - y), Math.cos(-Math.atan2(m.dy, m.dx) - y)) : 0;

      const wake = () => {
        if (running || disposed) return;
        running = true;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      };
      // start already facing the right way
      if (motion.current) yaw = -Math.atan2(motion.current.dy, motion.current.dx);
      wake();

      window.addEventListener("scroll", wake, { passive: true });
      window.addEventListener("resize", size);
      const themeObs = new MutationObserver(wake);
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

      cleanup = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("scroll", wake);
        window.removeEventListener("resize", size);
        themeObs.disconnect();
        renderer.dispose();
        canvas.remove();
      };
    };

    // load three.js only when the Journey section gets close
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          void start();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(host);

    return () => {
      disposed = true;
      io.disconnect();
      cleanup();
    };
  }, [motion, onReady]);

  return <div ref={hostRef} className="absolute left-0 top-0" aria-hidden="true" />;
}
