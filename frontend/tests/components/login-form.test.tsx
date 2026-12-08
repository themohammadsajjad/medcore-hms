import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { LoginForm } from '@/components/modules/auth/login-form';

const mocks = vi.hoisted(() => ({ replace: vi.fn(), authenticate: vi.fn(), setUser: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock('@/services/demo-patients', () => ({ authenticateLocalDemo: mocks.authenticate }));
vi.mock('@/store/auth-store', () => ({
  useAuthStore: (select: (state: { ready: boolean; setUser: typeof mocks.setUser }) => unknown) =>
    select({ ready: true, setUser: mocks.setUser }),
}));
vi.mock('@/constants/demo-users', () => ({
  DEMO_ENABLED: true,
  DEMO_PASSWORD: 'MedCoreDemo@2026',
  DEMO_USERS: [{ role: 'DOCTOR', email: 'doctor@medcore.example' }],
}));

beforeEach(() => {
  mocks.authenticate.mockReset();
});
afterEach(cleanup);

test('invalid input announces errors and does not call authentication', async () => {
  render(<LoginForm />);
  await userEvent.click(screen.getByRole('button', { name: /^Sign in$/ }));
  expect(await screen.findByText('Enter a valid email address.')).toHaveAttribute('role', 'alert');
  expect(screen.getByLabelText('Email address')).toHaveAttribute('aria-invalid', 'true');
  expect(mocks.authenticate).not.toHaveBeenCalled();
});
test('password visibility can be toggled using accessible controls', async () => {
  render(<LoginForm />);
  const password = screen.getByLabelText('Password', { exact: true });
  expect(password).toHaveAttribute('type', 'password');
  await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(password).toHaveAttribute('type', 'text');
  await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
  expect(password).toHaveAttribute('type', 'password');
});
test('demo credentials populate the sign-in form', async () => {
  render(<LoginForm initialRole="DOCTOR" />);
  await userEvent.click(screen.getByRole('button', { name: 'Use demo credentials' }));
  expect(screen.getByLabelText('Email address')).toHaveValue('doctor@medcore.example');
  expect(screen.getByLabelText('Password', { exact: true })).toHaveValue('MedCoreDemo@2026');
});
test('a failed sign-in can be retried successfully', async () => {
  const account = {
    id: 'demo-doctor',
    name: 'Demo Doctor',
    role: 'DOCTOR',
    email: 'doctor@medcore.example',
    hospitalId: 'demo-hospital-01',
  };
  mocks.authenticate.mockResolvedValueOnce(null).mockResolvedValueOnce(account);
  render(<LoginForm initialRole="DOCTOR" />);
  await userEvent.click(screen.getByRole('button', { name: 'Use demo credentials' }));
  await userEvent.click(screen.getByRole('button', { name: /^Sign in$/ }));
  expect(await screen.findByText('Invalid email or password.')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: /^Sign in$/ }));
  await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/doctor'));
  expect(mocks.setUser).toHaveBeenCalledWith(account);
});
