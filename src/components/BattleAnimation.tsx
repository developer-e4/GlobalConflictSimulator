import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';

interface BattleAnimationProps {
  countryA: string;
  countryB: string;
}

const BattleAnimation: React.FC<BattleAnimationProps> = ({ countryA, countryB }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    const particles: any[] = [];
    const missiles: any[] = [];
    const units: any[] = [];

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };

    window.addEventListener('resize', resize);
    resize();

    // Initialize units
    const initUnits = () => {
      // Tanks on both sides
      for (let i = 0; i < 5; i++) {
        units.push({
          x: Math.random() * (canvas.width * 0.3),
          y: Math.random() * canvas.height,
          type: 'tank',
          side: 'A',
          speed: 0.2 + Math.random() * 0.3
        });
        units.push({
          x: canvas.width - Math.random() * (canvas.width * 0.3),
          y: Math.random() * canvas.height,
          type: 'tank',
          side: 'B',
          speed: -0.2 - Math.random() * 0.3
        });
      }
      // Jets
      for (let i = 0; i < 3; i++) {
        units.push({
          x: Math.random() * (canvas.width * 0.2),
          y: Math.random() * canvas.height,
          type: 'jet',
          side: 'A',
          speed: 2 + Math.random() * 2
        });
        units.push({
          x: canvas.width - Math.random() * (canvas.width * 0.2),
          y: Math.random() * canvas.height,
          type: 'jet',
          side: 'B',
          speed: -2 - Math.random() * 2
        });
      }
    };

    initUnits();

    const createExplosion = (x: number, y: number, color: string) => {
      for (let i = 0; i < 10; i++) {
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 4,
          vy: (Math.random() - 0.5) * 4,
          life: 1,
          color
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw Grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
      }
      for (let i = 0; i < canvas.height; i += 40) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
      }

      // Update and Draw Units
      units.forEach(unit => {
        unit.x += unit.speed;
        
        // Boundaries
        if (unit.side === 'A' && unit.x > canvas.width * 0.4) unit.speed *= -1;
        if (unit.side === 'A' && unit.x < 0) unit.speed *= -1;
        if (unit.side === 'B' && unit.x < canvas.width * 0.6) unit.speed *= -1;
        if (unit.side === 'B' && unit.x > canvas.width) unit.speed *= -1;

        ctx.fillStyle = unit.side === 'A' ? '#3b82f6' : '#ef4444';
        ctx.font = unit.type === 'jet' ? '14px serif' : '12px serif';
        ctx.fillText(unit.type === 'jet' ? '✈️' : '🚜', unit.x, unit.y);

        // Randomly fire
        if (Math.random() < 0.01) {
          missiles.push({
            x: unit.x,
            y: unit.y,
            targetX: unit.side === 'A' ? canvas.width * 0.7 + Math.random() * (canvas.width * 0.3) : Math.random() * (canvas.width * 0.3),
            targetY: Math.random() * canvas.height,
            progress: 0,
            side: unit.side,
            type: Math.random() > 0.8 ? 'ballistic' : 'missile'
          });
        }
      });

      // Update and Draw Missiles
      for (let i = missiles.length - 1; i >= 0; i--) {
        const m = missiles[i];
        m.progress += m.type === 'ballistic' ? 0.005 : 0.02;

        const currentX = m.x + (m.targetX - m.x) * m.progress;
        const currentY = m.y + (m.targetY - m.y) * m.progress - (m.type === 'ballistic' ? Math.sin(m.progress * Math.PI) * 100 : 0);

        ctx.strokeStyle = m.side === 'A' ? 'rgba(59, 130, 246, 0.6)' : 'rgba(239, 68, 68, 0.6)';
        ctx.lineWidth = m.type === 'ballistic' ? 2 : 1;
        ctx.setLineDash(m.type === 'ballistic' ? [5, 5] : []);
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.quadraticCurveTo(
          (m.x + m.targetX) / 2, 
          (m.y + m.targetY) / 2 - (m.type === 'ballistic' ? 200 : 20), 
          currentX, 
          currentY
        );
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = m.side === 'A' ? '#60a5fa' : '#f87171';
        ctx.beginPath();
        ctx.arc(currentX, currentY, m.type === 'ballistic' ? 3 : 2, 0, Math.PI * 2);
        ctx.fill();

        if (m.progress >= 1) {
          createExplosion(m.targetX, m.targetY, m.side === 'A' ? '#3b82f6' : '#ef4444');
          missiles.splice(i, 1);
        }
      }

      // Update and Draw Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 2, 2);
        ctx.globalAlpha = 1;
      }

      // Side Labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`SECTOR: ${countryA.toUpperCase()}`, 20, 20);
      ctx.fillText(`SECTOR: ${countryB.toUpperCase()}`, canvas.width - 150, 20);

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [countryA, countryB]);

  return (
    <div className="relative w-full h-full bg-black/40 rounded-xl border border-white/5 overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full" />
      
      {/* Overlay Technical Text */}
      <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
        <div className="flex justify-between">
          <div className="space-y-1">
            <div className="text-[8px] text-blue-400 font-mono animate-pulse">SIGNAL: ACTIVE</div>
            <div className="text-[8px] text-white/20 font-mono">LAT: 34.0522 N</div>
            <div className="text-[8px] text-white/20 font-mono">LNG: 118.2437 W</div>
          </div>
          <div className="text-right space-y-1">
            <div className="text-[8px] text-red-400 font-mono animate-pulse">SIGNAL: ACTIVE</div>
            <div className="text-[8px] text-white/20 font-mono">LAT: 35.6762 N</div>
            <div className="text-[8px] text-white/20 font-mono">LNG: 139.6503 E</div>
          </div>
        </div>
        
        <div className="flex justify-center">
          <div className="px-3 py-1 bg-red-500/10 border border-red-500/20 rounded text-[10px] font-black text-red-500 uppercase tracking-[0.3em] animate-pulse">
            Conflict in Progress
          </div>
        </div>

        <div className="flex justify-between items-end">
          <div className="text-[8px] text-white/10 font-mono max-w-[150px]">
            {`>> INITIALIZING COMBAT PROTOCOL\n>> DEPLOYING GROUND UNITS\n>> AIR SUPERIORITY ESTABLISHED`}
          </div>
          <div className="text-[8px] text-white/10 font-mono text-right">
            {`SYSTEM_TIME: ${new Date().toLocaleTimeString()}\nENCRYPTION: AES-256\nSTATUS: SIMULATING`}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BattleAnimation;
