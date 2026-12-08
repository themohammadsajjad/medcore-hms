import type { Role, User } from '@medcore/types';
import {
  createAdminData,
  addAdminRecord,
  updateAdminStatus,
  replaceAppointments,
} from '@/lib/admin-demo';
import {
  operations,
  addBatch,
  stockStatus,
  hospitalBatches,
  createInvoice,
  finalizeInvoice,
  shareInvoice,
  demoPayment,
  reconcile,
  submitClaim,
  decideClaim,
  visibleInvoices,
  money,
} from '@/lib/operations-demo';
import {
  workspaceInsights,
  workspaceSearch,
  workflowNotifications,
} from '@/lib/workspace-insights';
const today = '2026-12-08',
  at = today + 'T10:00:00Z',
  hospitalId = 'demo-hospital-01';
const user = (role: Role): User => ({
  id: 'demo-' + role.toLowerCase(),
  name: 'Fictional ' + role,
  email: role.toLowerCase() + '@medcore.example',
  role,
  hospitalId: role === 'SUPER_ADMIN' ? null : hospitalId,
});
const seed = () => createAdminData(today);
const admin = user('HOSPITAL_ADMIN'),
  superAdmin = user('SUPER_ADMIN'),
  receptionist = user('RECEPTIONIST'),
  accountant = user('ACCOUNTANT'),
  pharmacist = user('PHARMACIST'),
  patient = user('PATIENT');
