import React from 'react';
import { SimulationEvent } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Info, ShieldAlert, Zap, Globe } from 'lucide-react';
import { cn } from '../lib/utils';

interface EventLogProps {
  events: SimulationEvent[];
}

const EventLog: React.FC<EventLogProps> = ({ events }) => {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'border-red-500/50 bg-red-500/5 text-red-400';
      case 'high': return 'border-orange-500/50 bg-orange-500/5 text-orange-400';
      case 'medium': return 'border-yellow-500/50 bg-yellow-500/5 text-yellow-400';
      default: return 'border-blue-500/50 bg-blue-500/5 text-blue-400';
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'military': return <ShieldAlert size={14} />;
      case 'cyber': return <Zap size={14} />;
      case 'economic': return <AlertTriangle size={14} />;
      default: return <Info size={14} />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0a0a] rounded-xl border border-white/10 overflow-hidden">
      <div className="p-4 border-b border-white/10 bg-white/5 flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-widest text-white/70">Intelligence Feed</h3>
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-[10px] text-emerald-500 font-mono uppercase">Encrypted</span>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        <AnimatePresence initial={false}>
          {events.slice().reverse().map((event) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className={cn(
                "p-3 rounded-lg border text-xs leading-relaxed",
                getSeverityColor(event.severity)
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2 font-bold uppercase tracking-tight">
                  {getIcon(event.type)}
                  {event.title}
                </div>
                <span className="text-[9px] opacity-50 font-mono">
                  {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
              <p className="opacity-80">{event.description}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {(event.impactedCountries || []).map(c => (
                  <span key={c} className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-mono uppercase">
                    {c}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {events.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-white/20 text-center p-8">
            <Globe size={48} className="mb-4 opacity-10" />
            <p className="text-xs italic">Awaiting initial intelligence reports...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default EventLog;
