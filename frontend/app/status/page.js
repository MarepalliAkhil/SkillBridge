import ApiStatus from '@/components/ApiStatus';
import { PageHeader } from '@/components/ui';

export const metadata = { title: 'System status - SkillBridge' };

export default function StatusPage() {
  return (
    <section className="max-w-xl">
      <PageHeader title="System status" subtitle="Live check of the API and the database connection." />
      <ApiStatus />
    </section>
  );
}
