import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';

export async function GET() {
  const user = await getCurrentUser();
  const db = getDb();

  let family: any[] = [];
  if (user.role === 'parent') {
    family = db.prepare(`
      SELECT u.id, u.displayName, u.avatar, u.gradeLevel, u.learningStyle,
             gp.stars, gp.currentStreak, gp.level, gp.levelTitle
      FROM users u
      LEFT JOIN gamification_profiles gp ON u.id = gp.userId
      WHERE u.parentId = ? OR u.familyCode = ?
    `).all(user.id, user.familyCode || '');
  } else if (user.role === 'teen' && user.parentId) {
    const parentRow = db.prepare('SELECT id, displayName, email, avatar, familyCode FROM users WHERE id = ?').get(user.parentId);
    if (parentRow) family = [parentRow];
  }

  return NextResponse.json({ user, family });
}
