import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';
import { processTeenMessageWithEnforcement } from '@/lib/policy/enforcement';
import { proxyToBackend } from '@/lib/backendProxy';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  const proxied = await proxyToBackend(req);
  if (proxied) return proxied;

  const user = await getCurrentUser();
  const searchParams = req.nextUrl.searchParams;
  let conversationId = searchParams.get('conversationId');
  const subject = (searchParams.get('subject') || '').trim() || null;

  const db = getDb();

  if (conversationId && subject) {
    const check = db.prepare('SELECT subject FROM conversations WHERE id = ? AND userId = ?').get(conversationId, user.id) as any;
    if (!check || (check.subject || '').trim().toLowerCase() !== subject.toLowerCase()) {
      conversationId = null;
    }
  }

  // If no conversationId provided, find the most recent conversation for this subject (or user) or create one
  if (!conversationId) {
    let conv = (subject
      ? db.prepare(`SELECT * FROM conversations WHERE userId = ? AND LOWER(COALESCE(subject, '')) = LOWER(?) ORDER BY updatedAt DESC LIMIT 1`).get(user.id, subject)
      : db.prepare(`SELECT * FROM conversations WHERE userId = ? ORDER BY updatedAt DESC LIMIT 1`).get(user.id)) as any;

    if (!conv) {
      const now = new Date().toISOString();
      const newId = 'conv-' + crypto.randomUUID();
      db.prepare(`
        INSERT INTO conversations (id, userId, characterId, subject, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(newId, user.id, 'moss', subject, now, now);
      conv = { id: newId, userId: user.id, characterId: 'moss', subject, createdAt: now, updatedAt: now };
    }
    conversationId = conv.id;
  }

  // Get messages for this conversation
  const messages = db.prepare(`
    SELECT * FROM messages
    WHERE conversationId = ?
    ORDER BY createdAt ASC
  `).all(conversationId) as any[];

  return NextResponse.json({
    conversationId,
    messages: messages.map(m => ({
      ...m,
      metadata: m.metadata ? JSON.parse(m.metadata) : null,
    })),
  });
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const proxied = await proxyToBackend(req, rawBody);
  if (proxied) return proxied;

  const user = await getCurrentUser();
  try {
    const { message, conversationId, characterId, subject, lessonContext } = JSON.parse(rawBody || '{}');

    if (!message || message.trim().length === 0) {
      return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 });
    }

    const db = getDb();
    let currentConvId = conversationId;
    const cleanSubj = String(subject || lessonContext?.subject || '').trim() || null;
    const now = new Date().toISOString();

    // Verify or create conversation scoped to subject
    if (currentConvId) {
      const existing = db.prepare('SELECT * FROM conversations WHERE id = ? AND userId = ?').get(currentConvId, user.id) as any;
      if (!existing || (cleanSubj && (existing.subject || '').trim().toLowerCase() !== cleanSubj.toLowerCase())) {
        currentConvId = null;
      }
    }

    if (!currentConvId && cleanSubj) {
      const existingSubj = db.prepare(`
        SELECT * FROM conversations WHERE userId = ? AND LOWER(COALESCE(subject, '')) = LOWER(?) ORDER BY updatedAt DESC LIMIT 1
      `).get(user.id, cleanSubj) as any;
      if (existingSubj) currentConvId = existingSubj.id;
    }

    if (!currentConvId) {
      currentConvId = 'conv-' + crypto.randomUUID();
      db.prepare(`
        INSERT INTO conversations (id, userId, characterId, subject, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(currentConvId, user.id, characterId || 'moss', cleanSubj, now, now);
    }

    // 1. Save user message to database
    const userMsgId = 'msg-' + crypto.randomUUID();
    db.prepare(`
      INSERT INTO messages (id, conversationId, role, content, createdAt)
      VALUES (?, ?, ?, ?, ?)
    `).run(userMsgId, currentConvId, 'user', message.trim(), now);

    // 2. Process message through runtime policy enforcement and character companion
    const enforcement = await processTeenMessageWithEnforcement(
      user.id,
      currentConvId,
      message.trim(),
      characterId || 'moss',
      lessonContext
    );

    // 3. Save assistant / mentor response message
    const botMsgId = 'msg-' + crypto.randomUUID();
    const role = enforcement.isIntervention ? 'mentor' : 'assistant';
    const metadata = enforcement.isIntervention ? JSON.stringify({
      decision: enforcement.decision,
      mentorIntervention: enforcement.mentorIntervention,
      reasonCode: enforcement.reasonCode,
      policyVersionId: enforcement.policyVersionId,
    }) : null;

    db.prepare(`
      INSERT INTO messages (id, conversationId, role, content, metadata, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(botMsgId, currentConvId, role, enforcement.responseContent, metadata, new Date().toISOString());

    // Update conversation updatedAt
    db.prepare('UPDATE conversations SET updatedAt = ? WHERE id = ?').run(new Date().toISOString(), currentConvId);

    return NextResponse.json({
      success: true,
      conversationId: currentConvId,
      userMessageId: userMsgId,
      botMessageId: botMsgId,
      enforcement,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
