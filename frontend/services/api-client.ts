import { z } from 'zod';

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const errorSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

const paginationSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

interface ApiOptions extends RequestInit {
  csrfToken?: string;
}

export async function apiRequest<T>(
  path: `/${string}`,
  schema: z.ZodType<T>,
  options: ApiOptions = {},
) {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

  if (!baseUrl) {
    throw new ApiError('API_NOT_CONFIGURED', 0, 'The API connection has not been configured.');
  }

  if (path.startsWith('//')) {
    throw new ApiError('INVALID_PATH', 0, 'Invalid API path.');
  }

  const { csrfToken, ...requestOptions } = options;
  const headers = new Headers(requestOptions.headers);

  headers.set('Accept', 'application/json');

  if (typeof requestOptions.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (csrfToken) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      ...requestOptions,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });
  } catch (error) {
    if (requestOptions.signal?.aborted || (error instanceof Error && error.name === 'AbortError'))
      throw error;
    throw new ApiError(
      'NETWORK_ERROR',
      0,
      'Unable to connect. Check your connection and try again.',
    );
  }

  const payload: unknown = await response.json().catch(() => null);
  const apiError = errorSchema.safeParse(payload);

  if (apiError.success) {
    throw new ApiError(apiError.data.error.code, response.status, apiError.data.error.message);
  }

  if (!response.ok) {
    throw new ApiError('REQUEST_FAILED', response.status, 'The request could not be completed.');
  }

  const result = z
    .object({
      success: z.literal(true),
      data: schema,
      message: z.string().optional(),
      meta: paginationSchema.optional(),
    })
    .safeParse(payload);

  if (!result.success) {
    throw new ApiError(
      'INVALID_RESPONSE',
      response.status,
      'The server returned an unexpected response.',
    );
  }

  return result.data;
}
