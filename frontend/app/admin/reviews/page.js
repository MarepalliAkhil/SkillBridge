'use client';

import { useState } from 'react';
import AdminTable from '@/components/AdminTable';
import { Alert, Button, DataState, EmptyState, Pagination, PageHeader, Stars } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';

export default function AdminReviewsPage() {
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState(null);
  const { data, loading, error, reload } = useFetch(`/admin/reviews?page=${page}&limit=15`);
  const reviews = data?.data.reviews || [];

  async function remove(review) {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    setActionError(null);
    try {
      await api(`/admin/reviews/${review._id}`, { method: 'DELETE' });
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <>
      <PageHeader title="Reviews" subtitle="Remove inappropriate reviews. The service rating is recalculated." />
      {actionError && <div className="mb-4"><Alert>{actionError}</Alert></div>}
      <DataState loading={loading} error={error} onRetry={reload}>
        {reviews.length === 0 ? (
          <EmptyState title="No reviews yet" />
        ) : (
          <>
            <AdminTable columns={['Service', 'Customer', 'Rating', 'Comment', 'Date', '']}>
              {reviews.map((r) => (
                <tr key={r._id}>
                  <td className="px-4 py-3 font-medium">{r.service?.title || '(removed)'}</td>
                  <td className="px-4 py-3">{r.customer?.name}</td>
                  <td className="px-4 py-3"><Stars value={r.rating} /></td>
                  <td className="max-w-xs px-4 py-3 text-neutral-600">{r.comment}</td>
                  <td className="px-4 py-3">{formatDate(r.createdAt)}</td>
                  <td className="px-4 py-3 text-right"><Button variant="danger" onClick={() => remove(r)}>Delete</Button></td>
                </tr>
              ))}
            </AdminTable>
            <Pagination pagination={data.pagination} onPage={setPage} />
          </>
        )}
      </DataState>
    </>
  );
}
