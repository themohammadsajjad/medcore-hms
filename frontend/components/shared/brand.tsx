import Link from 'next/link';

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="MedCore home"
      className="inline-flex items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <svg viewBox="0 0 44 44" aria-hidden="true" className="size-9 shrink-0" fill="none">
        <path
          d="M22 5C13 5 6 12 6 21s7 16 16 16 16-7 16-16S31 5 22 5Z"
          stroke={light ? '#fff' : '#b91e2c'}
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        <path
          d="M8 22h8l4-10 5 19 4-9h7"
          stroke={light ? '#fff' : '#b91e2c'}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-editorial text-[1.8rem] leading-none tracking-[-0.045em] ${light ? 'text-white' : 'text-editorial-ink'}`}
      >
        MedCore<span className={light ? 'text-red-200' : 'text-editorial-red'}>.</span>
      </span>
    </Link>
  );
}
