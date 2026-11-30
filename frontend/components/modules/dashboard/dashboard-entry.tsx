'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import type { Role } from '@medcore/types';

import { ROLES, ROLE_HOME } from '@/constants/roles';
import { useAuthStore } from '@/store/auth-store';
import { canAccessSection, isWorkspaceSection } from '@/lib/permissions';
import { DashboardShell } from './dashboard-shell';

export function DashboardEntry({ role, section = 'overview' }: { role: Role; section?: string }) {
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

  if (user.role !== role || !canAccessSection(user.role, section)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-editorial-paper p-5">
        <section className="max-w-md rounded-2xl border bg-white p-8 text-center">
          <ShieldAlert className="mx-auto size-10 text-editorial-red" />

          <h1 className="mt-5 text-2xl font-semibold">Access denied</h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            Your demo account does not have access to this {ROLES[role]} workspace section.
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

  function logout() {
    signingOut.current = true;
    clearSession();
    router.replace('/login');
  }

  if (!isWorkspaceSection(section)) return null;
  return <DashboardShell key={user.id} user={user} section={section} onLogout={logout} />;
}
