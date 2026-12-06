import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/database/db';
import { proxyToBackend } from '@/lib/backendProxy';

export async function GET(req: NextRequest) {
  const proxied = await proxyToBackend(req);
  if (proxied) return proxied;

  const user = await getCurrentUser();
  const searchParams = req.nextUrl.searchParams;
  const targetUserId = (user.role === 'parent' && searchParams.get('userId')) || (user.role === 'parent' ? 'teen-1' : user.id);

  const db = getDb();
  let schedule = db.prepare('SELECT * FROM study_schedules WHERE userId = ?').get(targetUserId) as any;

  if (schedule && typeof schedule.activeDays === 'string') {
    try { schedule.activeDays = JSON.parse(schedule.activeDays); } catch {}
  }

  return NextResponse.json({ schedule });
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const proxied = await proxyToBackend(req, rawBody);
  if (proxied) return proxied;

  const user = await getCurrentUser();
  if (user.role !== 'parent') {
    return NextResponse.json({ error: 'Only parents can configure study hours' }, { status: 403 });
  }

  const searchParams = req.nextUrl.searchParams;
  const targetUserId = searchParams.get('userId') || 'teen-1';
  const body = JSON.parse(rawBody || '{}');

  const db = getDb();
  const existing = db.prepare('SELECT * FROM study_schedules WHERE userId = ?').get(targetUserId) as any;
  const now = new Date().toISOString();

  const enabled = body.enabled !== undefined ? (body.enabled ? 1 : 0) : (existing?.enabled ?? 1);
  const startHour = body.startHour !== undefined ? Number(body.startHour) : (existing?.startHour ?? 16);
  const startMinute = body.startMinute !== undefined ? Number(body.startMinute) : (existing?.startMinute ?? 0);
  const endHour = body.endHour !== undefined ? Number(body.endHour) : (existing?.endHour ?? 19);
  const endMinute = body.endMinute !== undefined ? Number(body.endMinute) : (existing?.endMinute ?? 0);
  const activeDays = body.activeDays !== undefined ? JSON.stringify(body.activeDays) : (existing?.activeDays ?? '["mon","tue","wed","thu","fri"]');
  const studyGoalMinutes = body.studyGoalMinutes !== undefined ? Number(body.studyGoalMinutes) : (existing?.studyGoalMinutes ?? 45);
  const bonusStarMultiplier = body.bonusStarMultiplier !== undefined ? Number(body.bonusStarMultiplier) : (existing?.bonusStarMultiplier ?? 2);
  const activeNowOverride = body.activeNowOverride !== undefined ? (body.activeNowOverride ? 1 : 0) : (existing?.activeNowOverride ?? 1);
  const parentNote = body.parentNote !== undefined ? String(body.parentNote) : (existing?.parentNote ?? 'Mandated study hours active');

  db.prepare(`
    INSERT OR REPLACE INTO study_schedules (
      id, userId, enabled, startHour, startMinute, endHour, endMinute,
      activeDays, studyGoalMinutes, bonusStarMultiplier, activeNowOverride, parentNote, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    existing?.id || `sched-${targetUserId}`,
    targetUserId,
    enabled,
    startHour,
    startMinute,
    endHour,
    endMinute,
    activeDays,
    studyGoalMinutes,
    bonusStarMultiplier,
    activeNowOverride,
    parentNote,
    now
  );

  const updated = db.prepare('SELECT * FROM study_schedules WHERE userId = ?').get(targetUserId) as any;
  if (typeof updated.activeDays === 'string') {
    try { updated.activeDays = JSON.parse(updated.activeDays); } catch {}
  }
  updated.enabled = Boolean(updated.enabled);
  updated.activeNowOverride = Boolean(updated.activeNowOverride);

  return NextResponse.json({ success: true, schedule: updated });
}
