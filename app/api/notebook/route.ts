import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';
import { calculateLevel } from '@/lib/gamification';
import { proxyToBackend } from '@/lib/backendProxy';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  const proxied = await proxyToBackend(req);
  if (proxied) return proxied;

  try {
    let targetUserId = 'teen-1';
    try {
      const user = await getCurrentUser();
      targetUserId = user.role === 'teen' ? user.id : 'teen-1';
    } catch {
      targetUserId = 'teen-1';
    }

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
      `).all(targetUserId, subjectId, isNum ? parseInt(subjectId, 10) : -1, limit);
    } else {
      rows = db.prepare(`
        SELECT * FROM notebook_entries
        WHERE userId = ? ORDER BY createdAt DESC LIMIT ?
      `).all(targetUserId, limit);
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
  } catch (err: any) {
    console.error('Failed to list notebook entries:', err);
    return NextResponse.json({ entries: [], error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const proxied = await proxyToBackend(req, rawBody);
  if (proxied) return proxied;

  try {
    let targetUserId = 'teen-1';
    try {
      const user = await getCurrentUser();
      targetUserId = user.role === 'teen' ? user.id : 'teen-1';
    } catch {
      targetUserId = 'teen-1';
    }

    const {
      subjectId,
      subjectNumber,
      subjectName,
      sessionTitle,
      keyPointers,
      sessionNotes,
      durationMinutes,
    } = JSON.parse(rawBody || '{}');

    const title = (sessionTitle || '').trim() || `${subjectName || 'Study'} Session Notes`;

    const db = getDb();
    const entryId = 'note-' + crypto.randomUUID();
    const now = new Date().toISOString();

    // Check study hours status
    const sched = db.prepare('SELECT * FROM study_schedules WHERE userId = ?').get(targetUserId) as any;
    const isStudyHoursActive = Boolean(sched?.activeNowOverride || sched?.enabled);
    const multiplier = isStudyHoursActive ? (sched?.bonusStarMultiplier || 2) : 1;
    const starsEarned = 2 * multiplier;
    const scoreEarned = (isStudyHoursActive ? 50 : 20) + 10;

    let cleanPointers = Array.isArray(keyPointers)
      ? keyPointers.filter(p => typeof p === 'string' && p.trim().length > 0)
      : [];
    if (cleanPointers.length === 0) {
      cleanPointers = [`Completed focused study and practice session on ${title}.`];
    }

  db.prepare(`
    INSERT INTO notebook_entries (
      id, userId, subjectId, subjectNumber, subjectName, sessionTitle,
      keyPointers, sessionNotes, durationMinutes, duringStudyHours, starsEarned, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    entryId,
    targetUserId,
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
  const profile = db.prepare('SELECT * FROM gamification_profiles WHERE userId = ?').get(targetUserId) as any;
  const currentStreak = (profile?.currentStreak || 3);
  const totalStars = (profile?.stars || 8) + starsEarned;
  const totalScore = (profile?.score || 120) + scoreEarned;
  const levelInfo = calculateLevel(totalScore);

  db.prepare(`
    UPDATE gamification_profiles
    SET score = ?, stars = ?, level = ?, levelTitle = ?, updatedAt = ?
    WHERE userId = ?
  `).run(totalScore, totalStars, levelInfo.level, levelInfo.levelTitle, now, targetUserId);

  // Record study event
  db.prepare(`
    INSERT INTO study_events (id, userId, eventType, duringStudyHours, starsEarned, scoreEarned, streakIncremented, details, createdAt)
    VALUES (?, ?, 'study_notebook_session', ?, ?, ?, 0, ?, ?)
  `).run(
    'evt-' + crypto.randomUUID(),
    targetUserId,
    isStudyHoursActive ? 1 : 0,
    starsEarned,
    scoreEarned,
    `Studied ${subjectName}: '${sessionTitle}' (+${cleanPointers.length} revision pointers)`,
    now
  );

  // Complete daily quest for explaining concepts / writing notes
  try {
    // Quests are assigned by the backend using the local calendar date, so match on that (not UTC).
    const d = new Date();
    const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    db.prepare(`
      UPDATE learning_quests
      SET isCompleted = 1, currentProgress = 1, completedAt = ?
      WHERE userId = ? AND questType = 'explain_concept' AND assignedDate = ? AND isCompleted = 0
    `).run(now, targetUserId, todayStr);
    // A study session of 15+ minutes completes the "focus sprint" quest
    if ((Number(durationMinutes) || 25) >= 15) {
      db.prepare(`
        UPDATE learning_quests
        SET isCompleted = 1, currentProgress = 1, completedAt = ?
        WHERE userId = ? AND questType = 'focus_sprint' AND assignedDate = ? AND isCompleted = 0
      `).run(now, targetUserId, todayStr);
    }
  } catch {}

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
  } catch (err: any) {
    console.error('Failed to create notebook entry:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
