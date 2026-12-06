import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const searchParams = req.nextUrl.searchParams;
  const db = getDb();

  let targetUserId = searchParams.get('userId');
  if (!targetUserId) {
    if (user.role === 'parent') {
      const linkedChild = db.prepare("SELECT id FROM users WHERE parentId = ? OR familyCode = ?").get(user.id, user.familyCode || '') as any;
      targetUserId = linkedChild?.id || 'teen-1';
    } else {
      targetUserId = user.id;
    }
  }

  const rows = db.prepare(
    'SELECT * FROM study_subjects WHERE userId = ? ORDER BY subjectNumber ASC'
  ).all(targetUserId);

  return NextResponse.json({ subjects: rows });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (user.role !== 'parent') {
    return NextResponse.json({ error: 'Only parents can configure study subjects' }, { status: 403 });
  }

  const { subjects } = await req.json();
  const searchParams = req.nextUrl.searchParams;
  const db = getDb();

  let targetUserId = searchParams.get('userId');
  if (!targetUserId) {
    const linkedChild = db.prepare("SELECT id FROM users WHERE parentId = ? OR familyCode = ?").get(user.id, user.familyCode || '') as any;
    targetUserId = linkedChild?.id || 'teen-1';
  }

  const now = new Date().toISOString();

  const insertStmt = db.prepare(`
    INSERT OR REPLACE INTO study_subjects (
      id, userId, subjectNumber, name, targetGoal, color, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, COALESCE((SELECT createdAt FROM study_subjects WHERE id = ?), ?), ?)
  `);

  const tx = db.transaction((subjs: any[]) => {
    for (const subj of subjs) {
      const sId = subj.id || `subj-${subj.subjectNumber}`;
      insertStmt.run(
        sId,
        targetUserId,
        subj.subjectNumber,
        (subj.name || '').trim(),
        (subj.targetGoal || '').trim(),
        subj.color || 'emerald',
        sId,
        now,
        now
      );
    }
  });

  tx(subjects || []);

  // Ask the backend to build a chapter pathway for any subject that doesn't have one yet.
  // Fire-and-forget: the learning tree also generates on first view, this just removes the wait.
  const toPrepare = ((subjects || []) as { subjectNumber?: number; name?: string; targetGoal?: string }[])
    .map((s) => ({
      subjectNumber: s.subjectNumber,
      name: (s.name || '').trim(),
      targetGoal: (s.targetGoal || '').trim(),
    }))
    .filter((s) => s.name);
  if (toPrepare.length > 0) {
    const backendUrl = process.env.BACKEND_URL || 'http://127.0.0.1:8000';
    fetch(`${backendUrl}/api/learning-journey/curriculum`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        cookie: req.headers.get('cookie') || '',
      },
      body: JSON.stringify({ subjects: toPrepare, userId: targetUserId }),
    }).catch((err) => console.error('Failed to queue curriculum generation:', err));
  }

  const updated = db.prepare(
    'SELECT * FROM study_subjects WHERE userId = ? ORDER BY subjectNumber ASC'
  ).all(targetUserId);

  return NextResponse.json({ success: true, subjects: updated });
}
