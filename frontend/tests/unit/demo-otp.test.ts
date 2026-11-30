import { checkDemoOtp, OTP_LIFETIME, OTP_MAX_ATTEMPTS } from '../../lib/demo-otp';

const challenge = { code: '123456', expiresAt: OTP_LIFETIME, resendAt: 30000, attempts: 0 };

test('accepts a matching unexpired code', () => {
  expect(checkDemoOtp(challenge, '123456', 1000)).toBe('verified');
});
test('rejects an incorrect code', () => {
  expect(checkDemoOtp(challenge, '654321', 1000)).toBe('incorrect');
});
test('rejects a matching code after expiry', () => {
  expect(checkDemoOtp(challenge, '123456', OTP_LIFETIME)).toBe('expired');
});
test('rejects verification after the attempt limit', () => {
  expect(checkDemoOtp({ ...challenge, attempts: OTP_MAX_ATTEMPTS }, '123456', 1000)).toBe('locked');
});
