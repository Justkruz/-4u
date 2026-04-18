import React, { useState, useCallback, useMemo } from 'react';
import { 
  Zap, 
  Layers, 
  Maximize2, 
  RefreshCcw, 
  Cpu, 
  Waves, 
  Info, 
  Microscope,
  Box,
  ChevronRight,
  Hexagon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TransistorCAD } from './components/TransistorCAD';
import { VariationalField } from './components/VariationalField';
import { toZeckendorf, fullNormalize, fromZeckendorf } from './lib/zeckendorfUtils';

export default function App() {
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [viewMode, setViewMode] = useState('iso');
  const [hoveredLayer, setHoveredLayer] = useState<any>(null);
  const [showVariational, setShowVariational] = useState(false);
  
  // Zeckendorf Demo State
  const [testValue, setTestValue] = useState(13);
  const [rawState, setRawState] = useState<number[]>([1, 1, 0, 0, 1]); // Denotes 1+2 + 8 = 11? No, indices 0,1,2,3,4 -> F: 1,2,3,5,8. So 1+2+8=11. 1,1 is violation.
  
  const normalizedState = useMemo(() => fullNormalize(rawState), [rawState]);
  const decimalValue = useMemo(() => fromZeckendorf(normalizedState), [normalizedState]);

  const handleRandomize = useCallback(() => {
    const size = 12;
    const random = Array.from({ length: size }, () => (Math.random() > 0.7 ? 2 : Math.random() > 0.4 ? 1 : 0));
    setRawState(random);
  }, []);

  return (
    <div className="relative w-screen h-screen flex flex-col font-sans overflow-hidden">
      {/* Background CAD Viewer */}
      <div className="absolute inset-0 z-0">
        <TransistorCAD 
          explodeFactor={explodeFactor} 
          viewMode={viewMode} 
          onLayerHover={setHoveredLayer} 
        />
        <div className="absolute inset-0 bg-radial-gradient from-transparent to-[#05070a]/40 pointer-events-none" />
      </div>

      {/* Header */}
      <header className="relative z-10 h-[60px] border-b border-[var(--border)] flex items-center px-6 justify-between bg-gradient-to-r from-[#0a0f19] to-transparent pointer-events-none">
        <div className="flex items-center gap-3 font-semibold tracking-wider text-[var(--accent)] pointer-events-auto">
          <Cpu className="w-5 h-5" />
          <h1 className="text-sm font-bold uppercase tracking-[0.1em]">ZECKENDORF CAD CORE</h1>
        </div>
        
        <div className="flex gap-5 text-[11px] uppercase text-[var(--text-dim)] pointer-events-auto">
          <div className="flex items-center gap-1">KERNEL: <span className="text-[var(--accent)]">V14.2_ACTIVE</span></div>
          <div className="flex items-center gap-1">VARIATIONAL FIELD: <span className="text-[var(--accent)]">STABLE</span></div>
          <div className="flex items-center gap-1">TEMP: <span className="text-[var(--accent)]">293.15 K</span></div>
        </div>

        <button 
          onClick={() => setShowVariational(true)}
          className="pointer-events-auto flex items-center gap-2 bg-[#00e5ff]/10 hover:bg-[#00e5ff]/20 transition-all border border-[#00e5ff]/30 px-4 py-2 rounded text-[var(--accent)] text-[10px] font-bold uppercase tracking-widest"
        >
          <Microscope className="w-4 h-4" />
          Launch Variational Field
        </button>
      </header>

      {/* Main UI Layout */}
      <main className="relative z-10 flex-1 grid grid-cols-[280px_1fr_280px] gap-5 p-5 pointer-events-none overflow-hidden">
        
        {/* Left Sidebar */}
        <aside className="pointer-events-auto bg-[var(--panel-bg)] border border-[var(--border)] rounded-lg backdrop-blur-md p-4 flex flex-col gap-5 overflow-y-auto scrollbar-hide">
          <div className="panel">
            <h2 className="text-[12px] uppercase tracking-[0.1em] text-[var(--text-dim)] border-b border-[var(--border)] pb-2 mb-3">Material Stack</h2>
            <ul className="space-y-1">
              {[
                { name: 'Graphene (d₄)', color: '#00ff88', fib: 'F₈=21' },
                { name: 'Aluminum (d₃)', color: '#a0a0a0', fib: 'F₇=13' },
                { name: 'Gold (Au) (d₂)', color: '#ffd700', fib: 'F₆=8' },
                { name: 'Copper (Cu) (d₁)', color: '#b87333', fib: 'F₅=5' },
                { name: 'Silver (Ag) (d₀)', color: '#c0c0c0', fib: 'F₄=3' },
              ].map(item => (
                <li key={item.name} className="flex items-center gap-3 p-2 rounded bg-white/5 border border-transparent hover:border-[var(--border)] transition-all group">
                  <div className="w-3 h-3 rounded-sm shadow-[0_0_5px_rgba(0,0,0,0.5)]" style={{ backgroundColor: item.color }} />
                  <span className="text-[13px] text-slate-300 group-hover:text-[var(--accent)]">{item.name}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel">
            <h2 className="text-[12px] uppercase tracking-[0.1em] text-[var(--text-dim)] border-b border-[var(--border)] pb-2 mb-3">CAD Operations</h2>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-[var(--text-dim)] uppercase tracking-widest block mb-2">View Profile</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'iso', name: 'ISO', icon: Box },
                    { id: 'front', name: 'FRONT', icon: Waves },
                    { id: 'side', name: 'STACK', icon: Layers },
                    { id: 'top', name: 'EXPLODE', icon: Maximize2 },
                  ].map(v => (
                    <button 
                      key={v.id}
                      onClick={() => setViewMode(v.id)}
                      className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded text-[10px] font-bold transition-all border ${viewMode === v.id ? 'bg-[var(--accent)] text-black border-[var(--accent)]' : 'bg-black/40 border-[var(--border)] text-slate-400 hover:text-[var(--accent)] hover:border-[var(--accent)]'}`}
                    >
                      <v.icon className="w-3 h-3" />
                      {v.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5 px-0.5">
                   <label className="text-[10px] text-[var(--text-dim)] uppercase tracking-widest">Expansion Factor</label>
                   <span className="text-[10px] font-mono text-[var(--accent)]">{Math.round(explodeFactor * 100)}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.1" 
                  value={explodeFactor} 
                  onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
                  className="w-full h-1 bg-black/50 rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
                />
              </div>

              <button 
                onClick={handleRandomize}
                className="w-full bg-[var(--accent)] hover:bg-[#00c9e0] text-black border-none py-2 rounded text-[11px] font-bold uppercase transition-all shadow-[0_4px_10px_rgba(0,229,255,0.2)]"
              >
                NORMALIZE STACK
              </button>
            </div>
          </div>
        </aside>

        {/* Center - Empty/CAD Viewport */}
        <div className="flex items-center justify-center">
          {/* Overlay glow from the theme */}
          <div className="w-[300px] h-[300px] bg-[var(--accent)] rounded-full opacity-[0.05] blur-[100px] pointer-events-none" />
        </div>

        {/* Right Sidebar */}
        <aside className="pointer-events-auto bg-[var(--panel-bg)] border border-[var(--border)] rounded-lg backdrop-blur-md p-4 flex flex-col gap-5 overflow-y-auto scrollbar-hide">
          <AnimatePresence mode="wait">
            {hoveredLayer ? (
              <motion.div 
                key={hoveredLayer.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="panel"
              >
                <h2 className="text-[12px] uppercase tracking-[0.1em] text-[var(--text-dim)] border-b border-[var(--border)] pb-2 mb-3">Layer Inspection</h2>
                <div className="p-3 bg-black/40 rounded border border-[var(--border)] mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-bold text-white tracking-tight">{hoveredLayer.name}</span>
                    <span className="text-[9px] font-mono text-[var(--accent)]">{hoveredLayer.fib}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-3">{hoveredLayer.desc}</p>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div>
                      <span className="text-slate-500 block">Thickness</span>
                      <span className="text-white font-mono">{hoveredLayer.thickness * 100} nm</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Type</span>
                      <span className="text-white capitalize">{hoveredLayer.type}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="panel">
                <h2 className="text-[12px] uppercase tracking-[0.1em] text-[var(--text-dim)] border-b border-[var(--border)] pb-2 mb-3">Input Vector</h2>
                <div className="p-3 bg-black/40 rounded border border-[var(--border)]">
                   <div className="flex gap-1 overflow-x-auto pb-1.5 scrollbar-hide">
                    {rawState.map((val, i) => (
                      <div 
                        key={i} 
                        className={`min-w-[18px] h-6 flex items-center justify-center rounded text-[10px] font-mono transition-all border ${val >= 1 ? 'bg-[var(--accent)]/20 text-[var(--accent)] border-[var(--accent)]/50' : 'bg-black/40 text-slate-600 border-white/5'}`}
                      >
                        {val}
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-center my-2 text-slate-600">
                    <ChevronRight className="w-3 h-3 rotate-90" />
                  </div>
                  <div className="flex gap-1 flex-wrap">
                    {normalizedState.map((val, i) => (
                      <div 
                        key={i} 
                        className={`w-5 h-5 flex items-center justify-center rounded text-[10px] font-mono transition-all ${val === 1 ? 'bg-[var(--accent)] text-black font-bold shadow-[0_0_10px_rgba(0,229,255,0.4)]' : 'bg-black/20 text-slate-700 border border-white/5'}`}
                      >
                        {val}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </AnimatePresence>

          <div className="panel">
            <h2 className="text-[12px] uppercase tracking-[0.1em] text-[var(--text-dim)] border-b border-[var(--border)] pb-2 mb-3">Metrics</h2>
            <div className="space-y-3">
              <div className="p-3 bg-black/30 rounded-md border border-white/5 relative overflow-hidden group">
                <span className="text-[9px] text-[var(--text-dim)] uppercase block mb-1">Decimal State Σ</span>
                <div className="text-xl font-mono text-[var(--accent)] font-bold">{decimalValue}</div>
                <div className="absolute inset-0 bg-gradient-to-r from-[var(--accent)]/5 to-transparent pointer-events-none" />
              </div>

              <div className="p-3 bg-black/30 rounded-md border border-white/5">
                <span className="text-[9px] text-[var(--text-dim)] uppercase block mb-1">Zeckendorf Entropy</span>
                <div className="text-xl font-mono text-[var(--accent)] font-bold">0.672 η</div>
                <div className="h-6 w-full bg-black/40 rounded-sm mt-2 relative overflow-hidden border border-white/5">
                  <div className="absolute inset-y-0 left-0 bg-[var(--accent)] opacity-40" style={{ width: '67.2%' }} />
                </div>
              </div>

              <div className="p-3 bg-black/30 rounded-md border border-white/5">
                <span className="text-[9px] text-[var(--text-dim)] uppercase block mb-1">Manifold Distance</span>
                <div className="text-xl font-mono text-[var(--accent)] font-bold">0.00004</div>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer className="relative z-10 h-10 border-t border-[var(--border)] px-6 flex items-center justify-between text-[11px] text-[var(--text-dim)] bg-[#05070a]/90 pointer-events-none">
        <div className="flex gap-4">
          <span>CONVERGENCE ACHIEVED</span>
          <span>RS REDUNDANCY: 22.4%</span>
        </div>
        <div className="flex gap-4">
          <span className="hidden md:inline">LOCAL REWRITE ACTIVE (RADIUS-2)</span>
          <span className="font-mono">2026.04.18_Z_CAD</span>
        </div>
      </footer>

      {/* Variational Field Modal */}
      <AnimatePresence>
        {showVariational && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="z-[1000]"
          >
            <VariationalField onClose={() => setShowVariational(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
