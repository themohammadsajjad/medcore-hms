import type { User } from '@medcore/types';
import { createAdminData } from '@/lib/admin-demo';
import { addEncounter, addLabOrder, advanceLab } from '@/lib/clinical-demo';
import {
  createInvoice,
  recordVisitCharge,
  refreshDraftInvoice,
  finalizeInvoice,
  operations,
  invoiceTotal,
} from '@/lib/operations-demo';
import { patientVisitGrowth } from '@/lib/workspace-insights';
const today = '2026-12-07',
  at = today + 'T09:00:00Z',
  visit = 'demo-appointment-1-1';
const user = (role: User['role'], id: string, hospitalId = 'demo-hospital-01'): User => ({
  role,
  id,
  hospitalId,
  name: 'Demo',
  email: 'demo@medcore.example',
});
const accountant = user('ACCOUNTANT', 'demo-accountant'),
  doctor = user('DOCTOR', 'demo-doctor'),
  lab = { ...user('LAB_TECHNICIAN', 'demo-lab_technician'), labApproval: true },
  admin = user('HOSPITAL_ADMIN', 'demo-hospital_admin');
const seed = () => createAdminData(today);
const draft = () => createInvoice(seed(), accountant, visit, [], 'invoice', today, at);
function ordered() {
  const d = addEncounter(
    seed(),
    doctor,
    visit,
    {
      complaint: 'Demo',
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
    'enc',
    at,
  );
  return addLabOrder(d, doctor, 'enc', 'LAB', ['Demo test'], 'order', at);
}
test('verified room service refreshes draft and finalization locks further charges', () => {
  const d = recordVisitCharge(draft(), accountant, visit, { category: 'ROOM', days: 2 }, today, at);
  const r = refreshDraftInvoice(d, accountant, 'invoice', today);
  expect(invoiceTotal(operations(r, today).invoices[0])).toBe(350000);
  expect(operations(r, today).invoices[0].id).toBe('invoice');
  const finalized = finalizeInvoice(d, accountant, 'invoice', today);
  expect(invoiceTotal(operations(finalized, today).invoices[0])).toBe(350000);
  expect(() =>
    recordVisitCharge(finalized, accountant, visit, { category: 'ROOM', days: 1 }, today, at),
  ).toThrow('immutable');
  expect(() => refreshDraftInvoice(finalized, accountant, 'invoice', today)).toThrow('draft');
});
test('only approved same-visit lab orders can be billed and duplicates are rejected', () => {
  let d = ordered();
  const raw = { category: 'LAB', orderId: 'order', price: 123.45 };
  expect(() => recordVisitCharge(d, accountant, visit, raw, today, at)).toThrow('approved order');
  d = advanceLab(d, lab, 'order', 'collect', null);
  d = advanceLab(d, lab, 'order', 'result', [{ value: 1, unit: 'demo', lower: 0, upper: 2 }]);
  d = advanceLab(d, lab, 'order', 'approve', null);
  d = recordVisitCharge(d, accountant, visit, raw, today, at);
  expect(() => recordVisitCharge(d, accountant, visit, raw, today, at)).toThrow('already recorded');
  const invoice = createInvoice(d, accountant, visit, [], 'invoice', today, at);
  expect(invoiceTotal(operations(invoice, today).invoices[0])).toBe(62345);
});
test('unauthorized and cross-hospital service charges are rejected', () => {
  expect(() =>
    recordVisitCharge(seed(), doctor, visit, { category: 'ROOM', days: 1 }, today, at),
  ).toThrow('Access denied');
  expect(() =>
    recordVisitCharge(
      seed(),
      user('ACCOUNTANT', 'other', 'demo-hospital-02'),
      visit,
      { category: 'ROOM', days: 1 },
      today,
      at,
    ),
  ).toThrow('completed visit');
});
test('manual and recorded charges cannot bill the same category twice', () => {
  const d = recordVisitCharge(seed(), accountant, visit, { category: 'ROOM', days: 1 }, today, at);
  expect(() =>
    createInvoice(
      d,
      accountant,
      visit,
      [{ category: 'ROOM', description: 'Duplicate', quantity: 1, price: 0 }],
      'invoice',
      today,
      at,
    ),
  ).toThrow('duplicate');
  const legacy = createInvoice(
    seed(),
    accountant,
    visit,
    [{ category: 'ROOM', description: 'Legacy', quantity: 1, price: 0 }],
    'invoice',
    today,
    at,
  );
  expect(() =>
    recordVisitCharge(legacy, accountant, visit, { category: 'ROOM', days: 1 }, today, at),
  ).toThrow('manual charges');
});
test('patient growth is scoped and avoids fabricated percentage from zero baseline', () => {
  const d = seed();
  expect(patientVisitGrowth(d, admin, today)).toEqual({ current: 14, previous: 0, percent: null });
  expect(patientVisitGrowth(d, doctor, today)).toBeNull();
  const first = d.appointments[0];
  const next = {
    ...d,
    appointments: [
      ...d.appointments,
      { ...first, id: 'previous', date: '2026-10-20' },
      { ...first, id: 'previous-duplicate', date: '2026-10-21' },
    ],
  };
  expect(patientVisitGrowth(next, admin, today)).toMatchObject({
    previous: 1,
    current: 14,
    percent: 1300,
  });
});
