'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, LogOut, ShieldAlert } from 'lucide-react';
import type { Role } from '@medcore/types';

import { Brand } from '@/components/shared/brand';
import { Button } from '@/components/ui/button';
import { ROLES, ROLE_HOME } from '@/constants/roles';
import { useAuthStore } from '@/store/auth-store';
import { workspaceDetails } from '@/components/modules/landing/workspace-details';

export function DashboardEntry({ role }: { role: Role }) {
  const router = useRouter();
  const signingOut = useRef(false);
  const { user, ready, clearSession } = useAuthStore();

  useEffect(() => {
    if (ready && !user && !signingOut.current) {
      router.replace(`/login?role=${role}`);
    }
  }, [ready, user, role, router]);

  if (!ready || !user) {
    return (
      <main
        role="status"
        className="flex min-h-screen items-center justify-center bg-editorial-paper"
      >
        Checking demo session...
      </main>
    );
  }

  if (user.role !== role) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-editorial-paper p-5">
        <section className="max-w-md rounded-2xl border bg-white p-8 text-center">
          <ShieldAlert className="mx-auto size-10 text-editorial-red" />

          <h1 className="mt-5 text-2xl font-semibold">Access denied</h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            Your demo account does not have access to the {ROLES[role]} workspace.
          </p>

          <Link
            href={ROLE_HOME[user.role]}
            className="mt-6 inline-flex rounded-lg bg-editorial-red px-5 py-3 text-sm text-white"
          >
            Return to your dashboard
          </Link>
        </section>
      </main>
    );
  }

  const { tasks, benefit } = workspaceDetails[role];

  function logout() {
    signingOut.current = true;
    clearSession();
    router.replace('/login');
  }

  return (
    <div className="min-h-screen bg-clinical-ice text-clinical-ocean">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <Brand />

          <div className="flex items-center gap-4">
            <span className="hidden text-sm font-medium sm:inline">{user.name}</span>

            <Button variant="outline" onClick={logout}>
              <LogOut className="size-4" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Demo workspace — fictional data only. Live hospital services are not connected.
        </div>

        <div className="mt-8">
          <p className="text-sm text-editorial-red">MedCore workspace</p>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{ROLES[role]} dashboard</h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">{benefit}</p>
        </div>

        <section aria-label="Planned capabilities" className="mt-8 grid gap-4 md:grid-cols-3">
          {tasks.map((task) => (
            <article key={task.title} className="rounded-2xl border bg-white p-6">
              <span className="text-xs font-medium text-editorial-red">Planned capability</span>

              <h2 className="mt-4 text-lg font-semibold">{task.title}</h2>

              <p className="mt-3 text-sm leading-6 text-slate-600">{task.detail}</p>
            </article>
          ))}
        </section>

        <Link
          href="/#workspaces"
          className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-editorial-red"
        >
          Explore other workspace previews <ArrowUpRight className="size-4" />
        </Link>
      </main>
    </div>
  );
}
