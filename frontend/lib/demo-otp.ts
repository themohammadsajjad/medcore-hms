export const OTP_LIFETIME = 5 * 60 * 1000;
export const OTP_RESEND_DELAY = 30 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export interface DemoOtp {
  code: string;
  expiresAt: number;
  resendAt: number;
  attempts: number;
}

export function issueDemoOtp(now = Date.now(), previousCode?: string): DemoOtp {
  const random = new Uint32Array(1);
  let code: string;
  do {
    crypto.getRandomValues(random);
    code = String(100000 + (random[0] % 900000));
  } while (code === previousCode);
  return { code, expiresAt: now + OTP_LIFETIME, resendAt: now + OTP_RESEND_DELAY, attempts: 0 };
}

export function checkDemoOtp(challenge: DemoOtp, code: string, now = Date.now()) {
  if (now >= challenge.expiresAt) return 'expired';
  if (challenge.attempts >= OTP_MAX_ATTEMPTS) return 'locked';
  return challenge.code === code ? 'verified' : 'incorrect';
}
