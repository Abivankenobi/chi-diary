import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getDb } from '@/lib/database/db';
import { hashPassword } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      displayName,
      email,
      password,
      gradeLevel = 'Grade 9',
      learningStyle = 'Visual & Reflective',
      characterId = 'moss',
      studyGoal = 'Master high school fundamentals',
      familyCode,
      avatar = '🌱',
    } = body;

    if (!displayName || !email || !password) {
      return NextResponse.json({ error: 'Display name, email, and password are required.' }, { status: 400 });
    }

    const db = getDb();
    const cleanEmail = email.toLowerCase().trim();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 400 });
    }

    const teenId = `teen-${crypto.randomBytes(4).toString('hex')}`;
    const pwHash = hashPassword(password);
    const now = new Date().toISOString();

    let parentId: string | null = null;
    let cleanFamilyCode: string | null = familyCode ? familyCode.trim().toUpperCase() : null;

    if (cleanFamilyCode) {
      const parentRow = db.prepare("SELECT id FROM users WHERE familyCode = ? AND role = 'parent'").get(cleanFamilyCode) as any;
      if (parentRow) parentId = parentRow.id;
    }

    // 1. Create User
    db.prepare(`
      INSERT INTO users (id, role, displayName, email, passwordHash, avatar, parentId, familyCode, gradeLevel, learningStyle, studyGoal, createdAt, updatedAt)
      VALUES (?, 'teen', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(teenId, displayName.trim(), cleanEmail, pwHash, avatar, parentId, cleanFamilyCode, gradeLevel, learningStyle, studyGoal, now, now);

    // 2. Character preference
    const validChar = ['moss', 'echo', 'zephyr', 'nova'].includes(characterId) ? characterId : 'moss';
    db.prepare(`
      INSERT INTO character_preferences (id, userId, characterId, style, updatedAt)
      VALUES (?, ?, ?, 'reflective', ?)
    `).run(`pref-${crypto.randomBytes(4).toString('hex')}`, teenId, validChar, now);

    // 3. Seed 6 Study Subjects
    const defaultSubjects = [
      [1, "Mathematics", "Problem-solving, algebra & calculus mastery", "blue"],
      [2, "Physics", "Mechanics, energy & lab conceptual foundations", "emerald"],
      [3, "Chemistry", "Molecular structures, reactions & equations", "purple"],
      [4, "Biology", "Cellular biology, genetics & ecology systems", "teal"],
      [5, "Literature & English", "Essay analysis, themes & rhetoric", "amber"],
      [6, "World History", "Historical contexts, sources & critical essays", "rose"],
    ];
    for (const [num, name, goal, col] of defaultSubjects) {
      db.prepare(`
        INSERT INTO study_subjects (id, userId, subjectNumber, name, targetGoal, color, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(`subj-${crypto.randomBytes(4).toString('hex')}`, teenId, num, name, goal, col, now, now);
    }

    // 4. Gamification Profile
    db.prepare(`
      INSERT INTO gamification_profiles (userId, score, stars, currentStreak, longestStreak, level, levelTitle, updatedAt)
      VALUES (?, 100, 5, 1, 1, 1, 'Focus Explorer', ?)
    `).run(teenId, now);

    // 5. Study Schedule
    db.prepare(`
      INSERT INTO study_schedules (id, userId, enabled, startHour, startMinute, endHour, endMinute, activeDays, studyGoalMinutes, bonusStarMultiplier, activeNowOverride, parentNote, updatedAt)
      VALUES (?, ?, 1, 16, 0, 19, 0, '["mon","tue","wed","thu","fri"]', 45, 2, 1, 'Daily focus hours: complete homework reflections and practice.', ?)
    `).run(`sched-${crypto.randomBytes(4).toString('hex')}`, teenId, now);

    // 6. Create Session
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO sessions (token, userId, expiresAt, createdAt)
      VALUES (?, ?, ?, ?)
    `).run(sessionToken, teenId, expiresAt, now);

    const res = NextResponse.json({
      success: true,
      user: {
        id: teenId,
        role: 'teen',
        displayName: displayName.trim(),
        email: cleanEmail,
        avatar,
        gradeLevel,
        learningStyle,
        studyGoal,
        parentId,
        familyCode: cleanFamilyCode,
      },
    });

    res.cookies.set('chi_session_token', sessionToken, { maxAge: 14 * 24 * 3600, path: '/' });
    res.cookies.set('chi_user_id', teenId, { maxAge: 14 * 24 * 3600, path: '/' });
    res.cookies.set('chi_user_role', 'teen', { maxAge: 14 * 24 * 3600, path: '/' });
    return res;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
