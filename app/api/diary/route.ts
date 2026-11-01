import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';
import crypto from 'crypto';

export async function GET() {
  const user = await getCurrentUser();
  if (user.role !== 'teen') {
    return NextResponse.json({ error: 'Diary is only accessible to teen account' }, { status: 403 });
  }

  const db = getDb();
  const entries = db.prepare(`
    SELECT * FROM diary_entries
    WHERE userId = ?
    ORDER BY createdAt DESC
  `).all(user.id);

  return NextResponse.json({ entries });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (user.role !== 'teen') {
    return NextResponse.json({ error: 'Diary is only accessible to teen account' }, { status: 403 });
  }

  try {
    const { title, content } = await req.json();
    if (!content || content.trim().length === 0) {
      return NextResponse.json({ error: 'Content cannot be empty' }, { status: 400 });
    }

    const db = getDb();
    const id = 'entry-' + crypto.randomUUID();
    const now = new Date().toISOString();
    const finalTitle = title?.trim() || `Journal Entry - ${new Date().toLocaleDateString()}`;

    db.prepare(`
      INSERT INTO diary_entries (id, userId, title, content, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, user.id, finalTitle, content.trim(), now, now);

    const entry = db.prepare('SELECT * FROM diary_entries WHERE id = ?').get(id);
    return NextResponse.json({ success: true, entry }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
