import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  copyLabel: string;
  copiedLabel: string;
}

function CodeBlock({
  language,
  code,
  copyLabel,
  copiedLabel,
}: {
  language: string;
  code: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      dir="ltr"
      className="glass-3d-input my-3 overflow-hidden rounded-xl text-left"
    >
      <div className="glass-3d-panel flex items-center justify-between border-b px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200">
        <span className="font-mono font-medium lowercase">
          {language || 'text'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="glass-3d-btn inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{copiedLabel}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>{copyLabel}</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 text-[13px] leading-relaxed text-slate-900 dark:text-slate-100">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({
  content,
  copyLabel,
  copiedLabel,
}: MarkdownRendererProps) {
  return (
    <div className="space-y-3 text-[15px] leading-7 text-slate-900 dark:text-slate-100 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-pixel mt-4 mb-2 text-xl font-bold text-slate-950 dark:text-white">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-pixel mt-4 mb-2 text-lg font-semibold text-slate-950 dark:text-white">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-pixel mt-3 mb-1.5 text-base font-semibold text-slate-950 dark:text-white">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="leading-7">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc ps-5 space-y-1.5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ps-5 space-y-1.5 tabular-nums">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-7">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="glass-3d-input my-3 rounded-xl px-4 py-2.5 text-slate-800 dark:text-slate-200">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 underline underline-offset-4 hover:text-blue-700 dark:hover:text-blue-300"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="glass-3d-input my-3 overflow-x-auto rounded-xl">
              <table className="w-full border-collapse text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="glass-3d-panel text-slate-900 dark:text-slate-100">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-slate-200 dark:border-slate-800 px-3 py-2 text-start font-semibold">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-slate-200/70 dark:border-slate-800/70 px-3 py-2 tabular-nums">
              {children}
            </td>
          ),
          hr: () => (
            <hr className="my-4 border-slate-200 dark:border-slate-800" />
          ),
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }: { className?: string; children?: ReactNode }) => {
            const match = /language-(\w+)/.exec(className || '');
            const text = String(children ?? '').replace(/\n$/, '');
            const isBlock = Boolean(match) || text.includes('\n');

            if (isBlock) {
              return (
                <CodeBlock
                  language={match?.[1] ?? ''}
                  code={text}
                  copyLabel={copyLabel}
                  copiedLabel={copiedLabel}
                />
              );
            }

            return (
              <code
                dir="ltr"
                className="inline-block rounded border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 px-1.5 py-0.5 font-mono text-[13px] text-slate-900 dark:text-slate-100"
              >
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
