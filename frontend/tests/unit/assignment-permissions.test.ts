import type { User } from '@medcore/types';
import { createAdminData } from '@/lib/admin-demo';
import { assignDoctorDepartments } from '@/lib/admin-extensions';
import { doctorDepartmentIds } from '@/lib/demo-hms';
import { bookAppointment } from '@/lib/appointment-demo';
import {
  advanceLab,
  canApproveLab,
  clinical,
  visibleReports,
  type LabOrder,
} from '@/lib/clinical-demo';
const day = '2026-12-07';
const at = day + 'T09:00:00Z';
const user = (role: User['role'], id: string): User => ({
  role,
  id,
  name: 'Fictional user',
  email: 'demo@medcore.example',
  hospitalId: 'demo-hospital-01',
});
const admin = user('HOSPITAL_ADMIN', 'admin');
const patient = user('PATIENT', 'demo-patient');
const junior = user('LAB_TECHNICIAN', 'junior');
const senior = { ...junior, id: 'senior', labApproval: true };
const seed = () => createAdminData(day);
const assign = () => {
  const d = seed();
  return assignDoctorDepartments(
    d,
    admin,
    'demo-doctor',
    [d.departments[1].id, d.departments[1].id],
    at,
  );
};
const booking = {
  doctorId: 'demo-doctor',
  patientId: patient.id,
  date: '2026-12-08',
  startTime: '09:00',
  type: 'ROUTINE',
};
test('doctor retains primary department and deduplicates additional assignments', () => {
  const d = assign();
  expect(doctorDepartmentIds(d.doctors[0])).toEqual([d.departments[0].id, d.departments[1].id]);
  expect(d.audit[0].actorId).toBe(admin.id);
  expect(
    doctorDepartmentIds(assignDoctorDepartments(d, admin, 'demo-doctor', [], at).doctors[0]),
  ).toEqual([d.departments[0].id]);
});
test('doctor department assignments enforce role and tenant scope', () => {
  const d = seed();
  expect(() => assignDoctorDepartments(d, patient, 'demo-doctor', [], at)).toThrow('Access denied');
  expect(() => assignDoctorDepartments(d, admin, 'demo-doctor-5', [], at)).toThrow(
    'Doctor not found',
  );
  expect(() => assignDoctorDepartments(d, admin, 'demo-doctor', [d.departments[4].id], at)).toThrow(
    'Invalid department',
  );
});
test('booking stores selected department and conflicts across departments', () => {
  const d = assign();
  const next = bookAppointment(
    d,
    patient,
    { ...booking, departmentId: d.departments[1].id },
    'new',
    day,
  );
  expect(next.appointments.at(-1)?.departmentId).toBe(d.departments[1].id);
  expect(() =>
    bookAppointment(
      next,
      patient,
      { ...booking, departmentId: d.departments[0].id },
      'duplicate',
      day,
    ),
  ).toThrow('SLOT_UNAVAILABLE');
});
test('booking rejects departments not assigned to the doctor', () => {
  const d = seed();
  expect(() =>
    bookAppointment(d, patient, { ...booking, departmentId: d.departments[1].id }, 'bad', day),
  ).toThrow('Doctor is not assigned');
});
test('ordinary technician enters results but only senior may approve', () => {
  const d = seed();
  const row: LabOrder = {
    id: 'lab',
    hospitalId: admin.hospitalId!,
    patientId: patient.id,
    doctorId: 'demo-doctor',
    at,
    encounterId: 'enc',
    kind: 'LAB',
    tests: [{ name: 'Demo', value: null, unit: '', lower: null, upper: null }],
    status: 'ORDERED',
  };
  let next = advanceLab(
    { ...d, clinical: { ...clinical(d), labOrders: [row] } },
    junior,
    'lab',
    'collect',
    null,
  );
  next = advanceLab(next, junior, 'lab', 'result', [
    { value: 1, unit: 'demo', lower: 0, upper: 2 },
  ]);
  expect(canApproveLab(junior)).toBe(false);
  expect(canApproveLab({ ...senior, role: 'DOCTOR' })).toBe(false);
  expect(canApproveLab({ ...senior, hospitalId: null })).toBe(false);
  expect(() => advanceLab(next, junior, 'lab', 'approve', null)).toThrow(
    'Senior laboratory approval required',
  );
  expect(() =>
    advanceLab(next, { ...senior, hospitalId: 'demo-hospital-02' }, 'lab', 'approve', null),
  ).toThrow('Order not found');
  expect(visibleReports(patient, next)).toHaveLength(0);
  expect(visibleReports(patient, advanceLab(next, senior, 'lab', 'approve', null))).toHaveLength(1);
});
