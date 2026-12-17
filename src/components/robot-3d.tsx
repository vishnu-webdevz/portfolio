"use client";

import { useEffect, useRef } from "react";
import type * as T from "three";
import { loadThree, makeKit, makeRenderer, prefersReducedMotion, INK } from "./three-kit";

/* The chat assistant's mascot: a small yellow robot in the site's toon style.
   It floats and blinks, turns its head toward the cursor, waves when hovered or
   when the chat opens, looks up with a pulsing antenna while it thinks, and
   moves its mouth while a reply streams in. The flat <RobotFace> SVG sits
   underneath as the fallback until (or unless) WebGL is ready. */

export type RobotMood = "idle" | "wave" | "thinking" | "talking";

const YELLOW = 0xf5b800;
const YELLOW_DARK = 0xd99a00;
const GREY = 0x3a3d44;

export function RobotFace({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="29" y="3" width="6" height="8" rx="3" fill="#16120f" />
      <circle cx="32" cy="5" r="4" fill="#ffd84d" stroke="#16120f" strokeWidth="2" />
      <rect x="4" y="24" width="8" height="16" rx="4" fill="#d99a00" stroke="#16120f" strokeWidth="2.5" />
      <rect x="52" y="24" width="8" height="16" rx="4" fill="#d99a00" stroke="#16120f" strokeWidth="2.5" />
      <rect x="9" y="11" width="46" height="44" rx="15" fill="#f5b800" stroke="#16120f" strokeWidth="3" />
      <circle cx="23" cy="31" r="6.5" fill="#16120f" />
      <circle cx="41" cy="31" r="6.5" fill="#16120f" />
      <circle cx="25" cy="28.5" r="2.2" fill="#fff" />
      <circle cx="43" cy="28.5" r="2.2" fill="#fff" />
      <rect x="27.5" y="43" width="9" height="4" rx="2" fill="#16120f" />
    </svg>
  );
}

