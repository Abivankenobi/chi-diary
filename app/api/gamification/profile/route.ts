import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';
import { calculateLevel } from '@/lib/gamification';
import { proxyToBackend } from '@/lib/backendProxy';

export async function GET(req: NextRequest) {
  const proxied = await proxyToBackend(req);
  if (proxied) return proxied;

  const user = await getCurrentUser();
  const searchParams = req.nextUrl.searchParams;
  const targetUserId = (user.role === 'parent' && searchParams.get('userId')) || (user.role === 'parent' ? 'teen-1' : user.id);

  const db = getDb();

  // Get or seed profile
  let profile = db.prepare('SELECT * FROM gamification_profiles WHERE userId = ?').get(targetUserId) as any;
  const now = new Date().toISOString();

  if (!profile) {
    const today = new Date().toISOString().slice(0, 10);
    db.prepare(`
      INSERT INTO gamification_profiles (userId, score, stars, currentStreak, longestStreak, lastStudyDate, level, levelTitle, updatedAt)
      VALUES (?, 140, 8, 3, 4, ?, 2, 'Focus Explorer 🌿', ?)
    `).run(targetUserId, today, now);
    profile = db.prepare('SELECT * FROM gamification_profiles WHERE userId = ?').get(targetUserId) as any;
  }

  // Get study schedule
  let schedule = db.prepare('SELECT * FROM study_schedules WHERE userId = ?').get(targetUserId) as any;
  if (!schedule) {
    db.prepare(`
      INSERT INTO study_schedules (id, userId, enabled, startHour, startMinute, endHour, endMinute, activeDays, studyGoalMinutes, bonusStarMultiplier, activeNowOverride, parentNote, updatedAt)
      VALUES (?, ?, 1, 16, 0, 19, 0, ?, 45, 2, 1, 'Parent Mandated Study Hours: 4:00 PM – 7:00 PM. 2x Stars and Streak Rewards active!', ?)
    `).run('sched-' + targetUserId, targetUserId, JSON.stringify(['mon', 'tue', 'wed', 'thu', 'fri']), now);
    schedule = db.prepare('SELECT * FROM study_schedules WHERE userId = ?').get(targetUserId) as any;
  }

  if (typeof schedule.activeDays === 'string') {
    try { schedule.activeDays = JSON.parse(schedule.activeDays); } catch { schedule.activeDays = ['mon', 'tue', 'wed', 'thu', 'fri']; }
  }
  schedule.enabled = Boolean(schedule.enabled);
  schedule.activeNowOverride = Boolean(schedule.activeNowOverride);

  // Dynamic Level Calculation
  const score = profile.score || 0;
  const levelInfo = calculateLevel(score);

  if (profile.level !== levelInfo.level || profile.levelTitle !== levelInfo.levelTitle) {
    db.prepare(`
      UPDATE gamification_profiles
      SET level = ?, levelTitle = ?, updatedAt = ?
      WHERE userId = ?
    `).run(levelInfo.level, levelInfo.levelTitle, now, targetUserId);
  }

  const isStudyHoursActive = Boolean(schedule.activeNowOverride || schedule.enabled);

  // Get recent events
  const recentEvents = db.prepare(`
    SELECT * FROM study_events WHERE userId = ? ORDER BY createdAt DESC LIMIT 10
  `).all(targetUserId);

  const fullProfile = {
    ...profile,
    level: levelInfo.level,
    levelTitle: levelInfo.levelTitle,
    levelBaseXp: levelInfo.baseXp,
    levelTargetXp: levelInfo.nextLevelXp,
    levelProgressPercent: levelInfo.progressPercent,
    studyHoursActive: isStudyHoursActive,
    studyHoursStatus: isStudyHoursActive ? 'Mandated study hours actively enforced by parent' : 'Off-hours mode',
    studySchedule: schedule,
    recentEvents,
  };

  return NextResponse.json({ profile: fullProfile });
}
