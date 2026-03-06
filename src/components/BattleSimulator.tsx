import React, { useState, useEffect } from 'react';
import { Country, BattleResult, GlobalState } from '../types';
import { simulateBattle } from '../services/geminiService';
import { X, Swords, Shield, TrendingDown, TrendingUp, AlertTriangle, Loader2, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';

import BattleAnimation from './BattleAnimation';

interface BattleSimulatorProps {
  countryA: Country;
  countryB: Country;
  allCountries: Country[];
  globalState: GlobalState;
  onClose: () => void;
  onBattleComplete: (result: BattleResult) => void;
}

const BattleSimulator: React.FC<BattleSimulatorProps> = ({
  countryA,
  countryB,
  allCountries,
  globalState,
  onClose,
  onBattleComplete
}) => {
  const [isSimulating, setIsSimulating] = useState(false);
  const [isPreparing, setIsPreparing] = useState(true);
  const [result, setResult] = useState<BattleResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [supportersA, setSupportersA] = useState<string[]>([]);
  const [supportersB, setSupportersB] = useState<string[]>([]);
  const [strategicVariable, setStrategicVariable] = useState('');
  const [rateLimitCountdown, setRateLimitCountdown] = useState<number | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const runSimulation = async () => {
    setIsPreparing(false);
    setIsSimulating(true);
    setError(null);
    setRateLimitCountdown(null);
    setIsOffline(false);
    try {
      const battleResult = await simulateBattle(countryA, countryB, allCountries, globalState, supportersA, supportersB, strategicVariable);
      setResult(battleResult);
      setIsOffline(!!battleResult.isOffline);
    } catch (err: any) {
      const msg = err.message || String(err);
      if (msg === 'RATE_LIMIT_EXCEEDED' || msg.toLowerCase().includes('quota')) {
        setError('Strategic Intelligence Quota Exceeded');
        setRateLimitCountdown(60);
      } else {
        setError(err.message || 'Battle simulation failed');
      }
    } finally {
      setIsSimulating(false);
    }
  };

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (rateLimitCountdown !== null && rateLimitCountdown > 0) {
      timer = setTimeout(() => setRateLimitCountdown(prev => (prev !== null ? prev - 1 : null)), 1000);
    } else if (rateLimitCountdown === 0) {
      setRateLimitCountdown(null);
      setError(null);
    }
    return () => clearTimeout(timer);
  }, [rateLimitCountdown]);

  const toggleSupporter = (countryId: string, side: 'A' | 'B') => {
    if (side === 'A') {
      setSupportersA(prev => prev.includes(countryId) ? prev.filter(id => id !== countryId) : [...prev, countryId]);
      setSupportersB(prev => prev.filter(id => id !== countryId));
    } else {
      setSupportersB(prev => prev.includes(countryId) ? prev.filter(id => id !== countryId) : [...prev, countryId]);
      setSupportersA(prev => prev.filter(id => id !== countryId));
    }
  };

  const availableAllies = allCountries.filter(c => c.id !== countryA.id && c.id !== countryB.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-[#0a0a0a] border border-white/10 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl shadow-red-500/10"
      >
        {/* Header */}
        <div className="p-6 border-bottom border-white/10 flex items-center justify-between bg-gradient-to-r from-red-950/20 to-blue-950/20">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <Swords className="text-red-500" size={24} />
              <h2 className="text-xl font-black uppercase tracking-widest">Strategic Conflict Simulation</h2>
            </div>
            {isOffline && (
              <div className="flex items-center gap-2 mt-1">
                <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
                <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-amber-500">Offline Predictive Mode</span>
              </div>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full transition-colors">
            <X size={20} className="text-white/50" />
          </button>
        </div>

        {/* Combatants Header */}
        <div className="grid grid-cols-2 gap-px bg-white/10">
          <div className="p-6 bg-[#0a0a0a] flex flex-col items-center text-center">
            <div className="text-4xl mb-2">🚩</div>
            <h3 className="text-2xl font-black text-blue-400 uppercase tracking-tight">{countryA.name}</h3>
            <div className="mt-4 grid grid-cols-3 gap-4 w-full">
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase text-white/30 font-mono">Military</span>
                <span className="text-lg font-bold">{countryA.militaryPower}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase text-white/30 font-mono">Economy</span>
                <span className="text-lg font-bold">{countryA.economicStrength}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase text-white/30 font-mono">Stability</span>
                <span className="text-lg font-bold">{countryA.stability}</span>
              </div>
            </div>
            {supportersA.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1 justify-center">
                {supportersA.map(id => (
                  <span key={id} className="px-2 py-0.5 bg-blue-500/20 border border-blue-500/30 rounded text-[8px] font-bold text-blue-400 uppercase">
                    {allCountries.find(c => c.id === id)?.name}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="p-6 bg-[#0a0a0a] flex flex-col items-center text-center">
            <div className="text-4xl mb-2">🏴</div>
            <h3 className="text-2xl font-black text-red-400 uppercase tracking-tight">{countryB.name}</h3>
            <div className="mt-4 grid grid-cols-3 gap-4 w-full">
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase text-white/30 font-mono">Military</span>
                <span className="text-lg font-bold">{countryB.militaryPower}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase text-white/30 font-mono">Economy</span>
                <span className="text-lg font-bold">{countryB.economicStrength}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase text-white/30 font-mono">Stability</span>
                <span className="text-lg font-bold">{countryB.stability}</span>
              </div>
            </div>
            {supportersB.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1 justify-center">
                {supportersB.map(id => (
                  <span key={id} className="px-2 py-0.5 bg-red-500/20 border border-red-500/30 rounded text-[8px] font-bold text-red-400 uppercase">
                    {allCountries.find(c => c.id === id)?.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 font-mono text-sm leading-relaxed">
          {isPreparing ? (
            <div className="space-y-8">
              <div className="text-center">
                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-white/40 mb-2">Strategic Alignment Phase</h4>
                <p className="text-[10px] text-white/20">Select active supporters and define game-changing variables.</p>
              </div>

              {/* Strategic Variable Input */}
              <div className="p-6 bg-red-500/5 border border-red-500/10 rounded-xl space-y-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={14} className="text-red-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-red-400">Strategic Variable / Game-Changing Event</span>
                </div>
                <textarea 
                  value={strategicVariable}
                  onChange={(e) => setStrategicVariable(e.target.value)}
                  placeholder="e.g., 'Assassination of Iran's Supreme Leader' or 'Cyber-attack on US Power Grid'..."
                  className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-xs font-mono text-white/80 focus:outline-none focus:border-red-500/50 transition-colors min-h-[80px] resize-none"
                />
                <p className="text-[9px] text-white/20 italic">
                  Entering a specific event will force the simulation to calculate its immediate and long-term impact on the conflict's progression.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {availableAllies.map(ally => (
                  <div key={ally.id} className="p-4 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-xl">🏳️</div>
                      <div>
                        <div className="text-xs font-bold uppercase tracking-tight">{ally.name}</div>
                        <div className="text-[8px] text-white/30 uppercase">Mil: {ally.militaryPower} | Eco: {ally.economicStrength}</div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => toggleSupporter(ally.id, 'A')}
                        className={cn(
                          "px-4 py-1.5 rounded text-[9px] font-bold uppercase tracking-widest transition-all",
                          supportersA.includes(ally.id) ? "bg-blue-600 text-white" : "bg-white/5 text-white/30 hover:bg-white/10"
                        )}
                      >
                        Support {countryA.name}
                      </button>
                      <button 
                        onClick={() => toggleSupporter(ally.id, 'B')}
                        className={cn(
                          "px-4 py-1.5 rounded text-[9px] font-bold uppercase tracking-widest transition-all",
                          supportersB.includes(ally.id) ? "bg-red-600 text-white" : "bg-white/5 text-white/30 hover:bg-white/10"
                        )}
                      >
                        Support {countryB.name}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : isSimulating ? (
            <div className="h-[400px] flex flex-col gap-6">
              <BattleAnimation countryA={countryA.name} countryB={countryB.name} />
              <div className="text-center">
                <p className="text-white/60 animate-pulse uppercase tracking-[0.2em] text-[10px] font-black">Processing Strategic Variables...</p>
                <p className="text-[9px] text-white/20 mt-2 font-mono">Calculating alliance interventions & economic fallout</p>
              </div>
            </div>
          ) : error ? (
            <div className="p-8 bg-red-500/10 border border-red-500/20 rounded-xl text-center">
              <AlertTriangle className="mx-auto mb-4 text-red-500" size={32} />
              <h3 className="text-lg font-bold text-red-400 mb-2">{error}</h3>
              
              {rateLimitCountdown !== null ? (
                <div className="space-y-4">
                  <p className="text-white/60 text-xs">
                    The strategic intelligence network is currently overloaded. 
                    Please wait for the uplink to stabilize.
                  </p>
                  <div className="text-4xl font-black text-red-500 font-mono">
                    {rateLimitCountdown}s
                  </div>
                  <p className="text-[10px] text-white/20 uppercase tracking-widest">
                    Automatic retry available after cooldown
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-white/60 mb-6 text-xs">{error}</p>
                  <button 
                    onClick={runSimulation}
                    className="px-6 py-2 bg-red-600 hover:bg-red-500 rounded-lg font-bold uppercase text-xs transition-all"
                  >
                    Retry Intelligence Feed
                  </button>
                </>
              )}
            </div>
          ) : result ? (
            <div className="space-y-8">
              {/* Winner Banner */}
              <div className="flex items-center justify-center gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
                <Trophy className="text-yellow-500" size={24} />
                <div className="text-center">
                  <span className="text-[10px] uppercase text-white/30 block mb-1">Outcome Determined</span>
                  <span className="text-xl font-black uppercase tracking-widest text-white">
                    {result.winner === 'stalemate' ? 'Strategic Stalemate' : `${allCountries.find(c => c.id === result.winner)?.name || result.winner} Victorious`}
                  </span>
                </div>
              </div>

              {/* Narrative */}
              <div className="prose prose-invert max-w-none">
                <div className="text-white/80 whitespace-pre-wrap leading-relaxed">
                  <Markdown>{result.description}</Markdown>
                </div>
              </div>

              {/* Impact Grid */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-widest text-white/40 border-b border-white/5 pb-2">National Impact</h4>
                  {[countryA, countryB].map(country => (
                    <div key={country.id} className="p-4 bg-white/5 rounded-lg border border-white/10">
                      <div className="flex justify-between items-center mb-3">
                        <span className="font-bold text-xs uppercase">{country.name}</span>
                        {result.winner === country.id && <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded uppercase">Winner</span>}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="flex flex-col">
                          <span className="text-[8px] uppercase text-white/30">Mil</span>
                          <span className={cn("text-xs font-bold", (result.militaryImpact[country.id] || 0) < 0 ? "text-red-400" : "text-emerald-400")}>
                            {result.militaryImpact[country.id] || 0 > 0 ? '+' : ''}{result.militaryImpact[country.id] || 0}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[8px] uppercase text-white/30">Eco</span>
                          <span className={cn("text-xs font-bold", (result.economicImpact[country.id] || 0) < 0 ? "text-red-400" : "text-emerald-400")}>
                            {result.economicImpact[country.id] || 0 > 0 ? '+' : ''}{result.economicImpact[country.id] || 0}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[8px] uppercase text-white/30">Stab</span>
                          <span className={cn("text-xs font-bold", (result.stabilityImpact[country.id] || 0) < 0 ? "text-red-400" : "text-emerald-400")}>
                            {result.stabilityImpact[country.id] || 0 > 0 ? '+' : ''}{result.stabilityImpact[country.id] || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-widest text-white/40 border-b border-white/5 pb-2">Global Consequences</h4>
                  <div className="p-4 bg-white/5 rounded-lg border border-white/10 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase text-white/50">DEFCON Shift</span>
                      <div className="flex items-center gap-2">
                        {result.globalImpact.defconChange !== 0 && (
                          result.globalImpact.defconChange < 0 ? <TrendingDown size={14} className="text-red-400" /> : <TrendingUp size={14} className="text-emerald-400" />
                        )}
                        <span className={cn("font-bold", result.globalImpact.defconChange < 0 ? "text-red-400" : "text-emerald-400")}>
                          {result.globalImpact.defconChange > 0 ? '+' : ''}{result.globalImpact.defconChange}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase text-white/50">Global Stability</span>
                      <div className="flex items-center gap-2">
                        {result.globalImpact.stabilityChange !== 0 && (
                          result.globalImpact.stabilityChange < 0 ? <TrendingDown size={14} className="text-red-400" /> : <TrendingUp size={14} className="text-emerald-400" />
                        )}
                        <span className={cn("font-bold", result.globalImpact.stabilityChange < 0 ? "text-red-400" : "text-emerald-400")}>
                          {result.globalImpact.stabilityChange > 0 ? '+' : ''}{result.globalImpact.stabilityChange}%
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-red-500/5 border border-red-500/10 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle size={12} className="text-red-400" />
                      <span className="text-[10px] font-black uppercase text-red-400">Intelligence Warning</span>
                    </div>
                    <p className="text-[10px] text-white/40 italic">
                      This simulation reflects potential real-world escalations based on current military doctrines and geopolitical tensions.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer Actions */}
        {isPreparing ? (
          <div className="p-6 border-t border-white/10 bg-white/5 flex justify-end gap-4">
            <button 
              onClick={onClose}
              className="px-6 py-2 hover:bg-white/5 rounded-lg font-bold uppercase text-xs transition-all text-white/50"
            >
              Cancel
            </button>
            <button 
              onClick={runSimulation}
              className="px-8 py-2 bg-red-600 hover:bg-red-500 rounded-lg font-bold uppercase tracking-widest text-xs transition-all shadow-lg shadow-red-600/20"
            >
              Initiate Simulation
            </button>
          </div>
        ) : !isSimulating && result && (
          <div className="p-6 border-t border-white/10 bg-white/5 flex justify-end gap-4">
            <button 
              onClick={onClose}
              className="px-6 py-2 hover:bg-white/5 rounded-lg font-bold uppercase text-xs transition-all text-white/50"
            >
              Dismiss Report
            </button>
            <button 
              onClick={() => onBattleComplete(result)}
              className="px-8 py-2 bg-red-600 hover:bg-red-500 rounded-lg font-bold uppercase tracking-widest text-xs transition-all shadow-lg shadow-red-600/20"
            >
              Apply Global Consequences
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default BattleSimulator;

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
