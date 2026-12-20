import { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';

interface UseVoiceSearchOptions {
  onResult?: (transcript: string) => void;
  onListeningChange?: (isListening: boolean) => void;
}

// Stop-word patterns for Marathi, Hindi, and English natural speech requests
const SPEECH_CLEANUP_REGEX: Record<string, RegExp[]> = {
  mr: [
    /^(मला|आम्हाला)\s+/gi,
    /\s+(भाड्याने|वापरासाठी)\s+(पाहिजे|हवे\s+आहे|हवा\s+आहे|मिळेल\s+का|लागेल)$/gi,
    /\s+(पाहिजे|हवे\s+आहे|हवा\s+आहे|मिळेल\s+का|लागेल)$/gi,
    /^(कृपया|कृपया\s+मला)\s+/gi,
  ],
  hi: [
    /^(मुझे|हमें)\s+/gi,
    /\s+(किराए\s+पर|किराये\s+पर)\s+(चाहिए|की\s+जरूरत\s+है|मिलेगा\s+क्या)$/gi,
    /\s+(चाहिए|की\s+जरूरत\s+है|मिलेगा\s+क्या|चाहिये)$/gi,
    /^(कृपया|कृपया\s+मुझे)\s+/gi,
  ],
  en: [
    /^(i\s+need\s+a|i\s+need\s+an|i\s+need|i\s+want\s+a|i\s+want\s+an|i\s+want|looking\s+for\s+a|looking\s+for\s+an|looking\s+for|can\s+i\s+get\s+a|can\s+i\s+get)\s+/gi,
    /\s+(on\s+rent|for\s+rent|on\s+lease|rental|available)$/gi,
    /^(please|kindly)\s+/gi,
  ],
};

/**
 * Clean natural speech filler phrases while keeping the main equipment terms intact.
 * e.g., "मला ट्रॅक्टर पाहिजे" -> "ट्रॅक्टर"
 *       "मुझे रोटावेटर चाहिए" -> "रोटावेटर"
 *       "I need a tractor" -> "tractor"
 */
export function cleanVoiceTranscript(rawText: string, lang: string = 'mr'): string {
  if (!rawText) return '';
  let cleaned = rawText.trim();

  const patterns = SPEECH_CLEANUP_REGEX[lang] || SPEECH_CLEANUP_REGEX.mr;
  for (const regex of patterns) {
    cleaned = cleaned.replace(regex, '').trim();
  }

  // Fallback to original text if cleanup accidentally stripped everything
  return cleaned.length > 0 ? cleaned : rawText.trim();
}

export function useVoiceSearch({ onResult, onListeningChange }: UseVoiceSearchOptions = {}) {
  const { t, i18n } = useTranslation();
  const [isListening, setIsListening] = useState(false);
  const [isSupported] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    return Boolean(SpeechRecognition);
  });
  const recognitionRef = useRef<any>(null);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
    onListeningChange?.(false);
  }, [onListeningChange]);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error(t('errors.voice_not_supported', {
        defaultValue: 'Voice search is not supported on this device.',
      }));
      return;
    }

    // If already listening, stop listening (toggle behavior)
    if (isListening) {
      stopListening();
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      // Set language locale based on user's current selected language
      const currentLang = (i18n.language || 'mr').substring(0, 2);
      if (currentLang === 'mr') {
        recognition.lang = 'mr-IN';
      } else if (currentLang === 'hi') {
        recognition.lang = 'hi-IN';
      } else {
        recognition.lang = 'en-IN';
      }

      recognition.onstart = () => {
        setIsListening(true);
        onListeningChange?.(true);
      };

      recognition.onresult = (event: any) => {
        const rawTranscript = event.results?.[0]?.[0]?.transcript;
        if (rawTranscript) {
          const cleaned = cleanVoiceTranscript(rawTranscript, currentLang);
          const finalQuery = cleaned || rawTranscript;
          onResult?.(finalQuery);
        }
        setIsListening(false);
        onListeningChange?.(false);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition status:', event.error);
        setIsListening(false);
        onListeningChange?.(false);

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          toast.error(
            t('errors.permission_denied', {
              defaultValue: 'Microphone permission was denied. Please allow microphone access in your browser.',
            }),
            { duration: 4000 }
          );
        } else if (event.error === 'no-speech') {
          toast(
            t('errors.no_speech_detected', {
              defaultValue: 'No speech detected. Please speak into your microphone and try again.',
            }),
            { icon: '🎙️' }
          );
        } else if (event.error !== 'aborted') {
          toast.error(
            t('errors.voice_search_failed', {
              defaultValue: 'Voice search encountered an issue. Please try typing instead.',
            })
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        onListeningChange?.(false);
      };

      recognition.start();
    } catch (err) {
      console.error('Failed to initiate voice recognition:', err);
      setIsListening(false);
      onListeningChange?.(false);
      toast.error(
        t('errors.voice_search_failed', {
          defaultValue: 'Voice search encountered an issue. Please try typing instead.',
        })
      );
    }
  }, [isListening, i18n.language, onResult, onListeningChange, stopListening, t]);

  // Clean up recognition instance on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    isListening,
    isSupported,
    startListening,
    stopListening,
  };
}
