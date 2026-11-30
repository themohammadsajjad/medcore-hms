import type { Role } from '@medcore/types';

export const modules = [
  {
    number: '01',
    title: 'Authentication',
    category: 'Access management',
    description: 'Role-based workspaces and account management.',
    features: ['Account access', 'OTP verification', 'Role permissions'],
  },
  {
    number: '02',
    title: 'Appointments',
    category: 'Patient scheduling',
    description: 'Coordinate doctor availability and patient visits.',
    features: ['Doctor schedules', 'Appointment booking', 'Visit tracking'],
  },
  {
    number: '03',
    title: 'Medical Records',
    category: 'Clinical care',
    description: 'Organize patient histories and clinical encounters.',
    features: ['Patient history', 'Vitals', 'Clinical documentation'],
  },
  {
    number: '04',
    title: 'Prescriptions',
    category: 'Treatment management',
    description: 'Connect clinical decisions with medication workflows.',
    features: ['Medicine search', 'Dosage instructions', 'Prescriptions'],
  },
  {
    number: '05',
    title: 'Laboratory',
    category: 'Diagnostics',
    description: 'Manage test orders, samples and laboratory reports.',
    features: ['Test orders', 'Sample tracking', 'Report approval'],
  },
  {
    number: '06',
    title: 'Pharmacy',
    category: 'Medication operations',
    description: 'Organize medicine inventory and dispensing.',
    features: ['Stock batches', 'Expiry tracking', 'Dispensing'],
  },
  {
    number: '07',
    title: 'Billing',
    category: 'Financial operations',
    description: 'Coordinate invoices, payments and insurance workflows.',
    features: ['Invoices', 'Payment records', 'Insurance claims'],
  },
  {
    number: '08',
    title: 'Notifications',
    category: 'Communication',
    description: 'Keep care teams and patients informed.',
    features: ['Appointment reminders', 'Report updates', 'Alerts'],
  },
];

export const roleDescriptions: Record<Role, string> = {
  SUPER_ADMIN: 'Manage hospital onboarding and platform-wide operations.',
  HOSPITAL_ADMIN: 'Coordinate departments, staff, beds and hospital performance.',
  DOCTOR: 'Manage consultations, clinical records, prescriptions and availability.',
  NURSE: 'Record patient vitals, medication administration and ward notes.',
  RECEPTIONIST: 'Coordinate patient registration, appointments and invoices.',
  LAB_TECHNICIAN: 'Manage laboratory orders, samples and diagnostic reports.',
  PHARMACIST: 'Handle prescriptions, medicine dispensing and inventory.',
  ACCOUNTANT: 'Manage financial reports, insurance and payment reconciliation.',
  PATIENT: 'Access personal appointments, medical records, reports and payments.',
};
