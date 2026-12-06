import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';
import { proxyToBackend } from '@/lib/backendProxy';

export async function GET(req: NextRequest) {
  const proxied = await proxyToBackend(req);
  if (proxied) return proxied;

  const user = await getCurrentUser();
  const searchParams = req.nextUrl.searchParams;
  const subjectId = searchParams.get('subjectId');
  const subjectNumber = searchParams.get('subjectNumber');

  const db = getDb();
  let row: any = null;

  if (subjectId || subjectNumber) {
    const num = subjectNumber ? parseInt(subjectNumber, 10) : -1;
    row = db.prepare(`
      SELECT * FROM notebook_entries
      WHERE userId = ? AND (subjectId = ? OR subjectNumber = ?)
      ORDER BY createdAt DESC LIMIT 1
    `).get(user.id, subjectId || '', num);
  } else {
    row = db.prepare(`
      SELECT * FROM notebook_entries
      WHERE userId = ? ORDER BY createdAt DESC LIMIT 1
    `).get(user.id);
  }

  if (!row) {
    return NextResponse.json({ success: true, revision: null });
  }

  let pointers: string[] = [];
  try {
    pointers = typeof row.keyPointers === 'string' ? JSON.parse(row.keyPointers) : row.keyPointers;
  } catch {
    pointers = [row.keyPointers];
  }

  return NextResponse.json({
    success: true,
    revision: {
      id: row.id,
      subjectId: row.subjectId,
      subjectNumber: row.subjectNumber,
      subjectName: row.subjectName,
      sessionTitle: row.sessionTitle,
      keyPointers: pointers,
      sessionNotes: row.sessionNotes,
      createdAt: row.createdAt,
    },
  });
}
