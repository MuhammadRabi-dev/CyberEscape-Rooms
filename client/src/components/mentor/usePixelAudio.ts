import { useCallback, useEffect, useRef, useState } from 'react';

const PIXEL_AUDIO: Record<string, string> = {
  // BLACKSITE's actual welcome dialogue.
  "Operative, BLACKSITE is compromised. Three chambers await recovery.":
    '/audio/pixel/pixel-welcome-exact.mp3',

  "Hey, operative! I'm PIXEL. Ready to decode the unknown?":
    '/audio/pixel/pixel-welcome-exact.mp3',

  "Systems online. Let's breach the mystery!":
    '/audio/pixel/pixel-start.mp3',

  "Look closer. Patterns hide in plain sight.":
    '/audio/pixel/pixel-hint.mp3',

  "Brilliant! That's how hackers think!":
    '/audio/pixel/pixel-correct.mp3',

  "Not quite. Every mistake reveals a clue.":
    '/audio/pixel/pixel-incorrect.mp3',

  "Access granted! One step closer to freedom.":
    '/audio/pixel/pixel-complete.mp3',

  "Psst! Found something interesting?":
    '/audio/pixel/pixel-hover.mp3',
};

export function usePixelAudio() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef(false);
  const requestRef = useRef(0);

  const stop = useCallback(() => {
    requestRef.current += 1;

    const audio = audioRef.current;
    audioRef.current = null;

    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }

    setIsSpeaking(false);
  }, []);

  const speak = useCallback((text: string, onEnd?: () => void) => {
    const url = PIXEL_AUDIO[text];

    stop();

    if (mutedRef.current || !url) {
      if (!url) {
        console.warn('PIXEL audio missing for dialogue:', text);
      }
      onEnd?.();
      return;
    }

    const requestId = requestRef.current;
    const audio = new Audio(url);
    audio.preload = 'auto';
    audioRef.current = audio;

    const finish = () => {
      if (requestRef.current !== requestId) return;

      audioRef.current = null;
      setIsSpeaking(false);
      onEnd?.();
    };

    audio.onplay = () => {
      if (requestRef.current === requestId) {
        setIsSpeaking(true);
      }
    };

    audio.onended = finish;
    audio.onerror = finish;

    audio.play().catch((error) => {
      if (requestRef.current === requestId) {
        console.warn('PIXEL audio playback failed:', error);
        finish();
      }
    });
  }, [stop]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setIsMuted(next);

    if (next) stop();
  }, [stop]);

  useEffect(() => {
    const clips = Object.values(PIXEL_AUDIO).map((url) => {
      const audio = new Audio(url);
      audio.preload = 'auto';
      audio.load();
      return audio;
    });

    return () => {
      clips.forEach((audio) => {
        audio.pause();
        audio.removeAttribute('src');
      });
      stop();
    };
  }, [stop]);

  return {
    isSpeaking,
    isMuted,
    isAvailable: true,
    speak,
    stop,
    toggleMute,
    setIsMuted
  };
}
