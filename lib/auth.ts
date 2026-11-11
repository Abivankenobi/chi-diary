import { cookies } from 'next/headers';
import crypto from 'crypto';
import { getDb } from './database/db';

export interface UserSession {
  id: string;
  role: 'teen' | 'parent';
  displayName: string;
  email?: string;
  avatar?: string;
  parentId?: string;
  familyCode?: string;
  gradeLevel?: string;
  learningStyle?: string;
  studyGoal?: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex');
  return `${salt}:${key}`;
}

export function verifyPassword(password: string, hashed: string): boolean {
  if (!hashed || !hashed.includes(':')) return false;
  try {
    const [salt, keyHex] = hashed.split(':');
    const testKey = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(testKey, 'hex'), Buffer.from(keyHex, 'hex'));
  } catch {
    return false;
  }
}

export async function getCurrentUser(): Promise<UserSession> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get('chi_session_token')?.value;
  const db = getDb();
  const now = new Date().toISOString();

  // 1. Session token lookup
  if (sessionToken) {
    const sessionUser = db.prepare(`
      SELECT u.* FROM users u
      JOIN sessions s ON u.id = s.userId
      WHERE s.token = ? AND s.expiresAt > ?
    `).get(sessionToken, now) as any;

    if (sessionUser) {
      return {
        id: sessionUser.id,
        role: sessionUser.role,
        displayName: sessionUser.displayName,
        email: sessionUser.email,
        avatar: sessionUser.avatar || '🌱',
        parentId: sessionUser.parentId,
        familyCode: sessionUser.familyCode,
        gradeLevel: sessionUser.gradeLevel,
        learningStyle: sessionUser.learningStyle,
        studyGoal: sessionUser.studyGoal,
      };
    }
  }

  // 2. User ID cookie lookup
  const explicitUserId = cookieStore.get('chi_user_id')?.value;
  if (explicitUserId) {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(explicitUserId) as any;
    if (user) {
      return {
        id: user.id,
        role: user.role,
        displayName: user.displayName,
        email: user.email,
        avatar: user.avatar || '🌱',
        parentId: user.parentId,
        familyCode: user.familyCode,
        gradeLevel: user.gradeLevel,
        learningStyle: user.learningStyle,
        studyGoal: user.studyGoal,
      };
    }
  }

  // 3. Role cookie fallback
  const roleCookie = cookieStore.get('chi_user_role')?.value;
  const targetRole = roleCookie === 'parent' ? 'parent' : 'teen';
  const targetId = targetRole === 'parent' ? 'parent-1' : 'teen-1';

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId) as any;

  if (user) {
    return {
      id: user.id,
      role: user.role,
      displayName: user.displayName,
      email: user.email,
      avatar: user.avatar || (user.role === 'parent' ? '🛡️' : '🌱'),
      parentId: user.parentId,
      familyCode: user.familyCode,
      gradeLevel: user.gradeLevel,
      learningStyle: user.learningStyle,
      studyGoal: user.studyGoal,
    };
  }

  return {
    id: 'teen-1',
    role: 'teen',
    displayName: 'Alex',
    avatar: '🌱',
    gradeLevel: 'Grade 9',
    learningStyle: 'Visual & Reflective',
    studyGoal: 'Master high school fundamentals',
  };
}
