/**
 * SpeechService — wraps the browser SpeechSynthesis API.
 * Provides text-to-speech for vocabulary pronunciation and listening challenges.
 */

let voicesLoaded = false;

function ensureVoices(): Promise<void> {
  if (voicesLoaded || typeof window === 'undefined' || !window.speechSynthesis) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      voicesLoaded = true;
      resolve();
      return;
    }

    window.speechSynthesis.addEventListener('voiceschanged', () => {
      voicesLoaded = true;
      resolve();
    }, { once: true });
  });
}

export function getVoices(lang?: string): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  const voices = window.speechSynthesis.getVoices();
  if (!lang) return voices;
  return voices.filter((v) => v.lang.startsWith(lang));
}

export function speak(text: string, lang: string = 'en-US', rate: number = 1): Promise<void> {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    return Promise.resolve();
  }

  return ensureVoices().then(() => {
    return new Promise<void>((resolve, reject) => {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = rate;

      // Try to find a matching voice
      const voices = getVoices(lang);
      if (voices.length > 0) {
        utterance.voice = voices[0]!;
      }

      utterance.onend = () => resolve();
      utterance.onerror = (e) => {
        if (e.error === 'canceled') {
          resolve();
        } else {
          reject(new Error(`Speech synthesis error: ${e.error}`));
        }
      };

      window.speechSynthesis.speak(utterance);
    });
  });
}

export function isSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}
