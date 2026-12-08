'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  ClipboardList,
  CreditCard,
  FlaskConical,
  HeartPulse,
  Menu,
  Pill,
  ShieldCheck,
  Users,
  X,
  Building2,
  BedDouble,
  BarChart3,
  Stethoscope,
  UserPlus,
  FileText,
  Package,
  Receipt,
  Wallet,
  Syringe,
  Network,
} from 'lucide-react';
import type { Role } from '@medcore/types';
import { Brand } from '@/components/shared/brand';
import { ROLES } from '@/constants/roles';
import { HospitalScene } from './hospital-scene';
import { WorkspaceSummary } from './workspace-summary';
import { modules, roleDescriptions } from './landing-data';

const nav = [
  { label: 'Platform', href: '#platform' },
  { label: 'Modules', href: '#modules' },
  { label: 'Care journey', href: '#journey' },
  { label: 'Workspaces', href: '#workspaces' },
];

const icons = [
  ShieldCheck,
  CalendarDays,
  ClipboardList,
  Pill,
  FlaskConical,
  HeartPulse,
  CreditCard,
  Bell,
];
// Decorative icons reflect the selected workspace, not navigation permissions.
const workspaceIcons: Record<Role, (typeof Activity)[]> = {
  SUPER_ADMIN: [Building2, CreditCard, BarChart3],
  HOSPITAL_ADMIN: [Users, BedDouble, BarChart3],
  DOCTOR: [CalendarDays, ClipboardList, Pill],
  NURSE: [HeartPulse, Syringe, ClipboardList],
  RECEPTIONIST: [UserPlus, CalendarDays, Receipt],
  LAB_TECHNICIAN: [FlaskConical, ClipboardList, FileText],
  PHARMACIST: [Pill, Package, Check],
  ACCOUNTANT: [BarChart3, FileText, Wallet],
  PATIENT: [CalendarDays, FileText, CreditCard],
};
const journeyIcons = [UserPlus, Stethoscope, Network, Check];
const journey = [
  { title: 'Register', text: 'The right patient information, from the very first visit.' },
  { title: 'Consult', text: 'Clinical records and treatment decisions, in one place.' },
  { title: 'Coordinate', text: 'Connect the laboratory, pharmacy and care teams.' },
  { title: 'Complete', text: 'Reports, billing and follow-up, closing the care journey.' },
];
const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-editorial-red';
const eyebrow = 'text-[10px] font-semibold tracking-[0.19em] uppercase sm:text-[11px]';
const heading =
  'font-editorial text-[clamp(2.4rem,4.4vw,4.8rem)] leading-[1.02] font-normal tracking-[-0.035em]';

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: reduced ? 0 : 0.45 }}
    >
      {children}
    </motion.div>
  );
}

function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [number, setNumber] = useState(value);
  useEffect(() => {
    if (!visible || reduced) return;
    const controls = animate(0, value, {
      duration: 0.7,
      onUpdate: (v) => setNumber(Math.round(v)),
    });
    return () => controls.stop();
  }, [visible, reduced, value]);
  return (
    <span ref={ref} aria-label={String(value)}>
      {String(reduced ? value : number).padStart(2, '0')}
    </span>
  );
}

function CareFilm() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.1, 1.16]);
  const y = useTransform(scrollYProgress, [0, 1], [-12, 12]);
  return (
    <section ref={ref} className="relative isolate overflow-hidden bg-[#65090e] text-white">
      <motion.div
        aria-hidden="true"
        style={{ scale: reduced ? 1 : scale, y: reduced ? 0 : y }}
        className="pointer-events-none absolute -inset-6"
      >
        <Image
          src="/medcore/blood-cells.webp"
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-[65%_center]"
        />
      </motion.div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-r from-[#400609]/95 via-[#53080c]/60 to-[#53080c]/10 sm:via-[#53080c]/35 sm:to-transparent"
      />
      <div className="relative mx-auto flex min-h-[340px] max-w-[1440px] items-center justify-between gap-5 px-6 py-12 sm:px-12 lg:min-h-[390px] lg:px-16">
        <Reveal className="max-w-xl">
          <p className={`${eyebrow} text-red-100`}>02 / The human connection</p>
          <h2 className="mt-4 font-editorial text-[clamp(2.7rem,4.8vw,5rem)] leading-[1.02] tracking-[-0.035em]">
            Care is not a<br className="hidden sm:block" /> collection of tasks.
          </h2>
          <p className="mt-5 max-w-sm text-sm leading-6 text-white sm:text-base">
            It is a connected journey. MedCore keeps care moving, from registration to follow-up.
          </p>
        </Reveal>
        <a
          href="#journey"
          aria-label="Explore the patient journey"
          className="hidden size-14 shrink-0 items-center justify-center rounded-full border border-white/80 bg-black/10 transition-colors hover:bg-black/35 focus-visible:outline-2 focus-visible:outline-white sm:flex"
        >
          <ArrowRight className="size-6" />
        </a>
      </div>
    </section>
  );
}

