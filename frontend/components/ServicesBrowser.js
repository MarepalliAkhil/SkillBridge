'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import ServiceCard from '@/components/ServiceCard';
import { Button, DataState, EmptyState, Field, Pagination, inputClass, PageHeader, SkeletonGrid } from '@/components/ui';
import { useFetch } from '@/lib/useFetch';

const FILTER_KEYS = ['q', 'category', 'location', 'minPrice', 'maxPrice', 'sort'];

// Filters live in the URL (shareable / back-button friendly); the form just edits them.
export default function ServicesBrowser() {
  const router = useRouter();
  const params = useSearchParams();
  const categories = useFetch('/categories');

  const [form, setForm] = useState(() => Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) || ''])));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const queryString = params.toString();
  const { data, loading, error, reload } = useFetch(`/services?${queryString}&limit=9`);

  function apply(e) {
    e.preventDefault();
    const next = new URLSearchParams();
    for (const k of FILTER_KEYS) if (form[k].trim()) next.set(k, form[k].trim());
    router.push(`/services?${next.toString()}`);
  }

  function reset() {
    setForm(Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])));
    router.push('/services');
  }

  function goToPage(page) {
    const next = new URLSearchParams(params.toString());
    next.set('page', String(page));
    router.push(`/services?${next.toString()}`);
  }

  const services = data?.data.services || [];

  return (
    <div>
      <PageHeader title="Browse services" subtitle="Search and filter professionals offering services." />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <form onSubmit={apply} className="space-y-4 self-start glass rounded-xl p-5 lg:sticky lg:top-20">
          <Field label="Search" id="q">
            <input id="q" className={inputClass} value={form.q} onChange={set('q')} placeholder="Keyword" />
          </Field>
          <Field label="Category" id="category">
            <select id="category" className={inputClass} value={form.category} onChange={set('category')}>
              <option value="">All categories</option>
              {categories.data?.data.categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Location" id="location">
            <input id="location" className={inputClass} value={form.location} onChange={set('location')} placeholder="e.g. Remote, Hyderabad" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Min price" id="minPrice">
              <input id="minPrice" type="number" min="0" className={inputClass} value={form.minPrice} onChange={set('minPrice')} />
            </Field>
            <Field label="Max price" id="maxPrice">
              <input id="maxPrice" type="number" min="0" className={inputClass} value={form.maxPrice} onChange={set('maxPrice')} />
            </Field>
          </div>
          <Field label="Sort by" id="sort">
            <select id="sort" className={inputClass} value={form.sort} onChange={set('sort')}>
              <option value="">Newest</option>
              <option value="rating">Top rated</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </Field>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1">Apply</Button>
            <Button type="button" variant="secondary" onClick={reset}>Reset</Button>
          </div>
        </form>

        <div>
          <DataState loading={loading} error={error} onRetry={reload} skeleton={<SkeletonGrid count={6} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" />}>
            {services.length === 0 ? (
              <EmptyState title="No services match your search" message="Try removing some filters." action={<Button variant="secondary" onClick={reset}>Clear filters</Button>} />
            ) : (
              <>
                <p className="mb-3 text-sm text-neutral-500">{data.pagination.total} service(s) found</p>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {services.map((s) => <ServiceCard key={s._id} service={s} />)}
                </div>
                <Pagination pagination={data.pagination} onPage={goToPage} />
              </>
            )}
          </DataState>
        </div>
      </div>
    </div>
  );
}
