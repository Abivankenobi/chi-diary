import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { role } = await req.json();
    if (role !== 'teen' && role !== 'parent') {
      return NextResponse.json({ error: 'Role must be "teen" or "parent"' }, { status: 400 });
    }

    const response = NextResponse.json({
      success: true,
      role,
      user: {
        id: role === 'parent' ? 'parent-1' : 'teen-1',
        displayName: role === 'parent' ? 'Jordan' : 'Alex',
        role,
      },
    });

    response.cookies.set('chi_user_role', role, {
      path: '/',
      httpOnly: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
