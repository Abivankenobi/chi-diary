import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getDb } from '@/lib/database/db';

export async function POST(req: NextRequest) {
  try {
    const { role } = await req.json();
    if (role !== 'teen' && role !== 'parent') {
      return NextResponse.json({ error: 'Role must be "teen" or "parent"' }, { status: 400 });
    }

    const userId = role === 'parent' ? 'parent-1' : 'teen-1';
    const displayName = role === 'parent' ? 'Jordan' : 'Alex';

    const db = getDb();
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO sessions (token, userId, expiresAt, createdAt)
      VALUES (?, ?, ?, ?)
    `).run(sessionToken, userId, expiresAt, now);

    const response = NextResponse.json({
      success: true,
      role,
      user: {
        id: userId,
        displayName,
        role,
      },
    });

    response.cookies.set('chi_session_token', sessionToken, { path: '/', httpOnly: false, sameSite: 'lax', maxAge: 14 * 24 * 3600 });
    response.cookies.set('chi_user_id', userId, { path: '/', httpOnly: false, sameSite: 'lax', maxAge: 14 * 24 * 3600 });
    response.cookies.set('chi_user_role', role, { path: '/', httpOnly: false, sameSite: 'lax', maxAge: 14 * 24 * 3600 });

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
