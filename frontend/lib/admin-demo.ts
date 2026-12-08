import type { User } from '@medcore/types';
import type { Availability } from '@/lib/appointment-demo';
import type { ClinicalData } from '@/lib/clinical-demo';
import type { OperationsData } from '@/lib/operations-demo';
import { z } from 'zod';
import { createDemoHms, type DemoAppointment } from '@/lib/demo-hms';

export type AdminSection =
  'hospitals' | 'subscriptions' | 'departments' | 'staff' | 'wards' | 'patients' | 'billing';
export interface StaffRecord {
  id: string;
  hospitalId: string;
  name: string;
  departmentId: string;
  role: 'DOCTOR' | 'NURSE' | 'RECEPTIONIST' | 'LAB_TECHNICIAN' | 'PHARMACIST' | 'ACCOUNTANT';
}
export interface BedRecord {
  departmentId?: string;
  id: string;
  hospitalId: string;
  ward: string;
  number: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE';
}
export interface SubscriptionRecord {
  id: string;
  hospitalId: string;
  plan: 'BASIC' | 'STANDARD' | 'PREMIUM';
  status: 'ACTIVE' | 'PENDING' | 'SUSPENDED';
}
export interface BillingConfig {
  id: string;
  hospitalId: string;
  consultation: number;
  roomPerDay: number;
}
export interface AuditRecord {
  id: string;
  hospitalId: string;
  action: string;
  at: string;
  actorId: string;
}
export interface AdminData extends ReturnType<typeof createDemoHms> {
  availability?: Availability[];
  clinical?: ClinicalData;
  notificationReads?: Record<string, string[]>;
  operations?: OperationsData;
  staff: StaffRecord[];
  beds: BedRecord[];
  subscriptions: SubscriptionRecord[];
  billingConfigs: BillingConfig[];
  audit: AuditRecord[];
}
export function createAdminData(day: string): AdminData {
  const base = createDemoHms(day);
  return {
    ...base,
    staff: [
      ...base.doctors.map((d) => ({ ...d, role: 'DOCTOR' as const })),
      ...base.hospitals.flatMap((h) =>
        (['NURSE', 'RECEPTIONIST', 'LAB_TECHNICIAN', 'PHARMACIST', 'ACCOUNTANT'] as const).map(
          (role, i) => ({
            id: `${h.id}-staff-${i}`,
            hospitalId: h.id,
            departmentId: base.departments.find((d) => d.hospitalId === h.id)!.id,
            name: `Demo ${role.replaceAll('_', ' ').toLowerCase()}`,
            role,
          }),
        ),
      ),
    ],
    beds: base.hospitals.flatMap((h) =>
      Array.from({ length: 12 }, (_, i) => ({
        id: `${h.id}-bed-${i + 1}`,
        hospitalId: h.id,
        ward: i < 6 ? 'General ward' : 'Recovery ward',
        number: String(i + 1).padStart(2, '0'),
        status: i % 3 === 0 ? ('OCCUPIED' as const) : ('AVAILABLE' as const),
      })),
    ),
    subscriptions: base.hospitals.map((h) => ({
      id: `${h.id}-subscription`,
      hospitalId: h.id,
      plan: 'STANDARD',
      status: 'ACTIVE',
    })),
    billingConfigs: base.hospitals.map((h) => ({
      id: `${h.id}-billing`,
      hospitalId: h.id,
      consultation: 500,
      roomPerDay: 1500,
    })),
    audit: [],
  };
}
const text = z.string().trim().min(2).max(100);
export const schemas = {
  hospitals: z.object({ name: text }),
  departments: z.object({ name: text }),
  staff: z.object({
    name: text,
    departmentId: z.string().min(1),
    role: z.enum(['DOCTOR', 'NURSE', 'RECEPTIONIST', 'LAB_TECHNICIAN', 'PHARMACIST', 'ACCOUNTANT']),
  }),
  wards: z.object({ ward: text, number: z.string().trim().min(1).max(12) }),
  patients: z.object({
    name: text,
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email()
      .refine((v) => v.endsWith('.example'), 'Use a fictional .example email.'),
  }),
  billing: z.object({
    consultation: z.coerce.number().finite().min(0).max(1000000),
    roomPerDay: z.coerce.number().finite().min(0).max(1000000),
  }),
};
export function canManage(user: User, section: AdminSection) {
  if (user.role === 'SUPER_ADMIN') return section === 'hospitals' || section === 'subscriptions';
  if (!user.hospitalId) return false;
  if (user.role === 'HOSPITAL_ADMIN')
    return ['departments', 'staff', 'wards', 'billing'].includes(section);
  return user.role === 'RECEPTIONIST' && section === 'patients';
}
export function scoped<T extends { hospitalId: string }>(user: User, rows: readonly T[]): T[] {
  return user.hospitalId && user.role !== 'SUPER_ADMIN' && user.role !== 'PATIENT'
    ? rows.filter((r) => r.hospitalId === user.hospitalId)
    : [];
}
export function directory(user: User, data: AdminData) {
  if (user.role === 'RECEPTIONIST') return scoped(user, data.patients);
  if (user.role === 'DOCTOR') {
    const assigned = new Set(
      data.appointments
        .filter((a) => a.doctorId === user.id && a.hospitalId === user.hospitalId)
        .map((a) => a.patientId),
    );
    return scoped(user, data.patients).filter((p) => assigned.has(p.id));
  }
  return [];
}
export function addAdminRecord(
  data: AdminData,
  user: User,
  section: Exclude<AdminSection, 'subscriptions'>,
  raw: unknown,
  id: string,
  at: string,
): AdminData {
  if (!canManage(user, section)) throw new Error('Access denied.');
  const h = user.hospitalId ?? id;
  let next: AdminData;
  switch (section) {
    case 'hospitals': {
      const v = schemas.hospitals.parse(raw);
      if (data.hospitals.some((r) => r.name.toLowerCase() === v.name.toLowerCase()))
        throw new Error('Hospital already exists.');
      next = {
        ...data,
        hospitals: [...data.hospitals, { id, name: v.name, status: 'PENDING' }],
        subscriptions: [
          ...data.subscriptions,
          { id: `${id}-subscription`, hospitalId: id, plan: 'BASIC', status: 'PENDING' },
        ],
        billingConfigs: [
          ...data.billingConfigs,
          { id: `${id}-billing`, hospitalId: id, consultation: 0, roomPerDay: 0 },
        ],
      };
      break;
    }
    case 'departments': {
      const v = schemas.departments.parse(raw);
      if (
        data.departments.some(
          (r) => r.hospitalId === h && r.name.toLowerCase() === v.name.toLowerCase(),
        )
      )
        throw new Error('Department already exists.');
      next = { ...data, departments: [...data.departments, { id, hospitalId: h, ...v }] };
      break;
    }
    case 'staff': {
      const v = schemas.staff.parse(raw);
      if (!data.departments.some((r) => r.id === v.departmentId && r.hospitalId === h))
        throw new Error('Invalid department.');
      const row = { id, hospitalId: h, ...v };
      next = {
        ...data,
        staff: [...data.staff, row],
        doctors:
          v.role === 'DOCTOR'
            ? [...data.doctors, { id, hospitalId: h, name: v.name, departmentId: v.departmentId }]
            : data.doctors,
      };
      break;
    }
    case 'wards': {
      const v = schemas.wards.parse(raw);
      if (
        data.beds.some(
          (r) =>
            r.hospitalId === h &&
            r.ward.toLowerCase() === v.ward.toLowerCase() &&
            r.number === v.number,
        )
      )
        throw new Error('Bed already exists.');
      next = { ...data, beds: [...data.beds, { id, hospitalId: h, ...v, status: 'AVAILABLE' }] };
      break;
    }
    case 'patients': {
      const v = schemas.patients.parse(raw);
      if (data.patients.some((r) => r.email === v.email))
        throw new Error('Email already registered.');
      next = { ...data, patients: [...data.patients, { id, hospitalId: h, ...v }] };
      break;
    }
    case 'billing': {
      const v = schemas.billing.parse(raw);
      next = {
        ...data,
        billingConfigs: [
          ...data.billingConfigs.filter((r) => r.hospitalId !== h),
          { id: `${h}-billing`, hospitalId: h, ...v },
        ],
      };
      break;
    }
  }
  return {
    ...next,
    audit: [
      { id, hospitalId: h, actorId: user.id, action: `${section}: record saved`, at },
      ...next.audit,
    ],
  };
}
export function updateAdminStatus(
  data: AdminData,
  user: User,
  section: 'hospitals' | 'subscriptions' | 'wards',
  id: string,
  value: string,
  at: string,
): AdminData {
  if (!canManage(user, section)) throw new Error('Access denied.');
  let next: AdminData;
  let h = id;
  if (section === 'hospitals') {
    const status = z.enum(['ACTIVE', 'PENDING', 'SUSPENDED']).parse(value);
    if (!data.hospitals.some((r) => r.id === id)) throw new Error('Hospital not found.');
    next = { ...data, hospitals: data.hospitals.map((r) => (r.id === id ? { ...r, status } : r)) };
  } else if (section === 'subscriptions') {
    const status = z.enum(['ACTIVE', 'PENDING', 'SUSPENDED']).parse(value);
    const row = data.subscriptions.find((r) => r.id === id);
    if (!row) throw new Error('Subscription not found.');
    h = row.hospitalId;
    next = {
      ...data,
      subscriptions: data.subscriptions.map((r) => (r.id === id ? { ...r, status } : r)),
    };
  } else {
    const status = z.enum(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE']).parse(value);
    const row = data.beds.find((r) => r.id === id && r.hospitalId === user.hospitalId);
    if (!row) throw new Error('Bed not found.');
    h = row.hospitalId;
    next = { ...data, beds: data.beds.map((r) => (r.id === id ? { ...r, status } : r)) };
  }
  return {
    ...next,
    audit: [
      { id: `${id}-${at}`, hospitalId: h, actorId: user.id, action: `${section}: ${value}`, at },
      ...next.audit,
    ],
  };
}
export function replaceAppointments(data: AdminData, appointments: DemoAppointment[]): AdminData {
  return { ...data, appointments };
}
