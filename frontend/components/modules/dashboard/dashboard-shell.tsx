'use client';

import Link from 'next/link';
import { AppointmentWorkspace } from './appointment-workspace';
import { ClinicalWorkspace, isClinicalWorkspace } from './clinical-workspace';
import { OperationsWorkspace, isOperationsWorkspace } from './operations-workspace';
import { AppointmentOverview } from './appointment-overview';
import { AdminWorkspace, isAdminWorkspace } from './admin-workspace';
import { useEffect } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BedDouble,
  Building2,
  CalendarDays,
  ClipboardList,
  Clock,
  CreditCard,
  FileText,
  FlaskConical,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  Receipt,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Users,
  Wallet,
  X,
  ArrowUpRight,
} from 'lucide-react';
import type { User } from '@medcore/types';
import { Brand } from '@/components/shared/brand';
import { Button } from '@/components/ui/button';
import { ROLES, ROLE_HOME } from '@/constants/roles';
import { SECTION_LABELS, sectionsForRole, type WorkspaceSection } from '@/lib/permissions';
import { useSidebarStore } from '@/store/sidebar-store';
import { useNotificationStore } from '@/store/notification-store';
import { workspaceDetails } from '@/components/modules/landing/workspace-details';

const sectionIcons = {
  overview: LayoutDashboard,
  hospitals: Building2,
  subscriptions: CreditCard,
  departments: Building2,
  staff: Users,
  wards: BedDouble,
  patients: Users,
  appointments: CalendarDays,
  availability: Clock,
  records: ClipboardList,
  vitals: HeartPulse,
  prescriptions: Pill,
  medication: Stethoscope,
  laboratory: FlaskConical,
  inventory: Package,
  dispensing: Pill,
  billing: Receipt,
  insurance: ShieldCheck,
  reconciliation: Wallet,
  analytics: BarChart3,
  reports: FileText,
  payments: CreditCard,
  notifications: Bell,
  profile: UserRound,
};

function sectionHref(user: User, section: WorkspaceSection) {
  return section === 'overview' ? ROLE_HOME[user.role] : ROLE_HOME[user.role] + '/' + section;
}

