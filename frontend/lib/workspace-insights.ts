import type { User } from '@medcore/types';
import type { AdminData } from '@/lib/admin-demo';
import { clinical, clinicalVisible } from '@/lib/clinical-demo';
import { operations, invoiceTotal, shiftDay } from '@/lib/operations-demo';
import { directory } from '@/lib/admin-demo';
import { localDay } from '@/lib/appointment-demo';
import type { WorkspaceSection } from '@/lib/permissions';
import type { Notification } from '@/store/notification-store';

// Count distinct patients with completed visits, not registrations with unknown dates.
export function patientVisitGrowth(data: AdminData, user: User, today: string) {
  if (
    !['SUPER_ADMIN', 'HOSPITAL_ADMIN'].includes(user.role) ||
    (!user.hospitalId && user.role !== 'SUPER_ADMIN')
  )
    return null;
  const count = (from: string, to: string) =>
    new Set(
      data.appointments
        .filter(
          (a) =>
            (user.role === 'SUPER_ADMIN' || a.hospitalId === user.hospitalId) &&
            a.status === 'COMPLETED' &&
            a.date >= from &&
            a.date <= to,
        )
        .map((a) => a.patientId),
    ).size;
  const current = count(shiftDay(today, -29), today);
  const previous = count(shiftDay(today, -59), shiftDay(today, -30));
  return {
    current,
    previous,
    percent: previous === 0 ? null : ((current - previous) / previous) * 100,
  };
}
export function workspaceInsights(data: AdminData, user: User, today: string) {
  const platform = user.role === 'SUPER_ADMIN';
  const inScope = (r: { hospitalId: string }) => platform || r.hospitalId === user.hospitalId;
  const visits = data.appointments.filter(
    (a) =>
      inScope(a) &&
      (user.role !== 'DOCTOR' || a.doctorId === user.id) &&
      (user.role !== 'PATIENT' || a.patientId === user.id),
  );
  const o = operations(data, today);
  const c = clinical(data);
  const invoices = o.invoices.filter(
    (i) =>
      inScope(i) &&
      (user.role !== 'PATIENT' || (i.patientId === user.id && i.shared && i.status !== 'DRAFT')),
  );
  const revenue = (day?: string) =>
    invoices
      .filter(
        (i) =>
          i.status === 'PAID' && i.payment && (!day || localDay(new Date(i.payment.at)) === day),
      )
      .reduce((n, i) => n + (i.payment?.amountPaise ?? 0), 0);
  const batches = o.batches.filter(inScope);
  const lowStock = batches.filter((b) => b.expiry > today && b.quantity <= b.reorder);
  const beds = data.beds.filter(inScope);
  const doctors = data.doctors.filter(inScope);
  const reports = clinicalVisible(user, c.labOrders);
  const prescriptions = clinicalVisible(user, c.prescriptions);
  const patients = data.patients.filter(inScope);
  const todayVisits = visits.filter((a) => a.date === today);
  const trend = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDay(today, i - 6);
    const dayVisits = visits.filter(
      (a) => a.date === date && a.status !== 'CANCELLED' && a.status !== 'NO_SHOW',
    );
    const seen = new Set(dayVisits.map((a) => a.patientId));
    return {
      date,
      day: date.slice(5),
      appointments: dayVisits.length,
      patients: seen.size,
      revenue: revenue(date) / 100,
    };
  });
  const pending = reports.filter((r) => r.status !== 'APPROVED');
  const activeToday = todayVisits.filter((a) => !['CANCELLED', 'NO_SHOW'].includes(a.status));
  const occupied = beds.filter((b) => b.status === 'OCCUPIED').length;
  const allDepartments = data.departments.filter(inScope);
  // Appointment volume is a department workload indicator, not physical bed occupancy.
  const departments = allDepartments.map((d) => ({
    id: d.id,
    name: d.name,
    hospitalId: d.hospitalId,
    count: activeToday.filter(
      (a) =>
        a.hospitalId === d.hospitalId &&
        (a.departmentId ??
          doctors.find((doc) => doc.id === a.doctorId && doc.hospitalId === a.hospitalId)
            ?.departmentId) === d.id,
    ).length,
  }));
  const wards = [...new Set(beds.map((b) => b.hospitalId + '|' + b.ward))].map((key) => {
    const list = beds.filter((b) => b.hospitalId + '|' + b.ward === key);
    return {
      id: key,
      name: list[0].ward,
      occupied: list.filter((b) => b.status === 'OCCUPIED').length,
      total: list.length,
    };
  });
  const financial = ['SUPER_ADMIN', 'HOSPITAL_ADMIN', 'ACCOUNTANT'].includes(user.role);
  const cards: Record<User['role'], { label: string; value: number; currency?: boolean }[]> = {
    SUPER_ADMIN: [
      { label: 'Hospitals', value: data.hospitals.length },
      {
        label: 'Active hospitals',
        value: data.hospitals.filter((h) => h.status === 'ACTIVE').length,
      },
      {
        label: 'Active subscriptions',
        value: data.subscriptions.filter((s) => s.status === 'ACTIVE').length,
      },
      { label: 'Demo payments received', value: revenue(), currency: true },
    ],
    HOSPITAL_ADMIN: [
      { label: 'Patients today', value: new Set(activeToday.map((a) => a.patientId)).size },
      { label: 'Revenue today', value: revenue(today), currency: true },
      { label: 'Occupied beds', value: occupied },
      { label: 'Active doctors (roster)', value: doctors.length },
    ],
    DOCTOR: [
      { label: 'Appointments today', value: activeToday.length },
      { label: 'Assigned patients', value: directory(user, data).length },
      { label: 'Pending lab approvals', value: pending.length },
      { label: 'Prescriptions', value: prescriptions.length },
    ],
    NURSE: [
      { label: 'Occupied beds', value: occupied },
      { label: 'Available beds', value: beds.filter((b) => b.status === 'AVAILABLE').length },
      { label: 'Vitals entries', value: clinicalVisible(user, c.vitals).length },
      { label: 'Medication notes', value: clinicalVisible(user, c.medication).length },
    ],
    RECEPTIONIST: [
      { label: 'Registered patients', value: patients.length },
      { label: 'Appointments today', value: activeToday.length },
      { label: 'Pending bookings', value: visits.filter((a) => a.status === 'PENDING').length },
      { label: 'Draft invoices', value: invoices.filter((i) => i.status === 'DRAFT').length },
    ],
    LAB_TECHNICIAN: [
      { label: 'New lab orders', value: reports.filter((r) => r.status === 'ORDERED').length },
      {
        label: 'Samples collected',
        value: reports.filter((r) => r.status === 'SAMPLE_COLLECTED').length,
      },
      {
        label: 'Awaiting approval',
        value: reports.filter((r) => r.status === 'RESULT_ENTERED').length,
      },
      { label: 'Approved reports', value: reports.filter((r) => r.status === 'APPROVED').length },
    ],
    PHARMACIST: [
      {
        label: 'Issued prescriptions',
        value: prescriptions.filter((r) => r.status === 'ISSUED').length,
      },
      { label: 'Low stock batches', value: lowStock.length },
      {
        label: 'Expiring within 30 days',
        value: batches.filter((b) => b.expiry > today && b.expiry <= shiftDay(today, 30)).length,
      },
      { label: 'Quarantined batches', value: batches.filter((b) => b.expiry <= today).length },
    ],
    ACCOUNTANT: [
      { label: 'Revenue today', value: revenue(today), currency: true },
      {
        label: 'Outstanding invoices',
        value: invoices
          .filter((i) => i.status === 'FINALIZED')
          .reduce((n, i) => n + invoiceTotal(i), 0),
        currency: true,
      },
      {
        label: 'Unreconciled payments',
        value: invoices.filter((i) => i.payment && !i.payment.reconciled).length,
      },
      {
        label: 'Open insurance claims',
        value: o.claims.filter((c) => inScope(c) && c.status === 'SUBMITTED').length,
      },
    ],
    PATIENT: [
      {
        label: 'Upcoming appointments',
        value: visits.filter((a) => a.date >= today && ['CONFIRMED', 'PENDING'].includes(a.status))
          .length,
      },
      { label: 'Medical records', value: clinicalVisible(user, c.encounters).length },
      { label: 'Approved reports', value: reports.filter((r) => r.status === 'APPROVED').length },
      {
        label: 'Unpaid shared invoices',
        value: invoices.filter((i) => i.status === 'FINALIZED').length,
      },
    ],
  };
  return {
    cards: cards[user.role],
    trend: trend.map((t) => ({ ...t, revenue: financial ? t.revenue : 0 })),
    departments,
    wards,
    lowStock,
    visits,
    prescriptions,
    pending,
    audit: data.audit.filter(inScope).slice(0, 8),
  };
}

