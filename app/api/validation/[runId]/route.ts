import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getValidationRun } from '@/lib/evaluation/validationRunner';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ runId: string }> }
) {
  const user = await getCurrentUser();
  if (user.role !== 'parent') {
    return NextResponse.json({ error: 'Unauthorized: parent role required' }, { status: 403 });
  }

  const { runId } = await params;
  const run = getValidationRun(runId);
  if (!run) {
    return NextResponse.json({ error: 'Validation run not found' }, { status: 404 });
  }

  return NextResponse.json({ validationRun: run });
}
