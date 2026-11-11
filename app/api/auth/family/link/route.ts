import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const { familyCode } = body;

    if (!familyCode) {
      return NextResponse.json({ error: 'Family code is required.' }, { status: 400 });
    }

    const code = familyCode.trim().toUpperCase();
    const db = getDb();

    const parent = db.prepare("SELECT id, displayName FROM users WHERE familyCode = ? AND role = 'parent'").get(code) as any;
    if (!parent) {
      return NextResponse.json({ error: 'Family code not found. Please double-check with your parent.' }, { status: 404 });
    }

    db.prepare('UPDATE users SET parentId = ?, familyCode = ? WHERE id = ?').run(parent.id, code, user.id);

    return NextResponse.json({
      success: true,
      message: `Successfully linked to ${parent.displayName}'s family!`,
      parentId: parent.id,
      familyCode: code,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
