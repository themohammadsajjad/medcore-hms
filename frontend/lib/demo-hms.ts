import type { AppointmentStatus, User } from '@medcore/types';
import { canAccessRecordScope } from '@/lib/permissions';

export interface DemoHospital {
  id: string;
  name: string;
  status: 'ACTIVE' | 'PENDING' | 'SUSPENDED';
}
export interface DemoDepartment {
  id: string;
  hospitalId: string;
  name: string;
}
export interface DemoDoctor {
  additionalDepartmentIds?: string[];
  id: string;
  hospitalId: string;
  departmentId: string;
  name: string;
}
export interface DemoPatient {
  id: string;
  hospitalId: string;
  name: string;
  email: string;
}
export interface DemoAppointment {
  createdAt?: string;
  statusUpdatedAt?: string;
  departmentId?: string;
  followUp?: boolean;
  id: string;
  hospitalId: string;
  doctorId: string;
  patientId: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  status: AppointmentStatus;
  type: 'ROUTINE' | 'EMERGENCY';
}

export function doctorDepartmentIds(doctor: DemoDoctor): string[] {
  return [...new Set([doctor.departmentId, ...(doctor.additionalDepartmentIds ?? [])])];
}

// All identities are fictional. Dates are relative to a supplied reference day.
export function createDemoHms(referenceDate: string) {
  const hospitals: DemoHospital[] = [
    { id: 'demo-hospital-01', name: 'MedCore Riverside (Demo)', status: 'ACTIVE' },
    { id: 'demo-hospital-02', name: 'MedCore Hillview (Demo)', status: 'ACTIVE' },
  ];
  const departments: DemoDepartment[] = hospitals.flatMap((hospital) =>
    ['General Medicine', 'Cardiology', 'Orthopaedics', 'Paediatrics'].map((name, i) => ({
      id: `${hospital.id}-dept-${i + 1}`,
      hospitalId: hospital.id,
      name,
    })),
  );
  const doctors: DemoDoctor[] = departments.map((department, i) => ({
    id: i === 0 ? 'demo-doctor' : `demo-doctor-${i + 1}`,
    hospitalId: department.hospitalId,
    departmentId: department.id,
    name: `Demo Doctor ${i + 1}`,
  }));
  const patients: DemoPatient[] = Array.from({ length: 30 }, (_, i) => ({
    id: i === 0 ? 'demo-patient' : `demo-patient-${i + 1}`,
    hospitalId: hospitals[i < 15 ? 0 : 1].id,
    name: `Fictional Patient ${String(i + 1).padStart(2, '0')}`,
    email: i === 0 ? 'patient@medcore.example' : `patient${i + 1}@medcore.example`,
  }));
  const appointments: DemoAppointment[] = Array.from({ length: 14 }, (_, day) => {
    const date = new Date(`${referenceDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - 14 + day);
    return hospitals.map((hospital, index) => ({
      id: `demo-appointment-${day + 1}-${index + 1}`,
      hospitalId: hospital.id,
      doctorId: doctors[index * 4 + (day % 4)].id,
      departmentId: doctors[index * 4 + (day % 4)].departmentId,
      patientId: patients[index * 15 + day].id,
      date: date.toISOString().slice(0, 10),
      startTime: '10:00',
      durationMinutes: 30,
      status: 'COMPLETED' as const,
      type: 'ROUTINE' as const,
    }));
  }).flat();
  return { hospitals, departments, doctors, patients, appointments };
}

// These filters only scope fictional frontend data; real authorization belongs to the API.
export function visibleAppointments(user: User | null, appointments: readonly DemoAppointment[]) {
  if (!user || !['DOCTOR', 'RECEPTIONIST', 'PATIENT'].includes(user.role)) return [];
  return appointments.filter(
    (appointment) =>
      canAccessRecordScope(user, appointment) &&
      (user.role !== 'DOCTOR' || appointment.doctorId === user.id),
  );
}

export function visiblePatients(user: User | null, patients: readonly DemoPatient[]) {
  if (!user || !['DOCTOR', 'RECEPTIONIST'].includes(user.role)) return [];
  // A doctor's directory will additionally require assignment checks in the API.
  return patients.filter((patient) =>
    canAccessRecordScope(user, { hospitalId: patient.hospitalId, patientId: patient.id }),
  );
}
