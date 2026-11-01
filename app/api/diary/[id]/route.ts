import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  const { id } = await params;

  try {
    const { title, content } = await req.json();
    const db = getDb();

    // Verify ownership
    const existing = db.prepare('SELECT * FROM diary_entries WHERE id = ? AND userId = ?').get(id, user.id);
    if (!existing) {
      return NextResponse.json({ error: 'Entry not found or access denied' }, { status: 404 });
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE diary_entries
      SET title = COALESCE(?, title),
          content = COALESCE(?, content),
          updatedAt = ?
      WHERE id = ?
    `).run(title, content, now, id);

    const updated = db.prepare('SELECT * FROM diary_entries WHERE id = ?').get(id);
    return NextResponse.json({ success: true, entry: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  const { id } = await params;

  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM diary_entries WHERE id = ? AND userId = ?').get(id, user.id);
    if (!existing) {
      return NextResponse.json({ error: 'Entry not found or access denied' }, { status: 404 });
    }

    db.prepare('DELETE FROM diary_entries WHERE id = ?').run(id);
    return NextResponse.json({ success: true, message: 'Diary entry deleted' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
