import Link from 'next/link';
import type { Metadata } from 'next';
import type { Role } from '@medcore/types';
import { ArrowLeft } from 'lucide-react';

import { Brand } from '@/components/shared/brand';
import { LoginForm } from '@/components/modules/auth/login-form';
import { ROLES } from '@/constants/roles';

export const metadata: Metadata = {
  title: 'Sign in | MedCore HMS',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; registered?: string }>;
}) {
  const { role, registered } = await searchParams;

  const initialRole =
    role && Object.prototype.hasOwnProperty.call(ROLES, role) ? (role as Role) : undefined;

  return (
    <div className="min-h-screen bg-editorial-paper text-editorial-ink">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-6">
        <Brand />
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-editorial-muted hover:underline"
        >
          <ArrowLeft className="size-4" /> Back to platform
        </Link>
      </header>

      <main className="mx-auto grid max-w-7xl gap-8 px-5 pb-8 lg:grid-cols-2">
        <section className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden rounded-[2rem] bg-[#780e19] p-12 text-white lg:flex">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[url('/medcore/blood-cells.webp')] bg-cover bg-center opacity-25"
          />

          <div className="relative">
            <p className="text-xs tracking-[0.2em] text-white/80 uppercase">
              The pulse of connected care
            </p>

            <h2 className="mt-20 font-editorial text-6xl leading-none tracking-tight">
              Care begins
              <span className="mt-3 block text-rose-200 italic">with connection.</span>
            </h2>
          </div>

          <div className="relative">
            <svg viewBox="0 0 400 100" className="mb-10 w-full" aria-hidden="true">
              <path
                d="M0 55H65L78 45L90 55H112L120 65L130 8L142 90L156 55H210L225 35L240 55H280L290 65L300 8L312 90L326 55H400"
                fill="none"
                stroke="#fecdd3"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>

            <p className="max-w-sm text-sm leading-7 text-white/85">
              Your role. Your workspace. One connected hospital platform.
            </p>
          </div>
        </section>

        <section className="flex items-center justify-center px-2 py-10 lg:p-12">
          <div className="w-full max-w-md">
            {registered === '1' && (
              <p
                role="status"
                className="mb-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900"
              >
                Demo registration complete. Sign in using your new fictional credentials.
              </p>
            )}
            <LoginForm initialRole={initialRole} />
          </div>
        </section>
      </main>
    </div>
  );
}
