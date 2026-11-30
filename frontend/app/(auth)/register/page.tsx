import Link from 'next/link';
import type { Metadata } from 'next';
import { Brand } from '@/components/shared/brand';
import { RegisterForm } from '@/components/modules/auth/register-form';

export const metadata: Metadata = { title: 'Create patient account | MedCore HMS' };

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-editorial-paper text-editorial-ink">
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 sm:px-8">
        <Brand />
        <Link href="/login" className="text-sm font-medium text-editorial-red underline">
          Back to sign in
        </Link>
      </header>
      <main className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-10 lg:grid-cols-2">
        <aside className="relative hidden min-h-[600px] overflow-hidden rounded-[2rem] bg-[#780e19] p-12 text-white lg:flex lg:flex-col lg:justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[url('/medcore/blood-cells.webp')] bg-cover bg-center opacity-20"
          />
          <div className="relative">
            <p className="text-xs tracking-widest uppercase">Your care journey</p>
            <h2 className="mt-8 font-editorial text-6xl leading-none">
              Every journey <span className="block text-rose-200 italic">begins here.</span>
            </h2>
            <p className="mt-8 max-w-sm text-sm leading-7 text-white/90">
              Create your patient workspace and explore connected care with fictional demo data.
            </p>
          </div>
        </aside>
        <div className="flex min-w-0 justify-center">
          <RegisterForm />
        </div>
      </main>
    </div>
  );
}