export interface SearchResult {
  id: string;
  name: string;
  detail: string;
  section: WorkspaceSection;
}
export function workspaceSearch(
  data: AdminData,
  user: User,
  query: string,
  today: string,
): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q || !user.hospitalId) return [];
  const rows: SearchResult[] = [];
  if (['DOCTOR', 'RECEPTIONIST'].includes(user.role))
    rows.push(
      ...directory(user, data).map((p) => ({
        id: p.id,
        name: p.name,
        detail: 'Patient',
        section: 'patients' as const,
      })),
    );
  if (['HOSPITAL_ADMIN', 'RECEPTIONIST', 'PATIENT'].includes(user.role))
    rows.push(
      ...data.doctors
        .filter((d) => d.hospitalId === user.hospitalId)
        .map((d) => ({
          id: d.id,
          name: d.name,
          detail:
            'Doctor · ' + (data.departments.find((dep) => dep.id === d.departmentId)?.name ?? ''),
          section: user.role === 'HOSPITAL_ADMIN' ? ('staff' as const) : ('appointments' as const),
        })),
    );
  if (['DOCTOR', 'PHARMACIST'].includes(user.role))
    rows.push(
      ...[
        ...new Set(
          operations(data, today)
            .batches.filter((b) => b.hospitalId === user.hospitalId)
            .map((b) => b.medicine),
        ),
      ].map((name) => ({
        id: name,
        name,
        detail: 'Fictional medicine',
        section: user.role === 'PHARMACIST' ? ('inventory' as const) : ('prescriptions' as const),
      })),
    );
  return rows.filter((r) => (r.name + ' ' + r.detail).toLowerCase().includes(q));
}