function DnaArtwork() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [-24, 24]);
  return (
    <div
      ref={ref}
      className="pointer-events-none relative h-52 overflow-hidden sm:h-64 lg:h-full lg:min-h-[440px]"
      aria-hidden="true"
    >
      <motion.div
        style={{ y: reduced ? 0 : y }}
        className="absolute inset-x-0 -inset-y-8 [mask-image:linear-gradient(to_bottom,transparent,black_8%,black_92%,transparent)]"
      >
        <Image
          src="/medcore/dna-helix.webp"
          alt=""
          fill
          sizes="(max-width: 1023px) 85vw, 28vw"
          className="object-contain"
        />
      </motion.div>
    </div>
  );
}

function PatientJourney() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 90%', 'end 65%'] });
  const progress = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section
      id="journey"
      ref={ref}
      className="scroll-mt-24 border-y border-editorial-line bg-white/60"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-14 sm:px-12 lg:px-16 lg:py-16">
        <Reveal className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className={`${eyebrow} text-editorial-red`}>04 / Patient journey</p>
            <h2 className="mt-4 font-editorial text-[clamp(2.3rem,3.6vw,4.25rem)] leading-[1.06] tracking-[-0.035em]">
              From the first visit
              <br />
              <span className="text-editorial-red italic">to the next chapter.</span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-editorial-muted">
            Four connected stages, from patient registration to follow-up care.
          </p>
        </Reveal>
        <div className="relative mt-12">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 hidden h-px bg-editorial-red/25 md:block"
          >
            <motion.div
              data-testid="journey-progress"
              style={{ scaleX: reduced ? 1 : progress }}
              className="h-full w-full origin-left bg-editorial-red"
            />
          </div>
          <ol
            aria-label="Patient care stages"
            className="grid gap-7 sm:grid-cols-2 md:grid-cols-4 md:gap-8"
          >
            {journey.map((step, index) => {
              const Icon = journeyIcons[index];
              return (
                <li
                  key={step.title}
                  className="relative border-t border-editorial-red/25 pt-6 md:border-t-0"
                >
                  <div
                    aria-hidden="true"
                    className="absolute -top-1.5 left-0 size-3 rounded-full bg-editorial-red"
                  />
                  <Reveal>
                    <div className="flex items-center gap-3 text-editorial-red">
                      <Icon aria-hidden="true" className="size-6" />
                      <span className="font-mono text-xs">0{index + 1}</span>
                    </div>
                    <h3 className="mt-4 font-editorial text-2xl tracking-tight sm:text-3xl">
                      {step.title}
                    </h3>
                    <p className="mt-3 max-w-xs text-sm leading-6 text-editorial-muted">
                      {step.text}
                    </p>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  const [menu, setMenu] = useState(false);
  const [activeSection, setActiveSection] = useState('#platform');

  useEffect(() => {
    let frame = 0;
    function updateSection() {
      const threshold = 110;
      let current = '#platform';
      for (const item of nav) {
        const element = document.getElementById(item.href.slice(1));
        if (element && element.getBoundingClientRect().top <= threshold) current = item.href;
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3) {
        current = '#workspaces';
      }
      setActiveSection(current);
    }
    function scheduleUpdate() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateSection);
    }
    updateSection();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);
  const [activeModule, setActiveModule] = useState(4);
  const [activeRole, setActiveRole] = useState<Role>('DOCTOR');
  const [roleReady, setRoleReady] = useState(false);

  useEffect(() => {
    setRoleReady(true);
  }, []);
  const reduced = useReducedMotion();
  const selected = modules[activeModule];
  const ModuleIcon = icons[activeModule];

  return (
    <div className="min-h-screen bg-editorial-paper text-editorial-ink selection:bg-red-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:p-4"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-editorial-line bg-editorial-paper/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-12 lg:px-16">
          <Brand />
          <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={activeSection === item.href ? 'location' : undefined}
                className={`border-b-2 py-2 text-sm transition-colors ${activeSection === item.href ? 'border-editorial-red text-editorial-red' : 'border-transparent text-editorial-muted hover:text-editorial-red'} ${focus}`}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <a
            href="/login"
            className={`ml-auto inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-editorial-red px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#8e1522] sm:px-5 lg:ml-0 ${focus}`}
          >
            Login <ArrowUpRight aria-hidden="true" className="hidden size-4 sm:block" />
          </a>
          <button
            type="button"
            aria-label={menu ? 'Close menu' : 'Open menu'}
            aria-expanded={menu}
            aria-controls="mobile-navigation"
            onClick={() => setMenu(!menu)}
            className={`flex size-11 shrink-0 items-center justify-center rounded-full border border-editorial-line lg:hidden ${focus}`}
          >
            {menu ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        {menu && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="border-t border-editorial-line px-6 py-3 lg:hidden"
          >
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={activeSection === item.href ? 'location' : undefined}
                onClick={() => setMenu(false)}
                className={`block py-3 text-sm font-medium ${activeSection === item.href ? 'text-editorial-red' : 'text-editorial-muted'} ${focus}`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>
      <main id="main-content">
        {/* Editorial opening: copy, artwork and a vertical index. */}
        <section
          id="platform"
          className="mx-auto max-w-[1440px] scroll-mt-24 px-6 py-8 sm:px-12 lg:px-16 lg:py-9"
        >
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.12fr)_minmax(100px,0.32fr)] lg:gap-6">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduced ? 0 : 0.5 }}
              className="relative z-20 min-w-0"
            >
              <p className={`${eyebrow} mb-5 text-editorial-red`}>MedCore / Hospital management</p>
              <h1 className="font-editorial text-[clamp(2.55rem,4.65vw,5.25rem)] leading-[1.01] font-normal tracking-[-0.042em]">
                The Future of
                <br className="hidden xl:block" /> Connected Care
                <br />
                <span className="text-editorial-red italic">Starts Now.</span>
              </h1>
              <p className="mt-6 max-w-md text-base leading-7 text-editorial-muted">
                A unified hospital workspace that brings people, processes and patient care together
                — from the first appointment to the final report.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href="#modules"
                  className={`inline-flex items-center gap-3 rounded-full bg-editorial-red px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#8e1522] ${focus}`}
                >
                  Discover MedCore <ArrowUpRight className="size-4" />
                </a>
                <a
                  href="#workspaces"
                  className={`inline-flex items-center gap-2 border-b border-editorial-ink pb-1 text-sm font-medium ${focus}`}
                >
                  View workspaces <ArrowRight className="size-4" />
                </a>
              </div>
              <p className="mt-5 text-xs text-editorial-muted">
                Frontend preview · No live patient data
              </p>
            </motion.div>
            <HospitalScene />
            <div className="grid grid-cols-3 gap-4 border-t border-editorial-line pt-5 lg:grid-cols-1 lg:gap-0 lg:border-t-0 lg:pt-0">
              {[
                { value: 8, label: 'Core modules' },
                { value: 9, label: 'User roles' },
                { value: 1, label: 'Connected platform' },
              ].map(({ value, label }, index) => (
                <div
                  key={label}
                  className={`min-w-0 lg:py-7 ${index < 2 ? 'lg:border-b lg:border-editorial-line' : ''}`}
                >
                  <p className="font-editorial text-4xl leading-none text-editorial-red sm:text-5xl">
                    <Count value={value} />
                  </p>
                  <p className="mt-2 text-xs leading-5 text-editorial-muted">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <CareFilm />
        {/* Module index, live selection and independent DNA visual. */}
        <section
          id="modules"
          className="mx-auto max-w-[1440px] scroll-mt-24 px-6 py-16 sm:px-12 lg:px-16 lg:py-20"
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.9fr)_minmax(0,0.62fr)] lg:items-center lg:gap-8">
            <div className="min-w-0">
              <p className={`${eyebrow} text-editorial-red`}>03 / The ecosystem</p>
              <h2 className="mt-4 font-editorial text-[clamp(2.3rem,3.35vw,3.9rem)] leading-[1.05] tracking-[-0.035em]">
                Eight modules.
                <br />
                <span className="text-editorial-red italic">One purpose.</span>
              </h2>
              <div className="mt-7 border-b border-editorial-line">
                {modules.map((item, index) => (
                  <button
                    key={item.number}
                    type="button"
                    aria-label={item.title}
                    aria-pressed={activeModule === index}
                    onClick={() => setActiveModule(index)}
                    className={`flex min-h-11 w-full items-center gap-3 border-t border-editorial-line px-2 py-2.5 text-left transition-colors ${activeModule === index ? 'bg-editorial-blush text-editorial-red' : 'hover:bg-editorial-blush'} ${focus}`}
                  >
                    <span className="font-mono text-xs text-editorial-red">{item.number}</span>
                    <span className="flex-1 font-editorial text-lg sm:text-xl">{item.title}</span>
                    <ArrowUpRight className="size-4 shrink-0 text-editorial-red" />
                  </button>
                ))}
              </div>
            </div>
            <div className="min-w-0 lg:border-l lg:border-editorial-line lg:pl-8">
              <motion.div
                key={selected.number}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.25 }}
                aria-live="polite"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className={`${eyebrow} text-editorial-red`}>Module overview</p>
                  <ModuleIcon className="size-6 shrink-0 text-editorial-red" />
                </div>
                <p className="mt-7 font-editorial text-5xl leading-none text-editorial-red">
                  {selected.number}
                  <span className="text-2xl text-editorial-ink"> /08</span>
                </p>
                <h3 className="mt-4 font-editorial text-4xl leading-tight tracking-tight break-words">
                  {selected.title}
                </h3>
                <p className="mt-4 text-sm leading-6 text-editorial-muted">
                  {selected.description}
                </p>
                <div className="mt-5">
                  {selected.features.map((feature) => (
                    <div
                      key={feature}
                      className="flex items-center gap-3 border-b border-editorial-line py-3 text-sm"
                    >
                      <Check className="size-4 shrink-0 rounded-full border border-editorial-red p-0.5 text-editorial-red" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
            <DnaArtwork />
          </div>
        </section>
        <PatientJourney />
        {/* Interactive role selection, with an illustrative product interface. */}
        <section
          id="workspaces"
          className="mx-auto max-w-[1440px] scroll-mt-24 px-6 py-16 sm:px-12 lg:px-16 lg:py-20"
        >
          <div className="grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
            <Reveal>
              <p className={`${eyebrow} text-editorial-red`}>05 / Made for people</p>
              <h2 className={`${heading} mt-4`}>
                Different roles.
                <br />
                <span className="text-editorial-red italic">Shared care.</span>
              </h2>
              <p className="mt-5 max-w-md text-sm leading-6 text-editorial-muted sm:text-base">
                Nine planned workspaces, each designed around the responsibilities of the people who
                make healthcare work.
              </p>
              <label htmlFor="role-preview" className="mt-7 block text-sm font-semibold">
                Preview a workspace
              </label>
              <select
                id="role-preview"
                disabled={!roleReady}
                value={activeRole}
                onChange={(event) => setActiveRole(event.target.value as Role)}
                className={`mt-3 h-12 w-full max-w-sm rounded-xl border border-editorial-line bg-white px-4 text-sm ${focus}`}
              >
                {(Object.keys(ROLES) as Role[]).map((role) => (
                  <option key={role} value={role}>
                    {ROLES[role]}
                  </option>
                ))}
              </select>
            </Reveal>
            <div className="flex min-w-0 overflow-hidden rounded-2xl border border-editorial-line bg-white shadow-lg shadow-black/5">
              <aside
                aria-hidden="true"
                className="hidden w-14 shrink-0 flex-col items-center gap-6 border-r border-editorial-line bg-editorial-paper py-4 sm:flex"
              >
                <div className="rounded-lg bg-editorial-red p-2 text-white">
                  <Activity className="size-5" />
                </div>
                {workspaceIcons[activeRole].map((Icon, index) => (
                  <Icon key={index} className="size-4 text-editorial-muted" />
                ))}
              </aside>
              <motion.div
                key={activeRole}
                aria-live="polite"
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.25 }}
                className="min-w-0 flex-1 p-4 sm:p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-editorial text-3xl tracking-tight">
                    {ROLES[activeRole]} workspace
                  </h3>
                  <span className="rounded-full bg-editorial-blush px-2 py-1 text-[10px] font-medium text-editorial-red">
                    Demo
                  </span>
                </div>
                <p className="mt-3 text-xs leading-5 text-editorial-muted">
                  {roleDescriptions[activeRole]}
                </p>
                <WorkspaceSummary role={activeRole} />
              </motion.div>
            </div>
          </div>
        </section>
      </main>
      <footer className="relative isolate overflow-hidden bg-[#65090e] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,#b91e2c,transparent_65%)] opacity-70"
        />
        <div className="relative mx-auto max-w-[1440px] px-6 py-9 sm:px-12 lg:px-16">
          <div className="flex flex-wrap items-center justify-between gap-7">
            <div className="flex flex-wrap items-center gap-6">
              <Brand light />
              <p className="font-editorial text-2xl leading-tight text-white/90 italic">
                A shared pulse.
                <br /> A better-connected future.
              </p>
            </div>
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap gap-5 text-xs text-white/90"
            >
              {nav.map((item) => (
                <a key={item.href} href={item.href} className="hover:underline">
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
          <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-white/20 pt-5 text-xs text-white/80">
            <span>© 2026 MedCore HMS</span>
            <span>Frontend development preview</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
