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
  ...(role === 'LAB_TECHNICIAN' ? { labApproval: true } : {}),
}));

// Keep the nine role shortcuts; the extra account demonstrates restricted lab privileges.
export const DEMO_ACCOUNTS: User[] = [
  ...DEMO_USERS,
  {
    id: 'demo-junior-lab',
    name: 'Demo Junior Lab Technician',
    email: 'junior.lab@medcore.example',
    role: 'LAB_TECHNICIAN',
    hospitalId: 'demo-hospital-01',
    labApproval: false,
  },
  {
    id: 'demo-hillview-receptionist',
    name: 'Demo Hillview Receptionist',
    email: 'hillview.receptionist@medcore.example',
    role: 'RECEPTIONIST',
    hospitalId: 'demo-hospital-02',
  },
];

export function authenticateDemo(email: string, password: string) {
  if (!DEMO_ENABLED || password !== DEMO_PASSWORD) {
    return null;
  }

  return DEMO_ACCOUNTS.find((user) => user.email === email.trim().toLowerCase()) ?? null;
}
