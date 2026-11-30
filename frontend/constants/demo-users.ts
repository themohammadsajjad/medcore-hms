import type { Role, User } from '@medcore/types';
import { ROLES } from '@/constants/roles';

export const DEMO_PASSWORD = 'MedCoreDemo@2026';

export const DEMO_ENABLED = process.env.NEXT_PUBLIC_APP_MODE === 'demo';

export const DEMO_USERS: User[] = (Object.keys(ROLES) as Role[]).map((role) => ({
  id: `demo-${role.toLowerCase()}`,
  name: `Demo ${ROLES[role]}`,
  email: `${role.toLowerCase().replaceAll('_', '.')}@medcore.example`,
  role,
  hospitalId: role === 'SUPER_ADMIN' ? null : 'demo-hospital-01',
}));

export function authenticateDemo(email: string, password: string) {
  if (!DEMO_ENABLED || password !== DEMO_PASSWORD) {
    return null;
  }

  return DEMO_USERS.find((user) => user.email === email.trim().toLowerCase()) ?? null;
}
