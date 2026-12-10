'use client';

import { useState } from 'react';
import AdminTable from '@/components/AdminTable';
import { Alert, Badge, Button, Card, DataState, EmptyState, Field, FormError, PageHeader, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { useFetch } from '@/lib/useFetch';

export default function AdminCategoriesPage() {
  const { data, loading, error, reload } = useFetch('/categories?includeInactive=true');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);
  const categories = data?.data.categories || [];

  async function add(e) {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      await api('/categories', { method: 'POST', body: { name, description: description || undefined } });
      setName('');
      setDescription('');
      reload();
    } catch (err) {
      setFormError(err);
    } finally {
      setBusy(false);
    }
  }

  async function run(fn) {
    setActionError(null);
    try {
      await fn();
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <>
      <PageHeader title="Categories" subtitle="Providers choose one of these when listing a service." />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="self-start">
          <h2 className="mb-3 font-semibold">Add category</h2>
          <form onSubmit={add} className="space-y-3">
            <FormError error={formError} />
            <Field label="Name" id="name"><input id="name" required minLength={2} maxLength={50} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Description" id="description"><input id="description" maxLength={300} className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
            <Button type="submit" loading={busy}>Add</Button>
          </form>
        </Card>
        <div className="space-y-3">
          {actionError && <Alert>{actionError}</Alert>}
          <DataState loading={loading} error={error} onRetry={reload}>
            {categories.length === 0 ? (
              <EmptyState title="No categories" message="Add one, or run `npm run seed` in the backend." />
            ) : (
              <AdminTable columns={['Name', 'Slug', 'Status', '']}>
                {categories.map((c) => (
                  <tr key={c._id}>
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-neutral-500">{c.slug}</td>
                    <td className="px-4 py-3"><Badge tone={c.isActive ? 'green' : 'slate'}>{c.isActive ? 'Active' : 'Inactive'}</Badge></td>
                    <td className="space-x-2 px-4 py-3 text-right">
                      <Button variant="secondary" onClick={() => run(() => api(`/categories/${c._id}`, { method: 'PATCH', body: { isActive: !c.isActive } }))}>
                        {c.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button variant="danger" onClick={() => window.confirm(`Delete "${c.name}"?`) && run(() => api(`/categories/${c._id}`, { method: 'DELETE' }))}>
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </AdminTable>
            )}
          </DataState>
        </div>
      </div>
    </>
  );
}
