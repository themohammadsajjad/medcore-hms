import { createAdminData } from '@/lib/admin-demo';
import {
  addEncounter,
  addVitals,
  addPrescription,
  addLabOrder,
  advanceLab,
  visibleReports,
  clinical,
  clinicalVisible,
  abnormal,
  validateAttachment,
} from '@/lib/clinical-demo';
import type { User } from '@medcore/types';
const user = (role: User['role'], id: string, hospitalId = 'demo-hospital-01'): User => ({
  role,
  id,
  hospitalId,
  name: 'Demo user',
  email: 'demo@medcore.example',
});
const doc = user('DOCTOR', 'demo-doctor');
const lab = { ...user('LAB_TECHNICIAN', 'lab'), labApproval: true };
const patient = user('PATIENT', 'demo-patient');
const at = '2026-12-07T09:00:00Z';
const raw = {
  complaint: 'Fictional complaint',
  symptoms: '',
  differential: '',
  diagnosis: '',
  icd10: 'J06.9',
  treatment: '',
  allergies: '',
  adverseReactions: '',
  medicationHistory: '',
  vaccine: '',
  vaccineBatch: '',
  vaccineDate: '',
  nextDue: '',
  familyHistory: '',
};
const seed = () => createAdminData('2026-12-07');
const visit = 'demo-appointment-1-1';
const encounter = () => addEncounter(seed(), doc, visit, raw, [], 'enc1', at);
test('doctor appends encounter linked to assigned visit', () => {
  const d = encounter();
  expect(clinical(d).encounters[0]).toMatchObject({
    id: 'enc1',
    patientId: 'demo-patient',
    doctorId: doc.id,
  });
  expect(clinical(addEncounter(d, doc, visit, raw, [], 'enc2', at)).encounters).toHaveLength(2);
});
test('wrong doctor and cross-hospital record scope are rejected', () => {
  expect(() => addEncounter(seed(), doc, 'demo-appointment-1-2', raw, [], 'bad', at)).toThrow();
  expect(clinicalVisible(user('DOCTOR', 'other'), clinical(encounter()).encounters)).toHaveLength(
    0,
  );
});
test('patient sees only own encounter and cannot create one', () => {
  expect(clinicalVisible(patient, clinical(encounter()).encounters)).toHaveLength(1);
  expect(
    clinicalVisible(user('PATIENT', 'demo-patient-2'), clinical(encounter()).encounters),
  ).toHaveLength(0);
  expect(() => addEncounter(seed(), patient, visit, raw, [], 'bad', at)).toThrow();
});
test('vitals compute BMI and reject impossible BP ordering', () => {
  const v = {
    systolic: 120,
    diastolic: 80,
    pulse: 70,
    temperature: 37,
    spo2: 98,
    height: 170,
    weight: 65,
  };
  expect(clinical(addVitals(seed(), doc, visit, v, 'v1', at)).vitals[0].bmi).toBe(22.5);
  expect(() => addVitals(seed(), doc, visit, { ...v, systolic: 70 }, 'v2', at)).toThrow();
});
test('prescription requires a doctor-owned encounter and catalogue item', () => {
  const item = {
    medicine: 'Demo Medicine A',
    form: 'tablet',
    dosage: 'Demo only',
    frequency: 'OD',
    duration: 'Demo only',
    instructions: '',
  };
  expect(
    clinical(addPrescription(encounter(), doc, 'enc1', [item], undefined, 'rx1', at)).prescriptions,
  ).toHaveLength(1);
  expect(() =>
    addPrescription(encounter(), doc, 'missing', [item], undefined, 'rx2', at),
  ).toThrow();
});
test('lab approval enforces workflow and patient sees approved result only', () => {
  let d = addLabOrder(encounter(), doc, 'enc1', 'LAB', ['Demo test'], 'lab1', at);
  expect(visibleReports(patient, d)).toHaveLength(0);
  expect(() => advanceLab(d, lab, 'lab1', 'approve', null)).toThrow();
  d = advanceLab(d, lab, 'lab1', 'collect', null);
  d = advanceLab(d, lab, 'lab1', 'result', [{ value: 12, unit: 'demo', lower: 2, upper: 10 }]);
  expect(() => advanceLab(d, doc, 'lab1', 'approve', null)).toThrow();
  d = advanceLab(d, lab, 'lab1', 'approve', null);
  expect(visibleReports(patient, d)).toHaveLength(1);
  expect(abnormal(visibleReports(patient, d)[0].tests[0])).toBe(true);
});
test('cross-hospital lab technician cannot update order', () => {
  const d = addLabOrder(encounter(), doc, 'enc1', 'LAB', ['Demo test'], 'lab1', at);
  expect(() =>
    advanceLab(d, user('LAB_TECHNICIAN', 'other', 'demo-hospital-02'), 'lab1', 'collect', null),
  ).toThrow();
});
test('attachment extension, MIME and size validation', () => {
  expect(() =>
    validateAttachment({ name: 'demo.pdf', type: 'application/pdf', size: 200 }, 'report'),
  ).not.toThrow();
  expect(() =>
    validateAttachment({ name: 'demo.exe', type: 'application/pdf', size: 200 }, 'report'),
  ).toThrow();
  expect(() =>
    validateAttachment(
      { name: 'demo.pdf', type: 'application/pdf', size: 21 * 1024 * 1024 },
      'report',
    ),
  ).toThrow();
});

test('reported family history flags are stored separately from notes', () => {
  const d = addEncounter(
    seed(),
    doc,
    visit,
    {
      ...raw,
      familyHistory: 'Fictional note',
      familyHistoryFlags: ['Diabetes', 'Cardiac disease'],
    },
    [],
    'flags',
    at,
  );
  expect(clinical(d).encounters[0]).toMatchObject({
    familyHistory: 'Fictional note',
    familyHistoryFlags: ['Diabetes', 'Cardiac disease'],
  });
});
test('invalid family history flag is rejected', () => {
  expect(() =>
    addEncounter(
      seed(),
      doc,
      visit,
      { ...raw, familyHistoryFlags: ['Unknown condition'] },
      [],
      'flags',
      at,
    ),
  ).toThrow();
});
test('PDF-only lab report remains hidden until approved', () => {
  const file = { id: 'pdf', name: 'demo.pdf', type: 'application/pdf', size: 100 };
  let d = addLabOrder(encounter(), doc, 'enc1', 'LAB', ['Demo test'], 'pdf-only', at);
  d = advanceLab(d, lab, 'pdf-only', 'collect', null);
  d = advanceLab(d, lab, 'pdf-only', 'result', null, file);
  expect(clinical(d).labOrders[0]).toMatchObject({
    attachment: file,
    status: 'RESULT_ENTERED',
    tests: [{ value: null }],
  });
  expect(visibleReports(patient, d)).toHaveLength(0);
  d = advanceLab(d, lab, 'pdf-only', 'approve', null);
  expect(visibleReports(patient, d)[0].attachment).toEqual(file);
});
test('PDF-only submission requires a valid PDF attachment', () => {
  let d = addLabOrder(encounter(), doc, 'enc1', 'LAB', ['Demo test'], 'pdf-only', at);
  d = advanceLab(d, lab, 'pdf-only', 'collect', null);
  expect(() => advanceLab(d, lab, 'pdf-only', 'result', null)).toThrow('A PDF report is required.');
  expect(() =>
    advanceLab(d, lab, 'pdf-only', 'result', null, {
      id: 'bad',
      name: 'bad.png',
      type: 'image/png',
      size: 100,
    }),
  ).toThrow('Invalid file type');
});
