'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ reset }: { reset: () => void }) {
  useEffect(() => {
    Sentry.captureMessage('MEDCORE_UI_RENDER_FAILED', 'error');
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="mb-3 text-sm font-semibold text-teal-700">MedCore HMS</p>

        <h1 className="text-2xl font-semibold text-slate-900">Something went wrong</h1>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          This page could not load. Please try again.
        </p>

        <Button className="mt-6 bg-teal-700 text-white hover:bg-teal-800" onClick={reset}>
          Try again
        </Button>
      </section>
    </main>
  );
}
