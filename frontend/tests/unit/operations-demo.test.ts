import type { User } from '@medcore/types';
import { createAdminData } from '@/lib/admin-demo';
import { clinical, addEncounter, addPrescription } from '@/lib/clinical-demo';
import {
  operations,
  dispense,
  stockStatus,
  createInvoice,
  invoiceTotal,
  finalizeInvoice,
  shareInvoice,
  visibleInvoices,
  demoPayment,
  reconcile,
  submitClaim,
  decideClaim,
} from '@/lib/operations-demo';
const today = '2026-12-07',
  at = today + 'T09:00:00Z',
  visit = 'demo-appointment-1-1';
const user = (role: User['role'], id: string, hospitalId = 'demo-hospital-01'): User => ({
  role,
  id,
  hospitalId,
  name: 'Demo user',
  email: 'demo@medcore.example',
});
const doctor = user('DOCTOR', 'demo-doctor'),
  pharmacist = user('PHARMACIST', 'pharmacy'),
  accountant = user('ACCOUNTANT', 'accounts'),
  patient = user('PATIENT', 'demo-patient');
function rx(medicine = 'Demo Medicine A') {
  const data = addEncounter(
    createAdminData(today),
    doctor,
    visit,
    {
      complaint: 'Fictional complaint',
      symptoms: '',
      differential: '',
      diagnosis: '',
      icd10: '',
      treatment: '',
      allergies: '',
      adverseReactions: '',
      medicationHistory: '',
      vaccine: '',
      vaccineBatch: '',
      vaccineDate: '',
      nextDue: '',
      familyHistory: '',
    },
    [],
    'e1',
    at,
  );
  return addPrescription(
    data,
    doctor,
    'e1',
    [
      {
        medicine,
        form: 'tablet',
        dosage: 'Demo',
        frequency: 'OD',
        duration: 'Demo',
        instructions: '',
      },
    ],
    undefined,
    'rx1',
    at,
  );
}
const draft = () =>
  createInvoice(
    createAdminData(today),
    accountant,
    visit,
    [
      { category: 'LAB', description: 'Demo lab', quantity: 3, price: 12.34 },
      { category: 'ROOM', description: 'Demo room', quantity: 1, price: 0 },
    ],
    'i1',
    today,
    at,
  );
const shared = () =>
  shareInvoice(finalizeInvoice(draft(), accountant, 'i1', today), accountant, 'i1', today);
test('FIFO uses oldest eligible batch first and updates prescription status', () => {
  const data = dispense(rx(), pharmacist, 'rx1', [25], 'd1', today, at);
  const o = operations(data, today);
  expect(o.dispensing[0].lines.map((l) => l.quantity)).toEqual([20, 5]);
  expect(o.batches.find((b) => b.id === 'demo-hospital-01-med-0-0')?.quantity).toBe(0);
  expect(clinical(data).prescriptions[0].status).toBe('DISPENSED');
  expect(() => dispense(data, pharmacist, 'rx1', [1], 'd2', today, at)).toThrow();
});
test('expired medicine is quarantined and cannot satisfy a dispense request', () => {
  const data = rx('Demo Medicine D');
  const o = operations(data, today);
  const expired = o.batches.find((b) => b.id === 'demo-hospital-01-med-3-0')!;
  expect(stockStatus(expired, today)).toBe('QUARANTINED');
  expect(() => dispense(data, pharmacist, 'rx1', [41], 'd1', today, at)).toThrow(
    'Insufficient unexpired stock',
  );
  expect(operations(data, today).batches.find((b) => b.id === expired.id)?.quantity).toBe(20);
});
test('cross-hospital staff cannot dispense', () => {
  expect(() =>
    dispense(rx(), user('PHARMACIST', 'other', 'demo-hospital-02'), 'rx1', [1], 'd1', today, at),
  ).toThrow();
});
test('integer paise totals use configured consultation and room rates and reject duplicate visit invoices', () => {
  const d = draft();
  expect(invoiceTotal(operations(d, today).invoices[0])).toBe(203702);
  expect(() => createInvoice(d, accountant, visit, [], 'i2', today, at)).toThrow();
});
test('dispensed medicines are included in visit invoice', () => {
  const data = dispense(rx(), pharmacist, 'rx1', [2], 'd1', today, at);
  const d = createInvoice(data, accountant, visit, [], 'i1', today, at);
  expect(invoiceTotal(operations(d, today).invoices[0])).toBe(56000);
});
test('patients only see shared finalized invoices belonging to themselves', () => {
  expect(visibleInvoices(draft(), patient, today)).toHaveLength(0);
  expect(visibleInvoices(shared(), patient, today)).toHaveLength(1);
  expect(visibleInvoices(shared(), user('PATIENT', 'demo-patient-2'), today)).toHaveLength(0);
  expect(
    visibleInvoices(shared(), user('ACCOUNTANT', 'other', 'demo-hospital-02'), today),
  ).toHaveLength(0);
});
test('failed simulated payment leaves invoice unchanged; successful payment reconciles once', () => {
  const d = shared();
  expect(() => demoPayment(d, patient, 'i1', 'CARD', false, 'p1', today, at)).toThrow('declined');
  expect(operations(d, today).invoices[0].status).toBe('FINALIZED');
  const paid = demoPayment(d, patient, 'i1', 'UPI', true, 'p1', today, at);
  expect(operations(paid, today).invoices[0].payment?.amountPaise).toBe(203702);
  expect(() => demoPayment(paid, patient, 'i1', 'UPI', true, 'p2', today, at)).toThrow();
  expect(
    operations(reconcile(paid, accountant, 'i1', today), today).invoices[0].payment?.reconciled,
  ).toBe(true);
});
test('insurance claim approval requires same-hospital accountant', () => {
  const d = submitClaim(
    shared(),
    accountant,
    'i1',
    { insurer: 'Demo TPA', reference: 'DEMO-1' },
    'c1',
    today,
  );
  expect(() =>
    decideClaim(d, user('ACCOUNTANT', 'other', 'demo-hospital-02'), 'c1', 'APPROVED', today),
  ).toThrow();
  expect(
    operations(decideClaim(d, accountant, 'c1', 'APPROVED', today), today).claims[0].status,
  ).toBe('APPROVED');
});
