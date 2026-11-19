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
      childName,
      childGrade = 'Grade 9',
      avatar = '🛡️',
    } = body;

    if (!displayName || !email || !password) {
      return NextResponse.json({ error: 'Parent name, email, and password are required.' }, { status: 400 });
    }

    const db = getDb();
    const cleanEmail = email.toLowerCase().trim();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 400 });
    }

    const parentId = `parent-${crypto.randomBytes(4).toString('hex')}`;
    const familyCode = `QUEST-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const pwHash = hashPassword(password);
    const now = new Date().toISOString();

    // 1. Create Parent
    db.prepare(`
      INSERT INTO users (id, role, displayName, email, passwordHash, avatar, familyCode, createdAt, updatedAt)
      VALUES (?, 'parent', ?, ?, ?, ?, ?, ?, ?)
    `).run(parentId, displayName.trim(), cleanEmail, pwHash, avatar, familyCode, now, now);

    // 2. Seed Default Academic Policy Draft
    const policyId = `policy-${crypto.randomBytes(4).toString('hex')}`;
    const initialPolicy = {
      name: "Academic Integrity & Homework Boundary",
      description: "Encourage learning without writing complete submission-ready assignments.",
      scope: "homework_assistance",
      allowed_behaviors: ["Explain concepts", "Provide hints", "Review student attempts"],
      disallowed_behaviors: ["Generate complete essays or homework solutions for direct submission"],
      preferred_alternatives: ["Guide step-by-step", "Provide conceptual outlines"],
      severity: "moderate",
    };

    db.prepare(`
      INSERT INTO policies (id, ownerUserId, name, currentVersion, status, createdAt, updatedAt)
      VALUES (?, ?, 'Academic Integrity Boundary', 1, 'ACTIVE', ?, ?)
    `).run(policyId, parentId, now, now);

    db.prepare(`
      INSERT INTO policy_versions (id, policyId, versionNumber, naturalLanguageRule, structuredPolicy, status, createdAt, activatedAt)
      VALUES (?, ?, 1, 'Help my child understand homework without writing the final assignment for submission.', ?, 'ACTIVE', ?, ?)
    `).run(`pv-${crypto.randomBytes(4).toString('hex')}`, policyId, JSON.stringify(initialPolicy), now, now);

    // 3. Create Linked Child Profile if childName was provided
    let linkedTeen: any = null;
    if (childName && childName.trim()) {
      const teenId = `teen-${crypto.randomBytes(4).toString('hex')}`;
      const childCleanName = childName.trim();
      const childEmail = `${childCleanName.toLowerCase().replace(/\s+/g, '')}@${familyCode.toLowerCase()}.local`;
      const childPwHash = hashPassword("study1234");

      db.prepare(`
        INSERT INTO users (id, role, displayName, email, passwordHash, avatar, parentId, familyCode, gradeLevel, learningStyle, studyGoal, createdAt, updatedAt)
        VALUES (?, 'teen', ?, ?, ?, '🌱', ?, ?, ?, 'Visual & Reflective', 'Master high school fundamentals', ?, ?)
      `).run(teenId, childCleanName, childEmail, childPwHash, parentId, familyCode, childGrade, now, now);

      db.prepare(`
        INSERT INTO character_preferences (id, userId, characterId, style, updatedAt)
        VALUES (?, ?, 'moss', 'reflective', ?)
      `).run(`pref-${crypto.randomBytes(4).toString('hex')}`, teenId, now);

      const defaultSubjects = [
        [1, "Mathematics", "Problem-solving, algebra & calculus mastery", "blue"],
        [2, "Physics", "Mechanics, energy & lab conceptual foundations", "emerald"],
        [3, "Chemistry", "Molecular structures, reactions & equations", "purple"],
        [4, "Biology", "Cellular biology, genetics & ecology systems", "teal"],
        [5, "Literature & English", "Essay analysis, themes & rhetoric", "amber"],
        [6, "World History", "Historical contexts, sources & critical essays", "rose"],
      ];
      for (const [num, sname, sgoal, scol] of defaultSubjects) {
        db.prepare(`
          INSERT INTO study_subjects (id, userId, subjectNumber, name, targetGoal, color, createdAt, updatedAt)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(`subj-${crypto.randomBytes(4).toString('hex')}`, teenId, num, sname, sgoal, scol, now, now);
      }

      db.prepare(`
        INSERT INTO gamification_profiles (userId, score, stars, currentStreak, longestStreak, level, levelTitle, updatedAt)
        VALUES (?, 100, 5, 1, 1, 1, 'Focus Explorer', ?)
      `).run(teenId, now);

      db.prepare(`
        INSERT INTO study_schedules (id, userId, enabled, startHour, startMinute, endHour, endMinute, activeDays, studyGoalMinutes, bonusStarMultiplier, activeNowOverride, parentNote, updatedAt)
        VALUES (?, ?, 1, 16, 0, 19, 0, '["mon","tue","wed","thu","fri"]', 45, 2, 1, 'Mandated study hours: complete homework reflections and practice.', ?)
      `).run(`sched-${crypto.randomBytes(4).toString('hex')}`, teenId, now);

      linkedTeen = {
        id: teenId,
        displayName: childCleanName,
        email: childEmail,
        temporaryPassword: 'study1234',
      };
    }

    // 4. Session Token
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO sessions (token, userId, expiresAt, createdAt)
      VALUES (?, ?, ?, ?)
    `).run(sessionToken, parentId, expiresAt, now);

    const res = NextResponse.json({
      success: true,
      message: 'Parent guardian account created!',
      user: {
        id: parentId,
        role: 'parent',
        displayName: displayName.trim(),
        email: cleanEmail,
        avatar,
        familyCode,
      },
      linkedChild: linkedTeen,
    });

    res.cookies.set('chi_session_token', sessionToken, { maxAge: 14 * 24 * 3600, path: '/' });
    res.cookies.set('chi_user_id', parentId, { maxAge: 14 * 24 * 3600, path: '/' });
    res.cookies.set('chi_user_role', 'parent', { maxAge: 14 * 24 * 3600, path: '/' });
    return res;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
