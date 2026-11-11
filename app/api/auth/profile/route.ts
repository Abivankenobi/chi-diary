import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';

export async function PUT(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const { displayName, avatar, gradeLevel, learningStyle, studyGoal, bio } = body;

    const db = getDb();
    const now = new Date().toISOString();
    const updates: string[] = [];
    const values: any[] = [];

    if (displayName !== undefined) {
      updates.push('displayName = ?');
      values.push(displayName.trim());
    }
    if (avatar !== undefined) {
      updates.push('avatar = ?');
      values.push(avatar.trim());
    }
    if (gradeLevel !== undefined) {
      updates.push('gradeLevel = ?');
      values.push(gradeLevel.trim());
    }
    if (learningStyle !== undefined) {
      updates.push('learningStyle = ?');
      values.push(learningStyle.trim());
    }
    if (studyGoal !== undefined) {
      updates.push('studyGoal = ?');
      values.push(studyGoal.trim());
    }
    if (bio !== undefined) {
      updates.push('bio = ?');
      values.push(bio.trim());
    }

    if (updates.length > 0) {
      updates.push('updatedAt = ?');
      values.push(now);
      values.push(user.id);

      db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
    delete updatedUser.passwordHash;

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully!',
      user: updatedUser,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
