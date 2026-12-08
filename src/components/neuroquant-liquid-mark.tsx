import { useEffect, useRef } from "react";
import * as THREE from "three";

export function NeuroQuantLiquidMark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(64, 64, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
    camera.position.z = 4.2;

    const lime = new THREE.Color("#ccff00");
    const silver = new THREE.Color("#dbe7e5");
    const root = new THREE.Group();
    scene.add(root);

    const ring = new THREE.Group();
    root.add(ring);
    const ringMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe3eee8,
      metalness: 0.25,
      roughness: 0.2,
      transmission: 0.36,
      thickness: 0.55,
      clearcoat: 1,
      transparent: true,
      opacity: 0.92,
      emissive: 0x26351d,
      emissiveIntensity: 0.8,
    });
    const glowMaterial = new THREE.MeshBasicMaterial({ color: lime, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 8; i += 1) {
      const start = (i * Math.PI * 2) / 8 + 0.035;
      const geometry = new THREE.TorusGeometry(1.12, 0.17, 12, 28, Math.PI / 4 - 0.065);
      const segment = new THREE.Mesh(geometry, ringMaterial.clone());
      segment.rotation.z = start;
      ring.add(segment);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.025, 8, 32, Math.PI / 4 - 0.065), glowMaterial.clone());
      rim.rotation.z = start;
      ring.add(rim);
    }

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.48, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0xaec1c0,
        metalness: 0.35,
        roughness: 0.12,
        transmission: 0.62,
        transparent: true,
        opacity: 0.65,
        clearcoat: 1,
        emissive: 0x22302d,
        emissiveIntensity: 0.7,
      }),
    );
    root.add(core);

    const signal = new THREE.Group();
    signal.rotation.z = Math.PI / 4;
    root.add(signal);
    const signalMaterial = new THREE.MeshBasicMaterial({ color: lime, transparent: true, opacity: 0.95 });
    const line = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.055, 0.05), signalMaterial);
    signal.add(line);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 3), signalMaterial);
    arrow.rotation.z = -Math.PI / 2;
    arrow.position.x = 1.25;
    signal.add(arrow);

    const points = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 18 }, (_, index) => {
        const angle = (index / 18) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(angle) * 1.34, Math.sin(angle) * 1.34, 0.04);
      })),
      new THREE.PointsMaterial({ color: silver, size: 0.035, transparent: true, opacity: 0.72 }),
    );
    root.add(points);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      const elapsed = clock.getElapsedTime();
      if (!reduced) {
        root.rotation.y = Math.sin(elapsed * 0.7) * 0.12;
        root.rotation.x = Math.cos(elapsed * 0.55) * 0.07;
        signal.rotation.z = Math.PI / 4 + Math.sin(elapsed * 1.2) * 0.035;
        signal.scale.x = 0.94 + Math.sin(elapsed * 2.2) * 0.06;
        points.rotation.z = elapsed * 0.12;
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };
    const resizeObserver = new ResizeObserver(() => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    });
    resizeObserver.observe(canvas);
    animate();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      renderer.dispose();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const material = mesh.material;
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material?.dispose();
      });
    };
  }, []);

  return <canvas ref={canvasRef} className="liquid-mark-canvas" aria-hidden="true" />;
}
