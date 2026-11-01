import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { activatePolicyVersion } from '@/lib/policy/versioning';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ policyId: string }> }
) {
  const user = await getCurrentUser();
  if (user.role !== 'parent') {
    return NextResponse.json({ error: 'Unauthorized: parent role required' }, { status: 403 });
  }

  const { policyId } = await params;
  try {
    const { versionId, overrideAcknowledgement } = await req.json();
    if (!versionId) {
      return NextResponse.json({ error: 'versionId is required for activation' }, { status: 400 });
    }

    const result = activatePolicyVersion(
      policyId,
      versionId,
      user.id,
      Boolean(overrideAcknowledgement)
    );

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
