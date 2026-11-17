import React, { useState } from 'react';
import { Terminal, ArrowRight, HelpCircle } from 'lucide-react';
import { submitAnswer, completeRoom } from '../services/api';

interface CodeBreakerRoomProps {
  sessionId: string;
  setRoute: (route: string) => void;
  onRoomComplete: (roomId: string) => void;
}

export const CodeBreakerRoom: React.FC<CodeBreakerRoomProps> = ({ sessionId, setRoute, onRoomComplete }) => {
  const [activePuzzle, setActivePuzzle] = useState<'caesar' | 'base64'>('caesar');
  const [caesarAnswer, setCaesarAnswer] = useState('');
  const [base64Answer, setBase64Answer] = useState('');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHintText, setShowHintText] = useState(false);
  const [feedback, setFeedback] = useState<any | null>(null);
  const [caesarCompleted, setCaesarCompleted] = useState(false);
  const [base64Completed, setBase64Completed] = useState(false);

  const handleCaesarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await submitAnswer(sessionId, 'code-001', caesarAnswer, hintsUsed);
    setFeedback(res);
    if (res.correct) {
      setCaesarCompleted(true);
    }
  };

  const handleBase64Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await submitAnswer(sessionId, 'code-002', base64Answer, hintsUsed);
    setFeedback(res);
    if (res.correct) {
      setBase64Completed(true);
      await completeRoom(sessionId, 'code-breaker');
      onRoomComplete('code-breaker');
    }
  };

  const getHint = () => {
    if (hintsUsed < 3) {
      setHintsUsed(hintsUsed + 1);
      setShowHintText(true);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 md:p-12 space-y-8">
      
      {/* Room Header */}
      <div className="cyber-panel p-6 border-[#9CC8FF]/40 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-lg bg-[#9CC8FF]/10 text-[#9CC8FF]">
            <Terminal className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-mono text-[#9CC8FF]">CHAMBER 02</span>
            <h2 className="text-xl md:text-2xl font-black uppercase text-[#D9E1EF]">Code Breaker</h2>
          </div>
        </div>
        <button 
          onClick={() => setRoute('rooms')}
          className="text-xs text-[#D9E1EF]/70 hover:text-[#9CC8FF] font-mono"
        >
          ← Return to Map
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-[#9CC8FF]/20 pb-4">
        <button 
          onClick={() => { setActivePuzzle('caesar'); setFeedback(null); }}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${activePuzzle === 'caesar' ? 'bg-[#9CC8FF] text-[#080B12]' : 'cyber-panel text-[#D9E1EF]'}`}
        >
          Puzzle 1: Caesar Cipher {caesarCompleted && '✓'}
        </button>
        <button 
          onClick={() => { setActivePuzzle('base64'); setFeedback(null); }}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${activePuzzle === 'base64' ? 'bg-[#9CC8FF] text-[#080B12]' : 'cyber-panel text-[#D9E1EF]'}`}
        >
          Puzzle 2: Base64 & Encryption {base64Completed && '✓'}
        </button>
      </div>

      {/* Caesar Puzzle */}
      {activePuzzle === 'caesar' && (
        <div className="cyber-panel p-6 border-[#9CC8FF]/30 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[#D9E1EF]">Caesar Cipher Decryption</h3>
            <button 
              onClick={getHint}
              className="text-xs text-[#9CC8FF] flex items-center gap-1 cyber-panel px-3 py-1.5 hover:border-[#9CC8FF]"
            >
              <HelpCircle className="w-3.5 h-3.5" /> Hint ({hintsUsed}/3)
            </button>
          </div>

          <p className="text-sm text-[#D9E1EF]/80">
            Intercepted message: <strong className="font-mono text-[#9CC8FF] bg-[#080B12] px-2 py-1 rounded">KHOOR</strong>
          </p>
          <p className="text-xs text-[#D9E1EF]/70">
            Rule: Decrypt using a backward shift of 3 letters (ROT-3). Example: H shifted forward by 3 is K.
          </p>

          {showHintText && (
            <div className="bg-[#9CC8FF]/10 border border-[#9CC8FF]/30 p-3 rounded-lg text-xs text-[#9CC8FF]">
              Hint {hintsUsed}: Shift each letter backward in the alphabet by 3 positions (K → H, H → E...).
            </div>
          )}

          <form onSubmit={handleCaesarSubmit} className="space-y-4">
            <input 
              type="text"
              value={caesarAnswer}
              onChange={(e) => setCaesarAnswer(e.target.value)}
              placeholder="Enter decrypted word..."
              className="w-full bg-[#080B12] border border-[#9CC8FF]/30 rounded-lg p-3 text-sm font-mono text-[#D9E1EF] focus:border-[#9CC8FF] outline-none"
            />
            <button 
              type="submit"
              className="px-6 py-3 rounded-lg text-sm bg-[#9CC8FF] text-[#080B12] font-bold uppercase tracking-wider hover:bg-[#8ab5ee] transition-all shadow-lg shadow-[#9CC8FF]/20"
            >
              Submit Answer
            </button>
          </form>

          {feedback && activePuzzle === 'caesar' && (
            <div className={`p-4 rounded-lg border text-sm ${feedback.correct ? 'bg-[#46E6D4]/10 border-[#46E6D4]/40 text-[#46E6D4]' : 'bg-[#FF4057]/10 border-[#FF4057]/40 text-[#FF4057]'}`}>
              <p className="font-bold mb-1">{feedback.correct ? '✓ Correct! Proceed to Puzzle 2.' : '✗ Incorrect. Try again.'}</p>
              <p className="text-xs text-[#D9E1EF]/90">{feedback.explanation}</p>
            </div>
          )}

          {caesarCompleted && (
            <div className="flex justify-end pt-4">
              <button 
                onClick={() => setActivePuzzle('base64')}
                className="px-6 py-3 rounded-lg text-sm bg-[#9CC8FF] text-[#080B12] font-bold uppercase flex items-center gap-2"
              >
                Proceed to Puzzle 2 <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Base64 Puzzle */}
      {activePuzzle === 'base64' && (
        <div className="cyber-panel p-6 border-[#9CC8FF]/30 space-y-6">
          <h3 className="text-lg font-bold text-[#D9E1EF]">Base64 Encoding vs Encryption</h3>
          <p className="text-sm text-[#D9E1EF]/80">
            The string <strong className="font-mono text-[#9CC8FF] bg-[#080B12] px-2 py-1 rounded">Q3liZXJTZWN1cmV=</strong> is transmitted over an unencrypted channel. Is Base64 considered encryption?
          </p>

          <form onSubmit={handleBase64Submit} className="space-y-4">
            <div className="space-y-3">
              {[
                'Yes, it scrambles data so nobody can read it without a secret key',
                'No, Base64 is encoding/representation format, easily decoded without any secret key'
              ].map((opt, idx) => (
                <label key={idx} className="flex items-center gap-3 cyber-panel p-3 rounded-lg border border-[#9CC8FF]/20 cursor-pointer hover:border-[#9CC8FF]">
                  <input 
                    type="radio" 
                    name="base64Choice" 
                    value={opt}
                    onChange={(e) => setBase64Answer(e.target.value)}
                    className="accent-[#9CC8FF]"
                  />
                  <span className="text-sm text-[#D9E1EF]">{opt}</span>
                </label>
              ))}
            </div>

            <button 
              type="submit"
              className="px-6 py-3 rounded-lg text-sm bg-[#9CC8FF] text-[#080B12] font-bold uppercase tracking-wider hover:bg-[#8ab5ee] transition-all shadow-lg shadow-[#9CC8FF]/20"
            >
              Verify Base64 Answer
            </button>
          </form>

          {feedback && activePuzzle === 'base64' && (
            <div className={`p-4 rounded-lg border text-sm ${feedback.correct ? 'bg-[#46E6D4]/10 border-[#46E6D4]/40 text-[#46E6D4]' : 'bg-[#FF4057]/10 border-[#FF4057]/40 text-[#FF4057]'}`}>
              <p className="font-bold mb-1">{feedback.correct ? '✓ Chamber 02 Cleared Successfully!' : '✗ Incorrect choice.'}</p>
              <p className="text-xs text-[#D9E1EF]/90">{feedback.explanation}</p>
            </div>
          )}

          {base64Completed && (
            <div className="flex justify-end pt-4">
              <button 
                onClick={() => setRoute('rooms')}
                className="cyber-btn px-8 py-3 rounded-lg text-sm flex items-center gap-2 uppercase font-bold"
              >
                Return to Room Map <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