test('staff, bed, patient and billing configuration mutations retain tenant scope', () => {
  let d = seed();
  d = addAdminRecord(
    d,
    admin,
    'staff',
    { name: 'Demo Nurse', departmentId: d.departments[0].id, role: 'NURSE' },
    'staff-new',
    at,
  );
  d = addAdminRecord(d, admin, 'wards', { ward: 'Demo ward', number: '99' }, 'bed-new', at);
  d = updateAdminStatus(d, admin, 'wards', 'bed-new', 'OCCUPIED', at);
  d = addAdminRecord(
    d,
    receptionist,
    'patients',
    { name: 'Demo Extra Patient', email: 'extra@medcore.example' },
    'patient-new',
    at,
  );
  d = addAdminRecord(
    d,
    admin,
    'billing',
    { consultation: 750, roomPerDay: 1600 },
    'billing-new',
    at,
  );
  expect(d.beds.find((b) => b.id === 'bed-new')).toMatchObject({ status: 'OCCUPIED', hospitalId });
  expect(d.patients.find((p) => p.id === 'patient-new')?.hospitalId).toBe(hospitalId);
  expect(d.billingConfigs.find((c) => c.hospitalId === hospitalId)?.consultation).toBe(750);
  expect(d.audit).toHaveLength(5);
  expect(() =>
    addAdminRecord(d, admin, 'wards', { ward: 'Demo ward', number: '99' }, 'duplicate', at),
  ).toThrow('Bed already exists');
  expect(() =>
    addAdminRecord(
      d,
      receptionist,
      'patients',
      { name: 'Demo Extra Patient', email: 'extra@medcore.example' },
      'duplicate',
      at,
    ),
  ).toThrow('Email already registered');
  expect(() =>
    updateAdminStatus(
      d,
      admin,
      'wards',
      d.beds.find((b) => b.hospitalId !== hospitalId)!.id,
      'AVAILABLE',
      at,
    ),
  ).toThrow('Bed not found');
});
test('platform verification and subscription updates validate record existence', () => {
  let d = seed();
  d = updateAdminStatus(d, superAdmin, 'hospitals', hospitalId, 'SUSPENDED', at);
  d = updateAdminStatus(d, superAdmin, 'subscriptions', d.subscriptions[0].id, 'SUSPENDED', at);
  expect(d.hospitals[0].status).toBe('SUSPENDED');
  expect(d.subscriptions[0].status).toBe('SUSPENDED');
  expect(() => updateAdminStatus(d, superAdmin, 'hospitals', 'unknown', 'ACTIVE', at)).toThrow(
    'Hospital not found',
  );
  expect(() => updateAdminStatus(d, superAdmin, 'subscriptions', 'unknown', 'ACTIVE', at)).toThrow(
    'Subscription not found',
  );
  expect(replaceAppointments(d, []).appointments).toEqual([]);
});
test('inventory date, price, duplicate and tenant validations', () => {
  const d = seed();
  const batch = {
    medicine: 'Demo Medicine A',
    batch: 'NEW',
    manufactured: '2026-11-01',
    expiry: '2027-06-01',
    quantity: 2,
    unitCost: 10,
    mrp: 20,
    reorder: 3,
  };
  const next = addBatch(d, pharmacist, batch, 'new-batch', today);
  const added = hospitalBatches(next, pharmacist, today).find((b) => b.id === 'new-batch')!;
  expect(stockStatus(added, today)).toBe('LOW_STOCK');
  expect(stockStatus({ ...added, expiry: today }, today)).toBe('QUARANTINED');
  expect(stockStatus({ ...added, expiry: '2026-12-10' }, today)).toBe('EXPIRING_SOON');
  expect(stockStatus({ ...added, quantity: 30 }, today)).toBe('AVAILABLE');
  expect(hospitalBatches(next, patient, today)).toEqual([]);
  expect(() => addBatch(next, pharmacist, batch, 'duplicate', today)).toThrow(
    'Batch already exists',
  );
  expect(() => addBatch(d, pharmacist, { ...batch, mrp: 1 }, 'bad', today)).toThrow(
    'Check batch dates and prices',
  );
  expect(() => addBatch(d, patient, batch, 'bad', today)).toThrow('Access denied');
});
test('finalized invoice can be paid in cash, reconciled and processed for insurance', () => {
  const d = seed();
  const visit = d.appointments.find(
    (a) => a.hospitalId === hospitalId && a.patientId === patient.id,
  )!;
  let next = createInvoice(
    d,
    accountant,
    visit.id,
    [
      { category: 'ROOM', description: 'Room', quantity: 2, price: 0 },
      { category: 'LAB', description: 'Demo test', quantity: 1, price: 300 },
    ],
    'inv',
    today,
    at,
  );
  expect(() => shareInvoice(next, accountant, 'inv', today)).toThrow('Finalize before sharing');
  expect(visibleInvoices(next, patient, today)).toEqual([]);
  next = finalizeInvoice(next, accountant, 'inv', today);
  next = shareInvoice(next, accountant, 'inv', today);
  expect(visibleInvoices(next, patient, today)).toHaveLength(1);
  expect(() => demoPayment(next, patient, 'inv', 'CASH', true, 'ref', today, at)).toThrow(
    'Access denied',
  );
  next = demoPayment(next, accountant, 'inv', 'CASH', true, 'ref', today, at);
  expect(operations(next, today).invoices[0].payment?.amountPaise).toBe(380000);
  next = reconcile(next, accountant, 'inv', today);
  expect(() => reconcile(next, accountant, 'inv', today)).toThrow('No unreconciled');
  next = submitClaim(
    next,
    accountant,
    'inv',
    { insurer: 'Demo TPA', reference: 'claim-1' },
    'claim',
    today,
  );
  expect(() =>
    submitClaim(
      next,
      accountant,
      'inv',
      { insurer: 'Demo TPA', reference: 'claim-2' },
      'claim2',
      today,
    ),
  ).toThrow('Claim already exists');
  next = decideClaim(next, accountant, 'claim', 'APPROVED', today);
  expect(operations(next, today).claims[0].status).toBe('APPROVED');
  expect(() => decideClaim(next, accountant, 'claim', 'REJECTED', today)).toThrow(
    'Claim not available',
  );
  expect(money(380000)).toContain('3,800');
});
test('all role KPI paths return four cards and seven days of trend', () => {
  const roles: Role[] = [
    'SUPER_ADMIN',
    'HOSPITAL_ADMIN',
    'DOCTOR',
    'NURSE',
    'RECEPTIONIST',
    'LAB_TECHNICIAN',
    'PHARMACIST',
    'ACCOUNTANT',
    'PATIENT',
  ];
  for (const role of roles) {
    const result = workspaceInsights(seed(), user(role), today);
    expect(result.cards).toHaveLength(4);
    expect(result.trend).toHaveLength(7);
  }
});
test('search results use role-appropriate destinations and avoid other hospitals', () => {
  const d = seed();
  expect(workspaceSearch(d, admin, 'doctor', today)).toHaveLength(4);
  expect(
    workspaceSearch(d, patient, 'doctor', today).every((r) => r.section === 'appointments'),
  ).toBe(true);
  expect(workspaceSearch(d, pharmacist, 'medicine', today)).toHaveLength(4);
  expect(workspaceSearch(d, receptionist, 'fictional patient', today)).toHaveLength(15);
  expect(workspaceSearch(d, superAdmin, 'doctor', today)).toEqual([]);
  expect(workspaceSearch(d, patient, '', today)).toEqual([]);
});
test('reminders and emergency alerts are scoped to the intended recipient', () => {
  const d = seed();
  const now = new Date(2026, 11, 8, 9, 30);
  d.appointments.push({
    ...d.appointments[0],
    id: 'upcoming',
    date: today,
    startTime: '10:00',
    status: 'CONFIRMED',
    type: 'EMERGENCY',
  });
  const events = workflowNotifications(d, patient, now);
  expect(events.map((e) => e.id)).toEqual(
    expect.arrayContaining(['upcoming-confirmed', 'upcoming-24h', 'upcoming-1h']),
  );
  expect(events.map((e) => e.id)).not.toContain('upcoming-emergency');
  expect(workflowNotifications(d, receptionist, now).map((e) => e.id)).toContain(
    'upcoming-emergency',
  );
  expect(workflowNotifications(d, { ...patient, id: 'unassigned' }, now)).toEqual([]);
});
