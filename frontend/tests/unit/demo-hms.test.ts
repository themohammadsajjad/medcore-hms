import type { User } from '@medcore/types';
import { createDemoHms, visibleAppointments, visiblePatients } from '@/lib/demo-hms';

const data = createDemoHms('2026-12-07');
const doctor: User = {
  id: 'demo-doctor',
  role: 'DOCTOR',
  name: 'Demo Doctor',
  email: 'doctor@medcore.example',
  hospitalId: 'demo-hospital-01',
};
const patient: User = {
  id: 'demo-patient',
  role: 'PATIENT',
  name: 'Demo Patient',
  email: 'patient@medcore.example',
  hospitalId: 'demo-hospital-01',
};

test('seed includes two hospitals, eight doctors and thirty patients', () => {
  expect(data.hospitals).toHaveLength(2);
  expect(data.doctors).toHaveLength(8);
  expect(data.patients).toHaveLength(30);
});
test('fourteen days of history have valid tenant-linked patient and doctor references', () => {
  expect(new Set(data.appointments.map((a) => a.date)).size).toBe(14);
  expect(data.appointments).toHaveLength(28);
  for (const a of data.appointments) {
    expect(data.patients.find((p) => p.id === a.patientId)?.hospitalId).toBe(a.hospitalId);
    expect(data.doctors.find((d) => d.id === a.doctorId)?.hospitalId).toBe(a.hospitalId);
  }
});
test('doctor sees only assigned appointments in the same hospital', () => {
  const results = visibleAppointments(doctor, data.appointments);
  expect(results.length).toBeGreaterThan(0);
  expect(results.every((a) => a.doctorId === doctor.id && a.hospitalId === doctor.hospitalId)).toBe(
    true,
  );
});
test('patient sees only own appointments and cannot read the staff directory', () => {
  const results = visibleAppointments(patient, data.appointments);
  expect(results).toHaveLength(1);
  expect(results[0].patientId).toBe(patient.id);
  expect(visiblePatients(patient, data.patients)).toEqual([]);
});
test('staff directory is tenant scoped and signed-out users see nothing', () => {
  expect(visiblePatients(doctor, data.patients)).toHaveLength(15);
  expect(
    visiblePatients(doctor, data.patients).every((p) => p.hospitalId === doctor.hospitalId),
  ).toBe(true);
  expect(visibleAppointments(null, data.appointments)).toEqual([]);
  expect(visiblePatients(null, data.patients)).toEqual([]);
});
