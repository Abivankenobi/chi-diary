import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';
import { CHARACTERS } from '@/lib/policy/enforcement';
import crypto from 'crypto';

export async function GET() {
  const user = await getCurrentUser();
  const db = getDb();
  const pref = db.prepare('SELECT * FROM character_preferences WHERE userId = ?').get(user.id) as any;

  const currentCharacterId = pref?.characterId || 'moss';
  const currentStyle = pref?.style || 'reflective';

  return NextResponse.json({
    preferences: {
      characterId: currentCharacterId,
      style: currentStyle,
      character: CHARACTERS[currentCharacterId] || CHARACTERS.moss,
    },
    availableCharacters: Object.values(CHARACTERS),
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  try {
    const { characterId, style } = await req.json();

    if (!CHARACTERS[characterId]) {
      return NextResponse.json({ error: 'Invalid character selected' }, { status: 400 });
    }

    const db = getDb();
    const now = new Date().toISOString();
    const existing = db.prepare('SELECT * FROM character_preferences WHERE userId = ?').get(user.id);

    if (existing) {
      db.prepare(`
        UPDATE character_preferences
        SET characterId = ?, style = ?, updatedAt = ?
        WHERE userId = ?
      `).run(characterId, style || 'default', now, user.id);
    } else {
      db.prepare(`
        INSERT INTO character_preferences (id, userId, characterId, style, updatedAt)
        VALUES (?, ?, ?, ?, ?)
      `).run('pref-' + crypto.randomUUID(), user.id, characterId, style || 'default', now);
    }

    return NextResponse.json({
      success: true,
      preferences: {
        characterId,
        style: style || 'default',
        character: CHARACTERS[characterId],
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
