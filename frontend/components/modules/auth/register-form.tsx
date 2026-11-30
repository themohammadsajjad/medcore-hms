'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, MailCheck, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEMO_ENABLED } from '@/constants/demo-users';
import { registrationSchema, type RegistrationValues } from '@/lib/auth-validation';
import { checkDemoOtp, issueDemoOtp, OTP_MAX_ATTEMPTS, type DemoOtp } from '@/lib/demo-otp';
import { prepareDemoPatient, saveDemoPatient, type DemoPatient } from '@/services/demo-patients';

const fields = [
  {
    key: 'name',
    label: 'Full name',
    type: 'text',
    autoComplete: 'off',
    placeholder: 'Demo Patient',
  },
  {
    key: 'email',
    label: 'Email address',
    type: 'email',
    autoComplete: 'off',
    placeholder: 'new.patient@medcore.example',
  },
  {
    key: 'phone',
    label: 'Phone number',
    type: 'tel',
    autoComplete: 'off',
    placeholder: '0000000000',
  },
  {
    key: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
    placeholder: 'Demo password',
  },
  {
    key: 'confirmPassword',
    label: 'Confirm password',
    type: 'password',
    autoComplete: 'new-password',
    placeholder: 'Repeat password',
  },
] as const;

export function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState<'details' | 'email' | 'phone'>('details');
  const [pending, setPending] = useState<DemoPatient | null>(null);
  const [challenge, setChallenge] = useState<DemoOtp | null>(null);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(0);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (!challenge) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [challenge]);

  function startChallenge(previousCode?: string) {
    const time = Date.now();
    setChallenge(issueDemoOtp(time, previousCode));
    setNow(time);
    setCode('');
    setMessage('');
  }

  async function createAccount(values: RegistrationValues) {
    try {
      const patient = await prepareDemoPatient(values);
      setPending(patient);
      reset();
      startChallenge();
      setStep('email');
    } catch (error) {
      setError('root', {
        message: error instanceof Error ? error.message : 'Unable to prepare demo account.',
      });
    }
  }

  function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challenge || !pending) return;
    const result = checkDemoOtp(challenge, code);
    if (result !== 'verified') {
      if (result === 'incorrect') setChallenge({ ...challenge, attempts: challenge.attempts + 1 });
      setMessage(
        result === 'expired'
          ? 'Code expired. Request a new code.'
          : result === 'locked' || challenge.attempts + 1 >= OTP_MAX_ATTEMPTS
            ? 'Attempt limit reached. Request a new code.'
            : 'Incorrect verification code.',
      );
      return;
    }
    if (step === 'email') {
      startChallenge(challenge.code);
      setStep('phone');
      return;
    }
    try {
      saveDemoPatient(pending);
      setPending(null);
      setChallenge(null);
      router.replace('/login?role=PATIENT&registered=1');
    } catch {
      setMessage('Unable to save the demo account. Restart registration or check browser storage.');
    }
  }

  if (!DEMO_ENABLED) return <p role="status">Live registration is not configured.</p>;

  return (
    <section className="w-full max-w-lg rounded-3xl border border-editorial-line bg-white p-5 sm:p-9">
      <p className="text-xs font-semibold tracking-widest text-editorial-red uppercase">
        Patient access
      </p>
      <h1 className="mt-3 font-editorial text-4xl text-editorial-ink">
        {step === 'details'
          ? 'Create your account.'
          : step === 'email'
            ? 'Verify your email.'
            : 'Verify your phone.'}
      </h1>
      <ol aria-label="Registration steps" className="mt-6 grid grid-cols-3 gap-2 text-xs">
        {(['details', 'email', 'phone'] as const).map((item, index) => (
          <li
            key={item}
            aria-current={step === item ? 'step' : undefined}
            className={`rounded-lg border p-2 ${step === item ? 'border-editorial-red bg-editorial-blush font-semibold text-editorial-red' : 'text-editorial-muted'}`}
          >
            {index + 1}. {['Account', 'Email', 'Phone'][index]}
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm leading-6 text-editorial-muted">
        Demo only. Use fictional details and a disposable password. No email or SMS is sent.
        Accounts last only for this browser tab session.
      </p>
      {step === 'details' ? (
        <form noValidate onSubmit={handleSubmit(createAccount)} className="mt-6 space-y-4">
          {fields.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <Label htmlFor={`register-${field.key}`}>{field.label}</Label>
              <Input
                id={`register-${field.key}`}
                type={field.type}
                autoComplete={field.autoComplete}
                placeholder={field.placeholder}
                aria-invalid={!!errors[field.key]}
                aria-describedby={errors[field.key] ? `error-${field.key}` : undefined}
                {...register(field.key)}
              />
              {errors[field.key] && (
                <p id={`error-${field.key}`} role="alert" className="text-xs text-editorial-red">
                  {errors[field.key]?.message}
                </p>
              )}
            </div>
          ))}
          {errors.root && (
            <p role="alert" className="text-sm text-editorial-red">
              {errors.root.message}
            </p>
          )}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-11 w-full rounded-full bg-editorial-red text-white hover:bg-red-800"
          >
            {isSubmitting ? 'Preparing account…' : 'Continue to verification'}{' '}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </form>
      ) : (
        challenge && (
          <form onSubmit={verify} className="mt-6 space-y-4">
            {step === 'email' ? (
              <MailCheck aria-hidden="true" className="size-8 text-editorial-red" />
            ) : (
              <Smartphone aria-hidden="true" className="size-8 text-editorial-red" />
            )}
            <div className="rounded-xl bg-editorial-blush p-4 text-editorial-ink">
              <p className="text-xs font-semibold">Simulated {step} OTP (not delivered)</p>
              <p data-testid="demo-otp" className="mt-2 font-mono text-2xl tracking-widest">
                {challenge.code}
              </p>
              <p className="mt-2 text-xs">
                Expires in {Math.max(0, Math.ceil((challenge.expiresAt - now) / 1000))}s
              </p>
            </div>
            <Label htmlFor="otp">Verification code</Label>
            <Input
              id="otp"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
            />
            {now >= challenge.expiresAt ? (
              <p role="alert" className="text-sm text-editorial-red">
                Code expired. Request a new code.
              </p>
            ) : (
              message && (
                <p role="alert" className="text-sm text-editorial-red">
                  {message}
                </p>
              )
            )}
            <Button
              type="submit"
              disabled={
                code.length !== 6 ||
                now >= challenge.expiresAt ||
                challenge.attempts >= OTP_MAX_ATTEMPTS
              }
              className="h-11 w-full rounded-full bg-editorial-red text-white hover:bg-red-800"
            >
              {step === 'email' ? 'Verify email' : 'Verify phone and create account'}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={now < challenge.resendAt}
              onClick={() => startChallenge(challenge.code)}
              className="w-full"
            >
              {now < challenge.resendAt
                ? `Resend in ${Math.ceil((challenge.resendAt - now) / 1000)}s`
                : 'Resend code'}
            </Button>
            <button
              type="button"
              onClick={() => {
                setStep('details');
                setPending(null);
                setChallenge(null);
                setCode('');
                setMessage('');
              }}
              className="text-sm text-editorial-red underline"
            >
              Restart registration
            </button>
          </form>
        )
      )}
      <p className="mt-6 text-sm text-editorial-muted">
        Already registered?{' '}
        <Link href="/login" className="font-semibold text-editorial-red underline">
          Sign in
        </Link>
      </p>
    </section>
  );
}
