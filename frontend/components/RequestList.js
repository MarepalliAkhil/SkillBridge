'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DataState, EmptyState, Field, Pagination, StatusBadge, inputClass } from '@/components/ui';
import { STATUS_META, formatDate, formatPrice } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';

// Shared by the customer ("my requests") and provider ("incoming requests") pages.
export default function RequestList({ endpoint, counterpart, emptyMessage }) {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const qs = new URLSearchParams({ page: String(page), limit: '10', ...(status ? { status } : {}) });
  const { data, loading, error, reload } = useFetch(`${endpoint}?${qs}`);
  const requests = data?.data.requests || [];

  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <Field label="Filter by status" id="status">
          <select id="status" className={inputClass} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All</option>
            {Object.entries(STATUS_META).map(([value, m]) => <option key={value} value={value}>{m.label}</option>)}
          </select>
        </Field>
      </div>

      <DataState loading={loading} error={error} onRetry={reload}>
        {requests.length === 0 ? (
          <EmptyState title="No requests found" message={emptyMessage} />
        ) : (
          <>
            <ul className="space-y-3">
              {requests.map((r) => (
                <li key={r._id}>
                  <Link href={`/requests/${r._id}`} className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:border-indigo-300">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{r.serviceSnapshot.title}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 line-clamp-1 text-sm text-slate-600">{r.message}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      {counterpart}: {(counterpart === 'Provider' ? r.provider?.name : r.customer?.name) || 'Unknown'} &middot;{' '}
                      {formatPrice(r.serviceSnapshot.price, r.serviceSnapshot.priceUnit)} &middot; {formatDate(r.createdAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination pagination={data.pagination} onPage={setPage} />
          </>
        )}
      </DataState>
    </div>
  );
}
