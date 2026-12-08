'use client';
import { useState } from 'react';
import type { User } from '@medcore/types';
import { useHmsStore } from '@/store/hms-store';
import { clinical } from '@/lib/clinical-demo';
import { localDay } from '@/lib/appointment-demo';
import { operations, recordVisitCharge, money } from '@/lib/operations-demo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
export function VisitServiceCharges({ user }: { user: User }) {
  const { data, update } = useHmsStore();
  const today = localDay();
  const o = operations(data, today);
  const c = clinical(data);
  const [visitId, setVisitId] = useState('');
  const [kind, setKind] = useState<'LAB' | 'ROOM'>('LAB');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const visits = data.appointments.filter(
    (a) =>
      a.hospitalId === user.hospitalId &&
      a.status === 'COMPLETED' &&
      !o.invoices.some(
        (i) => i.appointmentId === a.id && i.hospitalId === a.hospitalId && i.status !== 'DRAFT',
      ),
  );
  const selected = visits.find((v) => v.id === visitId);
  const orders = c.labOrders.filter(
    (r) =>
      selected &&
      r.hospitalId === selected.hospitalId &&
      r.patientId === selected.patientId &&
      r.status === 'APPROVED' &&
      c.encounters.some(
        (e) =>
          e.id === r.encounterId &&
          e.appointmentId === selected.id &&
          e.hospitalId === selected.hospitalId &&
          e.patientId === selected.patientId,
      ),
  );
  const charges = (o.serviceCharges ?? []).filter(
    (r) => r.hospitalId === user.hospitalId && r.appointmentId === visitId,
  );
  const inputClass = 'mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2 text-sm';
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold">Record verified visit services</h2>
      <p className="mt-1 text-sm text-slate-600">
        Record the actual fictional service before billing. Approved lab orders require a verified
        total price; room days use the configured daily rate. No real admissions or tariffs are
        inferred.
      </p>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setError('');
          setMessage('');
          try {
            update((d) =>
              recordVisitCharge(
                d,
                user,
                visitId,
                {
                  category: kind,
                  orderId: form.get('order'),
                  price: form.get('price'),
                  days: form.get('days'),
                },
                today,
                new Date().toISOString(),
              ),
            );
            setMessage('Visit service recorded.');
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to record service.');
          }
        }}
      >
        <label className="text-sm">
          Service visit
          <select
            aria-label="Service visit"
            className={inputClass}
            required
            value={visitId}
            onChange={(e) => setVisitId(e.target.value)}
          >
            <option value="">Select visit</option>
            {visits.map((v) => (
              <option key={v.id} value={v.id}>
                {data.patients.find((p) => p.id === v.patientId)?.name ?? 'Fictional patient'} ·{' '}
                {v.date}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Service category
          <select
            aria-label="Service category"
            className={inputClass}
            value={kind}
            onChange={(e) => setKind(e.target.value as 'LAB' | 'ROOM')}
          >
            <option value="LAB">Approved laboratory order</option>
            <option value="ROOM">Verified room stay</option>
          </select>
        </label>
        {kind === 'LAB' ? (
          <>
            <label className="text-sm">
              Approved order
              <select key={visitId} name="order" className={inputClass} required>
                <option value="">Select approved order</option>
                {orders.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.tests.map((t) => t.name).join(', ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Verified order total (INR)
              <Input
                className="mt-1"
                name="price"
                type="number"
                min={0}
                max={1000000}
                step="0.01"
                required
              />
            </label>
          </>
        ) : (
          <label className="text-sm">
            Verified room days
            <Input
              name="days"
              className="mt-1"
              type="number"
              min={1}
              max={100000}
              step={1}
              required
            />
          </label>
        )}
        <div className="flex items-end">
          <Button disabled={!selected || (kind === 'LAB' && !orders.length)}>Record service</Button>
        </div>
      </form>
      {charges.length > 0 && (
        <ul className="mt-3 divide-y text-sm">
          {charges.map((r) => (
            <li key={r.id} className="py-2 break-words">
              {r.line.description} · {r.line.quantity} × {money(r.line.unitPaise)}
            </li>
          ))}
        </ul>
      )}
      {message && (
        <p role="status" className="mt-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-800">
          {error}
        </p>
      )}
    </section>
  );
}
