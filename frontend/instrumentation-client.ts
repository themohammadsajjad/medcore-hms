import * as Sentry from '@sentry/nextjs';
import { sanitizeMonitoringEvent } from '@/lib/monitoring';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: Boolean(dsn) && process.env.NEXT_PUBLIC_APP_MODE === 'demo',
  sendDefaultPii: false,
  defaultIntegrations: false,
  tracesSampleRate: 0,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,
  beforeSend: sanitizeMonitoringEvent,
});
