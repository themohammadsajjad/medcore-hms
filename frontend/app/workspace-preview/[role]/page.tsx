import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import type { Role } from '@medcore/types';
import { Brand } from '@/components/shared/brand';
import { ROLES } from '@/constants/roles';
import { roleDescriptions } from '@/components/modules/landing/landing-data';
import { WorkspaceSummary } from '@/components/modules/landing/workspace-summary';

export function generateStaticParams() {
  return Object.keys(ROLES).map((role) => ({ role }));
}

export default async function WorkspacePreviewPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  if (!Object.prototype.hasOwnProperty.call(ROLES, role)) notFound();
  const selected = role as Role;
  return (
    <div className="min-h-screen bg-editorial-paper text-editorial-ink">
      <header className="border-b border-editorial-line bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <Brand />
          <Link
            href="/#workspaces"
            className="inline-flex items-center gap-2 text-sm font-medium text-editorial-red hover:underline"
          >
            <ArrowLeft className="size-4" /> Back to workspaces
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
        <p className="text-xs font-semibold tracking-widest text-editorial-red uppercase">
          Public dashboard preview
        </p>
        <h1 className="mt-4 font-editorial text-4xl tracking-tight sm:text-6xl">
          {ROLES[selected]} dashboard preview
        </h1>
        <p className="mt-4 max-w-2xl leading-7 text-editorial-muted">
          {roleDescriptions[selected]}
        </p>
        <div className="mt-8 rounded-2xl border border-editorial-line bg-white p-5 sm:p-8">
          <h2 className="font-editorial text-2xl">Your planned workspace</h2>
          <WorkspaceSummary role={selected} showLink={false} />
          <Link
            href={`/login?role=${selected}`}
            className="mt-6 inline-flex items-center rounded-full bg-editorial-red px-6 py-3 text-sm font-semibold text-white hover:bg-red-800"
          >
            Sign in to {ROLES[selected]} workspace
          </Link>

          <p className="mt-6 border-t border-editorial-line pt-4 text-sm leading-6 text-editorial-muted">
            This is a public preview of planned capabilities. It contains no patient records or
            authenticated functionality. Access to the actual dashboard will require sign-in and
            role authorization.
          </p>
        </div>
      </main>
    </div>
  );
}