export function Robot3D({ mood, className = "" }: { mood: RobotMood; className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const moodRef = useRef<RobotMood>(mood);
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    moodRef.current = mood;
    wakeRef.current();
  }, [mood]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [THREE, { RoundedBoxGeometry }] = await Promise.all([
        loadThree(),
        import("three/examples/jsm/geometries/RoundedBoxGeometry.js"),
      ]);
      if (disposed) return;
      const renderer = makeRenderer(THREE, 2);
      if (!renderer) return;
      const canvas = renderer.domElement;
      canvas.style.inset = "0";
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      host.appendChild(canvas);

      const k = makeKit(THREE);
      const { toon, part, limb } = k;
      const yellow = toon(YELLOW);
      const yellowDark = toon(YELLOW_DARK);
      const grey = toon(GREY);
      const ink = new THREE.MeshBasicMaterial({ color: INK });
      const white = new THREE.MeshBasicMaterial({ color: 0xffffff });

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a5a, 1.7));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(-3, 5, 6);
      scene.add(key);
      const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
      camera.position.set(0, 0.3, 8);
      camera.lookAt(0, 0.12, 0);

      /* ----- build the robot (about 3 units tall, feet at y = -1.5) ----- */
      const robot = new THREE.Group();
      scene.add(robot);

      // legs and feet
      for (const x of [-0.32, 0.32]) {
        part(robot, new THREE.CylinderGeometry(0.17, 0.17, 0.32, 16), yellowDark, [x, -1.12, 0]);
        part(robot, new THREE.SphereGeometry(0.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), yellow, [x, -1.42, 0.06], [0, 0, 0], 1.08).scale.set(1, 0.75, 1.25);
      }

      // body
      const body = new THREE.Group();
      body.position.y = -0.55;
      robot.add(body);
      part(body, new RoundedBoxGeometry(1.25, 0.95, 0.85, 5, 0.28), yellow, [0, 0, 0], [0, 0, 0], 1.05);
      // chest light
      const chest = part(body, new THREE.CircleGeometry(0.09, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }), [0, 0.05, 0.43], [0, 0, 0], null);

      // arms: shoulder pivots so they can swing
      const arms: T.Group[] = [];
      for (const side of [-1, 1]) {
        const shoulder = new THREE.Group();
        shoulder.position.set(side * 0.72, 0.28, 0);
        body.add(shoulder);
        limb(shoulder, [0, 0, 0], [side * 0.08, -0.55, 0.05], 0.16, yellow, 1.1);
        part(shoulder, new THREE.SphereGeometry(0.14, 16, 12), grey, [side * 0.1, -0.78, 0.07], [0, 0, 0], 1.12);
        shoulder.rotation.z = side * 0.12;
        arms.push(shoulder);
      }

      // head: pivots at the neck
      const head = new THREE.Group();
      head.position.y = 0.0;
      robot.add(head);
      const neck = new THREE.Group();
      neck.position.y = 0.72;
      head.add(neck);
      part(neck, new RoundedBoxGeometry(1.55, 1.25, 1.15, 6, 0.42), yellow, [0, 0, 0], [0, 0, 0], 1.04);
      // ear discs
      for (const side of [-1, 1]) {
        part(neck, new THREE.CylinderGeometry(0.2, 0.2, 0.16, 24), yellowDark, [side * 0.82, 0, 0], [0, 0, Math.PI / 2], 1.1);
      }
      // antenna
      part(neck, new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), toon(INK), [0, 0.74, 0], [0, 0, 0], null);
      const bulbMat = toon(0xffd84d, 0x000000);
      const bulb = part(neck, new THREE.SphereGeometry(0.11, 16, 12), bulbMat, [0, 0.9, 0], [0, 0, 0], 1.18);
      const bulbGlow = k.glow(0xffe066, 0.9, 0);
      bulbGlow.position.set(0, 0.9, 0.05);
      neck.add(bulbGlow);

      // face: eyes with highlights, mouth
      const eyes: T.Group[] = [];
      for (const x of [-0.34, 0.34]) {
        const eye = new THREE.Group();
        eye.position.set(x, 0.08, 0.58);
        neck.add(eye);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), ink);
        ball.scale.z = 0.45;
        eye.add(ball);
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), white);
        hl.position.set(0.05, 0.06, 0.07);
        eye.add(hl);
        eyes.push(eye);
      }
      const mouth = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.08, 0.04, 2, 0.03), ink);
      mouth.position.set(0, -0.3, 0.58);
      neck.add(mouth);

      // soft ground shadow
      const shadow = k.glow(0x000000, 1.6, 0.18);
      shadow.position.set(0, -1.55, -0.2);
      shadow.scale.set(1.8, 0.35, 1);
      scene.add(shadow);

      robot.rotation.y = -0.18;

      /* ----- sizing ----- */
      const layout = () => {
        const w = host.clientWidth || 1;
        const h = host.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      layout();

      /* ----- cursor tracking ----- */
      const look = { x: 0, y: 0 };
      const lookTarget = { x: 0, y: 0 };
      const onMove = (e: PointerEvent) => {
        const r = host.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
        const dy = (e.clientY - (r.top + r.height * 0.35)) / window.innerHeight;
        lookTarget.x = Math.max(-1, Math.min(1, dx * 2.2));
        lookTarget.y = Math.max(-1, Math.min(1, dy * 2.2));
        wake();
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      /* ----- animation ----- */
      const reduce = prefersReducedMotion();
      const t0 = performance.now();
      let last = t0;
      let frame = 0;
      let running = false;
      let visible = true;
      let nextBlink = 1.5;
      let blink = 0;
      let wave = 0; // 0..1 blend of the waving pose
      let think = 0;
      let talk = 0;
      let lastMood: RobotMood = moodRef.current;
      let waveTime = 0;
      let readyShown = false;
      const approach = (v: number, target: number, rate: number, dt: number) => v + (target - v) * Math.min(1, rate * dt);

      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const t = (now - t0) / 1000;
        const mood = moodRef.current;
        if (mood === "wave" && lastMood !== "wave") waveTime = 0;
        lastMood = mood;
        waveTime += dt;

        const anim = !reduce;
        wave = approach(wave, mood === "wave" ? 1 : 0, 6, dt);
        think = approach(think, mood === "thinking" ? 1 : 0, 5, dt);
        talk = approach(talk, mood === "talking" ? 1 : 0, 8, dt);
        look.x = approach(look.x, think > 0.5 ? 0.15 : lookTarget.x, 4, dt);
        look.y = approach(look.y, think > 0.5 ? -0.7 : lookTarget.y, 4, dt);

        // float and breathe
        const bob = anim ? Math.sin(t * 2) * 0.05 : 0;
        robot.position.y = bob;
        body.scale.y = 1 + (anim ? Math.sin(t * 2 + 0.6) * 0.015 : 0);
        shadow.scale.set(1.8 - bob * 2, 0.35, 1);

        // head follows the cursor; tilts while thinking
        head.rotation.y = look.x * 0.5;
        head.rotation.x = look.y * 0.3;
        head.rotation.z = think * (anim ? 0.18 + Math.sin(t * 1.5) * 0.04 : 0.18);
        for (const e of eyes) {
          e.position.x = Math.sign(e.position.x) * 0.34 + look.x * 0.06;
          e.position.y = 0.08 - look.y * 0.05;
        }

        // blink
        if (anim) {
          nextBlink -= dt;
          if (nextBlink <= 0) {
            blink = 1;
            nextBlink = 2.5 + Math.random() * 3;
          }
          blink = Math.max(0, blink - dt * 7);
        }
        const lid = 1 - Math.sin(Math.min(1, blink) * Math.PI) * 0.9;
        for (const e of eyes) e.scale.y = lid;

        // arms: right arm waves, left sways
        const [left, right] = arms;
        const sway = anim ? Math.sin(t * 2) * 0.05 : 0;
        left.rotation.z = -0.12 - sway;
        const waveAngle = anim ? Math.sin(waveTime * 9) * 0.35 : 0;
        right.rotation.z = 0.12 + sway + wave * (2.5 + waveAngle);
        right.rotation.x = -wave * 0.2;

        // mouth talks, antenna glows while thinking or talking
        const chatter = anim ? Math.abs(Math.sin(t * 14)) * 0.7 + Math.abs(Math.sin(t * 9)) * 0.5 : 0.6;
        mouth.scale.y = 1 + talk * chatter * 2.2;
        mouth.scale.x = 1 - talk * 0.15 + wave * 0.35;
        const pulse = anim ? 0.5 + Math.sin(t * 6) * 0.5 : 1;
        const glowAmt = Math.max(think * pulse, talk * 0.6);
        bulbMat.emissive.setRGB(glowAmt * 0.9, glowAmt * 0.7, 0);
        bulbGlow.material.opacity = glowAmt * 0.8;
        bulb.scale.setScalar(1 + glowAmt * 0.15);
        (chest.material as T.MeshBasicMaterial).color.setHex(think > 0.5 ? 0xffd84d : talk > 0.5 ? 0x7ee08a : 0xffffff);

        renderer.render(scene, camera);
        if (!readyShown) {
          readyShown = true;
          host.dataset.ready = "1";
        }

        const settling =
          Math.abs(look.x - lookTarget.x) > 0.002 ||
          Math.abs(look.y - lookTarget.y) > 0.002 ||
          Math.abs(wave - (mood === "wave" ? 1 : 0)) > 0.002 ||
          Math.abs(think - (mood === "thinking" ? 1 : 0)) > 0.002 ||
          Math.abs(talk - (mood === "talking" ? 1 : 0)) > 0.002;
        if ((anim || settling) && visible && !document.hidden) frame = requestAnimationFrame(tick);
        else running = false;
      };
      const wake = () => {
        if (running || disposed || !visible) return;
        running = true;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      };
      wakeRef.current = wake;

      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) wake();
      });
      io.observe(host);
      const ro = new ResizeObserver(() => {
        layout();
        wake();
      });
      ro.observe(host);
      document.addEventListener("visibilitychange", wake);
      wake();

      cleanup = () => {
        cancelAnimationFrame(frame);
        io.disconnect();
        ro.disconnect();
        document.removeEventListener("visibilitychange", wake);
        window.removeEventListener("pointermove", onMove);
        wakeRef.current = () => {};
        scene.traverse((o) => {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
        });
        renderer.dispose();
        canvas.remove();
        delete host.dataset.ready;
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div ref={hostRef} className={`group/robot ${className || "relative"}`}>
      {/* Flat fallback, hidden once the 3D robot has drawn its first frame. */}
      <RobotFace className="absolute inset-[14%] transition-opacity duration-300 group-data-[ready]/robot:opacity-0" />
    </div>
  );
}
