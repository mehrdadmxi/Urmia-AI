import { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Volume2,
  X,
} from 'lucide-react';
import type { CopyBundle } from '../lib/i18n';
import type { AppLang } from '../lib/models';
import {
  hasNativeSpeechRecognition,
  speakText,
  startVoiceListening,
  stopSpeaking,
  type VoiceListenHandle,
} from '../lib/voice';

interface VoiceChatModalProps {
  open: boolean;
  lang: AppLang;
  isStreaming: boolean;
  lastAssistantReply: string;
  copy: CopyBundle;
  onSendVoiceMessage: (text: string) => Promise<string | null>;
  onClose: () => void;
}

type VoiceStage = 'listening' | 'thinking' | 'speaking' | 'paused';

export function VoiceChatModal({
  open,
  lang,
  isStreaming,
  lastAssistantReply,
  copy,
  onSendVoiceMessage,
  onClose,
}: VoiceChatModalProps) {
  const [stage, setStage] = useState<VoiceStage>('paused');
  const [interimText, setInterimText] = useState('');
  const [lastSpokenPrompt, setLastSpokenPrompt] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRef = useRef<VoiceListenHandle | null>(null);
  const openRef = useRef(open);
  const nativeSpeech = hasNativeSpeechRecognition();

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const stopListeningHandle = (abortOnly = false) => {
    const current = handleRef.current;
    handleRef.current = null;
    if (!current) return;
    if (abortOnly) {
      current.abort();
    } else {
      current.stop();
    }
  };

  const beginListeningTurn = async () => {
    if (!openRef.current) return;
    stopListeningHandle(true);
    stopSpeaking();
    setErrorMsg(null);
    setInterimText('');
    setStage('listening');

    try {
      const handle = await startVoiceListening({
        lang,
        continuous: !nativeSpeech,
        onInterim: (txt) => {
          setInterimText(txt);
        },
        onLevel: (lvl) => {
          setAudioLevel(lvl);
        },
        onError: (code) => {
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            setErrorMsg(copy.voiceMicError);
            setStage('paused');
          }
        },
        onFinal: async (finalText) => {
          const clean = finalText.trim();
          if (!clean || !openRef.current) return;

          stopListeningHandle(true);
          setInterimText('');
          setLastSpokenPrompt(clean);
          setStage('thinking');

          const reply = await onSendVoiceMessage(clean);
          if (!openRef.current) return;

          if (reply && reply.trim()) {
            setStage('speaking');
            await speakText(reply, lang);
            if (!openRef.current) return;
            void beginListeningTurn();
          } else {
            void beginListeningTurn();
          }
        },
        onEnd: () => {
          setAudioLevel(0);
        },
      });

      if (!openRef.current) {
        handle.abort();
        return;
      }
      handleRef.current = handle;
    } catch {
      setErrorMsg(copy.voiceMicError);
      setStage('paused');
    }
  };

  useEffect(() => {
    if (open) {
      void beginListeningTurn();
    } else {
      stopListeningHandle(true);
      stopSpeaking();
      setStage('paused');
      setInterimText('');
      setLastSpokenPrompt('');
      setErrorMsg(null);
      setAudioLevel(0);
    }
    return () => {
      stopListeningHandle(true);
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lang]);

  if (!open) return null;

  const statusText =
    stage === 'listening'
      ? copy.voiceCallListening
      : stage === 'thinking' || isStreaming
        ? copy.voiceCallThinking
        : stage === 'speaking'
          ? copy.voiceCallSpeaking
          : copy.voiceCallPaused;

  const orbScale =
    stage === 'listening'
      ? 1 + audioLevel * 0.22
      : stage === 'speaking'
        ? 1.1
        : 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="voice-modal-title"
        className={`w-full max-w-md rounded-3xl p-6 transition-all ${
          stage === 'speaking' || stage === 'thinking'
            ? 'glass-3d-ai glass-3d-ai-live'
            : 'glass-3d-composer'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AudioLines className="h-5 w-5 text-blue-600 dark:text-cyan-400" />
            <h2
              id="voice-modal-title"
              className="font-pixel text-sm sm:text-base font-bold text-slate-950 dark:text-white"
            >
              {copy.voiceCallTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopListeningHandle(true);
              stopSpeaking();
              onClose();
            }}
            aria-label={copy.close}
            className="glass-3d-btn rounded-xl p-1.5 text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3D Glossy Vocal Orb */}
        <div className="my-8 flex flex-col items-center justify-center gap-5">
          <div className="relative flex h-36 w-36 items-center justify-center">
            <div
              className={`absolute inset-0 rounded-full blur-xl transition-transform duration-150 ${
                stage === 'listening'
                  ? 'bg-blue-500/35 dark:bg-cyan-400/35'
                  : stage === 'speaking'
                    ? 'bg-emerald-500/40 dark:bg-emerald-400/35 animate-pulse'
                    : stage === 'thinking'
                      ? 'bg-violet-500/40 animate-pulse'
                      : 'bg-slate-400/20'
              }`}
              style={{ transform: `scale(${orbScale})` }}
            />
            <div
              className="glass-3d-primary relative flex h-28 w-28 items-center justify-center rounded-full shadow-2xl transition-transform duration-150"
              style={{ transform: `scale(${orbScale})` }}
            >
              {stage === 'speaking' ? (
                <Volume2 className="h-10 w-10 text-white animate-pulse" />
              ) : stage === 'paused' ? (
                <MicOff className="h-10 w-10 text-white/90" />
              ) : (
                <Mic className="h-10 w-10 text-white" />
              )}
            </div>
          </div>

          <div className="text-center space-y-1.5">
            <p className="font-pixel text-sm font-semibold text-slate-950 dark:text-white">
              {statusText}
            </p>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 max-w-xs">
              {copy.voiceCallHint}
            </p>
          </div>
        </div>

        {/* Live transcript & AI caption preview */}
        {(interimText || lastSpokenPrompt || (stage === 'speaking' && lastAssistantReply)) && (
          <div className="glass-3d-composer-well mb-5 max-h-36 overflow-y-auto rounded-2xl p-3.5 text-xs sm:text-sm space-y-2">
            {interimText ? (
              <p className="font-medium text-blue-700 dark:text-cyan-300">
                {interimText}
              </p>
            ) : lastSpokenPrompt ? (
              <p className="text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-slate-950 dark:text-white">
                  {copy.you}:{' '}
                </span>
                {lastSpokenPrompt}
              </p>
            ) : null}

            {(stage === 'thinking' || stage === 'speaking') && lastAssistantReply && (
              <p className="text-slate-900 dark:text-slate-100 line-clamp-3">
                <span className="font-semibold text-blue-700 dark:text-blue-300">
                  {copy.assistant}:{' '}
                </span>
                {lastAssistantReply}
              </p>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50/90 dark:bg-red-950/60 px-3 py-2 text-xs text-red-900 dark:text-red-200 text-center">
            {errorMsg}
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {stage === 'listening' && !nativeSpeech && (
            <button
              type="button"
              onClick={() => stopListeningHandle(false)}
              className="glass-3d-primary inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-xs font-semibold text-white cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span className="font-pixel">{copy.voiceCallSendNow}</span>
            </button>
          )}

          {stage === 'listening' ? (
            <button
              type="button"
              onClick={() => {
                stopListeningHandle(true);
                setStage('paused');
              }}
              className="glass-3d-btn inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <MicOff className="h-4 w-4" />
              <span>{copy.voiceCallPause}</span>
            </button>
          ) : stage === 'speaking' ? (
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                void beginListeningTurn();
              }}
              className="glass-3d-btn inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <Mic className="h-4 w-4" />
              <span>{copy.voiceCallResume}</span>
            </button>
          ) : stage === 'paused' ? (
            <button
              type="button"
              onClick={() => void beginListeningTurn()}
              className="glass-3d-primary inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-xs font-semibold text-white cursor-pointer"
            >
              <Mic className="h-4 w-4" />
              <span className="font-pixel">{copy.voiceCallResume}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              stopListeningHandle(true);
              stopSpeaking();
              onClose();
            }}
            className="inline-flex h-11 items-center gap-2 rounded-2xl bg-red-600 hover:bg-red-700 px-4 text-xs font-semibold text-white shadow-md transition-colors cursor-pointer"
          >
            <PhoneOff className="h-4 w-4" />
            <span className="font-pixel">{copy.voiceCallEnd}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
