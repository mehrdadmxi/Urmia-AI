import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, type Part } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  buildSystemInstruction,
  type AppLang,
  type WorkspaceMode,
} from './src/lib/models.ts';

interface ChatImageInput {
  name?: string;
  mimeType?: string;
  dataUrl: string;
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
  images?: ChatImageInput[];
}

interface DocumentContextInput {
  name: string;
  content: string;
}

interface ChatRequestBody {
  messages: ChatMessageInput[];
  mode?: WorkspaceMode;
  model?: string;
  customPrompt?: string;
  lang?: AppLang;
  fastMode?: boolean;
  documents?: DocumentContextInput[];
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

function parseDataUrl(
  dataUrl: string,
  fallbackMime = 'image/jpeg'
): { mimeType: string; data: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl.trim());
  if (!match) return null;
  return {
    mimeType: match[1] || fallbackMime,
    data: match[2],
  };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

function getAudioClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAudioAi;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      runtime: 'node-gemini',
    });
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as ChatRequestBody | undefined;
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Messages array is required.' });
      return;
    }

    const mode: WorkspaceMode =
      body.mode === 'coding' || body.mode === 'document' ? body.mode : 'general';
    const lang: AppLang = body.lang === 'en' ? 'en' : 'fa';
    const fastMode = body.fastMode !== false;

    const systemInstruction = buildSystemInstruction({
      mode,
      customPrompt: body.customPrompt,
      lang,
      fastMode,
    });

    const documents = Array.isArray(body.documents) ? body.documents : [];
    const docsPrefix =
      documents.length > 0
        ? `[Attached Documents]\n${documents
            .map(
              (doc, idx) =>
                `--- Document ${idx + 1}: ${doc.name} ---\n${doc.content.slice(0, 32000)}`
            )
            .join('\n\n')}\n[End Attached Documents]\n\n`
        : '';

    const sanitizedMessages = body.messages
      .filter((m) => {
        const hasText = typeof m.content === 'string' && m.content.trim().length > 0;
        const hasImgs = Array.isArray(m.images) && m.images.length > 0;
        return (m.role === 'user' || m.role === 'assistant') && (hasText || hasImgs);
      })
      .slice(-14);

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'At least one non-empty message is required.' });
      return;
    }

    // Keep inline image payloads on at most the 2 most recent image-bearing user messages
    const imageMsgIndices = sanitizedMessages
      .map((m, idx) => (m.role === 'user' && Array.isArray(m.images) && m.images.length > 0 ? idx : -1))
      .filter((idx) => idx >= 0);
    const activeImageIndexSet = new Set(imageMsgIndices.slice(-2));
    const hasAnyImages = activeImageIndexSet.size > 0;

    const contents = sanitizedMessages.map((msg, idx) => {
      const isLastUser = idx === sanitizedMessages.length - 1 && msg.role === 'user';
      const baseText =
        msg.content.trim() ||
        (lang === 'fa' ? 'این تصویر را با جزئیات تحلیل کن.' : 'Analyze this image in detail.');
      const text = isLastUser && docsPrefix ? `${docsPrefix}${baseText}` : baseText;

      const parts: Part[] = [];
      if (activeImageIndexSet.has(idx) && Array.isArray(msg.images)) {
        for (const img of msg.images.slice(0, 4)) {
          const parsed = parseDataUrl(img.dataUrl, img.mimeType || 'image/jpeg');
          if (parsed) {
            parts.push({
              inlineData: {
                mimeType: parsed.mimeType,
                data: parsed.data,
              },
            });
          }
        }
      }
      parts.push({ text });

      return {
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts,
      };
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const abortController = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    try {
      const ai = getGeminiClient();
      const useLiteModel =
        fastMode && mode === 'general' && documents.length === 0 && !hasAnyImages;
      const stream = await ai.models.generateContentStream({
        model: useLiteModel ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen',
        contents,
        config: useLiteModel
          ? { systemInstruction, abortSignal: abortController.signal }
          : {
              systemInstruction,
              abortSignal: abortController.signal,
              thinkingConfig: {
                thinkingLevel: fastMode ? ThinkingLevel.LOW : ThinkingLevel.MEDIUM,
              },
            },
      });

      let emittedAnyText = false;
      for await (const chunk of stream) {
        if (abortController.signal.aborted) {
          break;
        }
        const text = chunk.text;
        if (text) {
          emittedAnyText = true;
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      if (!abortController.signal.aborted) {
        if (!emittedAnyText) {
          res.write(
            `data: ${JSON.stringify({ error: 'Model returned an empty response.' })}\n\n`
          );
        }
        res.write('data: [DONE]\n\n');
      }
      res.end();
    } catch (error) {
      if (abortController.signal.aborted) {
        if (!res.writableEnded) res.end();
        return;
      }
      const message =
        error instanceof Error ? error.message : 'Failed to generate AI response.';
      if (!res.headersSent) {
        res.status(500).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.write('data: [DONE]\n\n');
        res.end();
      }
    }
  });

  app.post('/api/voice/transcribe', async (req, res) => {
    const body = req.body as
      | { audioBase64?: string; mimeType?: string; lang?: AppLang }
      | undefined;
    const audioBase64 = body?.audioBase64?.trim();
    if (!audioBase64) {
      res.status(400).json({ error: 'audioBase64 is required.' });
      return;
    }

    const mimeType = body?.mimeType?.trim() || 'audio/webm';
    const lang: AppLang = body?.lang === 'en' ? 'en' : 'fa';

    try {
      const audioAi = getAudioClient();
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text:
              lang === 'fa'
                ? 'Transcribe this spoken audio accurately in Persian or English. Return only the spoken text without timestamps or extra commentary.'
                : 'Transcribe this spoken audio accurately. Return only the spoken text without timestamps or extra commentary.',
          },
        ],
        store: false,
      });
      res.json({ text: (interaction.output_text ?? '').trim() });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Audio transcription failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/voice/tts', async (req, res) => {
    const body = req.body as { text?: string; lang?: AppLang } | undefined;
    const text = body?.text?.trim();
    if (!text) {
      res.status(400).json({ error: 'text is required.' });
      return;
    }

    const lang: AppLang = body?.lang === 'en' ? 'en' : 'fa';

    try {
      const audioAi = getAudioClient();
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: text.slice(0, 2000),
            annotations: [
              {
                type: 'speech_metadata',
                style:
                  lang === 'fa'
                    ? 'Clear, natural, warm Persian conversational assistant'
                    : 'Clear, natural, warm conversational assistant',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: lang === 'fa' ? 'fa-IR' : 'en-US',
              voice: 'Kore',
            },
          ],
        },
        store: false,
      });

      const base64Audio = interaction.output_audio?.data;
      if (!base64Audio) {
        res.json({ mode: 'browser' });
        return;
      }

      res.json({
        mode: 'wav',
        mimeType: interaction.output_audio?.mime_type || 'audio/wav',
        audioBase64: base64Audio,
      });
    } catch {
      res.json({ mode: 'browser' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Urmia AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
