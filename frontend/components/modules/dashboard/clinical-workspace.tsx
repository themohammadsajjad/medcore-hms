'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import type { User } from '@medcore/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useHmsStore } from '@/store/hms-store';
import { operations } from '@/lib/operations-demo';
import { localDay } from '@/lib/appointment-demo';
import { useNotificationStore } from '@/store/notification-store';
import { type WorkspaceSection } from '@/lib/permissions';
import { calculateBMI } from '@/lib/bmi';
import {
  clinical,
  clinicalVisible,
  clinicalVisits,
  addEncounter,
  addVitals,
  addMedicationNote,
  addPrescription,
  addLabOrder,
  advanceLab,
  canApproveLab,
  visibleReports,
  abnormal,
  MEDICINES,
  FAMILY_HISTORY_FLAGS,
  type PrescriptionItem,
  type Attachment,
  type LabOrder,
} from '@/lib/clinical-demo';
import { storeFile, downloadAttachment, printClinical } from '@/lib/clinical-files';
import { SignaturePrint } from './signature-print';

export function isClinicalWorkspace(section: WorkspaceSection) {
  return ['records', 'vitals', 'medication', 'prescriptions', 'laboratory', 'reports'].includes(
    section,
  );
}
const control =
  'mt-1 block min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm';
const panel = 'rounded-2xl border border-slate-200 bg-white p-4 sm:p-6';
function Field({
  name,
  label,
  type = 'text',
  required = false,
  defaultValue,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <Input
        className="mt-1"
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        step={type === 'number' ? 'any' : undefined}
      />
    </label>
  );
}
function Note({
  name,
  label,
  required = false,
}: {
  name: string;
  label: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <textarea name={name} className={control} rows={2} maxLength={4000} required={required} />
    </label>
  );
}
function Select({
  name,
  label,
  options,
  required = true,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <select aria-label={label} className={control} name={name} required={required}>
        <option value="">Select...</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed p-5 text-sm text-slate-500">{children}</p>;
}
const emptyItem = (): PrescriptionItem => ({
  medicine: '',
  form: 'tablet',
  dosage: '',
  frequency: 'OD',
  duration: '',
  instructions: '',
});
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
function values(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget).entries());
}
function dateLabel(at: string) {
  return new Date(at).toLocaleString();
}
export function ClinicalWorkspace({ user, section }: { user: User; section: WorkspaceSection }) {
  const { data, update } = useHmsStore();
  const c = clinical(data);
  const notify = useNotificationStore((s) => s.addNotification);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<PrescriptionItem[]>([emptyItem()]);
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [filter, setFilter] = useState('');
  const doctor = user.role === 'DOCTOR';
  const nurse = user.role === 'NURSE';
  const tech = user.role === 'LAB_TECHNICIAN';
  const patient = user.role === 'PATIENT';
  const patientName = (v: string) =>
    data.patients.find((p) => p.id === v)?.name ?? 'Fictional patient';
  const hospitalName =
    data.hospitals.find((h) => h.id === user.hospitalId)?.name ?? 'MedCore demo hospital';
  const visitOptions = clinicalVisits(data, user).map((v) => ({
    value: v.id,
    label: `${patientName(v.patientId)} · ${v.date} ${v.startTime}`,
  }));
  const encounters = clinicalVisible(user, c.encounters);
  const encounterOptions = encounters.map((v) => ({
    value: v.id,
    label: `${patientName(v.patientId)} · ${v.complaint} · ${v.at.slice(0, 10)}`,
  }));
  const matches = (pid: string) => patientName(pid).toLowerCase().includes(filter.toLowerCase());
  function run(fn: () => void, success: string) {
    setError('');
    setMessage('');
    try {
      fn();
      setMessage(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save record.');
    }
  }
  async function runAsync(fn: () => Promise<void>, success: string) {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await fn();
      setMessage(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save record.');
    } finally {
      setBusy(false);
    }
  }
  function event(title: string) {
    notify({
      id: id(),
      title,
      message: 'A fictional clinical workflow was updated in this session.',
      createdAt: now(),
      read: false,
    });
  }
  function fileButton(a: Attachment) {
    return (
      <Button
        key={a.id}
        variant="outline"
        type="button"
        onClick={() => void runAsync(() => downloadAttachment(a), 'Attachment downloaded.')}
      >
        {a.name}
      </Button>
    );
  }
  const vitalsForm = (
    <form
      className="mt-4 grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        const v = values(e);
        run(
          () => update((d) => addVitals(d, user, String(v.visit), v, id(), now())),
          'Vitals appended.',
        );
      }}
    >
      <div className="sm:col-span-2">
        <Select name="visit" label="Vitals visit" options={visitOptions} />
      </div>
      {(
        [
          ['systolic', 'Systolic BP (mmHg)'],
          ['diastolic', 'Diastolic BP (mmHg)'],
          ['pulse', 'Pulse (bpm)'],
          ['temperature', 'Temperature (°C)'],
          ['spo2', 'SpO2 (%)'],
        ] as const
      ).map(([name, label]) => (
        <Field key={name} name={name} label={label} type="number" required />
      ))}
      <label className="block text-sm font-medium">
        Height (cm)
        <Input
          className="mt-1"
          name="height"
          type="number"
          step="any"
          required
          value={height}
          onChange={(e) => setHeight(e.target.value)}
        />
      </label>
      <label className="block text-sm font-medium">
        Weight (kg)
        <Input
          className="mt-1"
          name="weight"
          type="number"
          step="any"
          required
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
        />
      </label>
      <p className="self-end text-sm">
        BMI: <strong>{calculateBMI(Number(weight), Number(height)) ?? '—'}</strong>
      </p>
      <Button
        className="bg-editorial-red text-white hover:bg-red-800"
        disabled={!visitOptions.length}
      >
        Save vitals
      </Button>
    </form>
  );
  function printReport(row: LabOrder) {
    printClinical(`${hospitalName} — Demo laboratory report`, [
      patientName(row.patientId),
      `Order: ${row.id}`,
      `Approved: ${row.approvedBy ?? '—'}`,
      ...row.tests.map((t) =>
        t.value === null
          ? `${t.name}: See attached PDF report.`
          : `${t.name}: ${t.value} ${t.unit} (reference ${t.lower}–${t.upper})${abnormal(t) ? ' — outside reference range' : ''}`,
      ),
      'Fictional report. Not for clinical use.',
    ]);
  }
  const reportCards = (rows: LabOrder[]) => (
    <div className="grid gap-3">
      {rows.length ? (
        rows.map((row) => (
          <article key={row.id} className={panel}>
            <div className="flex flex-wrap justify-between gap-2">
              <h3 className="font-semibold">
                {patientName(row.patientId)} · {row.kind}
              </h3>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs">
                {row.status.replaceAll('_', ' ')}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">{dateLabel(row.at)}</p>
            <div className="mt-3 space-y-2">
              {row.tests.map((t, i) => (
                <p
                  key={i}
                  className={`text-sm ${abnormal(t) ? 'font-semibold text-editorial-red' : ''}`}
                >
                  {t.name}
                  {t.value !== null
                    ? `: ${t.value} ${t.unit} · Reference ${t.lower}–${t.upper}${abnormal(t) ? ' · Outside range' : ''}`
                    : ''}
                </p>
              ))}
            </div>
            {tech && row.status === 'ORDERED' && (
              <Button
                className="mt-3"
                onClick={() =>
                  run(
                    () => update((d) => advanceLab(d, user, row.id, 'collect', null)),
                    'Sample collected.',
                  )
                }
              >
                Collect sample
              </Button>
            )}
            {tech && row.status === 'SAMPLE_COLLECTED' && (
              <form
                className="mt-4 space-y-3"
                onSubmit={(e) => {
                  const form = new FormData(e.currentTarget);
                  e.preventDefault();
                  void runAsync(async () => {
                    const raw = row.tests.map((_, i) => ({
                      value: form.get(`value-${i}`),
                      unit: form.get(`unit-${i}`),
                      lower: form.get(`lower-${i}`),
                      upper: form.get(`upper-${i}`),
                    }));
                    const file = form.get('report');
                    const attachment =
                      file instanceof File && file.size
                        ? await storeFile(file, 'report')
                        : undefined;
                    update((d) => advanceLab(d, user, row.id, 'result', raw, attachment));
                  }, 'Results saved for approval.');
                }}
              >
                {row.tests.map((t, i) => (
                  <fieldset key={i} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2">
                    <legend className="px-1 text-sm font-medium">{t.name}</legend>
                    <Field name={`value-${i}`} label="Result value" type="number" required />
                    <Field name={`unit-${i}`} label="Unit" required />
                    <Field name={`lower-${i}`} label="Reference lower" type="number" required />
                    <Field name={`upper-${i}`} label="Reference upper" type="number" required />
                  </fieldset>
                ))}
                <label className="block text-sm">
                  Optional PDF report
                  <Input className="mt-1" type="file" name="report" accept="application/pdf" />
                </label>
                <Button disabled={busy}>Save results</Button>
              </form>
            )}
            {tech && row.status === 'SAMPLE_COLLECTED' && (
              <form
                className="mt-4 space-y-3 rounded-lg border p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const file = new FormData(e.currentTarget).get('pdfOnly');
                  void runAsync(async () => {
                    if (!(file instanceof File) || !file.size)
                      throw new Error('Choose a PDF report.');
                    const attachment = await storeFile(file, 'report');
                    update((d) => advanceLab(d, user, row.id, 'result', null, attachment));
                  }, 'Results saved for approval.');
                }}
              >
                <p className="text-sm font-medium">Or submit a PDF-only report</p>
                <label className="block text-sm">
                  PDF-only report
                  <Input
                    className="mt-1"
                    type="file"
                    name="pdfOnly"
                    accept="application/pdf"
                    required
                  />
                </label>
                <Button disabled={busy}>Submit PDF-only report</Button>
              </form>
            )}
            {tech && !canApproveLab(user) && row.status === 'RESULT_ENTERED' && (
              <p className="mt-3 text-sm text-slate-600">Awaiting senior laboratory approval.</p>
            )}
            {canApproveLab(user) && row.status === 'RESULT_ENTERED' && (
              <Button
                className="mt-3"
                onClick={() =>
                  run(() => {
                    update((d) => advanceLab(d, user, row.id, 'approve', null));
                    event('Lab report approved');
                  }, 'Report approved.')
                }
              >
                Approve report
              </Button>
            )}
            {row.status === 'APPROVED' && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() => run(() => printReport(row), 'Print / PDF dialog opened.')}
                >
                  Print / save report PDF
                </Button>
                {row.attachment && fileButton(row.attachment)}
              </div>
            )}
          </article>
        ))
      ) : (
        <Empty>No reports or orders yet.</Empty>
      )}
    </div>
  );
  return (
    <div className="mt-6 min-w-0 space-y-5">
      <p className="text-sm text-slate-600">
        Fictional clinical records only. Do not enter real patient information.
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
      {section === 'records' && doctor && (
        <section className={panel}>
          <h2 className="text-lg font-semibold">Append encounter</h2>
          <p className="mt-1 text-xs text-slate-500">
            Saved notes cannot be edited or deleted in this demo.
          </p>
          <form
            className="mt-4 grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              const form = new FormData(e.currentTarget);
              e.preventDefault();
              const raw = {
                ...Object.fromEntries(form.entries()),
                familyHistoryFlags: form.getAll('familyHistoryFlags'),
              };
              void runAsync(async () => {
                const attachments: Attachment[] = [];
                for (const file of form.getAll('attachments'))
                  if (file instanceof File && file.size)
                    attachments.push(await storeFile(file, 'document'));
                update((d) =>
                  addEncounter(d, user, String(form.get('visit')), raw, attachments, id(), now()),
                );
              }, 'Encounter appended.');
            }}
          >
            <div className="sm:col-span-2">
              <Select name="visit" label="Encounter visit" options={visitOptions} />
            </div>
            <Field name="complaint" label="Chief complaint" required />
            <Field name="icd10" label="ICD-10 code" />
            {(
              [
                ['symptoms', 'Symptoms'],
                ['differential', 'Differential diagnosis'],
                ['diagnosis', 'Confirmed diagnosis'],
                ['treatment', 'Treatment plan'],
                ['allergies', 'Allergies'],
                ['adverseReactions', 'Adverse reactions'],
                ['medicationHistory', 'Medication history'],
                ['familyHistory', 'Family history (diabetes, hypertension, cancer, cardiac)'],
              ] as const
            ).map(([name, label]) => (
              <Note key={name} name={name} label={label} />
            ))}
            <fieldset className="rounded-lg border p-3 sm:col-span-2">
              <legend className="px-1 text-sm font-medium">Family history flags</legend>
              <p className="mb-2 text-xs text-slate-500">
                Select reported family conditions, if any. Unselected does not mean clinically ruled
                out.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {FAMILY_HISTORY_FLAGS.map((flag) => (
                  <label key={flag} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="familyHistoryFlags" value={flag} />
                    {flag}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field name="vaccine" label="Vaccine name" />
            <Field name="vaccineBatch" label="Vaccine batch" />
            <Field name="vaccineDate" label="Vaccination date" type="date" />
            <Field name="nextDue" label="Next due date" type="date" />
            <label className="block text-sm sm:col-span-2">
              Attachments (PDF, PNG, JPEG; max 20 MB each)
              <Input
                className="mt-1"
                name="attachments"
                type="file"
                multiple
                accept="application/pdf,image/png,image/jpeg"
              />
            </label>
            <Button
              className="bg-editorial-red text-white hover:bg-red-800"
              disabled={busy || !visitOptions.length}
            >
              Save encounter
            </Button>
          </form>
        </section>
      )}
      {((section === 'records' && doctor) || (section === 'vitals' && nurse)) && (
        <section className={panel}>
          <h2 className="text-lg font-semibold">Record vital signs</h2>
          {vitalsForm}
        </section>
      )}
      {section === 'medication' && nurse && (
        <section className={panel}>
          <h2 className="text-lg font-semibold">Medication administration note</h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              const v = values(e);
              run(
                () =>
                  update((d) => addMedicationNote(d, user, String(v.visit), v.note, id(), now())),
                'Medication note appended.',
              );
            }}
          >
            <Select name="visit" label="Medication visit" options={visitOptions} />
            <Note name="note" label="Administration note" required />
            <Button disabled={!visitOptions.length}>Save medication note</Button>
          </form>
        </section>
      )}
      {['records', 'vitals', 'medication'].includes(section) && (
        <section className={panel}>
          <h2 className="text-lg font-semibold">Medical history</h2>
          <Input
            className="my-3"
            aria-label="Search clinical history"
            placeholder="Search by patient"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          {section === 'records' &&
            (encounters.filter((r) => matches(r.patientId)).length ? (
              encounters
                .filter((r) => matches(r.patientId))
                .map((r) => (
                  <article key={r.id} className="my-3 rounded-lg border p-4 break-words">
                    <h3 className="font-semibold">
                      {patientName(r.patientId)} · {r.complaint}
                    </h3>
                    <p className="text-xs text-slate-500">{dateLabel(r.at)}</p>
                    <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                      {Object.entries({
                        Symptoms: r.symptoms,
                        Differential: r.differential,
                        Diagnosis: r.diagnosis,
                        'ICD-10': r.icd10,
                        Treatment: r.treatment,
                        Allergies: r.allergies,
                        'Adverse reactions': r.adverseReactions,
                        'Medication history': r.medicationHistory,
                        Vaccine: r.vaccine,
                        Batch: r.vaccineBatch,
                        'Vaccination date': r.vaccineDate,
                        'Next due': r.nextDue,
                        'Family history': r.familyHistory,
                        'Reported family history flags':
                          r.familyHistoryFlags?.join(', ') || 'None recorded',
                      }).map(([k, v]) => (
                        <div key={k}>
                          <dt className="font-medium">{k}</dt>
                          <dd className="text-slate-600">{v || '—'}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-3 flex flex-wrap gap-2">{r.attachments.map(fileButton)}</div>
                  </article>
                ))
            ) : (
              <Empty>No encounters yet.</Empty>
            ))}
          {section !== 'medication' &&
            clinicalVisible(user, c.vitals)
              .filter((r) => matches(r.patientId))
              .map((r) => (
                <article key={r.id} className="my-3 rounded-lg border p-4 text-sm">
                  <p className="font-semibold">{patientName(r.patientId)} · Vitals</p>
                  <p>
                    {dateLabel(r.at)} · {r.author}
                  </p>
                  <p className="mt-2">
                    BP {r.systolic}/{r.diastolic} · Pulse {r.pulse} · Temp {r.temperature}°C · SpO2{' '}
                    {r.spo2}% · BMI {r.bmi}
                  </p>
                </article>
              ))}
          {section !== 'vitals' &&
            clinicalVisible(user, c.medication)
              .filter((r) => matches(r.patientId))
              .map((r) => (
                <article key={r.id} className="my-3 rounded-lg border p-4 text-sm break-words">
                  <p className="font-semibold">{patientName(r.patientId)} · Medication note</p>
                  <p>
                    {dateLabel(r.at)} · {r.author}
                  </p>
                  <p className="mt-2">{r.note}</p>
                </article>
              ))}
        </section>
      )}
      {section === 'prescriptions' && doctor && (
        <section className={panel}>
          <h2 className="text-lg font-semibold">Create prescription</h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              const form = new FormData(e.currentTarget);
              e.preventDefault();
              void runAsync(async () => {
                const file = form.get('signature');
                const signature =
                  file instanceof File && file.size
                    ? await storeFile(file, 'signature')
                    : undefined;
                update((d) =>
                  addPrescription(
                    d,
                    user,
                    String(form.get('encounter')),
                    items,
                    signature,
                    id(),
                    now(),
                  ),
                );
                setItems([emptyItem()]);
                event('Prescription created');
              }, 'Prescription issued.');
            }}
          >
            <Select name="encounter" label="Prescription encounter" options={encounterOptions} />
            {items.map((item, i) => (
              <fieldset key={i} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
                <legend className="px-1 text-sm font-semibold">Medicine {i + 1}</legend>
                {(['medicine', 'dosage', 'duration', 'instructions'] as const).map((key) => (
                  <label key={key} className="text-sm capitalize">
                    {key}
                    <Input
                      className="mt-1"
                      list={key === 'medicine' ? 'demo-medicines' : undefined}
                      required={key !== 'instructions'}
                      value={item[key]}
                      onChange={(e) =>
                        setItems((old) =>
                          old.map((v, j) => (j === i ? { ...v, [key]: e.target.value } : v)),
                        )
                      }
                    />
                  </label>
                ))}
                <label className="text-sm">
                  Form
                  <select
                    className={control}
                    value={item.form}
                    onChange={(e) =>
                      setItems((old) =>
                        old.map((v, j) =>
                          j === i ? { ...v, form: e.target.value as PrescriptionItem['form'] } : v,
                        ),
                      )
                    }
                  >
                    {['tablet', 'capsule', 'syrup', 'injection', 'topical'].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  Frequency
                  <select
                    className={control}
                    value={item.frequency}
                    onChange={(e) =>
                      setItems((old) =>
                        old.map((v, j) =>
                          j === i
                            ? { ...v, frequency: e.target.value as PrescriptionItem['frequency'] }
                            : v,
                        ),
                      )
                    }
                  >
                    {['OD', 'BD', 'TDS', 'QID', 'SOS'].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                {items.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setItems((old) => old.filter((_, j) => j !== i))}
                  >
                    Remove medicine {i + 1}
                  </Button>
                )}
              </fieldset>
            ))}
            <datalist id="demo-medicines">
              {MEDICINES.map((m) => (
                <option
                  key={m}
                  value={m}
                  label={`${operations(data, localDay())
                    .batches.filter(
                      (b) =>
                        b.hospitalId === user.hospitalId &&
                        b.medicine === m &&
                        b.expiry > localDay() &&
                        b.manufactured <= localDay(),
                    )
                    .reduce((n, b) => n + b.quantity, 0)} units available`}
                />
              ))}
            </datalist>
            <Button
              type="button"
              variant="outline"
              disabled={items.length >= 20}
              onClick={() => setItems((old) => [...old, emptyItem()])}
            >
              Add medicine
            </Button>
            <label className="block text-sm">
              Optional signature file (PNG/SVG)
              <Input
                className="mt-1"
                type="file"
                name="signature"
                accept="image/png,image/svg+xml"
              />
            </label>
            <Button
              className="bg-editorial-red text-white hover:bg-red-800"
              disabled={busy || !encounterOptions.length}
            >
              Issue prescription
            </Button>
          </form>
        </section>
      )}
      {section === 'prescriptions' && (
        <section className={panel}>
          <h2 className="text-lg font-semibold">Prescriptions</h2>
          {clinicalVisible(user, c.prescriptions).length ? (
            clinicalVisible(user, c.prescriptions).map((r) => (
              <article key={r.id} className="my-3 rounded-lg border p-4">
                <h3 className="font-semibold">
                  {patientName(r.patientId)} · {r.status}
                </h3>
                <p className="text-xs text-slate-500">{dateLabel(r.at)}</p>
                {r.items.map((v, i) => (
                  <p className="mt-2 text-sm break-words" key={i}>
                    {v.medicine} ({v.form}) · {v.dosage} · {v.frequency} · {v.duration} ·{' '}
                    {v.instructions}
                  </p>
                ))}
                <SignaturePrint
                  signature={r.signature}
                  onPrint={(signatureUrl) =>
                    run(
                      () =>
                        printClinical(
                          `${hospitalName} — Demo prescription`,
                          [
                            patientName(r.patientId),
                            `Encounter: ${r.encounterId}`,
                            `Doctor: ${data.doctors.find((d) => d.id === r.doctorId)?.name ?? r.doctorId}`,
                            ...r.items.map(
                              (v) =>
                                `${v.medicine} (${v.form}) · ${v.dosage} · ${v.frequency} · ${v.duration} · ${v.instructions}`,
                            ),
                            'Fictional prescription. Not a signed clinical document.',
                          ],
                          signatureUrl,
                        ),
                      'Print / PDF dialog opened.',
                    )
                  }
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.signature && fileButton(r.signature)}
                </div>
              </article>
            ))
          ) : (
            <Empty>No prescriptions yet.</Empty>
          )}
        </section>
      )}
      {section === 'laboratory' && doctor && (
        <section className={panel}>
          <h2 className="text-lg font-semibold">Order laboratory or radiology tests</h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              const v = values(e);
              run(() => {
                update((d) =>
                  addLabOrder(
                    d,
                    user,
                    String(v.encounter),
                    v.kind,
                    String(v.tests)
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                    id(),
                    now(),
                  ),
                );
                event('Lab order created');
              }, 'Lab order created.');
            }}
          >
            <Select name="encounter" label="Laboratory encounter" options={encounterOptions} />
            <Select
              name="kind"
              label="Order type"
              options={[
                { value: 'LAB', label: 'Laboratory' },
                { value: 'RADIOLOGY', label: 'Radiology' },
              ]}
            />
            <Note name="tests" label="Test names (comma separated)" required />
            <Button disabled={!encounterOptions.length}>Create lab order</Button>
          </form>
        </section>
      )}
      {(section === 'laboratory' || section === 'reports') && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">
            {patient ? 'Approved reports' : 'Laboratory order queue'}
          </h2>
          {reportCards(patient ? visibleReports(user, data) : clinicalVisible(user, c.labOrders))}
        </section>
      )}
    </div>
  );
}
