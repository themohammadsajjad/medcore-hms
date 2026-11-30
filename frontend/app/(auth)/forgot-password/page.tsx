import type { Metadata } from 'next';
import { Brand } from '@/components/shared/brand';
import { RecoveryForm } from '@/components/modules/auth/recovery-form';

export const metadata: Metadata = { title: 'Password recovery | MedCore HMS' };
export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-editorial-paper text-editorial-ink">
      <header className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
        <Brand />
      </header>
      <main className="mx-auto grid max-w-6xl items-start gap-8 px-4 pb-10 lg:grid-cols-2">
        <aside className="relative hidden min-h-[560px] overflow-hidden rounded-[2rem] bg-[#780e19] p-12 text-white lg:flex lg:flex-col lg:justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[url('/medcore/blood-cells.webp')] bg-cover bg-center opacity-20"
          />
          <div className="relative">
            <p className="text-xs tracking-widest uppercase">Your workspace</p>
            <h2 className="mt-8 font-editorial text-6xl leading-none">
              Get back <span className="block text-rose-200 italic">to connected care.</span>
            </h2>
            <p className="mt-8 text-sm leading-7 text-white/90">
              Recover access to your fictional patient account.
            </p>
          </div>
        </aside>
        <div className="flex min-w-0 justify-center">
          <RecoveryForm />
        </div>
      </main>
    </div>
  );
}
