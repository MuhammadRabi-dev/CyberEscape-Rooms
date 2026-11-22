import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Shield, 

  Play, 


  ArrowRight, 
  X, 
  Fingerprint, 
  Crosshair, 
  Radio, 
  Activity, 
} from 'lucide-react';
import { CyberMentor } from '../components/mentor';
import { MENTOR_CONFIGS } from '../components/mentor/mentorConfig';
import './Landing.css';


interface LandingProps {
  setRoute: (route: string) => void;
  completedRooms: string[];
  onStartMission: () => void;
}

interface ParticleNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  isCrimson?: boolean;
}

export const Landing: React.FC<LandingProps> = ({ setRoute, completedRooms, onStartMission }) => {
  const completedCount = completedRooms.length;
  const coreIntegrity = [17, 44, 72, 100][Math.min(completedCount, 3)];
  const facilitySecured = completedCount === 3;
  const [showTrailer, setShowTrailer] = useState(false);

  const [activeNodeHover, setActiveNodeHover] = useState<string | null>(null);
  const [isPixelOpen, setIsPixelOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Interactive Particle Network (Canvas) - Optimized for Chromebook 60fps & Battery
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationFrameId: number;
    let isTabVisible = true;

    // Track mouse with damping
    const mouse = { x: -1000, y: -1000 };
    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let width = 0;
    let height = 0;
    let particles: ParticleNode[] = [];

    const initCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);

      // Node count tuned for lightweight Chromebook performance (45 nodes)
      const count = width < 768 ? 45 : 100;
      particles = [];
      for (let i = 0; i < count; i++) {
        const isCrimson = i % 14 === 0;
        const isIce = i % 3 === 0;
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          radius: Math.random() * 1.8 + 1.6,
          color: isCrimson ? '#ff4057' : (isIce ? '#9cc8ff' : '#46e6d4'),
          isCrimson
        });
      }
    };

    initCanvas();
    window.addEventListener('resize', initCanvas, { passive: true });

    // Draw frame
    const render = () => {
      if (!ctx || !isTabVisible) {
        if (!prefersReducedMotion) {
          animationFrameId = requestAnimationFrame(render);
        }
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // Particle physics & interaction
      const maxDist = 165;
      const mouseDistThreshold = 135;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;

          // Boundary bounce
          if (p.x <= 0 || p.x >= width) p.vx *= -1;
          if (p.y <= 0 || p.y >= height) p.vy *= -1;

          // Subtle mouse repulsion
          const dxMouse = p.x - mouse.x;
          const dyMouse = p.y - mouse.y;
          const distMouse = Math.sqrt(dxMouse * dxMouse + dyMouse * dyMouse);
          if (distMouse < mouseDistThreshold && distMouse > 0) {
            const force = (1 - distMouse / mouseDistThreshold) * 0.75;
            p.x += (dxMouse / distMouse) * force * 2;
            p.y += (dyMouse / distMouse) * force * 2;

            // Draw interactive tracer line from mouse to node
            ctx.beginPath();
            ctx.moveTo(mouse.x, mouse.y);
            ctx.lineTo(p.x, p.y);
            ctx.strokeStyle = `rgba(70, 230, 212, ${(1 - distMouse / mouseDistThreshold) * 0.28})`;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
        }

        // Connect nearby nodes
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.45;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = p.isCrimson || p2.isCrimson
              ? `rgba(255, 64, 87, ${alpha * 1.3})`
              : `rgba(70, 230, 212, ${alpha})`;
            ctx.lineWidth = 1.0;
            ctx.stroke();
          }
        }

        // Draw node dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 16;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('resize', initCanvas);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleStartMission = useCallback(() => {
    onStartMission();
  }, [onStartMission]);

  const handleOpenRooms = useCallback(() => {
    setRoute('rooms');
  }, [setRoute]);



  return (
    <div className={`facility-stage-${Math.min(completedCount, 3)} landing-experience relative isolate min-h-[calc(100vh-4rem)] flex flex-col justify-between p-4 sm:p-6 md:p-12 max-w-7xl mx-auto overflow-hidden`}>
      
      {/* 1. Cyber corridor background video & atmospheric overlays */}
      <div
        className="landing-video-bg"
        aria-hidden="true"
      />

      <div className="landing-vignette" aria-hidden="true" />
      <div className="landing-scanlines" aria-hidden="true" />
      <div className="landing-global-scanbeam" aria-hidden="true" />
      <div className="ambient-flare-cyan" aria-hidden="true" />
      <div className="ambient-flare-crimson" aria-hidden="true" />

      {/* 2. Interactive Network of glowing dots & moving lines */}
      <canvas ref={canvasRef} className="cyber-network-canvas" aria-hidden="true" />

      {/* Minimal BLACKSITE identification */}
      <div className="blacksite-top-identity">
        <span className="blacksite-status-dot" />
        <span>BLACKSITE / SECTOR 07</span>
        <span className="blacksite-top-state">
            {[
              'SYSTEM COMPROMISED',
              'RECOVERY INITIATED',
              'CORE STABILIZING',
              'FACILITY SECURED'
            ][Math.min(completedCount, 3)]}
          </span>
      </div>

            {/* Main Hero & Holographic Mission Control Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto z-10 w-full">
        
        {/* Left Column: Cinematic Typography & Access Control CTA */}
        <div className="lg:col-span-7 space-y-6 reveal-item">
          
          {/* Clearance Badge & Mentor Signal */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#101827]/80 border border-[#46E6D4]/40 text-xs font-mono text-[#46E6D4] backdrop-blur-md">
              <Activity className="w-3.5 h-3.5 text-[#46E6D4] animate-pulse" />
              <span>RESTRICTED FACILITY // SECTOR 07 LOCKDOWN</span>
            </div>

            <button 
              onClick={() => setIsPixelOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#46E6D4]/10 border border-[#46E6D4]/40 text-xs font-mono text-[#46E6D4] hover:bg-[#46E6D4]/20 hover:border-[#46E6D4] transition-all cursor-pointer backdrop-blur-md group"
              aria-label="Connect with PIXEL Cyber Mentor"
              title="Click to engage PIXEL cyber mentor"
            >
              <span className="w-2 h-2 rounded-full bg-[#46E6D4] animate-ping" />
              <span>MENTOR: PIXEL [READY]</span>
            </button>
          </div>

          {/* Cinematic Headline with Subtle Glitch Effect */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight text-[#D9E1EF] uppercase leading-[1.05]">
            THE SYSTEM IS{' '}
            <span 
              className="glitch-text-wrapper text-transparent bg-clip-text bg-gradient-to-r from-[#46E6D4] via-[#9CC8FF] to-[#46E6D4]" 
              data-text="FAILING."
            >
              FAILING.
            </span>
          </h1>

          {/* Atmosphere narrative */}
          <p className="text-base sm:text-lg text-[#D9E1EF]/85 max-w-xl leading-relaxed font-normal">
            A catastrophic breach has compromised the facility's security grid. Analyze the telemetry, 
            crack encrypted cryptographic payloads, and neutralize deceptive attack vectors before 
            the core collapses.
          </p>

          {/* Minimal mission metadata */}
          <div className="blacksite-metadata" aria-label="Mission information">
            <span><strong>03</strong> CHAMBERS</span>
            <span><strong>15–20</strong> MINUTES</span>
            <span><strong>04</strong> CLEARANCE</span>
          </div>

          {/* Minimal mission actions */}
          <div className="blacksite-actions">
            <button
              type="button"
              onClick={handleStartMission}
              className="blacksite-start"
            >
              <span>ENTER BLACKSITE</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowTrailer(true)}
              className="blacksite-dossier"
            >
              VIEW DOSSIER
            </button>
          </div>

        </div>

        {/* Right Column: 3. Holographic Mission Control Interface */}
        <div className="lg:col-span-5 reveal-item">
          <div className="mission-control-console">
            
            {/* Console Header */}
            <div className="console-header-bar">
              <div className="console-title-badge">
                <Crosshair className="w-4 h-4 text-[#46E6D4]" />
                <span>MISSION CONTROL // TOPOLOGY</span>
              </div>
              <div className="console-status-indicator">
                <span className="w-2 h-2 rounded-full bg-[#FF4057] animate-pulse" />
                <span>3 NODES ISOLATED</span>
              </div>
            </div>

            {/* BLACKSITE Reactor Network */}
            <div className="blacksite-reactor-network" aria-label="Mission network">

              <svg className="reactor-connections" viewBox="0 0 600 500" preserveAspectRatio="none" aria-hidden="true">
                <path d="M300 245 L125 120" />
                <path d="M300 245 L475 120" />
                <path d="M300 245 L300 410" />
                <circle cx="300" cy="245" r="96" className="reactor-orbit" />
                <circle cx="300" cy="245" r="75" className="reactor-orbit-inner" />
              </svg>

              <div className={`reactor-core ${facilitySecured ? 'core-secured' : ''}`} aria-label={`Core integrity ${coreIntegrity} percent`}>
                <div className="core-integrity-readout">
                  <strong>{coreIntegrity}%</strong>
                  <span>{facilitySecured ? 'SECURED' : 'INTEGRITY'}</span>
                </div>
                <div className="reactor-core-ring" />
                <div className="reactor-core-center" />
                <span>CORE</span>
              </div>

              {[
                { id: 'node-1', roomId: 'x-ray', number: '01', name: 'X-RAY', position: 'top-left', tone: 'cyan' },
                { id: 'node-2', roomId: 'code-breaker', number: '02', name: 'CIPHER', position: 'top-right', tone: 'ice' },
                { id: 'node-3', roomId: 'spot-the-scam', number: '03', name: 'PHISHING', position: 'bottom-center', tone: 'crimson' }
              ].map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={handleOpenRooms}
                  onMouseEnter={() => setActiveNodeHover(node.id)}
                  onMouseLeave={() => setActiveNodeHover(null)}
                  className={`reactor-terminal ${node.position} tone-${node.tone} ${activeNodeHover === node.id ? 'is-active' : ''} ${completedRooms.includes(node.roomId) ? 'mission-recovered' : ''}`}
                  aria-label={`Access mission ${node.number}: ${node.name}`}
                >
                  <span className="terminal-circle">
                    <span className="terminal-number">{node.number}</span>
                  </span>
                  <span className="terminal-label">{node.name}</span>
                  {completedRooms.includes(node.roomId) && (
                    <span className="terminal-recovered-label">RECOVERED</span>
                  )}
                </button>
              ))}

              <div className="reactor-network-caption" aria-hidden="true">
                THREE SIGNALS · ONE SYSTEM
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Bottom Subtle Telemetry Footnote */}
      <div className="z-10 mt-8 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-[11px] font-mono text-[#8c9eb4] gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#46E6D4]" />
          <span>CYBERESCAPE AIR-GAPPED SIMULATION ENGINE // v1.0</span>
        </div>
        <div className="flex items-center gap-4 text-[10px]">
          <span>GUEST MODE: ACTIVE</span>
          <span className="text-[#46E6D4]">ENCRYPTION: AES-GCM-256</span>
        </div>
      </div>

      {/* Classified Trailer / Mission Briefing Modal */}
      {showTrailer && (
        <div 
          className="trailer-modal-backdrop"
          onClick={() => setShowTrailer(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Classified Intelligence Dossier"
        >
          <div 
            className="trailer-modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Corner HUD reticles */}
            <div className="modal-corner-accent modal-corner-tl" />
            <div className="modal-corner-accent modal-corner-tr" />
            <div className="modal-corner-accent modal-corner-bl" />
            <div className="modal-corner-accent modal-corner-br" />

            <button 
              onClick={() => setShowTrailer(false)}
              className="absolute top-4 right-4 p-1.5 rounded-md text-[#D9E1EF]/70 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close Dossier"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-3 font-mono text-xs text-[#46E6D4] tracking-widest uppercase">
              <Radio className="w-4 h-4 text-[#46E6D4]" />
              <span>CLASSIFIED TRANSMISSION // LEVEL-4 EYES ONLY</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-[#D9E1EF] uppercase tracking-tight mb-4 flex items-center gap-2">
              <Play className="w-5 h-5 fill-[#46E6D4] text-[#46E6D4]" /> Cyber Escape Room — Operational Briefing
            </h2>

            <div className="aspect-video bg-[#070b14] rounded-lg border border-[#46E6D4]/30 overflow-hidden relative flex flex-col items-center justify-center p-6 text-center shadow-2xl">
              <div className="w-16 h-16 rounded-full bg-[#46E6D4]/15 border border-[#46E6D4]/40 flex items-center justify-center mb-4 text-[#46E6D4] shadow-[0_0_25px_rgba(70,230,212,0.3)]">
                <Shield className="w-8 h-8" />
              </div>
              <p className="text-sm text-[#D9E1EF]/90 max-w-md mb-6 leading-relaxed font-normal">
                "Welcome operative. The facility's digital vault has suffered a multi-vector intrusion. 
                Investigate three compromised security nodes, neutralize threats, and preserve network integrity."
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button 
                  onClick={() => { setShowTrailer(false); onStartMission(); }}
                  className="cyber-btn px-6 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                >
                  <Fingerprint className="w-4 h-4" /> Authenticate & Begin
                </button>
                <button 
                  onClick={() => setShowTrailer(false)}
                  className="px-4 py-2.5 rounded-lg text-xs font-mono text-[#D9E1EF]/80 hover:text-white bg-white/5 border border-white/15"
                >
                  Close Dossier
                </button>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#46E6D4]/15 flex items-center justify-between text-[11px] font-mono text-[#8c9eb4]">
              <span>PROTOCOL: ESCAPE_SEQUENCE_ALPHA</span>
              <span className="text-[#46E6D4]">STATUS: STANDBY</span>
            </div>
          </div>
        </div>
      )}

      {/* Animated 2.5D Cyber Mentor Companion: PIXEL */}
      <CyberMentor
        mentorId="pixel"
        isOpen={isPixelOpen}
        onOpenChange={setIsPixelOpen}
        customConfig={{
          lines: {
            ...MENTOR_CONFIGS.pixel.lines,
            welcome: [
              'Operative, BLACKSITE is compromised. Three chambers await recovery.',
              'First chamber recovered. The reactor is responding. Keep going.',
              'Two chambers secured. One final breach remains.',
              'Excellent work, operative. BLACKSITE is secured.'
            ][Math.min(completedCount, 3)]
          }
        }}
      />

    </div>
  );
};
