import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { Role } from '@medcore/types';
import { ROLES } from '@/constants/roles';
import { workspaceDetails } from './workspace-details';

export function WorkspaceSummary({ role, showLink = true }: { role: Role; showLink?: boolean }) {
  const { tasks, benefit } = workspaceDetails[role];
  return (
    <div className="mt-6">
      <p className="text-[10px] font-semibold tracking-[0.17em] text-editorial-red uppercase">
        What you can do
      </p>
      <div className="mt-2 divide-y divide-editorial-line border-y border-editorial-line">
        {tasks.map((task, index) => (
          <div key={task.title} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 py-3.5">
            <span className="pt-0.5 font-mono text-xs text-editorial-red">0{index + 1}</span>
            <div>
              <p className="text-sm font-semibold text-editorial-ink">{task.title}</p>
              <p className="mt-1 text-xs leading-5 text-editorial-muted">{task.detail}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl bg-editorial-blush p-4">
        <p className="text-[10px] font-semibold tracking-[0.17em] text-editorial-red uppercase">
          How it helps
        </p>
        <p className="mt-2 text-sm leading-6 text-editorial-ink">{benefit}</p>
      </div>
      {showLink && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-xs text-[11px] leading-5 text-editorial-muted">
            Public dashboard preview. Sign-in and live access are not available yet.
          </p>
          <Link
            href={`/workspace-preview/${role}`}
            aria-label={`Enter ${ROLES[role]} dashboard preview`}
            className="inline-flex items-center gap-2 rounded-full border border-editorial-red px-4 py-2.5 text-xs font-semibold text-editorial-red transition-colors hover:bg-editorial-red hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-editorial-red"
          >
            Enter dashboard <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
