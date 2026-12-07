import type { User } from '@medcore/types';
import {
  createAdminData,
  addAdminRecord,
  updateAdminStatus,
  directory,
  scoped,
} from '@/lib/admin-demo';
const data = createAdminData('2026-12-07');
const admin: User = {
  id: 'demo-hospital_admin',
  role: 'HOSPITAL_ADMIN',
  hospitalId: 'demo-hospital-01',
  name: 'Demo Admin',
  email: 'admin@medcore.example',
};
const reception: User = { ...admin, id: 'demo-receptionist', role: 'RECEPTIONIST' };
const doctor: User = { ...admin, id: 'demo-doctor', role: 'DOCTOR' };
const superAdmin: User = { ...admin, role: 'SUPER_ADMIN', hospitalId: null };
const at = '2026-12-07T08:00:00Z';
test('onboarding creates pending hospital and subscription', () => {
  const next = addAdminRecord(
    data,
    superAdmin,
    'hospitals',
    { name: 'Demo Hospital Three' },
    'h3',
    at,
  );
  expect(next.hospitals.at(-1)?.status).toBe('PENDING');
  expect(next.subscriptions.at(-1)?.hospitalId).toBe('h3');
});
test('department additions are tenant scoped and reject duplicates', () => {
  const next = addAdminRecord(data, admin, 'departments', { name: 'Neurology' }, 'd9', at);
  expect(scoped(admin, next.departments)).toHaveLength(5);
  expect(() =>
    addAdminRecord(next, admin, 'departments', { name: 'Neurology' }, 'd10', at),
  ).toThrow('Department already exists');
});
test('staff cannot use a foreign department', () => {
  expect(() =>
    addAdminRecord(
      data,
      admin,
      'staff',
      { name: 'Demo Doctor', role: 'DOCTOR', departmentId: data.departments[4].id },
      'd9',
      at,
    ),
  ).toThrow('Invalid department');
});
test('bed updates reject foreign tenant and unauthorized role', () => {
  expect(() => updateAdminStatus(data, admin, 'wards', data.beds[12].id, 'OCCUPIED', at)).toThrow(
    'Bed not found',
  );
  expect(() => updateAdminStatus(data, doctor, 'wards', data.beds[0].id, 'AVAILABLE', at)).toThrow(
    'Access denied',
  );
});
test('receptionist registers fictional patients; doctor reads assigned patients only', () => {
  const next = addAdminRecord(
    data,
    reception,
    'patients',
    { name: 'New Fictional Patient', email: 'new@medcore.example' },
    'p31',
    at,
  );
  expect(directory(reception, next)).toHaveLength(16);
  expect(directory(doctor, next).length).toBe(4);
  expect(() =>
    addAdminRecord(
      data,
      reception,
      'patients',
      { name: 'Real email', email: 'test@gmail.com' },
      'p32',
      at,
    ),
  ).toThrow();
});
test('billing config rejects negative charges', () => {
  expect(() =>
    addAdminRecord(data, admin, 'billing', { consultation: -1, roomPerDay: 100 }, 'b', at),
  ).toThrow();
});
