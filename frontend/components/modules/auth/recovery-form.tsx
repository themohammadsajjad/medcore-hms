'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEMO_ENABLED } from '@/constants/demo-users';
import {
  recoverySchema,
  resetSchema,
  type RecoveryValues,
  type ResetValues,
} from '@/lib/auth-validation';
import { issueDemoOtp, OTP_LIFETIME, type DemoOtp } from '@/lib/demo-otp';
import { resetLocalDemoPassword } from '@/services/demo-patients';
import { useAuthStore } from '@/store/auth-store';
import { DemoVerification } from './demo-verification';

export function RecoveryForm() {
  const router = useRouter();
  const [formReady, setFormReady] = useState(false);

  useEffect(() => {
    setFormReady(true);
  }, []);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [step, setStep] = useState<'request' | 'verify' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [challenge, setChallenge] = useState<DemoOtp | null>(null);
  const [verifiedUntil, setVerifiedUntil] = useState(0);
  const [show, setShow] = useState(false);
  const request = useForm<RecoveryValues>({
    resolver: zodResolver(recoverySchema),
    defaultValues: { email: '' },
  });
  const reset = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  function requestCode(values: RecoveryValues) {
    setEmail(values.email);
    setChallenge(issueDemoOtp());
    setStep('verify');
  }
  async function changePassword(values: ResetValues) {
    if (Date.now() >= verifiedUntil) {
      reset.setError('root', { message: 'Verification expired. Restart password recovery.' });
      return;
    }
    try {
      const changed = await resetLocalDemoPassword(email, values.password);
      if (changed) clearSession();
      reset.reset();
      setVerifiedUntil(0);
      setStep('done');
    } catch {
      reset.setError('root', { message: 'Unable to update the local demo account.' });
    }
  }
  function restart() {
    setChallenge(null);
    setVerifiedUntil(0);
    reset.reset();
    setStep('request');
  }
  if (!DEMO_ENABLED) return <p role="status">Live password recovery is not configured.</p>;
  return (
    <section className="w-full max-w-lg rounded-3xl border border-editorial-line bg-white p-6 sm:p-9 [&_input:focus-visible]:border-editorial-red [&_input:focus-visible]:ring-editorial-red/30">
      <p className="text-xs font-semibold tracking-widest text-editorial-red uppercase">
        Account recovery
      </p>
      <h1 className="mt-3 font-editorial text-4xl">
        {step === 'request'
          ? 'Forgot your password?'
          : step === 'verify'
            ? 'Verify your recovery code.'
            : step === 'reset'
              ? 'Set a new password.'
              : 'Recovery complete.'}
      </h1>
      <p className="mt-4 text-sm leading-6 text-editorial-muted">
        Demo only. Recovery applies to patients registered in this browser tab. Preset demo accounts
        keep their public password. No email or SMS is sent.
      </p>
      {step === 'request' && (
        <form noValidate onSubmit={request.handleSubmit(requestCode)} className="mt-6 space-y-4">
          <Label htmlFor="recovery-email">Email address</Label>
          <Input
            id="recovery-email"
            disabled={!formReady}
            type="email"
            autoComplete="off"
            aria-invalid={!!request.formState.errors.email}
            aria-describedby={request.formState.errors.email ? 'recovery-email-error' : undefined}
            {...request.register('email')}
          />
          {request.formState.errors.email && (
            <p id="recovery-email-error" role="alert" className="text-xs text-editorial-red">
              {request.formState.errors.email.message}
            </p>
          )}
          <Button
            disabled={!formReady}
            type="submit"
            className="h-11 w-full rounded-full bg-editorial-red text-white hover:bg-red-800"
          >
            Request recovery code
          </Button>
        </form>
      )}
      {step === 'verify' && challenge && (
        <DemoVerification
          initialChallenge={challenge}
          onCancel={restart}
          onVerified={() => {
            setVerifiedUntil(Date.now() + OTP_LIFETIME);
            setChallenge(null);
            setStep('reset');
          }}
        />
      )}
      {step === 'reset' && (
        <form noValidate onSubmit={reset.handleSubmit(changePassword)} className="mt-6 space-y-4">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            aria-invalid={!!reset.formState.errors.password}
            aria-describedby="new-password-help"
            {...reset.register('password')}
          />
          <p id="new-password-help" className="text-xs text-editorial-muted">
            Use 8–128 characters and a disposable demo password.
          </p>
          {reset.formState.errors.password && (
            <p role="alert" className="text-xs text-editorial-red">
              {reset.formState.errors.password.message}
            </p>
          )}
          <Label htmlFor="confirm-new-password">Confirm new password</Label>
          <Input
            id="confirm-new-password"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            aria-invalid={!!reset.formState.errors.confirmPassword}
            aria-describedby={
              reset.formState.errors.confirmPassword ? 'reset-confirm-error' : undefined
            }
            {...reset.register('confirmPassword')}
          />
          {reset.formState.errors.confirmPassword && (
            <p id="reset-confirm-error" role="alert" className="text-xs text-editorial-red">
              {reset.formState.errors.confirmPassword.message}
            </p>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />{' '}
            Show passwords
          </label>
          {reset.formState.errors.root && (
            <p role="alert" className="text-sm text-editorial-red">
              {reset.formState.errors.root.message}
            </p>
          )}
          <Button
            type="submit"
            disabled={reset.formState.isSubmitting}
            className="h-11 w-full rounded-full bg-editorial-red text-white hover:bg-red-800"
          >
            Reset password
          </Button>
          <button type="button" onClick={restart} className="text-sm text-editorial-red underline">
            Restart recovery
          </button>
        </form>
      )}
      {step === 'done' && (
        <div className="mt-6 space-y-4">
          <p role="status" className="rounded-xl bg-editorial-blush p-4 text-sm">
            If a locally registered patient account matched, its demo password has been updated.
          </p>
          <Button
            onClick={() => router.replace('/login')}
            className="w-full bg-editorial-red text-white hover:bg-red-800"
          >
            Return to sign in
          </Button>
        </div>
      )}
      {step !== 'done' && (
        <Link
          href="/login"
          className="mt-6 inline-block text-sm font-semibold text-editorial-red underline"
        >
          Back to sign in
        </Link>
      )}
    </section>
  );
}
