import { NextRequest, NextResponse } from 'next/server';
import { callLLM } from '@/lib/llm/provider';
import { proxyToBackend } from '@/lib/backendProxy';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const proxied = await proxyToBackend(req, rawBody);
  if (proxied) return proxied;

  try {
    const { notes, subjectName, chapterName, conversationHistory } = JSON.parse(rawBody || '{}');

    let formattedChat = '';
    if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
      formattedChat = conversationHistory
        .filter((m: any) => m && m.content)
        .map((m: any) => `${(m.role || 'user').charAt(0).toUpperCase() + (m.role || 'user').slice(1)}: ${m.content}`)
        .join('\n');
    }

    const notesText = typeof notes === 'string' ? notes.trim() : '';

    if (!formattedChat && !notesText) {
      return NextResponse.json({ pointers: [] });
    }

    const systemPrompt =
      'You are an expert academic tutor. The student and companion just completed an interactive study lesson.\n' +
      'Extract 3 to 5 concise, high-value bullet pointers (core formulas, key definitions, important rules, conceptual facts) ' +
      'synthesizing what was taught and discussed so the student can review them later for quick revision.\n' +
      'Return ONLY a valid JSON list of strings, e.g. ["Pointer 1", "Pointer 2"]. Do not include markdown codeblocks or extra text.';

    let userPrompt = `Subject: ${subjectName || 'General Study'}\n`;
    if (chapterName) {
      userPrompt += `Chapter / Topic: ${chapterName}\n`;
    }
    if (formattedChat) {
      userPrompt += `\nLesson Dialogue Transcript:\n${formattedChat}\n`;
    }
    if (notesText) {
      userPrompt += `\nStudent Notes:\n${notesText}\n`;
    }

    try {
      const response = await callLLM({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.3,
        maxTokens: 500,
      });

      const raw = response.text.trim();
      const start = raw.indexOf('[');
      const end = raw.lastIndexOf(']');
      if (start !== -1 && end !== -1) {
        const parsed = JSON.parse(raw.slice(start, end + 1));
        if (Array.isArray(parsed) && parsed.length > 0) {
          return NextResponse.json({
            pointers: parsed.map((p: any) => String(p).trim()).filter(Boolean),
          });
        }
      }
    } catch (llmErr) {
      console.warn('[extract-pointers] LLM call failed or produced invalid JSON, using sentence fallback:', llmErr);
    }

    // Dynamic fallback: extract key sentences or lines from dialogue & notes
    const combined = `${notesText}\n${formattedChat}`;
    const lines = combined
      .split('\n')
      .map((l) => l.trim().replace(/^[-*•0-9.)]+\s*/, ''))
      .filter((l) => l.length > 12 && !l.startsWith('User:') && !l.startsWith('Assistant:'));

    let pointers = lines.slice(0, 4);
    if (pointers.length === 0) {
      const sentences = combined
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 15 && !s.startsWith('User:') && !s.startsWith('Assistant:'));
      pointers = sentences.slice(0, 4);
    }

    if (pointers.length === 0) {
      pointers = [`Review key concepts and formulas from ${chapterName || 'this study session'}.`];
    }

    return NextResponse.json({ pointers });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to extract pointers' }, { status: 500 });
  }
}

