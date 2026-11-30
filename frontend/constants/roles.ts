import type { Role } from '@medcore/types';

export const ROLES: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  HOSPITAL_ADMIN: 'Hospital Admin',
  DOCTOR: 'Doctor',
  NURSE: 'Nurse',
  RECEPTIONIST: 'Receptionist',
  LAB_TECHNICIAN: 'Lab Technician',
  PHARMACIST: 'Pharmacist',
  ACCOUNTANT: 'Accountant',
  PATIENT: 'Patient',
};

export const ROLE_HOME: Record<Role, string> = {
  SUPER_ADMIN: '/super-admin',
  HOSPITAL_ADMIN: '/admin',
  DOCTOR: '/doctor',
  NURSE: '/nurse',
  RECEPTIONIST: '/reception',
  LAB_TECHNICIAN: '/laboratory',
  PHARMACIST: '/pharmacy',
  ACCOUNTANT: '/accounts',
  PATIENT: '/patient',
};
