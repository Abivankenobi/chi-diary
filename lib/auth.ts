import { cookies } from 'next/headers';
import { getDb } from './database/db';

export interface UserSession {
  id: string;
  role: 'teen' | 'parent';
  displayName: string;
}

export async function getCurrentUser(): Promise<UserSession> {
  const cookieStore = await cookies();
  const roleCookie = cookieStore.get('chi_user_role')?.value;

  const targetRole = roleCookie === 'parent' ? 'parent' : 'teen';
  const targetId = targetRole === 'parent' ? 'parent-1' : 'teen-1';

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId) as any;

  if (user) {
    return {
      id: user.id,
      role: user.role,
      displayName: user.displayName,
    };
  }

  return {
    id: 'teen-1',
    role: 'teen',
    displayName: 'Alex',
  };
}
