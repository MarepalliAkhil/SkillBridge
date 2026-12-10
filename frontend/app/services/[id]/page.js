'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import RequestForm from '@/components/RequestForm';
import { useAuth } from '@/components/AuthProvider';
import { Badge, Card, DataState, EmptyState, Pagination, Stars } from '@/components/ui';
import { formatDate, formatPrice } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';

function Reviews({ serviceId }) {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(`/services/${serviceId}/reviews?page=${page}&limit=5`);
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">Reviews</h2>
      <DataState loading={loading} error={error} onRetry={reload}>
        {data?.data.reviews.length ? (
          <>
            <ul className="space-y-3">
              {data.data.reviews.map((r) => (
                <li key={r._id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{r.customer?.name || 'Customer'}</span>
                    <span className="text-xs text-slate-500">{formatDate(r.createdAt)}</span>
                  </div>
                  <Stars value={r.rating} />
                  {r.comment && <p className="mt-1 text-sm text-slate-700">{r.comment}</p>}
                </li>
              ))}
            </ul>
            <Pagination pagination={data.pagination} onPage={setPage} />
          </>
        ) : (
          <EmptyState title="No reviews yet" message="Reviews appear after customers complete a request." />
        )}
      </DataState>
    </section>
  );
}

export default function ServiceDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(`/services/${id}`);
  const service = data?.data.service;

  return (
    <DataState loading={loading} error={error} onRetry={reload}>
      {service && (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {service.category && <Badge tone="indigo">{service.category.name}</Badge>}
                {!service.isActive && <Badge tone="slate">Inactive (only you can see this)</Badge>}
              </div>
              <h1 className="text-3xl font-bold tracking-tight">{service.title}</h1>
              <div className="mt-2"><Stars value={service.avgRating} count={service.reviewCount} /></div>
            </div>
            {service.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={service.imageUrl} alt={service.title} className="max-h-80 w-full rounded-lg object-cover" />
            )}
            <p className="whitespace-pre-line text-slate-700">{service.description}</p>
            <Card>
              <h2 className="font-semibold">About the provider</h2>
              <p className="mt-1 text-sm">{service.provider?.name}</p>
              {service.provider?.providerProfile?.bio && <p className="mt-1 text-sm text-slate-600">{service.provider.providerProfile.bio}</p>}
              {service.provider?.providerProfile?.location && <p className="mt-1 text-xs text-slate-500">Based in {service.provider.providerProfile.location}</p>}
            </Card>
            <Reviews serviceId={id} />
          </div>

          <aside className="self-start">
            <Card>
              <p className="text-2xl font-bold text-indigo-700">{formatPrice(service.price, service.priceUnit)}</p>
              <p className="mb-4 text-sm text-slate-500">{service.location}</p>
              {!user && (
                <p className="text-sm">
                  <Link href={`/login?next=/services/${id}`} className="text-indigo-600 hover:underline">Log in</Link> or{' '}
                  <Link href="/register" className="text-indigo-600 hover:underline">sign up</Link> as a customer to request this service.
                </p>
              )}
              {user?.role === 'customer' && service.isActive && <RequestForm serviceId={id} />}
              {user?.role === 'customer' && !service.isActive && <p className="text-sm text-slate-500">This service is not accepting requests.</p>}
              {user && user.role !== 'customer' && (
                <p className="text-sm text-slate-500">Only customers can request services.</p>
              )}
            </Card>
          </aside>
        </div>
      )}
    </DataState>
  );
}
