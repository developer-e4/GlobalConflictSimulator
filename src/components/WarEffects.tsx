import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface Missile {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface Explosion {
  id: string;
  x: number;
  y: number;
}

const WarEffects: React.FC = () => {
  const [missiles, setMissiles] = useState<Missile[]>([]);
  const [explosions, setExplosions] = useState<Explosion[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        const id = Math.random().toString(36).substr(2, 9);
        const startX = Math.random() * 100;
        const startY = Math.random() * 100;
        const endX = startX + (Math.random() - 0.5) * 40;
        const endY = startY + (Math.random() - 0.5) * 40;

        setMissiles(prev => [...prev, { id, startX, startY, endX, endY }]);
        
        setTimeout(() => {
          setMissiles(prev => prev.filter(m => m.id !== id));
          // Trigger explosion at end point
          const expId = Math.random().toString(36).substr(2, 9);
          setExplosions(prev => [...prev, { id: expId, x: endX, y: endY }]);
          setTimeout(() => {
            setExplosions(prev => prev.filter(e => e.id !== expId));
          }, 1000);
        }, 2000);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      <AnimatePresence>
        {missiles.map(m => (
          <motion.div
            key={m.id}
            initial={{ left: `${m.startX}%`, top: `${m.startY}%`, opacity: 0, scale: 0 }}
            animate={{ left: `${m.endX}%`, top: `${m.endY}%`, opacity: [0, 1, 1, 0], scale: [0, 1, 1, 0.5] }}
            transition={{ duration: 2, ease: "linear" }}
            className="absolute w-1 h-1 bg-orange-500 rounded-full shadow-[0_0_10px_#f97316]"
          >
            <div className="absolute top-1/2 right-full w-12 h-[1px] bg-gradient-to-r from-transparent to-orange-500 origin-right -translate-y-1/2" />
          </motion.div>
        ))}
        {explosions.map(e => (
          <motion.div
            key={e.id}
            initial={{ left: `${e.x}%`, top: `${e.y}%`, scale: 0, opacity: 1 }}
            animate={{ scale: [0, 2, 0], opacity: [1, 0.8, 0] }}
            transition={{ duration: 1 }}
            className="absolute w-4 h-4 -ml-2 -mt-2"
          >
            <div className="w-full h-full bg-red-600 rounded-full blur-sm animate-pulse" />
            <div className="absolute inset-0 bg-orange-400 rounded-full blur-md scale-150 opacity-50" />
          </motion.div>
        ))}
      </AnimatePresence>
      
      {/* Ambient Fire/Smoke at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-red-900/20 to-transparent opacity-30" />
    </div>
  );
};

export default WarEffects;
