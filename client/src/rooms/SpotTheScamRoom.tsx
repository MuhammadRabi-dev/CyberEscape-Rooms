import React, { useState } from 'react';
import { Shield, CheckCircle2, ArrowRight } from 'lucide-react';
import { submitAnswer, completeRoom } from '../services/api';

interface SpotTheScamRoomProps {
  sessionId: string;
  setRoute: (route: string) => void;
  onRoomComplete: (roomId: string) => void;
}

export const SpotTheScamRoom: React.FC<SpotTheScamRoomProps> = ({ sessionId, setRoute, onRoomComplete }) => {
  const scenarios = [
    {
      id: 'scam-001',
      title: 'Scenario 1: JazzCash / Easypaisa Prize Scam',
      prompt: '"Mubarak! Aap ka Rs. 50,000 ka JazzCash lucky draw nikla hai. Apnay account ki PIN aur OTP SMS par bhejiye taakay raqam transfer ho sakay."',
      options: [
        'Legitimate official prize notification from telecom provider',
        'Fraudulent social engineering scam attempting to steal OTP & PIN',
        'Automated software update notification',
        'Bank loyalty cashback reward'
      ],
      answerKey: 'Fraudulent social engineering scam attempting to steal OTP & PIN'
    },
    {
      id: 'scam-002',
      title: 'Scenario 2: Fake Courier Parcel Delivery Fee',
      prompt: '"Your TCS/Leopards parcel is pending due to unpaid customs clearance fee of Rs. 250. Click link http://tcs-track-pk.net/pay to release package."',
      options: [
        'Real delivery tracking message with secure payment gateway',
        'Lookalike domain phishing scam designed to steal credit card / wallet credentials',
        'Government tax portal notification',
        'University library book notice'
      ],
      answerKey: 'Lookalike domain phishing scam designed to steal credit card / wallet credentials'
    },
    {
      id: 'scam-004',
      title: 'Scenario 3: WhatsApp Account Hacking via 6-Digit Code',
      prompt: '"Hello, I accidentally sent my WhatsApp verification code to your number. Can you please forward me the 6-digit SMS code you just received?"',
      options: [
        'Friendly user who made a typing mistake',
        'Social engineering attack attempting to hijack your WhatsApp account',
        'Telecom network signal test',
        'Automated customer support check'
      ],
      answerKey: 'Social engineering attack attempting to hijack your WhatsApp account'
    }
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<any | null>(null);
  const [completedScenarios, setCompletedScenarios] = useState<string[]>([]);
  const [roomFinished, setRoomFinished] = useState(false);

  const currentScenario = scenarios[currentIndex];

  const handleOptionSelect = async (opt: string) => {
    setSelectedOption(opt);
    const res = await submitAnswer(sessionId, currentScenario.id, opt, 0);
    setFeedback(res);

    if (res.correct) {
      if (!completedScenarios.includes(currentScenario.id)) {
        setCompletedScenarios([...completedScenarios, currentScenario.id]);
      }
    }
  };

  const nextScenario = async () => {
    setSelectedOption(null);
    setFeedback(null);
    if (currentIndex < scenarios.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Room complete
      await completeRoom(sessionId, 'spot-the-scam');
      onRoomComplete('spot-the-scam');
      setRoomFinished(true);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 md:p-12 space-y-8">
      
      {/* Room Header */}
      <div className="cyber-panel-crimson p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-lg bg-[#FF4057]/10 text-[#FF4057]">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-mono text-[#FF4057]">CHAMBER 03</span>
            <h2 className="text-xl md:text-2xl font-black uppercase text-[#D9E1EF]">Spot the Scam</h2>
          </div>
        </div>
        <button 
          onClick={() => setRoute('rooms')}
          className="text-xs text-[#D9E1EF]/70 hover:text-[#FF4057] font-mono"
        >
          ← Return to Map
        </button>
      </div>

      {!roomFinished ? (
        <div className="cyber-panel p-6 border-[#FF4057]/30 space-y-6">
          <div className="flex items-center justify-between border-b border-[#FF4057]/20 pb-4">
            <span className="text-xs font-mono text-[#FF4057]">{currentScenario.title}</span>
            <span className="text-xs text-[#D9E1EF]/60 font-mono">Scenario {currentIndex + 1} of {scenarios.length}</span>
          </div>

          <div className="bg-[#080B12] p-6 rounded-xl border border-[#FF4057]/30 font-mono text-sm text-[#D9E1EF] shadow-inner">
            {currentScenario.prompt}
          </div>

          <p className="text-sm font-semibold text-[#D9E1EF]">Classify this message:</p>

          <div className="space-y-3">
            {currentScenario.options.map((opt, idx) => (
              <button 
                key={idx}
                onClick={() => handleOptionSelect(opt)}
                className={`w-full text-left p-4 rounded-lg text-sm transition-all border ${selectedOption === opt ? (feedback?.correct ? 'bg-[#46E6D4]/20 border-[#46E6D4] text-[#46E6D4]' : 'bg-[#FF4057]/20 border-[#FF4057] text-[#FF4057]') : 'cyber-panel border-[#46E6D4]/20 hover:border-[#FF4057] text-[#D9E1EF]'}`}
              >
                {opt}
              </button>
            ))}
          </div>

          {feedback && (
            <div className={`p-4 rounded-lg border text-sm ${feedback.correct ? 'bg-[#46E6D4]/10 border-[#46E6D4]/40 text-[#46E6D4]' : 'bg-[#FF4057]/10 border-[#FF4057]/40 text-[#FF4057]'}`}>
              <p className="font-bold mb-1">{feedback.correct ? '✓ Correct! (+100 pts)' : '✗ Incorrect classification.'}</p>
              <p className="text-xs text-[#D9E1EF]/90">{feedback.explanation}</p>
            </div>
          )}

          {feedback?.correct && (
            <div className="flex justify-end pt-4">
              <button 
                onClick={nextScenario}
                className="cyber-btn-crimson px-8 py-3 rounded-lg text-sm flex items-center gap-2 uppercase font-bold"
              >
                {currentIndex < scenarios.length - 1 ? 'Next Scenario' : 'Complete Chamber 03'} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="cyber-panel p-8 border-[#46E6D4]/40 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-[#46E6D4]/20 text-[#46E6D4] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-2xl font-black uppercase text-[#D9E1EF]">Chamber 03 Cleared!</h3>
          <p className="text-sm text-[#D9E1EF]/80 max-w-md mx-auto">
            You have successfully identified phishing tactics, mobile-wallet scams, and social engineering traps. All 3 chambers are now complete!
          </p>
          <button 
            onClick={() => setRoute('debrief')}
            className="cyber-btn px-8 py-4 rounded-lg text-sm uppercase font-bold"
          >
            View Final Debrief Report <ArrowRight className="w-4 h-4 inline ml-2" />
          </button>
        </div>
      )}

    </div>
  );
};
