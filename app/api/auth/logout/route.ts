import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/database/db';

export async function POST(req: NextRequest) {
  const sessionToken = req.cookies.get('chi_session_token')?.value;
  if (sessionToken) {
    const db = getDb();
    db.prepare('DELETE FROM sessions WHERE token = ?').run(sessionToken);
  }

  const res = NextResponse.json({ success: true, message: 'Logged out successfully.' });
  res.cookies.delete('chi_session_token');
  res.cookies.delete('chi_user_id');
  return res;
}
