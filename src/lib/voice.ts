import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import Constants from 'expo-constants';
import { notifyError, tapLight, tapSelection } from '@/lib/haptics';

interface UseVoiceInputOptions {
  onTranscript: (text: string) => void;
}

/**
 * Safe voice-to-text hook powered by expo-speech-recognition in native builds / unsigned IPA.
 * Inside Expo Go (where the native module isn't bundled), it degrades gracefully with a clear hint.
 */
export function useVoiceInput({ onTranscript }: UseVoiceInputOptions) {
  const [listening, setListening] = useState(false);

  const isExpoGo = Constants.appOwnership === 'expo';

  const getModule = useCallback(() => {
    if (isExpoGo) return null;
    try {
      // Dynamic require so Expo Go never crashes on boot
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('expo-speech-recognition');
      return mod?.ExpoSpeechRecognitionModule || null;
    } catch {
      return null;
    }
  }, [isExpoGo]);

  useEffect(() => {
    const SpeechRec = getModule();
    if (!SpeechRec || typeof SpeechRec.addListener !== 'function') return;

    const resultSub = SpeechRec.addListener('result', (event: { results?: { transcript?: string }[] }) => {
      const transcript = event?.results?.[0]?.transcript;
      if (transcript) {
        onTranscript(transcript);
      }
    });
    const endSub = SpeechRec.addListener('end', () => setListening(false));
    const errorSub = SpeechRec.addListener('error', () => {
      setListening(false);
      notifyError();
    });

    return () => {
      resultSub?.remove?.();
      endSub?.remove?.();
      errorSub?.remove?.();
    };
  }, [getModule, onTranscript]);

  const toggle = useCallback(async () => {
    const SpeechRec = getModule();
    if (!SpeechRec) {
      tapSelection();
      Alert.alert(
        'Voice input ready in IPA',
        'Live microphone dictation uses native iOS Speech Recognition, which runs automatically inside the unsigned AppForge IPA build.'
      );
      return;
    }

    if (listening) {
      tapSelection();
      SpeechRec.stop();
      setListening(false);
      return;
    }

    try {
      const perm = await SpeechRec.requestPermissionsAsync();
      if (!perm?.granted) {
        Alert.alert('Microphone needed', 'Enable Microphone & Speech Recognition in iOS Settings.');
        return;
      }
      tapLight();
      setListening(true);
      SpeechRec.start({
        lang: 'en-US',
        interimResults: true,
        continuous: false,
      });
    } catch {
      setListening(false);
      notifyError();
    }
  }, [getModule, listening]);

  return { listening, toggle };
}
