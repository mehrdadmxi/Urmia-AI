import type { AppLang } from './models';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function hasNativeSpeechRecognition(): boolean {
  return Boolean(getSpeechRecognitionCtor());
}

export function stripMarkdownForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>-]/g, ' ')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1800);
}

let activeAudioElement: HTMLAudioElement | null = null;
let activeSpeakToken = 0;

export function stopSpeaking(): void {
  activeSpeakToken += 1;
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.src = '';
    } catch {
      // Ignore cleanup failures
    }
    activeAudioElement = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cleanup failures
    }
  }
}

function splitSpeechChunks(text: string): string[] {
  const sentences = text
    .split(/(?<=[.!؟?!\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length === 0) return [text];

  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    if ((current + ' ' + s).trim().length > 180) {
      if (current) chunks.push(current.trim());
      current = s;
    } else {
      current = current ? `${current} ${s}` : s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function pickBestVoice(lang: AppLang): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const targetPrefix = lang === 'fa' ? 'fa' : 'en';
  const exact = voices.find((v) =>
    v.lang.toLowerCase().startsWith(targetPrefix)
  );
  if (exact) return exact;
  if (lang === 'fa') {
    const arFallback = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
    if (arFallback) return arFallback;
  }
  return voices.find((v) => v.default) ?? voices[0] ?? null;
}

async function playWithBrowserSpeechSynthesis(
  text: string,
  lang: AppLang,
  token: number
): Promise<void> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  const chunks = splitSpeechChunks(text);
  const voice = pickBestVoice(lang);

  for (const chunk of chunks) {
    if (token !== activeSpeakToken) return;

    await new Promise<void>((resolve) => {
      try {
        const utter = new SpeechSynthesisUtterance(chunk);
        utter.lang = lang === 'fa' ? 'fa-IR' : 'en-US';
        utter.rate = lang === 'fa' ? 1.02 : 1.04;
        if (voice) utter.voice = voice;
        utter.onend = () => resolve();
        utter.onerror = () => resolve();
        window.speechSynthesis.speak(utter);
      } catch {
        resolve();
      }
    });
  }
}

export async function speakText(
  rawText: string,
  lang: AppLang,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
  }
): Promise<void> {
  const cleanText = stripMarkdownForSpeech(rawText);
  if (!cleanText) {
    callbacks?.onEnd?.();
    return;
  }

  stopSpeaking();
  const token = activeSpeakToken;
  callbacks?.onStart?.();

  try {
    const res = await fetch('/api/voice/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText, lang }),
    });

    if (token !== activeSpeakToken) return;

    if (res.ok) {
      const data = (await res.json()) as {
        mode?: string;
        mimeType?: string;
        audioBase64?: string;
      };

      if (data.mode === 'wav' && data.audioBase64) {
        await new Promise<void>((resolve) => {
          const audio = new Audio(
            `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
          );
          activeAudioElement = audio;
          audio.onended = () => {
            if (activeAudioElement === audio) {
              activeAudioElement = null;
            }
            resolve();
          };
          audio.onerror = () => {
            if (activeAudioElement === audio) {
              activeAudioElement = null;
            }
            resolve();
          };
          audio.play().catch(() => {
            resolve();
          });
        });
        return;
      }
    }

    await playWithBrowserSpeechSynthesis(cleanText, lang, token);
  } finally {
    if (token === activeSpeakToken) {
      callbacks?.onEnd?.();
    }
  }
}

export interface VoiceListenHandle {
  stop: () => void;
  abort: () => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : '');
    };
    reader.onerror = () => reject(new Error('Failed to read audio blob.'));
    reader.readAsDataURL(blob);
  });
}

export async function startVoiceListening(options: {
  lang: AppLang;
  continuous?: boolean;
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  onLevel?: (level: number) => void;
  onError?: (errorCode: string) => void;
  onEnd?: () => void;
}): Promise<VoiceListenHandle> {
  const SpeechCtor = getSpeechRecognitionCtor();

  if (SpeechCtor) {
    const recognition = new SpeechCtor();
    recognition.lang = options.lang === 'fa' ? 'fa-IR' : 'en-US';
    recognition.continuous = Boolean(options.continuous);
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let manuallyStopped = false;
    let finalAccumulated = '';

    recognition.onspeechstart = () => {
      options.onLevel?.(0.75);
    };

    recognition.onresult = (event) => {
      let interim = '';
      let finalSegment = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalSegment += text;
        } else {
          interim += text;
        }
      }

      if (finalSegment.trim()) {
        finalAccumulated = `${finalAccumulated} ${finalSegment}`.trim();
        options.onFinal?.(finalSegment.trim());
      }
      if (interim.trim()) {
        options.onInterim?.(interim.trim());
        options.onLevel?.(0.85);
      } else {
        options.onInterim?.('');
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'aborted' || event.error === 'no-speech') {
        if (event.error === 'no-speech' && !manuallyStopped) {
          return;
        }
      }
      options.onError?.(event.error);
    };

    recognition.onend = () => {
      if (!manuallyStopped) {
        options.onEnd?.();
      }
    };

    recognition.start();

    return {
      stop: () => {
        manuallyStopped = true;
        try {
          recognition.stop();
        } catch {
          // Ignore stop failures
        }
        options.onEnd?.();
      },
      abort: () => {
        manuallyStopped = true;
        try {
          recognition.abort();
        } catch {
          // Ignore abort failures
        }
      },
    };
  }

  // Universal MediaRecorder fallback with server/Workers AI transcription
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
    ? 'audio/webm;codecs=opus'
    : MediaRecorder.isTypeSupported('audio/webm')
      ? 'audio/webm'
      : '';

  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream);

  const chunks: Blob[] = [];
  let aborted = false;
  let rafId = 0;

  let audioCtx: AudioContext | null = null;
  try {
    audioCtx = new AudioContext();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const avg = sum / data.length / 255;
      options.onLevel?.(Math.min(1, avg * 2.4));
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
  } catch {
    // Ignore analyser failures
  }

  const cleanupMedia = () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    stream.getTracks().forEach((t) => t.stop());
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
  };

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  recorder.onstop = async () => {
    cleanupMedia();
    if (aborted || chunks.length === 0) {
      options.onEnd?.();
      return;
    }

    try {
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      const base64 = await blobToBase64(blob);
      const res = await fetch('/api/voice/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: recorder.mimeType || 'audio/webm',
          lang: options.lang,
        }),
      });
      if (!res.ok) {
        throw new Error('transcribe_failed');
      }
      const data = (await res.json()) as { text?: string };
      if (data.text?.trim()) {
        options.onFinal?.(data.text.trim());
      }
    } catch {
      options.onError?.('transcription_error');
    } finally {
      options.onEnd?.();
    }
  };

  recorder.start();

  return {
    stop: () => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      } else {
        cleanupMedia();
        options.onEnd?.();
      }
    },
    abort: () => {
      aborted = true;
      if (recorder.state !== 'inactive') {
        recorder.stop();
      } else {
        cleanupMedia();
      }
    },
  };
}
