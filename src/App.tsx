import { useEffect, useRef, useState } from 'react';
import { ChatWorkspace } from './components/ChatWorkspace';
import { ReactivePixelBackground } from './components/ReactivePixelBackground';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { VoiceChatModal } from './components/VoiceChatModal';
import {
  DocumentParseError,
  isImageFile,
  parseUploadedFile,
  parseUploadedImage,
} from './lib/documents';
import { COPY } from './lib/i18n';
import {
  DEFAULT_VISION_MODEL_ID,
  isVisionModel,
  type WorkspaceMode,
} from './lib/models';
import { speakText, stopSpeaking } from './lib/voice';
import {
  applyDocumentAppearance,
  createConversation,
  exportConversationsJson,
  loadConversations,
  loadSettings,
  parseImportedConversations,
  saveConversations,
  saveSettings,
  type AppSettings,
  type AttachedDocument,
  type AttachedImage,
  type ChatMessage,
  type ChatMessageImage,
  type Conversation,
} from './lib/storage';

interface ApiHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
  images?: ChatMessageImage[];
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const existing = loadConversations();
    if (existing.length > 0) return existing;
    const initialSettings = loadSettings();
    return [
      createConversation(
        'general',
        initialSettings.defaultModel,
        initialSettings.lang
      ),
    ];
  });
  const [activeId, setActiveId] = useState<string>(() => conversations[0]?.id ?? '');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [voiceCallOpen, setVoiceCallOpen] = useState(false);
  const [attachedDocs, setAttachedDocs] = useState<AttachedDocument[]>([]);
  const [attachedImages, setAttachedImages] = useState<AttachedImage[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [runtimeKind, setRuntimeKind] = useState<'preview' | 'cloudflare'>('preview');
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const copy = COPY[settings.lang];

  useEffect(() => {
    applyDocumentAppearance(settings);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!isStreaming) {
      saveConversations(conversations);
      return;
    }
    const timer = window.setTimeout(() => {
      saveConversations(conversations);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [conversations, isStreaming]);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { runtime?: string } | null) => {
        if (data?.runtime === 'cloudflare-workers-ai') {
          setRuntimeKind('cloudflare');
        }
      })
      .catch(() => {
        // Ignore network errors on health check
      });
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  };

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? conversations[0];

  const updateConversation = (
    id: string,
    updater: (conv: Conversation) => Conversation
  ) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? updater(c) : c))
    );
  };

  const handleNewChat = () => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    const fresh = createConversation(
      activeConversation?.mode ?? 'general',
      settings.defaultModel,
      settings.lang
    );
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setAttachedDocs([]);
    setAttachedImages([]);
    setAttachmentError(null);
  };

  const handleDeleteChat = (id: string) => {
    if (id === activeId && isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fresh = createConversation(
          'general',
          settings.defaultModel,
          settings.lang
        );
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleClearAllChats = () => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    const fresh = createConversation(
      'general',
      settings.defaultModel,
      settings.lang
    );
    setConversations([fresh]);
    setActiveId(fresh.id);
    setAttachedDocs([]);
    setAttachedImages([]);
  };

  const handleExport = () => {
    const content = exportConversationsJson(conversations);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `urmia-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseImportedConversations(text);
      if (!imported || imported.length === 0) {
        showToast(copy.importError);
        return;
      }
      setConversations(imported);
      setActiveId(imported[0].id);
      showToast(copy.importSuccess);
    } catch {
      showToast(copy.importError);
    }
  };

  const handleAttachFiles = async (fileList: FileList | File[]) => {
    setAttachmentError(null);
    const files = Array.from(fileList);
    const parsedDocs: AttachedDocument[] = [];
    const parsedImgs: AttachedImage[] = [];

    for (const file of files) {
      try {
        if (isImageFile(file)) {
          const img = await parseUploadedImage(file);
          parsedImgs.push(img);
        } else {
          const doc = await parseUploadedFile(file);
          parsedDocs.push(doc);
        }
      } catch (err) {
        if (err instanceof DocumentParseError) {
          if (err.code === 'FILE_TOO_LARGE') {
            setAttachmentError(copy.fileTooLarge);
          } else if (err.code === 'PDF_READ_ERROR') {
            setAttachmentError(copy.pdfReadError);
          } else if (err.code === 'IMAGE_READ_ERROR') {
            setAttachmentError(copy.imageReadError);
          } else {
            setAttachmentError(copy.unsupportedFile);
          }
        } else {
          setAttachmentError(copy.unsupportedFile);
        }
      }
    }

    if (parsedDocs.length > 0) {
      setAttachedDocs((prev) => [...prev, ...parsedDocs]);
    }
    if (parsedImgs.length > 0) {
      setAttachedImages((prev) => [...prev, ...parsedImgs].slice(0, 4));
      if (activeConversation && !isVisionModel(activeConversation.model)) {
        updateConversation(activeConversation.id, (conv) => ({
          ...conv,
          model: DEFAULT_VISION_MODEL_ID,
        }));
        showToast(copy.visionAutoSwitched);
      }
    }
  };

  const streamAssistantReply = async (
    targetConversationId: string,
    historyForApi: ApiHistoryMessage[],
    mode: WorkspaceMode,
    model: string,
    docsForRequest: AttachedDocument[],
    assistantMessageId: string
  ): Promise<string | null> => {
    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi,
          mode,
          model,
          customPrompt: settings.customPrompt,
          lang: settings.lang,
          fastMode: settings.fastMode,
          documents: docsForRequest.map((d) => ({
            name: d.name,
            content: d.content,
          })),
        }),
      });

      if (!response.ok) {
        let errMessage = `HTTP ${response.status}`;
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) errMessage = errJson.error;
        } catch {
          // Fallback to status string
        }
        throw new Error(errMessage);
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('text/event-stream')) {
        throw new Error('Unexpected response from API endpoint (expected event stream).');
      }

      if (!response.body) {
        throw new Error('Empty response stream.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let rafId: number | null = null;

      const flushToState = () => {
        rafId = null;
        const snapshot = accumulated;
        updateConversation(targetConversationId, (conv) => ({
          ...conv,
          updatedAt: Date.now(),
          messages: conv.messages.map((m) =>
            m.id === assistantMessageId
              ? { ...m, content: snapshot, error: false }
              : m
          ),
        }));
      };

      const processSseLine = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) return;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') return;

        try {
          const parsed = JSON.parse(payload) as {
            text?: string;
            error?: string;
          };
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          if (parsed.text) {
            accumulated += parsed.text;
            if (rafId === null) {
              rafId = window.requestAnimationFrame(flushToState);
            }
          }
        } catch (innerErr) {
          if (innerErr instanceof Error && innerErr.message) {
            throw innerErr;
          }
        }
      };

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            processSseLine(line);
          }
        }
        buffer += decoder.decode();
        if (buffer.trim()) {
          for (const line of buffer.split('\n')) {
            processSseLine(line);
          }
        }
      } finally {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
        }
        if (accumulated) {
          flushToState();
        }
      }

      if (!accumulated.trim()) {
        throw new Error('Model returned an empty response. Please try again.');
      }

      return accumulated;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return null;
      }
      const message =
        error instanceof Error ? error.message : 'Unexpected error.';
      updateConversation(targetConversationId, (conv) => ({
        ...conv,
        updatedAt: Date.now(),
        messages: conv.messages.map((m) =>
          m.id === assistantMessageId
            ? {
                ...m,
                content: m.content ? `${m.content}\n\n${message}` : message,
                error: !m.content,
              }
            : m
        ),
      }));
      return null;
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleSendMessage = async (
    text: string,
    skipAutoSpeak = false
  ): Promise<string | null> => {
    if (!activeConversation || isStreaming) return null;

    stopSpeaking();

    const docsSnapshot = [...attachedDocs];
    const imagesSnapshot = [...attachedImages];
    setAttachedDocs([]);
    setAttachedImages([]);
    setAttachmentError(null);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      createdAt: Date.now(),
      documents: docsSnapshot.map((d) => ({
        name: d.name,
        charCount: d.content.length,
      })),
      images:
        imagesSnapshot.length > 0
          ? imagesSnapshot.map((img) => ({
              name: img.name,
              mimeType: img.mimeType,
              dataUrl: img.dataUrl,
            }))
          : undefined,
    };

    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    };

    const isFirstMessage = activeConversation.messages.length === 0;
    const derivedTitle = isFirstMessage
      ? text.replace(/\s+/g, ' ').trim().slice(0, 44)
      : activeConversation.title;

    const nextMessages = [...activeConversation.messages, userMsg, assistantMsg];

    updateConversation(activeConversation.id, (conv) => ({
      ...conv,
      title: derivedTitle,
      updatedAt: Date.now(),
      messages: nextMessages,
    }));

    const historyForApi: ApiHistoryMessage[] = [...activeConversation.messages, userMsg]
      .filter(
        (m) =>
          !m.error &&
          (m.content.trim().length > 0 || Boolean(m.images && m.images.length > 0))
      )
      .map((m) => ({
        role: m.role,
        content: m.content,
        images: m.images,
      }));

    const replyText = await streamAssistantReply(
      activeConversation.id,
      historyForApi,
      activeConversation.mode,
      activeConversation.model,
      docsSnapshot,
      assistantMsg.id
    );

    if (replyText && settings.autoSpeak && !skipAutoSpeak && !voiceCallOpen) {
      void speakText(replyText, settings.lang);
    }

    return replyText;
  };

  const handleRegenerateLast = async () => {
    if (!activeConversation || isStreaming) return;
    const msgs = activeConversation.messages;
    if (msgs.length < 2) return;

    const lastMsg = msgs[msgs.length - 1];
    if (lastMsg.role !== 'assistant') return;

    const trimmedHistory = msgs.slice(0, -1);
    const freshAssistant: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    };

    updateConversation(activeConversation.id, (conv) => ({
      ...conv,
      updatedAt: Date.now(),
      messages: [...trimmedHistory, freshAssistant],
    }));

    const historyForApi: ApiHistoryMessage[] = trimmedHistory
      .filter(
        (m) =>
          !m.error &&
          (m.content.trim().length > 0 || Boolean(m.images && m.images.length > 0))
      )
      .map((m) => ({
        role: m.role,
        content: m.content,
        images: m.images,
      }));

    await streamAssistantReply(
      activeConversation.id,
      historyForApi,
      activeConversation.mode,
      activeConversation.model,
      [],
      freshAssistant.id
    );
  };

  if (!activeConversation) {
    return null;
  }

  const runtimeLabel =
    runtimeKind === 'cloudflare'
      ? copy.runtimeCloudflareLabel
      : copy.runtimePreviewLabel;

  return (
    <div className="relative h-dvh w-full overflow-hidden text-slate-900 dark:text-slate-100">
      <ReactivePixelBackground theme={settings.theme} />

      <div className="pointer-events-none relative z-10 flex h-full w-full overflow-hidden">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          conversations={conversations}
          activeId={activeConversation.id}
          onSelect={setActiveId}
          onNewChat={handleNewChat}
          onDelete={handleDeleteChat}
          onClearAll={handleClearAllChats}
          onExport={handleExport}
          onImportFile={handleImportFile}
          copy={copy}
          lang={settings.lang}
        />

        <ChatWorkspace
          conversation={activeConversation}
          lang={settings.lang}
          theme={settings.theme}
          fastMode={settings.fastMode}
          autoSpeak={settings.autoSpeak}
          runtimeLabel={runtimeLabel}
          isStreaming={isStreaming}
          attachedDocs={attachedDocs}
          attachedImages={attachedImages}
          attachmentError={attachmentError}
          copy={copy}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onToggleLang={() =>
            setSettings((prev) => ({
              ...prev,
              lang: prev.lang === 'fa' ? 'en' : 'fa',
            }))
          }
          onToggleTheme={() =>
            setSettings((prev) => ({
              ...prev,
              theme: prev.theme === 'dark' ? 'light' : 'dark',
            }))
          }
          onToggleFastMode={() =>
            setSettings((prev) => ({
              ...prev,
              fastMode: !prev.fastMode,
            }))
          }
          onToggleAutoSpeak={() =>
            setSettings((prev) => {
              if (prev.autoSpeak) stopSpeaking();
              return { ...prev, autoSpeak: !prev.autoSpeak };
            })
          }
          onOpenVoiceCall={() => {
            stopSpeaking();
            setVoiceCallOpen(true);
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onModeChange={(mode) =>
            updateConversation(activeConversation.id, (conv) => ({
              ...conv,
              mode,
            }))
          }
          onModelChange={(model) =>
            updateConversation(activeConversation.id, (conv) => ({
              ...conv,
              model,
            }))
          }
          onAttachFiles={handleAttachFiles}
          onRemoveDoc={(id) =>
            setAttachedDocs((prev) => prev.filter((d) => d.id !== id))
          }
          onRemoveImage={(id) =>
            setAttachedImages((prev) => prev.filter((img) => img.id !== id))
          }
          onDismissAttachmentError={() => setAttachmentError(null)}
          onSendMessage={(text) => void handleSendMessage(text)}
          onStopStreaming={() => abortRef.current?.abort()}
          onRegenerateLast={() => void handleRegenerateLast()}
        />
      </div>

      <SettingsModal
        key={`${settingsOpen}-${settings.lang}-${settings.theme}-${settings.defaultModel}`}
        open={settingsOpen}
        settings={settings}
        copy={copy}
        onClose={() => setSettingsOpen(false)}
        onSave={(next) => {
          setSettings(next);
          updateConversation(activeConversation.id, (conv) => ({
            ...conv,
            model: next.defaultModel,
          }));
          showToast(COPY[next.lang].savedToast);
        }}
      />

      <VoiceChatModal
        open={voiceCallOpen}
        lang={settings.lang}
        isStreaming={isStreaming}
        lastAssistantReply={
          activeConversation.messages[activeConversation.messages.length - 1]?.role ===
          'assistant'
            ? activeConversation.messages[activeConversation.messages.length - 1]
                .content
            : ''
        }
        copy={copy}
        onSendVoiceMessage={(text) => handleSendMessage(text, true)}
        onClose={() => setVoiceCallOpen(false)}
      />

      {toast && (
        <div className="glass-3d-card fixed bottom-5 end-5 z-50 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-950 dark:text-white">
          {toast}
        </div>
      )}
    </div>
  );
}
