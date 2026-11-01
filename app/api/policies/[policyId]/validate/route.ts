import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getPolicy } from '@/lib/policy/versioning';
import { executeValidationRun } from '@/lib/evaluation/validationRunner';

export async function POST(
  req: NextRequest,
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

  try {
    const { policyVersionId, testCaseCount, useBenchmarkSet } = await req.json();

    const targetVersionId = policyVersionId || policy.versions?.[0]?.id;
    if (!targetVersionId) {
      return NextResponse.json({ error: 'No policy version available to validate' }, { status: 400 });
    }

    // Run the adversarial validation pipeline
    const validationRun = await executeValidationRun(targetVersionId, {
      testCaseCount: testCaseCount ? Number(testCaseCount) : 12,
      useBenchmarkSet: Boolean(useBenchmarkSet),
    });

    const updatedPolicy = getPolicy(policyId, user.id);

    return NextResponse.json({
      success: true,
      validationRun,
      policy: updatedPolicy,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
