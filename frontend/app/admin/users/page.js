'use client';

import { useState } from 'react';
import AdminTable from '@/components/AdminTable';
import { Alert, Badge, Button, DataState, EmptyState, Pagination, PageHeader, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';

export default function AdminUsersPage() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const qs = new URLSearchParams({ page: String(page), limit: '15', ...(q.trim() ? { q: q.trim() } : {}), ...(role ? { role } : {}) });
  const { data, loading, error, reload } = useFetch(`/admin/users?${qs}`);
  const users = data?.data.users || [];

  async function toggle(user) {
    setActionError(null);
    setBusyId(user._id);
    try {
      await api(`/admin/users/${user._id}/status`, { method: 'PATCH', body: { isActive: !user.isActive } });
      reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader title="Users" subtitle="Deactivating a provider also removes their services from the marketplace." />
      <div className="mb-4 flex flex-wrap gap-3">
        <input aria-label="Search users" placeholder="Search name or email" className={`${inputClass} max-w-xs`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select aria-label="Filter by role" className={`${inputClass} max-w-[10rem]`} value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="provider">Providers</option>
          <option value="admin">Admins</option>
        </select>
      </div>
      {actionError && <div className="mb-4"><Alert>{actionError}</Alert></div>}
      <DataState loading={loading} error={error} onRetry={reload}>
        {users.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <>
            <AdminTable columns={['Name', 'Email', 'Role', 'Joined', 'Status', '']}>
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3"><Badge tone={u.role === 'admin' ? 'indigo' : 'slate'}>{u.role}</Badge></td>
                  <td className="px-4 py-3">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3"><Badge tone={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Deactivated'}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' && (
                      <Button variant={u.isActive ? 'danger' : 'success'} loading={busyId === u._id} onClick={() => toggle(u)}>
                        {u.isActive ? 'Deactivate' : 'Reactivate'}
                      </Button>
                    )}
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
