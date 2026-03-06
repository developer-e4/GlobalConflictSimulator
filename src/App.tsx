/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, useCallback } from 'react';
import { Country, SimulationEvent, GlobalState, BattleResult } from './types';
import { initializeWorldState, simulateTurn } from './services/geminiService';
import WorldMap from './components/WorldMap';
import Dashboard from './components/Dashboard';
import EventLog from './components/EventLog';
import CountryPanel from './components/CountryPanel';
import WarEffects from './components/WarEffects';
import BattleSimulator from './components/BattleSimulator';
import { Loader2, Play, FastForward, RotateCcw, MessageSquare, Globe, Clock, AlertCircle, Swords } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [globalState, setGlobalState] = useState<GlobalState | null>(null);
  const [events, setEvents] = useState<SimulationEvent[]>([]);
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [userAction, setUserAction] = useState('');
  const [lastBackgroundSync, setLastBackgroundSync] = useState<Date>(new Date());
  const [playerCountryId, setPlayerCountryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [rateLimitCountdown, setRateLimitCountdown] = useState<number | null>(null);
  const [battleCountryIds, setBattleCountryIds] = useState<string[]>([]);
  const [showBattleSimulator, setShowBattleSimulator] = useState(false);

  const init = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setRateLimitCountdown(null);
    setIsOffline(false);
    try {
      const result = await initializeWorldState();
      setCountries(result.countries);
      setGlobalState(result.globalState);
      setEvents(result.initialEvents || []);
      setIsOffline(!!result.isOffline);
      setLastBackgroundSync(new Date());
      setPlayerCountryId(null);
    } catch (err: any) {
      console.error("Initialization failed:", err);
      const msg = err.message || String(err);
      if (msg === 'RATE_LIMIT_EXCEEDED' || msg.toLowerCase().includes('quota')) {
        setError("Global Intelligence Quota Exceeded");
        setRateLimitCountdown(60);
      } else {
        setError("Failed to initialize global intel. Please check your connection.");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (rateLimitCountdown !== null && rateLimitCountdown > 0) {
      timer = setTimeout(() => setRateLimitCountdown(prev => (prev !== null ? prev - 1 : null)), 1000);
    } else if (rateLimitCountdown === 0) {
      setRateLimitCountdown(null);
      setError(null);
      if (!globalState) init();
    }
    return () => clearTimeout(timer);
  }, [rateLimitCountdown, globalState, init]);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (!globalState || isLoading || error) return;

    // Hourly background intelligence service
    const hourlySync = setInterval(async () => {
      console.log("Running hourly background intelligence sync...");
      try {
        const { updatedCountries, updatedGlobalState, events: newEvents } = await simulateTurn(
          countries, 
          globalState, 
          "Background Intelligence Update: Scan for latest real-world conflict developments and update simulation state accordingly."
        );
        setCountries(updatedCountries);
        setGlobalState(updatedGlobalState);
        setEvents(prev => [...prev, ...newEvents]);
        setLastBackgroundSync(new Date());
      } catch (err) {
        console.error("Background sync failed:", err);
      }
    }, 3600000); // 1 hour

    return () => clearInterval(hourlySync);
  }, [countries, globalState, isLoading, error]);

  const handleNextTurn = async () => {
    if (!globalState || isSimulating) return;
    
    setIsSimulating(true);
    try {
      const playerCountry = countries.find(c => c.id === playerCountryId);
      const contextPrompt = playerCountry 
        ? `Acting as ${playerCountry.name}. ${userAction}`
        : userAction;

      const { updatedCountries, updatedGlobalState, events: newEvents } = await simulateTurn(countries, globalState, contextPrompt);
      setCountries(updatedCountries);
      setGlobalState(updatedGlobalState);
      setEvents(prev => [...prev, ...newEvents]);
      setUserAction('');
    } catch (err: any) {
      console.error("Simulation turn failed:", err);
      const msg = err.message || String(err);
      if (msg === 'RATE_LIMIT_EXCEEDED' || msg.toLowerCase().includes('quota')) {
        setError("Global Intelligence Quota Exceeded");
        setRateLimitCountdown(60);
      }
    } finally {
      setIsSimulating(false);
    }
  };

  const handleAllianceAction = async (targetId: string, type: 'propose' | 'break' | 'claim') => {
    if (type === 'claim') {
      setPlayerCountryId(targetId);
      return;
    }

    if (!playerCountryId || isSimulating) return;

    const playerCountry = countries.find(c => c.id === playerCountryId);
    const targetCountry = countries.find(c => c.id === targetId);
    if (!playerCountry || !targetCountry) return;

    setIsSimulating(true);
    const actionPrompt = type === 'propose' 
      ? `DIPLOMATIC ACTION: ${playerCountry.name} proposes a formal alliance with ${targetCountry.name}.`
      : `DIPLOMATIC ACTION: ${playerCountry.name} is unilaterally dissolving its alliance with ${targetCountry.name}.`;

    try {
      const { updatedCountries, updatedGlobalState, events: newEvents } = await simulateTurn(countries, globalState!, actionPrompt);
      setCountries(updatedCountries);
      setGlobalState(updatedGlobalState);
      setEvents(prev => [...prev, ...newEvents]);
    } catch (err: any) {
      console.error("Alliance action failed:", err);
      const msg = err.message || String(err);
      if (msg === 'RATE_LIMIT_EXCEEDED' || msg.toLowerCase().includes('quota')) {
        setError("Global Intelligence Quota Exceeded");
        setRateLimitCountdown(60);
      }
    } finally {
      setIsSimulating(false);
    }
  };

  const handleBattleSelect = (id: string) => {
    console.log("Selecting for battle:", id);
    setBattleCountryIds(prev => {
      if (prev.includes(id)) {
        console.log("Deselecting:", id);
        return prev.filter(cid => cid !== id);
      }
      if (prev.length >= 2) {
        console.log("Replacing combatant with:", id);
        return [prev[1], id];
      }
      console.log("Adding combatant:", id);
      return [...prev, id];
    });
  };

  const handleBattleComplete = (result: BattleResult) => {
    setCountries(prev => prev.map(c => {
      const milImpact = result.militaryImpact[c.id] || 0;
      const ecoImpact = result.economicImpact[c.id] || 0;
      const stabImpact = result.stabilityImpact[c.id] || 0;
      
      if (milImpact !== 0 || ecoImpact !== 0 || stabImpact !== 0) {
        return {
          ...c,
          militaryPower: Math.max(0, Math.min(100, c.militaryPower + milImpact)),
          economicStrength: Math.max(0, Math.min(100, c.economicStrength + ecoImpact)),
          stability: Math.max(0, Math.min(100, c.stability + stabImpact)),
          isAtWar: true,
          conflictIntensity: Math.min(100, (c.conflictIntensity || 0) + 20)
        };
      }
      return c;
    }));

    if (globalState) {
      setGlobalState({
        ...globalState,
        defcon: Math.max(1, Math.min(5, globalState.defcon + result.globalImpact.defconChange)),
        globalStability: Math.max(0, Math.min(100, globalState.globalStability + result.globalImpact.stabilityChange))
      });
    }

    setEvents(prev => [...prev, ...result.events]);
    setShowBattleSimulator(false);
    setBattleCountryIds([]);
  };

  const selectedCountry = countries.find(c => c.id === selectedCountryId) || null;

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#050505] text-white">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
        <h1 className="text-xl font-black uppercase tracking-[0.2em] animate-pulse">Initializing Global Intel...</h1>
        <p className="text-xs text-white/30 mt-2 font-mono">Establishing secure connection to geopolitical nodes</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#050505] text-white p-8 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mb-6" />
        <h1 className="text-2xl font-black uppercase tracking-widest mb-4">System Critical Error</h1>
        <p className="text-white/60 max-w-md mb-8 font-mono text-sm">{error}</p>
        
        {rateLimitCountdown !== null ? (
          <div className="space-y-6">
            <p className="text-white/40 text-xs italic max-w-sm mx-auto">
              The global intelligence network is currently experiencing high latency due to excessive strategic requests. 
              Automatic reconnection will be attempted shortly.
            </p>
            <div className="text-6xl font-black text-red-500 font-mono">
              {rateLimitCountdown}s
            </div>
            <div className="w-48 h-1 bg-white/5 rounded-full mx-auto overflow-hidden">
              <motion.div 
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: 60, ease: "linear" }}
                className="h-full bg-red-500"
              />
            </div>
          </div>
        ) : (
          <button 
            onClick={init}
            className="px-8 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-bold uppercase tracking-widest text-xs transition-all flex items-center gap-2"
          >
            <RotateCcw size={16} />
            Re-establish Connection
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      {isOffline && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 flex items-center justify-center gap-2">
          <AlertCircle size={14} className="text-amber-500" />
          <p className="text-[10px] text-amber-500 font-bold uppercase tracking-widest">
            Intelligence Uplink Offline: Operating on local predictive models. Real-world data sync is temporarily disabled.
          </p>
        </div>
      )}
      <div className="h-screen w-screen flex flex-col bg-[#050505] text-white overflow-hidden p-4">
      {/* Header */}
      <header className="flex items-center justify-between mb-6 px-2">
        <div className="flex items-center gap-4">
          <div className="p-2 bg-blue-600 rounded-lg">
            <Play size={24} className="fill-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tighter italic leading-none">Global Conflict Simulator</h1>
            <p className="text-[10px] text-white/40 font-mono uppercase tracking-widest mt-1">Strategic Command Interface v2.6.0</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={init}
            className="p-2 rounded-lg border border-white/10 hover:bg-white/5 transition-colors text-white/50 hover:text-white"
            title="Reset Simulation"
          >
            <RotateCcw size={20} />
          </button>
          <div className="h-8 w-[1px] bg-white/10 mx-2" />
          <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-lg border border-white/10">
            {isOffline ? (
              <>
                <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-amber-500">Offline Mode</span>
              </>
            ) : (
              <>
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-500">System Online</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <Globe size={14} className="text-blue-400 animate-spin-slow" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-blue-400">Real-World Grounding Active</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-lg border border-white/10">
            <Clock size={14} className="text-white/30" />
            <span className="text-[9px] font-mono uppercase text-white/40">
              Last Intel Sync: {lastBackgroundSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 grid grid-cols-12 gap-6 min-h-0 relative">
        <WarEffects />
        {/* Left Column: Map & Dashboard */}
        <div className="col-span-8 flex flex-col gap-6 min-h-0">
          {globalState && <Dashboard state={globalState} />}
          <div className="flex-1 min-h-0">
            <WorldMap 
              countries={countries} 
              selectedCountryId={selectedCountryId} 
              onSelectCountry={setSelectedCountryId} 
              battleCountryIds={battleCountryIds}
            />
          </div>

          {/* Battle Selection Indicator */}
          {battleCountryIds.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Swords size={16} className="text-red-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-red-400">Combatants Selected:</span>
                <div className="flex gap-2">
                  {battleCountryIds.map(id => (
                    <span key={id} className="px-2 py-0.5 bg-red-500/20 border border-red-500/30 rounded text-[10px] font-mono font-bold text-red-400">
                      {countries.find(c => c.id === id)?.name || id}
                    </span>
                  ))}
                </div>
              </div>
              <button 
                onClick={() => setBattleCountryIds([])}
                className="text-[9px] uppercase font-bold text-white/30 hover:text-white transition-colors"
              >
                Clear All
              </button>
            </div>
          )}
          
          {/* Action Input */}
          <div className="bg-[#0a0a0a] rounded-xl border border-white/10 p-4 flex items-center gap-4">
            <div className="flex-1 relative">
              <MessageSquare size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
              <input 
                type="text" 
                value={userAction}
                onChange={(e) => setUserAction(e.target.value)}
                placeholder="Enter strategic directive or diplomatic message..."
                className="w-full bg-white/5 border border-white/10 rounded-lg py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-blue-500/50 transition-colors"
                onKeyDown={(e) => e.key === 'Enter' && handleNextTurn()}
              />
            </div>
            <button 
              onClick={handleNextTurn}
              disabled={isSimulating}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:opacity-50 rounded-lg font-bold uppercase tracking-widest text-xs transition-all"
            >
              {isSimulating ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <FastForward size={16} />
                  Execute Turn
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Intel & Country Details */}
        <div className="col-span-4 flex flex-col gap-6 min-h-0">
          <div className="flex-1 min-h-0">
            <CountryPanel 
              country={selectedCountry} 
              playerCountryId={playerCountryId}
              onAllianceAction={handleAllianceAction}
              onBattleSelect={handleBattleSelect}
              isBattleSelected={battleCountryIds.includes(selectedCountryId || '')}
              battleCount={battleCountryIds.length}
            />
          </div>
          <div className="h-1/3 min-h-0">
            <EventLog events={events} />
          </div>
        </div>
      </main>

      {/* Battle Trigger */}
      <AnimatePresence>
        {battleCountryIds.length === 2 && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40"
          >
            <button 
              onClick={() => setShowBattleSimulator(true)}
              className="px-8 py-4 bg-red-600 hover:bg-red-500 text-white rounded-full font-black uppercase tracking-[0.3em] shadow-2xl shadow-red-600/40 flex items-center gap-4 border-2 border-white/20"
            >
              <Swords size={20} />
              Initiate Strategic Conflict
              <Swords size={20} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Battle Simulator Modal */}
      <AnimatePresence>
        {showBattleSimulator && battleCountryIds.length === 2 && (
          <BattleSimulator 
            countryA={countries.find(c => c.id === battleCountryIds[0])!}
            countryB={countries.find(c => c.id === battleCountryIds[1])!}
            allCountries={countries}
            globalState={globalState!}
            onClose={() => setShowBattleSimulator(false)}
            onBattleComplete={handleBattleComplete}
          />
        )}
      </AnimatePresence>

      {/* Footer Info */}
      <footer className="mt-4 flex items-center justify-between px-2 text-[9px] font-mono text-white/20 uppercase tracking-[0.2em]">
        <div>Geopolitical Data Source: Gemini AI Intelligence Core</div>
        <div className="flex items-center gap-4">
          <span>Encryption: AES-256-GCM</span>
          <span>Protocol: STRATCOM-X</span>
        </div>
      </footer>
    </div>
    </>
  );
}
