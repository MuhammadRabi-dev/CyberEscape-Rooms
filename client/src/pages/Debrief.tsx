import { requestArenaCertificate } from '../services/arenaApi';
import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, RefreshCcw, Download } from 'lucide-react';
import { getReport } from '../services/api';
import confetti from 'canvas-confetti';

interface DebriefProps {
  sessionId: string;
  username: string;
  mode: string;
  startedAt: string;
  completedAt?: string;
  stoppedAt?: string;
  score: number;
  completedRooms: string[];
  setRoute: (route: string) => void;
  resetGame: () => void;
}

export const Debrief: React.FC<DebriefProps> = ({ sessionId, score, completedRooms, resetGame,
  username, mode, startedAt, completedAt, stoppedAt }) => {
  const [report, setReport] = useState<any | null>(null);

  const [certificateError, setCertificateError] = useState('');

  const missionComplete = ['x-ray', 'code-breaker', 'spot-the-scam']
    .every(room => completedRooms.includes(room));

  const certificateEligible = missionComplete && Boolean(completedAt);

  const exportCertificate = async () => {
    if (!certificateEligible || !completedAt) return;

    try {
      setCertificateError('');
      const { downloadCertificate } =
        await import('../services/certificate');

      if (mode === 'multiplayer') {
        const verified =
          await requestArenaCertificate(sessionId);

        downloadCertificate({
          ...verified,
          certificateId: verified.id
        });
      } else {
        downloadCertificate({
          sessionId,
          username,
          mode,
          score,
          startedAt,
          completedAt,
          completedRooms
        });
      }
    } catch (error) {
      setCertificateError(
        error instanceof Error
          ? error.message
          : 'Certificate generation failed.'
      );
    }
  };
  const finalTime = completedAt || stoppedAt;

  const duration = finalTime
    ? Math.max(0, Math.floor(
        (Date.parse(finalTime) - Date.parse(startedAt)) / 1000
      ))
    : null;

  const timeLabel = duration !== null
    ? String(Math.floor(duration / 60)).padStart(2, '0') +
      ':' + String(duration % 60).padStart(2, '0')
    : 'IN PROGRESS';

  useEffect(() => {
    if (mode !== 'multiplayer') {
      getReport(sessionId).then(setReport).catch(() => {});
    }
  }, [sessionId, mode]);

  useEffect(() => {
    if (!missionComplete) return;
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  }, [sessionId, missionComplete]);

  return (
    <div className="max-w-4xl mx-auto p-6 md:p-12 space-y-8">
      
      {/* Header */}
      <div className="cyber-panel p-8 border-[#46E6D4]/50 relative overflow-hidden text-center space-y-4">
        <div className="absolute top-0 right-0 w-48 h-48 bg-[#46E6D4]/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="w-16 h-16 rounded-2xl bg-[#46E6D4]/20 text-[#46E6D4] flex items-center justify-center mx-auto border border-[#46E6D4]/40">
          <Award className="w-8 h-8" />
        </div>

        <span className="text-xs font-mono text-[#46E6D4]">MISSION DEBRIEF REPORT</span>
        <h2 className="text-3xl font-black uppercase text-[#D9E1EF]">{missionComplete ? 'Mission Accomplished' : 'Mission Progress'}</h2>
        <p className="text-xl font-bold text-[#D9E1EF]">{username}</p>
        <p className="text-sm font-mono text-[#9CC8FF]">
          {mode === 'multiplayer' ? 'BLACKSITE ARENA' : 'SOLO OPERATIVE'}
          {' // '} {timeLabel}
        </p>

        <div className="flex justify-center gap-6 pt-2">
          <div className="cyber-panel px-6 py-3 border-[#46E6D4]/30">
            <p className="text-xs text-[#D9E1EF]/60 font-mono">TOTAL SCORE</p>
            <p className="text-2xl font-bold text-[#46E6D4]">{score}</p>
          </div>
          <div className="cyber-panel px-6 py-3 border-[#46E6D4]/30">
            <p className="text-xs text-[#D9E1EF]/60 font-mono">CHAMBERS CLEARED</p>
            <p className="text-2xl font-bold text-[#9CC8FF]">{completedRooms.length} / 3</p>
          </div>
        </div>
      </div>

      {/* Summary & Concepts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        <div className="cyber-panel p-6 border-[#46E6D4]/30 space-y-4">
          <h3 className="text-lg font-bold text-[#46E6D4]">Concepts Practiced</h3>
          <ul className="space-y-2 text-sm text-[#D9E1EF]/80">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#46E6D4]" /> Digital Footprint & Password Hygiene
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#46E6D4]" /> Caesar Ciphers & Base64 Encoding
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#46E6D4]" /> Phishing & Social Engineering Detection
            </li>
          </ul>
        </div>

        <div className="cyber-panel p-6 border-[#46E6D4]/30 space-y-4">
          <h3 className="text-lg font-bold text-[#9CC8FF]">Operational Recommendations</h3>
          <p className="text-sm text-[#D9E1EF]/80 leading-relaxed">
            {report?.recommendation || 'Maintain rigorous cyber hygiene, use unique multi-factor authentication, and verify sender identities before interacting with unverified links.'}
          </p>
        </div>

      </div>

      {certificateError && (
        <p role="alert" className="text-sm text-red-400">
          {certificateError}
        </p>
      )}

      {certificateEligible && (
        <div className="cyber-panel p-6 text-center"
          style={{ borderColor: '#D4B978' }}>
          <Award size={40} color="#D4B978"
            style={{ margin: '0 auto 12px' }} />
          <h3 style={{ color: '#D4B978',
            fontSize: '20px', fontWeight: 800 }}>
            CERTIFICATE UNLOCKED
          </h3>
          <p className="text-sm text-[#D9E1EF]/70 mt-2">
            Your personalized mission achievement record is ready.
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
        <button 
          onClick={resetGame} disabled={mode === 'multiplayer'}
          className="cyber-panel px-6 py-3 rounded-lg text-sm font-semibold flex items-center gap-2 hover:border-[#46E6D4] text-[#D9E1EF]"
        >
          <RefreshCcw className="w-4 h-4 text-[#46E6D4]" /> Replay Mission
        </button>

        <button 
          disabled={!certificateEligible}
          onClick={exportCertificate}
          className="cyber-btn px-8 py-3 rounded-lg text-sm font-bold flex items-center gap-2 uppercase"
        >
          <Download className="w-4 h-4" /> {certificateEligible
            ? 'DOWNLOAD CERTIFICATE'
            : 'COMPLETE ALL CHAMBERS'}
        </button>
      </div>

    </div>
  );
};