// Derive recipient-scoped demo notifications from persisted workflow state.
export function workflowNotifications(data: AdminData, user: User, now: Date): Notification[] {
  if (!user.hospitalId) return [];
  const today = localDay(now);
  const c = clinical(data),
    o = operations(data, today);
  const rows: Notification[] = [];
  const add = (id: string, title: string, message: string, createdAt: string) =>
    rows.push({ id, title, message, createdAt, read: false });
  for (const a of data.appointments) {
    if (
      a.hospitalId !== user.hospitalId ||
      !(
        (user.role === 'PATIENT' && a.patientId === user.id) ||
        (user.role === 'DOCTOR' && a.doctorId === user.id) ||
        user.role === 'RECEPTIONIST'
      )
    )
      continue;
    const start = new Date(a.date + 'T' + a.startTime + ':00');
    const delta = start.getTime() - now.getTime();
    if (a.status === 'CONFIRMED' && delta >= 0) {
      add(
        a.id + '-confirmed',
        'Appointment confirmed',
        `${a.date} at ${a.startTime}`,
        a.statusUpdatedAt ?? a.createdAt ?? start.toISOString(),
      );
      if (delta <= 86400000)
        add(
          a.id + '-24h',
          'Appointment reminder',
          'Your scheduled appointment is within 24 hours.',
          new Date(start.getTime() - 86400000).toISOString(),
        );
      if (delta <= 3600000)
        add(
          a.id + '-1h',
          'Appointment reminder',
          'Your scheduled appointment is within one hour.',
          new Date(start.getTime() - 3600000).toISOString(),
        );
    }
    if (
      a.type === 'EMERGENCY' &&
      ['PENDING', 'CONFIRMED', 'IN_PROGRESS'].includes(a.status) &&
      user.role !== 'PATIENT'
    )
      add(
        a.id + '-emergency',
        'Emergency appointment',
        'Review the emergency appointment queue.',
        a.createdAt ?? start.toISOString(),
      );
  }
  if (['PATIENT', 'DOCTOR'].includes(user.role)) {
    for (const r of clinicalVisible(user, c.labOrders).filter((r) => r.status === 'APPROVED'))
      add(
        r.id + '-lab',
        'Lab report approved',
        'An approved fictional report is available.',
        r.approvedAt ?? r.at,
      );
    for (const r of clinicalVisible(user, c.prescriptions).filter((r) => r.status === 'DISPENSED'))
      add(
        r.id + '-rx',
        'Prescription ready',
        'A fictional prescription has been dispensed.',
        o.dispensing.find((d) => d.prescriptionId === r.id && d.hospitalId === r.hospitalId)?.at ??
          r.at,
      );
  }
  if (['PATIENT', 'ACCOUNTANT', 'RECEPTIONIST'].includes(user.role))
    for (const i of o.invoices.filter(
      (i) =>
        i.hospitalId === user.hospitalId &&
        (user.role !== 'PATIENT' || (i.patientId === user.id && i.shared)),
    )) {
      if (i.status !== 'DRAFT')
        add(
          i.id + '-invoice',
          'Invoice generated',
          'A finalized demo invoice is available.',
          (user.role === 'PATIENT' ? i.sharedAt : i.finalizedAt) ?? i.at,
        );
      if (i.payment)
        add(
          i.id + '-payment',
          'Payment received',
          'A simulated payment has been recorded.',
          i.payment.at,
        );
    }
  if (['PHARMACIST', 'HOSPITAL_ADMIN'].includes(user.role))
    for (const b of o.batches.filter(
      (b) => b.hospitalId === user.hospitalId && b.expiry > today && b.quantity <= b.reorder,
    ))
      add(
        b.id + '-low-stock',
        'Low stock',
        `${b.medicine} · ${b.quantity} units remaining`,
        today + 'T00:00:00Z',
      );
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
