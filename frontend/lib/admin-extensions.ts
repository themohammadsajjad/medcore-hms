import type { User } from '@medcore/types';
import type { AdminData, SubscriptionRecord } from '@/lib/admin-demo';
import { z } from 'zod';

function audit(
  data: AdminData,
  user: User,
  hospitalId: string,
  id: string,
  action: string,
  at: string,
): AdminData {
  return {
    ...data,
    audit: [{ id: `${id}-${at}`, hospitalId, actorId: user.id, action, at }, ...data.audit],
  };
}
export function allocateBed(
  data: AdminData,
  user: User,
  bedId: string,
  departmentId: string,
  at: string,
): AdminData {
  if (user.role !== 'HOSPITAL_ADMIN' || !user.hospitalId) throw new Error('Access denied.');
  const bed = data.beds.find((b) => b.id === bedId && b.hospitalId === user.hospitalId);
  if (!bed) throw new Error('Bed not found.');
  if (
    departmentId &&
    !data.departments.some((d) => d.id === departmentId && d.hospitalId === bed.hospitalId)
  )
    throw new Error('Invalid department.');
  return audit(
    {
      ...data,
      beds: data.beds.map((b) =>
        b.id === bedId ? { ...b, departmentId: departmentId || undefined } : b,
      ),
    },
    user,
    bed.hospitalId,
    bedId,
    'Bed department allocation updated',
    at,
  );
}
export function departmentOccupancy(data: AdminData, user: User) {
  if (!['SUPER_ADMIN', 'HOSPITAL_ADMIN'].includes(user.role)) return [];
  const hospitals = data.hospitals.filter(
    (h) => user.role === 'SUPER_ADMIN' || h.id === user.hospitalId,
  );
  return hospitals.flatMap((h) => {
    const beds = data.beds.filter((b) => b.hospitalId === h.id);
    const departments = data.departments.filter((d) => d.hospitalId === h.id);
    const groups = [
      ...departments.map((d) => ({
        id: d.id,
        name: d.name,
        beds: beds.filter((b) => b.departmentId === d.id),
      })),
      {
        id: h.id + '-unassigned',
        name: 'Unassigned beds',
        beds: beds.filter((b) => !departments.some((d) => d.id === b.departmentId)),
      },
    ];
    return groups.map((g) => ({
      id: g.id,
      name: g.name,
      hospital: h.name,
      occupied: g.beds.filter((b) => b.status === 'OCCUPIED').length,
      total: g.beds.length,
    }));
  });
}
export function editStaffProfile(
  data: AdminData,
  user: User,
  id: string,
  raw: unknown,
  at: string,
): AdminData {
  if (user.role !== 'HOSPITAL_ADMIN' || !user.hospitalId) throw new Error('Access denied.');
  const row = data.staff.find((s) => s.id === id && s.hospitalId === user.hospitalId);
  if (!row) throw new Error('Staff not found.');
  const v = z
    .object({ name: z.string().trim().min(2).max(100), departmentId: z.string().min(1) })
    .parse(raw);
  if (!data.departments.some((d) => d.id === v.departmentId && d.hospitalId === row.hospitalId))
    throw new Error('Invalid department.');
  return audit(
    {
      ...data,
      staff: data.staff.map((s) => (s.id === id ? { ...s, ...v } : s)),
      doctors: data.doctors.map((d) =>
        d.id === id && d.hospitalId === row.hospitalId ? { ...d, ...v } : d,
      ),
    },
    user,
    row.hospitalId,
    id,
    'Staff profile updated',
    at,
  );
}
export function changeSubscriptionPlan(
  data: AdminData,
  user: User,
  id: string,
  raw: unknown,
  at: string,
): AdminData {
  if (user.role !== 'SUPER_ADMIN') throw new Error('Access denied.');
  const row = data.subscriptions.find((s) => s.id === id);
  if (!row) throw new Error('Subscription not found.');
  const plan: SubscriptionRecord['plan'] = z.enum(['BASIC', 'STANDARD', 'PREMIUM']).parse(raw);
  return audit(
    { ...data, subscriptions: data.subscriptions.map((s) => (s.id === id ? { ...s, plan } : s)) },
    user,
    row.hospitalId,
    id,
    `Subscription plan changed to ${plan}`,
    at,
  );
}

// Primary department stays intact; additional assignments remain scoped to the hospital.
export function assignDoctorDepartments(
  data: AdminData,
  user: User,
  doctorId: string,
  raw: unknown,
  at: string,
): AdminData {
  if (user.role !== 'HOSPITAL_ADMIN' || !user.hospitalId) throw new Error('Access denied.');
  const doctor = data.doctors.find((d) => d.id === doctorId && d.hospitalId === user.hospitalId);
  if (!doctor) throw new Error('Doctor not found.');
  const ids = [...new Set(z.array(z.string().min(1)).max(100).parse(raw))];
  if (
    ids.some(
      (id) => !data.departments.some((d) => d.id === id && d.hospitalId === doctor.hospitalId),
    )
  )
    throw new Error('Invalid department.');
  const additionalDepartmentIds = ids.filter((id) => id !== doctor.departmentId);
  return audit(
    {
      ...data,
      doctors: data.doctors.map((d) =>
        d.id === doctorId && d.hospitalId === doctor.hospitalId
          ? { ...d, additionalDepartmentIds }
          : d,
      ),
    },
    user,
    doctor.hospitalId,
    doctorId,
    'Doctor department assignments updated',
    at,
  );
}
