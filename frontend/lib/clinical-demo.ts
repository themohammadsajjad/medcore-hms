import { z } from 'zod';
import type { User } from '@medcore/types';
import type { AdminData } from '@/lib/admin-demo';
import { calculateBMI } from '@/lib/bmi';

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
}
export interface ClinicalScope {
  id: string;
  hospitalId: string;
  patientId: string;
  doctorId: string;
  at: string;
}
const short = z.string().trim().min(1).max(200);
const note = z.string().trim().max(4000);
const vitals = z
  .object({
    systolic: z.coerce.number().int().min(40).max(300),
    diastolic: z.coerce.number().int().min(20).max(200),
    pulse: z.coerce.number().int().min(20).max(250),
    temperature: z.coerce.number().min(25).max(45),
    spo2: z.coerce.number().min(0).max(100),
    height: z.coerce.number().min(20).max(250),
    weight: z.coerce.number().min(0.5).max(400),
  })
  .refine((v) => v.systolic > v.diastolic, 'Systolic must exceed diastolic.');
export const FAMILY_HISTORY_FLAGS = [
  'Diabetes',
  'Hypertension',
  'Cancer',
  'Cardiac disease',
] as const;
export const encounterSchema = z.object({
  complaint: short,
  symptoms: note,
  differential: note,
  diagnosis: note,
  icd10: z
    .string()
    .trim()
    .max(20)
    .refine(
      (v) => !v || /^[A-Z][0-9]{2}(\.[A-Z0-9]{1,4})?$/i.test(v),
      'Enter an ICD-10 code such as J06.9.',
    ),
  treatment: note,
  allergies: note,
  adverseReactions: note,
  medicationHistory: note,
  vaccine: z.string().trim().max(100),
  vaccineBatch: z.string().trim().max(100),
  vaccineDate: z.string().max(10),
  nextDue: z.string().max(10),
  familyHistory: note,
  familyHistoryFlags: z.array(z.enum(FAMILY_HISTORY_FLAGS)).max(4).optional(),
});
export interface Encounter extends ClinicalScope, z.infer<typeof encounterSchema> {
  appointmentId: string;
  attachments: Attachment[];
}
export interface VitalNote extends ClinicalScope, z.infer<typeof vitals> {
  appointmentId: string;
  author: string;
  bmi: number | null;
}
export interface MedicationNote extends ClinicalScope {
  appointmentId: string;
  author: string;
  note: string;
}
export const MEDICINES = [
  'Demo Medicine A',
  'Demo Medicine B',
  'Demo Medicine C',
  'Demo Medicine D',
];
const itemSchema = z.object({
  medicine: short,
  form: z.enum(['tablet', 'capsule', 'syrup', 'injection', 'topical']),
  dosage: short,
  frequency: z.enum(['OD', 'BD', 'TDS', 'QID', 'SOS']),
  duration: short,
  instructions: note,
});
export type PrescriptionItem = z.infer<typeof itemSchema>;
export interface Prescription extends ClinicalScope {
  encounterId: string;
  items: PrescriptionItem[];
  signature?: Attachment;
  status: 'ISSUED' | 'DISPENSED';
}
export interface LabTest {
  name: string;
  value: number | null;
  unit: string;
  lower: number | null;
  upper: number | null;
}
export interface LabOrder extends ClinicalScope {
  encounterId: string;
  kind: 'LAB' | 'RADIOLOGY';
  tests: LabTest[];
  status: 'ORDERED' | 'SAMPLE_COLLECTED' | 'RESULT_ENTERED' | 'APPROVED';
  attachment?: Attachment;
  approvedBy?: string;
  approvedAt?: string;
}
export interface ClinicalData {
  encounters: Encounter[];
  vitals: VitalNote[];
  medication: MedicationNote[];
  prescriptions: Prescription[];
  labOrders: LabOrder[];
}
export function clinical(data: AdminData): ClinicalData {
  return (
    data.clinical ?? {
      encounters: [],
      vitals: [],
      medication: [],
      prescriptions: [],
      labOrders: [],
    }
  );
}
export function clinicalVisible<T extends ClinicalScope>(user: User, rows: readonly T[]): T[] {
  if (!user.hospitalId || user.role === 'SUPER_ADMIN') return [];
  return rows.filter(
    (r) =>
      r.hospitalId === user.hospitalId &&
      (user.role !== 'DOCTOR' || r.doctorId === user.id) &&
      (user.role !== 'PATIENT' || r.patientId === user.id),
  );
}
export function clinicalVisits(data: AdminData, user: User) {
  if (!['DOCTOR', 'NURSE'].includes(user.role)) return [];
  return data.appointments.filter(
    (a) =>
      a.hospitalId === user.hospitalId &&
      (user.role !== 'DOCTOR' || a.doctorId === user.id) &&
      ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(a.status),
  );
}
function visitScope(
  data: AdminData,
  user: User,
  appointmentId: string,
  id: string,
  at: string,
): ClinicalScope {
  const a = clinicalVisits(data, user).find((r) => r.id === appointmentId);
  if (!a) throw new Error('Visit not found or access denied.');
  return { id, hospitalId: a.hospitalId, patientId: a.patientId, doctorId: a.doctorId, at };
}
function encounterScope(
  data: AdminData,
  user: User,
  encounterId: string,
  id: string,
  at: string,
): ClinicalScope {
  if (user.role !== 'DOCTOR') throw new Error('Access denied.');
  const e = clinicalVisible(user, clinical(data).encounters).find((r) => r.id === encounterId);
  if (!e) throw new Error('Encounter not found or access denied.');
  return { id, hospitalId: e.hospitalId, patientId: e.patientId, doctorId: e.doctorId, at };
}
export function addEncounter(
  data: AdminData,
  user: User,
  appointmentId: string,
  raw: unknown,
  attachments: Attachment[],
  id: string,
  at: string,
): AdminData {
  if (user.role !== 'DOCTOR') throw new Error('Access denied.');
  const c = clinical(data);
  const row = {
    ...visitScope(data, user, appointmentId, id, at),
    ...encounterSchema.parse(raw),
    appointmentId,
    attachments,
  };
  return { ...data, clinical: { ...c, encounters: [...c.encounters, row] } };
}
export function addVitals(
  data: AdminData,
  user: User,
  appointmentId: string,
  raw: unknown,
  id: string,
  at: string,
): AdminData {
  const c = clinical(data);
  const v = vitals.parse(raw);
  const row = {
    ...visitScope(data, user, appointmentId, id, at),
    ...v,
    appointmentId,
    author: user.name,
    bmi: calculateBMI(v.weight, v.height),
  };
  return { ...data, clinical: { ...c, vitals: [...c.vitals, row] } };
}
export function addMedicationNote(
  data: AdminData,
  user: User,
  appointmentId: string,
  raw: unknown,
  id: string,
  at: string,
): AdminData {
  if (user.role !== 'NURSE') throw new Error('Access denied.');
  const c = clinical(data);
  const value = z.string().trim().min(1).max(4000).parse(raw);
  return {
    ...data,
    clinical: {
      ...c,
      medication: [
        ...c.medication,
        {
          ...visitScope(data, user, appointmentId, id, at),
          appointmentId,
          author: user.name,
          note: value,
        },
      ],
    },
  };
}
export function addPrescription(
  data: AdminData,
  user: User,
  encounterId: string,
  raw: unknown,
  signature: Attachment | undefined,
  id: string,
  at: string,
): AdminData {
  const c = clinical(data);
  const items = z.array(itemSchema).min(1).max(20).parse(raw);
  if (items.some((item) => !MEDICINES.includes(item.medicine)))
    throw new Error('Select a fictional catalogue medicine.');
  const row: Prescription = {
    ...encounterScope(data, user, encounterId, id, at),
    encounterId,
    items,
    signature,
    status: 'ISSUED',
  };
  return { ...data, clinical: { ...c, prescriptions: [...c.prescriptions, row] } };
}
export function addLabOrder(
  data: AdminData,
  user: User,
  encounterId: string,
  kind: unknown,
  names: unknown,
  id: string,
  at: string,
): AdminData {
  const c = clinical(data);
  const list = z.array(short).min(1).max(15).parse(names);
  const row: LabOrder = {
    ...encounterScope(data, user, encounterId, id, at),
    encounterId,
    kind: z.enum(['LAB', 'RADIOLOGY']).parse(kind),
    tests: list.map((name) => ({ name, value: null, unit: '', lower: null, upper: null })),
    status: 'ORDERED',
  };
  return { ...data, clinical: { ...c, labOrders: [...c.labOrders, row] } };
}
const resultSchema = z
  .object({
    value: z.coerce.number().finite(),
    unit: short,
    lower: z.coerce.number().finite(),
    upper: z.coerce.number().finite(),
  })
  .refine((v) => v.lower <= v.upper, 'Invalid reference range.');
