import React from 'react';
import { Country } from '../types';
import { Shield, TrendingUp, Users, Zap, AlertCircle, Handshake, HeartCrack, Crown, Swords } from 'lucide-react';
import { cn } from '../lib/utils';

interface CountryPanelProps {
  country: Country | null;
  playerCountryId: string | null;
  onAllianceAction: (targetId: string, type: 'propose' | 'break' | 'claim') => void;
  onBattleSelect: (countryId: string) => void;
  isBattleSelected: boolean;
  battleCount: number;
}

const CountryPanel: React.FC<CountryPanelProps> = ({ 
  country, 
  playerCountryId, 
  onAllianceAction,
  onBattleSelect,
  isBattleSelected,
  battleCount
}) => {
  if (!country) {
    return (
      <div className="h-full bg-[#0a0a0a] rounded-xl border border-white/10 flex flex-col items-center justify-center p-8 text-center">
        <AlertCircle size={48} className="text-white/10 mb-4" />
        <h3 className="text-white/50 font-bold uppercase tracking-widest text-sm">No Intel Selected</h3>
        <p className="text-xs text-white/30 mt-2">Select a nation on the map to view strategic data.</p>
      </div>
    );
  }

  const isPlayerCountry = playerCountryId === country.id;
  const canProposeAlliance = playerCountryId && !isPlayerCountry && !(country.alliances || []).includes(playerCountryId);
  const canBreakAlliance = playerCountryId && !isPlayerCountry && (country.alliances || []).includes(playerCountryId);

  const StatBar = ({ label, value, icon: Icon, color }: { label: string, value: number, icon: any, color: string }) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-white/50">
        <div className="flex items-center gap-1.5">
          <Icon size={12} className={color} />
          {label}
        </div>
        <span className="font-mono">{value}%</span>
      </div>
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
        <div 
          className={cn("h-full transition-all duration-1000", color.replace('text-', 'bg-'))}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );

  return (
    <div className="h-full bg-[#0a0a0a] rounded-xl border border-white/10 flex flex-col overflow-hidden">
      <div className="p-6 bg-gradient-to-b from-white/5 to-transparent border-b border-white/10">
        <div className="flex items-center justify-between mb-4">
          <div className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 text-[10px] font-mono font-bold uppercase tracking-tighter">
            {country.id}
          </div>
          {country.nuclearCapable && (
            <div className="flex items-center gap-1 text-yellow-500 text-[10px] font-bold uppercase tracking-tighter">
              <Zap size={12} />
              Nuclear Capable
            </div>
          )}
        </div>
        <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic">{country.name}</h2>
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-2 h-2 rounded-full",
              country.isAtWar ? "bg-red-500 animate-pulse" : "bg-emerald-500"
            )} />
            <span className={cn(
              "text-[10px] font-bold uppercase tracking-widest",
              country.isAtWar ? "text-red-500" : "text-emerald-500"
            )}>
              {country.isAtWar ? `State of War (Intensity: ${country.conflictIntensity || 50}%)` : "Peaceful"}
            </span>
          </div>
          {isPlayerCountry && (
            <div className="flex items-center gap-1 text-emerald-400 text-[9px] font-mono font-bold uppercase tracking-widest bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              <Crown size={10} />
              Player Nation
            </div>
          )}
        </div>

        {/* Alliance Actions */}
        <div className="mt-6 flex gap-2">
          {!playerCountryId && (
            <button 
              onClick={() => onAllianceAction(country.id, 'claim')}
              className="flex-1 flex items-center justify-center gap-2 py-2 bg-emerald-600 hover:bg-emerald-500 rounded text-[10px] font-bold uppercase tracking-widest transition-colors"
            >
              <Crown size={14} />
              Claim Leadership
            </button>
          )}
          {canProposeAlliance && (
            <button 
              onClick={() => onAllianceAction(country.id, 'propose')}
              className="flex-1 flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-500 rounded text-[10px] font-bold uppercase tracking-widest transition-colors"
            >
              <Handshake size={14} />
              Propose Alliance
            </button>
          )}
          {canBreakAlliance && (
            <button 
              onClick={() => onAllianceAction(country.id, 'break')}
              className="flex-1 flex items-center justify-center gap-2 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-400 rounded text-[10px] font-bold uppercase tracking-widest transition-colors"
            >
              <HeartCrack size={14} />
              Dissolve Alliance
            </button>
          )}
          <button 
            onClick={() => onBattleSelect(country.id)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2 rounded text-[10px] font-bold uppercase tracking-widest transition-all",
              isBattleSelected 
                ? "bg-red-600 text-white shadow-lg shadow-red-600/20" 
                : "bg-white/5 hover:bg-white/10 border border-white/10 text-white/70"
            )}
          >
            <Swords size={14} />
            {isBattleSelected ? "Selected for Battle" : `Select for Battle (${battleCount}/2)`}
          </button>
        </div>
      </div>

      <div className="flex-1 p-6 space-y-6 overflow-y-auto custom-scrollbar">
        <div className="grid grid-cols-1 gap-4">
          <StatBar label="Military Power" value={country.militaryPower} icon={Shield} color="text-red-500" />
          <StatBar label="Economic Strength" value={country.economicStrength} icon={TrendingUp} color="text-blue-500" />
          <StatBar label="Social Stability" value={country.stability} icon={Users} color="text-emerald-500" />
        </div>

        <div className="space-y-4">
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/30 border-b border-white/5 pb-2">Strategic Alliances</h4>
          <div className="flex flex-wrap gap-2">
            {(country.alliances || []).length > 0 ? (country.alliances || []).map(a => (
              <span key={a} className="px-2 py-1 rounded border border-white/10 bg-white/5 text-[10px] text-white/70 font-mono uppercase">
                {a}
              </span>
            )) : <span className="text-[10px] italic text-white/20">Non-aligned</span>}
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/30 border-b border-white/5 pb-2">Resource Reserves</h4>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded bg-white/5 border border-white/10">
              <div className="text-[9px] uppercase text-white/40 mb-1">Oil</div>
              <div className="text-xs font-mono font-bold text-white">{country.resources.oil}%</div>
            </div>
            <div className="p-2 rounded bg-white/5 border border-white/10">
              <div className="text-[9px] uppercase text-white/40 mb-1">Tech</div>
              <div className="text-xs font-mono font-bold text-white">{country.resources.tech}%</div>
            </div>
            <div className="p-2 rounded bg-white/5 border border-white/10">
              <div className="text-[9px] uppercase text-white/40 mb-1">Food</div>
              <div className="text-xs font-mono font-bold text-white">{country.resources.food}%</div>
            </div>
          </div>
        </div>

        {(country.enemies || []).length > 0 && (
          <div className="space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-red-500/50 border-b border-red-500/10 pb-2">Hostile Entities</h4>
            <div className="flex flex-wrap gap-2">
              {(country.enemies || []).map(e => (
                <span key={e} className="px-2 py-1 rounded border border-red-500/20 bg-red-500/5 text-[10px] text-red-400 font-mono uppercase">
                  {e}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CountryPanel;
