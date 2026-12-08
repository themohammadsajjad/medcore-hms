import { z } from 'zod';
import type { User } from '@medcore/types';
import { apiRequest } from '@/services/api-client';
import { createAdminData } from '@/lib/admin-demo';
import {
  availableSlots,
  bookAppointment,
  saveAvailability,
  weeklyAvailability,
  allowedTransitions,
} from '@/lib/appointment-demo';

const schema = z.object({ id: z.string() });
describe('API boundary regressions', () => {
  const original = process.env.NEXT_PUBLIC_API_BASE_URL;
  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://example.test/api/';
  });
  afterEach(() => {
    jest.restoreAllMocks();
    if (original === undefined) delete process.env.NEXT_PUBLIC_API_BASE_URL;
    else process.env.NEXT_PUBLIC_API_BASE_URL = original;
  });
  test('rejects protocol-relative paths before fetching', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch');
    await expect(apiRequest('//other.example', schema)).rejects.toMatchObject({
      code: 'INVALID_PATH',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  test('sends JSON, CSRF header and cookies without duplicating the base slash', async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ success: true, data: { id: 'demo' } })));
    const body = JSON.stringify({ name: 'Fictional patient' });
    await apiRequest('/patients', schema, { method: 'POST', body, csrfToken: 'demo-csrf' });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://example.test/api/patients');
    expect(options).toMatchObject({
      method: 'POST',
      body,
      credentials: 'include',
      cache: 'no-store',
    });
    const headers = new Headers(options?.headers);
    expect(headers.get('Accept')).toBe('application/json');
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('X-CSRF-Token')).toBe('demo-csrf');
  });
  test('preserves caller-specified content type', async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ success: true, data: { id: 'demo' } })));
    await apiRequest('/patients', schema, {
      method: 'POST',
      body: 'demo',
      headers: { 'Content-Type': 'text/plain' },
    });
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get('Content-Type')).toBe('text/plain');
  });
  test('handles non-JSON HTTP failures', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('Unavailable', { status: 503 }));
    await expect(apiRequest('/patients', schema)).rejects.toMatchObject({
      code: 'REQUEST_FAILED',
      status: 503,
    });
  });
  test('rejects malformed success payloads', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('not JSON', { status: 200 }));
    await expect(apiRequest('/patients', schema)).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });
  test('rejects invalid pagination metadata', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: { id: 'demo' },
          meta: { page: 0, limit: 10, total: 20, totalPages: 2 },
        }),
      ),
    );
    await expect(apiRequest('/patients', schema)).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });
});

const today = '2026-12-07';
const data = createAdminData(today);
const patient: User = {
  id: 'demo-patient',
  name: 'Fictional patient',
  email: 'patient@medcore.example',
  role: 'PATIENT',
  hospitalId: 'demo-hospital-01',
};
const doctor: User = { ...patient, id: 'demo-doctor', role: 'DOCTOR' };
const reception: User = { ...patient, id: 'demo-receptionist', role: 'RECEPTIONIST' };
const booking = {
  doctorId: doctor.id,
  patientId: patient.id,
  date: '2026-12-08',
  startTime: '09:00',
  type: 'ROUTINE',
};

describe('appointment boundary regressions', () => {
  test('unknown doctor has no weekly availability', () => {
    expect(weeklyAvailability(data, 'missing')).toEqual([]);
  });
  test('rejects availability edits by patients and unknown doctors', () => {
    const hours = {
      weekday: 2,
      enabled: true,
      startTime: '09:00',
      endTime: '10:00',
      durationMinutes: 30,
    };
    expect(() => saveAvailability(data, patient, hours)).toThrow('Access denied');
    expect(() => saveAvailability(data, { ...doctor, id: 'missing' }, hours)).toThrow(
      'Access denied',
    );
  });
  test('rejects a schedule shorter than one slot', () => {
    expect(() =>
      saveAvailability(data, doctor, {
        weekday: 2,
        enabled: true,
        startTime: '09:00',
        endTime: '09:10',
        durationMinutes: 30,
      }),
    ).toThrow('at least one complete slot');
  });
  test('rejects invalid dates, cross-tenant patients and unauthorized slot lookup', () => {
    expect(availableSlots(data, reception, doctor.id, patient.id, '2026-02-30')).toEqual([]);
    expect(availableSlots(data, reception, doctor.id, patient.id, '2026-99-99')).toEqual([]);
    expect(availableSlots(data, reception, doctor.id, 'demo-patient-16', booking.date)).toEqual([]);
    expect(availableSlots(data, patient, doctor.id, 'demo-patient-2', booking.date)).toEqual([]);
    expect(availableSlots(data, doctor, doctor.id, patient.id, booking.date)).toEqual([]);
    expect(
      availableSlots(data, { ...patient, hospitalId: null }, doctor.id, patient.id, booking.date),
    ).toEqual([]);
  });
  test('rejects unauthorized and invalid patient bookings', () => {
    expect(() => bookAppointment(data, doctor, booking, 'x', today)).toThrow('Access denied');
    expect(() =>
      bookAppointment(data, reception, { ...booking, patientId: 'demo-patient-16' }, 'x', today),
    ).toThrow('Access denied');
    expect(() =>
      bookAppointment(data, reception, { ...booking, patientId: 'missing' }, 'x', today),
    ).toThrow('Invalid patient');
  });
  test('new fictional patient joins directory on own booking', () => {
    const newcomer: User = { ...patient, id: 'demo-registered-test', email: 'new@medcore.example' };
    const next = bookAppointment(
      data,
      newcomer,
      { ...booking, patientId: newcomer.id },
      'new-visit',
      today,
    );
    expect(next.patients.find((p) => p.id === newcomer.id)).toMatchObject({
      hospitalId: newcomer.hospitalId,
      email: newcomer.email,
    });
    expect(next.appointments.at(-1)).toMatchObject({ patientId: newcomer.id, status: 'PENDING' });
  });
  test('receptionist and doctor cannot reopen completed visits', () => {
    const visit = data.appointments[0];
    expect(allowedTransitions(reception, visit)).toEqual([]);
    expect(allowedTransitions(doctor, visit)).toEqual([]);
    expect(allowedTransitions(patient, visit)).toEqual([]);
    expect(allowedTransitions(reception, { ...visit, status: 'CONFIRMED' })).toEqual([
      'CANCELLED',
      'NO_SHOW',
    ]);
    expect(allowedTransitions(doctor, { ...visit, status: 'PENDING' })).toEqual([
      'CONFIRMED',
      'CANCELLED',
    ]);
  });
  test('elapsed partial-minute slot and past-day lookup are rejected', () => {
    const now = new Date(2026, 11, 8, 9, 0, 1);
    expect(
      availableSlots(data, patient, doctor.id, patient.id, booking.date, false, now),
    ).not.toContain('09:00');
    expect(availableSlots(data, patient, doctor.id, patient.id, today, false, now)).toEqual([]);
  });
});
