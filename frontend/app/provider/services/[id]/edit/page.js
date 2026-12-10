'use client';

import { useParams, useRouter } from 'next/navigation';
import ServiceForm from '@/components/ServiceForm';
import { DataState, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { useFetch } from '@/lib/useFetch';

export default function EditServicePage() {
  const { id } = useParams();
  const router = useRouter();
  const { data, loading, error, reload } = useFetch(`/services/${id}`);
  const s = data?.data.service;

  return (
    <>
      <PageHeader title="Edit service" />
      <DataState loading={loading} error={error} onRetry={reload}>
        {s && (
          <ServiceForm
            initial={{ category: s.category?._id, title: s.title, description: s.description, price: String(s.price), priceUnit: s.priceUnit, location: s.location, imageUrl: s.imageUrl || '' }}
            submitLabel="Save changes"
            onSubmit={async (body) => {
              await api(`/services/${id}`, { method: 'PATCH', body });
              router.push('/provider/services');
            }}
          />
        )}
      </DataState>
    </>
  );
}
