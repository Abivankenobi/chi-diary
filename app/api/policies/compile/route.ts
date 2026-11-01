import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { compileNaturalLanguagePolicy } from '@/lib/llm/policyCompiler';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (user.role !== 'parent') {
    return NextResponse.json({ error: 'Only parents can compile policies' }, { status: 403 });
  }

  try {
    const { rule, clarification } = await req.json();
    if (!rule || rule.trim().length === 0) {
      return NextResponse.json({ error: 'Natural language rule is required' }, { status: 400 });
    }

    const compilation = await compileNaturalLanguagePolicy(rule, clarification);
    if (!compilation.success) {
      return NextResponse.json({ error: compilation.error }, { status: 422 });
    }

    return NextResponse.json({
      success: true,
      naturalLanguageRule: rule,
      structuredPolicy: compilation.policy,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
