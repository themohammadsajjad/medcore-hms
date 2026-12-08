'use client';

import { useState } from 'react';
import { issueDemoOtp, type DemoOtp } from '@/lib/demo-otp';
import { DemoVerification } from './demo-verification';
import Link from 'next/link';
import { authenticateLocalDemo } from '@/services/demo-patients';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import type { Role, User } from '@medcore/types';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ROLES, ROLE_HOME } from '@/constants/roles';
import { DEMO_ENABLED, DEMO_PASSWORD, DEMO_USERS } from '@/constants/demo-users';
import { loginSchema, type LoginValues } from '@/lib/auth-validation';
import { useAuthStore } from '@/store/auth-store';

export function LoginForm({ initialRole }: { initialRole?: Role }) {
  const router = useRouter();
  const setUser = useAuthStore((state) => state.setUser);
  const ready = useAuthStore((state) => state.ready);
  const [showPassword, setShowPassword] = useState(false);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [pendingMfa, setPendingMfa] = useState<{ user: User; challenge: DemoOtp } | null>(null);
  const [mfaError, setMfaError] = useState('');
  const [demoRole, setDemoRole] = useState<Role>(initialRole ?? 'DOCTOR');

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: DEMO_USERS.find((user) => user.role === initialRole)?.email ?? '',
      password: '',
    },
  });

  function fillDemoCredentials() {
    const account = DEMO_USERS.find((user) => user.role === demoRole);

    if (!account) return;

    setValue('email', account.email, { shouldValidate: true });
    setValue('password', DEMO_PASSWORD, { shouldValidate: true });
    clearErrors('root');
  }

  async function onSubmit(values: LoginValues) {
    try {
      const user = await authenticateLocalDemo(values.email, values.password);

      if (!user) {
        setError('root', {
          message: 'Invalid email or password.',
        });
        return;
      }

      if (mfaEnabled) {
        setMfaError('');
        setPendingMfa({ user, challenge: issueDemoOtp() });
        setValue('password', '');
        return;
      }
      setUser(user);
      router.replace(ROLE_HOME[user.role]);
    } catch {
      setError('root', {
        message: 'Session storage is unavailable. Please enable browser storage.',
      });
    }
  }

  if (!DEMO_ENABLED) {
    return (
      <p role="status" className="rounded-xl border bg-white p-5 text-sm">
        Live authentication is not configured.
      </p>
    );
  }

  if (pendingMfa) {
    return (
      <div className="w-full max-w-md [&_input:focus-visible]:ring-editorial-red/30">
        <p className="text-xs font-semibold tracking-widest text-editorial-red uppercase">
          Additional verification
        </p>
        <h1 className="mt-4 font-editorial text-4xl">Verify your sign-in.</h1>
        <p className="mt-3 text-sm text-editorial-muted">
          Optional demo MFA. This is not real multi-factor authentication.
        </p>
        {mfaError && (
          <p role="alert" className="mt-3 text-sm text-editorial-red">
            {mfaError}
          </p>
        )}
        <DemoVerification
          initialChallenge={pendingMfa.challenge}
          onCancel={() => {
            setPendingMfa(null);
            setMfaError('');
          }}
          onVerified={() => {
            try {
              setUser(pendingMfa.user);
              router.replace(ROLE_HOME[pendingMfa.user.role]);
            } catch {
              setMfaError('Session storage is unavailable.');
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-md [&_input:focus-visible]:border-editorial-red [&_input:focus-visible]:ring-editorial-red/30">
      <p className="text-xs font-semibold tracking-widest text-editorial-red uppercase">
        Workspace access
      </p>

      <h1 className="mt-4 font-editorial text-5xl tracking-tight text-editorial-ink">
        Welcome back.
      </h1>

      <p className="mt-3 text-sm leading-6 text-editorial-muted">
        Sign in to your MedCore demo workspace.
      </p>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            disabled={!ready || isSubmitting}
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className="h-12 bg-white"
            {...register('email')}
          />

          {errors.email && (
            <p id="email-error" role="alert" className="text-xs text-editorial-red">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>

          <div className="relative">
            <Input
              id="password"
              disabled={!ready || isSubmitting}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className="h-12 bg-white pr-12"
              {...register('password')}
            />

            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-editorial-muted"
            >
              {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          </div>

          {errors.password && (
            <p id="password-error" role="alert" className="text-xs text-editorial-red">
              {errors.password.message}
            </p>
          )}
        </div>

        {errors.root && (
          <p role="alert" className="rounded-lg bg-editorial-blush p-3 text-sm text-editorial-red">
            {errors.root.message}
          </p>
        )}

        <Button
          type="submit"
          disabled={!ready || isSubmitting}
          className="h-12 w-full rounded-full bg-editorial-red text-white hover:bg-red-800"
        >
          Sign in <ArrowRight className="size-4" />
        </Button>
        <label className="flex items-center gap-2 text-sm text-editorial-muted">
          <input
            type="checkbox"
            checked={mfaEnabled}
            disabled={!ready || isSubmitting}
            onChange={(event) => setMfaEnabled(event.target.checked)}
          />{' '}
          Try additional verification (demo MFA)
        </label>
        <Link
          href="/forgot-password"
          className="inline-block text-sm font-semibold text-editorial-red underline"
        >
          Forgot password?
        </Link>
      </form>
      <p className="mt-5 text-sm text-editorial-muted">
        New patient?{' '}
        <Link href="/register" className="font-semibold text-editorial-red underline">
          Create patient account
        </Link>
      </p>

      <div className="mt-8 rounded-2xl border border-editorial-line bg-editorial-blush p-5">
        <p className="text-sm font-semibold text-editorial-ink">Try a demo account</p>

        <Label htmlFor="demo-role" className="mt-4">
          Demo role
        </Label>

        <select
          id="demo-role"
          disabled={!ready || isSubmitting}
          value={demoRole}
          onChange={(event) => setDemoRole(event.target.value as Role)}
          className="mt-2 h-11 w-full rounded-lg border bg-white px-3 text-sm"
        >
          {(Object.keys(ROLES) as Role[]).map((role) => (
            <option key={role} value={role}>
              {ROLES[role]}
            </option>
          ))}
        </select>

        <Button
          type="button"
          variant="outline"
          onClick={fillDemoCredentials}
          disabled={!ready || isSubmitting}
          className="mt-3 w-full bg-white"
        >
          Use demo credentials
        </Button>

        <p className="mt-3 text-xs leading-5 text-editorial-muted">
          Fictional accounts only. Do not enter real patient or hospital credentials. The Lab
          Technician shortcut is a senior demo account. For a junior technician, enter
          junior.lab@medcore.example with the same demo password. For the second hospital, use
          hillview.receptionist@medcore.example.
        </p>
      </div>
    </div>
  );
}