export function canApproveLab(user: User): boolean {
  return user.role === 'LAB_TECHNICIAN' && user.labApproval === true && !!user.hospitalId;
}
export function advanceLab(
  data: AdminData,
  user: User,
  id: string,
  action: 'collect' | 'result' | 'approve',
  raw: unknown,
  attachment?: Attachment,
  at = new Date().toISOString(),
): AdminData {
  if (user.role !== 'LAB_TECHNICIAN' && !(user.role === 'RECEPTIONIST' && action === 'collect'))
    throw new Error('Access denied.');
  if (action === 'approve' && !canApproveLab(user))
    throw new Error('Senior laboratory approval required.');
  const c = clinical(data);
  const row = clinicalVisible(user, c.labOrders).find((r) => r.id === id);
  if (!row) throw new Error('Order not found.');
  let next: LabOrder;
  if (action === 'collect' && row.status === 'ORDERED')
    next = { ...row, status: 'SAMPLE_COLLECTED' };
  else if (action === 'result' && row.status === 'SAMPLE_COLLECTED') {
    if (raw === null) {
      if (!attachment) throw new Error('A PDF report is required.');
      validateAttachment(attachment, 'report');
      next = { ...row, attachment, status: 'RESULT_ENTERED' };
      return {
        ...data,
        clinical: { ...c, labOrders: c.labOrders.map((r) => (r.id === id ? next : r)) },
      };
    }
    const values = z.array(resultSchema).parse(raw);
    if (values.length !== row.tests.length) throw new Error('Enter all test results.');
    next = {
      ...row,
      tests: row.tests.map((t, i) => ({ ...t, ...values[i] })),
      attachment,
      status: 'RESULT_ENTERED',
    };
  } else if (action === 'approve' && row.status === 'RESULT_ENTERED')
    next = { ...row, status: 'APPROVED', approvedBy: user.id, approvedAt: at };
  else throw new Error('Invalid laboratory transition.');
  return {
    ...data,
    clinical: { ...c, labOrders: c.labOrders.map((r) => (r.id === id ? next : r)) },
  };
}
export function visibleReports(user: User, data: AdminData) {
  return ['PATIENT', 'DOCTOR', 'LAB_TECHNICIAN'].includes(user.role)
    ? clinicalVisible(user, clinical(data).labOrders).filter((r) => r.status === 'APPROVED')
    : [];
}
export function abnormal(t: LabTest) {
  return (
    t.value !== null &&
    t.lower !== null &&
    t.upper !== null &&
    (t.value < t.lower || t.value > t.upper)
  );
}
export function validateAttachment(
  file: Pick<Attachment, 'name' | 'type' | 'size'>,
  kind: 'document' | 'report' | 'signature',
) {
  const allowed =
    kind === 'report'
      ? { 'application/pdf': /\.pdf$/i }
      : kind === 'signature'
        ? { 'image/png': /\.png$/i, 'image/svg+xml': /\.svg$/i }
        : { 'application/pdf': /\.pdf$/i, 'image/png': /\.png$/i, 'image/jpeg': /\.jpe?g$/i };
  const pattern = (allowed as Record<string, RegExp | undefined>)[file.type];
  if (!pattern?.test(file.name) || file.size <= 0 || file.size > 20 * 1024 * 1024)
    throw new Error('Invalid file type or size (maximum 20 MB).');
}
