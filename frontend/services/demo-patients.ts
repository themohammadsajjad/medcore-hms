import { z } from 'zod';
import type { User } from '@medcore/types';
import { DEMO_ENABLED, DEMO_ACCOUNTS, authenticateDemo } from '@/constants/demo-users';
import type { RegistrationValues } from '@/lib/auth-validation';

const KEY = 'medcore-demo-patients';
const patientSchema = z.object({
  id: z.string().startsWith('demo-registered-'),
  name: z.string().min(2).max(80),
  email: z
    .string()
    .email()
    .refine((value) => value.endsWith('.example')),
  role: z.literal('PATIENT'),
  hospitalId: z.literal('demo-hospital-01'),
  salt: z.string().regex(/^[0-9a-f]{32}$/),
  verifier: z.string().regex(/^[0-9a-f]{64}$/),
});
export type DemoPatient = z.infer<typeof patientSchema>;

function readPatients(): DemoPatient[] {
  if (!DEMO_ENABLED || typeof window === 'undefined') return [];
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return [];
  const result = z.array(patientSchema).safeParse(JSON.parse(raw));
  if (!result.success) throw new Error('Invalid demo account storage.');
  return result.data;
}

function publicUser({ id, name, email, role, hospitalId }: DemoPatient): User {
  return { id, name, email, role, hospitalId };
}

export function findDemoUser(id: string): User | undefined {
  if (!DEMO_ENABLED) return undefined;
  const preset = DEMO_ACCOUNTS.find((user) => user.id === id);
  if (preset) return preset;
  const patient = readPatients().find((user) => user.id === id);
  return patient ? publicUser(patient) : undefined;
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// A local verifier avoids retaining plaintext demo passwords. Not server authentication.
async function passwordVerifier(password: string, salt: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const result = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 600000 },
    key,
    256,
  );
  return toHex(new Uint8Array(result));
}

function emailExists(email: string) {
  return (
    DEMO_ACCOUNTS.some((user) => user.email === email) ||
    readPatients().some((user) => user.email === email)
  );
}

export async function prepareDemoPatient(values: RegistrationValues): Promise<DemoPatient> {
  if (!DEMO_ENABLED) throw new Error('Demo registration is disabled.');
  const email = values.email.toLowerCase();
  if (emailExists(email)) throw new Error('This demo email already has an account.');
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return patientSchema.parse({
    id: `demo-registered-${crypto.randomUUID()}`,
    name: values.name,
    email,
    role: 'PATIENT',
    hospitalId: 'demo-hospital-01',
    salt,
    verifier: await passwordVerifier(values.password, salt),
  });
}

// Called only after both demo challenges have been verified in the registration flow.
export function saveDemoPatient(patient: DemoPatient) {
  if (!DEMO_ENABLED) throw new Error('Demo registration is disabled.');
  const verified = patientSchema.parse(patient);
  if (emailExists(verified.email)) throw new Error('This demo email already has an account.');
  sessionStorage.setItem(KEY, JSON.stringify([...readPatients(), verified]));
}

export async function authenticateLocalDemo(email: string, password: string): Promise<User | null> {
  if (!DEMO_ENABLED) return null;
  const preset = authenticateDemo(email, password);
  if (preset) return preset;
  const patient = readPatients().find((user) => user.email === email.trim().toLowerCase());
  if (!patient || (await passwordVerifier(password, patient.salt)) !== patient.verifier)
    return null;
  return publicUser(patient);
}

// Only locally registered patients can change their disposable demo password.
// The preset accounts remain immutable. The real reset endpoint must verify its own challenge.
export async function resetLocalDemoPassword(email: string, password: string) {
  if (!DEMO_ENABLED || password.length < 8 || password.length > 128) return false;
  const patients = readPatients();
  const patient = patients.find((item) => item.email === email.trim().toLowerCase());
  if (!patient) return false;
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const verifier = await passwordVerifier(password, salt);
  sessionStorage.setItem(
    KEY,
    JSON.stringify(
      readPatients().map((item) => (item.id === patient.id ? { ...item, salt, verifier } : item)),
    ),
  );
  return true;
}
