import { useState, useEffect, useCallback } from 'react';

export interface VoiceProfile {
  id?: string;
  name: string;
  voiceURI: string;
  lang?: string;
  rate: number;
  pitch: number;
  volume: number;
  is_default?: boolean;
}

export function useVoiceSynthesis() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    setSupported(isSupported);

    if (!isSupported) return;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
    };

    loadVoices();

    if (typeof window !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.speechSynthesis.cancel();
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const speak = useCallback((text: string, profile: VoiceProfile) => {
    if (!supported || !text || typeof window === 'undefined') return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = voices.find(v => v.voiceURI === profile.voiceURI);

    if (voice) {
      utterance.voice = voice;
    } else if (profile.lang) {
      const fallback = voices.find(v => v.lang.startsWith(profile.lang || ''));
      if (fallback) utterance.voice = fallback;
    }

    utterance.rate = Math.max(0.1, Math.min(10, profile.rate));
    utterance.pitch = Math.max(0, Math.min(2, profile.pitch));
    utterance.volume = Math.max(0, Math.min(1, profile.volume));

    utterance.onstart = () => {
      setSpeaking(true);
      setPaused(false);
    };

    utterance.onend = () => {
      setSpeaking(false);
      setPaused(false);
    };

    utterance.onpause = () => setPaused(true);
    utterance.onresume = () => setPaused(false);

    utterance.onerror = (event) => {
      console.error('🔊 TTS Error:', event);
      setSpeaking(false);
      setPaused(false);
    };

    window.speechSynthesis.speak(utterance);
  }, [voices, supported]);

  const pause = useCallback(() => {
    if (speaking && !paused && typeof window !== 'undefined') {
      window.speechSynthesis.pause();
    }
  }, [speaking, paused]);

  const resume = useCallback(() => {
    if (speaking && paused && typeof window !== 'undefined') {
      window.speechSynthesis.resume();
    }
  }, [speaking, paused]);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    setPaused(false);
  }, []);

  const getVoicesByLang = useCallback((lang: string) => {
    return voices.filter(v => v.lang.startsWith(lang));
  }, [voices]);

  return {
    voices,
    speak,
    pause,
    resume,
    stop,
    speaking,
    paused,
    supported,
    getVoicesByLang,
  };
}
