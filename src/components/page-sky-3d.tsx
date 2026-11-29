"use client";

import { useEffect, useRef } from "react";
import type * as T from "three";
import { isNight, loadThree, makeKit, makeRenderer, prefersReducedMotion } from "./three-kit";

/* 3D version of a section's sky: chunky sparkles that twinkle and slowly turn
   (so you see their thickness), and a tumbling meteoroid with a fiery trail
   that crosses the section now and then. Same positions/timing as the flat
   version, which stays as the fallback (hidden via data-sky3d once ready). */

export type SkyLayout = {
  stars: { top: number; left: number; size: number; delay: number }[]; // top/left in %
  meteor: { y: number; duration: number; delay: number; scale: number }; // y in % of height
};

export function PageSky3D({ layout }: { layout: SkyLayout }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const wrap = host?.parentElement;
    if (!host || !wrap) return;
    let disposed = false;
    let cleanup = () => {};

    const start = async () => {
      const THREE = await loadThree();
      if (disposed) return;
      const renderer = makeRenderer(THREE, 1.5);
      if (!renderer) return;
      const canvas = renderer.domElement;
      canvas.style.left = "0";
      canvas.style.top = "0";
      host.appendChild(canvas);
      const k = makeKit(THREE);

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(-2, 3, 5);
      scene.add(key);
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
      camera.position.z = 500;

      const starMat = k.toon(0xfff8e1, 0x3a3420);
      const stars = layout.stars.map((s) => {
        const m = k.part(scene, k.sparkleGeo(s.size * 0.5, s.size * 0.22), starMat, [0, 0, 0], [0, 0, 0], 1.12);
        return { m, s };
      });

      const meteor = new THREE.Group();
      const rock = k.part(meteor, new THREE.DodecahedronGeometry(15, 0), k.toon(0x3b3530));
      const trail = Array.from({ length: 12 }, (_, i) => {
        const s = k.glow(i < 3 ? 0xfff1c2 : 0xff7a1a, 30, 0);
        meteor.add(s);
        return s;
      });
      scene.add(meteor);

      let w = 0;
      let h = 0;
      const layoutScene = () => {
        const r = wrap.getBoundingClientRect();
        w = r.width;
        h = r.height;
        renderer.setSize(w, h, false);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        camera.left = -w / 2;
        camera.right = w / 2;
        camera.top = h / 2;
        camera.bottom = -h / 2;
        camera.updateProjectionMatrix();
        for (const { m, s } of stars) m.position.set((s.left / 100) * w - w / 2 + s.size / 2, h / 2 - (s.top / 100) * h - s.size / 2, 0);
      };
      layoutScene();

      const reduce = prefersReducedMotion();
      const t0 = performance.now();
      let frame = 0;
      let running = false;
      let visible = false;
      let readySent = false;

      const tick = (now: number) => {
        const t = (now - t0) / 1000;
        stars.forEach(({ m, s }, i) => {
          const tw = reduce ? 1 : 0.85 + Math.sin(((t + s.delay) / 6) * Math.PI * 2) * 0.15;
          m.scale.setScalar(tw);
          if (!reduce) {
            m.rotation.y = Math.sin(t * 0.6 + i) * 0.9;
            m.rotation.z = Math.sin(t * 0.3 + i * 2) * 0.4;
          }
        });

        // meteoroid: crosses during the first half of each cycle (like the CSS version)
        const { y, duration, delay, scale } = layout.meteor;
        const c = reduce ? -1 : ((t - delay) % duration) / duration;
        const crossing = c >= 0 && c < 0.5;
        meteor.visible = crossing;
        if (crossing) {
          const p = c / 0.5;
          const x0 = -w / 2 - 140;
          const x1 = w / 2 + 40;
          const y0 = h / 2 - (y / 100) * h;
          const dy = w * 0.25;
          const x = x0 + (x1 - x0) * p;
          meteor.position.set(x, y0 - dy * p, 0);
          meteor.scale.setScalar(scale);
          const fade = Math.min(1, p / 0.06, (1 - p) / 0.1);
          rock.rotation.x = t * 3;
          rock.rotation.y = t * 2.2;
          const dir = new THREE.Vector2(x1 - x0, -dy).normalize();
          trail.forEach((s, i) => {
            s.position.set(-dir.x * i * 9, -dir.y * i * 9, -1);
            s.scale.setScalar(34 - i * 2.2);
            (s.material as T.SpriteMaterial).opacity = Math.max(0, 0.85 - i * 0.07) * fade;
          });
        }
        (starMat as T.MeshToonMaterial).emissive.setHex(isNight() ? 0x4a4226 : 0x3a3420);

        renderer.render(scene, camera);
        if (!readySent) {
          readySent = true;
          wrap.dataset.sky3d = "1";
        }
        if (!reduce && visible && !document.hidden) frame = requestAnimationFrame(tick);
        else running = false;
      };
      const wake = () => {
        if (running || disposed) return;
        running = true;
        frame = requestAnimationFrame(tick);
      };

      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) wake();
      });
      io.observe(wrap);
      const ro = new ResizeObserver(() => {
        layoutScene();
        wake();
      });
      ro.observe(wrap);
      document.addEventListener("visibilitychange", wake);
      wake();

      cleanup = () => {
        cancelAnimationFrame(frame);
        io.disconnect();
        ro.disconnect();
        document.removeEventListener("visibilitychange", wake);
        renderer.dispose();
        canvas.remove();
        delete wrap.dataset.sky3d;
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
      { rootMargin: "500px 0px" },
    );
    near.observe(wrap);

    return () => {
      disposed = true;
      near.disconnect();
      cleanup();
    };
  }, [layout]);

  return <div ref={hostRef} className="pointer-events-none absolute inset-0" aria-hidden="true" />;
}
