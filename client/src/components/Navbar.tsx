import React, { useState } from 'react';
import { Shield, Volume2, VolumeX, Award, Home, Map, BookOpen, Info } from 'lucide-react';

interface NavbarProps {
  currentRoute: string;
  setRoute: (route: string) => void;
  score: number;
  completedCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, setRoute, score, completedCount }) => {
  const [muted, setMuted] = useState(false);

  return (
    <header className={`sticky top-0 z-50 transition-colors duration-300 ${
      currentRoute === 'landing'
        ? 'absolute inset-x-0 top-0 bg-transparent border-0'
        : 'bg-[#080B12]/90 border-b border-[#46E6D4]/20 backdrop-blur-md'
    }`}>
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        
        {/* Brand Logo */}
        <div 
          onClick={() => setRoute('landing')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#46E6D4] to-[#101827] flex items-center justify-center border border-[#46E6D4]/50 group-hover:scale-105 transition-transform">
            <Shield className="w-6 h-6 text-[#080B12]" />
          </div>
          <div>
            <h1 className="font-bold tracking-wider text-[#D9E1EF] text-sm md:text-base">CYBER ESCAPE ROOM</h1>
            <p className="text-[10px] text-[#46E6D4] tracking-widest uppercase">AICT Project v1.0</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          <button 
            onClick={() => setRoute('landing')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${currentRoute === 'landing' ? 'bg-[#46E6D4]/15 text-[#46E6D4] border border-[#46E6D4]/30' : 'text-[#D9E1EF]/70 hover:text-[#D9E1EF] hover:bg-white/5'}`}
          >
            <Home className="w-4 h-4" /> Home
          </button>
          <button 
            onClick={() => setRoute('briefing')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${currentRoute === 'briefing' ? 'bg-[#46E6D4]/15 text-[#46E6D4] border border-[#46E6D4]/30' : 'text-[#D9E1EF]/70 hover:text-[#D9E1EF] hover:bg-white/5'}`}
          >
            <BookOpen className="w-4 h-4" /> Briefing
          </button>
          <button 
            onClick={() => setRoute('rooms')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${currentRoute.startsWith('rooms') ? 'bg-[#46E6D4]/15 text-[#46E6D4] border border-[#46E6D4]/30' : 'text-[#D9E1EF]/70 hover:text-[#D9E1EF] hover:bg-white/5'}`}
          >
            <Map className="w-4 h-4" /> Rooms ({completedCount}/3)
          </button>
          <button 
            onClick={() => setRoute('debrief')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${currentRoute === 'debrief' ? 'bg-[#46E6D4]/15 text-[#46E6D4] border border-[#46E6D4]/30' : 'text-[#D9E1EF]/70 hover:text-[#D9E1EF] hover:bg-white/5'}`}
          >
            <Award className="w-4 h-4" /> Debrief
          </button>
          <button 
            onClick={() => setRoute('about')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${currentRoute === 'about' ? 'bg-[#46E6D4]/15 text-[#46E6D4] border border-[#46E6D4]/30' : 'text-[#D9E1EF]/70 hover:text-[#D9E1EF] hover:bg-white/5'}`}
          >
            <Info className="w-4 h-4" /> About
          </button>
        </nav>

        {/* Score & Audio Toggle */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => setRoute('host')}
            className="px-3 py-2 border border-[#FF4057]/60 bg-[#FF4057]/10 text-[#FF4057] rounded-md text-xs font-bold tracking-wider hover:bg-[#FF4057]/20 transition-colors"
          >
            HOST ARENA
          </button>

          <div className="cyber-panel px-3 py-1 flex items-center gap-2 border-[#46E6D4]/40">
            <Award className="w-4 h-4 text-[#46E6D4]" />
            <span className="text-xs font-mono text-[#D9E1EF]">SCORE: <strong className="text-[#46E6D4]">{score}</strong></span>
          </div>

          <button 
            onClick={() => setMuted(!muted)}
            className="p-2 rounded-lg cyber-panel hover:border-[#46E6D4] transition-colors text-[#D9E1EF]"
            title={muted ? "Unmute Audio" : "Mute Audio"}
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#FF4057]" /> : <Volume2 className="w-4 h-4 text-[#46E6D4]" />}
          </button>
        </div>

      </div>
    </header>
  );
};
