import type { User } from '@medcore/types';
import { createAdminData } from '@/lib/admin-demo';
import {
  workspaceInsights,
  workspaceSearch,
  workflowNotifications,
} from '@/lib/workspace-insights';
import { operations } from '@/lib/operations-demo';
const today = '2026-12-08';
const user = (
  role: User['role'],
  id: string,
  hospitalId: string | null = 'demo-hospital-01',
): User => ({ role, id, hospitalId, name: 'Demo', email: 'demo@medcore.example' });
test('platform and hospital analytics use different scopes', () => {
  const d = createAdminData(today);
  const platform = workspaceInsights(d, user('SUPER_ADMIN', 'admin', null), today);
  const hospital = workspaceInsights(d, user('HOSPITAL_ADMIN', 'h'), today);
  expect(platform.cards[0].value).toBe(2);
  expect(hospital.cards.find((c) => c.label === 'Active doctors (roster)')?.value).toBe(4);
  expect(hospital.wards.every((w) => w.id.startsWith('demo-hospital-01|'))).toBe(true);
});
test('patient insights show only own visits and suppress financial trend', () => {
  const d = createAdminData(today);
  const v = workspaceInsights(d, user('PATIENT', 'demo-patient'), today);
  expect(v.visits).toHaveLength(1);
  expect(v.visits[0].patientId).toBe('demo-patient');
  expect(v.trend.every((t) => t.revenue === 0)).toBe(true);
});
test('directory search is hospital and doctor assignment scoped', () => {
  const d = createAdminData(today);
  expect(workspaceSearch(d, user('RECEPTIONIST', 'r'), 'Fictional Patient', today)).toHaveLength(
    15,
  );
  expect(
    workspaceSearch(d, user('DOCTOR', 'demo-doctor'), 'Fictional Patient', today),
  ).toHaveLength(4);
  expect(
    workspaceSearch(d, user('PATIENT', 'demo-patient'), 'Fictional Patient', today),
  ).toHaveLength(0);
});
test('appointment confirmation and reminder target the appointment owner', () => {
  const d = createAdminData(today);
  d.appointments = [{ ...d.appointments[0], date: today, startTime: '10:30', status: 'CONFIRMED' }];
  const now = new Date(today + 'T10:00:00');
  expect(
    workflowNotifications(d, user('PATIENT', 'demo-patient'), now).map((n) => n.title),
  ).toEqual(expect.arrayContaining(['Appointment confirmed', 'Appointment reminder']));
  expect(workflowNotifications(d, user('PATIENT', 'demo-patient-2'), now)).toHaveLength(0);
});
test('stock notifications stay in the authorized hospital and staff roles', () => {
  const d = createAdminData(today);
  const o = operations(d, today);
  d.operations = { ...o, batches: o.batches.map((b, i) => (i === 0 ? { ...b, quantity: 0 } : b)) };
  const now = new Date(today + 'T09:00:00');
  expect(
    workflowNotifications(d, user('PHARMACIST', 'pharmacy'), now).some(
      (n) => n.title === 'Low stock',
    ),
  ).toBe(true);
  expect(
    workflowNotifications(d, user('PHARMACIST', 'other', 'demo-hospital-02'), now),
  ).toHaveLength(0);
  expect(workflowNotifications(d, user('PATIENT', 'demo-patient'), now)).toHaveLength(0);
});
