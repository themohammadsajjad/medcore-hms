import { sanitizeMonitoringEvent } from '@/lib/monitoring';

describe('sanitizeMonitoringEvent', () => {
  it('removes sensitive event fields', () => {
    const event = {
      event_id: 'demo-event',
      message: 'MEDCORE_UI_RENDER_FAILED',
      user: { email: 'patient@example.test' },
      request: { data: 'private medical information' },
      extra: { token: 'demo-token' },
    };

    const result = sanitizeMonitoringEvent(event);

    expect(result?.message).toBe('MEDCORE_UI_RENDER_FAILED');
    expect(result).not.toHaveProperty('user');
    expect(result).not.toHaveProperty('request');
    expect(result).not.toHaveProperty('extra');
  });

  it('rejects unapproved error messages', () => {
    expect(
      sanitizeMonitoringEvent({
        message: 'Private patient information',
      }),
    ).toBeNull();
  });

  it('rejects events without an approved message', () => {
    expect(sanitizeMonitoringEvent({})).toBeNull();
  });
});
