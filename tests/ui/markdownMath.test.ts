import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import MarkdownMath, { normalizeLatexDelimiters } from '@/components/shared/MarkdownMath';

describe('normalizeLatexDelimiters', () => {
  it('converts display \\[...\\] and inline \\(...\\) delimiters outside code spans', () => {
    const input = 'Energy is \\(E = mc^2\\) and block \\[KE = \\frac{1}{2}mv^2\\] while code `\\(x\\)` stays raw.';
    const out = normalizeLatexDelimiters(input);
    expect(out).toContain('$E = mc^2$');
    expect(out).toContain('$$\nKE = \\frac{1}{2}mv^2\n$$');
    expect(out).toContain('`\\(x\\)`');
  });

  it('leaves fenced code blocks untouched', () => {
    const input = 'Text \\(a+b\\)\n```tex\n\\[x = 1\\]\n```';
    const out = normalizeLatexDelimiters(input);
    expect(out).toContain('Text $a+b$');
    expect(out).toContain('```tex\n\\[x = 1\\]\n```');
  });
});

describe('MarkdownMath rendering', () => {
  it('renders Markdown emphasis and lists without raw asterisks alongside KaTeX formulas', () => {
    const sample = [
      '### Work-Energy Principle',
      '',
      'Here is **kinetic energy** and *net work*:',
      '',
      '* Formula: \\(W_{\\text{net}} = \\Delta KE\\)',
      '* Block equation:',
      '',
      '\\[KE = \\frac{1}{2} m v^2\\]',
    ].join('\n');

    const html = renderToStaticMarkup(React.createElement(MarkdownMath, { content: sample }));
    expect(html).toContain('<strong class="font-bold">kinetic energy</strong>');
    expect(html).toContain('<em class="italic">net work</em>');
    expect(html).toContain('<ul');
    expect(html).toContain('<li');
    expect(html).toContain('class="katex"');
    expect(html).toContain('class="katex-display"');
    expect(html).not.toContain('**kinetic energy**');
    expect(html).not.toContain('* Formula:');
  });
});
