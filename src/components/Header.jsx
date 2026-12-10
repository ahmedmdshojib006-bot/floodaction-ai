import React from 'react';
import {
  Users,
  Home,
  Play,
  Pause,
  RotateCcw,
  Cpu,
  CloudRain,
  Navigation,
  CheckCircle2,
  LifeBuoy
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

export default function Header({
  totalTrapped,
  totalRescued,
  activeBoatsCount,
  shelters,
  isOptimizing,
  onRunOptimization,
  isSimulating,
  onToggleSimulation,
  onResetAll,
  onToggleScenarioDrawer,
  surgeMultiplier
}) {
  const totalShelterCapacity = shelters.reduce((acc, s) => acc + s.maxCap, 0);
  const totalShelterOccupancy = shelters.reduce((acc, s) => acc + s.currentOccupancy, 0);
  const availableBeds = Math.max(0, totalShelterCapacity - totalShelterOccupancy);

  return (
    <header className="border-b border-slate-800/80 bg-[#090e1a] px-4 py-2 shrink-0 z-30 text-slate-100 select-none font-sans">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Clean Section Title */}
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 bg-cyan-950/60 px-2.5 py-1 rounded-lg border border-cyan-800/50">
            <Navigation className="w-3.5 h-3.5 text-cyan-400" />
            <span>Rescue Dispatch Control</span>
          </span>
        </div>

        {/* Center: Plain-English Live Operational Summary */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-red-400" />
            <span className="text-slate-400">Waiting:</span>
            <span className="font-mono font-bold text-red-400">{totalTrapped}</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-400">Rescued:</span>
            <span className="font-mono font-bold text-emerald-400">{totalRescued}</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
            <LifeBuoy className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-400">Boats:</span>
            <span className="font-mono font-bold text-cyan-300">{activeBoatsCount}</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
            <Home className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-400">Free Beds:</span>
            <span className="font-mono font-bold text-amber-300">
              {availableBeds}/{totalShelterCapacity}
            </span>
          </div>
        </div>

        {/* Right: Simple Action Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              sounds.playSonar();
              onRunOptimization();
            }}
            disabled={isOptimizing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-semibold shadow-sm active:scale-95 transition cursor-pointer disabled:opacity-50"
            title="Run CVRP AI to find the fastest multi-trip rescue routes"
          >
            <Cpu className={`w-3.5 h-3.5 ${isOptimizing ? 'animate-spin' : ''}`} />
            <span>{isOptimizing ? 'Calculating...' : 'Find Best Routes'}</span>
          </button>

          <button
            onClick={() => {
              sounds.playClick();
              onToggleSimulation();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer active:scale-95 ${
              isSimulating
                ? 'bg-amber-600 hover:bg-amber-500 text-white border-amber-400/40'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/40'
            }`}
            title="Start or pause animated rescue boat movement"
          >
            {isSimulating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isSimulating ? 'Pause Boats' : 'Start Boats'}</span>
          </button>

          <button
            onClick={() => {
              sounds.playClick();
              onToggleScenarioDrawer();
            }}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              surgeMultiplier > 1.0
                ? 'bg-red-950/80 text-red-300 border-red-700/60'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
            title="Test sudden flood surge or river blockage scenarios"
          >
            <CloudRain className={`w-3.5 h-3.5 ${surgeMultiplier > 1.0 ? 'text-red-400' : 'text-cyan-400'}`} />
            <span>Surge {surgeMultiplier.toFixed(1)}x</span>
          </button>

          <button
            onClick={() => {
              sounds.playClick();
              onResetAll();
            }}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition cursor-pointer"
            title="Reset dispatch simulation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
