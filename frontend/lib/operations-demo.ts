import type { User } from '@medcore/types';
import type { AdminData } from '@/lib/admin-demo';
import { clinical, MEDICINES } from '@/lib/clinical-demo';
import { z } from 'zod';

export interface MedicineBatch {
  id: string;
  hospitalId: string;
  medicine: string;
  batch: string;
  manufactured: string;
  expiry: string;
  received: string;
  quantity: number;
  unitCost: number;
  mrp: number;
  reorder: number;
}
export interface DispenseRecord {
  id: string;
  hospitalId: string;
  patientId: string;
  prescriptionId: string;
  appointmentId: string;
  at: string;
  lines: { batchId: string; medicine: string; quantity: number; unitPaise: number }[];
}
export interface InvoiceLine {
  sourceId?: string;
  category: 'CONSULTATION' | 'LAB' | 'MEDICINE' | 'ROOM';
  description: string;
  quantity: number;
  unitPaise: number;
}
export interface Invoice {
  id: string;
  hospitalId: string;
  patientId: string;
  appointmentId: string;
  at: string;
  lines: InvoiceLine[];
  status: 'DRAFT' | 'FINALIZED' | 'PAID';
  shared: boolean;
  finalizedAt?: string;
  sharedAt?: string;
  payment?: {
    method: 'CARD' | 'UPI' | 'NETBANKING' | 'CASH';
    reference: string;
    at: string;
    amountPaise: number;
    reconciled: boolean;
  };
}
export interface Claim {
  id: string;
  hospitalId: string;
  invoiceId: string;
  insurer: string;
  reference: string;
  status: 'SUBMITTED' | 'APPROVED' | 'REJECTED';
}
export interface VisitServiceCharge {
  id: string;
  appointmentId: string;
  hospitalId: string;
  patientId: string;
  recordedAt: string;
  line: InvoiceLine;
}
export interface OperationsData {
  serviceCharges?: VisitServiceCharge[];
  batches: MedicineBatch[];
  dispensing: DispenseRecord[];
  invoices: Invoice[];
  claims: Claim[];
}
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, 'Invalid date.');
const count = z.coerce.number().int().min(1).max(100000);
const amount = z.coerce.number().finite().min(0).max(1000000);
const text = z.string().trim().min(1).max(120);
export function shiftDay(today: string, offset: number) {
  const d = new Date(today + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
export function operations(data: AdminData, today: string): OperationsData {
  return (
    data.operations ?? {
      batches: data.hospitals.flatMap((h) =>
        MEDICINES.flatMap((medicine, i) =>
          [0, 1].map((j) => ({
            id: `${h.id}-med-${i}-${j}`,
            hospitalId: h.id,
            medicine,
            batch: `D${i + 1}-${j + 1}`,
            manufactured: shiftDay(today, -120 + j * 15),
            received: shiftDay(today, -60 + j * 15),
            expiry: shiftDay(
              today,
              i === 3 && j === 0 ? -1 : i === 2 && j === 0 ? 20 : 120 + j * 30,
            ),
            quantity: j === 0 ? 20 : 40,
            unitCost: 20 + i * 5,
            mrp: 30 + i * 5,
            reorder: 15,
          })),
        ),
      ),
      dispensing: [],
      invoices: [],
      claims: [],
    }
  );
}
export function stockStatus(batch: MedicineBatch, today: string) {
  return batch.expiry <= today
    ? 'QUARANTINED'
    : batch.expiry <= shiftDay(today, 30)
      ? 'EXPIRING_SOON'
      : batch.quantity <= batch.reorder
        ? 'LOW_STOCK'
        : 'AVAILABLE';
}
export function hospitalBatches(data: AdminData, user: User, today: string) {
  return user.role === 'PHARMACIST' && user.hospitalId
    ? operations(data, today).batches.filter((b) => b.hospitalId === user.hospitalId)
    : [];
}
const batchSchema = z.object({
  medicine: z.enum(['Demo Medicine A', 'Demo Medicine B', 'Demo Medicine C', 'Demo Medicine D']),
  batch: text,
  manufactured: day,
  expiry: day,
  quantity: count,
  unitCost: amount,
  mrp: amount,
  reorder: z.coerce.number().int().min(0).max(100000),
});
export function addBatch(
  data: AdminData,
  user: User,
  raw: unknown,
  id: string,
  today: string,
): AdminData {
  if (user.role !== 'PHARMACIST' || !user.hospitalId) throw Error('Access denied.');
  const v = batchSchema.parse(raw);
  if (v.manufactured > today || v.expiry <= v.manufactured || v.mrp < v.unitCost)
    throw Error('Check batch dates and prices.');
  const o = operations(data, today);
  if (
    o.batches.some(
      (b) => b.hospitalId === user.hospitalId && b.medicine === v.medicine && b.batch === v.batch,
    )
  )
    throw Error('Batch already exists.');
  return {
    ...data,
    operations: {
      ...o,
      batches: [...o.batches, { ...v, id, hospitalId: user.hospitalId, received: today }],
    },
  };
}
export function dispense(
  data: AdminData,
  user: User,
  prescriptionId: string,
  raw: unknown,
  id: string,
  today: string,
  at: string,
): AdminData {
  if (user.role !== 'PHARMACIST' || !user.hospitalId) throw Error('Access denied.');
  const c = clinical(data),
    rx = c.prescriptions.find((r) => r.id === prescriptionId && r.hospitalId === user.hospitalId);
  if (!rx || rx.status !== 'ISSUED')
    throw Error('Prescription is unavailable or already dispensed.');
  const encounter = c.encounters.find(
    (e) =>
      e.id === rx.encounterId && e.hospitalId === rx.hospitalId && e.patientId === rx.patientId,
  );
  if (!encounter) throw Error('Linked encounter not found.');
  const quantities = z.array(count).parse(raw);
  if (quantities.length !== rx.items.length)
    throw Error('Verify every prescribed item and quantity.');
  const o = operations(data, today);
  // Copy before allocation so an insufficient item cannot partially reduce stock.
  const batches = o.batches.map((b) => ({ ...b }));
  const lines: DispenseRecord['lines'] = [];
  for (const [i, item] of rx.items.entries()) {
    let remaining = quantities[i];
    const eligible = batches
      .filter(
        (b) =>
          b.hospitalId === rx.hospitalId &&
          b.medicine === item.medicine &&
          b.expiry > today &&
          b.manufactured <= today &&
          b.received <= today &&
          b.quantity > 0,
      )
      .sort((a, b) => a.received.localeCompare(b.received) || a.id.localeCompare(b.id));
    for (const b of eligible) {
      const qty = Math.min(remaining, b.quantity);
      if (!qty) break;
      b.quantity -= qty;
      remaining -= qty;
      lines.push({
        batchId: b.id,
        medicine: b.medicine,
        quantity: qty,
        unitPaise: Math.round(b.mrp * 100),
      });
    }
    if (remaining) throw Error(`Insufficient unexpired stock for ${item.medicine}.`);
  }
  return {
    ...data,
    clinical: {
      ...c,
      prescriptions: c.prescriptions.map((r) =>
        r.id === rx.id ? { ...r, status: 'DISPENSED' } : r,
      ),
    },
    operations: {
      ...o,
      batches,
      dispensing: [
        ...o.dispensing,
        {
          id,
          hospitalId: rx.hospitalId,
          patientId: rx.patientId,
          prescriptionId: rx.id,
          appointmentId: encounter.appointmentId,
          at,
          lines,
        },
      ],
    },
  };
}
export function invoiceTotal(invoice: Pick<Invoice, 'lines'>) {
  return invoice.lines.reduce((sum, l) => sum + l.quantity * l.unitPaise, 0);
}
export function money(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}
const canBill = (user: User) =>
  Boolean(user.hospitalId && ['ACCOUNTANT', 'RECEPTIONIST'].includes(user.role));
export function visibleInvoices(data: AdminData, user: User, today: string) {
  if (!user.hospitalId || !['ACCOUNTANT', 'RECEPTIONIST', 'PATIENT'].includes(user.role)) return [];
  return operations(data, today).invoices.filter(
    (i) =>
      i.hospitalId === user.hospitalId &&
      (user.role !== 'PATIENT' || (i.patientId === user.id && i.status !== 'DRAFT' && i.shared)),
  );
}
const lineSchema = z.object({
  category: z.enum(['LAB', 'ROOM']),
  description: text,
  quantity: count,
  price: amount,
});
// Record the verified service and its rate, rather than inventing a tariff or a room stay.
export function recordVisitCharge(
  data: AdminData,
  user: User,
  appointmentId: string,
  raw: unknown,
  today: string,
  at: string,
): AdminData {
  if (!canBill(user)) throw Error('Access denied.');
  const visit = data.appointments.find(
    (a) => a.id === appointmentId && a.hospitalId === user.hospitalId && a.status === 'COMPLETED',
  );
  if (!visit) throw Error('Select a completed visit in your hospital.');
  const o = operations(data, today);
  const invoice = o.invoices.find(
    (i) => i.appointmentId === visit.id && i.hospitalId === visit.hospitalId,
  );
  if (invoice && invoice.status !== 'DRAFT') throw Error('Finalized invoice is immutable.');
  const v = z
    .discriminatedUnion('category', [
      z.object({
        category: z.literal('LAB'),
        orderId: z.string().min(1),
        price: z
          .union([z.number(), z.string().trim().min(1)])
          .transform(Number)
          .pipe(z.number().finite().min(0).max(1000000)),
      }),
      z.object({ category: z.literal('ROOM'), days: count }),
    ])
    .parse(raw);
  let line: InvoiceLine;
  if (v.category === 'LAB') {
    const c = clinical(data);
    const order = c.labOrders.find(
      (r) =>
        r.id === v.orderId &&
        r.hospitalId === visit.hospitalId &&
        r.patientId === visit.patientId &&
        r.status === 'APPROVED' &&
        c.encounters.some(
          (e) =>
            e.id === r.encounterId &&
            e.appointmentId === visit.id &&
            e.hospitalId === visit.hospitalId &&
            e.patientId === visit.patientId,
        ),
    );
    if (!order) throw Error('Select an approved order linked to this visit.');
    line = {
      sourceId: 'lab:' + order.id,
      category: 'LAB',
      description: 'Approved lab order: ' + order.tests.map((t) => t.name).join(', '),
      quantity: 1,
      unitPaise: Math.round(v.price * 100),
    };
  } else {
    const config = data.billingConfigs.find((c) => c.hospitalId === visit.hospitalId);
    if (!config) throw Error('Configure hospital billing first.');
    line = {
      sourceId: 'room:' + visit.id,
      category: 'ROOM',
      description: 'Verified room stay',
      quantity: v.days,
      unitPaise: Math.round(config.roomPerDay * 100),
    };
  }
  if (invoice?.lines.some((l) => l.category === line.category && !l.sourceId))
    throw Error('This draft already contains manual charges for this category.');
  if (
    o.serviceCharges?.some(
      (r) => r.hospitalId === visit.hospitalId && r.line.sourceId === line.sourceId,
    )
  )
    throw Error('Service charge already recorded.');
  return {
    ...data,
    operations: {
      ...o,
      serviceCharges: [
        ...(o.serviceCharges ?? []),
        {
          id: line.sourceId!,
          appointmentId: visit.id,
          hospitalId: visit.hospitalId,
          patientId: visit.patientId,
          recordedAt: at,
          line,
        },
      ],
    },
  };
}
export function createInvoice(
  data: AdminData,
  user: User,
  appointmentId: string,
  raw: unknown,
  id: string,
  today: string,
  at: string,
): AdminData {
  if (!canBill(user)) throw Error('Access denied.');
  const visit = data.appointments.find(
    (a) => a.id === appointmentId && a.hospitalId === user.hospitalId && a.status === 'COMPLETED',
  );
  if (!visit) throw Error('Select a completed visit in your hospital.');
  const o = operations(data, today);
  if (o.invoices.some((i) => i.appointmentId === visit.id && i.hospitalId === visit.hospitalId))
    throw Error('An invoice already exists for this visit.');
  const c = clinical(data);
  const encounterIds = new Set(
    c.encounters
      .filter((e) => e.appointmentId === visit.id && e.hospitalId === visit.hospitalId)
      .map((e) => e.id),
  );
  if (
    c.prescriptions.some(
      (r) =>
        r.hospitalId === visit.hospitalId &&
        encounterIds.has(r.encounterId) &&
        r.status === 'ISSUED',
    )
  )
    throw Error('Complete prescription dispensing before creating the invoice.');
  const extra = z.array(lineSchema).max(20).parse(raw);
  const config = data.billingConfigs.find((c) => c.hospitalId === visit.hospitalId);
  if (!config) throw Error('Configure hospital billing first.');
  const serviceLines = (o.serviceCharges ?? [])
    .filter(
      (r) =>
        r.appointmentId === visit.id &&
        r.hospitalId === visit.hospitalId &&
        r.patientId === visit.patientId,
    )
    .map((r) => r.line);
  if (extra.some((l) => serviceLines.some((a) => a.category === l.category)))
    throw Error('Do not duplicate recorded service charges with manual charges.');
  const lines: InvoiceLine[] = [
    {
      category: 'CONSULTATION',
      description: 'Consultation',
      quantity: 1,
      unitPaise: Math.round(config.consultation * 100),
    },
    ...o.dispensing
      .filter((r) => r.appointmentId === visit.id && r.hospitalId === visit.hospitalId)
      .flatMap((r) =>
        r.lines.map((l) => ({
          category: 'MEDICINE' as const,
          description: l.medicine,
          quantity: l.quantity,
          unitPaise: l.unitPaise,
        })),
      ),
    ...serviceLines,
    ...extra.map((l) => ({
      category: l.category,
      description: l.description,
      quantity: l.quantity,
      unitPaise: Math.round((l.category === 'ROOM' ? config.roomPerDay : l.price) * 100),
    })),
  ];
  return {
    ...data,
    operations: {
      ...o,
      invoices: [
        ...o.invoices,
        {
          id,
          hospitalId: visit.hospitalId,
          patientId: visit.patientId,
          appointmentId: visit.id,
          at,
          lines,
          status: 'DRAFT',
          shared: false,
        },
      ],
    },
  };
}
function changeInvoice(
  data: AdminData,
  user: User,
  id: string,
  today: string,
  change: (i: Invoice) => Invoice,
): AdminData {
  const o = operations(data, today);
  const row = visibleInvoices(data, user, today).find((i) => i.id === id);
  if (!row) throw Error('Invoice not found or access denied.');
  const next = change(row);
  return {
    ...data,
    operations: { ...o, invoices: o.invoices.map((i) => (i.id === id ? next : i)) },
  };
}
// Rebuild linked lines without changing the invoice ID or discarding legacy manual charges.
export function refreshDraftInvoice(
  data: AdminData,
  user: User,
  id: string,
  today: string,
): AdminData {
  if (!canBill(user)) throw Error('Access denied.');
  const row = visibleInvoices(data, user, today).find((i) => i.id === id);
  if (!row || row.status !== 'DRAFT') throw Error('Select a draft invoice.');
  const o = operations(data, today);
  const without = {
    ...data,
    operations: { ...o, invoices: o.invoices.filter((i) => i.id !== id) },
  };
  const rebuilt = createInvoice(without, user, row.appointmentId, [], id, today, row.at);
  const fresh = operations(rebuilt, today).invoices.find((i) => i.id === id)!;
  const manual = row.lines.filter((l) => ['LAB', 'ROOM'].includes(l.category) && !l.sourceId);
  if (manual.some((l) => fresh.lines.some((a) => a.sourceId && a.category === l.category)))
    throw Error('Do not duplicate recorded service charges with manual charges.');
  return {
    ...data,
    operations: {
      ...o,
      invoices: o.invoices.map((i) =>
        i.id === id ? { ...i, lines: [...fresh.lines, ...manual] } : i,
      ),
    },
  };
}
export function finalizeInvoice(data: AdminData, user: User, id: string, today: string): AdminData {
  if (!canBill(user)) throw Error('Access denied.');
  return changeInvoice(refreshDraftInvoice(data, user, id, today), user, id, today, (i) => {
    if (i.status !== 'DRAFT') throw Error('Invoice is not a draft.');
    return { ...i, status: 'FINALIZED', finalizedAt: new Date().toISOString() };
  });
}
export function shareInvoice(data: AdminData, user: User, id: string, today: string): AdminData {
  if (!canBill(user)) throw Error('Access denied.');
  return changeInvoice(data, user, id, today, (i) => {
    if (i.status === 'DRAFT') throw Error('Finalize before sharing.');
    return { ...i, shared: true, sharedAt: i.sharedAt ?? new Date().toISOString() };
  });
}
export function demoPayment(
  data: AdminData,
  user: User,
  id: string,
  method: unknown,
  successful: boolean,
  reference: string,
  today: string,
  at: string,
): AdminData {
  const m = z.enum(['CARD', 'UPI', 'NETBANKING', 'CASH']).parse(method);
  if (m === 'CASH' ? !canBill(user) : user.role !== 'PATIENT') throw Error('Access denied.');
  return changeInvoice(data, user, id, today, (i) => {
    if (i.status !== 'FINALIZED') throw Error('Only finalized unpaid invoices can be paid.');
    if (!successful) throw Error('Simulated payment declined. No money was charged.');
    return {
      ...i,
      status: 'PAID',
      payment: { method: m, reference, at, amountPaise: invoiceTotal(i), reconciled: false },
    };
  });
}
export function reconcile(data: AdminData, user: User, id: string, today: string): AdminData {
  if (user.role !== 'ACCOUNTANT') throw Error('Access denied.');
  return changeInvoice(data, user, id, today, (i) => {
    if (i.status !== 'PAID' || !i.payment || i.payment.reconciled)
      throw Error('No unreconciled demo payment available.');
    return { ...i, payment: { ...i.payment, reconciled: true } };
  });
}
export function submitClaim(
  data: AdminData,
  user: User,
  invoiceId: string,
  raw: unknown,
  id: string,
  today: string,
): AdminData {
  if (user.role !== 'ACCOUNTANT' || !user.hospitalId) throw Error('Access denied.');
  const i = visibleInvoices(data, user, today).find(
    (r) => r.id === invoiceId && r.status !== 'DRAFT',
  );
  if (!i) throw Error('Select a finalized invoice.');
  const v = z.object({ insurer: text, reference: text }).parse(raw);
  const o = operations(data, today);
  if (o.claims.some((c) => c.invoiceId === i.id)) throw Error('Claim already exists.');
  return {
    ...data,
    operations: {
      ...o,
      claims: [...o.claims, { ...v, id, hospitalId: i.hospitalId, invoiceId, status: 'SUBMITTED' }],
    },
  };
}
export function decideClaim(
  data: AdminData,
  user: User,
  id: string,
  status: 'APPROVED' | 'REJECTED',
  today: string,
): AdminData {
  if (user.role !== 'ACCOUNTANT' || !user.hospitalId) throw Error('Access denied.');
  const o = operations(data, today);
  const c = o.claims.find(
    (r) => r.id === id && r.hospitalId === user.hospitalId && r.status === 'SUBMITTED',
  );
  if (!c) throw Error('Claim not available.');
  return {
    ...data,
    operations: { ...o, claims: o.claims.map((r) => (r.id === id ? { ...r, status } : r)) },
  };
}
