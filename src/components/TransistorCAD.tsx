import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface LayerData {
  id: number;
  name: string;
  thickness: number;
  color: number;
  fib: string;
  type: 'metal' | 'insulator' | 'piezo';
  desc: string;
}

const CAD_LAYERS: LayerData[] = [
  { id: 0, name: "Silver (Ag)", thickness: 0.8, color: 0xc0c0c0, fib: "d₀ (1)", type: "metal", desc: "Highest conductivity (6.3×10⁷ S/m). Bottom layer = highest precision / noise-sensitive low Fibonacci bucket. Plasma freq ~9 eV. Matches PDF: lower buckets = high precision." },
  { id: 1, name: "Copper (Cu)", thickness: 0.7, color: 0xb87333, fib: "d₁ (2)", type: "metal", desc: "Excellent balance. Mid-low bucket. Plasma freq ~8 eV. Used for sharp thresholding in Zeckendorf voltage mapping." },
  { id: 2, name: "Gold (Au)", thickness: 0.6, color: 0xffd700, fib: "d₂ (3)", type: "metal", desc: "Corrosion-resistant contacts. Mid bucket stability. PDF-aligned noise margins increase with magnitude." },
  { id: 3, name: "Aluminum (Al)", thickness: 0.9, color: 0xa0a0a0, fib: "d₃ (5)", type: "metal", desc: "Highest plasma freq (~15 eV). High-bucket noise-tolerant layer. Natural oxide passivation." },
  { id: 4, name: "Graphene / EGaIn", thickness: 0.4, color: 0x00ff88, fib: "d₄ (8)", type: "metal", desc: "Tunable THz plasmons. Top layer for largest buckets. Self-healing liquid-metal hybrid. PDF: stretchable & printable." },
  { id: 5, name: "HfO₂ Insulator", thickness: 0.3, color: 0xff8800, fib: "—", type: "insulator", desc: "High-k dielectric between every metal. Negative capacitance possible. Prevents crosstalk." },
  { id: 6, name: "Piezo Quartz + Laser Waveguide", thickness: 0.5, color: 0x88ffff, fib: "—", type: "piezo", desc: "Crystalline α-quartz. Femtosecond laser-etched 3D photonic waveguides inside. Converts impulse → strain → photonic readout." },
  { id: 7, name: "HfO₂ Insulator", thickness: 0.3, color: 0xff8800, fib: "—", type: "insulator", desc: "Double-layer insulation for piezo-metal interface." }
];

interface TransistorCADProps {
  explodeFactor: number;
  viewMode: string;
  onLayerHover: (layer: LayerData | null) => void;
}

export const TransistorCAD: React.FC<TransistorCADProps> = ({ explodeFactor, viewMode, onLayerHover }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const meshesRef = useRef<THREE.Mesh[]>([]);
  const waveLineRef = useRef<THREE.Line | null>(null);
  const originalPositionsRef = useRef<number[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1f);
    scene.fog = new THREE.Fog(0x0a0a1f, 10, 50);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(8, 8, 12);
    camera.lookAt(0, 2, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0x00ffff, 1);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);
    const pointLight = new THREE.PointLight(0xff00ff, 0.8);
    pointLight.position.set(-5, 5, -5);
    scene.add(pointLight);

    // Build Stack
    let currentY = 0;
    meshesRef.current = [];
    originalPositionsRef.current = [];

    CAD_LAYERS.forEach((layer) => {
      const geometry = new THREE.BoxGeometry(6, layer.thickness * 1.5, 3);
      let material;
      
      if (layer.type === 'piezo') {
        material = new THREE.MeshPhongMaterial({
          color: layer.color,
          shininess: 90,
          transparent: true,
          opacity: 0.7,
          emissive: 0x00ffff,
          emissiveIntensity: 0.2
        });
      } else if (layer.type === 'metal') {
        material = new THREE.MeshPhongMaterial({
          color: layer.color,
          shininess: 100,
          specular: 0xffffff,
          emissive: 0x000000
        });
      } else {
        material = new THREE.MeshPhongMaterial({
          color: layer.color,
          transparent: true,
          opacity: 0.4
        });
      }

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = currentY;
      mesh.userData = layer;
      scene.add(mesh);
      meshesRef.current.push(mesh);
      originalPositionsRef.current.push(currentY);

      currentY += (layer.thickness * 1.5) + 0.3;
    });

    // Wave Line
    const wavePoints = [];
    for (let i = -15; i <= 0; i++) {
      wavePoints.push(new THREE.Vector3(i * 0.5, 2, Math.sin(i * 0.5) * 0.8));
    }
    const waveGeo = new THREE.BufferGeometry().setFromPoints(wavePoints);
    const waveMat = new THREE.LineBasicMaterial({ color: 0xff00ff, linewidth: 2 });
    const waveLine = new THREE.Line(waveGeo, waveMat);
    scene.add(waveLine);
    waveLineRef.current = waveLine;

    // Raycaster for hover
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerMove = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(meshesRef.current);

      if (intersects.length > 0) {
        const hoveredMesh = intersects[0].object as THREE.Mesh;
        onLayerHover(hoveredMesh.userData as LayerData);
        meshesRef.current.forEach(m => {
          if (m === hoveredMesh) {
            (m.material as THREE.MeshPhongMaterial).emissive.set(0x003333);
          } else {
            (m.material as THREE.MeshPhongMaterial).emissive.set(0x000000);
          }
        });
      } else {
        onLayerHover(null);
        meshesRef.current.forEach(m => {
          (m.material as THREE.MeshPhongMaterial).emissive.set(0x000000);
        });
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // Animation Loop
    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      
      const time = performance.now() * 0.002;
      
      // Wave pulse
      if (waveLineRef.current) {
        const positions = waveLineRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < positions.length; i += 3) {
          const x = positions[i];
          positions[i + 2] = Math.sin(x * 1.5 + time) * 0.8;
          positions[i + 1] = 2 + Math.cos(x * 0.5 + time) * 0.2;
        }
        waveLineRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // Explode Logic handled by effects (reactivity)
      
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.dispose();
      // Cleanup geometries and materials
      meshesRef.current.forEach(m => {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      });
    };
  }, []);

  // Handle Explode Reactively
  useEffect(() => {
    meshesRef.current.forEach((mesh, i) => {
      const targetY = originalPositionsRef.current[i] + (i * explodeFactor * 2);
      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, targetY, 0.1);
    });
  }, [explodeFactor]);

  // Handle Camera View Reactively
  useEffect(() => {
    if (!cameraRef.current) return;
    const camera = cameraRef.current;
    
    let targetPos = new THREE.Vector3(8, 8, 12);
    let lookTarget = new THREE.Vector3(0, 2, 0);

    switch(viewMode) {
      case 'front': targetPos.set(0, 4, 15); break;
      case 'side': targetPos.set(15, 3, 0); break;
      case 'top': targetPos.set(0.1, 20, 0); break;
      case 'wave': targetPos.set(-10, 4, 5); break;
      case 'iso': default: targetPos.set(8, 8, 12); break;
    }

    // Animation transition could be smoother, but simple set for now
    camera.position.lerp(targetPos, 0.1);
    camera.lookAt(lookTarget);
  }, [viewMode]);

  return <div ref={containerRef} className="w-full h-full cursor-crosshair" />;
};
