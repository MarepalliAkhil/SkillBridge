'use client';

import { useRouter } from 'next/navigation';
import ServiceForm from '@/components/ServiceForm';
import { PageHeader } from '@/components/ui';
import { api } from '@/lib/api';

export default function NewServicePage() {
  const router = useRouter();
  return (
    <>
      <PageHeader title="New service" />
      <ServiceForm
        submitLabel="Publish service"
        onSubmit={async (body) => {
          await api('/services', { method: 'POST', body });
          router.push('/provider/services');
        }}
      />
    </>
  );
}
