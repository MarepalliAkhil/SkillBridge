'use client';

import Link from 'next/link';
import { useState } from 'react';
import ServiceCard from '@/components/ServiceCard';
import { Alert, Button, DataState, EmptyState, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { useFetch } from '@/lib/useFetch';

export default function ProviderServicesPage() {
  const { data, loading, error, reload } = useFetch('/services/mine');
  const [actionError, setActionError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const services = data?.data.services || [];

  async function toggle(service) {
    setActionError(null);
    setBusyId(service._id);
    try {
      await api(`/services/${service._id}`, { method: 'PATCH', body: { isActive: !service.isActive } });
      reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="My services"
        subtitle="Listings customers can find and request."
        action={<Link href="/provider/services/new" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700">New service</Link>}
      />
      {actionError && <div className="mb-4"><Alert>{actionError}</Alert></div>}
      <DataState loading={loading} error={error} onRetry={reload}>
        {services.length === 0 ? (
          <EmptyState title="You have no services yet" message="Create your first listing so customers can find you." action={<Link href="/provider/services/new" className="text-neutral-900 hover:underline">Create a service</Link>} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <div key={s._id} className="flex flex-col gap-2">
                <ServiceCard service={s} />
                <div className="flex gap-2">
                  <Link href={`/provider/services/${s._id}/edit`} className="flex-1 rounded-lg border border-neutral-300/80 bg-white/60 px-3 py-1.5 text-center text-sm backdrop-blur hover:bg-neutral-900/10">Edit</Link>
                  <Button variant="secondary" className="flex-1" loading={busyId === s._id} onClick={() => toggle(s)}>
                    {s.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DataState>
    </>
  );
}
