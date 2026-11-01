import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getRuntimeLLMConfig, setRuntimeLLMConfig } from '@/lib/llm/provider';

export async function GET() {
  const config = getRuntimeLLMConfig();
  return NextResponse.json({ config });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (user.role !== 'parent') {
    return NextResponse.json({ error: 'Unauthorized: parent role required' }, { status: 403 });
  }

  try {
    const { provider, apiKey } = await req.json();
    if (!['gemini', 'openai', 'simulator'].includes(provider)) {
      return NextResponse.json({ error: 'Invalid provider. Choose gemini, openai, or simulator.' }, { status: 400 });
    }

    setRuntimeLLMConfig(provider, apiKey || undefined);

    return NextResponse.json({
      success: true,
      config: getRuntimeLLMConfig(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
