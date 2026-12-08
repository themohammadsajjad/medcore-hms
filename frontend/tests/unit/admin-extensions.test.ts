import type { User } from '@medcore/types';
import { createAdminData } from '@/lib/admin-demo';
import {
  allocateBed,
  departmentOccupancy,
  editStaffProfile,
  changeSubscriptionPlan,
} from '@/lib/admin-extensions';
import { advanceLab, clinical, type LabOrder } from '@/lib/clinical-demo';
import { bookAppointment } from '@/lib/appointment-demo';
const at = '2026-12-08T10:00:00Z';
const admin: User = {
  id: 'admin',
  role: 'HOSPITAL_ADMIN',
  name: 'Demo admin',
  email: 'admin@medcore.example',
  hospitalId: 'demo-hospital-01',
};
const reception: User = { ...admin, id: 'reception', role: 'RECEPTIONIST' };
const platform: User = { ...admin, id: 'platform', role: 'SUPER_ADMIN', hospitalId: null };
const seed = () => createAdminData('2026-12-08');
test('explicit bed allocation updates the department heat map and audit', () => {
  const d = seed();
  const bed = d.beds[0];
  const dep = d.departments[0];
  const next = allocateBed(d, admin, bed.id, dep.id, at);
  expect(departmentOccupancy(next, admin).find((r) => r.id === dep.id)).toMatchObject({
    total: 1,
    occupied: 1,
  });
  expect(next.audit[0].actorId).toBe(admin.id);
  expect(departmentOccupancy(next, admin).find((r) => r.name === 'Unassigned beds')?.total).toBe(
    11,
  );
  expect(allocateBed(next, admin, bed.id, '', at).beds[0].departmentId).toBeUndefined();
});
test('bed allocation rejects foreign departments and unauthorized users', () => {
  const d = seed();
  expect(() => allocateBed(d, admin, d.beds[0].id, d.departments[4].id, at)).toThrow(
    'Invalid department',
  );
  expect(() => allocateBed(d, reception, d.beds[0].id, d.departments[0].id, at)).toThrow(
    'Access denied',
  );
  expect(() => allocateBed(d, admin, d.beds[12].id, d.departments[0].id, at)).toThrow(
    'Bed not found',
  );
  expect(departmentOccupancy(d, reception)).toEqual([]);
  expect(departmentOccupancy(d, platform)).toHaveLength(10);
});
test('doctor profile updates keep roster and staff directory consistent', () => {
  const d = seed();
  const next = editStaffProfile(
    d,
    admin,
    'demo-doctor',
    { name: 'Updated Demo Doctor', departmentId: d.departments[1].id },
    at,
  );
  expect(next.doctors[0]).toMatchObject({
    name: 'Updated Demo Doctor',
    departmentId: d.departments[1].id,
  });
  expect(next.staff[0].name).toBe('Updated Demo Doctor');
  expect(() =>
    editStaffProfile(
      d,
      admin,
      'demo-doctor-5',
      { name: 'Other', departmentId: d.departments[0].id },
      at,
    ),
  ).toThrow('Staff not found');
  expect(() => editStaffProfile(d, reception, 'demo-doctor', {}, at)).toThrow('Access denied');
  expect(() =>
    editStaffProfile(
      d,
      admin,
      'demo-doctor',
      { name: 'Valid', departmentId: d.departments[4].id },
      at,
    ),
  ).toThrow('Invalid department');
});
test('subscription plans require platform authorization and a valid plan', () => {
  const d = seed();
  const id = d.subscriptions[0].id;
  expect(changeSubscriptionPlan(d, platform, id, 'PREMIUM', at).subscriptions[0].plan).toBe(
    'PREMIUM',
  );
  expect(() => changeSubscriptionPlan(d, admin, id, 'BASIC', at)).toThrow('Access denied');
  expect(() => changeSubscriptionPlan(d, platform, 'missing', 'BASIC', at)).toThrow(
    'Subscription not found',
  );
  expect(() => changeSubscriptionPlan(d, platform, id, 'UNKNOWN', at)).toThrow();
});
test('reception can collect samples but cannot enter or approve results', () => {
  const d = seed();
  const row: LabOrder = {
    id: 'lab-test',
    hospitalId: admin.hospitalId!,
    doctorId: 'demo-doctor',
    patientId: 'demo-patient',
    encounterId: 'fictional',
    at,
    kind: 'LAB',
    tests: [{ name: 'Demo test', value: null, unit: '', lower: null, upper: null }],
    status: 'ORDERED',
  };
  d.clinical = { ...clinical(d), labOrders: [row] };
  const next = advanceLab(d, reception, row.id, 'collect', null);
  expect(clinical(next).labOrders[0].status).toBe('SAMPLE_COLLECTED');
  expect(() => advanceLab(next, reception, row.id, 'result', [])).toThrow('Access denied');
  expect(() => advanceLab(next, reception, row.id, 'approve', null)).toThrow('Access denied');
  expect(() =>
    advanceLab(d, { ...reception, hospitalId: 'demo-hospital-02' }, row.id, 'collect', null),
  ).toThrow();
});
test('follow-up classification persists on the booked visit', () => {
  const d = bookAppointment(
    seed(),
    reception,
    {
      doctorId: 'demo-doctor',
      patientId: 'demo-patient',
      date: '2026-12-09',
      startTime: '09:00',
      type: 'ROUTINE',
      followUp: true,
    },
    'follow-up',
    '2026-12-08',
  );
  expect(d.appointments.at(-1)?.followUp).toBe(true);
});
