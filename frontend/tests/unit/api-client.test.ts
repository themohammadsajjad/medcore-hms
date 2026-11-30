import { z } from 'zod';
import { apiRequest } from '@/services/api-client';

describe('apiRequest', () => {
  const originalUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://example.test/api';
  });

  afterEach(() => {
    jest.restoreAllMocks();

    if (originalUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = originalUrl;
    }
  });

  it('returns validated API data', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: { id: 'demo-1' },
        }),
        { status: 200 },
      ),
    );

    const result = await apiRequest('/users/me', z.object({ id: z.string() }));

    expect(result.data.id).toBe('demo-1');
  });

  it('handles unavailable appointment slots', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          error: {
            code: 'SLOT_UNAVAILABLE',
            message: 'This slot is unavailable.',
          },
        }),
        { status: 409 },
      ),
    );

    await expect(apiRequest('/appointments', z.unknown())).rejects.toMatchObject({
      code: 'SLOT_UNAVAILABLE',
      status: 409,
    });
  });

  it('rejects invalid response data', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: { id: 123 },
        }),
        { status: 200 },
      ),
    );

    await expect(apiRequest('/users/me', z.object({ id: z.string() }))).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('rejects requests when the API URL is missing', async () => {
    delete process.env.NEXT_PUBLIC_API_BASE_URL;

    await expect(apiRequest('/users/me', z.unknown())).rejects.toMatchObject({
      code: 'API_NOT_CONFIGURED',
    });
  });
});
