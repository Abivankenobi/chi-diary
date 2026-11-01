import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { listPolicies, createPolicyWithDraft } from '@/lib/policy/versioning';
import { compileNaturalLanguagePolicy } from '@/lib/llm/policyCompiler';
import { StructuredPolicySchema } from '@/lib/policy/schema';

export async function GET() {
  const user = await getCurrentUser();
  if (user.role !== 'parent') {
    return NextResponse.json({ error: 'Unauthorized: parent role required' }, { status: 403 });
  }

  const policies = listPolicies(user.id);
  return NextResponse.json({ policies });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (user.role !== 'parent') {
    return NextResponse.json({ error: 'Unauthorized: parent role required' }, { status: 403 });
  }

  try {
    const { naturalLanguageRule, clarification, structuredPolicy } = await req.json();

    if (!naturalLanguageRule || naturalLanguageRule.trim().length === 0) {
      return NextResponse.json({ error: 'Natural language rule is required' }, { status: 400 });
    }

    let finalStructured = structuredPolicy;

    // If structured policy wasn't already provided/edited by parent, compile it
    if (!finalStructured) {
      const compilation = await compileNaturalLanguagePolicy(naturalLanguageRule, clarification);
      if (!compilation.success || !compilation.policy) {
        return NextResponse.json({ error: compilation.error || 'Failed to compile rule' }, { status: 422 });
      }
      finalStructured = compilation.policy;
    } else {
      // Validate schema
      finalStructured = StructuredPolicySchema.parse(finalStructured);
    }

    const { policy, version } = createPolicyWithDraft(user.id, naturalLanguageRule, finalStructured);

    return NextResponse.json({
      success: true,
      policy,
      version,
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
