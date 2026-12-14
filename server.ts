import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  buildSystemInstruction,
  type AppLang,
  type WorkspaceMode,
} from './src/lib/models.ts';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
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

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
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
      .filter(
        (m) =>
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .slice(-14);

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'At least one non-empty message is required.' });
      return;
    }

    const contents = sanitizedMessages.map((msg, idx) => {
      const isLastUser = idx === sanitizedMessages.length - 1 && msg.role === 'user';
      const text = isLastUser && docsPrefix ? `${docsPrefix}${msg.content}` : msg.content;
      return {
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text }],
      };
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const abortController = new AbortController();
    req.on('close', () => {
      abortController.abort();
    });

    try {
      const ai = getGeminiClient();
      const useLiteModel = fastMode && mode === 'general' && documents.length === 0;
      const stream = await ai.models.generateContentStream({
        model: useLiteModel ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen',
        contents,
        config: useLiteModel
          ? { systemInstruction }
          : {
              systemInstruction,
              thinkingConfig: {
                thinkingLevel: fastMode ? ThinkingLevel.LOW : ThinkingLevel.MEDIUM,
              },
            },
      });

      for await (const chunk of stream) {
        if (abortController.signal.aborted) {
          break;
        }
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      if (!abortController.signal.aborted) {
        res.write('data: [DONE]\n\n');
      }
      res.end();
    } catch (error) {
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
