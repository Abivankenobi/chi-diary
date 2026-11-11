import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const searchParams = req.nextUrl.searchParams;
  const subjectId = searchParams.get('subjectId');
  const limit = parseInt(searchParams.get('limit') || '50', 10);

  const db = getDb();
  let rows: any[];

  if (subjectId) {
    const isNum = !isNaN(parseInt(subjectId, 10));
    rows = db.prepare(`
      SELECT * FROM notebook_entries
      WHERE userId = ? AND (subjectId = ? OR subjectNumber = ?)
      ORDER BY createdAt DESC LIMIT ?
    `).all(user.id, subjectId, isNum ? parseInt(subjectId, 10) : -1, limit);
  } else {
    rows = db.prepare(`
      SELECT * FROM notebook_entries
      WHERE userId = ? ORDER BY createdAt DESC LIMIT ?
    `).all(user.id, limit);
  }

  const entries = rows.map(r => {
    let pointers: string[] = [];
    try {
      pointers = typeof r.keyPointers === 'string' ? JSON.parse(r.keyPointers) : r.keyPointers;
    } catch {
      pointers = [r.keyPointers];
    }
    return { ...r, keyPointers: pointers };
  });

  return NextResponse.json({ entries });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (user.role !== 'teen') {
    return NextResponse.json({ error: 'Notebook is accessible to student accounts' }, { status: 403 });
  }

  const {
    subjectId,
    subjectNumber,
    subjectName,
    sessionTitle,
    keyPointers,
    sessionNotes,
    durationMinutes,
  } = await req.json();

  if (!sessionTitle || !sessionTitle.trim()) {
    return NextResponse.json({ error: 'Session title is required' }, { status: 400 });
  }

  const db = getDb();
  const entryId = 'note-' + crypto.randomUUID();
  const now = new Date().toISOString();

  // Check study hours status
  const sched = db.prepare('SELECT * FROM study_schedules WHERE userId = ?').get(user.id) as any;
  const isStudyHoursActive = Boolean(sched?.activeNowOverride || sched?.enabled);
  const multiplier = isStudyHoursActive ? (sched?.bonusStarMultiplier || 2) : 1;
  const starsEarned = 2 * multiplier;
  const scoreEarned = (isStudyHoursActive ? 50 : 20) + 10;

  const cleanPointers = Array.isArray(keyPointers)
    ? keyPointers.filter(p => typeof p === 'string' && p.trim().length > 0)
    : [];

  db.prepare(`
    INSERT INTO notebook_entries (
      id, userId, subjectId, subjectNumber, subjectName, sessionTitle,
      keyPointers, sessionNotes, durationMinutes, duringStudyHours, starsEarned, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    entryId,
    user.id,
    subjectId || `subj-${subjectNumber || 1}`,
    subjectNumber || 1,
    (subjectName || 'Study').trim(),
    sessionTitle.trim(),
    JSON.stringify(cleanPointers),
    (sessionNotes || '').trim(),
    durationMinutes || 25,
    isStudyHoursActive ? 1 : 0,
    starsEarned,
    now,
    now
  );

  // Update gamification profile
  const profile = db.prepare('SELECT * FROM gamification_profiles WHERE userId = ?').get(user.id) as any;
  const currentStreak = (profile?.currentStreak || 3);
  const totalStars = (profile?.stars || 8) + starsEarned;
  const totalScore = (profile?.score || 120) + scoreEarned;

  db.prepare(`
    UPDATE gamification_profiles
    SET score = ?, stars = ?, updatedAt = ?
    WHERE userId = ?
  `).run(totalScore, totalStars, now, user.id);

  // Record study event
  db.prepare(`
    INSERT INTO study_events (id, userId, eventType, duringStudyHours, starsEarned, scoreEarned, streakIncremented, details, createdAt)
    VALUES (?, ?, 'study_notebook_session', ?, ?, ?, 0, ?, ?)
  `).run(
    'evt-' + crypto.randomUUID(),
    user.id,
    isStudyHoursActive ? 1 : 0,
    starsEarned,
    scoreEarned,
    `Studied ${subjectName}: '${sessionTitle}' (+${cleanPointers.length} revision pointers)`,
    now
  );

  const entry = db.prepare('SELECT * FROM notebook_entries WHERE id = ?').get(entryId) as any;
  entry.keyPointers = cleanPointers;

  const reward = {
    success: true,
    duringStudyHours: isStudyHoursActive,
    starsEarned,
    scoreEarned,
    currentStreak,
    totalStars,
    totalScore,
    message: isStudyHoursActive
      ? `⭐ You earned ${starsEarned} Stars (${multiplier}x Study Hours Bonus!) and +${scoreEarned} XP! Study Streak: ${currentStreak} days 🔥`
      : `⭐ You earned ${starsEarned} Stars and +${scoreEarned} XP!`,
  };

  return NextResponse.json({ success: true, entry, reward });
}
