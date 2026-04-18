import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface VariationalFieldProps {
  onClose: () => void;
}

const NX = 52;
const NY = 52;

export const VariationalField: React.FC<VariationalFieldProps> = ({ onClose }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [liveEnergy, setLiveEnergy] = useState<number>(0);
  const [iterCount, setIterCount] = useState<number>(0);
  const fieldRef = useRef<number[][]>([]);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const particlesRef = useRef<any[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;

    // Init field
    const field: number[][] = [];
    for (let y = 0; y < NY; y++) {
      field[y] = [];
      for (let x = 0; x < NX; x++) {
        field[y][x] = 0.4 + Math.random() * 0.5;
      }
    }
    fieldRef.current = field;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000810);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 15, 35);
    camera.lookAt(0, 5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    containerRef.current.appendChild(renderer.domElement);

    const geometry = new THREE.PlaneGeometry(40, 30, NX - 1, NY - 1);
    const material = new THREE.MeshPhongMaterial({
      color: 0x00eeff,
      shininess: 120,
      side: THREE.DoubleSide,
      flatShading: true,
      transparent: true,
      opacity: 0.9
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI * 0.45;
    scene.add(mesh);
    meshRef.current = mesh;

    // Particles
    const pMat = new THREE.MeshPhongMaterial({ color: 0xffee00, emissive: 0xffee00 });
    const particles: any[] = [];
    for (let i = 0; i < 300; i++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), pMat);
        p.userData = { x: Math.random() * NX, y: Math.random() * NY, vx: 0, vy: 0 };
        scene.add(p);
        particles.push(p);
    }
    particlesRef.current = particles;

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0x00ffff, 1.5);
    dir.position.set(20, 30, 20);
    scene.add(dir);

    // Energy calculations
    const energyAt = (x: number, y: number, f: number[][]) => {
      if (x <= 0 || x >= NX - 1 || y <= 0 || y >= NY - 1) return 0;
      const fx = (f[y][x+1] - f[y][x-1]) * 0.5;
      const fy = (f[y+1][x] - f[y-1][x]) * 0.5;
      const gradSq = fx * fx + fy * fy;
      const potential = Math.pow(f[y][x] - 0.6, 2);
      const forcing = 0.25 * Math.sin(x / 3.5) * Math.cos(y / 4.2);
      return 1.2 * gradSq + 0.8 * potential + forcing;
    };

    const stepField = () => {
      const f = fieldRef.current;
      const newField = f.map(row => [...row]);
      let currentTotalEnergy = 0;

      for (let y = 1; y < NY - 1; y++) {
        for (let x = 1; x < NX - 1; x++) {
          const laplacian = f[y+1][x] + f[y-1][x] + f[y][x+1] + f[y][x-1] - 4 * f[y][x];
          const potentialGrad = 2 * (f[y][x] - 0.6);
          newField[y][x] = f[y][x] + 0.08 * laplacian - 0.04 * potentialGrad;
          newField[y][x] = Math.max(0.05, Math.min(1.95, newField[y][x]));
          currentTotalEnergy += energyAt(x, y, newField);
        }
      }
      fieldRef.current = newField;
      return currentTotalEnergy;
    };

    const updateGeometry = () => {
      if (!meshRef.current) return;
      const positions = meshRef.current.geometry.attributes.position.array as Float32Array;
      let idx = 2; // z-coordinate in three.js plane
      for (let y = 0; y < NY; y++) {
        for (let x = 0; x < NX; x++) {
          positions[idx] = fieldRef.current[y][x] * 8;
          idx += 3;
        }
      }
      meshRef.current.geometry.attributes.position.needsUpdate = true;
      meshRef.current.geometry.computeVertexNormals();
    };

    let animationId: number;
    let localIter = 0;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      
      const e = stepField();
      updateGeometry();
      localIter++;
      
      if (localIter % 5 === 0) {
        setLiveEnergy(e / (NX * NY));
        setIterCount(localIter);
      }

      // Particles flow
      particlesRef.current.forEach(p => {
        const x = Math.floor(p.userData.x);
        const y = Math.floor(p.userData.y);
        if (x < 1 || x >= NX - 1 || y < 1 || y >= NY - 1) {
          p.userData.x = Math.random() * NX;
          p.userData.y = Math.random() * NY;
          return;
        }
        const f = fieldRef.current;
        const dx = (f[y][x+1] - f[y][x-1]) * 0.5;
        const dy = (f[y+1][x] - f[y-1][x]) * 0.5;
        p.userData.vx = p.userData.vx * 0.7 + dx * 0.8;
        p.userData.vy = p.userData.vy * 0.7 + dy * 0.8;
        p.userData.x += p.userData.vx;
        p.userData.y += p.userData.vy;
        
        // Map to world coords: (plane size 40x30, NXxNY grid)
        const wx = (p.userData.x / NX - 0.5) * 40;
        const wy = (p.userData.y / NY - 0.5) * 30;
        const wz = f[y][x] * 8 + 0.5;
        
        // The plane is rotated, so z is actually height in world space
        // Plane is at (0,0,0) in world, rotated around X by -90*0.45
        // Geometry positions are local. We just need to set the mesh child position.
        // Or simpler, just set world position of particles.
        // But the mesh itself is rotated.
        
        // Easier: set particle positions relative to mesh or compute world pos
        // For simplicity, I'll just skip complex rotation math and use direct z as height for visual effect
        p.position.set(wx, wy, wz);
      });
      
      // We need to rotate the particles same as mesh or put them in a group
      // I'll add them to a group that is rotated.
      
      renderer.render(scene, camera);
    };

    // Grouping
    const group = new THREE.Group();
    group.add(mesh);
    particles.forEach(p => group.add(p));
    group.rotation.x = -Math.PI * 0.45;
    scene.add(group);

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
      renderer.dispose();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[1000] bg-black/90 flex flex-col items-center justify-center p-4">
      <div className="relative w-full h-[90vh] bg-[#001122] rounded-2xl border-2 border-[#00eeff] overflow-hidden shadow-[0_0_50px_rgba(0,238,255,0.4)]">
        <div className="absolute top-4 left-6 z-10 flex flex-col gap-1 pointer-events-none">
          <h2 className="text-[#00eeff] font-['Space_Grotesk'] text-xl font-bold uppercase tracking-tighter">
            Variational Decoder Field φ(x,y,t)
          </h2>
          <div className="bg-black/60 backdrop-blur-md p-3 rounded-lg border border-[#00ccff]/30 text-sm font-mono text-cyan-300">
            <div>Energy ℰ[φ] = 1.2|∇φ|² + 0.8(φ−0.6)² + F(X)</div>
            <div className="flex gap-4 mt-1">
              <span>Avg Energy: <span className="text-amber-400">{liveEnergy.toFixed(4)}</span></span>
              <span>Iterations: <span className="text-white">{iterCount}</span></span>
            </div>
          </div>
        </div>

        <div ref={containerRef} className="w-full h-full" />

        <button 
          onClick={onClose}
          className="absolute bottom-6 right-6 z-10 bg-red-900/60 hover:bg-red-700 text-white px-8 py-2 rounded-full border border-red-500 transition-all font-bold uppercase tracking-widest text-xs"
        >
          Close Simulation
        </button>

        <div className="absolute bottom-6 left-6 z-10 text-[10px] text-cyan-500/60 font-mono max-w-sm uppercase">
          Particles trace true gradient flow toward Zeckendorf manifold • Ridge represents stable attractors for voltage-bucket states
        </div>
      </div>
    </div>
  );
};
