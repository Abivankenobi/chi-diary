import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';
import { calculateLevel } from '@/lib/gamification';
import { proxyToBackend } from '@/lib/backendProxy';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const proxied = await proxyToBackend(req, rawBody);
  if (proxied) return proxied;

  const user = await getCurrentUser();
  const targetUserId = user.role === 'teen' ? user.id : 'teen-1';
  const { eventType, details, minutesSpent } = JSON.parse(rawBody || '{}');

  const db = getDb();
  const now = new Date().toISOString();

  // Check schedule
  const sched = db.prepare('SELECT * FROM study_schedules WHERE userId = ?').get(targetUserId) as any;
  const isStudyHoursActive = Boolean(sched?.activeNowOverride || sched?.enabled);
  const multiplier = isStudyHoursActive ? (sched?.bonusStarMultiplier || 2) : 1;
  const baseStars = 2;
  const starsEarned = baseStars * multiplier;
  const scoreEarned = (isStudyHoursActive ? 50 : 20) + 10;

  // Update profile
  let profile = db.prepare('SELECT * FROM gamification_profiles WHERE userId = ?').get(targetUserId) as any;
  if (!profile) {
    const today = new Date().toISOString().slice(0, 10);
    db.prepare(`
      INSERT INTO gamification_profiles (userId, score, stars, currentStreak, longestStreak, lastStudyDate, level, levelTitle, updatedAt)
      VALUES (?, 140, 8, 3, 4, ?, 2, 'Focus Explorer 🌿', ?)
    `).run(targetUserId, today, now);
    profile = db.prepare('SELECT * FROM gamification_profiles WHERE userId = ?').get(targetUserId) as any;
  }

  const newScore = profile.score + scoreEarned;
  const newStars = profile.stars + starsEarned;
  const currentStreak = profile.currentStreak;
  const levelInfo = calculateLevel(newScore);

  db.prepare(`
    UPDATE gamification_profiles
    SET score = ?, stars = ?, level = ?, levelTitle = ?, updatedAt = ?
    WHERE userId = ?
  `).run(newScore, newStars, levelInfo.level, levelInfo.levelTitle, now, targetUserId);

  // Log study event
  db.prepare(`
    INSERT INTO study_events (id, userId, eventType, duringStudyHours, starsEarned, scoreEarned, streakIncremented, details, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(
    'evt-' + crypto.randomUUID(),
    targetUserId,
    eventType || 'study_focus_block',
    isStudyHoursActive ? 1 : 0,
    starsEarned,
    scoreEarned,
    details || 'Completed focus study block',
    now
  );

  const reward = {
    success: true,
    duringStudyHours: isStudyHoursActive,
    starsEarned,
    scoreEarned,
    currentStreak,
    longestStreak: profile.longestStreak,
    totalStars: newStars,
    totalScore: newScore,
    message: isStudyHoursActive
      ? `⭐ You earned ${starsEarned} Stars (${multiplier}x Study Hours Bonus!) and +${scoreEarned} XP! Study Streak: ${currentStreak} days 🔥`
      : `⭐ You earned ${starsEarned} Stars and +${scoreEarned} XP!`,
  };

  return NextResponse.json({ success: true, reward });
}
