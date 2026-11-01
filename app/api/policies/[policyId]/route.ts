import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getPolicy, createNewPolicyVersion } from '@/lib/policy/versioning';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ policyId: string }> }
) {
  const user = await getCurrentUser();
  if (user.role !== 'parent') {
    return NextResponse.json({ error: 'Unauthorized: parent role required' }, { status: 403 });
  }

  const { policyId } = await params;
  const policy = getPolicy(policyId, user.id);
  if (!policy) {
    return NextResponse.json({ error: 'Policy not found' }, { status: 404 });
  }

  return NextResponse.json({ policy });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ policyId: string }> }
) {
  const user = await getCurrentUser();
  if (user.role !== 'parent') {
    return NextResponse.json({ error: 'Unauthorized: parent role required' }, { status: 403 });
  }

  const { policyId } = await params;
  try {
    const { naturalLanguageRule, structuredPolicy } = await req.json();

    if (!naturalLanguageRule || !structuredPolicy) {
      return NextResponse.json({ error: 'naturalLanguageRule and structuredPolicy are required' }, { status: 400 });
    }

    // Creates a brand new policy version, keeping version history intact!
    const newVersion = createNewPolicyVersion(
      policyId,
      user.id,
      naturalLanguageRule,
      structuredPolicy
    );

    const updatedPolicy = getPolicy(policyId, user.id);

    return NextResponse.json({
      success: true,
      newVersion,
      policy: updatedPolicy,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
