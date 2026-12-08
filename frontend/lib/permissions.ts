import type { Role, User } from '@medcore/types';

export const SECTION_LABELS = {
  overview: 'Overview',
  hospitals: 'Hospitals',
  subscriptions: 'Subscriptions',
  departments: 'Departments',
  staff: 'Staff',
  wards: 'Wards and beds',
  patients: 'Patients',
  appointments: 'Appointments',
  availability: 'Availability',
  records: 'Medical records',
  vitals: 'Vitals',
  prescriptions: 'Prescriptions',
  medication: 'Medication notes',
  laboratory: 'Laboratory',
  inventory: 'Medicine inventory',
  dispensing: 'Dispensing',
  billing: 'Billing',
  insurance: 'Insurance',
  reconciliation: 'Reconciliation',
  analytics: 'Analytics',
  reports: 'My reports',
  payments: 'My payments',
  notifications: 'Notifications',
  profile: 'My profile',
} as const;

export type WorkspaceSection = keyof typeof SECTION_LABELS;
const common = ['overview', 'notifications', 'profile'] as const;

// UI capabilities follow the role responsibilities in the PRD.
// Endpoint-level permissions must be confirmed with the backend team.
const roleSections: Record<Role, readonly WorkspaceSection[]> = {
  SUPER_ADMIN: ['hospitals', 'subscriptions', 'analytics'],
  HOSPITAL_ADMIN: ['departments', 'staff', 'wards', 'analytics', 'billing'],
  DOCTOR: ['appointments', 'availability', 'patients', 'records', 'prescriptions', 'laboratory'],
  NURSE: ['vitals', 'medication', 'wards'],
  RECEPTIONIST: ['patients', 'appointments', 'billing', 'laboratory'],
  LAB_TECHNICIAN: ['laboratory'],
  PHARMACIST: ['prescriptions', 'inventory', 'dispensing'],
  ACCOUNTANT: ['billing', 'insurance', 'reconciliation', 'analytics'],
  PATIENT: ['appointments', 'records', 'prescriptions', 'reports', 'payments'],
};

export function sectionsForRole(role: Role): WorkspaceSection[] {
  return ['overview', ...roleSections[role], 'notifications', 'profile'];
}

export function isWorkspaceSection(value: string): value is WorkspaceSection {
  return Object.prototype.hasOwnProperty.call(SECTION_LABELS, value);
}

export function canAccessSection(role: Role, section: string): boolean {
  return (
    isWorkspaceSection(section) &&
    (common.some((item) => item === section) || roleSections[role].includes(section))
  );
}

export interface RecordScope {
  hospitalId: string;
  patientId?: string;
}

// Necessary scope check, not a complete clinical authorization decision.
export function canAccessRecordScope(user: User | null, record: RecordScope): boolean {
  if (!user || !user.hospitalId || !record.hospitalId || user.hospitalId !== record.hospitalId)
    return false;
  if (user.role === 'SUPER_ADMIN') return false;
  if (user.role === 'PATIENT') return Boolean(record.patientId && record.patientId === user.id);
  return true;
}
