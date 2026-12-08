import { z } from 'zod';
import type { User } from '@medcore/types';
import { createAdminData } from '@/lib/admin-demo';
import { changeAppointmentStatus } from '@/lib/appointment-demo';
import { workflowNotifications } from '@/lib/workspace-insights';
import { apiRequest } from '@/services/api-client';
import { scopedNotification, subscribeToNotifications } from '@/services/notification-stream';

const user: User = {
  id: 'demo-patient',
  name: 'Fictional patient',
  email: 'patient@medcore.example',
  role: 'PATIENT',
  hospitalId: 'demo-hospital-01',
};
const event = {
  recipientId: user.id,
  hospitalId: user.hospitalId,
  id: 'event-1',
  title: 'Demo update',
  message: 'Fictional event',
  createdAt: '2026-12-07T09:00:00Z',
};

test('valid socket events map to scoped notification records', () => {
  expect(scopedNotification(event, user)).toEqual({
    id: event.id,
    title: event.title,
    message: event.message,
    createdAt: event.createdAt,
    read: false,
  });
});
test('socket events for other recipients, tenants or malformed dates are rejected', () => {
  expect(scopedNotification({ ...event, hospitalId: 'demo-hospital-02' }, user)).toBeNull();
  expect(scopedNotification({ ...event, recipientId: 'other' }, user)).toBeNull();
  expect(scopedNotification({ ...event, createdAt: 'invalid' }, user)).toBeNull();
});
test('live subscription cannot start in demo mode', () => {
  const previous = process.env.NEXT_PUBLIC_APP_MODE;
  process.env.NEXT_PUBLIC_APP_MODE = 'demo';
  try {
    expect(() =>
      subscribeToNotifications({
        url: 'https://example.test',
        eventName: 'pending-contract',
        user,
        onNotification: jest.fn(),
        onStatus: jest.fn(),
      }),
    ).toThrow('disabled in demo mode');
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_APP_MODE;
    else process.env.NEXT_PUBLIC_APP_MODE = previous;
  }
});
test('confirmed notification uses the persisted status transition timestamp', () => {
  const today = '2026-12-07';
  const data = createAdminData(today);
  data.appointments = [
    { ...data.appointments[0], status: 'PENDING', date: today, startTime: '12:00' },
  ];
  const at = '2026-12-07T08:00:00Z';
  const reception: User = { ...user, id: 'reception', role: 'RECEPTIONIST' };
  const next = changeAppointmentStatus(data, reception, data.appointments[0].id, 'CONFIRMED', at);
  expect(next.appointments[0].statusUpdatedAt).toBe(at);
  expect(
    workflowNotifications(next, user, new Date(today + 'T10:30:00')).find(
      (n) => n.title === 'Appointment confirmed',
    )?.createdAt,
  ).toBe(at);
});

describe('network failure and cancellation', () => {
  const original = process.env.NEXT_PUBLIC_API_BASE_URL;
  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://example.test/api';
  });
  afterEach(() => {
    jest.restoreAllMocks();
    if (original === undefined) delete process.env.NEXT_PUBLIC_API_BASE_URL;
    else process.env.NEXT_PUBLIC_API_BASE_URL = original;
  });
  test('network errors expose a retryable connection message', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network failed'));
    await expect(apiRequest('/notifications/me', z.unknown())).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      status: 0,
    });
  });
  test('aborted requests retain the original cancellation', async () => {
    const error = new Error('Cancelled');
    error.name = 'AbortError';
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(error);
    await expect(apiRequest('/notifications/me', z.unknown())).rejects.toBe(error);
  });
});
