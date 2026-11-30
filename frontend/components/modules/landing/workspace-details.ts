import type { Role } from '@medcore/types';

export const workspaceDetails: Record<
  Role,
  { tasks: { title: string; detail: string }[]; benefit: string }
> = {
  SUPER_ADMIN: {
    tasks: [
      {
        title: 'Hospital onboarding',
        detail: 'Review hospital registrations and verification requests.',
      },
      { title: 'Subscriptions', detail: 'Manage hospital plans and subscription status.' },
      { title: 'Platform analytics', detail: 'Review platform-wide operational trends.' },
    ],
    benefit: 'Coordinate multiple hospitals from one platform-level workspace.',
  },
  HOSPITAL_ADMIN: {
    tasks: [
      {
        title: 'Staff management',
        detail: 'Organize departments, staff assignments and doctor availability.',
      },
      { title: 'Bed occupancy', detail: 'Review bed availability and ward capacity.' },
      {
        title: 'Hospital analytics',
        detail: 'Track hospital activity, revenue and operational performance.',
      },
    ],
    benefit: 'Plan hospital resources and coordinate daily operations.',
  },
  DOCTOR: {
    tasks: [
      {
        title: 'Appointments',
        detail: 'Review scheduled visits and manage consultation availability.',
      },
      {
        title: 'Medical records',
        detail: 'Review patient history, vitals and document consultations.',
      },
      {
        title: 'Prescriptions',
        detail: 'Create treatment instructions and request diagnostic tests.',
      },
    ],
    benefit: 'Keep clinical information and treatment workflows together during consultations.',
  },
  NURSE: {
    tasks: [
      { title: 'Patient vitals', detail: 'Record and review vital signs for assigned patients.' },
      { title: 'Medication', detail: 'Document medication administration as instructed.' },
      { title: 'Ward notes', detail: 'Maintain care notes and coordinate ward activities.' },
    ],
    benefit: 'Support consistent bedside care and communication across shifts.',
  },
  RECEPTIONIST: {
    tasks: [
      {
        title: 'Patient registration',
        detail: 'Register patients and maintain their contact information.',
      },
      { title: 'Appointments', detail: 'Book, reschedule and coordinate patient visits.' },
      { title: 'Invoices', detail: 'Prepare visit invoices and coordinate billing.' },
    ],
    benefit: 'Streamline the patient arrival and front-desk workflow.',
  },
  LAB_TECHNICIAN: {
    tasks: [
      { title: 'Test orders', detail: 'Review requested diagnostic tests and laboratory orders.' },
      { title: 'Sample collection', detail: 'Record sample collection and processing status.' },
      {
        title: 'Report approval',
        detail: 'Upload results and follow the authorized review workflow.',
      },
    ],
    benefit: 'Keep diagnostic orders, samples and results organized from request to report.',
  },
  PHARMACIST: {
    tasks: [
      { title: 'Prescriptions', detail: 'Review prescriptions and medication instructions.' },
      {
        title: 'Medicine stock',
        detail: 'Track medicine batches, quantities, expiry and reorder needs.',
      },
      { title: 'Dispensing', detail: 'Record dispensing against valid prescriptions.' },
    ],
    benefit: 'Coordinate medicine availability and dispensing with clinical care.',
  },
  ACCOUNTANT: {
    tasks: [
      { title: 'Financial reports', detail: 'Review invoices, revenue and financial activity.' },
      { title: 'Insurance claims', detail: 'Track insurance and TPA documentation and claims.' },
      { title: 'Reconciliation', detail: 'Reconcile verified payments and outstanding balances.' },
    ],
    benefit: 'Keep billing, payments and financial reporting organized in one place.',
  },
  PATIENT: {
    tasks: [
      {
        title: 'Book appointment',
        detail: 'Explore doctor availability and request appointments.',
      },
      {
        title: 'Medical reports',
        detail: 'View personal medical records, prescriptions and released reports.',
      },
      { title: 'Payments', detail: 'Review personal invoices, payment status and receipts.' },
    ],
    benefit: 'Access your own care journey and related information in one workspace.',
  },
};
