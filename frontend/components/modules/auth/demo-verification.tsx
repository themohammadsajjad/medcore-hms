'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  checkDemoOtp,
  issueDemoOtp,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_DELAY,
  type DemoOtp,
} from '@/lib/demo-otp';

export function DemoVerification({
  initialChallenge,
  onVerified,
  onCancel,
}: {
  initialChallenge: DemoOtp;
  onVerified: () => void;
  onCancel: () => void;
}) {
  const [challenge, setChallenge] = useState(initialChallenge);
  const [now, setNow] = useState(initialChallenge.resendAt - OTP_RESEND_DELAY);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const expired = now >= challenge.expiresAt;
  const locked = challenge.attempts >= OTP_MAX_ATTEMPTS;
  function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = checkDemoOtp(challenge, code);
    if (result === 'verified') {
      onVerified();
    } else if (result === 'incorrect') {
      setChallenge({ ...challenge, attempts: challenge.attempts + 1 });
      setMessage('Incorrect verification code.');
    } else {
      setNow(Date.now());
      setMessage(result === 'expired' ? 'Code expired.' : 'Attempt limit reached.');
    }
  }
  function resend() {
    const time = Date.now();
    if (time < challenge.resendAt) return;
    setChallenge(issueDemoOtp(time, challenge.code));
    setNow(time);
    setCode('');
    setMessage('');
  }
  return (
    <form onSubmit={verify} className="mt-6 space-y-4">
      <ShieldCheck aria-hidden="true" className="size-8 text-editorial-red" />
      <div className="rounded-xl bg-editorial-blush p-4">
        <p className="text-xs font-semibold">Simulated verification code (not delivered)</p>
        <p data-testid="verification-demo-otp" className="mt-2 font-mono text-2xl tracking-widest">
          {challenge.code}
        </p>
        <p className="mt-2 text-xs">
          Expires in {Math.max(0, Math.ceil((challenge.expiresAt - now) / 1000))}s
        </p>
      </div>
      <Label htmlFor="verification-code">Verification code</Label>
      <Input
        id="verification-code"
        value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
      />
      {(expired || locked || message) && (
        <p role="alert" className="text-sm text-editorial-red">
          {expired
            ? 'Code expired. Request a new code.'
            : locked
              ? 'Attempt limit reached. Request a new code.'
              : message}
        </p>
      )}
      <Button
        type="submit"
        disabled={code.length !== 6 || expired || locked}
        className="h-11 w-full rounded-full bg-editorial-red text-white hover:bg-red-800"
      >
        Verify code
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={now < challenge.resendAt}
        onClick={resend}
        className="w-full"
      >
        {now < challenge.resendAt
          ? `Resend in ${Math.ceil((challenge.resendAt - now) / 1000)}s`
          : 'Resend code'}
      </Button>
      <button type="button" onClick={onCancel} className="text-sm text-editorial-red underline">
        Cancel verification
      </button>
    </form>
  );
}
