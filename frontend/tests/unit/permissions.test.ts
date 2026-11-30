import type { User } from '@medcore/types';
import { canAccessSection, sectionsForRole, canAccessRecordScope } from '@/lib/permissions';

const patient: User = {
  id: 'p1',
  name: 'Demo patient',
  email: 'p1@medcore.example',
  role: 'PATIENT',
  hospitalId: 'h1',
};
const doctor: User = { ...patient, id: 'd1', role: 'DOCTOR' };

test('all roles have overview, profile and notifications', () => {
  for (const role of [
    'SUPER_ADMIN',
    'HOSPITAL_ADMIN',
    'DOCTOR',
    'NURSE',
    'RECEPTIONIST',
    'LAB_TECHNICIAN',
    'PHARMACIST',
    'ACCOUNTANT',
    'PATIENT',
  ] as const) {
    expect(sectionsForRole(role)).toEqual(
      expect.arrayContaining(['overview', 'profile', 'notifications']),
    );
    expect(new Set(sectionsForRole(role)).size).toBe(sectionsForRole(role).length);
  }
});
test('patient cannot access staff modules', () => {
  expect(canAccessSection('PATIENT', 'records')).toBe(true);
  expect(canAccessSection('PATIENT', 'staff')).toBe(false);
  expect(canAccessSection('PATIENT', 'inventory')).toBe(false);
});
test('module access is role specific and unknown sections are denied', () => {
  expect(canAccessSection('DOCTOR', 'availability')).toBe(true);
  expect(canAccessSection('ACCOUNTANT', 'availability')).toBe(false);
  expect(canAccessSection('SUPER_ADMIN', 'records')).toBe(false);
  expect(canAccessSection('DOCTOR', '__proto__')).toBe(false);
});
test('staff scope rejects another hospital', () => {
  expect(canAccessRecordScope(doctor, { hospitalId: 'h1' })).toBe(true);
  expect(canAccessRecordScope(doctor, { hospitalId: 'h2' })).toBe(false);
});
test('patient scope requires ownership and same hospital', () => {
  expect(canAccessRecordScope(patient, { hospitalId: 'h1', patientId: 'p1' })).toBe(true);
  expect(canAccessRecordScope(patient, { hospitalId: 'h1', patientId: 'p2' })).toBe(false);
  expect(canAccessRecordScope(patient, { hospitalId: 'h1' })).toBe(false);
  expect(canAccessRecordScope(patient, { hospitalId: 'h2', patientId: 'p1' })).toBe(false);
});
test('missing session or hospital scope cannot authorize clinical records', () => {
  expect(canAccessRecordScope(null, { hospitalId: 'h1' })).toBe(false);
  expect(
    canAccessRecordScope(
      { ...doctor, role: 'SUPER_ADMIN', hospitalId: null },
      { hospitalId: 'h1' },
    ),
  ).toBe(false);
});
