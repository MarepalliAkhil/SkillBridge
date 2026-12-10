'use client';

import { Card, DataState, PageHeader } from '@/components/ui';
import { STATUS_META } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';

function Stat({ label, value }) {
  return (
    <Card>
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-1 text-3xl font-bold text-neutral-900">{value}</p>
    </Card>
  );
}

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch('/admin/stats');
  const s = data?.data;
  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Platform overview." />
      <DataState loading={loading} error={error} onRetry={reload}>
        {s && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Customers" value={s.users.customer} />
              <Stat label="Providers" value={s.users.provider} />
              <Stat label="Services (active / total)" value={`${s.services.active} / ${s.services.total}`} />
              <Stat label="Reviews" value={s.reviews} />
            </div>
            <section>
              <h2 className="mb-3 text-lg font-semibold">Requests ({s.requests.total})</h2>
              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {Object.entries(STATUS_META).map(([key, meta]) => <Stat key={key} label={meta.label} value={s.requests[key]} />)}
              </div>
            </section>
          </div>
        )}
      </DataState>
    </>
  );
}
