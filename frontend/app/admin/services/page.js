'use client';

import Link from 'next/link';
import { useState } from 'react';
import AdminTable from '@/components/AdminTable';
import { Alert, Badge, Button, DataState, EmptyState, Pagination, PageHeader, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';

export default function AdminServicesPage() {
  const [q, setQ] = useState('');
  const [active, setActive] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const qs = new URLSearchParams({ page: String(page), limit: '15', ...(q.trim() ? { q: q.trim() } : {}), ...(active ? { isActive: active } : {}) });
  const { data, loading, error, reload } = useFetch(`/admin/services?${qs}`);
  const services = data?.data.services || [];

  async function toggle(s) {
    setActionError(null);
    setBusyId(s._id);
    try {
      await api(`/admin/services/${s._id}/status`, { method: 'PATCH', body: { isActive: !s.isActive } });
      reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader title="Services" subtitle="Hide listings that break the rules." />
      <div className="mb-4 flex flex-wrap gap-3">
        <input aria-label="Search services" placeholder="Search title" className={`${inputClass} max-w-xs`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select aria-label="Filter by status" className={`${inputClass} max-w-[10rem]`} value={active} onChange={(e) => { setActive(e.target.value); setPage(1); }}>
          <option value="">All</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      {actionError && <div className="mb-4"><Alert>{actionError}</Alert></div>}
      <DataState loading={loading} error={error} onRetry={reload}>
        {services.length === 0 ? (
          <EmptyState title="No services found" />
        ) : (
          <>
            <AdminTable columns={['Title', 'Provider', 'Category', 'Price', 'Status', '']}>
              {services.map((s) => (
                <tr key={s._id}>
                  <td className="px-4 py-3 font-medium"><Link className="hover:text-neutral-900" href={`/services/${s._id}`}>{s.title}</Link></td>
                  <td className="px-4 py-3">{s.provider?.name}</td>
                  <td className="px-4 py-3">{s.category?.name}</td>
                  <td className="px-4 py-3">{formatPrice(s.price, s.priceUnit)}</td>
                  <td className="px-4 py-3"><Badge tone={s.isActive ? 'green' : 'slate'}>{s.isActive ? 'Active' : 'Inactive'}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <Button variant={s.isActive ? 'danger' : 'success'} loading={busyId === s._id} onClick={() => toggle(s)}>{s.isActive ? 'Hide' : 'Restore'}</Button>
                  </td>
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
