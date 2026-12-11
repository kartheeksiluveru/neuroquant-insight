import { useEffect, useRef, useState } from "react";
import type { Mesh, Object3D } from "three";

export function ThreeLockup() {
  const stageRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let disposed = false;
    let raf = 0;
    let observer: IntersectionObserver | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let cleanup: (() => void) | undefined;
    const start = async () => {
      const stage = stageRef.current;
      const canvas = canvasRef.current;
      if (!stage || !canvas) return;
      try {
        const THREE = await import("three");
        if (disposed) return;
        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-4, 4, 2, -2, 0.1, 20);
        camera.position.z = 8;
        const root = new THREE.Group();
        scene.add(root);
        const lime = new THREE.Color("#b6f23a");
        const silver = new THREE.Color("#d9e2dd");
        const dark = new THREE.MeshPhysicalMaterial({
          color: 0x121a0c,
          emissive: 0x1c2a0f,
          emissiveIntensity: 0.7,
          metalness: 0.42,
          roughness: 0.22,
          clearcoat: 1,
        });
        const edge = new THREE.MeshStandardMaterial({
          color: lime,
          emissive: lime,
          emissiveIntensity: 1.4,
          metalness: 0.2,
          roughness: 0.18,
        });
        const emblem = new THREE.Group();
        // Compose the emblem in the left 90px, leaving a deliberate, compact gap
        // for the animated wordmark overlay.
        emblem.position.x = -1.15;
        emblem.scale.setScalar(0.72);
        root.add(emblem);
        const ringPieces: Object3D[] = [];
        for (let i = 0; i < 8; i += 1) {
          const segment = new THREE.Mesh(
            new THREE.TorusGeometry(1.18, 0.19, 12, 32, Math.PI / 4 - 0.09),
            dark.clone(),
          );
          segment.rotation.z = (i * Math.PI) / 4 + 0.045;
          emblem.add(segment);
          const rim = new THREE.Mesh(
            new THREE.TorusGeometry(1.19, 0.028, 8, 36, Math.PI / 4 - 0.09),
            edge.clone(),
          );
          rim.rotation.z = segment.rotation.z;
          emblem.add(rim);
          ringPieces.push(segment, rim);
        }
        const cube = new THREE.Group();
        cube.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(1.18, 1.18, 1.18)),
            new THREE.LineBasicMaterial({ color: silver, transparent: true, opacity: 0.82 }),
          ),
        );
        const nodeGeometry = new THREE.TorusGeometry(0.07, 0.018, 8, 16);
        const nodePositions: Array<[number, number, number]> = [
          [-0.34, 0.3, 0.2],
          [0.34, 0.32, -0.18],
          [-0.35, -0.3, 0.12],
          [0.36, -0.3, -0.2],
          [0, 0, 0],
        ];
        nodePositions.forEach(([x, y, z]) => {
          const node = new THREE.Mesh(nodeGeometry, edge);
          node.position.set(x, y, z);
          cube.add(node);
        });
        emblem.add(cube);
        const arrow = new THREE.Group();
        arrow.rotation.z = Math.PI / 4;
        arrow.add(new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.07, 0.06), edge));
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 3), edge);
        head.rotation.z = -Math.PI / 2;
        head.position.x = 1.2;
        arrow.add(head);
        emblem.add(arrow);
        const pointer = { x: 0, y: 0 };
        let visible = true;
        let last = performance.now();
        let elapsed = 0;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const resize = () => {
          const { width, height } = stage.getBoundingClientRect();
          if (!width || !height) return;
          renderer.setSize(width, height, false);
          const frame = Math.max(4.6, 7.8 / (width / height));
          camera.left = -frame / 2;
          camera.right = frame / 2;
          camera.top = 2;
          camera.bottom = -2;
          camera.updateProjectionMatrix();
        };
        const render = (now: number) => {
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          if (visible && !reduced) elapsed += dt;
          emblem.rotation.y += (pointer.x * 0.12 - emblem.rotation.y) * 0.08;
          emblem.rotation.x += (-pointer.y * 0.08 - emblem.rotation.x) * 0.08;
          cube.rotation.y = elapsed * 0.28;
          cube.rotation.x = Math.sin(elapsed * 0.6) * 0.08;
          arrow.position.y = Math.sin(elapsed * 1.4) * 0.025;
          ringPieces.forEach((piece, index) => {
            piece.rotation.z += (index % 2 ? 1 : -1) * dt * 0.012;
          });
          renderer.render(scene, camera);
          setLive(true);
          if (!reduced) raf = requestAnimationFrame(render);
        };
        resize();
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(stage);
        observer = new IntersectionObserver(
          ([entry]) => {
            visible = entry?.isIntersecting ?? false;
          },
          { threshold: 0.05 },
        );
        observer.observe(stage);
        const onVisibility = () => {
          visible = document.visibilityState === "visible";
        };
        const onPointer = (event: PointerEvent) => {
          const rect = stage.getBoundingClientRect();
          pointer.x = (event.clientX - rect.left) / rect.width - 0.5;
          pointer.y = (event.clientY - rect.top) / rect.height - 0.5;
        };
        document.addEventListener("visibilitychange", onVisibility);
        stage.addEventListener("pointermove", onPointer);
        render(performance.now());
        cleanup = () => {
          cancelAnimationFrame(raf);
          document.removeEventListener("visibilitychange", onVisibility);
          stage.removeEventListener("pointermove", onPointer);
          scene.traverse((object) => {
            const mesh = object as Mesh;
            mesh.geometry?.dispose();
            const material = mesh.material;
            if (Array.isArray(material)) material.forEach((item) => item.dispose());
            else material?.dispose();
          });
          renderer.dispose();
        };
      } catch {
        setLive(false);
      }
    };
    start();
    return () => {
      disposed = true;
      observer?.disconnect();
      resizeObserver?.disconnect();
      cleanup?.();
    };
  }, []);

  return (
    <span
      ref={stageRef}
      className="brand-stage"
      data-lockup={live ? "live" : "fallback"}
      aria-hidden="true"
    >
      <span className="brand-fallback">
        <span className="brand-fallback-mark">N</span>
        <span>
          <b>NEURO</b>
          <em>QUANT</em>
        </span>
      </span>
      <canvas ref={canvasRef} className="brand-lockup-canvas" />
      <span className="brand-lockup-word">
        <span className="brand-lockup-neuro">NEURO</span>
        <strong className="brand-lockup-quant">QUANT</strong>
      </span>
    </span>
  );
}
