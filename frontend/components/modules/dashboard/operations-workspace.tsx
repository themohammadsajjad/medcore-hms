'use client';
import { useState, type FormEvent } from 'react';
import type { User } from '@medcore/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useHmsStore } from '@/store/hms-store';
import { clinical, MEDICINES } from '@/lib/clinical-demo';
import { localDay } from '@/lib/appointment-demo';
import type { WorkspaceSection } from '@/lib/permissions';
import {
  operations,
  hospitalBatches,
  stockStatus,
  addBatch,
  dispense,
  visibleInvoices,
  invoiceTotal,
  money,
  createInvoice,
  refreshDraftInvoice,
  finalizeInvoice,
  shareInvoice,
  demoPayment,
  reconcile,
  submitClaim,
  decideClaim,
  type Invoice,
} from '@/lib/operations-demo';
import { printClinical } from '@/lib/clinical-files';
import { VisitServiceCharges } from './visit-service-charges';

export function isOperationsWorkspace(user: User, section: WorkspaceSection) {
  return (
    ['inventory', 'dispensing', 'insurance', 'reconciliation', 'payments'].includes(section) ||
    (section === 'billing' && ['ACCOUNTANT', 'RECEPTIONIST'].includes(user.role))
  );
}
const panel = 'rounded-2xl border border-slate-200 bg-white p-5';
const control = 'mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm';
const id = () => crypto.randomUUID();
const at = () => new Date().toISOString();
function formValues(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
}
function Field({
  name,
  label,
  type = 'text',
  initial,
  required = true,
}: {
  name: string;
  label: string;
  type?: string;
  initial?: string | number;
  required?: boolean;
}) {
  return (
    <label className="block text-sm">
      {label}
      <Input
        className="mt-1"
        aria-label={label}
        name={name}
        type={type}
        step={type === 'number' ? 'any' : undefined}
        defaultValue={initial}
        required={required}
      />
    </label>
  );
}
function Select({
  name,
  label,
  options,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block text-sm">
      {label}
      <select aria-label={label} name={name} className={control} required>
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
export function OperationsWorkspace({ user, section }: { user: User; section: WorkspaceSection }) {
  const { data, update } = useHmsStore();
  const today = localDay();
  const o = operations(data, today);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [processing, setProcessing] = useState(false);
  const [extras, setExtras] = useState<
    { category: 'LAB' | 'ROOM'; description: string; quantity: string; price: string }[]
  >([]);
  const patient = (p: string) => data.patients.find((v) => v.id === p)?.name ?? 'Fictional patient';
  const invoices = visibleInvoices(data, user, today);
  const rows = hospitalBatches(data, user, today).filter(
    (b) =>
      `${b.medicine} ${b.batch}`.toLowerCase().includes(search.toLowerCase()) &&
      (filter === 'ALL' || stockStatus(b, today) === filter),
  );
  const rx = clinical(data).prescriptions.filter(
    (r) => r.hospitalId === user.hospitalId && user.role === 'PHARMACIST',
  );
  const visits = data.appointments.filter(
    (a) =>
      a.hospitalId === user.hospitalId &&
      a.status === 'COMPLETED' &&
      !o.invoices.some((i) => i.appointmentId === a.id),
  );
  const claims =
    user.role === 'ACCOUNTANT' ? o.claims.filter((c) => c.hospitalId === user.hospitalId) : [];
  function run(fn: () => void, success: string) {
    setError('');
    setMessage('');
    try {
      fn();
      setMessage(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed.');
    }
  }
  function printInvoice(i: Invoice) {
    const name = data.hospitals.find((h) => h.id === i.hospitalId)?.name ?? 'MedCore';
    printClinical(`${name} — Demo ${i.status === 'PAID' ? 'receipt' : 'invoice'}`, [
      `Reference: ${i.id}`,
      patient(i.patientId),
      ...i.lines.map(
        (l) =>
          `${l.description}: ${l.quantity} × ${money(l.unitPaise)} = ${money(l.quantity * l.unitPaise)}`,
      ),
      `Total: ${money(invoiceTotal(i))}`,
      `Status: ${i.status}`,
      i.payment ? `Demo payment: ${i.payment.method} · ${i.payment.reference}` : '',
      'Fictional document. No real payment or tax receipt.',
    ]);
  }
  async function pay(i: Invoice, method: string, success: boolean) {
    setProcessing(true);
    setError('');
    setMessage('');
    try {
      await new Promise((resolve) => setTimeout(resolve, 350));
      run(
        () => update((d) => demoPayment(d, user, i.id, method, success, id(), today, at())),
        'Demo payment recorded. No real money charged.',
      );
    } finally {
      setProcessing(false);
    }
  }
  const invoiceCards = invoices
    .filter((i) => section !== 'reconciliation' || i.status === 'PAID')
    .map((i) => (
      <article key={i.id} className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">{patient(i.patientId)} · Invoice</h3>
            <p className="text-xs break-all text-slate-500">{i.id}</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium">
            {i.status}
          </span>
        </div>
        <div className="mt-4 space-y-2">
          {i.lines.map((l, j) => (
            <div key={j} className="flex flex-wrap justify-between gap-2 text-sm">
              <span>
                {l.description} · {l.quantity} × {money(l.unitPaise)}
              </span>
              <span className="font-medium">{money(l.quantity * l.unitPaise)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 border-t pt-3 text-lg font-semibold">
          Total: {money(invoiceTotal(i))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {i.status === 'DRAFT' && user.role !== 'PATIENT' && (
            <Button
              variant="outline"
              onClick={() =>
                run(
                  () => update((d) => refreshDraftInvoice(d, user, i.id, today)),
                  'Draft invoice refreshed.',
                )
              }
            >
              Refresh draft
            </Button>
          )}
          {i.status === 'DRAFT' && user.role !== 'PATIENT' && (
            <Button
              onClick={() =>
                run(
                  () => update((d) => finalizeInvoice(d, user, i.id, today)),
                  'Invoice finalized.',
                )
              }
            >
              Finalize invoice
            </Button>
          )}
          {i.status !== 'DRAFT' && !i.shared && user.role !== 'PATIENT' && (
            <Button
              variant="outline"
              onClick={() =>
                run(
                  () => update((d) => shareInvoice(d, user, i.id, today)),
                  'Invoice shared with patient portal.',
                )
              }
            >
              Share with patient
            </Button>
          )}
          {i.status !== 'DRAFT' && (
            <Button
              variant="outline"
              onClick={() => run(() => printInvoice(i), 'Print / PDF dialog opened.')}
            >
              {i.status === 'PAID' ? 'Print / save receipt PDF' : 'Print / save invoice PDF'}
            </Button>
          )}
          {i.status === 'FINALIZED' && user.role !== 'PATIENT' && (
            <Button disabled={processing} onClick={() => void pay(i, 'CASH', true)}>
              Record demo cash payment
            </Button>
          )}
          {i.status === 'PAID' &&
            user.role === 'ACCOUNTANT' &&
            i.payment &&
            !i.payment.reconciled && (
              <Button
                onClick={() =>
                  run(() => update((d) => reconcile(d, user, i.id, today)), 'Payment reconciled.')
                }
              >
                Reconcile payment
              </Button>
            )}
        </div>
        {i.payment && (
          <p className="mt-3 text-sm text-slate-600">
            Demo {i.payment.method} ·{' '}
            {i.payment.reconciled ? 'Reconciled' : 'Awaiting reconciliation'} ·{' '}
            {money(i.payment.amountPaise)}
          </p>
        )}
        {i.status === 'FINALIZED' && user.role === 'PATIENT' && (
          <form
            className="mt-4 space-y-3 border-t pt-4"
            onSubmit={(e) => {
              const v = formValues(e);
              void pay(i, String(v.method), v.outcome === 'success');
            }}
          >
            <Select
              name="method"
              label="Demo payment method"
              options={[
                { value: 'CARD', label: 'Stripe card (simulation)' },
                { value: 'UPI', label: 'Razorpay UPI (simulation)' },
                { value: 'NETBANKING', label: 'Razorpay netbanking (simulation)' },
              ]}
            />
            <Select
              name="outcome"
              label="Simulation outcome"
              options={[
                { value: 'success', label: 'Successful demo response' },
                { value: 'failure', label: 'Declined demo response' },
              ]}
            />
            <Button disabled={processing}>
              {processing ? 'Processing demo payment…' : 'Pay demo invoice'}
            </Button>
          </form>
        )}
      </article>
    ));
  return (
    <div className="mt-6 min-w-0 space-y-5">
      <p className="text-sm text-slate-600">
        Fictional operational data only. No real medicines or payments are processed.
      </p>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {section === 'inventory' && user.role === 'PHARMACIST' && (
        <>
          <section className={panel}>
            <h2 className="text-lg font-semibold">Receive medicine batch</h2>
            <form
              className="mt-4 grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                const v = formValues(e);
                run(() => update((d) => addBatch(d, user, v, id(), today)), 'Batch received.');
              }}
            >
              <Select
                name="medicine"
                label="Medicine"
                options={MEDICINES.map((m) => ({ value: m, label: m }))}
              />
              <Field name="batch" label="Batch number" />
              <Field name="manufactured" label="Manufacturing date" type="date" />
              <Field name="expiry" label="Expiry date" type="date" />
              <Field name="quantity" label="Stock quantity" type="number" />
              <Field name="unitCost" label="Unit cost (INR)" type="number" />
              <Field name="mrp" label="MRP (INR)" type="number" />
              <Field name="reorder" label="Reorder level" type="number" initial={15} />
              <Button className="bg-editorial-red text-white hover:bg-red-800">
                Receive batch
              </Button>
            </form>
          </section>
          <section className={panel}>
            <h2 className="text-lg font-semibold">Stock and expiry monitoring</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Input
                aria-label="Search inventory"
                placeholder="Search medicine or batch"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              <select
                aria-label="Stock status"
                className="h-10 rounded-lg border px-2 text-sm"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(1);
                }}
              >
                {['ALL', 'AVAILABLE', 'LOW_STOCK', 'EXPIRING_SOON', 'QUARANTINED'].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>
            <div className="mt-4 space-y-3">
              {rows.slice((page - 1) * 8, page * 8).map((b) => (
                <article key={b.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong>
                      {b.medicine} · {b.batch}
                    </strong>
                    <span
                      className={
                        stockStatus(b, today) === 'AVAILABLE'
                          ? 'text-emerald-700'
                          : 'font-medium text-editorial-red'
                      }
                    >
                      {stockStatus(b, today).replaceAll('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-2 text-slate-600">
                    Quantity {b.quantity} · Reorder {b.reorder} · MRP{' '}
                    {money(Math.round(b.mrp * 100))} · Cost {money(Math.round(b.unitCost * 100))}
                  </p>
                  <p className="mt-1 text-slate-600">
                    Manufactured {b.manufactured} · Received {b.received} · Expires {b.expiry}
                  </p>
                </article>
              ))}
              {!rows.length && <p className="text-sm text-slate-500">No matching stock.</p>}
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <Button variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-sm">
                Page {page} of {Math.max(1, Math.ceil(rows.length / 8))}
              </span>
              <Button
                variant="outline"
                disabled={page * 8 >= rows.length}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </section>
        </>
      )}
      {section === 'dispensing' && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Prescription verification and FIFO dispensing</h2>
          {rx.map((r) => (
            <article key={r.id} className={panel}>
              <h3 className="font-semibold">
                {patient(r.patientId)} · {r.status}
              </h3>
              <p className="text-xs break-all text-slate-500">{r.id}</p>
              {r.status === 'ISSUED' ? (
                <form
                  className="mt-3 space-y-3"
                  onSubmit={(e) => {
                    const v = formValues(e);
                    run(
                      () =>
                        update((d) =>
                          dispense(
                            d,
                            user,
                            r.id,
                            r.items.map((_, j) => v[`qty-${j}`]),
                            id(),
                            today,
                            at(),
                          ),
                        ),
                      'Prescription dispensed.',
                    );
                  }}
                >
                  {r.items.map((v, j) => (
                    <div className="rounded-lg border p-3" key={j}>
                      <p className="text-sm font-medium">
                        {v.medicine} · {v.form}
                      </p>
                      <p className="mb-2 text-sm text-slate-600">
                        {v.dosage} · {v.frequency} · {v.duration} · {v.instructions}
                      </p>
                      <Field
                        name={`qty-${j}`}
                        label={`Verified quantity ${j + 1}`}
                        type="number"
                        initial={1}
                      />
                    </div>
                  ))}
                  <label className="flex gap-2 text-sm">
                    <input type="checkbox" required />I verified the fictional prescription and
                    quantities.
                  </label>
                  <Button>Dispense using FIFO</Button>
                </form>
              ) : (
                <p className="mt-3 text-sm text-emerald-700">
                  Stock deducted. Dispensing completed.
                </p>
              )}
            </article>
          ))}
          {!rx.length && <p className={panel}>No prescriptions to dispense.</p>}
        </section>
      )}
      {section === 'billing' && <VisitServiceCharges user={user} />}
      {section === 'billing' && (
        <section className={panel}>
          <h2 className="text-lg font-semibold">Create visit invoice</h2>
          <p className="mt-1 text-sm text-slate-500">
            Consultation, dispensed medicines and recorded visit services are linked automatically.
            Manual charges remain available for services not already recorded.
          </p>
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              const v = formValues(e);
              run(() => {
                update((d) => createInvoice(d, user, String(v.visit), extras, id(), today, at()));
                setExtras([]);
              }, 'Draft invoice created.');
            }}
          >
            <Select
              name="visit"
              label="Completed visit"
              options={visits.map((a) => ({
                value: a.id,
                label: `${patient(a.patientId)} · ${a.date}`,
              }))}
            />
            {extras.map((l, j) => (
              <fieldset className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2" key={j}>
                <legend className="text-sm">Extra charge {j + 1}</legend>
                <label className="text-sm">
                  Category
                  <select
                    className={control}
                    value={l.category}
                    onChange={(e) =>
                      setExtras((old) =>
                        old.map((v, k) =>
                          j === k ? { ...v, category: e.target.value as 'LAB' | 'ROOM' } : v,
                        ),
                      )
                    }
                  >
                    <option value="LAB">Laboratory</option>
                    <option value="ROOM">Room</option>
                  </select>
                </label>
                {(['description', 'quantity', 'price'] as const).map((key) => (
                  <label key={key} className="text-sm capitalize">
                    {key}
                    {key === 'price' ? ' (INR; room uses configured rate)' : ''}
                    <Input
                      className="mt-1"
                      required
                      value={l[key]}
                      type={key === 'description' ? 'text' : 'number'}
                      step="any"
                      onChange={(e) =>
                        setExtras((old) =>
                          old.map((v, k) => (j === k ? { ...v, [key]: e.target.value } : v)),
                        )
                      }
                    />
                  </label>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setExtras((old) => old.filter((_, k) => j !== k))}
                >
                  Remove charge
                </Button>
              </fieldset>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={extras.length >= 20}
                onClick={() =>
                  setExtras((old) => [
                    ...old,
                    { category: 'LAB', description: '', quantity: '1', price: '0' },
                  ])
                }
              >
                Add charge
              </Button>
              <Button disabled={!visits.length}>Create draft invoice</Button>
            </div>
          </form>
        </section>
      )}
      {['billing', 'payments', 'reconciliation'].includes(section) && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">
            {section === 'reconciliation' ? 'Payment reconciliation' : 'Visit invoices'}
          </h2>
          {invoiceCards.length ? invoiceCards : <p className={panel}>No invoices available.</p>}
        </section>
      )}
      {section === 'insurance' && (
        <>
          <section className={panel}>
            <h2 className="text-lg font-semibold">Submit demo insurance / TPA claim</h2>
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                const v = formValues(e);
                run(
                  () => update((d) => submitClaim(d, user, String(v.invoice), v, id(), today)),
                  'Demo claim submitted.',
                );
              }}
            >
              <Select
                name="invoice"
                label="Finalized invoice"
                options={invoices
                  .filter((i) => i.status !== 'DRAFT' && !claims.some((c) => c.invoiceId === i.id))
                  .map((i) => ({
                    value: i.id,
                    label: `${patient(i.patientId)} · ${money(invoiceTotal(i))}`,
                  }))}
              />
              <Field name="insurer" label="Fictional insurer / TPA" />
              <Field name="reference" label="Policy reference (demo)" />
              <Button>Submit claim</Button>
            </form>
          </section>
          <section className={panel}>
            <h2 className="font-semibold">Claim queue</h2>
            {claims.map((c) => (
              <article className="mt-3 rounded-lg border p-3 text-sm" key={c.id}>
                <p>
                  {c.insurer} · {c.reference} · {c.status}
                </p>
                {c.status === 'SUBMITTED' && (
                  <div className="mt-2 flex gap-2">
                    <Button
                      onClick={() =>
                        run(
                          () => update((d) => decideClaim(d, user, c.id, 'APPROVED', today)),
                          'Demo claim approved.',
                        )
                      }
                    >
                      Approve demo claim
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        run(
                          () => update((d) => decideClaim(d, user, c.id, 'REJECTED', today)),
                          'Demo claim rejected.',
                        )
                      }
                    >
                      Reject demo claim
                    </Button>
                  </div>
                )}
              </article>
            ))}
            {!claims.length && <p className="mt-2 text-sm text-slate-500">No claims yet.</p>}
          </section>
        </>
      )}
    </div>
  );
}
