import React from 'react';
import { GlobalState } from '../types';
import { cn } from '../lib/utils';
import { Shield, Activity, Globe, Zap } from 'lucide-react';

interface DashboardProps {
  state: GlobalState;
}

const Dashboard: React.FC<DashboardProps> = ({ state }) => {
  const getDefconColor = (level: number) => {
    switch (level) {
      case 1: return 'text-red-600 border-red-600 bg-red-600/10';
      case 2: return 'text-orange-600 border-orange-600 bg-orange-600/10';
      case 3: return 'text-yellow-600 border-yellow-600 bg-yellow-600/10';
      case 4: return 'text-green-600 border-green-600 bg-green-600/10';
      default: return 'text-blue-600 border-blue-600 bg-blue-600/10';
    }
  };

  return (
    <div className="grid grid-cols-4 gap-4 mb-6">
      <div className={cn(
        "flex flex-col p-4 rounded-xl border transition-all duration-500",
        getDefconColor(state.defcon)
      )}>
        <div className="flex items-center justify-between mb-2">
          <Shield size={16} />
          <span className="text-[10px] font-bold uppercase tracking-widest">Defcon Level</span>
        </div>
        <div className="text-4xl font-black font-mono">0{state.defcon}</div>
      </div>

      <div className="flex flex-col p-4 rounded-xl border border-white/10 bg-white/5 text-white">
        <div className="flex items-center justify-between mb-2">
          <Activity size={16} className="text-emerald-500" />
          <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Global Stability</span>
        </div>
        <div className="text-4xl font-black font-mono">{state.globalStability}%</div>
      </div>

      <div className="flex flex-col p-4 rounded-xl border border-white/10 bg-white/5 text-white">
        <div className="flex items-center justify-between mb-2">
          <Globe size={16} className="text-blue-500" />
          <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Active Conflicts</span>
        </div>
        <div className="text-4xl font-black font-mono">{state.activeConflicts}</div>
      </div>

      <div className="flex flex-col p-4 rounded-xl border border-white/10 bg-white/5 text-white">
        <div className="flex items-center justify-between mb-2">
          <Zap size={16} className="text-yellow-500" />
          <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Simulation Turn</span>
        </div>
        <div className="text-4xl font-black font-mono">{state.turn}</div>
      </div>
    </div>
  );
};

export default Dashboard;
