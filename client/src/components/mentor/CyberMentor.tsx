import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Volume2, 
  VolumeX, 
  Play, 
  Square, 
  Minimize2, 
  X, 
  Terminal, 
  MessageSquare,
  Sparkles
} from 'lucide-react';
import { MENTOR_CONFIGS } from './mentorConfig';
import { PixelAvatarPlaceholder } from './PixelAvatarPlaceholder';
import { useMentorVoice } from './useMentorVoice';
import { usePixelAudio } from './usePixelAudio';
import type { CyberMentorProps, MentorConfig } from './types';
import './CyberMentor.css';

export const CyberMentor: React.FC<CyberMentorProps> = ({
  mentorId = 'pixel',
  className = '',
  isOpen: controlledIsOpen,
  onOpenChange,
  customConfig,
  allowMinimize = true,
}) => {
  const baseConfig = MENTOR_CONFIGS[mentorId] || MENTOR_CONFIGS.pixel;
  const config: MentorConfig = { ...baseConfig, ...customConfig };

  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isDialogueOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;

  const [isMinimized, setIsMinimized] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isGlitching, setIsGlitching] = useState(false);
  const [isBouncing, setIsBouncing] = useState(false);
  const [activeTopicId, setActiveTopicId] = useState<string>('welcome');
  const [displayedText, setDisplayedText] = useState(config.lines.welcome);
  const [currentPrompt, setCurrentPrompt] = useState<string | null>('Status briefing');
  const [revealedLength, setRevealedLength] = useState(config.lines.welcome.length);

  // Web Speech API Voice Hook
  const pixelAudio = usePixelAudio();
  const standardVoice = useMentorVoice({
    voiceSettings: config.voice,
    defaultMuted: false
  });

  const { isSpeaking, isMuted, isAvailable, speak, stop, toggleMute } =
    config.id === 'pixel' ? pixelAudio : standardVoice;

  // 2.5D Tilt State & Refs
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltFrameRef = useRef<HTMLDivElement | null>(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });

  const currentTilt = useRef({ x: 0, y: 0, eyeX: 0, eyeY: 0 });
  const targetTilt = useRef({ x: 0, y: 0, eyeX: 0, eyeY: 0 });
  const animFrameId = useRef<number | null>(null);
  const prefersReducedMotionRef = useRef(false);

  const toggleDialogue = useCallback((openState?: boolean) => {
    const nextState = openState !== undefined ? openState : !isDialogueOpen;
    if (controlledIsOpen === undefined) {
      setInternalIsOpen(nextState);
    }
    onOpenChange?.(nextState);

    // Stop speaking if closing panel
    if (!nextState) {
      stop();
    } else {
      // Subtle cyber glitch on open
      setIsGlitching(true);
      setTimeout(() => setIsGlitching(false), 220);
    }
  }, [controlledIsOpen, isDialogueOpen, onOpenChange, stop]);

  // Handle reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    prefersReducedMotionRef.current = mediaQuery.matches;

    const handler = (e: MediaQueryListEvent) => {
      prefersReducedMotionRef.current = e.matches;
      if (e.matches && tiltFrameRef.current) {
        tiltFrameRef.current.style.transform = 'none';
        setEyeOffset({ x: 0, y: 0 });
      }
    };

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Stop speech on unmount
  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  // Periodic subtle cyber glitch
  useEffect(() => {
    if (prefersReducedMotionRef.current) return;

    const triggerGlitch = () => {
      setIsGlitching(true);
      setTimeout(() => setIsGlitching(false), 220);
    };

    const interval = setInterval(() => {
      if (Math.random() > 0.35) {
        triggerGlitch();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  // Smooth 2.5D Cursor-Responsive Parallax Tilt
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (prefersReducedMotionRef.current || isMinimized) return;

      const stage = stageRef.current;
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const dx = (e.clientX - centerX) / (window.innerWidth * 0.5);
      const dy = (e.clientY - centerY) / (window.innerHeight * 0.5);

      const clampedX = Math.max(-1, Math.min(1, dx));
      const clampedY = Math.max(-1, Math.min(1, dy));

      targetTilt.current = {
        x: -clampedY * 12,
        y: clampedX * 14,
        eyeX: clampedX * 5,
        eyeY: clampedY * 3.5
      };
    };

    const handleMouseLeave = () => {
      targetTilt.current = { x: 0, y: 0, eyeX: 0, eyeY: 0 };
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);

    const lerp = (start: number, end: number, factor: number) => start + (end - start) * factor;

    const updateTilt = () => {
      if (!prefersReducedMotionRef.current && tiltFrameRef.current && !isMinimized) {
        currentTilt.current.x = lerp(currentTilt.current.x, targetTilt.current.x, 0.12);
        currentTilt.current.y = lerp(currentTilt.current.y, targetTilt.current.y, 0.12);
        currentTilt.current.eyeX = lerp(currentTilt.current.eyeX, targetTilt.current.eyeX, 0.14);
        currentTilt.current.eyeY = lerp(currentTilt.current.eyeY, targetTilt.current.eyeY, 0.14);

        tiltFrameRef.current.style.transform = `rotateX(${currentTilt.current.x.toFixed(2)}deg) rotateY(${currentTilt.current.y.toFixed(2)}deg)`;
        setEyeOffset({
          x: Math.round(currentTilt.current.eyeX * 10) / 10,
          y: Math.round(currentTilt.current.eyeY * 10) / 10
        });
      }

      animFrameId.current = requestAnimationFrame(updateTilt);
    };

    animFrameId.current = requestAnimationFrame(updateTilt);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [isMinimized]);

  // Animated typewriter text reveal for subtitles and lines
  useEffect(() => {
    if (prefersReducedMotionRef.current) {
      setRevealedLength(displayedText.length);
      return;
    }

    setRevealedLength(0);
    const total = displayedText.length;
    let curr = 0;
    const speed = 20;

    const timer = setInterval(() => {
      curr += 2;
      if (curr >= total) {
        setRevealedLength(total);
        clearInterval(timer);
      } else {
        setRevealedLength(curr);
      }
    }, speed);

    return () => clearInterval(timer);
  }, [displayedText]);

  // Trigger bounce reaction on PIXEL
  const triggerBounce = () => {
    if (prefersReducedMotionRef.current) return;
    setIsBouncing(true);
    setTimeout(() => setIsBouncing(false), 500);
  };

  // Avatar Click Handler: Bounce reaction + Open dialogue + Voice trigger
  const handleAvatarClick = () => {
    triggerBounce();

    // PIXEL: always play welcome when its avatar is clicked.
    if (config.id === 'pixel') {
      if (!isDialogueOpen) {
        toggleDialogue(true);
      }

      setDisplayedText(config.lines.welcome);
      setActiveTopicId('welcome');
      setCurrentPrompt('System Initiation');
      speak(config.lines.welcome);
      return;
    }

    if (!isDialogueOpen) {
      toggleDialogue(true);
      const textToSpeak = config.lines.welcome;
      setDisplayedText(textToSpeak);
      setActiveTopicId('welcome');
      setCurrentPrompt('System Initiation');
      speak(textToSpeak);
    } else {
      // If already open, speak current text
      speak(displayedText);
    }
  };

  // Preset Dialogue Line Click Handler
  const handleSelectDialogue = (topicId: string, text: string, promptTag: string) => {
    triggerBounce();
    setActiveTopicId(topicId);
    setCurrentPrompt(promptTag);
    setDisplayedText(text);
    speak(text);

    setIsGlitching(true);
    setTimeout(() => setIsGlitching(false), 160);
  };

  // Talk Button: Speaks current line
  const handleTalkButton = () => {
    triggerBounce();
    speak(displayedText);
  };

  // Stop Button: Immediately stops speech
  const handleStopButton = () => {
    stop();
  };

  // Minimize Button: Halts speech and minimizes
  const handleMinimizeButton = () => {
    stop();
    setIsMinimized(true);
  };

  // Close Button
  const handleCloseButton = () => {
    stop();
    toggleDialogue(false);
  };

  return (
    <aside 
      className={`cyber-mentor-dock ${className}`}
      aria-label={`${config.name} Cyber Mentor Station`}
    >
      {/* 1. Animated Holographic Dialogue Panel */}
      {isDialogueOpen && !isMinimized && (
        <section 
          className="mentor-dialogue-window"
          role="dialog"
          aria-modal="false"
          aria-label={`${config.name} Intelligence Console`}
        >
          {/* Corner Reticle Accents */}
          <div className="dialogue-corner-accent dialogue-corner-tl" aria-hidden="true" />
          <div className="dialogue-corner-accent dialogue-corner-tr" aria-hidden="true" />
          <div className="dialogue-corner-accent dialogue-corner-bl" aria-hidden="true" />
          <div className="dialogue-corner-accent dialogue-corner-br" aria-hidden="true" />

          {/* Dialogue Header: Name, Role "THE HACKER", and Cyan Status Indicator */}
          <div className="dialogue-header">
            <div className="dialogue-speaker-info">
              <span className="speaker-status-dot" aria-hidden="true" />
              <div>
                <div className="speaker-name flex items-center gap-1.5">
                  <span>{config.name}</span>
                  <span className="text-[10px] font-mono text-[#46E6D4] font-semibold tracking-wider">
                    [{config.role}]
                  </span>
                </div>
                <div className="speaker-status-text flex items-center gap-1 text-[9px] font-mono text-[#8c9eb4]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#46E6D4]" />
                  <span>{config.statusText}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Dynamic Waveform Visualizer (animates when speaking) */}
              <div 
                className={`dialogue-waveform ${isSpeaking ? 'is-speaking' : 'is-idle'}`} 
                aria-label={isSpeaking ? "PIXEL Voice Transmitting" : "PIXEL Voice Idle"}
                title={isSpeaking ? "Transmitting Audio" : "Voice Standby"}
              >
                <span className="waveform-bar" />
                <span className="waveform-bar" />
                <span className="waveform-bar" />
                <span className="waveform-bar" />
                <span className="waveform-bar" />
              </div>

              {/* Mute/Unmute Audio Toggle */}
              <button
                onClick={toggleMute}
                className="p-1.5 rounded text-[#D9E1EF]/80 hover:text-white hover:bg-white/10 transition-colors"
                title={isMuted ? "Unmute Voice (Web Speech API)" : "Mute Voice"}
                aria-label={isMuted ? "Unmute Voice" : "Mute Voice"}
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-[#FF4057]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#46E6D4]" />
                )}
              </button>

              {/* Close Button */}
              <button
                onClick={handleCloseButton}
                className="p-1.5 rounded text-[#D9E1EF]/70 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close dialogue panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Subtitle / Dialogue Speech Box with Animated Text Reveal */}
          <div className="dialogue-bubble-box">
            <div className="flex items-center justify-between mb-1">
              {currentPrompt && (
                <div className="dialogue-prompt-tag">
                  <Terminal className="w-3 h-3 text-[#46E6D4]" />
                  <span>QUERY: {currentPrompt}</span>
                </div>
              )}
              <span className="text-[9px] font-mono text-[#46E6D4]/80 tracking-wider">
                [SUBTITLES ACTIVE]
              </span>
            </div>

            <p className="dialogue-text">
              {displayedText.slice(0, revealedLength)}
              {revealedLength < displayedText.length && (
                <span className="text-[#46E6D4] animate-pulse">_</span>
              )}
            </p>
          </div>

          {/* Interactive Controls Bar: Talk, Stop, Minimize */}
          <div className="dialogue-controls-bar" role="toolbar" aria-label="Mentor Voice and Panel Controls">
            <button
              onClick={handleTalkButton}
              className={`dialogue-action-btn btn-talk ${isSpeaking ? 'active-speaking' : ''}`}
              title="Speak current line with Web Speech API"
              aria-label="Speak current line"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Talk</span>
            </button>

            <button
              onClick={handleStopButton}
              disabled={!isSpeaking}
              className={`dialogue-action-btn btn-stop ${!isSpeaking ? 'opacity-40 cursor-not-allowed' : ''}`}
              title="Stop speaking"
              aria-label="Stop speaking"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop</span>
            </button>

            {allowMinimize && (
              <button
                onClick={handleMinimizeButton}
                className="dialogue-action-btn btn-minimize"
                title="Minimize companion dock"
                aria-label="Minimize companion dock"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Minimize</span>
              </button>
            )}
          </div>

          {/* Quick Dialogue Preset Chips */}
          <div className="dialogue-topics-grid" role="group" aria-label="Dialogue Lines">
            <button
              onClick={() => handleSelectDialogue('welcome', config.lines.welcome, 'Welcome Protocol')}
              className={`dialogue-chip-btn ${activeTopicId === 'welcome' ? 'chip-active' : ''}`}
            >
              <Sparkles className="w-3 h-3 text-[#46E6D4]" />
              <span>Welcome</span>
            </button>

            <button
              onClick={() => handleSelectDialogue('startMission', config.lines.startMission, 'Start Mission Command')}
              className={`dialogue-chip-btn ${activeTopicId === 'startMission' ? 'chip-active' : ''}`}
            >
              <span>🚀 Start Mission</span>
            </button>

            <button
              onClick={() => handleSelectDialogue('hint', config.lines.hint, 'Tactical Hint Request')}
              className={`dialogue-chip-btn ${activeTopicId === 'hint' ? 'chip-active' : ''}`}
            >
              <span>💡 Hint</span>
            </button>

            <button
              onClick={() => handleSelectDialogue('correct', config.lines.correct, 'Solution Evaluation')}
              className={`dialogue-chip-btn ${activeTopicId === 'correct' ? 'chip-active' : ''}`}
            >
              <span>🎯 Correct</span>
            </button>

            <button
              onClick={() => handleSelectDialogue('incorrect', config.lines.incorrect, 'Error Diagnostics')}
              className={`dialogue-chip-btn ${activeTopicId === 'incorrect' ? 'chip-active' : ''}`}
            >
              <span>⚠️ Incorrect</span>
            </button>

            <button
              onClick={() => handleSelectDialogue('roomComplete', config.lines.roomComplete, 'Chamber Completion')}
              className={`dialogue-chip-btn ${activeTopicId === 'roomComplete' ? 'chip-active' : ''}`}
            >
              <span>🔓 Room Complete</span>
            </button>
          </div>

          {/* Console Footer */}
          <div className="dialogue-footer-bar">
            <span>
              {isAvailable ? (isMuted ? 'VOICE: MUTED' : 'VOICE: READY') : 'VOICE: TEXT-ONLY'}
            </span>
            <span className="art-approved-badge" title="Official approved PIXEL character asset active">
              PIXEL v1.0 // ACTIVE
            </span>
          </div>
        </section>
      )}

      {/* 2. Interactive Character Companion / Minimized State */}
      {isMinimized ? (
        <button
          onClick={() => setIsMinimized(false)}
          className="mentor-minimized-pill"
          aria-label={`Expand ${config.name} Cyber Mentor`}
        >
          <span className="speaker-status-dot" />
          <span className="font-bold text-[#46E6D4]">{config.name}</span>
          <span className="text-[#8c9eb4] text-[10px]">[{config.role}]</span>
        </button>
      ) : (
        <div className="flex flex-col items-end">
          
          {/* Subtle Minimize button when companion is open */}
          {allowMinimize && (
            <button
              onClick={handleMinimizeButton}
              className="text-[10px] font-mono text-[#8c9eb4] hover:text-[#46E6D4] transition-colors mb-1 pr-2 flex items-center gap-1"
              title="Minimize Companion"
              aria-label="Minimize Companion"
            >
              <Minimize2 className="w-3 h-3" />
              <span>MINIMIZE</span>
            </button>
          )}

          {/* 2.5D Animated Mentor Character Stage */}
          <div
            ref={stageRef}
            className="mentor-stage"
            onClick={handleAvatarClick}
            onMouseEnter={() => {
              setIsHovered(true);

              // Play PIXEL's short hover clip without opening dialogue.
              if (config.id === 'pixel' && !isDialogueOpen) {
                speak(config.lines.hoverSubtitle);
              }
            }}
            onMouseLeave={() => setIsHovered(false)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleAvatarClick();
              }
            }}
            aria-label={`${config.name} Companion (${config.role}). Click to speak.`}
            title={`${config.name} - ${config.role}: Click to speak`}
          >
            {/* Ambient Cyan Aura */}
            <div className="mentor-ambient-glow" aria-hidden="true" />

            {/* Hover Subtitle Teaser ("Psst! Found something interesting?") */}
            {!isDialogueOpen && (
              <div className="mentor-teaser-bubble" aria-hidden="true">
                <span className="flex items-center gap-1.5">
                  <MessageSquare className="w-3 h-3 text-[#46E6D4]" />
                  <span>{config.lines.hoverSubtitle}</span>
                </span>
              </div>
            )}

            {/* Idle Floating & 2.5D Tilt Container */}
            <div className="mentor-float-wrapper">
              <div ref={tiltFrameRef} className="mentor-tilt-frame">
                <PixelAvatarPlaceholder
                  isGlitching={isGlitching}
                  isHovered={isHovered}
                  isSpeaking={isSpeaking}
                  isBouncing={isBouncing}
                  eyeOffset={eyeOffset}
                  imageSrc={config.imageSrc}
                  size={155}
                />
              </div>
            </div>

          </div>
        </div>
      )}
    </aside>
  );
};
