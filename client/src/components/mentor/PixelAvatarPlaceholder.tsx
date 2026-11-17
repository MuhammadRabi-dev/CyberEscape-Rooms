import React, { useState } from 'react';

interface PixelAvatarPlaceholderProps {
  isGlitching?: boolean;
  isHovered?: boolean;
  isSpeaking?: boolean;
  isBouncing?: boolean;
  eyeOffset?: { x: number; y: number };
  imageSrc?: string;
  size?: number;
}

export const PixelAvatarPlaceholder: React.FC<PixelAvatarPlaceholderProps> = ({
  isGlitching = false,
  isHovered = false,
  isSpeaking = false,
  isBouncing = false,
  eyeOffset = { x: 0, y: 0 },
  imageSrc = '/characters/pixel.png',
  size = 155,
}) => {
  const [imageError, setImageError] = useState(false);

  // Clamped eye offsets for smooth look-at tracking
  const clampedEyeX = Math.max(-6, Math.min(6, eyeOffset.x));
  const clampedEyeY = Math.max(-4, Math.min(4, eyeOffset.y));

  // Render approved PIXEL character artwork
  if (imageSrc && !imageError) {
    return (
      <div 
        className={`pixel-character-frame ${isGlitching ? 'pixel-glitching' : ''} ${isHovered ? 'pixel-hovered' : ''} ${isBouncing ? 'pixel-bouncing' : ''}`}
        style={{ width: size, height: 'auto' }}
        aria-label="PIXEL Cyber Mentor (Approved Artwork)"
      >
        {/* Expanding Cyan Pulse Ring emitted on hover */}
        <div className="pixel-hover-pulse-ring" aria-hidden="true" />

        {/* Anti-Gravity Thruster Glow below PIXEL */}
        <div className="pixel-character-thruster" aria-hidden="true" />

        {/* Holographic Cyan Orbit Halo Layer */}
        <div className="pixel-character-halo" aria-hidden="true" />

        {/* Character Image with 2.5D Parallax & Cyan Glow */}
        <div 
          className="pixel-img-wrapper"
          style={{
            transform: `translate(${clampedEyeX * 0.45}px, ${clampedEyeY * 0.35}px)`
          }}
        >
          <img 
            src={imageSrc} 
            alt="PIXEL Cyber Mentor" 
            className={`pixel-character-img ${isHovered ? 'is-hovered' : ''} ${isSpeaking ? 'is-speaking' : ''}`}
            draggable={false}
            onError={() => setImageError(true)}
          />

          {/* Subtle Cyber Eyelid Blink Overlay aligned to PIXEL's eyes */}
          <div className="pixel-eyelid-overlay" aria-hidden="true">
            <span className="pixel-eyelid eyelid-left" />
            <span className="pixel-eyelid eyelid-right" />
            <span className="pixel-eyelid-glow" />
          </div>
        </div>
      </div>
    );
  }

  // Fallback: Vector Placeholder (in case image fails to load)
  return (
    <div 
      className={`pixel-avatar-container relative select-none ${isGlitching ? 'pixel-glitching' : ''} ${isHovered ? 'pixel-hovered' : ''}`}
      style={{ width: size, height: size * 1.15 }}
      aria-label="PIXEL Cyber Mentor Avatar (Vector Fallback)"
    >
      <svg
        viewBox="0 0 200 230"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible transition-transform duration-200"
      >
        <defs>
          <filter id="cyanGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="blur1" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="haloGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#46E6D4" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#9CC8FF" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#46E6D4" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="hoodOuter" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1a2538" />
            <stop offset="50%" stopColor="#0e1726" />
            <stop offset="100%" stopColor="#070c16" />
          </linearGradient>
          <radialGradient id="thrusterGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#46E6D4" stopOpacity="0.75" />
            <stop offset="50%" stopColor="#46E6D4" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#46E6D4" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="100" cy="216" rx="52" ry="9" fill="url(#thrusterGlow)" className="pixel-thruster-field" />
        <g className="pixel-halo-ring" transform="translate(100, 92)">
          <ellipse cx="0" cy="0" rx="68" ry="24" fill="none" stroke="url(#haloGrad)" strokeWidth="1.5" strokeDasharray="6 8 16 8" className="pixel-orbit-spin" />
        </g>
        <path d="M50 178 L72 152 L100 160 L128 152 L150 178 L160 205 L40 205 Z" fill="url(#hoodOuter)" stroke="#1c2c45" strokeWidth="1.5" />
        <path d="M100 22 C64 22 46 54 48 106 C50 148 74 162 100 162 C126 162 150 148 152 106 C154 54 136 22 100 22 Z" fill="url(#hoodOuter)" stroke="#263a56" strokeWidth="2" />

        <g className={`pixel-eyes-group ${isHovered ? 'pixel-eyes-perked' : ''}`} transform={`translate(${clampedEyeX}, ${clampedEyeY})`}>
          <rect x="73" y="92" width="15" height="12" rx="4" fill="#46E6D4" filter="url(#cyanGlow)" />
          <rect x="112" y="92" width="15" height="12" rx="4" fill="#46E6D4" filter="url(#cyanGlow)" />
        </g>
      </svg>
    </div>
  );
};