export function DashboardShell({
  user,
  section,
  onLogout,
}: {
  user: User;
  section: WorkspaceSection;
  onLogout: () => void;
}) {
  const { collapsed, mobileOpen, toggleSidebar, setMobileOpen } = useSidebarStore();
  const { notifications, markAllAsRead, markAsRead } = useNotificationStore();
  const unread = notifications.filter((item) => !item.read).length;
  const sections = sectionsForRole(user.role);
  const { tasks, benefit } = workspaceDetails[user.role];
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  useEffect(() => {
    setMobileOpen(false);
  }, [section, user.id, setMobileOpen]);

  function navigation(mobile: boolean) {
    return (
      <nav
        aria-label={mobile ? 'Mobile workspace navigation' : 'Workspace navigation'}
        className="space-y-1"
      >
        {sections.map((item) => {
          const Icon = sectionIcons[item];
          const active = item === section;
          return (
            <Link
              key={item}
              href={sectionHref(user, item)}
              aria-label={SECTION_LABELS[item]}
              aria-current={active ? 'page' : undefined}
              title={SECTION_LABELS[item]}
              onClick={() => setMobileOpen(false)}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-editorial-red ${active ? 'bg-editorial-blush text-editorial-red' : 'text-slate-600 hover:bg-slate-100 hover:text-clinical-ocean'} ${!mobile && collapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              {(mobile || !collapsed) && <span className="min-w-0">{SECTION_LABELS[item]}</span>}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-clinical-ocean">
      <a
        href="#dashboard-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:p-4"
      >
        Skip to dashboard content
      </a>
      <div className="flex min-h-screen">
        <aside
          aria-label="Workspace sidebar"
          className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200 bg-white lg:flex ${collapsed ? 'w-20' : 'w-64'}`}
        >
          <div className="flex h-[72px] items-center justify-center border-b border-slate-200 px-3">
            {collapsed ? (
              <Link
                href="/"
                aria-label="MedCore home"
                className="rounded-lg p-2 text-editorial-red"
              >
                <Activity className="size-7" />
              </Link>
            ) : (
              <Brand />
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
            {!collapsed && (
              <p className="mb-3 px-3 text-[10px] font-semibold tracking-widest text-slate-500 uppercase">
                {ROLES[user.role]} workspace
              </p>
            )}
            {navigation(false)}
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
            <div className="flex min-h-[72px] items-center justify-between gap-2 px-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="hidden size-11 shrink-0 lg:inline-flex"
                  aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  aria-expanded={!collapsed}
                  title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  onClick={toggleSidebar}
                >
                  {collapsed ? (
                    <PanelLeftOpen className="size-5" />
                  ) : (
                    <PanelLeftClose className="size-5" />
                  )}
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 shrink-0 lg:hidden"
                  aria-label={mobileOpen ? 'Close workspace menu' : 'Open workspace menu'}
                  aria-expanded={mobileOpen}
                  aria-controls="mobile-workspace-menu"
                  onClick={() => setMobileOpen(!mobileOpen)}
                >
                  {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
                </Button>
                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-xs text-slate-500">MedCore / {ROLES[user.role]}</p>
                  <p className="truncate text-sm font-semibold">{SECTION_LABELS[section]}</p>
                </div>
                <span className="truncate text-sm font-semibold text-editorial-red sm:hidden">
                  MedCore
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
                <Link
                  href={sectionHref(user, 'notifications')}
                  aria-label={`Notifications (${unread} unread)`}
                  className="relative flex size-11 items-center justify-center rounded-full hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-editorial-red"
                >
                  <Bell className="size-5" />
                  {unread > 0 && (
                    <span className="absolute top-1 right-1 size-2 rounded-full bg-editorial-red" />
                  )}
                </Link>
                <Link
                  href={sectionHref(user, 'profile')}
                  aria-label="Open my profile"
                  className="flex items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-editorial-red"
                >
                  <span className="flex size-10 items-center justify-center rounded-full bg-editorial-blush text-xs font-semibold text-editorial-red">
                    {initials}
                  </span>
                  <span className="hidden max-w-32 truncate text-sm font-medium xl:block">
                    {user.name}
                  </span>
                </Link>
                <Button
                  variant="outline"
                  onClick={onLogout}
                  aria-label="Sign out"
                  className="h-11 px-2.5 sm:px-4"
                >
                  <LogOut className="size-4" />
                  <span className="hidden sm:inline">Sign out</span>
                </Button>
              </div>
            </div>
            {mobileOpen && (
              <div
                id="mobile-workspace-menu"
                className="max-h-[65vh] overflow-y-auto border-t px-3 py-3 lg:hidden"
              >
                {navigation(true)}
              </div>
            )}
          </header>
          <main
            id="dashboard-content"
            className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 lg:px-9 lg:py-9"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
              <span>
                Demo workspace — fictional data only. Live hospital services are not connected.
              </span>
              <span className="font-medium">{user.hospitalId ?? 'Platform scope'}</span>
            </div>
            {section === 'overview' ? (
              <>
                <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold tracking-widest text-editorial-red uppercase">
                      Workspace overview
                    </p>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight">
                      {ROLES[user.role]} dashboard
                    </h1>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{benefit}</p>
                  </div>
                  <Link
                    href={sectionHref(user, 'profile')}
                    className="rounded-lg border bg-white px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
                  >
                    My profile
                  </Link>
                </div>
                <section aria-label="Workspace summary" className="mt-7 grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      label: 'Workspace modules',
                      value: sections.length - 3,
                      Icon: LayoutDashboard,
                    },
                    { label: 'Unread notifications', value: unread, Icon: Bell },
                    { label: 'Session', value: 'Active', Icon: ShieldCheck },
                  ].map(({ label, value, Icon }) => (
                    <article
                      key={label}
                      className="rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-slate-600">{label}</p>
                        <Icon className="size-5 text-editorial-red" aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
                    </article>
                  ))}
                </section>
                <AppointmentOverview user={user} />
                <section aria-label="Planned capabilities" className="mt-8">
                  <h2 className="text-lg font-semibold">Your workspace capabilities</h2>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    {tasks.map((task) => (
                      <article
                        key={task.title}
                        className="rounded-2xl border border-slate-200 bg-white p-5"
                      >
                        <p className="text-xs font-medium text-editorial-red">Planned capability</p>
                        <h3 className="mt-3 font-semibold">{task.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-slate-600">{task.detail}</p>
                      </article>
                    ))}
                  </div>
                </section>
                <Link
                  href="/#workspaces"
                  className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-editorial-red"
                >
                  Explore other workspace previews <ArrowUpRight className="size-4" />
                </Link>
              </>
            ) : (
              <>
                <p className="mt-8 text-xs font-semibold tracking-widest text-editorial-red uppercase">
                  {ROLES[user.role]} workspace
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight">
                  {SECTION_LABELS[section]}
                </h1>
                {section === 'profile' ? (
                  <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
                    <h2 className="font-semibold">Current demo account</h2>
                    <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                      {[
                        ['Name', user.name],
                        ['Email', user.email],
                        ['Role', ROLES[user.role]],
                        ['Hospital scope', user.hospitalId ?? 'Platform scope'],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-xs text-slate-500">{label}</dt>
                          <dd className="mt-1 text-sm font-medium break-all">{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-6 text-xs text-slate-500">
                      Read-only demo profile. Live profile changes require the backend.
                    </p>
                  </section>
                ) : section === 'notifications' ? (
                  <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-semibold">Notifications</h2>
                      <Button variant="outline" disabled={unread === 0} onClick={markAllAsRead}>
                        Mark all as read
                      </Button>
                    </div>
                    {notifications.length === 0 ? (
                      <div className="py-12 text-center">
                        <Bell className="mx-auto size-8 text-slate-400" />
                        <p className="mt-3 font-medium">No notifications yet</p>
                        <p className="mt-2 text-sm text-slate-500">
                          Module events will appear here when available.
                        </p>
                      </div>
                    ) : (
                      <ul className="mt-5 divide-y divide-slate-200">
                        {notifications.map((item) => (
                          <li
                            key={item.id}
                            className="flex flex-wrap items-start justify-between gap-3 py-4"
                          >
                            <div>
                              <p className="font-medium">{item.title}</p>
                              <p className="mt-1 text-sm text-slate-600">{item.message}</p>
                            </div>
                            {!item.read && (
                              <Button variant="outline" onClick={() => markAsRead(item.id)}>
                                Mark as read
                              </Button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ) : section === 'appointments' || section === 'availability' ? (
                  <AppointmentWorkspace key={user.id + section} user={user} section={section} />
                ) : isOperationsWorkspace(user, section) ? (
                  <OperationsWorkspace key={user.id + section} user={user} section={section} />
                ) : isClinicalWorkspace(section) ? (
                  <ClinicalWorkspace key={user.id + section} user={user} section={section} />
                ) : isAdminWorkspace(user, section) ? (
                  <AdminWorkspace key={user.id + section} user={user} section={section} />
                ) : (
                  <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-8">
                    <p className="text-xs font-semibold tracking-widest text-editorial-red uppercase">
                      Planned module
                    </p>
                    <h2 className="mt-3 text-xl font-semibold">
                      {SECTION_LABELS[section]} workspace
                    </h2>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
                      This role has access to the module preview. Its functional workflow is not
                      implemented yet. No live records or actions are available.
                    </p>
                    <Link
                      href={sectionHref(user, 'overview')}
                      className="mt-5 inline-flex rounded-lg border px-4 py-2 text-sm font-medium"
                    >
                      Back to overview
                    </Link>
                  </section>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
