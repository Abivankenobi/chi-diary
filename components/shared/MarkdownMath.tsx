'use client';

import React from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export type MarkdownMathVariant = 'assistant' | 'user' | 'mentor';

interface MarkdownMathProps {
  content: string;
  variant?: MarkdownMathVariant;
  className?: string;
}

/**
 * Normalize common LLM LaTeX delimiters (`\[...\]` and `\(...\)`) into
 * remark-math compatible `$...$` / `$$...$$`, while leaving fenced code
 * blocks and inline code spans untouched.
 */
export function normalizeLatexDelimiters(raw: string): string {
  if (!raw) return '';

  // Split by fenced code blocks (```...```) or inline code (`...`)
  const codeOrTextSegments = raw.split(/(```[\s\S]*?```|`[^`\n]+`)/g);

  return codeOrTextSegments
    .map((segment, index) => {
      // Odd indices are captured code segments; leave verbatim
      if (index % 2 === 1) return segment;

      // Display math: \[ ... \] -> \n$$\n ... \n$$\n
      let out = segment.replace(/\\\[([\s\S]*?)\\\]/g, (_match, expr: string) => {
        const trimmed = expr.trim();
        return `\n$$\n${trimmed}\n$$\n`;
      });

      // Inline math: \( ... \) -> $ ... $
      out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_match, expr: string) => {
        return `$${expr.trim()}$`;
      });

      return out;
    })
    .join('');
}

function buildComponents(variant: MarkdownMathVariant): Components {
  const isUser = variant === 'user';
  const isMentor = variant === 'mentor';

  const linkClass = isUser
    ? 'underline font-semibold text-white/95 hover:text-white break-words'
    : 'underline font-semibold text-[#15803D] hover:text-[#166534] break-words';

  const inlineCodeClass = isUser
    ? 'px-1.5 py-0.5 rounded-md bg-white/20 text-white font-mono text-[0.88em]'
    : isMentor
    ? 'px-1.5 py-0.5 rounded-md bg-amber-900/10 text-[#78350F] font-mono text-[0.88em]'
    : 'px-1.5 py-0.5 rounded-md bg-stone-200/75 text-[#1F2937] font-mono text-[0.88em]';

  const preClass = isUser
    ? 'my-2.5 p-3 rounded-xl bg-black/25 text-white overflow-x-auto text-xs font-mono leading-relaxed'
    : 'my-2.5 p-3 rounded-xl bg-[#111827] text-stone-100 overflow-x-auto text-xs font-mono leading-relaxed border border-stone-800';

  const blockquoteClass = isUser
    ? 'my-2.5 pl-3 border-l-3 border-white/60 text-white/90 italic'
    : isMentor
    ? 'my-2.5 pl-3 border-l-3 border-amber-500/70 text-[#78350F] bg-amber-100/40 py-1 pr-2 rounded-r-lg'
    : 'my-2.5 pl-3 border-l-3 border-[#15803D]/50 text-[#374151] bg-stone-50 py-1 pr-2 rounded-r-lg';

  const tableBorderClass = isUser ? 'border-white/30' : 'border-stone-200';
  const thBgClass = isUser ? 'bg-white/15 text-white' : 'bg-stone-100 text-[#1F2937]';

  return {
    p: ({ children }) => <p className="my-1.5 first:mt-0 last:mb-0 leading-relaxed">{children}</p>,
    h1: ({ children }) => (
      <h3 className="text-base sm:text-lg font-heading font-black mt-3.5 mb-1.5 first:mt-0 leading-snug">
        {children}
      </h3>
    ),
    h2: ({ children }) => (
      <h4 className="text-sm sm:text-base font-heading font-black mt-3 mb-1.5 first:mt-0 leading-snug">
        {children}
      </h4>
    ),
    h3: ({ children }) => (
      <h5 className="text-xs sm:text-sm font-heading font-extrabold mt-2.5 mb-1 first:mt-0 leading-snug">
        {children}
      </h5>
    ),
    h4: ({ children }) => (
      <h6 className="text-xs sm:text-sm font-heading font-bold mt-2 mb-1 first:mt-0 leading-snug">
        {children}
      </h6>
    ),
    ul: ({ children }) => <ul className="list-disc pl-5 my-2 space-y-1 marker:opacity-75">{children}</ul>,
    ol: ({ children }) => <ol className="list-decimal pl-5 my-2 space-y-1 marker:font-semibold">{children}</ol>,
    li: ({ children }) => <li className="leading-relaxed [&>p]:my-0.5">{children}</li>,
    strong: ({ children }) => <strong className="font-bold">{children}</strong>,
    em: ({ children }) => <em className="italic">{children}</em>,
    blockquote: ({ children }) => <blockquote className={blockquoteClass}>{children}</blockquote>,
    hr: () => <hr className={`my-3 border-t ${tableBorderClass}`} />,
    a: ({ href, children }) => (
      <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {children}
      </a>
    ),
    pre: ({ children }) => <pre className={preClass}>{children}</pre>,
    code: ({ className: codeClassName, children, ...rest }) => {
      const isBlock = Boolean(codeClassName && /language-/.test(codeClassName));
      if (isBlock) {
        return (
          <code className={`${codeClassName || ''} font-mono text-xs`} {...rest}>
            {children}
          </code>
        );
      }
      return (
        <code className={inlineCodeClass} {...rest}>
          {children}
        </code>
      );
    },
    table: ({ children }) => (
      <div className={`my-2.5 overflow-x-auto rounded-xl border ${tableBorderClass}`}>
        <table className="w-full text-left border-collapse text-xs">{children}</table>
      </div>
    ),
    thead: ({ children }) => <thead>{children}</thead>,
    tbody: ({ children }) => <tbody className={`divide-y ${tableBorderClass}`}>{children}</tbody>,
    tr: ({ children }) => <tr className={`divide-x ${tableBorderClass}`}>{children}</tr>,
    th: ({ children }) => <th className={`px-3 py-2 font-heading font-bold ${thBgClass}`}>{children}</th>,
    td: ({ children }) => <td className="px-3 py-2 align-top">{children}</td>,
  };
}

export default function MarkdownMath({
  content,
  variant = 'assistant',
  className = '',
}: MarkdownMathProps) {
  const normalized = normalizeLatexDelimiters(content);
  const components = React.useMemo(() => buildComponents(variant), [variant]);

  return (
    <div className={`markdown-math min-w-0 break-words ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
        components={components}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
