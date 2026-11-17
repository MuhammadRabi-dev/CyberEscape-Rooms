import React from 'react';
import { Shield, Info, Users, Cpu } from 'lucide-react';

export const About: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-6 md:p-12 space-y-8">
      
      {/* Header */}
      <div className="cyber-panel p-8 border-[#46E6D4]/40 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-lg bg-[#46E6D4]/10 text-[#46E6D4]">
            <Info className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-mono text-[#46E6D4]">PROJECT DOCUMENTATION</span>
            <h2 className="text-2xl font-black uppercase text-[#D9E1EF]">About Cyber Escape Room</h2>
          </div>
        </div>
        <p className="text-sm text-[#D9E1EF]/80 leading-relaxed">
          Cyber Escape Room is an AICT Semester Project designed to make cybersecurity education engaging, experiential, and locally relevant through a cinematic browser-based simulation.
        </p>
      </div>

      {/* Team Contributions (Section 21) */}
      <div className="cyber-panel p-6 border-[#9CC8FF]/30 space-y-4">
        <h3 className="text-lg font-bold text-[#9CC8FF] flex items-center gap-2">
          <Users className="w-5 h-5" /> Team Roles & Responsibilities
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="bg-[#080B12]/80 p-4 rounded-lg border border-[#9CC8FF]/20">
            <h4 className="font-bold text-[#9CC8FF] mb-1">Member 1 (Project Lead)</h4>
            <p className="text-xs text-[#D9E1EF]/70">Frontend architecture, React UI, visual design, API setup, database integration, repository, and deployment.</p>
          </div>
          <div className="bg-[#080B12]/80 p-4 rounded-lg border border-[#46E6D4]/20">
            <h4 className="font-bold text-[#46E6D4] mb-1">Member 2 (Game Logic)</h4>
            <p className="text-xs text-[#D9E1EF]/70">Caesar cipher & Base64 exercises, hint systems, answer validation, scoring algorithms, and unit tests.</p>
          </div>
          <div className="bg-[#080B12]/80 p-4 rounded-lg border border-[#FF4057]/20">
            <h4 className="font-bold text-[#FF4057] mb-1">Member 3 (Content & UX)</h4>
            <p className="text-xs text-[#D9E1EF]/70">Phishing scenarios, storyline briefing, UI wireframes, documentation, and testing reports.</p>
          </div>
        </div>
      </div>

      {/* Technology Stack & Ethical Standards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        <div className="cyber-panel p-6 border-[#46E6D4]/30 space-y-3">
          <h3 className="text-base font-bold text-[#46E6D4] flex items-center gap-2">
            <Cpu className="w-5 h-5" /> Technology Credits
          </h3>
          <ul className="space-y-2 text-xs text-[#D9E1EF]/80 font-mono">
            <li>• Frontend: React + TypeScript + Vite + Tailwind CSS</li>
            <li>• Backend: Node.js + Express + REST API</li>
            <li>• Database: PostgreSQL / In-Memory Session Store</li>
            <li>• Icons & Visuals: Lucide React & Custom Cyber CSS</li>
          </ul>
        </div>

        <div className="cyber-panel p-6 border-[#FF4057]/30 space-y-3">
          <h3 className="text-base font-bold text-[#FF4057] flex items-center gap-2">
            <Shield className="w-5 h-5" /> Ethical Boundaries (SEC-01..10)
          </h3>
          <ul className="space-y-2 text-xs text-[#D9E1EF]/80">
            <li>✓ Never requests real passwords, OTPs, or financial credentials</li>
            <li>✓ Local X-Ray sample processing (SEC-02)</li>
            <li>✓ Simulated fictional scam scenarios (SEC-03)</li>
            <li>✓ Server-side score validation and integrity</li>
          </ul>
        </div>

      </div>

    </div>
  );
};
