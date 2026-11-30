import { DashboardEntry } from '@/components/modules/dashboard/dashboard-entry';

export default async function WorkspaceSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  return <DashboardEntry role="HOSPITAL_ADMIN" section={section} />;
}
