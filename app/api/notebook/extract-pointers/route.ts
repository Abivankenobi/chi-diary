import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { notes, subjectName } = await req.json();

  if (!notes || typeof notes !== 'string' || !notes.trim()) {
    return NextResponse.json({ pointers: [] });
  }

  // Extract high-yield revision bullet points from lines or sentences
  const lines = notes
    .split('\n')
    .map(l => l.trim().replace(/^[-*•0-9.)]+\s*/, ''))
    .filter(l => l.length > 8);

  const pointers = lines.length > 0 ? lines.slice(0, 4) : [notes.slice(0, 100)];

  return NextResponse.json({ pointers });
}
