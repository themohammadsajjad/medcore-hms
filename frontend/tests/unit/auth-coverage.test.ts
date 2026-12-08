import { webcrypto } from 'node:crypto';
import {
  loginSchema,
  registrationSchema,
  recoverySchema,
  resetSchema,
} from '@/lib/auth-validation';
import { issueDemoOtp, OTP_LIFETIME, OTP_RESEND_DELAY } from '@/lib/demo-otp';
import {
  prepareDemoPatient,
  saveDemoPatient,
  findDemoUser,
  authenticateLocalDemo,
  resetLocalDemoPassword,
} from '@/services/demo-patients';

jest.mock('@/constants/demo-users', () => {
  process.env.NEXT_PUBLIC_APP_MODE = 'demo';
  return jest.requireActual('@/constants/demo-users');
});
const values = {
  name: 'Fictional Patient',
  email: 'coverage@medcore.example',
  phone: '0000000000',
  password: 'DemoCoverage123!',
  confirmPassword: 'DemoCoverage123!',
};
const key = 'medcore-demo-patients';
const storage = new Map<string, string>();
const original = new Map<string, PropertyDescriptor | undefined>();
function install(name: string, value: unknown) {
  original.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}
beforeAll(() => {
  install('window', {});
  install('sessionStorage', {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  });
  install('crypto', webcrypto);
});
afterAll(() => {
  for (const [name, descriptor] of original) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
});
beforeEach(() => storage.clear());
test('login validation trims email and rejects malformed credentials', () => {
  expect(
    loginSchema.parse({ email: ' doctor@medcore.example ', password: 'password1' }).email,
  ).toBe('doctor@medcore.example');
  expect(loginSchema.safeParse({ email: 'invalid', password: 'short' }).success).toBe(false);
});
test('registration enforces fictional email, phone and matching password', () => {
  expect(registrationSchema.safeParse(values).success).toBe(true);
  for (const changes of [
    { email: 'patient@example.com' },
    { phone: 'abc' },
    { confirmPassword: 'different' },
    { name: 'a' },
  ])
    expect(registrationSchema.safeParse({ ...values, ...changes }).success).toBe(false);
});
test('recovery and reset validate their inputs', () => {
  expect(recoverySchema.safeParse({ email: values.email }).success).toBe(true);
  expect(recoverySchema.safeParse({ email: 'patient@example.com' }).success).toBe(false);
  expect(resetSchema.safeParse(values).success).toBe(true);
  expect(resetSchema.safeParse({ ...values, confirmPassword: 'other' }).success).toBe(false);
});
test('issued OTP has six digits, expiry and resend delay', () => {
  const otp = issueDemoOtp(1000);
  expect(otp.code).toMatch(/^\d{6}$/);
  expect(otp).toMatchObject({
    expiresAt: 1000 + OTP_LIFETIME,
    resendAt: 1000 + OTP_RESEND_DELAY,
    attempts: 0,
  });
  expect(issueDemoOtp(1000, otp.code).code).not.toBe(otp.code);
});
test('preset accounts are readable and authenticate without registered storage', async () => {
  expect(findDemoUser('demo-doctor')?.role).toBe('DOCTOR');
  expect(findDemoUser('unknown')).toBeUndefined();
  expect(await authenticateLocalDemo('doctor@medcore.example', 'MedCoreDemo@2026')).toMatchObject({
    role: 'DOCTOR',
  });
  expect(await authenticateLocalDemo('doctor@medcore.example', 'invalid')).toBeNull();
  expect(await resetLocalDemoPassword('doctor@medcore.example', 'DemoCoverage123!')).toBe(false);
});
test('registration stores a salted verifier, not the password, and rejects duplicates', async () => {
  const record = await prepareDemoPatient(values);
  expect(record.salt).toMatch(/^[0-9a-f]{32}$/);
  expect(record.verifier).toMatch(/^[0-9a-f]{64}$/);
  expect(findDemoUser(record.id)).toBeUndefined();
  saveDemoPatient(record);
  expect(storage.get(key)).not.toContain(values.password);
  expect(findDemoUser(record.id)).toEqual({
    id: record.id,
    name: values.name,
    email: values.email,
    role: 'PATIENT',
    hospitalId: 'demo-hospital-01',
  });
  expect(await authenticateLocalDemo(' COVERAGE@MEDCORE.EXAMPLE ', values.password)).toMatchObject({
    id: record.id,
  });
  expect(await authenticateLocalDemo(values.email, 'wrong password')).toBeNull();
  expect(() => saveDemoPatient(record)).toThrow('already has an account');
  await expect(prepareDemoPatient(values)).rejects.toThrow('already has an account');
});
test('password recovery changes verifier and rejects old credentials', async () => {
  const record = await prepareDemoPatient(values);
  saveDemoPatient(record);
  expect(await resetLocalDemoPassword(values.email, 'short')).toBe(false);
  expect(await resetLocalDemoPassword(values.email, 'NewCoverage123!')).toBe(true);
  expect(await authenticateLocalDemo(values.email, values.password)).toBeNull();
  expect(await authenticateLocalDemo(values.email, 'NewCoverage123!')).toMatchObject({
    id: record.id,
  });
  expect(storage.get(key)).not.toContain('NewCoverage123!');
  expect(storage.get(key)).not.toContain(record.verifier);
});
test('invalid stored accounts fail closed', () => {
  storage.set(key, JSON.stringify([{ id: 'invalid' }]));
  expect(() => findDemoUser('unknown')).toThrow('Invalid demo account storage');
});
