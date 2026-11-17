import { useState, useEffect, useRef, useCallback } from 'react';
import type { MentorVoiceSettings } from './types';

interface UseMentorVoiceOptions {
  voiceSettings: MentorVoiceSettings;
  defaultMuted?: boolean;
}

export function useMentorVoice({ voiceSettings, defaultMuted = false }: UseMentorVoiceOptions) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(defaultMuted);
  const isAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Load voices and attach change listener
  useEffect(() => {
    if (!isAvailable) return;

    const updateVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      voicesRef.current = availableVoices;
    };

    updateVoices();

    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isAvailable]);

  // Pick best matching English voice
  const getSelectedVoice = useCallback((): SpeechSynthesisVoice | null => {
    const voices = voicesRef.current.length > 0
      ? voicesRef.current
      : (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : []);

    if (voices.length === 0) return null;

    // Filter to English voices
    const englishVoices = voices.filter(v => v.lang.toLowerCase().startsWith('en'));
    const candidatePool = englishVoices.length > 0 ? englishVoices : voices;

    // Try preferred names
    if (voiceSettings.preferredVoiceNames && voiceSettings.preferredVoiceNames.length > 0) {
      for (const pref of voiceSettings.preferredVoiceNames) {
        const found = candidatePool.find(v => v.name.toLowerCase().includes(pref.toLowerCase()));
        if (found) return found;
      }
    }

    // Default to first English voice or first available
    return candidatePool[0] || null;
  }, [voiceSettings.preferredVoiceNames]);

  // Stop speaking immediately
  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  // Speak a line (only triggered by user gesture)
  const speak = useCallback((text: string, onEnd?: () => void) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnd?.();
      return;
    }

    // Cancel previous utterance without adding artificial delays
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }

    if (isMuted) {
      setIsSpeaking(false);
      onEnd?.();
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utteranceRef.current = utterance;

      const voice = getSelectedVoice();
      if (voice) {
        utterance.voice = voice;
      }

      utterance.pitch = voiceSettings.pitch;
      utterance.rate = voiceSettings.rate;
      utterance.lang = voiceSettings.lang || 'en-US';

      utterance.onstart = () => {
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        onEnd?.();
      };

      utterance.onerror = (e) => {
        setIsSpeaking(false);
        // Treat canceled/interrupted as normal stop
        if (e.error !== 'canceled' && e.error !== 'interrupted') {
          console.warn('SpeechSynthesis error:', e.error);
        }
        onEnd?.();
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('SpeechSynthesis invocation failed:', err);
      setIsSpeaking(false);
      onEnd?.();
    }
  }, [getSelectedVoice, isMuted, voiceSettings.lang, voiceSettings.pitch, voiceSettings.rate]);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      if (next) {
        stop();
      }
      return next;
    });
  }, [stop]);

  return {
    isSpeaking,
    isMuted,
    isAvailable,
    speak,
    stop,
    toggleMute,
    setIsMuted
  };
}
